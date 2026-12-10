// Ballin drive field. Football: a pixel stadium where the football mascot climbs up toward the end zone (makeClimb). Soccer: a vertical retro pixel pitch.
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

  /* ---------- football: the climb ----------
     A tall pixel-art stadium seen from above, as wide as the screen. Your mascot (a little football with eyes and sneakers)
     starts on its spot and climbs UP the field toward their end zone as answers land; rarer answers carry it farther.
     The camera rides with it, defenders mill about ahead, and a yardage gauge on the right scrolls with the field. */
  const F35 = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
    H: '101101111101101', I: '111010010010111', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
    Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', Y: '101101010010010',
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010',
    8: '111101111101111', 9: '111101111001111', ':': '000010000010000', ' ': '000000000000000', '-': '000000111000000' };
  function makeClimb(canvas, overlay){
    const out = canvas.getContext('2d'), buf = document.createElement('canvas'), g = buf.getContext('2d');
    const S = 5, GL = 150, BOT = 770;                    // px per yard; their goal line in world px; world height
    const yOf = yd => GL + (100 - yd) * S;               // yard → world y (their end zone at the top)
    let BH = 200, bw = 356, FW = 220, fx0 = 68, fx1 = 288, K = 4;
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const text = (str, x, y, s, c) => { [...str].forEach((ch, i) => { const f = F35[ch] || F35[' ']; for (let k = 0; k < 15; k++) if (f[k] === '1') box(x + (i * 4 + k % 3) * s, y + Math.floor(k / 3) * s, s, s, c); }); };
    const tw = (str, s) => (str.length * 4 - 1) * s;
    const crowdPat = g.createPattern(tile, 'repeat');
    // stars in the sky, fixed in the world
    const rs = rnd(31), stars = Array.from({ length: 90 }, () => [rs(), rs() * 64, rs() < .5 ? '#fff' : '#9fd8ff', .3 + rs() * .6]);

    // the yardage gauge on the right: a DOM strip that scrolls with the field (crisp text at any size)
    const host = canvas.parentNode, gauge = document.createElement('div');
    gauge.className = 'ygauge'; gauge.setAttribute('aria-hidden', 'true');
    const CAP = [[51, 'midfield'], [65, 'field goal range'], [80, 'the red zone'], [100, 'touchdown']];
    gauge.innerHTML = `<div class="yg-rail"></div><div class="yg-strip">${Array.from({ length: 11 }, (_, i) => i * 10).map(yd =>
      `<i class="yg-tick" data-yd="${yd}"><b>${yd % 100 ? (yd <= 50 ? yd : 100 - yd) : 'G'}</b></i>`).join('')}${CAP.map(([yd, t]) => `<em class="yg-cap" data-yd="${yd}">${t}</em>`).join('')}<span class="yg-ball"></span></div>`;
    host && host.appendChild(gauge);
    const strip = gauge.querySelector('.yg-strip'), pill = gauge.querySelector('.yg-ball');
    const place = () => { strip.querySelectorAll('[data-yd]').forEach(el => { el.style.top = (yOf(+el.dataset.yd) * K) + 'px'; }); };

    function fit(){
      const cw = canvas.clientWidth || 1280, ch = canvas.clientHeight || 720;
      BH = 200; bw = Math.round(BH * cw / ch); if (bw < 150){ bw = 150; BH = Math.round(150 * ch / cw); }   // phones: a taller window, more field
      FW = Math.round(Math.max(96, Math.min(250, bw * .6))); fx0 = Math.round((bw - FW) / 2); fx1 = fx0 + FW;
      buf.width = bw; buf.height = BH; canvas.width = bw * SCALE; canvas.height = BH * SCALE; out.imageSmoothingEnabled = false;
      K = ch / BH; place();
    }
    fit();
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; ro && ro.observe(canvas);
    const xOf = u => fx0 + FW * u;                       // u: 0 (left sideline) → 1 (right sideline)

    let state = { ball: 50, los: 50, ltg: 60, trail: [] }, anim = null, fx = null, alive = true, raf = 0, shake = 0;
    let camTop = 0, ballYd = 50, ballU = .5, tilt = 0, sparks = [], defense = [], last = performance.now();
    const r0 = rnd(Math.floor(Math.random() * 1e6));
    const lineUp = () => { defense = Array.from({ length: 8 }, (_, i) => ({ u: .12 + r0() * .76, yd: state.los + 3 + i * 3.2 + r0() * 3, ph: r0() * 6, vx: (r0() - .5) * .02 })); };
    lineUp();

    // a tiny top-down player: helmet, shoulders, legs that step
    function chibi(x, y, jersey, trim, t, face = 1){
      x = Math.round(x); y = Math.round(y); const st = Math.floor(t / 160) % 2;
      box(x - 3, y + 3, 7, 2, 'rgba(0,0,0,.25)');
      box(x - 2, y + 1 + st, 2, 3, '#1b1b1b'); box(x + 1, y + 2 - st, 2, 3, '#1b1b1b');          // legs
      box(x - 4, y - 3, 9, 5, jersey); box(x - 4, y - 3, 9, 1, trim);                           // shoulder pads
      box(x - 2, y - 7, 5, 5, jersey); box(x - 2, y - 7, 5, 1, '#ffffff'); box(x, y - 7, 1, 5, trim);   // helmet + stripe
      if (face > 0) box(x - 2, y - 3, 5, 1, '#c9c9c9');                                         // facemask
    }
    // the mascot: a football with big eyes, white end stripes, laces and little sneakers
    function mascot(x, y, t, sq, kind){
      x = Math.round(x); y = Math.round(y);
      const hw = 9 * (1 - sq * .18), hh = 6.5 * (1 + sq * .3), run = anim && anim.t > 0 ? Math.floor(t / 70) % 2 : Math.floor(t / 400) % 2;
      box(x - 8, y + hh + 2, 16, 2, 'rgba(0,0,0,.3)');                                            // shadow
      box(x - 5, y + hh - 1 + run, 4, 3, '#ffffff'); box(x + 2, y + hh - run, 4, 3, '#ffffff');  // sneakers
      box(x - 5, y + hh + 1 + run, 4, 1, '#29e7ff'); box(x + 2, y + hh + 2 - run, 4, 1, '#29e7ff');
      const oval = (rw, rh, c) => { for (let dy = -Math.floor(rh); dy <= Math.floor(rh); dy++){ const hwid = Math.round(rw * Math.sqrt(Math.max(0, 1 - (dy / rh) * (dy / rh)))); if (hwid > 0) box(x - hwid, y + dy, hwid * 2 + 1, 1, c); } };
      oval(hw + 1, hh + 1, '#2a1206'); oval(hw, hh, '#8b4513'); oval(hw - 2, hh - 2.5, '#a0561f');
      box(x - hw + 2, y - 2, 1, 4, '#f4ead8'); box(x + hw - 2, y - 2, 1, 4, '#f4ead8');            // end stripes
      box(x - 3, y - hh + 1, 7, 1, '#f4ead8'); for (let k = -2; k <= 2; k += 2) box(x + k, y - hh, 1, 3, '#f4ead8');   // laces
      const blink = Math.floor(t / 2600) % 7 === 3 && (t % 2600) < 140;
      for (const ex of [-4, 2]){ if (blink){ box(x + ex, y, 3, 1, '#1a0c04'); continue; }
        box(x + ex, y - 1, 3, 3, '#ffffff'); box(x + ex + 1, y - 1 + (kind === 'air' ? 1 : 0), 2, 2, '#111'); box(x + ex + 1, y - 1, 1, 1, '#ffffff'); }
      box(x - 6, y + 2, 2, 1, '#ff7aa8'); box(x + 5, y + 2, 2, 1, '#ff7aa8');                       // cheeks
      box(x - 1, y + 3, 3, 1, '#2a1206');                                                            // smile
    }

    const SPEC = { air: { fly: 700, hold: 800 }, common: { fly: 600, hold: 900 }, cold: { fly: 700, hold: 800 }, knower: { fly: 1000, hold: 900 },
      student: { fly: 1250, hold: 900 }, world: { fly: 1700, hold: 1300 }, one: { fly: 900, hold: 400 } };
    const GLOW = { cold: '#29e7ff', knower: '#5cff8a', student: '#ff9f1c', world: '#ffd23f', one: '#ff2e88' };

    function draw(now){
      const dt = Math.min(50, now - last); last = now;
      const t = now;
      // the mascot's flight for the current play
      let sq = 0, kind = anim ? anim.kind : '';
      if (anim){
        const el = now - anim.t0, k = Math.min(1, el / anim.fly);
        anim.t = el;
        if (anim.kind === 'air'){ const p = k < .35 ? k / .35 : 1; ballYd = anim.from + (anim.to - anim.from) * (1 - Math.pow(1 - p, 2)); ballU = .5 + Math.sin(k * 30) * .02 * (1 - k); shake = Math.max(shake, k < .4 ? 3 : 0); }
        else { const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; ballYd = anim.from + (anim.to - anim.from) * e; ballU = anim.u0 + (anim.u1 - anim.u0) * e + Math.sin(k * Math.PI * 2) * anim.weave * (1 - k);
          sq = k < 1 ? Math.sin(k * Math.PI) * (anim.to - anim.from > 20 ? 1 : .6) : 0;
          if (GLOW[anim.kind] && k < 1 && Math.random() < .7) sparks.push({ x: ballU, yd: ballYd - .6, vx: (Math.random() - .5) * .006, vy: -(Math.random() * .08), life: 600, c: GLOW[anim.kind] }); }
        if (k >= 1 && !anim.landed){ anim.landed = true; ballYd = anim.to; for (let i = 0; i < 14; i++) sparks.push({ x: ballU, yd: ballYd, vx: (Math.random() - .5) * .02, vy: (Math.random() - .5) * .35, life: 500, c: GLOW[anim.kind] || '#ffffff' }); }
        if (el >= anim.fly + anim.hold){ const cb = anim.done; anim = null; cb && cb(); }
      } else { ballYd += (state.ball - ballYd) * .2; ballU += (.5 - ballU) * .05; }
      // camera: keep the mascot low on screen, under the question card, eased
      const want = Math.max(0, Math.min(BOT - BH, yOf(ballYd) - BH * .8));
      camTop += (want - camTop) * Math.min(1, dt / (anim ? 90 : 260));
      const cy = Math.round(camTop), sy = wy => wy - cy;
      shake *= .88; const sh = shake > .3 ? Math.round((Math.random() - .5) * shake * 2) : 0;

      // sky + scoreboard + blimp
      g.setTransform(1, 0, 0, 1, sh, 0);
      const skyBot = sy(100);
      if (skyBot > 0){ const gr = g.createLinearGradient(0, sy(0), 0, sy(100)); gr.addColorStop(0, '#05031a'); gr.addColorStop(1, '#2a1650'); g.fillStyle = gr; g.fillRect(0, 0, bw, skyBot);
        for (const [sx0, syw, c, a] of stars){ g.globalAlpha = a * (.6 + .4 * Math.sin(t / 600 + sx0 * 40)); box(sx0 * bw, sy(syw), 1, 1, c); } g.globalAlpha = 1;
        const bx = ((t / 60) % (bw + 60)) - 40; box(bx, sy(20), 34, 9, '#c9ccd6'); box(bx + 2, sy(19), 30, 1, '#e6e8ee'); box(bx + 34, sy(22), 3, 5, '#9a9eab'); box(bx - 2, sy(22), 3, 5, '#9a9eab'); text('BALLIN', bx + 5, sy(22), 1, '#ff2e88');
        const sw = 92, sx1 = Math.round(bw / 2 - sw / 2);
        box(sx1 - 2, sy(40), sw + 4, 36, '#2a2350'); box(sx1, sy(42), sw, 30, '#07051a');
        text('HOME 20', sx1 + 4, sy(46), 1, '#ffd23f'); text('AWAY 24', sx1 + sw - 4 - tw('AWAY 24', 1), sy(46), 1, '#ffd23f');
        text('4TH', sx1 + 4, sy(55), 1, '#29e7ff'); const clk = '0:07'; text(clk, sx1 + sw / 2 - tw(clk, 2) / 2, sy(53), 2, '#ff3b3b');
        text('LAST DRIVE', sx1 + sw / 2 - tw('LAST DRIVE', 1) / 2, sy(65), 1, Math.floor(t / 400) % 2 ? '#ffffff' : '#8f8aa8');
        box(sx1 + sw / 2 - 1, sy(72), 3, 28, '#2a2350'); }
      // stands: the crowd behind their end zone and down both sides, scrolling with the field
      g.save(); g.translate(sh, -cy % 36); g.fillStyle = crowdPat;
      const top = Math.max(0, sy(76));
      g.fillRect(0, top + (cy % 36), bw, BH - top);
      g.restore();
      // camera flashes in the crowd
      for (let i = 0; i < 3; i++) if (Math.random() < .5){ const fxp = Math.random() * bw; if (fxp < fx0 - 10 || fxp > fx1 + 10 || Math.random() < .2) box(fxp, top + Math.random() * (BH - top), 1, 1, '#ffffff'); }
      // sideline strip and the wall
      box(fx0 - 12, Math.max(0, sy(96)), FW + 24, BH, '#24663a'); box(fx0 - 13, Math.max(0, sy(96)), 1, BH, '#05030e'); box(fx1 + 12, Math.max(0, sy(96)), 1, BH, '#05030e');
      for (let wyy = 100; wyy < BOT; wyy += 9){ const y = sy(wyy); if (y < -4 || y > BH) continue; box(fx0 - 13, y, 1, 4, ['#ff2e88', '#29e7ff', '#ffd23f'][(wyy / 9) % 3 | 0]); box(fx1 + 12, y, 1, 4, ['#ff2e88', '#29e7ff', '#ffd23f'][(wyy / 9 + 1) % 3 | 0]); }
      // turf: 5-yard mow bands, end zones
      for (let yd = 0; yd < 100; yd += 5){ const y0 = sy(yOf(yd + 5)); if (y0 > BH || y0 + 5 * S < 0) continue; box(fx0, y0, FW, 5 * S, (yd / 5) % 2 ? '#2f9e44' : '#37ad4e'); }
      for (const [z0, c1, c2] of [[GL - 50, '#ff2e88', '#d81b6f'], [yOf(0), '#1aa3c8', '#128aab']]){ const y0 = sy(z0); if (y0 > BH || y0 + 50 < 0) continue;
        for (let yy = 0; yy < 50; yy += 5) for (let xx = 0; xx < FW; xx += 5) box(fx0 + xx, y0 + yy, 5, 5, ((xx + yy) / 5) % 2 ? c1 : c2);
        text('BALLIN', bw / 2 - tw('BALLIN', 3) / 2, y0 + 17, 3, '#ffffff'); }
      // lines, hashes, numbers
      for (let yd = 0; yd <= 100; yd += 5){ const y = sy(yOf(yd)); if (y < -2 || y > BH) continue; box(fx0, y, FW, yd % 100 ? 1 : 2, 'rgba(255,255,255,.92)'); }
      for (let yd = 1; yd < 100; yd++) if (yd % 5){ const y = sy(yOf(yd)); if (y < 0 || y > BH) continue; for (const u of [.02, .38, .6, .96]) box(xOf(u), y, 3, 1, 'rgba(255,255,255,.6)'); }
      for (let yd = 10; yd <= 90; yd += 10){ const y = sy(yOf(yd)); if (y < -12 || y > BH) continue; const n = String(yd <= 50 ? yd : 100 - yd);
        text(n, fx0 + 6, y - 5, 2, 'rgba(255,255,255,.85)'); text(n, fx1 - 6 - tw(n, 2), y - 5, 2, 'rgba(255,255,255,.85)'); }
      box(fx0, 0, 2, BH, '#f4f4f4'); box(fx1 - 2, 0, 2, BH, '#f4f4f4');
      // goal post behind their end zone: uprights rising into the stands
      { const y = sy(GL - 52), cx = bw / 2; if (y > -40 && y < BH + 10){ box(cx - 1, y, 2, 8, '#ffd23f'); box(cx - 15, y - 2, 30, 2, '#ffd23f'); box(cx - 15, y - 26, 2, 24, '#ffd23f'); box(cx + 13, y - 26, 2, 24, '#ffd23f'); box(cx - 15, y - 26, 2, 1, '#fff6c2'); } }
      // line of scrimmage (blue) and line to gain (yellow)
      if (state.los > 0 && state.los < 100){ const y = sy(yOf(state.los)); box(fx0, y - 1, FW, 2, '#29e7ff'); }
      if (state.ltg > 0 && state.ltg < 100){ const y = sy(yOf(state.ltg)); const fl = fx && fx.kind === 'first' && Math.floor((t - fx.t0) / 120) % 2; box(fx0, y - 1, FW, 2, fl ? '#ffffff' : '#ffd23f'); box(fx0 - 6, y - 3, 4, 6, '#ff9f1c'); box(fx1 + 2, y - 3, 4, 6, '#ff9f1c'); }
      // where earlier plays ended
      (state.trail || []).forEach((yd, i, a) => { if (i === a.length - 1) return; const y = sy(yOf(yd)); if (y > -2 && y < BH) box(bw / 2 - 1, y - 1, 3, 3, 'rgba(255,255,255,.35)'); });
      // sideline crew: a referee and a cart camera that keep pace with the mascot
      const by = sy(yOf(ballYd));
      chibi(fx0 - 6, by + 4 + Math.sin(t / 300), '#f4f4f4', '#111111', t, 1); box(fx0 - 9, by, 6, 1, '#111'); box(fx0 - 9, by - 2, 6, 1, '#111');
      box(fx1 + 4, by - 6, 7, 9, '#3a3a46'); box(fx1 + 5, by - 9, 5, 3, '#111'); box(fx1 + 6, by - 8, 2, 1, Math.floor(t / 500) % 2 ? '#ff2a2a' : '#550000');
      // defenders milling ahead of the ball
      for (const p of defense){ p.ph += dt / 900; p.u += Math.sin(p.ph) * .0015 + p.vx * (dt / 1000); p.u = Math.max(.06, Math.min(.94, p.u));
        const y = sy(yOf(p.yd)); if (y < -12 || y > BH + 12) continue;
        const near = Math.abs(p.yd - ballYd) < 3 && anim && anim.kind !== 'air'; chibi(xOf(p.u) + (near ? (p.u < ballU ? -3 : 3) : 0), y, '#1d2a6b', '#c8102e', t + p.ph * 300, -1); }
      // the sack: a defender barrels in
      if (anim && anim.kind === 'air'){ const k = Math.min(1, (now - anim.t0) / (anim.fly * .4)); chibi(xOf(.5) + 2, by - 22 + k * 14, '#1d2a6b', '#c8102e', t, -1);
        if (k >= 1) for (let i = 0; i < 3; i++){ const a = t / 200 + i * 2.1; box(xOf(ballU) + Math.cos(a) * 10, by - 10 + Math.sin(a) * 3, 2, 2, '#ffd23f'); } }
      // speed lines and sparkles
      if (anim && !anim.landed && anim.kind !== 'air') for (let i = 0; i < 4; i++) box(xOf(ballU) - 6 + i * 4, by + 10 + (t / 20 + i * 7) % 14, 1, 4, 'rgba(255,255,255,.55)');
      sparks = sparks.filter(s => (s.life -= dt) > 0);
      for (const s of sparks){ s.x += s.vx; s.yd += s.vy * (dt / 16) * .2; g.globalAlpha = Math.min(1, s.life / 300); box(xOf(s.x), sy(yOf(s.yd)), 2, 2, s.c); } g.globalAlpha = 1;
      mascot(xOf(ballU), by, t, sq, kind);
      // big moments
      if (fx){ const el = now - fx.t0, k = el / fx.ms;
        if (k >= 1) fx = null;
        else if (fx.kind === 'bad'){ g.fillStyle = `rgba(255,40,60,${.35 * (1 - k)})`; g.fillRect(0, 0, bw, BH); }
        else if (fx.kind === 'td' || fx.kind === 'fg'){ const rr = rnd(77); for (let i = 0; i < (fx.kind === 'td' ? 7 : 3); i++){ const cxp = rr() * bw, cyp = BH * (.15 + rr() * .4), d0 = rr() * .3, kk = Math.max(0, (k - d0) / .5);
            if (kk <= 0 || kk >= 1) continue; const c = ['#ff2e88', '#29e7ff', '#ffd23f', '#5cff8a', '#ffffff'][i % 5];
            for (let a = 0; a < 16; a++){ const ang = a / 16 * 6.283, rad = kk * 34; g.globalAlpha = 1 - kk; box(cxp + Math.cos(ang) * rad, cyp + Math.sin(ang) * rad + kk * kk * 10, 2, 2, c); } }
          g.globalAlpha = 1; if (fx.kind === 'td') for (let i = 0; i < 40; i++){ const rx = rnd(i + 5)(), fall = (el / 6 + rx * 400) % (BH + 20); box(rx * bw, fall - 10, 2, 3, ['#ff2e88', '#29e7ff', '#ffd23f', '#ffffff'][i % 4]); } } }
      g.setTransform(1, 0, 0, 1, 0, 0);
      out.clearRect(0, 0, canvas.width, canvas.height); out.drawImage(buf, 0, 0, canvas.width, canvas.height);
      // gauge follows the same camera
      strip.style.transform = `translateY(${-camTop * K}px)`;
      pill.style.top = (yOf(ballYd) * K) + 'px';
      const yb = Math.round(ballYd); pill.textContent = yb >= 100 ? 'TD' : yb <= 0 ? 'G' : yb === 50 ? '50' : (yb > 50 ? 'OPP ' + (100 - yb) : 'OWN ' + yb);
    }
    const loop = now => { if (!alive) return; draw(now); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    function worldText(){ if (!overlay) return; overlay.innerHTML = '<b class="w1">WORLD</b><b class="w2">CLASS</b>'; overlay.className = 'wc-flash on';
      setTimeout(() => { overlay.className = 'wc-flash'; overlay.innerHTML = ''; }, 1300); }
    return {
      set(s){ const had = state.los; state = { ...state, ...s }; if (s.ball != null && !anim) ballYd = s.ball; if (s.los != null && s.los !== had && !anim) lineUp(); },
      play(from, to, kind, done){
        const sp = SPEC[kind] || SPEC.common, fast = reduced();
        const fly = kind === 'world' ? Math.min(2600, sp.fly + Math.max(0, to - from - 30) * 20) : sp.fly;
        state.ball = to;
        anim = { from, to, kind, t0: performance.now(), fly: fast ? 1 : fly, hold: fast ? 200 : sp.hold, done, u0: ballU, u1: .5 + (r0() - .5) * .3, weave: to - from > 12 ? .12 : .04, landed: false, t: 0 };
        if (kind === 'world' && !fast) setTimeout(worldText, fly * .8);
      },
      effect(kind, ms = 1400){ fx = { kind, t0: performance.now(), ms }; if (kind === 'bad') shake = 4; },
      stop(){ alive = false; cancelAnimationFrame(raf); ro && ro.disconnect(); gauge.remove(); }
    };
  }

  function make(canvas, overlay, opts = {}){
    if (!opts.soccer && opts.pov !== false) return makeClimb(canvas, overlay);   // football: the climb to the end zone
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
