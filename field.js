// Ballin drive field (soccer, You're the Manager): a vertical retro pixel pitch. Every other mode uses the points ladder in world.js.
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

  function make(canvas, overlay, opts = {}){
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
