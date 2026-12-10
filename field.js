// Ballin drive field. Football: an endless neon arcade stadium where the football mascot climbs up toward the end zone (makeClimb). Soccer: a vertical retro pixel pitch.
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

  /* ---------- football: the arcade climb ----------
     An endless night-time arcade stadium, seen from above and stacked upward forever. Your mascot (a little football with
     eyes and sneakers) climbs UP the neon field toward their end zone as answers land; rarer answers carry it farther.
     Layers move at different speeds: a far ring of suites, light towers and giant video boards drifts past on its own,
     the near crowd bounces in the stands, the field rides with the camera, and footballs, helmets, goalposts, power-ups
     and stat graphics float in front. Past the end zone the stadium keeps going: suites, a giant video board, a light rig,
     then a neon sky of portals that a touchdown lifts the camera up into. A yardage gauge on the right scrolls with the field. */
  const F35 = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
    H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101',
    X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010',
    8: '111101111101111', 9: '111101111001111', ':': '000010000010000', ' ': '000000000000000', '-': '000000111000000', '+': '000010111010000', '!': '010010010000010',
    '.': '000000000000010', '&': '010101010101011' };
  const NEON = ['#29e7ff', '#9b5cff', '#3dff8b', '#ff9f1c', '#ff2e88'];
  const STATS = ['YDS 412', 'TD 4', '3RD & 7', 'RUSH 187', 'SACK 3', 'QB RTG 158', '4TH & 1', 'INT 0', 'LONG 82', '1ST DOWNS 24', 'TOP 34:12'];
  const POWER = ['2X', '+7', 'TD', 'GO', '+3', 'MAX'];
  // the crowd in two poses (sitting, on their feet) so the stands bounce
  function crowdTile(up){
    const c = document.createElement('canvas'); c.width = 48; c.height = 36; const t = c.getContext('2d'), r = rnd(11), r2 = rnd(12);
    t.fillStyle = '#0d0824'; t.fillRect(0, 0, 48, 36);
    for (let row = 0; row < 6; row++){ const y = row * 6;
      t.fillStyle = '#1a1040'; t.fillRect(0, y + 4, 48, 2);
      for (let x = 1; x < 48; x += 3){ if (r() < .15){ r2(); continue; } const jump = up && r2() < .55 ? 1 : 0;
        t.fillStyle = ['#ff2e88', '#29e7ff', '#ffd23f', '#f4f0ff', '#9b5cff', '#3dff8b', '#ff9f1c', '#2a1d55'][Math.floor(r() * 8)];
        t.fillRect(x, y + 2 - jump, 2, 2); t.fillStyle = ['#e0b48a', '#8d5a3b', '#c68a5e', '#5a3825'][Math.floor(r() * 4)]; t.fillRect(x, y + 1 - jump, 2, 1);
        if (jump){ t.fillStyle = '#e0c0a0'; t.fillRect(x - (x % 2), y - 1 - jump, 1, 1); } } }
    t.fillStyle = '#05030e'; t.fillRect(23, 0, 2, 36);
    return c;
  }
  const crowdA = crowdTile(false), crowdB = crowdTile(true);

  function makeClimb(canvas, overlay){
    const out = canvas.getContext('2d'), buf = document.createElement('canvas'), g = buf.getContext('2d');
    const S = 5, GL = 150, BOT = 770, RISE = .014;       // px per yard; their goal line (world px); world bottom; endless drift (px/ms)
    const yOf = yd => GL + (100 - yd) * S;               // yard → world y (their end zone at the top; the world keeps going above it)
    let BH = 200, bw = 356, FW = 220, fx0 = 68, fx1 = 288, K = 4, SW = 55;
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const text = (str, x, y, s, c) => { [...str].forEach((ch, i) => { const f = F35[ch] || F35[' ']; for (let k = 0; k < 15; k++) if (f[k] === '1') box(x + (i * 4 + k % 3) * s, y + Math.floor(k / 3) * s, s, s, c); }); };
    const tw = (str, s) => (str.length * 4 - 1) * s;
    const glow = (x, y, rad, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); const ga = g.globalAlpha; g.globalAlpha = ga * a; g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.globalAlpha = ga; };
    const patA = g.createPattern(crowdA, 'repeat'), patB = g.createPattern(crowdB, 'repeat');
    const rs = rnd(31), stars = Array.from({ length: 110 }, () => [rs(), rs(), rs() < .5 ? '#fff' : '#9fd8ff', .3 + rs() * .6]);

    // the yardage gauge on the right: a DOM strip that scrolls with the field (crisp text at any size)
    const host = canvas.parentNode, gauge = document.createElement('div'), crt = document.createElement('div');
    gauge.className = 'ygauge'; gauge.setAttribute('aria-hidden', 'true'); crt.className = 'crt-ov'; crt.setAttribute('aria-hidden', 'true');
    const CAP = [[51, 'midfield'], [65, 'field goal range'], [80, 'the red zone'], [100, 'touchdown']];
    gauge.innerHTML = `<div class="yg-rail"></div><div class="yg-strip">${Array.from({ length: 11 }, (_, i) => i * 10).map(yd =>
      `<i class="yg-tick" data-yd="${yd}"><b>${yd % 100 ? (yd <= 50 ? yd : 100 - yd) : 'G'}</b></i>`).join('')}${CAP.map(([yd, t]) => `<em class="yg-cap" data-yd="${yd}">${t}</em>`).join('')}<span class="yg-ball"></span></div>`;
    if (host){ host.insertBefore(crt, canvas.nextSibling); host.appendChild(gauge); }
    const strip = gauge.querySelector('.yg-strip'), pill = gauge.querySelector('.yg-ball');
    const place = () => { strip.querySelectorAll('[data-yd]').forEach(el => { el.style.top = (yOf(+el.dataset.yd) * K) + 'px'; }); };

    function fit(){
      const cw = canvas.clientWidth || 1280, ch = canvas.clientHeight || 720;
      BH = 200; bw = Math.round(BH * cw / ch); if (bw < 150){ bw = 150; BH = Math.round(150 * ch / cw); }   // phones: a taller window, more field
      FW = Math.round(Math.max(96, Math.min(240, bw * .56))); fx0 = Math.round((bw - FW) / 2); fx1 = fx0 + FW; SW = fx0 - 13;
      buf.width = bw; buf.height = BH; canvas.width = bw * SCALE; canvas.height = BH * SCALE; out.imageSmoothingEnabled = false;
      K = ch / BH; place();
    }
    fit();
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; ro && ro.observe(canvas);
    const xOf = u => fx0 + FW * u;                       // u: 0 (left sideline) → 1 (right sideline)

    let state = { ball: 50, los: 50, ltg: 60, trail: [] }, anim = null, fx = null, alive = true, raf = 0, shake = 0;
    let camTop = 0, prevCam = null, lift = 0, lifting = false, ballYd = 50, ballU = .5, sparks = [], defense = [], last = performance.now(), flyer = null, nextFly = 2500;
    const r0 = rnd(Math.floor(Math.random() * 1e6));
    const lineUp = () => { defense = Array.from({ length: 8 }, (_, i) => ({ u: .12 + r0() * .76, yd: state.los + 3 + i * 3.2 + r0() * 3, ph: r0() * 6, vx: (r0() - .5) * .02 })); };
    lineUp();
    // floating things in front of everything: footballs, helmets, goalposts, power-ups, stat graphics
    const newFloat = (y) => { const roomy = SW >= 34, side = r0() < (roomy ? .85 : .4), left = r0() < .5;
      const type = roomy ? ['ball', 'ball', 'helmet', 'post', 'pw', 'pw', 'stat', 'stat'][Math.floor(r0() * 8)] : ['ball', 'ball', 'helmet', 'pw'][Math.floor(r0() * 4)];
      const fw = type === 'stat' ? 50 : 14, span = Math.max(2, SW - fw);
      const x = side ? (left ? fw / 2 + 2 + r0() * span : fx1 + 13 + fw / 2 + r0() * span) : fx0 + 14 + r0() * (FW - 28);
      return { type, x, y: y == null ? r0() * BH : y, p: .6 + r0() * .9, vy: -(.004 + r0() * .01), ph: r0() * 6, c: NEON[Math.floor(r0() * 5)], a: side ? .85 : .22,
        label: type === 'pw' ? POWER[Math.floor(r0() * POWER.length)] : STATS[Math.floor(r0() * STATS.length)] }; };
    let floats = Array.from({ length: SW >= 34 ? 11 : 6 }, () => newFloat());

    function chibi(x, y, jersey, trim, t, face = 1){
      x = Math.round(x); y = Math.round(y); const st = Math.floor(t / 160) % 2;
      box(x - 3, y + 3, 7, 2, 'rgba(0,0,0,.25)');
      box(x - 2, y + 1 + st, 2, 3, '#1b1b1b'); box(x + 1, y + 2 - st, 2, 3, '#1b1b1b');
      box(x - 4, y - 3, 9, 5, jersey); box(x - 4, y - 3, 9, 1, trim);
      box(x - 2, y - 7, 5, 5, jersey); box(x - 2, y - 7, 5, 1, '#ffffff'); box(x, y - 7, 1, 5, trim);
      if (face > 0) box(x - 2, y - 3, 5, 1, '#c9c9c9');
    }
    function mascot(x, y, t, sq, kind){
      x = Math.round(x); y = Math.round(y);
      const hw = 9 * (1 - sq * .18), hh = 6.5 * (1 + sq * .3), run = anim && anim.t > 0 ? Math.floor(t / 70) % 2 : Math.floor(t / 400) % 2;
      glow(x, y, 20, '#29e7ff', .25);
      box(x - 8, y + hh + 2, 16, 2, 'rgba(0,0,0,.3)');
      box(x - 5, y + hh - 1 + run, 4, 3, '#ffffff'); box(x + 2, y + hh - run, 4, 3, '#ffffff');
      box(x - 5, y + hh + 1 + run, 4, 1, '#29e7ff'); box(x + 2, y + hh + 2 - run, 4, 1, '#29e7ff');
      const oval = (rw, rh, c) => { for (let dy = -Math.floor(rh); dy <= Math.floor(rh); dy++){ const hwid = Math.round(rw * Math.sqrt(Math.max(0, 1 - (dy / rh) * (dy / rh)))); if (hwid > 0) box(x - hwid, y + dy, hwid * 2 + 1, 1, c); } };
      oval(hw + 1, hh + 1, '#2a1206'); oval(hw, hh, '#8b4513'); oval(hw - 2, hh - 2.5, '#a0561f');
      box(x - hw + 2, y - 2, 1, 4, '#f4ead8'); box(x + hw - 2, y - 2, 1, 4, '#f4ead8');
      box(x - 3, y - hh + 1, 7, 1, '#f4ead8'); for (let k = -2; k <= 2; k += 2) box(x + k, y - hh, 1, 3, '#f4ead8');
      const blink = Math.floor(t / 2600) % 7 === 3 && (t % 2600) < 140;
      for (const ex of [-4, 2]){ if (blink){ box(x + ex, y, 3, 1, '#1a0c04'); continue; }
        box(x + ex, y - 1, 3, 3, '#ffffff'); box(x + ex + 1, y - 1 + (kind === 'air' ? 1 : 0), 2, 2, '#111'); box(x + ex + 1, y - 1, 1, 1, '#ffffff'); }
      box(x - 6, y + 2, 2, 1, '#ff7aa8'); box(x + 5, y + 2, 2, 1, '#ff7aa8');
      box(x - 1, y + 3, 3, 1, '#2a1206');
    }
    // small pixel props
    function football(x, y, ang, s = 1){
      const ca = Math.cos(ang), sa = Math.sin(ang);
      for (let i = -4; i <= 4; i++){ const w = Math.round(2.4 * Math.sqrt(1 - (i / 5) * (i / 5)) * s); for (let j = -w; j <= w; j++) box(x + (i * ca - j * sa) * s, y + (i * sa + j * ca) * s, s, s, Math.abs(i) === 3 ? '#f4ead8' : j === 0 && Math.abs(i) < 2 ? '#f4ead8' : '#8b4513'); }
    }
    function helmet(x, y, c, t){
      x = Math.round(x); y = Math.round(y); const f = Math.sin(t / 500) > 0 ? 1 : -1;
      box(x - 5, y - 4, 9, 8, c); box(x - 4, y - 5, 7, 1, c); box(x - 5, y - 4, 9, 1, 'rgba(255,255,255,.5)'); box(x - 1, y - 5, 1, 9, '#ffffff');
      box(x + 3 * f, y + 1, 3, 1, '#d9d9d9'); box(x + 3 * f, y + 3, 3, 1, '#d9d9d9'); box(x + 5 * f, y + 1, 1, 3, '#d9d9d9'); box(x - 3 * f, y, 2, 2, '#111');
    }
    function goalpost(x, y, s = 1){ x = Math.round(x); y = Math.round(y);
      box(x - 1, y, 2, 7 * s, '#ffd23f'); box(x - 7 * s, y, 14 * s, 2, '#ffd23f'); box(x - 7 * s, y - 10 * s, 2, 10 * s, '#ffd23f'); box(x + 7 * s - 2, y - 10 * s, 2, 10 * s, '#ffd23f');
      box(x - 7 * s, y - 11 * s, 2, 2, '#ff2e88'); box(x + 7 * s - 2, y - 11 * s, 2, 2, '#ff2e88'); }
    function card(x, y, label, c, a){ const w = tw(label, 1) + 6; g.globalAlpha = a; box(x - 1, y - 1, w + 2, 11, c); box(x, y, w, 9, '#0a0620'); text(label, x + 3, y + 2, 1, c); g.globalAlpha = 1; return w; }
    function power(x, y, label, c, t){ const p = 1 + Math.round(Math.sin(t / 220)); glow(x + 6, y + 6, 14, c, .45);
      box(x - p, y - p, 13 + p * 2, 13 + p * 2, c); box(x + 1, y + 1, 11, 11, '#0a0620'); text(label.slice(0, 2), x + 6 - tw(label.slice(0, 2), 1) / 2, y + 4, 1, '#ffffff'); }
    // a video board: neon frame, rotating pages
    function board(x, y, w, h, n, t){
      x = Math.round(x); y = Math.round(y); const c = NEON[n % 5], page = (n + Math.floor(t / 2600)) % 4;
      glow(x + w / 2, y + h / 2, Math.max(w, h) * .8, c, .18);
      box(x - 2, y - 2, w + 4, h + 4, '#1d1640'); box(x - 1, y - 1, w + 2, h + 2, c); box(x, y, w, h, '#050314');
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      if (page === 0){ const m = 'TOUCHDOWN!  ', mw = tw(m, 2) + 8; for (let k = 0; k < 3; k++) text(m, x + w - ((t / 30) % mw) + k * mw - mw, y + h / 2 - 5, 2, '#ffd23f'); }
      else if (page === 1){ const s = STATS[(n * 3 + Math.floor(t / 2600)) % STATS.length]; text(s, x + w / 2 - tw(s, 1) / 2, y + h / 2 - 2, 1, '#29e7ff'); }
      else if (page === 2){ for (let i = 0; i < w - 2; i += 3){ const v = Math.abs(Math.sin(t / 180 + i * .7 + n)) * (h - 4); box(x + 1 + i, y + h - 2 - v, 2, v, NEON[(i / 3 | 0) % 5]); } }
      else { const s = Math.floor(t / 400) % 2 ? 'DEFENSE' : 'LOUD!'; text(s, x + w / 2 - tw(s, 1) / 2, y + h / 2 - 2, 1, Math.floor(t / 400) % 2 ? '#ff2e88' : '#ffffff'); }
      g.restore();
      for (let i = 0; i < w; i += 4) box(x + i, y + h + 3, 2, 1, NEON[(Math.floor(t / 120) + i / 4) % 5 | 0]);
    }

    const SPEC = { air: { fly: 700, hold: 800 }, common: { fly: 600, hold: 900 }, cold: { fly: 700, hold: 800 }, knower: { fly: 1000, hold: 900 },
      student: { fly: 1250, hold: 900 }, world: { fly: 1700, hold: 1300 }, one: { fly: 900, hold: 400 } };
    const GLOW = { cold: '#29e7ff', knower: '#5cff8a', student: '#ff9f1c', world: '#ffd23f', one: '#ff2e88' };

    function draw(now){
      const dt = Math.min(50, now - last); last = now;
      const t = now;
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
      // camera: mascot low on screen under the question card; a touchdown keeps rising into the sky
      if (lifting) lift = Math.min(520, lift + dt * .11);
      const want = Math.min(BOT - BH, yOf(ballYd) - BH * .8) - lift;
      camTop += (want - camTop) * Math.min(1, dt / (anim ? 90 : lifting ? 140 : 260));
      if (prevCam == null) prevCam = camTop;
      const dCam = camTop - prevCam; prevCam = camTop;
      const cy = Math.round(camTop), sy = wy => wy - cy, rise = t * RISE;
      shake *= .88; const sh = shake > .3 ? Math.round((Math.random() - .5) * shake * 2) : 0;
      g.setTransform(1, 0, 0, 1, sh, 0);

      // 1. the night: gradient, aurora ribbons, stars (slowest layers, always drifting)
      const sky = g.createLinearGradient(0, 0, 0, BH); sky.addColorStop(0, '#04020f'); sky.addColorStop(.55, '#12062e'); sky.addColorStop(1, '#081a2c'); g.fillStyle = sky; g.fillRect(0, 0, bw, BH);
      for (let b = 0; b < 3; b++){ g.globalAlpha = .1; g.fillStyle = ['#9b5cff', '#29e7ff', '#3dff8b'][b];
        const base = ((b * 90 - camTop * .1 + rise * .3) % (BH + 80) + BH + 80) % (BH + 80) - 40;
        for (let x = 0; x < bw; x += 2) g.fillRect(x, base + Math.sin(x / 26 + t / 1700 + b * 2) * 9, 2, 6 + Math.sin(x / 13 + b) * 3); }
      g.globalAlpha = 1;
      for (const [sx0, sy0, c, a] of stars){ const y = ((sy0 * BH * 2 - camTop * .15 + rise * .25) % (BH * 2) + BH * 2) % (BH * 2); if (y > BH) continue;
        g.globalAlpha = a * (.6 + .4 * Math.sin(t / 600 + sx0 * 40)); box(sx0 * bw, y, 1, 1, c); } g.globalAlpha = 1;
      // neon portals stacked up the sky, endless (world-fixed, far above the stadium)
      for (let k = 0; k < 40; k++){ const wy = -150 - k * 170, y = sy(wy); if (y < -60) break; if (y > BH + 60) continue;
        const rr = 26 + (k % 3) * 8, c = NEON[k % 5]; glow(bw / 2, y, rr * 1.6, c, .2);
        for (let a = 0; a < 6.283; a += .05){ const px = bw / 2 + Math.cos(a + t / 1500) * rr, py = y + Math.sin(a + t / 1500) * rr * .45; if ((a * 20 | 0) % 3) box(px, py, 2, 1, c); }
        text('LEVEL ' + (k + 2), bw / 2 - tw('LEVEL ' + (k + 2), 1) / 2, y - 2, 1, c); }

      // 2. far stadium ring (parallax .4 + its own drift): upper decks, luxury suites, light towers, giant video boards
      const P = 150, offF = camTop * .4 - rise, cw = Math.max(6, Math.min(SW * .55, 46));
      for (const side of [0, 1]){ const w = Math.max(0, SW - cw), x0 = side ? fx1 + 13 + cw : 0;
        if (w < 3) continue;
        g.fillStyle = '#0a0620'; g.fillRect(x0, 0, w, BH);
        for (let k = -1; k <= Math.ceil(BH / P) + 1; k++){ const n = k + Math.floor(offF / P) + side * 7 + 100000, y0 = k * P - ((offF % P) + P) % P;
          // suites band
          box(x0, y0 + 8, w, 14, '#1b1238'); for (let x = x0 + 2; x < x0 + w - 2; x += 4){ const on = rnd(n * 97 + x)() < .7; box(x, y0 + 11, 3, 3, on ? ['#ffe9a8', '#29e7ff', '#ff2e88'][(x + n) % 3] : '#2a2050'); box(x, y0 + 16, 3, 3, on ? '#ffe9a8' : '#2a2050'); }
          box(x0, y0 + 22, w, 1, NEON[(n + 5) % 5]);
          // light tower bank
          const lx = x0 + (side ? w * .35 : w * .65), lc = NEON[(n + Math.floor(t / 900)) % 5];
          glow(lx, y0 + 44, 26, lc, .35 + .15 * Math.sin(t / 300 + n)); box(lx - 7, y0 + 40, 14, 7, '#fffbe0'); for (let i = -6; i <= 6; i += 3) box(lx + i, y0 + 42, 2, 2, '#c8c2a0'); box(lx - 1, y0 + 47, 2, 14, '#2a2350');
          // a giant video board every other slot
          if (n % 2 === 0 && w >= 28){ const bwid = Math.min(w - 8, 64); board(x0 + (w - bwid) / 2, y0 + 72, bwid, 30, n, t); }
          else if (w >= 10){ for (let r2 = 0; r2 < 8; r2++){ box(x0, y0 + 70 + r2 * 9, w, 1, '#1a1040'); } } } }
      // 3. near stands (parallax .85): the crowd bounces between two poses
      const offN = camTop * .85, pat = Math.floor(t / 380) % 2 ? patB : patA;
      g.save(); g.translate(0, -(((offN % 36) + 36) % 36)); g.fillStyle = pat;
      g.fillRect(fx0 - 13 - cw, 0, cw, BH + 36); g.fillRect(fx1 + 13, 0, cw, BH + 36); g.restore();
      box(fx0 - 13 - cw, 0, 1, BH, '#ff2e88'); box(fx1 + 13 + cw - 1, 0, 1, BH, '#ff2e88');
      for (let i = 0; i < 3; i++) if (Math.random() < .6){ const xx = Math.random() < .5 ? fx0 - 13 - Math.random() * cw : fx1 + 13 + Math.random() * cw; box(xx, Math.random() * BH, 1, 1, '#ffffff'); }   // camera flashes

      // 4. above their end zone (world): the stadium keeps going up
      const cL = fx0 - 12, cWd = FW + 24;
      { const y0 = sy(-90), y1 = sy(100); if (y1 > 0 && y0 < BH){
        g.fillStyle = '#0b0722'; g.fillRect(cL, Math.max(0, y0), cWd, Math.min(BH, y1) - Math.max(0, y0));
        // light rig truss
        for (let x = cL; x < cL + cWd; x += 8){ box(x, sy(-86), 1, 20, '#3a3366'); } box(cL, sy(-86), cWd, 2, '#4a4280'); box(cL, sy(-68), cWd, 2, '#4a4280');
        for (let i = 0; i < 5; i++){ const lx = cL + cWd * (i + .5) / 5, lc = NEON[(i + Math.floor(t / 700)) % 5]; glow(lx, sy(-72), 22, lc, .4); box(lx - 5, sy(-76), 10, 6, '#fffbe0'); }
        // upper deck
        g.save(); g.translate(0, sy(-62)); g.fillStyle = pat; g.fillRect(cL, 0, cWd, 28); g.restore();
        // the giant video board
        const vw = Math.min(cWd - 16, 190), vx = bw / 2 - vw / 2, vy = sy(-30);
        glow(bw / 2, vy + 30, vw * .7, '#29e7ff', .16);
        box(vx - 3, vy - 3, vw + 6, 66, '#1d1640'); box(vx - 1, vy - 1, vw + 2, 62, '#29e7ff'); box(vx, vy, vw, 60, '#050314');
        text('BALLIN ARENA', bw / 2 - tw('BALLIN ARENA', 1) / 2, vy + 4, 1, '#ff2e88');
        text('HOME 20', vx + 6, vy + 16, 1, '#ffd23f'); text('AWAY 24', vx + vw - 6 - tw('AWAY 24', 1), vy + 16, 1, '#ffd23f');
        text('0:07', bw / 2 - tw('0:07', 2) / 2, vy + 24, 2, Math.floor(t / 500) % 2 ? '#ff3b3b' : '#ff8080'); text('4TH', vx + 6, vy + 28, 1, '#29e7ff');
        text('LAST DRIVE', bw / 2 - tw('LAST DRIVE', 1) / 2, vy + 46, 1, Math.floor(t / 400) % 2 ? '#ffffff' : '#8f8aa8');
        for (let i = 0; i < vw; i += 4) box(vx + i, vy + 56, 2, 2, NEON[(Math.floor(t / 100) + i / 4) % 5 | 0]);
        // suites
        box(cL, sy(36), cWd, 20, '#1b1238'); for (let x = cL + 3; x < cL + cWd - 3; x += 5){ const on = rnd(x * 13)() < .75; box(x, sy(39), 4, 5, on ? ['#ffe9a8', '#29e7ff', '#ff2e88'][x % 3] : '#2a2050'); box(x, sy(47), 4, 5, on ? '#ffe9a8' : '#2a2050'); }
        box(cL, sy(56), cWd, 1, '#9b5cff');
        // lower bowl crowd and the LED wall
        g.save(); g.translate(0, sy(57)); g.fillStyle = pat; g.fillRect(cL, 0, cWd, 39); g.restore();
        box(cL, sy(96), cWd, 4, '#05030e'); for (let x = cL; x < cL + cWd; x += 6) box(x + 1, sy(97), 4, 2, NEON[(Math.floor(t / 110) + x / 6) % 5 | 0]); } }

      // 5. sidelines and benches (world)
      box(fx0 - 12, Math.max(0, sy(100)), 12, BH, '#17482a'); box(fx1, Math.max(0, sy(100)), 12, BH, '#17482a');
      for (let wyy = 110; wyy < BOT - 40; wyy += 16){ const y = sy(wyy); if (y < -8 || y > BH + 4) continue;
        if (wyy > yOf(75) && wyy < yOf(25)){ for (const [bx, jc] of [[fx0 - 10, '#ff2e88'], [fx1 + 3, '#1d2a6b']]){ box(bx, y, 7, 3, '#5b4a3a'); box(bx + 1, y - 2, 2, 2, jc); box(bx + 4, y - 2, 2, 2, jc); box(bx + 1, y - 3, 2, 1, '#ffffff'); box(bx + 4, y - 3, 2, 1, '#ffffff'); } }
        if ((wyy / 16 | 0) % 6 === 0){ box(fx0 - 9, y + 6, 4, 4, '#ff9f1c'); box(fx0 - 9, y + 6, 4, 1, '#ffffff'); } }
      // 6. the neon field
      for (let yd = 0; yd < 100; yd += 5){ const y0 = sy(yOf(yd + 5)); if (y0 > BH || y0 + 5 * S < 0) continue; box(fx0, y0, FW, 5 * S, (yd / 5) % 2 ? '#1c6b34' : '#217a3c'); }
      for (const [z0, c1, c2] of [[GL - 50, '#7b2cff', '#5a1ccc'], [yOf(0), '#ff7a1c', '#d9600e']]){ const y0 = sy(z0); if (y0 > BH || y0 + 50 < 0) continue;
        for (let yy = 0; yy < 50; yy += 5) for (let xx = 0; xx < FW; xx += 5) box(fx0 + xx, y0 + yy, 5, 5, ((xx + yy) / 5) % 2 ? c1 : c2);
        text('BALLIN', bw / 2 - tw('BALLIN', 3) / 2 + 1, y0 + 18, 3, 'rgba(0,0,0,.4)'); text('BALLIN', bw / 2 - tw('BALLIN', 3) / 2, y0 + 17, 3, '#ffffff'); }
      for (let yd = 0; yd <= 100; yd += 5){ const y = sy(yOf(yd)); if (y < -3 || y > BH + 2) continue; const big = yd % 10 === 0;
        box(fx0, y - 1, FW, 3, big ? 'rgba(41,231,255,.35)' : 'rgba(61,255,139,.18)'); box(fx0, y, FW, yd % 100 ? 1 : 2, big ? '#e6fdff' : 'rgba(255,255,255,.8)'); }
      for (let yd = 1; yd < 100; yd++) if (yd % 5){ const y = sy(yOf(yd)); if (y < 0 || y > BH) continue; for (const u of [.02, .38, .6, .96]) box(xOf(u), y, 3, 1, 'rgba(200,255,230,.55)'); }
      for (let yd = 10; yd <= 90; yd += 10){ const y = sy(yOf(yd)); if (y < -12 || y > BH) continue; const n = String(yd <= 50 ? yd : 100 - yd);
        for (const xx of [fx0 + 6, fx1 - 6 - tw(n, 2)]){ text(n, xx + 1, y - 4, 2, 'rgba(41,231,255,.5)'); text(n, xx, y - 5, 2, '#ffffff'); } }
      { const ga = .6 + .4 * Math.sin(t / 400), y0 = Math.max(0, sy(100)), hh = BH - y0; if (hh > 0){ g.globalAlpha = ga; box(fx0 - 1, y0, 3, hh, '#ff2e88'); box(fx1 - 2, y0, 3, hh, '#ff2e88'); g.globalAlpha = 1; box(fx0, y0, 1, hh, '#ffd0e6'); box(fx1 - 1, y0, 1, hh, '#ffd0e6'); } }
      // sweeping colored stadium lights over the field
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++){ const lx = bw / 2 + Math.sin(t / (2300 + i * 700) + i * 2) * FW * .45, ly = BH * (.25 + .5 * ((Math.sin(t / (3100 + i * 500) + i) + 1) / 2));
        glow(lx, ly, 50, NEON[(i + Math.floor(t / 4000)) % 4], .16); }
      g.globalCompositeOperation = 'source-over';
      // NFL-style goal post at the back of their end zone
      { const y = sy(GL - 50), cx = bw / 2; if (y > -60 && y < BH + 10){ glow(cx, y - 20, 30, '#ffd23f', .18);
        box(cx - 1, y - 4, 3, 10, '#ffd23f'); box(cx - 19, y - 6, 38, 3, '#ffd23f'); box(cx - 19, y - 46, 3, 40, '#ffd23f'); box(cx + 16, y - 46, 3, 40, '#ffd23f');
        const wv = Math.floor(t / 200) % 2; box(cx - 19 - wv, y - 50, 3, 4, '#ff7a1c'); box(cx + 16 + wv, y - 50, 3, 4, '#ff7a1c'); } }
      // line of scrimmage (blue) and line to gain (yellow), glowing
      if (state.los > 0 && state.los < 100){ const y = sy(yOf(state.los)); box(fx0, y - 2, FW, 4, 'rgba(41,231,255,.3)'); box(fx0, y - 1, FW, 2, '#29e7ff'); }
      if (state.ltg > 0 && state.ltg < 100){ const y = sy(yOf(state.ltg)); const fl = fx && fx.kind === 'first' && Math.floor((t - fx.t0) / 120) % 2;
        box(fx0, y - 2, FW, 4, 'rgba(255,210,63,.3)'); box(fx0, y - 1, FW, 2, fl ? '#ffffff' : '#ffd23f'); box(fx0 - 6, y - 3, 4, 6, '#ff9f1c'); box(fx1 + 2, y - 3, 4, 6, '#ff9f1c'); }
      (state.trail || []).forEach((yd, i, a) => { if (i === a.length - 1) return; const y = sy(yOf(yd)); if (y > -2 && y < BH) box(bw / 2 - 1, y - 1, 3, 3, 'rgba(255,255,255,.35)'); });
      // 7. players: referee and sideline camera keep pace, defenders mill ahead
      const by = sy(yOf(ballYd));
      chibi(fx0 - 6, by + 4 + Math.sin(t / 300), '#f4f4f4', '#111111', t, 1); box(fx0 - 9, by, 6, 1, '#111'); box(fx0 - 9, by - 2, 6, 1, '#111');
      box(fx1 + 4, by - 6, 7, 9, '#3a3a46'); box(fx1 + 5, by - 9, 5, 3, '#111'); box(fx1 + 6, by - 8, 2, 1, Math.floor(t / 500) % 2 ? '#ff2a2a' : '#550000');
      for (const p of defense){ p.ph += dt / 900; p.u += Math.sin(p.ph) * .0015 + p.vx * (dt / 1000); p.u = Math.max(.06, Math.min(.94, p.u));
        const y = sy(yOf(p.yd)); if (y < -12 || y > BH + 12) continue;
        const near = Math.abs(p.yd - ballYd) < 3 && anim && anim.kind !== 'air'; chibi(xOf(p.u) + (near ? (p.u < ballU ? -3 : 3) : 0), y, '#1d2a6b', '#c8102e', t + p.ph * 300, -1); }
      if (anim && anim.kind === 'air'){ const k = Math.min(1, (now - anim.t0) / (anim.fly * .4)); chibi(xOf(.5) + 2, by - 22 + k * 14, '#1d2a6b', '#c8102e', t, -1);
        if (k >= 1) for (let i = 0; i < 3; i++){ const a = t / 200 + i * 2.1; box(xOf(ballU) + Math.cos(a) * 10, by - 10 + Math.sin(a) * 3, 2, 2, '#ffd23f'); } }
      if (anim && !anim.landed && anim.kind !== 'air') for (let i = 0; i < 4; i++) box(xOf(ballU) - 6 + i * 4, by + 10 + (t / 20 + i * 7) % 14, 1, 4, 'rgba(255,255,255,.55)');
      sparks = sparks.filter(s => (s.life -= dt) > 0);
      for (const s of sparks){ s.x += s.vx; s.yd += s.vy * (dt / 16) * .2; g.globalAlpha = Math.min(1, s.life / 300); box(xOf(s.x), sy(yOf(s.yd)), 2, 2, s.c); } g.globalAlpha = 1;
      // 8. footballs thrown across the stadium now and then
      nextFly -= dt;
      if (!flyer && nextFly <= 0){ const l = r0() < .5; flyer = { x0: l ? -6 : bw + 6, x1: l ? bw * (.6 + r0() * .4) : bw * r0() * .4, y0: BH * (.3 + r0() * .5), y1: BH * (.1 + r0() * .4), t0: t, d: 1400 + r0() * 800, trail: [] }; nextFly = 3000 + r0() * 4000; }
      if (flyer){ const k = (t - flyer.t0) / flyer.d; if (k >= 1) flyer = null; else {
        const x = flyer.x0 + (flyer.x1 - flyer.x0) * k, y = flyer.y0 + (flyer.y1 - flyer.y0) * k - Math.sin(k * Math.PI) * 30; flyer.trail.push([x, y]); if (flyer.trail.length > 10) flyer.trail.shift();
        flyer.trail.forEach(([tx, ty], i) => { g.globalAlpha = i / 14; box(tx, ty, 2, 2, '#ffd23f'); }); g.globalAlpha = 1; football(x, y, Math.atan2(flyer.y1 - flyer.y0, flyer.x1 - flyer.x0) + t / 90 * 0, 1); } }
      mascot(xOf(ballU), by, t, sq, kind);
      // 9. floating props in front (fastest parallax): they rise, and slide past as the camera climbs
      for (const f of floats){ f.y += -dCam * f.p + RISE * dt * f.p * .8 + f.vy * dt; f.ph += dt / 700;
        if (f.y > BH + 24){ Object.assign(f, newFloat(-20)); } else if (f.y < -30){ Object.assign(f, newFloat(BH + 20)); }
        const x = f.x + Math.sin(f.ph) * 3, y = f.y; g.globalAlpha = f.a;
        if (f.type === 'ball') football(x, y, f.ph * 1.5, 1);
        else if (f.type === 'helmet') helmet(x, y, f.c, t + f.ph * 100);
        else if (f.type === 'post') goalpost(x, y, 1);
        else if (f.type === 'pw') power(x - 6, y - 6, f.label, f.c, t + f.ph * 100);
        else card(Math.min(bw - tw(f.label, 1) - 9, Math.max(1, x - 22)), y - 5, f.label, f.c, f.a);
        g.globalAlpha = 1; }
      // 10. big moments
      if (fx){ const el = now - fx.t0, k = el / fx.ms;
        if (k >= 1) fx = null;
        else if (fx.kind === 'bad'){ g.fillStyle = `rgba(255,40,60,${.35 * (1 - k)})`; g.fillRect(0, 0, bw, BH); }
        else if (fx.kind === 'td' || fx.kind === 'fg'){ const rr = rnd(77); for (let i = 0; i < (fx.kind === 'td' ? 9 : 3); i++){ const cxp = rr() * bw, cyp = BH * (.15 + rr() * .5), d0 = rr() * .4, kk = Math.max(0, (k - d0) / .45);
            if (kk <= 0 || kk >= 1) continue; const c = NEON[i % 5];
            for (let a = 0; a < 18; a++){ const ang = a / 18 * 6.283, rad = kk * 36; g.globalAlpha = 1 - kk; box(cxp + Math.cos(ang) * rad, cyp + Math.sin(ang) * rad + kk * kk * 10, 2, 2, c); } }
          g.globalAlpha = 1;
          if (fx.kind === 'td'){ for (let i = 0; i < 50; i++){ const rx = rnd(i + 5)(), fall = (el / 6 + rx * 400) % (BH + 20); box(rx * bw, fall - 10, 2, 3, NEON[i % 5]); }
            for (let i = 0; i < 3; i++){ const kk = (k * 3 + i / 3) % 1; g.globalAlpha = 1 - kk; g.strokeStyle = NEON[i]; g.lineWidth = 2; g.beginPath(); g.ellipse(Math.round(xOf(ballU)), Math.round(by), 6 + kk * 90, 3 + kk * 40, 0, 0, 7); g.stroke(); }
            g.globalAlpha = 1; } } }
      g.setTransform(1, 0, 0, 1, 0, 0);
      out.clearRect(0, 0, canvas.width, canvas.height); out.drawImage(buf, 0, 0, canvas.width, canvas.height);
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
      effect(kind, ms = 1400){ fx = { kind, t0: performance.now(), ms }; if (kind === 'bad') shake = 4; if (kind === 'td' && !reduced()) lifting = true; },
      stop(){ alive = false; cancelAnimationFrame(raf); ro && ro.disconnect(); gauge.remove(); crt.remove(); }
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
