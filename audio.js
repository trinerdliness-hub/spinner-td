/* Spinner TD recorded music and sound effects. Audio starts only after a user gesture. */
(function () {
  'use strict';
  const KEY = 'spinner-td-audio-v1';
  const LOOPS = ['home','tutorial','battle1','battle2','tension'];
  const EFFECTS = ['place','upgrade','sell','wave','shutdown','overcharge','correct','wrong','tap'];
  let settings = {music:true,sfx:true,volume:70};
  let saved = false;
  function sanitize(v) {
    v = v && typeof v === 'object' ? v : {};
    const n = Number(v.volume);
    return {music:v.music !== false,sfx:v.sfx !== false,volume:v.volume != null && Number.isFinite(n) ? Math.max(0,Math.min(100,n)) : 70};
  }
  try { const raw=localStorage.getItem(KEY); if(raw){settings=sanitize(JSON.parse(raw));saved=true;} } catch(e) {}
  let ctx=null,master=null,musicBus=null,duckBus=null,sfxBus=null;
  let gameProvider=null,boardProvider=null,tacticsProvider=null,current=null,wanted=null,desiredToken=0;
  let sting=null,endedOwner=null,endedPending=null,ducted=false;
  let format='mp3',lastEvent=0;
  const buffers=new Map(),loading=new Map(),failed=new Map(),lastPlay={};
  let effectVoices=new Set();
  const history=[];
  function log(event,name){history.push({event,name});if(history.length>100)history.shift();}
  function persist(){saved=true;try{localStorage.setItem(KEY,JSON.stringify(settings));}catch(e){} }
  function visible(el){return !!el && !el.hidden && el.getClientRects().length>0 && getComputedStyle(el).visibility!=='hidden';}
  function snapshot(){
    try {
      const tc=tacticsProvider && tacticsProvider();
      if(tc) return tc;
      const b=boardProvider && boardProvider();
      if(b) return b;
      return gameProvider ? gameProvider() : {track:'home',owner:null};
    } catch(e){return {track:'home',owner:null};}
  }
  function path(name,ext){return 'assets/audio/'+name+'.'+ext;}
  function decode(data){
    return new Promise((resolve,reject)=>{
      const p=ctx.decodeAudioData(data,resolve,reject);
      if(p && p.catch)p.catch(reject);
    });
  }
  async function fetchDecode(name,ext){
    const r=await fetch(path(name,ext));
    if(!r.ok)throw new Error('audio '+r.status);
    return await decode(await r.arrayBuffer());
  }
  function load(name){
    if(!ctx)return Promise.resolve(null);
    if(buffers.has(name))return Promise.resolve(buffers.get(name));
    if(loading.has(name))return loading.get(name);
    if(failed.has(name) && Date.now()-failed.get(name)<10000)return Promise.resolve(null);
    const p=(async()=>{
      try{
        let b;
        try{b=await fetchDecode(name,format);}
        catch(e){if(format==='mp3')throw e;b=await fetchDecode(name,'mp3');}
        buffers.set(name,b);failed.delete(name);return b;
      }catch(e){failed.set(name,Date.now());return null;}
      finally{loading.delete(name);}
    })();
    loading.set(name,p);return p;
  }
  function fadeOut(voice,seconds){
    if(!voice || !ctx)return;
    const t=ctx.currentTime,g=voice.gain.gain;
    try{
      if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);
      else {const v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t);}
      g.linearRampToValueAtTime(0,t+seconds);
      voice.source.stop(t+seconds+0.02);
    }catch(e){}
  }
  function voice(buffer,dest,loop){
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;source.loop=!!loop;
    if(loop){source.loopStart=0;source.loopEnd=buffer.duration;}
    source.connect(gain);gain.connect(dest);
    const v={source,gain};
    source.onended=()=>{try{source.disconnect();gain.disconnect();}catch(e){} effectVoices.delete(v);if(sting===v)sting=null;};
    return v;
  }
  function syncVolumes(){
    if(!ctx)return;
    const t=ctx.currentTime;
    master.gain.setTargetAtTime(settings.volume/100,t,.03);
    musicBus.gain.setTargetAtTime(settings.music?1:0,t,.03);
    sfxBus.gain.setTargetAtTime(settings.sfx?1:0,t,.03);
  }
  function switchTrack(name){
    if(name===wanted && (current || !name || loading.has(name) || failed.has(name)))return;
    if(name===wanted && current && current.name===name)return;
    wanted=name;
    const token=++desiredToken;
    if(!name){fadeOut(current,0.35);current=null;trimCache();return;}
    const start=b=>{
      if(!b || token!==desiredToken || wanted!==name || !settings.music){
        if(!b && token===desiredToken){ /* allow a later retry */ }
        return;
      }
      if(current && current.name===name)return;
      const old=current,v=voice(b,duckBus,true);
      v.name=name;
      const t=ctx.currentTime;
      v.gain.gain.setValueAtTime(0,t);
      v.gain.gain.linearRampToValueAtTime(1,t+(name==='tension'?0.8:0.65));
      v.source.start(t);
      current=v;
      fadeOut(old,name==='tension'?0.8:0.65);
      log('music',name);
      trimCache();
    };
    if(current && current.name===name)return;
    const b=buffers.get(name);
    if(b)start(b);else load(name).then(start);
  }
  function trimCache(){
    // Galaxy A32: retain compressed caches, but keep only current decoded music.
    for(const name of buffers.keys()){
      if(LOOPS.includes(name) && name!==wanted && (!current || current.name!==name))buffers.delete(name);
    }
  }
  function playSting(){
    if(!ctx || !endedPending || !settings.music)return;
    const pending=endedPending;endedPending=null;
    const owner=endedOwner;
    load(pending).then(b=>{
      if(!b || !settings.music || owner!==endedOwner || !endedOwner)return;
      if(sting)fadeOut(sting,.08);
      const v=voice(b,musicBus,false);
      v.gain.gain.value=1;sting=v;v.source.start();
      log('sting',pending);
    });
  }
  function end(owner,won){
    if(!owner)return;
    if(endedOwner===owner)return;
    endedOwner=owner;
    endedPending=won?'victory':'defeat';
    if(ctx)tick();
  }
  function isQuestion(s){
    const card=document.getElementById('modalCard'),modal=document.getElementById('modal');
    if(visible(modal) && card && card.querySelector('.qtext'))return true;
    if(s && s.question)return true;
    return Array.from(document.querySelectorAll('[data-a="bzans"]')).some(visible);
  }
  function tick(){
    if(!ctx || document.hidden)return;
    const s=snapshot();
    if(endedOwner && endedOwner!==s.owner){
      endedOwner=null;endedPending=null;
      if(sting){fadeOut(sting,.2);sting=null;}
    }
    const d=isQuestion(s);
    if(d!==ducted){
      ducted=d;
      duckBus.gain.setTargetAtTime(d?Math.pow(10,-6/20):1,ctx.currentTime,.08);
    }
    if(!settings.music){
      if(current || wanted){desiredToken++;fadeOut(current,.15);current=null;wanted=null;trimCache();}
      return;
    }
    if(endedOwner){
      switchTrack(null);
      playSting();
      return;
    }
    const name=s.tension?'tension':(s.track||'home');
    if(wanted===name && !loading.has(name) && (!current || current.name!==name)){
      // Retry after a transient loading failure.
      if(!failed.has(name) || Date.now()-failed.get(name)>=10000){wanted=null;}
    }
    switchTrack(name);
  }
  function play(name){
    if(!ctx || document.hidden || !settings.sfx || !EFFECTS.includes(name))return;
    const now=ctx.currentTime;
    const gap=name==='tap'?.06:.08;
    if(lastPlay[name]!=null && now-lastPlay[name]<gap)return;
    lastPlay[name]=now;
    if(name!=='tap')lastEvent=performance.now();
    const started=performance.now();
    const begin=b=>{
      if(!b || !settings.sfx || document.hidden || performance.now()-started>700)return;
      if(name!=='tap' && effectVoices.size>=12){
        // Avoid unbounded overlap during busy waves.
        return;
      }
      const v=voice(b,sfxBus,false);
      v.gain.gain.value=name==='tap'?.4:1;
      effectVoices.add(v);v.source.start();
      log('sfx',name);
    };
    const b=buffers.get(name);
    if(b)begin(b);else load(name).then(begin);
  }
  function unlock(){
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return;
      try{
        try{ctx=new AC({sampleRate:32000});}catch(e){ctx=new AC();}
        master=ctx.createGain();musicBus=ctx.createGain();duckBus=ctx.createGain();sfxBus=ctx.createGain();
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-3;limiter.knee.value=3;limiter.ratio.value=12;limiter.attack.value=.003;limiter.release.value=.2;
        duckBus.connect(musicBus);musicBus.connect(master);sfxBus.connect(master);
        master.connect(limiter);limiter.connect(ctx.destination);
        const probe=document.createElement('audio');
        format=probe.canPlayType('audio/ogg; codecs="opus"')?'ogg':'mp3';
        master.gain.value=settings.volume/100;
        musicBus.gain.value=settings.music?1:0;
        sfxBus.gain.value=settings.sfx?1:0;
        syncVolumes();
        const legacy=gameProvider && gameProvider();
        if(!saved && legacy && legacy.muted){settings.music=false;settings.sfx=false;syncVolumes();}
        if(settings.sfx)EFFECTS.forEach(load);
      }catch(e){ctx=null;return;}
    }
    if(ctx.state!=='running'){try{const p=ctx.resume();if(p&&p.catch)p.catch(()=>{});}catch(e){}}
    tick();
  }
  function settingsHtml(){
    return '<div class="set" id="setSound"><div class="lbl">Sound</div>'+
      '<label class="row" style="margin-top:8px"><input type="checkbox" id="audioMusic" data-audio-setting="music"'+(settings.music?' checked':'')+'><span>Music</span></label>'+
      '<label class="row" style="margin-top:8px"><input type="checkbox" id="audioSfx" data-audio-setting="sfx"'+(settings.sfx?' checked':'')+'><span>Sound effects</span></label>'+
      '<label class="row" style="margin-top:8px"><span style="flex:0 0 64px">Volume</span><input type="range" id="audioVolume" data-audio-setting="volume" min="0" max="100" step="1" value="'+settings.volume+'" class="grow" aria-label="Audio volume"><span id="audioVolumeValue" style="flex:0 0 36px;text-align:right">'+settings.volume+'</span></label>'+
      '<div class="hint">Music and sound effects start after your first tap.</div></div>';
  }
  function change(ev){
    const el=ev.target;
    const k=el && el.dataset && el.dataset.audioSetting;
    if(!k)return;
    if(k==='volume'){
      settings.volume=sanitize({...settings,volume:el.value}).volume;
      const label=document.getElementById('audioVolumeValue');if(label)label.textContent=String(settings.volume);
    }else if(k==='music'||k==='sfx')settings[k]=!!el.checked;
    persist();unlock();syncVolumes();
    if(!settings.music && sting){fadeOut(sting,.1);sting=null;}
    if(!settings.sfx){for(const v of effectVoices)fadeOut(v,.05);}
    if(settings.sfx && ctx)EFFECTS.forEach(load);
    syncVolumes();tick();
  }
  function configure(kind,provider){
    if(kind==='game'){
      gameProvider=provider;
      if(!saved){
        const s=provider();
        if(s.muted){settings.music=false;settings.sfx=false;}
      }
    }else if(kind==='board')boardProvider=provider;
    else if(kind==='tactics')tacticsProvider=provider;
  }
  ['pointerup','touchend','click','keydown'].forEach(type=>{
    document.addEventListener(type,ev=>{
      if(type==='keydown' && (ev.repeat || ev.key==='Escape'))return;
      if(!ctx || ctx.state!=='running')unlock();
    },{capture:true,passive:true});
  });
  document.addEventListener('click',ev=>{
    const target=ev.target;
    const b=target && target.closest && target.closest('button,[role="button"]');
    if(!b || b.disabled)return;
    setTimeout(()=>{
      if(performance.now()-lastEvent<120)return;
      play('tap');
    },0);
  },true);
  document.addEventListener('input',ev=>{if(ev.target && ev.target.dataset && ev.target.dataset.audioSetting==='volume')change(ev);});
  document.addEventListener('change',ev=>{if(ev.target && ev.target.dataset && ev.target.dataset.audioSetting && ev.target.dataset.audioSetting!=='volume')change(ev);});
  document.addEventListener('visibilitychange',()=>{
    if(!ctx)return;
    if(document.hidden){try{const p=ctx.suspend();if(p&&p.catch)p.catch(()=>{});}catch(e){}}
    else {try{const p=ctx.resume();if(p&&p.catch)p.catch(()=>{});}catch(e){}tick();}
  });
  window.addEventListener('storage',ev=>{
    if(ev.key!==KEY || !ev.newValue)return;
    try{settings=sanitize(JSON.parse(ev.newValue));saved=true;syncVolumes();tick();}catch(e){}
  });
  setInterval(tick,150);
  window.SpinnerAudio={
    configure,play,end,tick,unlock,settingsHtml,
    get settings(){return {...settings};},
    get legacySfxGain(){return settings.sfx?settings.volume/100:0;},
    debug(){return {started:!!ctx,context:ctx&&ctx.state,track:current&&current.name,wanted,format,ducked:ducted,
      duckGain:duckBus&&duckBus.gain.value,settings:{...settings},sting:!!sting,history:history.slice(),loaded:Array.from(buffers.keys())};}
  };
})();
