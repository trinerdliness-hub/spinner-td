/* Spinner TD - 2D manga intro controller with built-in 8-bit Web Audio chiptune (no audio files).
   Exposes window.SpinnerMangaIntro = { mount, skip, replay, seek }.
   Timeline: each hero pops out of their column to full screen, plays 3 comedy beats, then lands back. 9s+ the 3 lit columns merge into one seamless group poster. */
(function (global) {
  'use strict';

  var BEAT = 3;          // seconds per character
  var FINALE = 9;        // seconds when the title + controls appear
  var CHARS = [
    { key: 'fighter', num: '1', role: 'FIGHTER \u00B7 STR', name: 'Firewall Brute', img: 'img/portrait-firewall-brute.jpg',
      sfx: 'CLANG!', sfx2: 'CLANG!', from: 'from-left',
      caps: ['"ROLL INITIATIVE!"', '"WAIT\u2014WHAT\'S MY THAC0?!"', '"FRONT LINE! ...SORTA."'] },
    { key: 'cleric',  num: '2', role: 'CLERIC \u00B7 WIS',  name: 'SysAdmin',       img: 'img/portrait-sysadmin.jpg',
      sfx: 'BOING!', sfx2: 'BOING!', from: 'from-bottom',
      caps: ['"EXCUSE ME, HACKER?!"', '"MY CHIHUAHUA TAXES!!"', '"TURN UNDEAD? ...PATCHED!"'] },
    { key: 'mage',    num: '3', role: 'MAGE \u00B7 INT',    name: 'NetMage',        img: 'img/portrait-netmage.jpg',
      sfx: 'FZZT!', sfx2: 'FZZT! \u2593\u00A7\u00BF\u203D', from: 'from-right',
      caps: ['"ARCANE CODE... \u00BF\u00A7"', '"OOPS\u2014NEW SPELL!! \u00A1\u00A7"', '"MEANT TO DO THAT! \u203D\u00A7"'] }
  ];

  var current = null;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function panelHTML(c, i, imgBase) {
    var src = imgBase.replace(/\/?$/, '/') + c.img.replace(/^img\//, '');
    return '<div class="std-intro-panel ' + c.from + '" data-char="' + c.key + '" data-index="' + i + '">' +
      '<div class="std-intro-art">' +
        '<img class="std-intro-portrait" src="' + esc(src) + '" alt="' + esc(c.name) + '" draggable="false">' +
        '<span class="std-intro-badge">' + esc(c.role) + '</span>' +
        '<span class="std-intro-burst" aria-hidden="true"></span>' +
'<span class="std-intro-sfx"><span class="std-intro-sfx-base">' + esc(c.sfx) + '</span><span class="std-intro-sfx-beat2">' + esc(c.sfx2) + '</span></span>' +
        '<span class="std-intro-react" aria-hidden="true">?!</span>' +
      '</div>' +
      '<div class="std-intro-foot">' +
        '<span class="std-intro-name">' + esc(c.name.toUpperCase()) + '</span>' +
        '<span class="std-intro-caption">' + esc(c.caps[0]) + '</span>' +
      '</div>' +
      '<div class="std-intro-wait" aria-hidden="true"><span class="std-intro-waitnum">' + c.num + '</span><span class="std-intro-waitlabel">NEXT PANEL</span></div>' +
    '</div>';
  }

  /* ---------------- Tiny 8-bit synth (Web Audio API, generated live) ---------------- */
  function Chiptune() {
    var AC = global.AudioContext || global.webkitAudioContext;
    this.ctx = null;
    this.voices = [];
    this.noiseBuf = null;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
      var len = Math.floor(this.ctx.sampleRate * 1.0);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var d = this.noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; }
  }
  Chiptune.prototype.state = function () { return this.ctx ? this.ctx.state : 'unavailable'; };
  Chiptune.prototype.resume = function () {
    if (!this.ctx || this.ctx.state === 'running' || this.ctx.state === 'closed') return Promise.resolve();
    try { var p = this.ctx.resume(); return p && p.catch ? p.catch(function () {}) : Promise.resolve(); } catch (e) { return Promise.resolve(); }
  };
  Chiptune.prototype.track = function (node) {
    var v = this.voices; v.push(node);
    node.onended = function () { var k = v.indexOf(node); if (k >= 0) v.splice(k, 1); };
  };
  // Pitched voice: square / triangle / sawtooth, optional pitch slide and vibrato wobble.
  Chiptune.prototype.tone = function (o) {
    var ctx = this.ctx, t = o.t, dur = o.dur;
    var osc = ctx.createOscillator();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    var g = ctx.createGain();
    var vol = o.vol == null ? 0.5 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    if (o.hold) g.gain.setValueAtTime(vol, t + dur * o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(this.master);
    if (o.wobble) { // comical vibrato
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = o.wobble;
      lg.gain.value = o.depth || 25;
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t); lfo.stop(t + dur + 0.02);
      this.track(lfo);
    }
    osc.start(t); osc.stop(t + dur + 0.02);
    this.track(osc);
  };
  // Noise voice for clangs, fizzles and pops.
  Chiptune.prototype.noise = function (o) {
    var ctx = this.ctx, t = o.t, dur = o.dur;
    var src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    var f = ctx.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(o.f || 2000, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    f.Q.value = o.q || 1.2;
    var g = ctx.createGain();
    var vol = o.vol == null ? 0.4 : o.vol;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + dur + 0.02);
    this.track(src);
  };
  Chiptune.prototype.stopAll = function () {
    var list = this.voices.slice();
    this.voices.length = 0;
    list.forEach(function (n) { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} });
  };
  Chiptune.prototype.close = function () {
    this.stopAll();
    if (this.ctx && this.ctx.state !== 'closed') { try { var p = this.ctx.close(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  };
  Chiptune.prototype.setMuted = function (m) {
    if (!this.ctx) return;
    try { this.master.gain.setTargetAtTime(m ? 0 : 0.22, this.ctx.currentTime, 0.01); } catch (e) { this.master.gain.value = m ? 0 : 0.22; }
  };

  // Cue 0: Fighter - heroic 3-note brassy square rise + comical metallic CLANG wobble.
  // Cue 1: Cleric - bright upward arpeggio chime + goofy rubbery BOING slide.
  // Cue 2: Mage - rapid sci-fi pew-zap sweep + tiny comedic fizzle-pop.
  // Cue 3: Finale - ~1.5s upbeat Saturday-morning fanfare with a cheeky final cadence.
  Chiptune.prototype.cue = function (i) {
    if (!this.ctx || this.ctx.state === 'closed') return;
    var t = this.ctx.currentTime + 0.02, s = this, k;
    try {
      if (i === 0) {
        [196.00, 261.63, 329.63].forEach(function (f, n) { // G3 C4 E4
          s.tone({ t: t + n * 0.13, dur: n === 2 ? 0.32 : 0.14, type: 'square', f: f, vol: 0.45 });
          s.tone({ t: t + n * 0.13, dur: n === 2 ? 0.32 : 0.14, type: 'square', f: f * 1.006, vol: 0.18 }); // brassy detune
        });
        var c = t + 0.5;
        s.noise({ t: c, dur: 0.45, f: 3200, f2: 1400, q: 2.5, vol: 0.5 });
        s.tone({ t: c, dur: 0.6, type: 'square', f: 740, f2: 520, wobble: 11, depth: 60, vol: 0.28 });
        s.tone({ t: c, dur: 0.6, type: 'square', f: 1109, f2: 790, wobble: 13, depth: 80, vol: 0.16 });
      } else if (i === 1) {
        [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach(function (f, n) { // C5 E5 G5 C6 E6
          s.tone({ t: t + n * 0.075, dur: n === 4 ? 0.28 : 0.09, type: 'triangle', f: f, vol: 0.7 });
          s.tone({ t: t + n * 0.075, dur: 0.08, type: 'square', f: f * 2, vol: 0.08 });
        });
        var b = t + 0.48; // rubbery boing: down, up, down with fast wobble
        s.tone({ t: b, dur: 0.16, type: 'triangle', f: 420, f2: 150, vol: 0.75 });
        s.tone({ t: b + 0.16, dur: 0.14, type: 'triangle', f: 150, f2: 330, vol: 0.7 });
        s.tone({ t: b + 0.30, dur: 0.42, type: 'triangle', f: 330, f2: 120, wobble: 16, depth: 35, vol: 0.7 });
      } else if (i === 2) {
        for (k = 0; k < 3; k++) { // three quick pews
          s.tone({ t: t + k * 0.11, dur: 0.1, type: 'sawtooth', f: 1800 - k * 150, f2: 320, vol: 0.3 });
        }
        s.tone({ t: t + 0.33, dur: 0.22, type: 'square', f: 2400, f2: 180, vol: 0.28 });
        var z = t + 0.58; // fizzle-pop
        s.noise({ t: z, dur: 0.3, f: 5000, f2: 600, q: 0.8, vol: 0.35 });
        s.tone({ t: z + 0.05, dur: 0.06, type: 'square', f: 900, f2: 300, vol: 0.25 });
        s.tone({ t: z + 0.17, dur: 0.05, type: 'square', f: 1300, f2: 500, vol: 0.2 });
        s.tone({ t: z + 0.27, dur: 0.08, type: 'triangle', f: 220, f2: 90, vol: 0.5 });
      } else if (i === 3) {
        var step = 0.11;
        var lead = [523.25, 659.25, 783.99, 1046.50, 880.00, 1046.50, 1174.66, 1318.51]; // C E G C A C D E
        lead.forEach(function (f, n) {
          s.tone({ t: t + n * step, dur: step * 0.9, type: 'square', f: f, vol: 0.32 });
        });
        var bass = [130.81, 130.81, 196.00, 196.00, 174.61, 174.61, 196.00, 130.81];
        bass.forEach(function (f, n) {
          s.tone({ t: t + n * step, dur: step * 0.85, type: 'triangle', f: f, vol: 0.6 });
        });
        // cheeky final cadence: quick climb, a held chord, then a goofy downward "bwomp"
        var e = t + 8 * step;
        s.tone({ t: e, dur: 0.08, type: 'square', f: 1396.91, vol: 0.3 });
        s.tone({ t: e + 0.08, dur: 0.3, type: 'square', f: 1567.98, vol: 0.3 });
        s.tone({ t: e + 0.08, dur: 0.3, type: 'square', f: 1046.50, vol: 0.18 });
        s.tone({ t: e + 0.08, dur: 0.3, type: 'triangle', f: 261.63, vol: 0.55 });
        s.tone({ t: e + 0.4, dur: 0.22, type: 'square', f: 392.00, f2: 196.00, wobble: 14, depth: 20, vol: 0.35 });
        s.noise({ t: e + 0.4, dur: 0.12, f: 900, vol: 0.2 });
      }
    } catch (e) { /* audio is optional; never break the intro */ }
  };

  function mount(target, opts) {
    opts = opts || {};
    if (current) current.destroy();
    var host = typeof target === 'string' ? document.querySelector(target) : (target || document.body);
    var imgBase = opts.imgBase || 'img/';

    var root = document.createElement('div');
    root.className = 'std-intro';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Spinner TD intro');
    root.innerHTML =
      '<div class="std-intro-page">' +
        '<div class="std-intro-top">' +
          '<span class="std-intro-kicker">PORTAL OPEN \u00B7 NO PLAN</span>' +
          '<span class="std-intro-topbtns">' +
            '<button type="button" class="std-intro-sound" aria-pressed="false" aria-label="Toggle sound">\uD83D\uDD0A SFX</button>' +
            '<button type="button" class="std-intro-skip">SKIP &gt;&gt;</button>' +
          '</span>' +
        '</div>' +
        '<div class="std-intro-titlewrap"><div class="std-intro-title">' +
          '<span class="std-intro-titletext">SPINNER TD</span>' +
          '<span class="std-intro-subtitle">FIGHTER \u00B7 CLERIC \u00B7 MAGE (WINGING IT)</span>' +
        '</div></div>' +
        '<div class="std-intro-board">' +
        '<div class="std-intro-row">' + CHARS.map(function (c, i) {
          return '<div class="std-intro-slot" data-slot="' + i + '">' +
            '<span class="std-intro-lock" aria-hidden="true"><span class="std-intro-locknum">' + c.num + '</span></span>' +
            '<span class="std-intro-spark" aria-hidden="true"></span>' +
            panelHTML(c, i, imgBase) +
          '</div>';
        }).join('') + '</div>' +
        '<div class="std-intro-group" aria-hidden="true">' +
          '<div class="std-intro-group-stage">' +
            '<div class="std-intro-gcast">' +
              '<img class="std-intro-ghero g-fighter" src="' + esc(imgBase.replace(/\/?$/, '/') + 'portrait-firewall-brute-cut.png') + '" alt="Firewall Brute" draggable="false">' +
              '<img class="std-intro-ghero g-cleric" src="' + esc(imgBase.replace(/\/?$/, '/') + 'portrait-sysadmin-cut.png') + '" alt="SysAdmin" draggable="false">' +
              '<img class="std-intro-ghero g-mage" src="' + esc(imgBase.replace(/\/?$/, '/') + 'portrait-netmage-cut.png') + '" alt="NetMage" draggable="false">' +
            '</div>' +
          '</div>' +
          '<div class="std-intro-group-caption">' +
            '<span class="std-intro-gline1">"WAIT\u2014WHO READ THE MANUAL?!"</span>' +
            '<span class="std-intro-gline2">"NOT IT!!"</span>' +
          '</div>' +
        '</div>' +
        '</div>' +
        '<div class="std-intro-bottom">' +
          '<span class="std-intro-hint">TAP TO SKIP AHEAD</span>' +
          '<button type="button" class="std-intro-btn std-intro-play">TAP TO PLAY</button>' +
          '<button type="button" class="std-intro-btn std-intro-replay">REPLAY</button>' +
        '</div>' +
      '</div>';
    host.appendChild(root);

    var panels = Array.prototype.slice.call(root.querySelectorAll('.std-intro-panel'));
    var soundBtn = root.querySelector('.std-intro-sound');
    var reduceMotion = false;
    try { reduceMotion = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
    var state = { t: 0, start: 0, raf: 0, frozen: false, done: false, completed: false, cue: -1, muted: !!opts.muted, unlocked: false };

    var audio = new Chiptune();
    audio.setMuted(state.muted);

    function updateSoundBtn() {
      var locked = !!audio.ctx && !state.muted && audio.state() !== 'running';
      soundBtn.textContent = state.muted ? '\uD83D\uDD07 MUTE' : '\uD83D\uDD0A SFX';
      soundBtn.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
      soundBtn.classList.toggle('is-locked', locked);
      soundBtn.hidden = !audio.ctx;
    }
    function unlock() {
      if (!audio.ctx || state.muted) return;
      audio.resume().then(function () {
        if (audio.state() === 'running' && !state.unlocked) {
          state.unlocked = true;
          // If audio was blocked, play the cue for the beat currently on screen.
          if (state.cue >= 0 && !state.frozen) audio.cue(state.cue);
        }
        updateSoundBtn();
      });
    }
    if (audio.ctx) {
      audio.ctx.onstatechange = updateSoundBtn;
      unlock(); // try autoplay; browsers may keep it suspended until a gesture
    }
    updateSoundBtn();

    function cueFor(t) { return t >= FINALE ? 3 : Math.min(2, Math.floor(t / BEAT)); }

    // Each character's 3 seconds has 3 manga beats:
    //   beat 1 (0.0-0.9s): entrance / pop-in, opening setup caption
    //   beat 2 (0.9-2.1s): clumsy comedy stumble, SFX starburst, reaction caption
    //   beat 3 (2.1-3.0s): settled punchline pose and caption
    var BEAT2 = 0.9, BEAT3 = 2.1;
    function beatFor(local) { return local < BEAT2 ? 1 : (local < BEAT3 ? 2 : 3); }

    function smooth(u) {
      u = Math.min(1, Math.max(0, u));
      return u * u * (3 - 2 * u);
    }

    // Pop-out / land, relative to each hero's 3s slot:
    //   0.00-0.35 pop out to full screen
    //   0.35-2.65 full-screen comedy beats
    //   2.65-2.85 land back into the column
    //   2.85-3.00 landed, lit, sparking the next column
    function expandOf(i, t) {
      var s0 = i * BEAT;
      if (t < s0 || t >= FINALE) return 0;
      var local = t - s0;
      if (local < 0.35) return smooth(local / 0.35);
      if (local < 2.65) return 1;
      if (local < 2.85) return 1 - smooth((local - 2.65) / 0.20);
      return 0;
    }

    function render(t, silent) {
      state.t = t;
      var slots = Array.prototype.slice.call(root.querySelectorAll('.std-intro-slot'));
      panels.forEach(function (p, i) {
        var s0 = i * BEAT;
        var started = t >= s0;
        var landed = t >= s0 + 2.85;
        var exp = expandOf(i, t);
        if (reduceMotion && t < FINALE && started) {
          var localR = t - s0;
          if (localR < 2.65) exp = 1;
          else exp = 0;
        }
        if (t >= FINALE) { landed = true; exp = 0; started = true; }
        p.style.setProperty('--exp', exp.toFixed(4));
        var expanded = exp >= 0.45;
        p.classList.toggle('is-expanded', expanded);
        p.classList.toggle('is-away', started && !landed);
        // Hide the panel while its column is still locked, so the dim number shows.
        p.classList.toggle('is-locked', !started);
        p.classList.toggle('is-in', started);
        p.classList.toggle('is-lit', landed);

        var beat = 0;
        if (started) {
          if (landed) beat = 3;
          else beat = beatFor(Math.max(0, t - s0));
        }
        if (p.getAttribute('data-beat') !== String(beat)) {
          p.setAttribute('data-beat', String(beat));
          p.querySelector('.std-intro-caption').textContent = CHARS[i].caps[Math.max(0, beat - 1)];
        }

        var slot = slots[i];
        if (slot) {
          slot.classList.toggle('is-lit', landed);
          slot.classList.toggle('is-locked', !started);
          // Spark the next column as this hero lands (2.80s into the slot through the handoff).
          var spark = 0;
          if (i > 0) {
            var landAt = (i - 1) * BEAT + 2.72;
            if (t >= landAt && t < landAt + 0.55) {
              var su = (t - landAt) / 0.55;
              spark = su < 0.28 ? su / 0.28 : 1 - (su - 0.28) / 0.72;
              spark = Math.max(0, Math.min(1, spark));
            }
          }
          if (i === 2 && t >= 8.75 && t < 9.15) {
            spark = Math.max(spark, 1 - Math.abs((t - 8.75) / 0.40 * 2 - 1));
          }
          if (reduceMotion) spark = (i > 0 && t >= (i - 1) * BEAT + 2.85 && t < i * BEAT + 0.35) ? 1 : 0;
          slot.style.setProperty('--spark', Math.max(0, spark).toFixed(3));
          slot.classList.toggle('is-spark', spark > 0.05);
        }
      });

      root.classList.toggle('is-finale', t >= FINALE);
      // 9.0s-10.2s: the 3 lit columns merge into one seamless group poster.
      // 10.2s-10.6s: the squad punchline pops in.
      var gp = 0, gq = 0;
      if (t >= FINALE) {
        var gu = Math.min(1, Math.max(0, (t - FINALE) / 1.2));
        gp = smooth(gu);
        gq = Math.min(1, Math.max(0, (t - FINALE - 1.2) / 0.4));
        if (reduceMotion) { gp = 1; gq = 1; }
      }
      root.style.setProperty('--std-gp', gp.toFixed(4));
      root.style.setProperty('--std-gq', gq.toFixed(4));
      root.classList.remove('is-solo');
      panels.forEach(function (p) { p.classList.remove('is-solo-active'); });
      state.done = t >= FINALE;
      var c = cueFor(t);
      if (c !== state.cue) {
        state.cue = c;
        if (!silent && !state.frozen && !state.muted) {
          if (audio.state() === 'running') audio.cue(c);
          else state.unlocked = false;
        }
      }
    }

    function tick(now) {
      if (state.frozen) return;
      var t = (now - state.start) / 1000;
      render(t);
      if (t < FINALE + 2.2) state.raf = requestAnimationFrame(tick);
    }

    function play() {
      cancelAnimationFrame(state.raf);
      audio.stopAll();
      state.frozen = false;
      state.cue = -1;
      root.classList.remove('is-frozen');
      panels.forEach(function (p) { p.classList.remove('is-in'); });
      render(0, true);
      state.start = performance.now();
      unlock();
      if (!state.muted && audio.state() === 'running') { audio.cue(0); state.unlocked = true; }
      state.raf = requestAnimationFrame(tick);
    }

    function finish(reason) {
      if (state.completed) return;
      state.completed = true;
      cancelAnimationFrame(state.raf);
      audio.stopAll();
      if (typeof opts.onIntroComplete === 'function') opts.onIntroComplete(reason || 'done');
      if (opts.autoRemove !== false) { audio.close(); root.remove(); if (current === api) current = null; }
    }

    function skip() {
      audio.stopAll();
      if (!state.done) { // first skip jumps to the finale so the squad + title are seen
        cancelAnimationFrame(state.raf);
        state.frozen = true;
        root.classList.add('is-frozen');
        render(FINALE + 1.8, true); // settled group shot, punchline and title
        return;
      }
      finish('skip');
    }

    function seek(sec) {
      cancelAnimationFrame(state.raf);
      audio.stopAll();
      state.frozen = true;
      root.classList.add('is-frozen');
      panels.forEach(function (p) { p.classList.remove('is-in'); });
      render(Math.max(0, Number(sec) || 0), true);
      return api;
    }

    function setMuted(m) {
      state.muted = !!m;
      audio.setMuted(state.muted);
      if (state.muted) audio.stopAll(); else unlock();
      updateSoundBtn();
      return state.muted;
    }

    soundBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!state.muted && audio.ctx && audio.state() !== 'running') { unlock(); return; } // locked: first tap turns sound on
      setMuted(!state.muted);
    });
    root.querySelector('.std-intro-skip').addEventListener('click', function (e) { e.stopPropagation(); skip(); });
    root.querySelector('.std-intro-play').addEventListener('click', function (e) { e.stopPropagation(); finish('play'); });
    root.querySelector('.std-intro-replay').addEventListener('click', function (e) { e.stopPropagation(); state.completed = false; play(); });
    root.addEventListener('click', function () {
      unlock(); // any tap counts as the user gesture that unlocks audio
      // Tap anywhere before the finale jumps to the next beat.
      if (state.done) return;
      var next = (Math.floor(state.t / BEAT) + 1) * BEAT;
      cancelAnimationFrame(state.raf);
      audio.stopAll();
      if (state.frozen) { render(next, true); return; }
      state.start = performance.now() - next * 1000;
      render(next);
      state.raf = requestAnimationFrame(tick);
    });

    var api = {
      root: root,
      skip: skip,
      replay: function () { state.completed = false; play(); return api; },
      seek: seek,
      setMuted: setMuted,
      isMuted: function () { return state.muted; },
      audioState: function () { return audio.state(); },
      destroy: function () { cancelAnimationFrame(state.raf); audio.close(); root.remove(); if (current === api) current = null; },
      time: function () { return state.t; }
    };
    current = api;
    play();
    return api;
  }

  function need() { if (!current) throw new Error('SpinnerMangaIntro: call mount() first'); return current; }

  global.SpinnerMangaIntro = {
    mount: mount,
    skip: function () { return need().skip(); },
    replay: function () { return need().replay(); },
    seek: function (sec) { return need().seek(sec); }
  };
  global.__INTRO = global.SpinnerMangaIntro; // alias for test scripts
})(window);
