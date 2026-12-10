// Ballin drive field. Football: a first-person quarterback's view downfield (makePOV). Soccer: a vertical retro pixel pitch.
// The camera follows the ball down the yard lines; every answer tier has its own play animation.
// Yards are measured 0 (your goal line) → 100 (their goal line).
window.BallinField = (() => {
  const W = 160, H = 240, YD = 5, WORLD = 600;      // 5 px per yard; world = 120 yards incl. end zones
  const L = 14, R = 146, CX = 80;                   // field of play between the sidelines
  const wy = y => 50 + (100 - y) * YD;              // yard line → world y (their end zone at the top)
  const SCALE = 4;
  const DIG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111' };
  const LET = { B: '110101110101110', A: '010101111101101', L: '100100100100111', I: '111010010010111', N: '101111111111101' };
  function rnd(s){ return () => ((s = Math.imul(s ^ s >>> 15, 2246822507) ^ Math.imul(s ^ s >>> 13, 3266489909)) >>> 0) / 4294967296; }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the full field, drawn once
  const base = document.createElement('canvas'); base.width = W; base.height = WORLD;
  (() => {
    const b = base.getContext('2d'), r = rnd(7);
    const rect = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(x, y, w, h); };
    const glyphs = (str, map, x, y, s, c) => [...str].forEach((ch, i) => { const g = map[ch]; for (let k = 0; k < 15; k++) if (g[k] === '1') rect(x + (i * 4 + k % 3) * s, y + Math.floor(k / 3) * s, s, s, c); });
    // sidelines + crowd
    rect(0, 0, W, WORLD, '#0b0a1f');
    for (let y = 0; y < WORLD; y += 3) for (const x0 of [1, 4, 7, 151, 154, 157]) rect(x0, y + 1, 2, 2, ['#ff2e88', '#29e7ff', '#ffd23f', '#f4f0ff', '#7b5cff', '#1f1a3a', '#1f1a3a'][Math.floor(r() * 7)]);
    rect(10, 0, 4, WORLD, '#2b6e3a'); rect(R, 0, 4, WORLD, '#2b6e3a');
    // end zones
    for (const [y0, c1, c2] of [[0, '#ff2e88', '#d81b6f'], [550, '#1aa3c8', '#128aab']]){
      for (let y = 0; y < 50; y += 4) for (let x = L; x < R; x += 4) rect(x, y0 + y, 4, 4, ((x + y) / 4) % 2 ? c1 : c2);
      glyphs('BALLIN', LET, CX - 35, y0 + 18, 3, '#ffffff');
    }
    // turf in 5-yard bands
    for (let i = 0; i < 20; i++) rect(L, 50 + i * 25, R - L, 25, i % 2 ? '#2f9e44' : '#36ad4d');
    for (let y = 50; y < 550; y += 2) rect(L, y, R - L, 1, 'rgba(0,0,0,.04)');
    // lines, hashes, numbers
    for (let yd = 0; yd <= 100; yd += 5) rect(L, wy(yd) - (yd % 100 ? 0 : 1), R - L, yd % 100 ? 1 : 2, 'rgba(255,255,255,.9)');
    for (let yd = 1; yd < 100; yd++) if (yd % 5){ const y = wy(yd); for (const x of [L + 2, 60, 98, R - 5]) rect(x, y, 3, 1, 'rgba(255,255,255,.7)'); }
    for (let yd = 10; yd <= 90; yd += 10){ const n = String(yd <= 50 ? yd : 100 - yd), w = (n.length * 4 - 1) * 2;
      glyphs(n, DIG, L + 8, wy(yd) - 5, 2, '#fff'); glyphs(n, DIG, R - 8 - w, wy(yd) - 5, 2, '#fff'); }
    // midfield star
    const sy = wy(50); [[0, -6], [-1, -5], [1, -5], [-2, -2], [2, -2], [-6, -2], [6, -2], [-4, 0], [4, 0], [-3, 3], [3, 3], [-5, 6], [5, 6], [0, 2]].forEach(([dx, dy]) => rect(CX + dx * 1.5 - 1, sy + dy * 1.5 - 1, 3, 3, '#ffd23f'));
    rect(L, 0, 2, WORLD, '#f4f4f4'); rect(R - 2, 0, 2, WORLD, '#f4f4f4');
    // goal posts behind their end zone
    rect(CX - 1, 0, 2, 8, '#ffd23f'); rect(CX - 16, 0, 32, 2, '#ffd23f');
  })();

  // "You're the Manager": a soccer pitch in the same world (your goal at the bottom, theirs at the top)
  const pitch = document.createElement('canvas'); pitch.width = W; pitch.height = WORLD;
  (() => {
    const b = pitch.getContext('2d'), r = rnd(9);
    const rect = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(x, y, w, h); };
    const line = 'rgba(255,255,255,.92)';
    rect(0, 0, W, WORLD, '#0b0a1f');
    for (let y = 0; y < WORLD; y += 3) for (const x0 of [1, 4, 7, 151, 154, 157]) rect(x0, y + 1, 2, 2, ['#ff2e88', '#29e7ff', '#ffd23f', '#f4f0ff', '#7b5cff', '#1f1a3a', '#1f1a3a'][Math.floor(r() * 7)]);
    rect(10, 0, 4, WORLD, '#2b6e3a'); rect(R, 0, 4, WORLD, '#2b6e3a');
    // mowed stripes over the whole pitch, plus the grass behind each goal
    for (let i = 0; i < 24; i++) rect(L, i * 25, R - L, 25, i % 2 ? '#2f9e44' : '#38b04f');
    for (let y = 0; y < WORLD; y += 2) rect(L, y, R - L, 1, 'rgba(0,0,0,.04)');
    // touchlines and goal lines
    rect(L, 50, 2, 500, line); rect(R - 2, 50, 2, 500, line); rect(L, 49, R - L, 2, line); rect(L, 549, R - L, 2, line);
    // halfway line, centre circle and spot
    rect(L, wy(50) - 1, R - L, 2, line);
    for (let a = 0; a < 6.283; a += .02) rect(Math.round(CX + Math.cos(a) * 24), Math.round(wy(50) + Math.sin(a) * 24), 1, 1, line);
    rect(CX - 1, wy(50) - 1, 3, 3, '#fff');
    // penalty areas, six-yard boxes, spots and arcs at both ends
    for (const [g, d] of [[50, 1], [550, -1]]){
      const box = (w, depth) => { const y0 = d > 0 ? g : g - depth; rect(CX - w / 2, y0, 2, depth, line); rect(CX + w / 2 - 2, y0, 2, depth, line); rect(CX - w / 2, d > 0 ? g + depth - 2 : g - depth, w, 2, line); };
      box(96, 80); box(44, 28);
      const sy = g + d * 58; rect(CX - 1, sy - 1, 3, 3, '#fff');
      for (let a = 0; a < 6.283; a += .02){ const yy = sy + Math.sin(a) * 24 * d; if ((yy - (g + d * 80)) * d > 0) rect(Math.round(CX + Math.cos(a) * 24), Math.round(yy), 1, 1, line); }
      for (const cx of [L, R]) for (let a = 0; a < 1.58; a += .1) rect(Math.round(cx + (cx === L ? 1 : -1) * Math.cos(a) * 5), Math.round(g + d * Math.sin(a) * 5), 1, 1, line);   // corner arcs
      // goal: posts, crossbar and a net behind the line
      const ny = d > 0 ? g - 16 : g;
      rect(CX - 17, ny, 34, 16, 'rgba(255,255,255,.12)');
      for (let x = CX - 17; x <= CX + 17; x += 3) rect(x, ny, 1, 16, 'rgba(255,255,255,.45)');
      for (let y = ny; y <= ny + 16; y += 3) rect(CX - 17, y, 34, 1, 'rgba(255,255,255,.45)');
      rect(CX - 18, ny, 2, 16, '#fff'); rect(CX + 16, ny, 2, 16, '#fff'); rect(CX - 18, d > 0 ? ny : ny + 15, 36, 2, '#fff');
    }
    // advertising boards behind each goal
    for (const y0 of [2, 580]) for (let x = L; x < R; x += 22) rect(x, y0, 20, 10, ['#ff2e88', '#29e7ff', '#ffd23f', '#7b5cff'][((x - L) / 22) % 4]);
  })();

  // stadium stands that fill the screen either side of the field on wide screens (one tile, repeated)
  const tile = document.createElement('canvas'); tile.width = 48; tile.height = 36;
  (() => {
    const t = tile.getContext('2d'), r = rnd(11);
    t.fillStyle = '#120a2a'; t.fillRect(0, 0, 48, 36);
    for (let row = 0; row < 6; row++){ const y = row * 6;
      t.fillStyle = '#1d1240'; t.fillRect(0, y + 4, 48, 2);                     // seat step
      for (let x = 1; x < 48; x += 3){ if (r() < .18) continue;
        t.fillStyle = ['#ff2e88', '#29e7ff', '#ffd23f', '#f4f0ff', '#7b5cff', '#3a2a6e', '#2a1d55', '#c8102e'][Math.floor(r() * 8)];
        t.fillRect(x, y + 2, 2, 2); t.fillStyle = ['#e0b48a', '#8d5a3b', '#c68a5e', '#5a3825'][Math.floor(r() * 4)]; t.fillRect(x, y + 1, 2, 1); } }
    t.fillStyle = '#07040f'; t.fillRect(23, 0, 2, 36);                           // aisle
  })();

  /* ---------- football: quarterback's-eye view ----------
     A first-person pixel view from behind the line of scrimmage, looking downfield at their end zone, as wide as the screen.
     Real pinhole perspective: the grass, yard lines, hashes and numbers converge to a horizon under a night-time stadium.
     Your linemen stand in front of you, the defense waits downfield, and every answer is a throw from your hands. */
  function makePOV(canvas, overlay){
    const out = canvas.getContext('2d'), buf = document.createElement('canvas'), g = buf.getContext('2d');
    const CH = 4, BACK = 10, QB = 5, HALF = 26.67;   // eye a little above and behind the QB, who sets up 5 yards behind the line     // buffer height, eye height (yards), QB depth behind the line, half field width
    let BH = 180, bw = 320, HZ = 64, FV = 120, cx = 160, sky = null;
    function fit(){
      const cw = canvas.clientWidth || 1280, ch = canvas.clientHeight || 720;
      if (180 * cw / ch >= 160){ BH = 180; bw = Math.round(BH * cw / ch); } else { bw = 160; BH = Math.round(160 * ch / cw); }   // phones: taller buffer, no stretching
      cx = bw / 2; HZ = Math.round(BH * (BH > 200 ? .4 : .36)); FV = (BH - HZ) * 3.2 / CH;
      buf.width = bw; buf.height = BH; canvas.width = bw * SCALE; canvas.height = BH * SCALE; out.imageSmoothingEnabled = false;
      sky = backdrop();
    }
    // sky, stands, light towers: drawn once per size
    function backdrop(){
      const c = document.createElement('canvas'); c.width = bw; c.height = HZ + 2; const b = c.getContext('2d'), r = rnd(21);
      const gr = b.createLinearGradient(0, 0, 0, HZ); gr.addColorStop(0, '#060418'); gr.addColorStop(.6, '#1a0f3d'); gr.addColorStop(1, '#3a1d63'); b.fillStyle = gr; b.fillRect(0, 0, bw, HZ + 2);
      for (let i = 0; i < bw / 6; i++){ b.fillStyle = r() < .5 ? '#ffffff' : '#9fd8ff'; b.globalAlpha = .3 + r() * .5; b.fillRect(Math.floor(r() * bw), Math.floor(r() * HZ * .45), 1, 1); } b.globalAlpha = 1;
      // the far stands: a sloped bowl of fans, higher at the sides
      const top = x => HZ - 12 - Math.round(Math.pow(Math.abs(x - cx) / cx, 1.6) * 26);
      for (let x = 0; x < bw; x++){ const t = top(x); b.fillStyle = '#120a2a'; b.fillRect(x, t, 1, HZ - t);
        for (let y = t + 1; y < HZ - 2; y += 2) if (r() < .55){ b.fillStyle = ['#ff2e88', '#29e7ff', '#ffd23f', '#f4f0ff', '#7b5cff', '#3a2a6e', '#c8102e'][Math.floor(r() * 7)]; b.fillRect(x, y, 1, 1); } }
      b.fillStyle = '#05030e'; b.fillRect(0, HZ - 3, bw, 3);                                  // front wall
      for (let x = 0; x < bw; x += 10){ b.fillStyle = ['#ff2e88', '#29e7ff', '#ffd23f'][(x / 10) % 3]; b.fillRect(x + 1, HZ - 2, 8, 1); }   // LED ribbon
      // light towers with glowing banks
      for (const fx of [.08, .3, .7, .92]){ const x = Math.round(bw * fx), t = top(x) - 22;
        b.fillStyle = '#2a2350'; b.fillRect(x, t + 6, 1, top(x) - t - 6);
        const glow = b.createRadialGradient(x, t + 3, 1, x, t + 3, 22); glow.addColorStop(0, 'rgba(255,250,220,.55)'); glow.addColorStop(1, 'rgba(255,250,220,0)'); b.fillStyle = glow; b.fillRect(x - 22, t - 19, 44, 44);
        b.fillStyle = '#fffbe0'; b.fillRect(x - 4, t, 9, 5); b.fillStyle = '#c8c2a0'; for (let k = -4; k <= 4; k += 2) b.fillRect(x + k, t + 2, 1, 1); }
      return c;
    }
    fit();
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; ro && ro.observe(canvas);
    // projection: world (X yards across, z yards ahead of the eye, h yards up) → screen
    const sx = (X, z) => cx + X * FV / z, sy = (z, h = 0) => HZ + (CH - h) * FV / z;
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    let camYd = 13, state = { ball: 20, los: 20, ltg: 30 }, anim = null, fx = null, alive = true, raf = 0, shake = 0;
    let defense = [], receiver = null;
    const r0 = rnd(Math.floor(Math.random() * 1e6));
    const lineUp = () => { defense = [[-5, 1.6], [-2, 1.6], [2, 1.6], [5, 1.6], [-9, 5], [0, 6], [8, 5.5], [-16, 9], [15, 10], [-6, 16], [7, 18]].map(([x, d]) => [x + (r0() - .5) * 2, d + (r0() - .5) * 1.5]); };
    lineUp();
    function ground(){
      const far = camYd + CH * FV / 1;
      for (let row = HZ; row < BH; row++){
        const z = CH * FV / (row + 1 - HZ), zN = CH * FV / (row + 2 - HZ), yd = camYd + z, ydN = camYd + zN, hw = HALF * FV / z;
        const L = cx - hw, R = cx + hw;
        // outside the field: dark track, then the sideline area
        box(0, row, bw, 1, '#123018'); box(L - 2.5 * FV / z, row, hw * 2 + 5 * FV / z, 1, '#1d5c2e');
        let col;
        if (yd > 110) col = '#0e2a14';
        else if (yd > 100) col = (Math.floor(yd) % 2) ? '#1aa3c8' : '#128aab';           // their end zone
        else col = Math.floor(yd / 5) % 2 ? '#2f9e44' : '#36ad4d';
        const fog = Math.min(.65, z / 160); box(L, row, R - L, 1, col);
        if (yd <= 110){
          // yard lines every 5, goal line thicker
          if (Math.floor(yd / 5) !== Math.floor(ydN / 5) && yd - ydN < 2.5) box(L, row, R - L, 1, yd > 99 && ydN <= 100 ? '#ffffff' : 'rgba(255,255,255,.85)');
          // hashes every yard
          if (Math.floor(yd) !== Math.floor(ydN) && yd - ydN < .6) for (const X of [-3.08, 3.08, -HALF + .9, HALF - 1.6]) box(sx(X, z), row, Math.max(1, .7 * FV / z), 1, 'rgba(255,255,255,.75)');
          box(L - 1, row, Math.max(1, .3 * FV / z), 1, '#f4f4f4'); box(R - Math.max(1, .3 * FV / z) + 1, row, Math.max(1, .3 * FV / z), 1, '#f4f4f4');   // sidelines
        }
        if (fog > 0){ g.fillStyle = `rgba(26,15,61,${fog})`; g.fillRect(0, row, bw, 1); }
      }
      // yard numbers lying on the grass at every 10
      for (let yd = 10; yd <= 90; yd += 10){ const z = yd - camYd; if (z < 2 || z > 70) continue;
        const n = String(yd <= 50 ? yd : 100 - yd);
        for (const side of [-1, 1]){ const X0 = side * (HALF - 9) - n.length * 1.1;
          [...n].forEach((ch, i) => { const gl = DIG[ch]; for (let k = 0; k < 15; k++) if (gl[k] === '1'){ const cxl = k % 3, cyl = Math.floor(k / 3);
            const X = X0 + i * 2.4 + cxl * .7, zz = z + (2 - cyl) * .45, x1 = sx(X, zz), x2 = sx(X + .7, zz), y1 = sy(zz + .45), y2 = sy(zz);
            box(x1, y1, x2 - x1, y2 - y1, 'rgba(255,255,255,.85)'); } }); } }
      // line of scrimmage (blue) and line to gain (yellow)
      const band = (yd, c) => { const z = yd - camYd; if (z < 1) return; const y = sy(z), hw = HALF * FV / z; box(cx - hw, y - Math.max(1, .25 * FV / z), hw * 2, Math.max(1, .5 * FV / z), c); };
      band(state.los, 'rgba(41,231,255,.9)'); if (state.ltg < 100) band(state.ltg, 'rgba(255,210,63,.95)');
      // goal posts at the back of their end zone
      { const z = 110 - camYd; if (z > 1){ const b = sy(z), y3 = sy(z, 3.33), y10 = sy(z, 10), xl = sx(-3.08, z), xr = sx(3.08, z), w = Math.max(1, .25 * FV / z);
        box(cx - w / 2, y3, w, b - y3, '#ffd23f'); box(xl, y3 - w / 2, xr - xl, w, '#ffd23f'); box(xl - w / 2, y10, w, y3 - y10, '#ffd23f'); box(xr - w / 2, y10, w, y3 - y10, '#ffd23f'); } }
    }
    const SKIN = ['#e0ac86', '#c68a5e', '#8d5a3b', '#5a3825', '#f1c9a5'];
    // a detailed pixel player on a 16×32 grid, scaled by distance: helmet with stripe and facemask, shoulder pads,
    // jersey number, sleeves, gloves, belt, striped pants, socks and cleats, shaded on one side
    function player(X, yd, jersey, trim, facing, num = 0, pose = ''){
      const z = yd - camYd; if (z < .6) return; const s = FV / z, x = sx(X, z), y = sy(z), h = 2 * s;
      if (h < 6){ box(x - h * .2, y - h, Math.max(1, h * .4), h * .35, trim === '#ffd23f' ? '#ff2e88' : '#e8e8f0'); box(x - h * .25, y - h * .65, Math.max(1, h * .5), h * .65, jersey); return; }
      const u = h / 32, R = (ux, uy, uw, uh, c) => box(x + ux * u, y - h + uy * u, uw * u, uh * u, c);
      const shell = trim === '#ffd23f' ? '#ff2e88' : '#e8e8f0', skin = SKIN[num % SKIN.length], dark = 'rgba(0,0,0,.22)';
      R(-7, 30.5, 14, 1.5, 'rgba(0,0,0,.35)');                                                    // shadow
      // legs: socks, cleats, pants with side stripes
      R(-4.5, 25, 3.5, 4, jersey); R(1, 25, 3.5, 4, jersey); R(-5, 29, 4.5, 2, '#140c22'); R(.5, 29, 4.5, 2, '#140c22');
      R(-5, 19, 4.5, 6, '#e8e8f0'); R(.5, 19, 4.5, 6, '#e8e8f0'); R(-5, 19, 1, 6, trim); R(4, 19, 1, 6, trim);
      R(-5, 18, 10, 1.2, '#140c22');                                                              // belt
      // torso and shoulder pads
      R(-5, 12, 10, 6.5, jersey); R(-7.5, 8, 15, 4.5, jersey); R(-7.5, 8, 15, 1, 'rgba(255,255,255,.25)');
      R(-7.5, 12, 2.5, 1, trim); R(5, 12, 2.5, 1, trim);                                         // sleeve stripes
      // number on the chest (front) or back
      const n = String(num % 100); if (u >= .5){ const cw = 1.3, x0 = -(n.length * 4 - 1) * cw / 2;
        [...n].forEach((ch, i) => { const gl = DIG[ch] || DIG[0]; for (let k = 0; k < 15; k++) if (gl[k] === '1') R(x0 + (i * 4 + k % 3) * cw, (facing === 'back' ? 10 : 11) + Math.floor(k / 3) * cw, cw, cw, '#ffffff'); }); }
      // arms
      if (pose === 'throw'){ R(5, 2, 2.5, 7, jersey); R(5.2, -1, 2.2, 3, skin); R(4.5, -4, 4, 3.2, '#7a3a12'); R(5.5, -3, 2, .6, '#ffffff'); }
      else { R(-8, 9, 2.5, 6, jersey); R(5.5, 9, 2.5, 6, jersey); R(-7.8, 15, 2, 3, skin); R(5.8, 15, 2, 3, skin); R(-8, 18, 2.4, 1.6, '#f4f4f4'); R(5.6, 18, 2.4, 1.6, '#f4f4f4'); }
      if (pose === 'hold'){ R(-1, 12, 6, 3.4, '#7a3a12'); R(.5, 13.3, 3, .6, '#ffffff'); R(-2, 13, 2, 2.5, '#f4f4f4'); R(4.5, 13, 2, 2.5, '#f4f4f4'); }
      R(-1.5, 7, 3, 1.5, skin);                                                                    // neck
      // helmet
      R(-4, 0, 8, 7.5, shell); R(-3, -.5, 6, 1, shell); R(-.75, -.5, 1.5, 6.5, trim);
      if (facing === 'back'){ R(-4, 6, 8, 1.5, 'rgba(0,0,0,.25)'); }
      else { R(-3.5, 4, 7, .9, '#9aa0aa'); R(-3.5, 5.6, 7, .9, '#9aa0aa'); R(-.4, 4, .8, 3.4, '#9aa0aa'); R(-3, 2.6, 6, 1.2, '#140c22'); }
      R(-4, 3, 1, 1.4, '#140c22'); R(3, 3, 1, 1.4, '#140c22');                                    // ear holes
      // shading down the far side
      R(2.5, 0, 1.5, 7, dark); R(5, 8, 2.5, 4.5, dark); R(3, 12, 2, 6.5, dark); R(3.5, 19, 1.5, 6, dark);
    }
    function football(x, y, px, spin){
      const w = Math.max(2, px), h = Math.max(2, Math.round(px * .62));
      g.fillStyle = '#140c22'; g.beginPath(); g.ellipse(Math.round(x), Math.round(y), w / 2 + 1, h / 2 + 1, spin, 0, 7); g.fill();
      g.fillStyle = '#7a3a12'; g.beginPath(); g.ellipse(Math.round(x), Math.round(y), w / 2, h / 2, spin, 0, 7); g.fill();
      if (w > 5){ g.fillStyle = '#fff'; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(spin); g.fillRect(-w * .2, -.5, w * .4, 1); for (let k = -2; k <= 2; k += 2) g.fillRect(k * w * .06, -1.5, 1, 3); g.restore(); }
    }
    const SPEC = { air: { fly: 600, hold: 700, arc: 0 }, common: { fly: 650, hold: 1100, arc: 2 }, cold: { fly: 600, hold: 700, arc: 1.2 },
      knower: { fly: 1000, hold: 900, arc: 3.5 }, student: { fly: 1200, hold: 900, arc: 5 }, world: { fly: 1600, hold: 1400, arc: 7 }, one: { fly: 1, hold: 250, arc: 0 } };
    // yard slider on the right: a grey gauge from your goal line (bottom) to theirs (top), with the ball's live spot
    function slider(ball){
      const H2 = BH * .62, top = Math.round(BH * .17), x = bw - 13, w = 5, yOf = yd => top + H2 * (1 - Math.max(0, Math.min(100, yd)) / 100);
      box(x - 1, top - 1, w + 2, H2 + 2, '#2b2e35'); box(x, top, w, H2, '#8a8f98'); box(x, top, 1, H2, '#b4b9c2');
      if (state.ltg < 100) box(x - 2, yOf(state.ltg), w + 4, 1, '#ffd23f');
      box(x - 1, yOf(state.los), w + 2, 1, '#29e7ff');
      for (let yd = 10; yd <= 90; yd += 10){ const y = yOf(yd); box(x - 3, y, 2, 1, '#5d626b');
        const n = String(yd <= 50 ? yd : 100 - yd); [...n].forEach((ch, i) => { const gl = DIG[ch]; for (let k = 0; k < 15; k++) if (gl[k] === '1') box(x - 5 - n.length * 4 + i * 4 + k % 3, y - 2 + Math.floor(k / 3), 1, 1, yd === 50 ? '#e8e8f0' : '#a8adb6'); }); }
      const by = yOf(ball); box(x - 3, by - 2, w + 6, 5, '#140c22'); box(x - 2, by - 1, w + 4, 3, '#7a3a12'); box(x, by, w, 1, '#ffffff');   // the ball marker
    }
    function draw(now){
      // the camera follows the ball: it rides along with every throw, then settles behind the QB at the new spot
      const want = (anim ? Math.max(anim.from - BACK, (anim.ballYd || anim.from) - BACK + 2) : state.los - BACK); camYd += (want - camYd) * (anim ? .12 : .08); if (Math.abs(want - camYd) < .02) camYd = want;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, bw, BH);
      if (shake > 0){ g.translate(Math.round((Math.random() - .5) * shake), Math.round((Math.random() - .5) * shake)); shake *= .9; if (shake < .5) shake = 0; }
      g.drawImage(sky, 0, 0); ground();
      let k = 0, phase = 'rest', el = 0, kind = anim && anim.kind;
      if (anim){ el = now - anim.t0; k = Math.min(1, el / anim.fly); phase = k < 1 ? 'fly' : 'land';
        if (el >= anim.fly + anim.hold){ const cb = anim.done; anim = null; receiver = null; lineUp(); cb && cb(); return; } }
      // players, far to near: defense (navy), your receiver (pink, where the ball is going), your line (pink, backs to you)
      const ppl = [];
      const spot = anim ? anim.from : state.los;
      defense.forEach(([X, d], i) => ppl.push([X, spot + d + (anim && kind !== 'air' ? k * Math.min(6, (anim.to - anim.from) * .3) * (d > 4 ? 1 : .2) : 0), '#1d2b57', '#c8102e', 'front', 20 + i * 7]));
      if (receiver) ppl.push([receiver.X, receiver.yd, '#ff2e88', '#ffd23f', 'back', 88]);
      [-4.4, -2.2, 0, 2.2, 4.4].forEach((X, i) => ppl.push([X, spot - .8, '#ff2e88', '#ffd23f', 'back', [74, 66, 55, 63, 71][i]]));
      // you: the quarterback, back to the camera, ball in hand until the throw
      ppl.push([kind === 'air' ? -.3 * k : 0, spot - QB, '#ff2e88', '#ffd23f', 'back', 12, !anim || kind === 'air' ? 'hold' : el < 260 ? 'throw' : '']);
      ppl.sort((a, b) => b[1] - a[1]).forEach(p => player(...p));
      if (anim && kind !== 'air' && kind !== 'one'){
        // the throw: from your hands to the receiver, arcing up over the defense
        const e = kind === 'common' ? k : 1 - Math.pow(1 - k, 1.6), Xt = receiver ? receiver.X : 0, ydT = anim.to;
        const y0 = anim.from - QB + .3, yd = y0 + (ydT - y0) * e, zT = ydT - camYd, z = Math.max(.7, yd - camYd), X = .5 + (Xt - .5) * e, h = 2.3 + (1.3 - 2.3) * e + anim.arc * 4 * e * (1 - e);
        if (phase === 'fly') anim.ballYd = yd;
        if (phase === 'fly'){
          if (kind === 'student' || kind === 'world'){ anim.trail.push([X, yd, h]); if (anim.trail.length > 22) anim.trail.shift();
            anim.trail.forEach(([tx, ty, th], i) => { const a = i / anim.trail.length, tz = Math.max(.7, ty - camYd); box(sx(tx, tz) - 1, sy(tz, th) - 1, 2 + a * 2, 2 + a * 2, kind === 'world' ? `rgba(255,210,63,${a})` : `rgba(255,232,110,${a * .8})`); }); }
          if (kind === 'cold') for (let i = 1; i < 4; i++) box(sx(X, z) - i * 4, sy(z, h) + (i % 2) * 2, 3, 1, 'rgba(255,255,255,.7)');
          box(sx(X, z) - 2, sy(z, 0), Math.max(2, .6 * FV / z), 1, 'rgba(0,0,0,.35)');
          football(sx(X, z), Math.max(8, sy(z, h)), Math.min(26, Math.max(2, .55 * FV / z)), el / 70);
        } else if (kind === 'common'){ // Stuffed: the ball dies in a cloud of dust right at the line
          const t2 = el - anim.fly, kk = Math.min(1, t2 / 900), r = rnd(5), zz = Math.max(2, zT), bx = sx(Xt, zz), by = sy(zz);
          for (let i = 0; i < 22; i++){ const a = r() * 6.28, d = (4 + r() * 16) * Math.min(1, t2 / 250 + .2) * FV / zz / 8, rr = (3 + r() * 4 + kk * 6) * FV / zz / 8;
            g.fillStyle = `rgba(${[[150, 120, 85], [190, 160, 120], [215, 195, 160]][i % 3].join(',')},${.9 * (kk < .55 ? 1 : 1 - (kk - .55) / .45)})`; g.beginPath(); g.arc(bx + Math.cos(a) * d * 1.4, by - Math.abs(Math.sin(a)) * d, rr, 0, 7); g.fill(); }
        } else {   // caught
          const t2 = el - anim.fly, zz = Math.max(1.5, zT), bx = sx(Xt, zz), by = sy(zz, 1.3);
          football(bx, by, Math.min(18, Math.max(2, .55 * FV / zz)), 0);
          if (kind === 'knower'){ const kk = Math.min(1, t2 / 600); g.strokeStyle = `rgba(46,212,122,${1 - kk})`; g.lineWidth = 2; g.beginPath(); g.ellipse(bx, sy(zz), (2 + kk * 14) * FV / zz / 6, (1 + kk * 4) * FV / zz / 6, 0, 0, 7); g.stroke(); }
          if (kind === 'student' && t2 < 480){ const sc = t2 < 120 ? t2 / 120 : 1 - (t2 - 120) / 360, R = 8 * sc * Math.max(1, FV / zz / 6);
            for (let a = 0; a < 6.28; a += .5){ const rr = R * (a * 7 % 2 > 1 ? 1 : .55); box(bx + Math.cos(a) * rr - 1, by + Math.sin(a) * rr - 1, 3, 3, a % 1 > .5 ? '#ffb31f' : '#ff4d1a'); } box(bx - R * .3, by - R * .3, R * .6, R * .6, '#fff6c2'); }
          if (kind === 'world'){ if (t2 < 300){ g.fillStyle = 'rgba(0,0,0,.92)'; g.fillRect(-10, -10, bw + 20, BH + 20); } else if (t2 < 600){ g.fillStyle = `rgba(0,0,0,${.92 * (1 - (t2 - 300) / 300)})`; g.fillRect(-10, -10, bw + 20, BH + 20); } }
        }
      }
      if (anim && kind === 'air'){ // sacked: a defender fills the screen and the picture lurches
        const kk = Math.min(1, el / anim.fly); player(-2 + kk * 1.7, anim.from - QB + 4 - kk * 3.4, '#1d2b57', '#c8102e', 'front', 99);
        if (el < 400){ g.fillStyle = `rgba(255,60,90,${.35 * (1 - el / 400)})`; g.fillRect(-10, -10, bw + 20, BH + 20); }
        if (el > anim.fly * .6 && !anim.hit){ anim.hit = true; shake = 10; }
        g.fillStyle = `rgba(0,0,0,${Math.min(.5, kk * .5)})`; g.fillRect(-10, -10, bw + 20, BH + 20);
      }
      // your hands, holding the ball before the snap, following through on the throw
      slider(anim && anim.ballYd && phase === 'fly' ? anim.ballYd : anim && phase === 'land' && kind !== 'air' ? anim.to : state.los);
      if (fx){ const kk = (now - fx.t0) / fx.ms;
        if (kk >= 1) fx = null;
        else if (fx.kind === 'td'){ if (Math.floor(now / 120) % 2){ g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, bw, BH); }
          const r = rnd(Math.floor(now / 60)); for (let i = 0; i < 90; i++) box(r() * bw, r() * BH, 2, 2, ['#ffd23f', '#ff2e88', '#29e7ff', '#fff'][i % 4]); }
        else if (fx.kind === 'first'){ g.fillStyle = `rgba(255,210,63,${.35 * (1 - kk)})`; g.fillRect(0, sy(Math.max(1, state.los - camYd)) - 6, bw, 12); }
        else if (fx.kind === 'bad'){ g.fillStyle = `rgba(255,60,90,${.35 * (1 - kk)})`; g.fillRect(0, 0, bw, BH); }
        else if (fx.kind === 'fg'){ const p = Math.min(1, kk * 1.4), z = 2 + (110 - camYd - 2) * p, h = 1.5 + 12 * 4 * p * (1 - p) + 4 * p; football(sx(0, z), sy(z, h), Math.min(20, .55 * FV / z), now / 60); }
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      out.clearRect(0, 0, canvas.width, canvas.height); out.drawImage(buf, 0, 0, canvas.width, canvas.height);
    }
    const loop = now => { if (!alive) return; draw(now); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    function worldText(){ if (!overlay) return; overlay.innerHTML = '<b class="w1">WORLD</b><b class="w2">CLASS</b>'; overlay.className = 'wc-flash on';
      setTimeout(() => { overlay.className = 'wc-flash'; overlay.innerHTML = ''; }, 1300); }
    return {
      set(s){ state = { ...state, ...s }; if (s.ball != null && !anim) camYd = s.ball - BACK; },
      play(from, to, kind, done){
        const sp = SPEC[kind] || SPEC.common, fast = reduced();
        const fly = kind === 'world' ? Math.min(2400, sp.fly + Math.max(0, to - from - 35) * 18) : sp.fly;
        receiver = kind === 'air' || kind === 'one' ? null : { X: kind === 'common' ? (r0() - .5) * 3 : (r0() < .5 ? -1 : 1) * (3 + r0() * 6), yd: to };
        anim = { from, to, kind, t0: performance.now(), fly: fast ? 1 : fly, hold: fast ? 200 : sp.hold, arc: sp.arc, done, trail: [] };
        if (kind === 'world' && !fast) setTimeout(worldText, fly);
      },
      effect(kind, ms = 1400){ fx = { kind, t0: performance.now(), ms }; },
      stop(){ alive = false; cancelAnimationFrame(raf); ro && ro.disconnect(); }
    };
  }

  function make(canvas, overlay, opts = {}){
    if (!opts.soccer && opts.pov !== false) return makePOV(canvas, overlay);   // football: the quarterback's view
    const SOC = !!opts.soccer, FIELD = SOC ? pitch : base;
    const out = canvas.getContext('2d');
    const buf = document.createElement('canvas');
    const g = buf.getContext('2d');
    let first = true, cam = 0, bw = W, bh = H, ox = 0, pat = null;
    // size the pixel buffer to the screen's shape: the field keeps its width, the stands fill the rest
    function fit(){
      const cw = canvas.clientWidth || W * SCALE, ch = canvas.clientHeight || H * SCALE;
      if (cw / ch >= W / H){ bh = H; bw = Math.round(H * cw / ch); } else { bw = W; bh = Math.round(W * ch / cw); }
      ox = Math.floor((bw - W) / 2);
      buf.width = bw; buf.height = bh; canvas.width = bw * SCALE; canvas.height = bh * SCALE;
      out.imageSmoothingEnabled = false; pat = g.createPattern(tile, 'repeat');
    }
    fit();
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; ro && ro.observe(canvas);
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x) + ox, Math.round(y - cam), Math.round(w), Math.round(h)); };
    function football(x, y, { s = 1, col = '#7a3a12', spin = -1, squash = 0 } = {}){
      const w = Math.round(5 * s + squash * 3), h = Math.max(3, Math.round(8 * s - squash * 4)), x0 = x - w / 2, y0 = y - h / 2;
      rect(x0 - 1, y0 + 1, w + 2, h - 2, '#140c22'); rect(x0, y0, w, h, '#140c22');
      rect(x0 + 1, y0 + 1, w - 2, h - 2, col); rect(x0, y0 + 2, w, h - 4, col);
      if (spin < 0 || spin % 3 !== 1){ rect(x - .5, y0 + 2, 1, h - 4, '#ffffff'); for (let i = 0; i < h - 5; i += 2) rect(x - 1.5, y0 + 2.5 + i, 3, .7, '#ffffff'); }
      if (spin >= 0) rect(x0 + 1 + (spin % 3), y0 + 1, 1, h - 2, 'rgba(255,255,255,.35)');
      else rect(x0 + 1, y0 + 2, 1, h - 4, 'rgba(255,255,255,.3)');
    }
    function soccerBall(x, y, { s = 1, col = '#ffffff', spin = -1 } = {}){
      const rr = Math.max(3, Math.round(3.6 * s)), x0 = Math.round(x), y0 = Math.round(y);
      g.fillStyle = '#140c22'; g.beginPath(); g.arc(x0 + ox, y0 - cam, rr + 1, 0, 7); g.fill();
      g.fillStyle = col; g.beginPath(); g.arc(x0 + ox, y0 - cam, rr, 0, 7); g.fill();
      const ph = spin < 0 ? 0 : spin % 4;   // rolling patches
      const P = [[-1, -1], [1, 1], [2, -2], [-2, 2]];
      for (let i = 0; i < 2; i++){ const [dx, dy] = P[(i * 2 + ph) % 4]; rect(x0 + dx * s - 1, y0 + dy * s - 1, 2, 2, '#1a1a22'); }
      rect(x0 - rr + 1, y0 - 1, 1, 1, 'rgba(255,255,255,.6)');
    }
    const ballAt = (x, y, o) => SOC ? soccerBall(x, y, { ...o, col: o.col === '#b8860b' ? '#ffd23f' : '#ffffff' }) : football(x, y, o);
    function check(x, y, k){ const pts = [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1], [7, 0]]; const n = Math.ceil(pts.length * Math.min(1, k * 2));
      pts.slice(0, n).forEach(([dx, dy]) => { rect(x - 7 + dx * 2 - 1, y + dy * 2 - 1, 5, 5, '#0a3d1f'); }); pts.slice(0, n).forEach(([dx, dy]) => rect(x - 7 + dx * 2, y + dy * 2, 3, 3, '#2ed47a')); }
    // soccer: the ball moves across the pitch as well as up it, from teammate to teammate
    const r9 = rnd(Math.floor(Math.random() * 1e6));
    const MATES = SOC ? [[18, 40], [18, 120], [30, 70], [42, 34], [46, 126], [60, 62], [64, 104], [78, 42], [82, 118], [92, 80]].map(([y, x]) => [y, x + (r9() - .5) * 14]) : [];
    const FOES = SOC ? [[26, 52], [38, 108], [52, 82], [58, 30], [70, 128], [74, 72], [86, 58], [88, 100], [97, 80]].map(([y, x]) => [y, x + (r9() - .5) * 14]) : [];
    function kit(x, y, col, trim){   // a tiny player: head, shirt, shorts, legs
      rect(x - 3, y + 2, 7, 2, 'rgba(0,0,0,.3)');
      rect(x - 1, y - 9, 3, 3, '#e0ac86'); rect(x - 1, y - 10, 3, 1, '#3a2418');
      rect(x - 3, y - 6, 7, 4, col); rect(x - 3, y - 6, 7, 1, trim); rect(x - 4, y - 6, 1, 3, col); rect(x + 4, y - 6, 1, 3, col);
      rect(x - 2, y - 2, 5, 2, '#f4f4f4'); rect(x - 2, y, 1, 2, '#1a1a22'); rect(x + 2, y, 1, 2, '#1a1a22');
    }
    let state = { ball: 20, los: 20, ltg: 30, down: 1, trail: [], bx: CX }, anim = null, fx = null, lastBallY = wy(20), streak = [];
    const SPEC = {
      air:     { fly: 700, hold: 300, h: 0 },
      common:  { fly: 500, hold: 1100, h: 5 },
      cold:    { fly: 600, hold: 600, h: 4 },
      knower:  { fly: 950, hold: 1000, h: 22 },
      student: { fly: 1000, hold: 900, h: 26 },
      one:     { fly: 1, hold: 250, h: 0 },        // One Of A Kind: the fireworks overlay already sold it, the ball just appears in the end zone
      world:   { fly: 1100, hold: 1500, h: 30 }
    };
    function draw(now){
      let bx = SOC ? state.bx : CX, byd = state.ball, h = 0, k = 1, phase = 'rest', el = 0, kind = null;
      if (anim){
        kind = anim.kind; el = now - anim.t0; const sp = SPEC[kind];
        k = Math.min(1, el / anim.fly); const e = kind === 'air' ? k : 1 - Math.pow(1 - k, 2);
        byd = anim.from + (anim.to - anim.from) * e; h = sp.h * 4 * k * (1 - k);
        if (SOC){ bx = anim.fromX + (anim.toX - anim.fromX) * e; h *= .45; }   // passes stay lower
        phase = k < 1 ? 'fly' : 'land';
        if (el >= anim.fly + anim.hold){ const cb = anim.done; if (SOC) state.bx = anim.toX; anim = null; streak = []; state.ball = state.los = anim0; cb && cb(); return draw(now); }
      }
      // camera: keep the ball low in the frame so the field ahead is visible
      const target = Math.max(0, Math.min(WORLD - bh, wy(byd) - bh * .72));
      if (first){ cam = target; first = false; }
      cam += (target - cam) * (anim ? .18 : .1); if (Math.abs(target - cam) < .3) cam = target;
      g.clearRect(0, 0, bw, bh);
      if (ox > 0){
        pat.setTransform(new DOMMatrix().translate(0, -Math.round(cam * .6)));
        g.fillStyle = pat; g.fillRect(0, 0, ox, bh); g.fillRect(ox + W, 0, bw - ox - W, bh);
        g.fillStyle = 'rgba(7,4,20,.55)'; g.fillRect(0, 0, ox, bh); g.fillRect(ox + W, 0, bw - ox - W, bh);
        // LED boards along the front of the stands
        for (let y = Math.floor(cam / 12) * 12; y < cam + bh; y += 12){ const c = ['#ff2e88', '#29e7ff', '#ffd23f'][(Math.floor(y / 12) + Math.floor(now / 400)) % 3];
          rect(-5, y, 4, 11, c); rect(W + 1, y, 4, 11, c); rect(-6, y, 1, 12, '#000'); rect(W + 5, y, 1, 12, '#000'); }
        // yard markers on the right edge of the screen
        const mx = bw - ox - 12;
        if (mx > W + 12 && !SOC) for (let yd = 0; yd <= 100; yd += 10){ const y = wy(yd), n = String(yd <= 50 ? yd : 100 - yd);
          rect(mx + 6, y, 6, 1, 'rgba(255,255,255,.8)');
          [...n].forEach((ch, i) => { const gph = DIG[ch]; for (let k = 0; k < 15; k++) if (gph[k] === '1') rect(mx - 4 * n.length + i * 4 + k % 3, y - 2 + Math.floor(k / 3), 1, 1, yd === 50 ? '#ffd23f' : 'rgba(255,255,255,.8)'); }); }
      }
      g.drawImage(FIELD, ox, -Math.round(cam));
      // drive trail, line of scrimmage, line to gain, chain marker
      state.trail.forEach((y, i) => rect(L + 3, wy(y) - 1, 3, 2, i === state.trail.length - 1 ? '#fff' : 'rgba(255,255,255,.5)'));
      if (!SOC) rect(L, wy(state.los) - 1, R - L, 2, '#29e7ff');
      if (SOC){
        const near = (y, x) => Math.abs(wy(y) - wy(byd)) < 14 && Math.abs(x - bx) < 14;
        FOES.forEach(([y, x]) => { if (!near(y, x)) kit(x, wy(y), '#1d2b57', '#c8102e'); });
        MATES.forEach(([y, x]) => { if (!near(y, x) && !(anim && Math.abs(wy(y) - wy(anim.to)) < 14 && Math.abs(x - anim.toX) < 14)) kit(x, wy(y), '#ff2e88', '#ffd23f'); });
        if (anim && anim.kind !== 'air') kit(anim.toX, wy(anim.to) - 3, '#ff2e88', '#ffd23f');      // the teammate the pass is going to
        if (!anim || phase === 'land') kit(bx - 3, wy(byd) - 3, '#ff2e88', '#ffd23f');            // whoever has the ball
        else kit(anim.fromX - 3, wy(anim.from) - 3, '#ff2e88', '#ffd23f');                       // the passer
      }
      if (!SOC){ if (state.ltg < 100){ rect(L, wy(state.ltg) - 1, R - L, 2, '#ffd23f'); rect(R + 1, wy(state.ltg) - 4, 3, 7, '#ff7a1f'); }
      rect(R + 1, wy(state.los) - 3, 3, 6, '#ff7a1f'); }
      const by = wy(byd);
      // tier effects under the ball
      if (kind === 'knower' && phase === 'land'){ const kk = Math.min(1, (el - anim.fly) / 600);
        g.strokeStyle = `rgba(46,212,122,${1 - kk})`; g.lineWidth = 2; g.beginPath(); g.ellipse(bx + ox, by - cam, 4 + kk * 26, 2 + kk * 10, 0, 0, 7); g.stroke();
        g.strokeStyle = `rgba(160,255,200,${.8 * (1 - kk)})`; g.lineWidth = 1; g.beginPath(); g.ellipse(bx + ox, by - cam, 2 + kk * 16, 1 + kk * 6, 0, 0, 7); g.stroke();
        check(bx, by + 8, (el - anim.fly) / 500); }
      // Screen Pass: quick, flat throw with speed lines trailing it
      if (kind === 'cold' && phase === 'fly') for (let i = 0; i < 3; i++) rect(bx - 4 + i * 4, by - h + 6 + (i % 2) * 2, 1, 5 + (i % 2) * 2, 'rgba(255,255,255,.7)');
      // Big Play: a golden double-helix spiral wrapped around the ball's path while it flies
      if (kind === 'student' && phase === 'fly'){ streak.push([bx, by - h, el]); if (streak.length > 34) streak.shift();
        streak.forEach(([sx, sy, se], i) => { const a = (i + 1) / streak.length, ang = se / 38;
          for (const off of [0, Math.PI]){ const r = 4 + 3 * a, dx = Math.cos(ang + off) * r, front = Math.sin(ang + off) > 0;
            rect(Math.round(sx + dx) - 1, Math.round(sy), 2, 2, front ? `rgba(255,232,110,${.35 + .65 * a})` : `rgba(205,135,10,${.25 + .5 * a})`); } });
        const ang = el / 38; for (const off of [0, Math.PI]){ const dx = Math.cos(ang + off) * 7, front = Math.sin(ang + off) > 0;
          rect(Math.round(bx + dx) - 1, Math.round(by - h) - 1, 3, 3, front ? '#fff3b0' : '#e0a21c'); } }
      // gold streak behind the World Class ball
      if (kind === 'world' && phase === 'fly'){ streak.push([bx, by - h]); if (streak.length > 26) streak.shift();
        streak.forEach(([sx, sy], i) => { const a = i / streak.length; rect(sx - 2 * a, sy, 4 * a + 1, 3, `rgba(255,210,63,${a})`); rect(sx - .5, sy, 1, 3, `rgba(255,255,220,${a})`); }); }
      // shadow + ball
      {
        rect(bx - 3, by + 3, 6, 2, 'rgba(0,0,0,.35)');
        const squash = 0;
        ballAt(bx, by - h, { s: 1 + h / 28, col: kind === 'world' ? '#b8860b' : '#7a3a12', spin: kind === 'cold' || kind === 'knower' || kind === 'world' || kind === 'student' ? (phase === 'fly' ? Math.floor(el / 50) : -1) : -1, squash });
      }
      // Stuffed: the ball gets swallowed by a cloud of dust
      if (kind === 'common' && phase === 'land'){ const t2 = el - anim.fly, kk = Math.min(1, t2 / 900), fade = kk < .55 ? 1 : 1 - (kk - .55) / .45;
        const r = rnd(5);
        for (let i = 0; i < 20; i++){ const a = r() * Math.PI * 2, d = (4 + r() * 13) * Math.min(1, t2 / 250 + .2), rr = 3.5 + r() * 4 + kk * 6;
          const px = bx + Math.cos(a) * d * 1.4, py = by + 1 + Math.sin(a) * d * .6 - kk * 6 * r();
          g.fillStyle = `rgba(${[[150, 120, 85], [190, 160, 120], [120, 95, 70], [215, 195, 160]][i % 4].join(',')},${.9 * fade})`;
          g.beginPath(); g.arc(Math.round(px + ox), Math.round(py - cam), rr, 0, 7); g.fill(); }
        for (let i = 0; i < 10; i++){ const a = r() * Math.PI * 2, d = kk * (12 + r() * 10); rect(bx + Math.cos(a) * d, by + Math.sin(a) * d * .5 - kk * 4, 1, 1, `rgba(120,90,60,${fade})`); } }
      // Big Play: a quick pixel 💥 impact where the ball lands, popping in and out
      if (kind === 'student' && phase === 'land'){ const t2 = el - anim.fly, D = 480;
        if (t2 < D){ const sc = t2 < 120 ? t2 / 120 * 1.15 : t2 < 200 ? 1.15 - (t2 - 120) / 80 * .15 : 1 - Math.pow((t2 - 200) / (D - 200), 2);
          const R = 15 * sc, cx = bx, cy = by - 2, P = 2;
          for (let yy = -R; yy <= R; yy += P) for (let xx = -R * 1.3; xx <= R * 1.3; xx += P){
            const a = Math.atan2(yy, xx / 1.3), d = Math.hypot(xx / 1.3, yy), spike = R * (.55 + .45 * Math.abs(Math.cos(a * 4.5 + .3)) * (.75 + .25 * Math.cos(a * 2)));
            if (d > spike) continue;
            const f = d / spike;
            rect(Math.round((cx + xx) / P) * P, Math.round((cy + yy) / P) * P, P, P, f > .78 ? '#7a1a06' : f > .55 ? '#ff4d1a' : f > .3 ? '#ffb31f' : '#fff6c2'); }
          if (t2 > 60 && t2 < 360) for (let i = 0; i < 6; i++){ const a = i * 1.05 + .4, d = R * 1.25 + (t2 - 60) / 300 * 8; rect(Math.round(cx + Math.cos(a) * d * 1.3), Math.round(cy + Math.sin(a) * d), 2, 2, '#ffe36e'); } } }
      // lights out for World Class
      if (kind === 'world' && phase === 'land'){ const t2 = el - anim.fly;
        if (t2 < 300){ g.fillStyle = 'rgba(0,0,0,.92)'; g.fillRect(0, 0, bw, bh); }
        else if (t2 < 600){ g.fillStyle = `rgba(0,0,0,${.92 * (1 - (t2 - 300) / 300)})`; g.fillRect(0, 0, bw, bh); } }
      if (fx){
        const kk = (now - fx.t0) / fx.ms;
        if (kk >= 1) fx = null;
        else if (fx.kind === 'td'){
          if (SOC){ const bulge = Math.sin(Math.min(1, kk * 3) * Math.PI) * 6;   // the net billows
            for (let x = CX - 17; x <= CX + 17; x += 3) rect(x, 34 - bulge * (1 - Math.abs(x - CX) / 18), 1, 16, Math.floor(now / 120) % 2 ? '#fff' : '#ffd23f');
            soccerBall(CX + Math.sin(now / 90) * 4, 42 - bulge, {}); }
          else if (Math.floor(now / 120) % 2){ g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(L + ox, wy(100) - 50 - cam, R - L, 50); }
          const r = rnd(Math.floor(now / 60)); for (let i = 0; i < 70; i++) rect(L + r() * (R - L), cam + r() * bh, 2, 2, ['#ffd23f', '#ff2e88', '#29e7ff', '#fff'][i % 4]);
        } else if (fx.kind === 'first'){ g.fillStyle = `rgba(255,210,63,${.5 * (1 - kk)})`; g.fillRect(L + ox, wy(state.los) - 4 - cam, R - L, 8); }
        else if (fx.kind === 'bad'){ g.fillStyle = `rgba(255,60,90,${.35 * (1 - kk)})`; g.fillRect(0, 0, bw, bh); }
        else if (fx.kind === 'fg'){ const p = Math.min(1, kk * 1.5); ballAt(CX, wy(state.ball) - (wy(state.ball) - 4) * p, { s: 1 - p * .4, spin: Math.floor(now / 50) }); }
      }
      // depth: far end of the field falls into shadow
      const sh = g.createLinearGradient(0, 0, 0, bh * .4); sh.addColorStop(0, 'rgba(5,3,20,.6)'); sh.addColorStop(1, 'rgba(5,3,20,0)'); g.fillStyle = sh; g.fillRect(0, 0, bw, bh * .4);
      out.clearRect(0, 0, canvas.width, canvas.height); out.drawImage(buf, 0, 0, canvas.width, canvas.height);
    }
    let anim0 = 20;
    let raf = 0, alive = true;
    const loop = now => { if (!alive) return; draw(now); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    function worldText(){
      if (!overlay) return;
      overlay.innerHTML = '<b class="w1">WORLD</b><b class="w2">CLASS</b>';
      overlay.className = 'wc-flash on';
      setTimeout(() => { overlay.className = 'wc-flash'; overlay.innerHTML = ''; }, 1300);
    }
    return {
      set(s){ state = { ...state, ...s }; },
      play(from, to, kind, done){
        const sp0 = SPEC[kind] || SPEC.common, fast = reduced();
        // World Class goes all the way to the end zone: a longer flight for a longer distance
        const sp = kind === 'world' ? { ...sp0, fly: Math.min(2600, sp0.fly + Math.max(0, to - from - 35) * 22) } : sp0;
        anim0 = to;
        // soccer: pass sideways-and-forward or straight up the pitch, never out of play
        let toX = CX;
        if (SOC){ const fwd = to - from, side = kind === 'air' ? (Math.random() - .5) * 20 : (Math.random() < .35 ? 0 : (Math.random() < .5 ? -1 : 1) * (12 + Math.random() * Math.min(40, 14 + fwd * 1.5)));
          toX = to >= 100 ? CX + (Math.random() - .5) * 18 : Math.max(L + 16, Math.min(R - 16, state.bx + side)); }
        anim = { from, to, kind, t0: performance.now(), fly: fast ? 1 : sp.fly, hold: fast ? 200 : sp.hold, done, fromX: state.bx, toX };
        if (kind === 'world' && !fast) setTimeout(worldText, sp.fly);
      },
      effect(kind, ms = 1400){ fx = { kind, t0: performance.now(), ms }; },
      stop(){ alive = false; cancelAnimationFrame(raf); ro && ro.disconnect(); }
    };
  }
  return { make };
})();
