/* Spinner TD v5.0.0-alpha.8: ASL word-sign hand illustrations (inline SVG handshape + motion arrows).
   Shown AFTER the learner answers, so the picture never gives away the answer. pack-asl.json is not modified. */
(function () {
  'use strict';
  const INK = '#1f2937', SKIN = '#fcd9b6', ARROW = '#1f6bff';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- hand shapes (drawn upright, wrist at bottom, centered on 0,0; ~60 wide x 90 tall) ----------
  const st = 'stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const HANDS = {
    // flat open palm, fingers together
    flat: () => '<path d="M-22 30 L-22 -18 Q-22 -30 -14 -30 Q-8 -30 -8 -20 L-8 -40 Q-8 -50 0 -50 Q7 -50 7 -40 L7 -38 Q7 -47 14 -47 Q21 -47 21 -37 L21 -30 Q21 -38 27 -37 Q33 -36 32 -27 L30 8 Q30 22 24 34 L22 46 L-18 46 L-20 34 Z" fill="' + SKIN + '" ' + st + '/>' +
      '<path d="M-22 -4 Q-34 -8 -36 -20 Q-37 -28 -30 -27 Q-25 -26 -22 -16" fill="' + SKIN + '" ' + st + '/><path d="M-7 -18 L-7 8 M7 -18 L7 8 M21 -14 L21 8" fill="none" ' + st + ' stroke-width="2"/>',
    // flat B-hand seen from the side (edge view) for chopping
    edge: () => '<path d="M-10 44 L-12 -20 Q-12 -46 0 -48 Q12 -46 12 -20 L10 44 Z" fill="' + SKIN + '" ' + st + '/><path d="M-4 -40 L-4 20" fill="none" ' + st + ' stroke-width="2"/>',
    fist: () => '<path d="M-24 10 Q-26 -22 -10 -28 L16 -28 Q28 -26 27 -10 L27 20 Q26 34 18 44 L-16 44 Q-25 34 -24 20 Z" fill="' + SKIN + '" ' + st + '/>' +
      '<path d="M-10 -27 L-10 -8 M2 -28 L2 -8 M14 -27 L14 -8" fill="none" ' + st + ' stroke-width="2"/><path d="M-24 4 Q-8 -2 10 4 Q20 6 26 2" fill="none" ' + st + ' stroke-width="2.4"/>',
    thumbsup: () => '<path d="M-24 10 Q-26 -18 -12 -24 L14 -26 Q27 -24 27 -8 L27 20 Q26 34 18 44 L-16 44 Q-25 34 -24 20 Z" fill="' + SKIN + '" ' + st + '/>' +
      '<path d="M-12 -22 L-14 -46 Q-14 -56 -6 -56 Q2 -56 2 -46 L2 -24" fill="' + SKIN + '" ' + st + '/><path d="M-10 -26 L-10 -8 M2 -8 L14 -8" fill="none" ' + st + ' stroke-width="2"/>',
    point: () => '<path d="M-22 14 Q-24 -10 -12 -16 L14 -16 Q26 -14 26 0 L26 22 Q25 34 17 44 L-15 44 Q-24 34 -22 22 Z" fill="' + SKIN + '" ' + st + '/>' +
      '<path d="M-12 -14 L-12 -46 Q-12 -56 -4 -56 Q4 -56 4 -46 L4 -14" fill="' + SKIN + '" ' + st + '/><path d="M4 -4 Q16 -8 24 -2" fill="none" ' + st + ' stroke-width="2"/>',
    nohand: () => '<path d="M-22 16 Q-24 -8 -12 -14 L16 -14 Q26 -12 26 2 L26 22 Q25 34 17 44 L-15 44 Q-24 34 -22 22 Z" fill="' + SKIN + '" ' + st + '/>' +
      '<path d="M-12 -12 L-20 -40 Q-22 -48 -15 -50 Q-9 -51 -7 -43 L-1 -18" fill="' + SKIN + '" ' + st + '/><path d="M-1 -16 L-4 -44 Q-5 -52 2 -53 Q9 -53 9 -45 L11 -16" fill="' + SKIN + '" ' + st + '/>' +
      '<path d="M14 0 L30 -8 Q37 -10 38 -3 Q38 3 31 5 L18 10" fill="' + SKIN + '" ' + st + '/>',
    flato: () => '<path d="M-20 40 Q-26 10 -16 -6 Q-22 -24 -10 -36 Q0 -46 12 -38 Q26 -30 20 -12 Q28 6 22 40 Z" fill="' + SKIN + '" ' + st + '/>' +
      '<path d="M-8 -22 Q0 -34 10 -24" fill="none" ' + st + ' stroke-width="2"/><path d="M-12 -6 Q0 2 16 -6" fill="none" ' + st + ' stroke-width="2"/>',
    cshape: () => '<path d="M-6 -40 Q22 -44 26 -20 L20 -18 Q16 -34 -4 -32 Q-22 -28 -20 0 Q-20 26 -2 30 Q16 30 20 16 L27 18 Q22 42 -4 40 Q-30 36 -30 0 Q-30 -36 -6 -40 Z" fill="' + SKIN + '" ' + st + '/>',
    bent: () => '<path d="M-22 18 Q-24 -4 -12 -10 L16 -10 Q26 -8 26 6 L26 24 Q25 36 17 44 L-15 44 Q-24 36 -22 24 Z" fill="' + SKIN + '" ' + st + '/>' +
      '<path d="M-14 -8 L-16 -30 Q-16 -40 -4 -42 L18 -40 Q26 -38 24 -30 L8 -26 L8 -10" fill="' + SKIN + '" ' + st + '/>',
    xhand: () => '<path d="M-20 16 Q-22 -6 -10 -12 L14 -12 Q25 -10 25 4 L25 22 Q24 34 16 44 L-14 44 Q-23 34 -20 22 Z" fill="' + SKIN + '" ' + st + '/>' +
      '<path d="M-8 -10 Q-12 -26 -6 -36 Q0 -44 8 -36 Q10 -26 4 -18" fill="none" stroke="' + SKIN + '" stroke-width="12" stroke-linecap="round"/><path d="M-8 -10 Q-12 -26 -6 -36 Q0 -44 8 -36 Q10 -26 4 -18" fill="none" ' + st + ' stroke-width="2.6"/>',
    claw: () => '<path d="M-22 22 Q-24 0 -12 -8 L16 -8 Q26 -6 26 8 L26 24 Q25 36 17 44 L-15 44 Q-24 36 -22 26 Z" fill="' + SKIN + '" ' + st + '/>' +
      '<path d="M-14 -6 Q-20 -26 -10 -34 M-2 -8 Q-6 -32 4 -38 M10 -6 Q10 -28 20 -32" fill="none" stroke="' + SKIN + '" stroke-width="11" stroke-linecap="round"/><path d="M-14 -6 Q-20 -26 -10 -34 M-2 -8 Q-6 -32 4 -38 M10 -6 Q10 -28 20 -32" fill="none" ' + st + ' stroke-width="2.4"/>',
  };
  function hand(kind, x, y, rot, scale, mirror) {
    const s = scale || 1;
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + (mirror ? -s : s) + ' ' + s + ')">' + (HANDS[kind] || HANDS.flat)() + '</g>';
  }
  // curved / straight motion arrow
  function arrow(d, hx, hy, ang, label) {
    const a = (ang || 0) * Math.PI / 180, L = 13;
    const p1 = [hx - L * Math.cos(a - 0.5), hy - L * Math.sin(a - 0.5)], p2 = [hx - L * Math.cos(a + 0.5), hy - L * Math.sin(a + 0.5)];
    return '<path d="' + d + '" fill="none" stroke="' + ARROW + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="none" opacity=".92"/>' +
      '<path d="M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' L' + hx + ' ' + hy + ' L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + '" fill="none" stroke="' + ARROW + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
      (label ? '<text x="' + hx + '" y="' + hy + '"></text>' : '');
  }
  function torso(cx) { // head + shoulders outline as location reference
    return '<g opacity=".55"><circle cx="' + cx + '" cy="58" r="30" fill="#f3f4f6" stroke="#9ca3af" stroke-width="2.5"/>' +
      '<path d="M' + (cx - 14) + ' 86 L' + (cx - 18) + ' 104 Q' + (cx - 70) + ' 112 ' + (cx - 80) + ' 170 L' + (cx - 80) + ' 250 L' + (cx + 80) + ' 250 L' + (cx + 80) + ' 170 Q' + (cx + 70) + ' 112 ' + (cx + 18) + ' 104 L' + (cx + 14) + ' 86" fill="#eef2ff" stroke="#9ca3af" stroke-width="2.5"/>' +
      '<circle cx="' + (cx - 10) + '" cy="56" r="2.5" fill="#6b7280"/><circle cx="' + (cx + 10) + '" cy="56" r="2.5" fill="#6b7280"/><path d="M' + (cx - 8) + ' 70 Q' + cx + ' 76 ' + (cx + 8) + ' 70" fill="none" stroke="#6b7280" stroke-width="2"/></g>';
  }
  function mouth(cx, y) { return '<path d="M' + (cx - 8) + ' ' + y + ' Q' + cx + ' ' + (y + 6) + ' ' + (cx + 8) + ' ' + y + '" fill="none" stroke="#6b7280" stroke-width="2"/>'; }


  // ---------- v5.0.0-alpha.8 redraw: dedicated clean drawings for HELP, NO, STOP, MORE, FRIEND ----------
  const F = 'fill="' + SKIN + '" ' + st;
  const LN = 'fill="none" ' + st + ' stroke-width="2.2"';
  // Horizontal flat open palm, palm up, wrist on the LEFT, fingertips on the RIGHT (local coords).
  function palmUpH() {
    return '<path d="M-78 -14 L-30 -16 Q-10 -24 14 -22 L62 -22 Q76 -22 76 -13 Q76 -5 64 -5 L66 -4 Q78 -3 78 6 Q78 14 66 14 L64 15 Q74 17 72 25 Q70 32 58 31 L10 30 Q-14 32 -32 24 L-78 22 Z" ' + F + '/>' +
      '<path d="M-30 -16 Q-34 -30 -22 -36 Q-12 -40 -8 -30 Q-6 -22 2 -20" ' + F + '/>' +
      '<path d="M60 -13 L30 -13 M62 5 L32 5 M58 23 L30 23 M-30 4 L-8 4" ' + LN + '/>';
  }
  // Closed "A" fist with thumb straight up, front view (local coords, wrist at bottom).
  function aFistUp() {
    return '<path d="M-30 6 Q-32 -22 -14 -26 L20 -26 Q34 -24 34 -6 L34 18 Q33 32 24 40 L-22 40 Q-31 30 -30 18 Z" ' + F + '/>' +
      '<path d="M-16 -24 L-18 -50 Q-18 -62 -8 -62 Q2 -62 2 -50 L2 -25" ' + F + '/>' +
      '<path d="M-12 -8 L20 -8 M-12 4 L22 4 M-12 16 L22 16" ' + LN + '/>' +
      '<path d="M-30 2 Q-14 -6 6 0" ' + LN + '/>';
  }
  function g(inner, x, y, sc) { return '<g transform="translate(' + x + ' ' + y + ')' + (sc ? ' scale(' + sc + ')' : '') + '">' + inner + '</g>'; }
  function boldArrow(d, hx, hy, ang) {
    const a = ang * Math.PI / 180, L = 17;
    const p1 = [hx - L * Math.cos(a - 0.48), hy - L * Math.sin(a - 0.48)], p2 = [hx - L * Math.cos(a + 0.48), hy - L * Math.sin(a + 0.48)];
    return '<path d="' + d + '" fill="none" stroke="' + ARROW + '" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' L' + hx + ' ' + hy + ' L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + '" fill="none" stroke="' + ARROW + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function drawHelp() {
    return g(palmUpH(), 140, 196) +
      g(aFistUp(), 138, 132, 1.0) +
      boldArrow('M252 206 L252 112', 252, 112, -90) +
      '<path d="M236 206 L268 206" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 4"/>';
  }
  // NO: side-view hand, wrist at left. mode 'open' = fingers extended above thumb; 'closed' = fingers shut on thumb.
  function noSide(closed) {
    const wrist = '<path d="M-72 -20 L-34 -22 Q-16 -26 -4 -24 L-4 24 Q-18 28 -36 24 L-72 22 Z" ' + F + '/>';
    if (!closed) {
      return wrist +
        // index + middle fingers extended to the right, slightly apart, above the thumb
        '<path d="M-6 -24 L62 -30 Q76 -31 76 -21 Q76 -12 63 -11 L-4 -8 Z" ' + F + '/>' +
        '<path d="M-4 -8 L64 -10 Q77 -10 77 0 Q77 9 64 9 L-2 8 Z" ' + F + '/>' +
        // thumb sticking out forward-down on the right, separate
        '<path d="M-6 12 Q20 14 40 26 Q52 33 44 42 Q36 48 26 40 Q10 30 -8 28 Z" ' + F + '/>' +
        '<path d="M28 -20 L28 -11" ' + LN + '/>';
    }
    return wrist +
      // fingers swung down and shut, tips meeting the thumb tip (beak closed)
      '<path d="M-6 -24 Q40 -26 62 4 Q70 16 60 24 Q50 30 42 20 Q28 -2 -4 -4 Z" ' + F + '/>' +
      '<path d="M-4 -4 Q30 -4 48 16 Q54 24 46 30 Q38 34 32 26 Q18 12 -2 10 Z" ' + F + '/>' +
      '<path d="M-6 14 Q22 16 44 26 Q56 32 48 40 Q40 46 30 38 Q12 30 -8 28 Z" ' + F + '/>' +
      '<circle cx="50" cy="30" r="3" fill="#f4b98a" stroke="' + INK + '" stroke-width="1.6"/>';
  }

  function drawNo() {
    return '<text x="76" y="52" text-anchor="middle" font-size="13" font-weight="700" fill="#64748b" font-family="system-ui, sans-serif">open</text>' +
      '<text x="226" y="52" text-anchor="middle" font-size="13" font-weight="700" fill="#64748b" font-family="system-ui, sans-serif">closed</text>' +
      g(noSide(false), 76, 136, 0.9) +
      g(noSide(true), 226, 136, 0.9) +
      boldArrow('M138 120 L166 120', 166, 120, 0) +
      boldArrow('M124 92 Q140 100 138 116', 138, 116, 80) +
      boldArrow('M126 190 Q140 184 140 170', 140, 170, -80);
  }

  // STOP: vertical flat hand (front view) chopping down onto horizontal palm.
  function verticalFlat() {
    return '<path d="M-26 -70 L-26 -6 Q-26 6 -16 6 L22 6 Q30 6 30 -6 L30 -62 Q30 -72 22 -72 Q15 -72 15 -63 L15 -74 Q15 -84 7 -84 Q-1 -84 -1 -74 L-1 -72 Q-1 -81 -9 -81 Q-17 -81 -17 -72 L-17 -70 Q-17 -78 -22 -77 Q-27 -76 -26 -70 Z" ' + F + '/>' +
      '<path d="M-15 -60 L-15 -10 M-1 -62 L-1 -10 M15 -52 L15 -10" ' + LN + '/>' +
      '<path d="M-26 -44 Q-40 -46 -42 -58 Q-43 -66 -36 -65 Q-30 -64 -26 -56" ' + F + '/>';
  }
  function drawStop() {
    return g(palmUpH(), 138, 196) +
      g(verticalFlat(), 140, 160) +
      boldArrow('M250 76 L250 150', 250, 150, 90);
  }
  // MORE: flattened-O hand seen from the side, fingertips gathered at the RIGHT (local coords).
  function flatOSide(mirror) {
    const inner =
      // wrist + back of hand
      '<path d="M-70 -22 L-34 -26 Q-10 -30 6 -26 L8 24 Q-12 28 -34 24 L-70 22 Z" ' + F + '/>' +
      // four fingers curving down and right, tips gathered at one point
      '<path d="M2 -26 Q34 -28 52 -8 Q60 0 54 6 L44 2 Q30 -14 4 -12 Z" ' + F + '/>' +
      '<path d="M4 -12 Q30 -12 46 2 Q54 8 48 14 L40 10 Q26 0 6 0 Z" ' + F + '/>' +
      // thumb coming up from below to meet the fingertips
      '<path d="M4 24 Q28 24 46 12 Q56 6 52 0 Q48 -6 40 0 Q24 10 4 10 Z" ' + F + '/>' +
      '<circle cx="52" cy="4" r="4" fill="#f4b98a" stroke="' + INK + '" stroke-width="1.8"/>';
    return mirror ? '<g transform="scale(-1 1)">' + inner + '</g>' : inner;
  }

  function drawMore() {
    return torso(150).replace('<g opacity=".55">', '<g opacity=".35">') +
      g(flatOSide(false), 84, 160, 0.95) +
      g(flatOSide(true), 216, 160, 0.95) +
      boldArrow('M96 96 L134 96', 134, 96, 0) +
      boldArrow('M204 96 L166 96', 166, 96, 180);
  }
  // FRIEND: hooked index finger (X hand). dir=1 hook opens to the right.
  function hookFinger() {
    // fist with index finger up, bent forward into a clear hook (tip curls right and down)
    const hook = 'M-6 -4 L-6 -40 Q-6 -60 12 -60 Q30 -60 30 -44 Q30 -32 20 -30';
    return '<path d="M-28 46 L-28 6 Q-28 -8 -14 -10 L16 -10 Q30 -8 30 6 L30 46 Z" ' + F + '/>' +
      '<path d="M-26 6 Q0 -2 28 6" ' + LN + '/>' +
      '<path d="' + hook + '" fill="none" stroke="' + INK + '" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + hook + '" fill="none" stroke="' + SKIN + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function drawFriend() {
    // left hook curls right; right hand turned over so its hook curls left; the two hooks catch each other in the middle.
    const left = g(hookFinger(), 124, 166, 1.0);
    const right = '<g transform="translate(176 122) rotate(180)">' + hookFinger() + '</g>';
    return left + right +
      boldArrow('M108 60 A44 22 0 1 1 194 62', 194, 62, 75) +
      '<text x="150" y="240" text-anchor="middle" font-size="12" font-weight="700" fill="#64748b" font-family="system-ui, sans-serif">hook, switch, hook again</text>';
  }




  // ---------- sign catalogue keyed by pack-asl.json question id ----------
  const SIGNS = {
    'ASL-WK-001': { name: 'GET ATTENTION (wave)', body: true, note: 'Wave an open hand in the person\'s line of sight, or give a light shoulder tap.',
      draw: () => torso(150) + hand('flat', 232, 70, 10, 0.9) + arrow('M262 40 Q282 62 262 90', 262, 90, 125) + arrow('M206 92 Q190 66 206 38', 206, 38, -60) },
    'ASL-WK-011': { name: 'GET ATTENTION (wave)', body: true, note: 'Across the floor: wave within their field of vision, or ask someone nearby for a light shoulder tap.',
      draw: () => torso(150) + hand('flat', 232, 70, 10, 0.9) + arrow('M262 40 Q282 62 262 90', 262, 90, 125) + arrow('M206 92 Q190 66 206 38', 206, 38, -60) },
    'ASL-WK-002': { name: 'THANK YOU', body: true, note: 'Flat hand starts at the lips/chin and moves forward toward the person.',
      draw: () => torso(120) + hand('flat', 128, 104, 150, 0.8) + arrow('M160 100 Q200 104 236 126', 236, 126, 30) + hand('flat', 150, 120, 120, 0.55) .replace('<g ', '<g opacity=".35" ') },
    'ASL-WK-003': { name: 'PLEASE', body: true, note: 'Flat open hand rubs in a circle on the chest.',
      draw: () => torso(150) + hand('flat', 150, 160, 0, 0.85) + arrow('M150 112 A34 34 0 1 1 118 150', 118, 150, 100) },
    'ASL-WK-004': { name: 'SORRY', body: true, note: 'Closed fist (S handshape) circles on the chest. Same circle as PLEASE, different handshape.',
      draw: () => torso(150) + hand('fist', 150, 160, 0, 0.9) + arrow('M150 112 A34 34 0 1 1 118 150', 118, 150, 100) },
    'ASL-WK-005': { name: 'HELP', note: 'Thumbs-up fist rests on the other flat palm; both hands rise together.',
      draw: () => drawHelp() },
    'ASL-PA-06': { name: 'HELP', note: 'Thumbs-up fist rests on the other flat palm; both hands rise together.',
      draw: () => drawHelp() },
    'ASL-WK-006': { name: 'YES', note: 'S-hand fist nods up and down at the wrist, like a head nodding.',
      draw: () => hand('fist', 150, 120, 0, 1.0) + '<path d="M138 168 L162 168 L166 220 L134 220 Z" fill="' + SKIN + '" ' + st + '/>' + arrow('M215 100 Q240 130 215 165', 215, 165, 115) + arrow('M215 165 Q240 135 215 100', 215, 100, -65) },
    'ASL-WK-007': { name: 'NO', note: 'Index and middle fingers close down onto the thumb.',
      draw: () => drawNo() },
    'ASL-WK-010': { name: 'STOP', note: 'Little-finger edge of one flat hand chops down onto the palm of the other flat hand.',
      draw: () => drawStop() },
    'ASL-PA-01': { name: 'GO + WHERE', note: 'Both index fingers point and swing forward (GO); WHERE: index finger wags side to side. WH-question: eyebrows lowered.',
      draw: () => hand('point', 90, 160, -20, 0.9) + hand('point', 150, 140, 10, 0.9) + arrow('M120 110 Q150 80 190 90', 190, 90, 15) + hand('point', 235, 160, 0, 0.85) + arrow('M215 90 Q235 76 258 90', 258, 90, 40) },
    'ASL-PA-02': { name: 'ME + WORK + WHERE', body: true, note: 'Point to yourself (ME), tap the wrists for WORK (fists, dominant on top), then WHERE. Eyebrows lowered.',
      draw: () => torso(150) + hand('point', 150, 170, 180, 0.7) + hand('fist', 100, 215, 90, 0.6) + hand('fist', 196, 205, -90, 0.6) + arrow('M196 180 L196 196', 196, 200, 90) },
    'ASL-PA-03': { name: 'FINISH / DONE', note: 'Both open hands, palms facing you, flip outward so the palms face forward.',
      draw: () => hand('flat', 100, 140, -10, 0.9, true) + hand('flat', 200, 140, 10, 0.9) + arrow('M80 200 Q60 180 62 150', 62, 150, -80) + arrow('M220 200 Q240 180 238 150', 238, 150, -100) },
    'ASL-PA-08': { name: 'WORK + FINISH', note: 'WORK: two fists, dominant taps the wrist of the other. FINISH: both open hands flip outward.',
      draw: () => hand('fist', 80, 110, 90, 0.65) + hand('fist', 120, 90, -90, 0.65) + hand('flat', 180, 170, -10, 0.75, true) + hand('flat', 245, 170, 10, 0.75) + arrow('M215 225 Q190 215 190 195', 190, 195, -80) },
    'ASL-PA-04': { name: 'MORE', note: 'Fingertips of both flattened O-hands tap together.',
      draw: () => drawMore() },
    'ASL-PA-05': { name: 'BROKEN', note: 'Both S-hands start together, then twist outward apart, as if snapping something.',
      draw: () => hand('fist', 110, 140, -30, 0.95) + hand('fist', 190, 140, 30, 0.95) + arrow('M90 90 Q60 110 62 150', 62, 150, 100) + arrow('M210 90 Q240 110 238 150', 238, 150, 80) },
    'ASL-PA-07': { name: 'BREAK + WHEN', note: 'BREAK: both hands held in loose B shape break apart at the wrists. WHEN: index finger circles, then touches the other index finger.',
      draw: () => hand('flat', 90, 130, 120, 0.8) + hand('flat', 150, 130, -120, 0.8) + hand('point', 225, 160, 0, 0.8) + arrow('M225 84 A26 20 0 1 1 206 104', 206, 104, 110) },
    'ASL-PA-09': { name: 'AGAIN / SLOW + PLEASE', note: 'AGAIN: bent hand taps into the opposite palm. SLOW: one hand slides slowly up the back of the other. Add PLEASE.',
      draw: () => hand('flat', 110, 180, 90, 0.9) + hand('bent', 110, 105, 180, 0.85) + arrow('M110 60 L110 72', 110, 76, 90) + hand('flat', 220, 170, 0, 0.8) + arrow('M250 200 L250 130', 250, 130, -90) },
    'ASL-PA-10': { name: 'UNDERSTAND', body: true, note: 'S-hand at the forehead flicks the index finger up, like a light bulb turning on.',
      draw: () => torso(150) + hand('fist', 176, 62, 0, 0.6) + hand('point', 180, 40, 0, 0.42) .replace('<g ', '<g opacity=".45" ') + arrow('M206 64 Q214 44 204 28', 204, 28, -70) },
    'ASL-PA-11': { name: 'ME + LEARN + A-S-L', body: true, note: 'LEARN: grab from the open palm and lift up to the forehead.',
      draw: () => torso(150) + hand('flat', 196, 170, 90, 0.75) + hand('flato', 178, 80, 0, 0.6) + arrow('M232 160 Q250 120 226 86', 226, 86, -60) },
    'ASL-EV-01': { name: 'COLD + BEER', body: true, note: 'COLD: both S-hands shiver near the body. BEER: B-hand rubs down the cheek twice.',
      draw: () => torso(150) + hand('fist', 92, 160, 0, 0.7) + hand('fist', 208, 160, 0, 0.7) + arrow('M76 140 L70 150 L80 160 L70 172', 70, 172, 120) + arrow('M224 140 L230 150 L220 160 L230 172', 230, 172, 60) + hand('flat', 186, 72, 30, 0.5) },
    'ASL-EV-02': { name: 'COFFEE', note: 'One S-hand circles on top of the other S-hand, like an old coffee grinder.',
      draw: () => hand('fist', 150, 190, 90, 0.9) + hand('fist', 150, 125, -90, 0.9) + arrow('M150 70 A34 22 0 1 1 118 92', 118, 92, 110) },
    'ASL-EV-03': { name: 'HUNGRY', body: true, note: 'C-hand moves down the center of the chest.',
      draw: () => torso(150) + hand('cshape', 150, 135, 0, 0.85) + arrow('M215 120 L215 200', 215, 200, 90) },
    'ASL-EV-04': { name: 'TIRED', body: true, note: 'Both bent hands touch the chest with fingertips, then droop forward and down.',
      draw: () => torso(150) + hand('bent', 124, 150, 180, 0.7) + hand('bent', 176, 150, 180, 0.7) + arrow('M104 180 Q110 210 130 222', 130, 222, 30) + arrow('M196 180 Q190 210 170 222', 170, 222, 150) },
    'ASL-EV-05': { name: 'WEEKEND (WEEK + END)', note: 'WEEK: index finger slides across the non-dominant palm. END: flat hand slides across and drops off the fingertips.',
      draw: () => hand('flat', 130, 150, 0, 0.95) + hand('point', 110, 150, 180, 0.7) + arrow('M90 100 L190 100', 190, 100, 0) },
    'ASL-EV-06': { name: 'HOME', body: true, note: 'Flattened O-hand touches the cheek near the mouth, then moves to the cheek near the ear.',
      draw: () => torso(150) + hand('flato', 168, 80, -60, 0.55) + arrow('M176 92 Q196 84 206 66', 206, 66, -60) },
    'ASL-EV-07': { name: 'FRIEND', note: 'Index fingers of both X-hands hook together, then switch and hook again.',
      draw: () => drawFriend() },
  };

  function svgFor(id) {
    const s = SIGNS[id]; if (!s) return '';
    return '<div class="aslWordFig" data-asl-sign="' + esc(id) + '" data-sign-name="' + esc(s.name) + '"><svg viewBox="0 0 300 250" role="img" aria-label="ASL sign diagram: ' + esc(s.name) + '">' +
      '<rect x="0" y="0" width="300" height="250" fill="#ffffff"/>' +
      '<text x="150" y="24" text-anchor="middle" font-size="17" font-weight="800" fill="' + INK + '" font-family="system-ui, sans-serif">' + esc(s.name) + '</text>' +
      '<g transform="translate(0 6)">' + s.draw() + '</g></svg></div>' +
      '<div class="aslWordNote">Blue arrow = movement. ' + esc(s.note) + '</div>';
  }
  function isWordSign(q) { return !!q && q.pack === 'asl' && !!SIGNS[q.id]; }

  function injectModal() {
    try {
      const q = window.__TD && null;
      const after = document.getElementById('qAfter');
      if (!after || !after.innerHTML.trim()) return;
      const cur = window.__aslCurQ;
      if (!cur || !isWordSign(cur)) return;
      if (after.querySelector('.aslWordFig')) return;
      after.insertAdjacentHTML('afterbegin', svgFor(cur.id));
    } catch (e) { /* optional visual */ }
  }

  // game.js is wrapped in an IIFE, so askQuestion/QA are not reachable. Identify the open question by its prompt text.
  let ASL_ALL = [];
  fetch('pack-asl.json').then((r) => r.json()).then((d) => { ASL_ALL = (d && d.questions) || []; }).catch(() => {});
  function currentModalQ() {
    const qt = document.querySelector('#modalCard .qtext');
    if (!qt) return null;
    const txt = qt.textContent.trim();
    return ASL_ALL.find((q) => String(q.question).trim() === txt) || null;
  }
  function injectModal() {
    try {
      const after = document.getElementById('qAfter');
      if (!after || !after.innerHTML.trim() || after.querySelector('.aslWordFig')) return;
      const q = currentModalQ();
      if (!isWordSign(q)) return;
      after.insertAdjacentHTML('afterbegin', svgFor(q.id));
    } catch (e) { /* optional visual */ }
  }
  document.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('.choice')) setTimeout(injectModal, 0); }, true);
  const moModal = new MutationObserver(() => injectModal());
  const bootModal = () => { const mc = document.getElementById('modalCard'); if (mc) moModal.observe(mc, { childList: true, subtree: true }); };

  // Study Blitz: after answering (explanation phase), add the diagram for word signs.
  const mo = new MutationObserver(() => {
    try {
      const scr = document.getElementById('screen');
      if (!scr || scr.querySelector('.aslWordFig')) return;
      const bz = window.__TD && __TD.blitz && __TD.blitz();
      if (!bz || bz.phase !== 'exp' || !bz.pool) return;
      const q = bz.pool[bz.i % bz.pool.length];
      if (!isWordSign(q)) return;
      const card = scr.querySelector('.card');
      if (card) card.insertAdjacentHTML('beforebegin', svgFor(q.id));
    } catch (e) { /* optional */ }
  });
  const boot = () => { const scr = document.getElementById('screen') || document.body; mo.observe(scr, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { boot(); bootModal(); }); else { boot(); bootModal(); }

  const expose = () => {
    if (!window.__TD) { setTimeout(expose, 80); return; }
    window.__TD.aslWordSigns = { ids: () => Object.keys(SIGNS), svg: (id) => svgFor(id) };
  };
  expose();
})();
