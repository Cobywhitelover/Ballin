// Ballin hoops arena: a tall pixel basketball arena you CLIMB, from the bench up to the rafters.
// Height = points. Every answer is a shot at a hoop placed at your new height; each answer tier shoots differently.
window.BallinArena = (() => {
  const BW = 480, WH = 900, W = 160, H = 240, SCALE = 4, CX = 240;
  const wy = p => 830 - p;                          // points → world y (0 pts sits on the bench)
  const DIG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
    5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111' };
  const LET = { B: '110101110101110', A: '010101111101101', L: '100100100100111', I: '111010010010111', N: '101111111111101' };
  function rnd(s){ return () => ((s = Math.imul(s ^ s >>> 15, 2246822507) ^ Math.imul(s ^ s >>> 13, 3266489909)) >>> 0) / 4294967296; }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the whole arena, drawn once
  const base = document.createElement('canvas'); base.width = BW; base.height = WH;
  (() => {
    const b = base.getContext('2d'), r = rnd(21);
    const rect = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(x, y, w, h); };
    const glyphs = (str, map, x, y, s, c) => [...str].forEach((ch, i) => { const g = map[ch]; for (let k = 0; k < 15; k++) if (g[k] === '1') rect(x + (i * 4 + k % 3) * s, y + Math.floor(k / 3) * s, s, s, c); });
    const gr = b.createLinearGradient(0, 0, 0, WH); gr.addColorStop(0, '#04020a'); gr.addColorStop(.45, '#0e0824'); gr.addColorStop(1, '#1a0d33'); b.fillStyle = gr; b.fillRect(0, 0, BW, WH);
    // roof: steel trusses + hanging spotlights
    for (const y0 of [70, 112]){
      rect(0, y0, BW, 2, '#3a3552'); rect(0, y0 + 30, BW, 2, '#3a3552');
      for (let x = 0; x < BW; x += 20) for (let t = 0; t < 30; t++){ rect(x + t / 3, y0 + t, 1, 1, '#2b2742'); rect(x + 20 - t / 3, y0 + t, 1, 1, '#2b2742'); }
    }
    for (let x = 20; x < BW; x += 48){
      b.fillStyle = 'rgba(255,240,200,.05)'; b.beginPath(); b.moveTo(x, 146); b.lineTo(x - 26, 300); b.lineTo(x + 30, 300); b.fill();
      rect(x - 2, 142, 6, 4, '#fff3c4'); rect(x - 1, 146, 4, 1, '#fffbe6');
    }
    // rafters: championship and retired-number banners
    for (let i = 0, x = 6; x < BW - 14; i++, x += 26){
      const h = 56 + (i % 3) * 16, y = 152, col = ['#5b2a86', '#f0b323', '#1d428a', '#c8102e', '#006b3f', '#f4f0ff'][i % 6];
      rect(x + 8, y - 6, 1, 6, '#888'); rect(x, y, 18, h, col); rect(x, y + h, 9, 4, col); rect(x + 9, y + h, 9, 2, col);
      const ink = col === '#f0b323' || col === '#f4f0ff' ? '#1a0d33' : '#ffffff';
      rect(x + 1, y + 1, 16, 1, ink); rect(x + 1, y + h - 2, 16, 1, ink);
      if (i % 2){ glyphs(String(10 + Math.floor(r() * 89)), DIG, x + 2, y + 14, 2, ink); }
      else { // trophy + stars
        rect(x + 6, y + 10, 6, 5, ink); rect(x + 4, y + 10, 2, 3, ink); rect(x + 12, y + 10, 2, 3, ink); rect(x + 8, y + 15, 2, 4, ink); rect(x + 6, y + 19, 6, 2, ink);
        for (let s = 0; s < 3; s++) rect(x + 3 + s * 5, y + 26, 2, 2, ink);
      }
    }
    // center-hung scoreboard
    rect(CX - 41, 270, 1, 22, '#555'); rect(CX + 40, 270, 1, 22, '#555');
    rect(CX - 74, 292, 148, 100, '#14121f'); rect(CX - 72, 294, 144, 96, '#24203a');
    rect(CX - 60, 300, 120, 70, '#061026'); rect(CX - 74, 300, 12, 70, '#0a1830'); rect(CX + 62, 300, 12, 70, '#0a1830');
    glyphs('BALLIN', LET, CX - 35, 316, 3, '#ffd23f');
    rect(CX - 74, 378, 148, 8, '#000');
    // upper LED ring
    rect(0, 428, BW, 14, '#05030b');
    // seats: rows of fans with aisles
    const crowd = (y0, y1, dim) => {
      const shirts = dim ? ['#7a1d4a', '#1f6f80', '#8a7322', '#8a86a0', '#4a3a8a', '#2a1d55'] : ['#ff2e88', '#29e7ff', '#ffd23f', '#f4f0ff', '#7b5cff', '#c8102e', '#f07a1f', '#2a1d55'];
      for (let y = y0; y < y1; y += 6){ rect(0, y + 4, BW, 2, dim ? '#140c2c' : '#22164a');
        for (let x = 1; x < BW; x += 3){ if (r() < (dim ? .3 : .14)) continue;
          rect(x, y + 2, 2, 2, shirts[Math.floor(r() * shirts.length)]); rect(x, y + 1, 2, 1, ['#e0b48a', '#8d5a3b', '#c68a5e', '#5a3825'][Math.floor(r() * 4)]); } }
      for (let x = 58; x < BW; x += 120){ rect(x, y0, 4, y1 - y0, '#0a0618'); for (let y = y0; y < y1; y += 4) rect(x, y, 4, 1, '#1d1240'); }
    };
    crowd(442, 578, true); rect(0, 442, BW, 136, 'rgba(6,3,18,.55)');
    // club-level suites
    rect(0, 578, BW, 80, '#1b1230');
    for (let x = 4; x < BW; x += 24){ rect(x, 590, 20, 22, '#ffcf7a'); rect(x + 1, 591, 18, 20, '#f2b55a');
      for (let k = 0; k < 3; k++) if (r() < .7){ rect(x + 3 + k * 6, 601, 3, 3, '#3a2410'); rect(x + 2 + k * 6, 604, 5, 7, '#3a2410'); } }
    rect(0, 640, BW, 18, '#2a1d55'); rect(0, 656, BW, 2, '#ffd23f');
    crowd(662, 800, false); rect(0, 662, BW, 138, 'rgba(6,3,18,.45)');
    // courtside boards, bench, hardwood
    rect(0, 800, BW, 12, '#05030b');
    rect(0, 812, BW, 24, '#120a24');
    for (let x = 6; x < BW; x += 11){ const team = x > 120 && x < 360;
      rect(x, 816, 8, 9, team ? '#5b2a86' : '#2a1d55'); rect(x, 825, 8, 3, team ? '#3d1c5e' : '#1d1240');
      if (team && r() < .75){ rect(x + 2, 812, 4, 4, ['#8d5a3b', '#c68a5e', '#5a3825', '#e0b48a'][Math.floor(r() * 4)]); rect(x + 1, 816, 6, 7, '#f0b323'); rect(x + 3, 818, 2, 3, '#5b2a86'); } }
    for (let y = 836; y < WH; y += 3) rect(0, y, BW, 3, (y / 3) % 2 ? '#c98b4c' : '#bd7f42');
    for (let x = 0; x < BW; x += 37) for (let y = 836; y < WH; y += 3) rect((x + y * 7) % BW, y, 1, 3, '#a8703a');
    rect(0, 838, BW, 2, '#fff'); rect(CX - 50, 850, 100, 50, 'rgba(91,42,134,.75)'); rect(CX - 50, 850, 100, 2, '#fff'); rect(CX - 50, 850, 2, 50, '#fff'); rect(CX + 48, 850, 2, 50, '#fff');
  })();

  function make(canvas, overlay, opts = {}){
    const out = canvas.getContext('2d');
    const buf = document.createElement('canvas'), g = buf.getContext('2d');
    const levels = opts.levels || [];
    let first = true, cam = 0, bw = W, bh = H, ox = 0;
    function fit(){
      const cw = canvas.clientWidth || W * SCALE, ch = canvas.clientHeight || H * SCALE;
      if (cw / ch >= W / H){ bh = H; bw = Math.round(H * cw / ch); } else { bw = W; bh = Math.round(W * ch / cw); }
      ox = Math.round((bw - BW) / 2);
      buf.width = bw; buf.height = bh; canvas.width = bw * SCALE; canvas.height = bh * SCALE; out.imageSmoothingEnabled = false;
    }
    fit();
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; ro && ro.observe(canvas);
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x) + ox, Math.round(y - cam), Math.round(w), Math.round(h)); };
    function ball(x, y, spin = 0, gold = false){
      const o = gold ? '#ffd23f' : '#f07a1f', d = gold ? '#8a5a00' : '#3a1a08', rows = ['..ooo..', '.ooooo.', 'ooooooo', 'ooooooo', 'ooooooo', '.ooooo.', '..ooo..'];
      rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'o') rect(x - 3 + i, y - 3 + j, 1, 1, o); }));
      const s = spin % 2; rect(x - 3, y, 7, 1, d); rect(x - (s ? 1 : 0), y - 3, 1, 7, d);
      rect(x - 2, y - 2, 1, 1, 'rgba(255,255,255,.5)');
    }
    function brick(x, y, spin){   // a literal brick, tumbling
      const flat = Math.floor(spin / 2) % 2 === 0, w = flat ? 9 : 5, h = flat ? 5 : 9;
      rect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2, '#2a0d06'); rect(x - w / 2, y - h / 2, w, h, '#b5402a');
      if (flat){ rect(x - w / 2, y - .5, w, 1, '#e8d8c8'); rect(x - 1, y - h / 2, 1, 2, '#e8d8c8'); rect(x + 2, y + .5, 1, 2, '#e8d8c8'); }
      else { rect(x - .5, y - h / 2, 1, h, '#e8d8c8'); rect(x - w / 2, y - 1, 2, 1, '#e8d8c8'); }
      rect(x - w / 2, y - h / 2, w, 1, '#d9644a');
    }
    // generic baller, facing the hoop (right): pink jersey, cyan trim. Poses: hold, up, follow, cheer
    function shooter(x, foot, pose, lift = 0, t = 0){
      const skin = '#8d5a3b', jer = '#ff2e88', trim = '#29e7ff', y = foot - lift;
      const legH = pose === 'crouch' ? 4 : 6;
      rect(x - 3, y - legH, 2, legH, skin); rect(x + 1, y - legH, 2, legH, skin); rect(x - 4, y - 1, 3, 1, '#fff'); rect(x + 1, y - 1, 3, 1, '#fff');
      const top = y - legH;
      rect(x - 3, top - 3, 6, 3, jer); rect(x - 3, top - 3, 6, 1, trim);
      rect(x - 3, top - 10, 6, 7, jer); rect(x - 3, top - 10, 1, 7, trim); rect(x + 2, top - 10, 1, 7, trim);
      rect(x - 2, top - 15, 4, 5, skin); rect(x - 2, top - 15, 4, 1, '#1a0d06'); rect(x + 1, top - 13, 1, 1, '#1a0d06');
      if (pose === 'hold' || pose === 'crouch'){ rect(x + 2, top - 8, 3, 2, skin); rect(x - 4, top - 8, 2, 4, skin); }
      else if (pose === 'up'){ rect(x - 1, top - 21, 2, 11, skin); rect(x + 1, top - 21, 2, 11, skin); }
      else if (pose === 'follow'){ rect(x - 4, top - 9, 2, 5, skin); rect(x + 1, top - 19, 2, 9, skin); rect(x + 3, top - 20, 2, 2, skin); }
      else if (pose === 'cheer'){ const w = Math.floor(t / 140) % 2; rect(x - 5 - w, top - 18, 2, 9, skin); rect(x + 3 + w, top - 18, 2, 9, skin); }
      return top;   // shoulders
    }
    function hoop(x, y, sway = 0, flash = 0, shake = 0){
      x += shake;
      rect(x + 9, y - 16, 2, 20, '#f4f4f4'); rect(x + 11, y - 16, 1, 20, '#999'); rect(x + 9, y - 9, 2, 6, '#ff2e88');
      rect(x + 7, y - 1, 3, 2, '#bbb');
      for (let j = 0; j < 8; j++){ const w = 12 - j, off = Math.round(Math.sin(j * .9 + sway) * (sway ? 1.5 : 0));
        if (j % 2 === 0) rect(x - w / 2 + off, y + 2 + j, w, 1, 'rgba(255,255,255,.85)'); else { rect(x - w / 2 + off, y + 2 + j, 1, 1, '#fff'); rect(x + w / 2 - 1 + off, y + 2 + j, 1, 1, '#fff'); rect(x + off, y + 2 + j, 1, 1, '#fff'); } }
      rect(x - 7, y, 15, 2, flash ? '#ffffff' : '#ff5a1f');
    }
    let state = { p: 0, trail: [0] }, anim = null, streak = [];
    const PREP = 380;
    const SPEC = {
      air:     { fly: 600, hold: 900, dist: 0, h: 0 },
      common:  { fly: 700, hold: 1000, dist: 22, h: 16 },     // Brick
      cold:    { fly: 800, hold: 800, dist: 20, h: 14 },      // Free Throw
      knower:  { fly: 650, hold: 900, dist: 0, h: 0 },        // Layup
      student: { fly: 950, hold: 1300, dist: 46, h: 34 },     // 3 Pointer
      world:   { fly: 1300, hold: 2700, dist: 78, h: 58 }     // Half Courter
    };
    function draw(now){
      let p = state.p, kind = null, el = 0, k = 0, phase = 'rest', shake = 0;
      if (anim){ kind = anim.kind; const e0 = now - anim.t0; el = e0 - anim.prep; k = el < 0 ? 0 : Math.min(1, el / anim.fly);
        phase = el < 0 ? 'prep' : k < 1 ? 'fly' : 'land';
        p = anim.from + (anim.to - anim.from) * (1 - Math.pow(1 - k, 2));
        if (e0 >= anim.prep + anim.fly + anim.hold){ const cb = anim.done; state.p = anim.to; state.trail.push(anim.to); anim = null; streak = []; cb && cb(); return draw(now); }
        if (kind === 'world' && phase === 'land' && el - anim.fly > 600) shake = Math.round(Math.sin(now / 30) * 1.5);
      }
      const target = Math.max(0, Math.min(WH - bh, wy(p) - bh * .72));
      if (first){ cam = target; first = false; }
      cam += (target - cam) * (anim ? .16 : .1); if (Math.abs(target - cam) < .3) cam = target;
      const camR = cam; cam += shake;
      g.fillStyle = '#04020a'; g.fillRect(0, 0, bw, bh);
      g.drawImage(base, ox, -Math.round(cam));
      const crazy = kind === 'world' && phase === 'land' && el - anim.fly > 550;
      // animated LEDs: ring, suites fascia, courtside boards, scoreboard glow
      const step = Math.floor(now / (crazy ? 90 : 300));
      for (let x = 0; x < BW; x += 10){ const c = crazy ? (step + x / 10) % 2 ? '#ffd23f' : '#fff' : ['#ff2e88', '#29e7ff', '#ffd23f', '#7b5cff'][(Math.floor(x / 10) + step) % 4];
        rect(x + 1, 431, 8, 8, c); rect(x + 1, 803, 8, 6, crazy ? c : (Math.floor(x / 40) + step) % 2 ? '#ff2e88' : '#29e7ff'); rect(x + 2, 646, 6, 4, crazy ? c : (Math.floor(x / 20) + step) % 3 ? '#3a2a6e' : '#ffd23f'); }
      g.fillStyle = `rgba(41,231,255,${.05 + .04 * Math.sin(now / 400)})`; g.fillRect(CX - 60 + ox, 300 - cam, 120, 70);
      // the crowd going crazy: camera flashes and fans jumping all over the building
      if (crazy){ const r = rnd(Math.floor(now / 80));
        for (let i = 0; i < 90; i++){ const x = -ox + r() * bw, y = cam + r() * bh; rect(x, y, 1, 1, '#ffffff'); if (i % 3 === 0) rect(x - 1, y, 3, 1, 'rgba(255,255,255,.6)'); }
        const r2 = rnd(Math.floor(now / 140));
        for (let i = 0; i < 120; i++){ const x = -ox + r2() * bw, y = cam + r2() * bh; rect(x, y, 2, 2, ['#ff2e88', '#29e7ff', '#ffd23f', '#e0b48a', '#f4f0ff'][i % 5]); }
        const r3 = rnd(Math.floor(now / 50)); for (let i = 0; i < 60; i++) rect(-ox + r3() * bw, cam + r3() * bh, 2, 3, ['#ffd23f', '#ff2e88', '#29e7ff', '#fff'][i % 4]); }
      // height markers on the right edge
      const mx = bw - ox - 14;
      for (let v = 0; v <= 700; v += 100){ const y = wy(v), n = String(v);
        rect(mx + 7, y, 6, 1, 'rgba(255,255,255,.6)');
        [...n].forEach((ch, i) => { const gph = DIG[ch]; for (let q = 0; q < 15; q++) if (gph[q] === '1') rect(mx - 4 * n.length + i * 4 + q % 3, y - 2 + Math.floor(q / 3), 1, 1, 'rgba(255,255,255,.55)'); }); }
      // spotlight on the action
      { const ly = anim ? wy(Math.max(anim.from, anim.to)) : wy(p), lg = g.createRadialGradient(CX + ox, ly - cam, 2, CX + ox, ly - cam, 50);
        lg.addColorStop(0, 'rgba(255,240,200,.28)'); lg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = lg; g.fillRect(CX + ox - 60, ly - cam - 60, 120, 120); }
      state.trail.forEach((v, i) => rect(CX + 30, wy(v) - 1, 3, 2, i === state.trail.length - 1 ? '#fff' : 'rgba(255,255,255,.45)'));
      if (!anim){ ball(CX, wy(p) + Math.round(Math.sin(now / 300) * 1.2), 0); }
      else {
        const sp = SPEC[kind], hy = wy(anim.to), sy = wy(anim.from), sx = kind === 'knower' ? CX - 12 : CX - sp.dist, t2 = el - anim.fly;
        const px = sx - 2, foot = sy + 28;
        // the shooter: gather, rise, release, follow through (cheers on a half-courter)
        let pose = 'follow', lift = 0, held = null;
        if (kind !== 'air'){
          if (phase === 'prep'){ const u = (el + anim.prep) / anim.prep;
            if (u < .45){ pose = 'crouch'; held = [px + 5, foot - 11]; } else { pose = 'up'; lift = Math.round((u - .45) / .55 * 4); held = [sx, sy - lift]; } }
          else if (phase === 'fly'){ pose = 'follow'; lift = k < .25 ? 4 - Math.round(k * 16) : 0; }
          else { pose = kind === 'world' ? 'cheer' : 'follow'; lift = kind === 'world' && t2 > 600 ? (Math.floor(t2 / 140) % 2) * 3 : 0; }
          const fade = phase === 'land' && kind !== 'world' ? Math.max(0, 1 - t2 / 500) : 1;
          g.globalAlpha = fade; shooter(px, foot, pose, lift, t2); g.globalAlpha = 1;
        }
        let bx, by, sway = 0, flash = 0, hshake = 0;
        if (held){ bx = held[0]; by = held[1]; }
        else if (kind === 'air'){ bx = CX; by = sy; }
        else if (kind === 'knower'){ // layup: up off the glass, then down through
          if (k < .75){ const u = k / .75; bx = sx + (CX + 7 - sx) * u; by = sy + (hy - 10 - sy) * u; }
          else { const u = (k - .75) / .25; bx = CX + 7 - u * 7; by = hy - 10 + u * 7; }
        } else { bx = sx + (CX - sx) * k; by = sy + (hy - 3 - sy) * k - sp.h * 4 * k * (1 - k); }
        if (phase === 'land'){
          if (kind === 'common'){ const u = Math.min(1, t2 / 900); bx = CX + u * 28; by = hy - 3 - 12 * Math.sin(Math.PI * Math.min(1, u * 1.7)) + (u > .59 ? (u - .59) * 220 : 0);
            flash = t2 < 140 ? 1 : 0; hshake = t2 < 360 ? Math.round(Math.sin(t2 / 25) * 2 * (1 - t2 / 360)) : 0; }
          else if (kind !== 'air'){ const u = Math.min(1, t2 / 260); bx = CX; by = hy - 3 + u * 10; sway = t2 < 700 ? t2 / 60 : 0; }
        }
        if (kind !== 'air') hoop(CX, hy, sway, flash, hshake);
        // trails behind the shot
        if ((kind === 'world' || kind === 'cold') && phase === 'fly'){ streak.push([bx, by]); if (streak.length > (kind === 'world' ? 30 : 18)) streak.shift(); }
        if (kind === 'world' && phase !== 'land') streak.forEach(([x, y], i) => { const a = i / streak.length; rect(x - 2 * a, y - 1, 4 * a + 1, 3, `rgba(255,210,63,${a})`); });
        if (kind === 'cold' && (phase === 'fly' || t2 < 400)) streak.forEach(([x, y], i) => { const a = i / streak.length * (phase === 'land' ? 1 - t2 / 400 : 1);
          g.fillStyle = `rgba(120,200,255,${a * .55})`; g.beginPath(); g.arc(Math.round(x + ox), Math.round(y - cam), 1.5 + a * 2.5, 0, 7); g.fill(); });
        // the ball (or the brick); after a make it drops through the net and is gone for a beat
        const showBall = !(phase === 'land' && kind !== 'common' && kind !== 'air' && t2 >= 260);
        if (showBall){ if (kind === 'common') brick(bx, by, Math.floor((el + anim.prep) / 70)); else ball(bx, by, Math.floor(el / 60), kind === 'world'); }
        // Layup: green pulse around the ball as it drops in
        if (kind === 'knower' && phase === 'land' && t2 < 800) for (let ring = 0; ring < 3; ring++){ const u = (t2 - ring * 160) / 500; if (u < 0 || u > 1) continue;
          g.strokeStyle = `rgba(46,212,122,${1 - u})`; g.lineWidth = 1.5; g.beginPath(); g.arc(CX + ox, hy + 4 - cam, 4 + u * 16, 0, 7); g.stroke(); }
        // 3 Pointer: a cartoon splash bursting out of the net
        if (kind === 'student' && phase === 'land' && t2 < 1100){ const u = t2 / 1100;
          if (t2 < 420){ const s = Math.sin(Math.PI * t2 / 420) * 9; for (let i = -3; i <= 3; i++){ const hgt = s * (1 - Math.abs(i) / 4.5); rect(CX + i * 2.5 - 1, hy - hgt, 2, hgt, i % 2 ? '#e8fbff' : '#29e7ff'); } }
          for (let i = 0; i < 16; i++){ const an = -Math.PI * (.1 + .8 * (i / 15)), sp2 = 22 + (i % 4) * 7, x = CX + Math.cos(an) * sp2 * u * 1.3, y = hy + 2 + Math.sin(an) * sp2 * u + 40 * u * u;
            rect(x, y, i % 3 ? 2 : 3, i % 3 ? 2 : 3, `rgba(${i % 2 ? '232,251,255' : '41,231,255'},${1 - u})`); }
          for (let i = 0; i < 6; i++) rect(CX - 6 + i * 2.5, hy + 10 + u * 12 + (i % 2) * 3, 1, 3, `rgba(160,230,255,${1 - u})`); }
        if (kind === 'world' && phase === 'land'){
          if (t2 < 300){ g.fillStyle = 'rgba(0,0,0,.92)'; g.fillRect(0, 0, bw, bh); }
          else if (t2 < 600){ g.fillStyle = `rgba(0,0,0,${.92 * (1 - (t2 - 300) / 300)})`; g.fillRect(0, 0, bw, bh); } }
        if (kind === 'air' && el < 500){ g.fillStyle = `rgba(255,60,90,${.35 * (1 - Math.max(0, el) / 500)})`; g.fillRect(0, 0, bw, bh); }
      }
      const sh = g.createLinearGradient(0, 0, 0, bh * .35); sh.addColorStop(0, 'rgba(3,2,10,.55)'); sh.addColorStop(1, 'rgba(3,2,10,0)'); g.fillStyle = sh; g.fillRect(0, 0, bw, bh * .35);
      out.clearRect(0, 0, canvas.width, canvas.height); out.drawImage(buf, 0, 0, canvas.width, canvas.height);
      // level gauge down the left edge, quiet grey, like an altitude scale
      if (levels.length){ const sy2 = canvas.height / bh, rs = canvas.width / (canvas.clientWidth || canvas.width), fs = Math.round(11 * rs);
        const cur = levels.filter(l => p >= l[0]).pop();
        out.fillStyle = 'rgba(255,255,255,.12)'; out.fillRect(Math.round(10 * rs), 0, Math.max(1, Math.round(rs)), canvas.height);
        out.font = `${fs}px "Press Start 2P", monospace`; out.textBaseline = 'middle';
        levels.forEach(l => { const y = (wy(l[0]) - cam) * sy2; if (y < -20 || y > canvas.height + 20) return; const on = l === cur;
          out.fillStyle = on ? 'rgba(235,235,245,.7)' : 'rgba(195,195,210,.4)';
          out.fillRect(Math.round(6 * rs), Math.round(y), Math.round(10 * rs), Math.max(1, Math.round(rs)));
          out.fillText(l[1], Math.round(20 * rs), Math.round(y - 7 * rs)); });
        const yy = (wy(p) - cam) * sy2; out.fillStyle = 'rgba(255,255,255,.75)'; out.beginPath();
        out.moveTo(Math.round(4 * rs), yy - 5 * rs); out.lineTo(Math.round(11 * rs), yy); out.lineTo(Math.round(4 * rs), yy + 5 * rs); out.fill(); }
      cam = camR;
    }
    let raf = 0, alive = true;
    const loop = now => { if (!alive) return; draw(now); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    function flashWords(a, b){
      if (!overlay) return;
      overlay.innerHTML = `<b class="w1">${a}</b><b class="w2">${b}</b>`; overlay.className = 'wc-flash on';
      setTimeout(() => { overlay.className = 'wc-flash'; overlay.innerHTML = ''; }, 1300);
    }
    return {
      set(s){ state = { ...state, ...s }; },
      play(from, to, kind, done){
        const sp = SPEC[kind] || SPEC.common, fast = reduced(), prep = kind === 'air' || fast ? 0 : PREP;
        anim = { from, to, kind, t0: performance.now(), prep, fly: fast ? 1 : sp.fly, hold: fast ? 200 : sp.hold, done };
        if (kind === 'world' && !fast) setTimeout(() => flashWords('HALF', 'COURTER'), prep + sp.fly);
      },
      effect(){},
      stop(){ alive = false; cancelAnimationFrame(raf); ro && ro.disconnect(); }
    };
  }
  return { make };
})();
