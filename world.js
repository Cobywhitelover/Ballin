// Ballin points ladder: a tall retro pixel world that a soccer ball climbs as your points add up.
// Five levels stacked bottom to top: a sports watch party (0-150), the Rose Bowl at sunset (151-250),
// a championship parade (251-350), the Galaxy of Greats out among the stars (351-449),
// and "A Class of Its Own", a classroom of chalkboards full of sports knowledge (450+).
// Every answer tier has its own ball animation; the camera rides with the ball.
window.BallinWorld = (() => {
  const SCALE = 4, HB = 260, NB = 5, TOPW = HB * NB;
  const LV = [[0, 150, 'THE WATCH PARTY'], [150, 250, 'THE ROSE BOWL'], [250, 350, 'THE CHAMPIONSHIP PARADE'], [350, 450, 'THE GALAXY OF GREATS'], [450, 700, 'A CLASS OF ITS OWN']];
  const levelIdx = p => p >= 450 ? 4 : p > 350 ? 3 : p > 250 ? 2 : p > 150 ? 1 : 0;
  // points → world y (0 = top of the world)
  const yOfPts = p => { p = Math.max(0, Math.min(700, p)); const i = p >= 450 ? 4 : p >= 350 ? 3 : p >= 250 ? 2 : p >= 150 ? 1 : 0, [lo, hi] = LV[i], f = (p - lo) / (hi - lo);
    if (i === 4) return HB - 45 - Math.min(1, f) * 30;   // top level: the ball stays low, in front of the desks
    return (NB - i) * HB - (i === 0 ? 46 + f * (HB - 46) : f * HB); };
  const F35 = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
    H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101',
    X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010',
    8: '111101111101111', 9: '111101111001111', ':': '000010000010000', ' ': '000000000000000', '-': '000000111000000', '+': '000010111010000', '!': '010010010000010',
    '.': '000000000000010', "'": '010010000000000', '=': '000111000111000', '>': '100010001010100', '/': '001001010100100' };
  const NEON = ['#29e7ff', '#9b5cff', '#3dff8b', '#ff9f1c', '#ff2e88', '#ffd23f'];
  function rnd(s){ return () => ((s = Math.imul(s ^ s >>> 15, 2246822507) ^ Math.imul(s ^ s >>> 13, 3266489909)) >>> 0) / 4294967296; }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // legends floating in the Galaxy of Greats: name, number, shirt, shorts, sport
  const GREATS = [['MESSI', 10, '#7ec8ff', '#111a3a', 'soc'], ['MARADONA', 10, '#7ec8ff', '#111a3a', 'soc'], ['PELE', 10, '#ffd23f', '#1f5fd1', 'soc'], ['CRUYFF', 14, '#ff8a1c', '#ffffff', 'soc'],
    ['RONALDO', 7, '#e8112d', '#1c7a3a', 'soc'], ['ZIDANE', 10, '#1f3fd1', '#ffffff', 'soc'], ['JORDAN', 23, '#d81b2c', '#111111', 'bb'], ['BRADY', 12, '#14244d', '#c9ccd6', 'fb'],
    ['GRETZKY', 99, '#ff8a1c', '#1f3fd1', 'hk'], ['RUTH', 3, '#f4f4f4', '#14244d', 'bs'], ['KOBE', 24, '#6f2da8', '#ffd23f', 'bb'], ['SERENA', 0, '#ff2e88', '#111111', 'tn']];
  const CHALK = [['KLOSE', '16 WORLD CUP GOALS'], ['RUSSELL', '11 NBA TITLES'], ['BRADY', '7 SUPER BOWL RINGS'], ['GRETZKY', '2857 NHL POINTS'], ['PELE', '3 WORLD CUPS'],
    ['BOLT', '100M IN 9.58'], ['DIMAGGIO', '56 GAME HIT STREAK'], ['CHAMBERLAIN', '100 PTS IN A GAME'], ['RIPKEN', '2632 STRAIGHT GAMES'], ['PHELPS', '23 OLYMPIC GOLDS']];

  function make(canvas, overlay){
    const out = canvas.getContext('2d'), buf = document.createElement('canvas'), g = buf.getContext('2d');
    let BH = 200, bw = 356, alive = true, raf = 0, last = performance.now();
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const text = (str, x, y, s, c) => { [...str].forEach((ch, i) => { const f = F35[ch] || F35[' ']; for (let k = 0; k < 15; k++) if (f[k] === '1') box(x + (i * 4 + k % 3) * s, y + Math.floor(k / 3) * s, s, s, c); }); };
    const tw = (str, s) => (str.length * 4 - 1) * s;
    const ctext = (str, cx, y, s, c) => text(str, Math.round(cx - tw(str, s) / 2), y, s, c);
    const glow = (x, y, rad, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); const ga = g.globalAlpha; g.globalAlpha = ga * a; g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.globalAlpha = ga; };
    const vgrad = (y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
    function fit(){
      const cw = canvas.clientWidth || 1280, ch = canvas.clientHeight || 720;
      BH = 200; bw = Math.round(BH * cw / ch); if (bw < 150){ bw = 150; BH = Math.round(150 * ch / cw); }
      buf.width = bw; buf.height = BH; canvas.width = bw * SCALE; canvas.height = BH * SCALE; out.imageSmoothingEnabled = false;
    }
    fit();
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; ro && ro.observe(canvas);

    let pts = 0, shown = 0, anim = null, fx = null, camTop = TOPW - 200, bx = 0, spin = 0, parts = [], trail = [], cheer = 0, lvlShown = 0;
    const r0 = rnd(Math.floor(Math.random() * 1e6));

    /* ---------- the soccer ball: a rotating sphere of pentagon patches ---------- */
    const PATCH = [[0, 0, 1], [0, 0, -1], [.89, 0, .45], [-.89, 0, -.45], [.28, .85, .45], [-.28, -.85, -.45], [-.72, .53, .45], [.72, -.53, -.45], [-.72, -.53, .45], [.72, .53, -.45], [.28, -.85, .45], [-.28, .85, -.45]];
    function ball(x, y, r, rot, tilt, sq = 0, tint = null){
      x = Math.round(x); y = Math.round(y);
      const rx = r * (1 + sq * .25), ry = r * (1 - sq * .25);
      for (let dy = -Math.ceil(ry) - 1; dy <= Math.ceil(ry) + 1; dy++){ const w = Math.round((rx + 1) * Math.sqrt(Math.max(0, 1 - (dy / (ry + 1)) ** 2))); if (w > 0) box(x - w, y + dy, w * 2 + 1, 1, '#14101e'); }
      for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++){ const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2))); if (w > 0) box(x - w, y + dy, w * 2 + 1, 1, dy > ry * .35 ? '#c9cde0' : '#ffffff'); }
      const ca = Math.cos(rot), sa = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt);
      for (const [px, py, pz] of PATCH){
        let X = px * ca + pz * sa, Z = -px * sa + pz * ca, Y = py * ct - Z * st; Z = py * st + Z * ct;
        if (Z < .1) continue; const s = Math.max(1, Math.round(r * .5 * (.45 + Z * .55)));
        box(x + X * rx * .78 - s / 2, y + Y * ry * .78 - s / 2, s, s, '#1a1a2a'); }
      box(x - Math.round(rx * .45), y - Math.round(ry * .55), 2, 1, '#ffffff');
      if (tint){ g.globalAlpha = .35; for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++){ const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2))); if (w > 0) box(x - w, y + dy, w * 2 + 1, 1, tint); } g.globalAlpha = 1; }
    }
    // a little pixel person: head, hair, shirt, arms (up when cheering)
    function fan(x, y, shirt, skin, hair, up, t){
      x = Math.round(x); y = Math.round(y);
      box(x - 2, y - 9, 5, 4, skin); box(x - 2, y - 10, 5, 2, hair); box(x - 1, y - 8, 1, 1, '#111'); box(x + 1, y - 8, 1, 1, '#111');
      box(x - 3, y - 5, 7, 6, shirt);
      if (up){ const w = Math.floor(t / 150) % 2; box(x - 4, y - 10 - w, 1, 6, skin); box(x + 4, y - 10 + w, 1, 6, skin); }
      else { box(x - 4, y - 4, 1, 4, skin); box(x + 4, y - 4, 1, 4, skin); }
    }
    const SKIN = ['#f1c7a0', '#d9a066', '#a86b3c', '#6e4424', '#f6d5b8'], HAIR = ['#2a1a10', '#111111', '#7a4a1a', '#e0c060', '#3a2414'];
    function legend(x, y, L, t, ph){
      const [name, num, shirt, shorts, sport] = L; x = Math.round(x); y = Math.round(y);
      glow(x, y - 6, 22, '#ffffff', .18);
      const kick = Math.sin(t / 400 + ph);
      box(x - 2, y - 17, 5, 5, SKIN[(name.length) % 5]); box(x - 2, y - 18, 5, 2, HAIR[name.length % 5]);
      box(x - 4, y - 12, 9, 7, shirt); const n = String(num); if (num) text(n, x - (n.length > 1 ? 3 : 1), y - 11, 1, shorts === '#ffffff' ? '#111' : '#ffffff');
      box(x - 6, y - 12 + Math.round(kick), 2, 5, SKIN[0]); box(x + 5, y - 12 - Math.round(kick), 2, 5, SKIN[0]);
      box(x - 4, y - 5, 9, 3, shorts); box(x - 3, y - 2, 2, 4 + Math.round(kick), SKIN[1]); box(x + 2, y - 2, 2, 4 - Math.round(kick), SKIN[1]);
      if (sport === 'soc') ball(x + 7, y + 3, 2, t / 200 + ph, .5);
      else if (sport === 'bb'){ box(x + 6, y - 15, 4, 4, '#ff8a2a'); box(x + 6, y - 13, 4, 1, '#7a3a0a'); }
      else if (sport === 'fb'){ box(x + 6, y - 14, 5, 3, '#8b4513'); box(x + 7, y - 13, 3, 1, '#f4ead8'); }
      else if (sport === 'hk'){ box(x + 6, y - 12, 1, 12, '#c8a46a'); box(x + 6, y, 4, 1, '#c8a46a'); }
      else if (sport === 'bs'){ box(x + 6, y - 18, 1, 10, '#c8a46a'); }
      else { box(x + 6, y - 16, 4, 5, '#ffd23f'); box(x + 7, y - 11, 1, 4, '#444'); }
      g.globalAlpha = .85; box(x - tw(name, 1) / 2 - 2, y + 6, tw(name, 1) + 4, 7, '#0a0620'); g.globalAlpha = 1; ctext(name, x, y + 7, 1, '#ffe9a8');
    }

    /* ---------- the five levels ---------- */
    function watchParty(y0, t){
      const fl = y0 + HB - 46;
      // wall, wallpaper stripes, floor
      box(0, y0, bw, HB, '#24163a'); for (let x = 0; x < bw; x += 12) box(x, y0, 1, HB - 46, '#2c1c46');
      box(0, fl, bw, 46, '#5a3a22'); for (let y = fl + 4; y < y0 + HB; y += 7) box(0, y, bw, 1, '#4a2e1a'); box(0, fl, bw, 2, '#2a1a10');
      // windows with the city at night
      for (const wx of [bw * .06, bw * .82]){ const ww = Math.min(44, bw * .14), wy = y0 + 70; box(wx - 2, wy - 2, ww + 4, 50, '#3a2a1a'); box(wx, wy, ww, 46, '#0b1030');
        const r = rnd(wx | 0); for (let i = 0; i < 6; i++){ const bh = 12 + r() * 26, bxx = wx + i * ww / 6; box(bxx, wy + 46 - bh, ww / 6 - 1, bh, '#151a40'); for (let k = 0; k < bh - 4; k += 4) if (r() < .5) box(bxx + 1, wy + 46 - bh + 2 + k, 1, 1, '#ffe9a8'); }
        box(wx + ww * .7, wy + 6, 4, 4, '#f4f0d0'); box(wx + ww / 2 - 1, wy, 2, 46, '#3a2a1a'); }
      // string lights
      for (let x = 0; x < bw; x += 6){ const sy = y0 + 18 + Math.sin(x / bw * Math.PI * 3) * 5; box(x, sy, 6, 1, '#3a3a3a'); const on = (Math.floor(t / 400) + x / 6) % 3;
        if ((x / 6) % 2 === 0){ const c = NEON[(x / 6) % 6]; box(x, sy + 1, 2, 2, on ? c : '#333'); if (on) glow(x + 1, sy + 2, 5, c, .5); } }
      // pennants and scarves (plain colours)
      for (let i = 0; i < 4; i++){ const px = bw * (.24 + i * .17), c = ['#ff2e88', '#29e7ff', '#ffd23f', '#3dff8b'][i];
        for (let k = 0; k < 14; k++) box(px + k, y0 + 34 + k / 2, 1, 9 - k * .6, c); }
      // the big TV with a match on
      const tvw = Math.min(170, bw * .5), tvh = Math.round(tvw * .56), tvx = bw / 2 - tvw / 2, tvy = fl - tvh - 50;
      glow(bw / 2, tvy + tvh / 2, tvw * .8, '#3a8cff', .25);
      box(tvx - 4, tvy - 4, tvw + 8, tvh + 8, '#0a0a0e'); box(tvx, tvy, tvw, tvh, '#2f9e44');
      for (let x = 0; x < tvw; x += 12) box(tvx + x, tvy, 6, tvh, '#2a9040');
      box(tvx + tvw / 2, tvy, 1, tvh, '#e6ffe6'); for (let a = 0; a < 6.3; a += .2) box(tvx + tvw / 2 + Math.cos(a) * tvh * .18, tvy + tvh / 2 + Math.sin(a) * tvh * .18, 1, 1, '#e6ffe6');
      box(tvx + tvw * .12, tvy + tvh * .3, 1, tvh * .4, '#e6ffe6'); box(tvx + tvw * .88, tvy + tvh * .3, 1, tvh * .4, '#e6ffe6');
      const mb = (t / 1300) % 1, mbx = tvx + tvw * (.2 + .6 * (Math.sin(t / 900) * .5 + .5)), mby = tvy + tvh * (.3 + .4 * (Math.cos(t / 700) * .5 + .5));
      for (let i = 0; i < 8; i++){ const px = tvx + tvw * ((i * .13 + Math.sin(t / 800 + i) * .05 + .08) % 1), py = tvy + tvh * (.2 + ((i * 37) % 60) / 100); box(px, py, 2, 3, i % 2 ? '#e8112d' : '#ffffff'); }
      box(mbx, mby, 1, 1, '#ffffff'); box(tvx + 3, tvy + 3, 22, 7, '#0a0620'); text('2-1', tvx + 5, tvy + 4, 1, '#ffffff'); box(tvx + tvw - 20, tvy + 3, 17, 7, '#0a0620'); text("88'", tvx + tvw - 18, tvy + 4, 1, '#ffd23f'); void mb;
      box(bw / 2 - 2, tvy + tvh + 4, 4, 8, '#1a1a1a'); box(bw / 2 - 30, tvy + tvh + 12, 60, 4, '#3a2414');
      // couch with fans who jump up when you score points
      const cx = bw / 2, cw = Math.min(160, bw * .55), cy = fl + 10, up = cheer > 0;
      box(cx - cw / 2, cy - 14, cw, 16, '#6a2a4a'); box(cx - cw / 2 - 6, cy - 18, 8, 20, '#5a2040'); box(cx + cw / 2 - 2, cy - 18, 8, 20, '#5a2040'); box(cx - cw / 2, cy - 22, cw, 8, '#7a3456');
      const nf = Math.max(3, Math.floor(cw / 26));
      for (let i = 0; i < nf; i++){ const fx2 = cx - cw / 2 + (i + .5) * cw / nf, jump = up ? Math.abs(Math.sin(t / 140 + i)) * 4 : 0;
        fan(fx2, cy - 14 - jump, ['#e8112d', '#1f3fd1', '#ffd23f', '#3dff8b', '#ff8a1c', '#ffffff'][i % 6], SKIN[i % 5], HAIR[(i + 2) % 5], up, t + i * 90); }
      // coffee table: pizza, chips, cans
      const tx = cx - 30, ty = cy + 14; box(tx, ty, 60, 8, '#3a2414'); box(tx + 2, ty + 8, 2, 6, '#2a1a10'); box(tx + 56, ty + 8, 2, 6, '#2a1a10');
      box(tx + 4, ty - 4, 18, 4, '#d9c08a'); for (let k = 0; k < 4; k++) box(tx + 6 + k * 4, ty - 3, 2, 2, '#c8302a');
      box(tx + 28, ty - 4, 10, 4, '#ffd23f'); box(tx + 30, ty - 5, 6, 1, '#ff9f1c'); box(tx + 44, ty - 7, 3, 7, '#e8112d'); box(tx + 49, ty - 7, 3, 7, '#29e7ff');
      // the dog
      const dx = bw * .16, dy = fl + 26, wag = Math.floor(t / 180) % 2; box(dx, dy, 14, 6, '#b07a3a'); box(dx + 12, dy - 4, 6, 6, '#b07a3a'); box(dx + 16, dy - 3, 1, 1, '#111'); box(dx + 13, dy - 5, 2, 2, '#7a4a1a'); box(dx - 3, dy - 1 - wag, 3, 1, '#b07a3a'); box(dx + 1, dy + 6, 2, 3, '#8a5a2a'); box(dx + 10, dy + 6, 2, 3, '#8a5a2a');
      // lamp + plant
      const lx = bw * .9; box(lx, fl - 40, 2, 40, '#888'); box(lx - 6, fl - 46, 14, 7, '#ffe9a8'); glow(lx + 1, fl - 42, 26, '#ffe9a8', .35);
      const px2 = bw * .08; box(px2, fl - 10, 10, 10, '#a0522d'); for (let k = 0; k < 6; k++) box(px2 + 5 + Math.sin(k) * 6, fl - 14 - k * 3, 3, 3, '#3dbb5a');
    }
    function roseBowl(y0, t){
      // sunset sky, sun, mountains, palms
      g.fillStyle = vgrad(y0, y0 + HB, ['#3a1a6a', '#ff5a7a', '#ff9f4a', '#ffd27a']); g.fillRect(0, y0, bw, HB * .62);
      g.fillStyle = vgrad(y0 + HB * .62, y0 + HB, ['#2a2040', '#1a1428']); g.fillRect(0, y0 + HB * .62, bw, HB * .38 + 1);
      for (let x = 0; x < bw; x += 9) for (let yy = y0 + HB * .66; yy < y0 + HB; yy += 7) box(x, yy, 6, 3, ['#3a3050', '#2e2644', '#ff2e88', '#29e7ff', '#ffd23f', '#3a3050'][((x * 7 + yy) | 0) % 6 < 4 ? 0 : 1]);
      const sunY = y0 + HB * .5; glow(bw * .7, sunY, 60, '#fff1b0', .6); box(bw * .7 - 12, sunY - 12, 24, 24, '#fff1b0'); for (let k = 0; k < 4; k++) box(bw * .7 - 14, sunY - 4 + k * 5, 28, 1, '#ff9f4a');
      const mt = (x, h, c) => { for (let xx = 0; xx < bw; xx += 2){ const hh = h * (.5 + .5 * Math.abs(Math.sin(xx / 37 + x)) * .8 + .2 * Math.sin(xx / 11 + x)); box(xx, y0 + HB * .62 - hh, 2, hh, c); } };
      mt(1, 46, '#6a3a8a'); mt(3, 30, '#4a2a6a');
      // the bowl, seen from high above: rim of fans, field in the middle
      const cx = bw / 2, cy = y0 + HB * .76, rx = Math.min(bw * .46, 170), ry = HB * .2;
      for (let dy = -ry; dy <= ry; dy++){ const w = rx * Math.sqrt(1 - (dy / ry) ** 2); box(cx - w, cy + dy, w * 2, 1, '#2a1a3a'); }
      const r = rnd(5);
      for (let dy = -ry; dy <= ry; dy += 2){ const w = rx * Math.sqrt(1 - (dy / ry) ** 2), wi = rx * .62 * Math.sqrt(Math.max(0, 1 - (dy / (ry * .58)) ** 2));
        for (let x = -w + 1; x < w - 1; x += 2){ if (Math.abs(x) < wi && Math.abs(dy) < ry * .58) continue; if (r() < .7) box(cx + x, cy + dy, 1, 1, ['#e8112d', '#ffffff', '#ffd23f', '#1f3fd1', '#ff8a1c', '#f1c7a0'][Math.floor(r() * 6)]); } }
      const fw = rx * .62, fh = ry * .5; box(cx - fw, cy - fh, fw * 2, fh * 2, '#2f9e44');
      for (let k = -5; k <= 5; k++) box(cx + k * fw / 6, cy - fh, 1, fh * 2, 'rgba(255,255,255,.7)');
      box(cx - fw, cy - fh, fw * .14, fh * 2, '#c8102e'); box(cx + fw * .86, cy - fh, fw * .14, fh * 2, '#1f3fd1');
      for (let k = 0; k < 6; k++){ const a = k / 6 * 6.28 + .3, lxx = cx + Math.cos(a) * rx, lyy = cy + Math.sin(a) * ry; box(lxx - 1, lyy - 12, 2, 12, '#4a4a5a'); box(lxx - 4, lyy - 15, 8, 3, '#fffbe0'); glow(lxx, lyy - 14, 12, '#fffbe0', .4); }
      // palms
      for (const px of [bw * .06, bw * .94, bw * .14]){ const py = y0 + HB * .66; box(px, py - 40, 2, 40, '#3a2414');
        for (let k = 0; k < 5; k++){ const a = -2.6 + k * .5 + Math.sin(t / 900) * .05; for (let s = 0; s < 12; s++) box(px + Math.cos(a) * s, py - 40 + Math.sin(a) * s + s * s * .03, 2, 1, '#1f6a3a'); } }
      // rose petals drifting
      for (let i = 0; i < 26; i++){ const rr = rnd(i * 7 + 3), x = ((rr() * bw + t / (30 + i)) % (bw + 10)) - 5, y = y0 + ((rr() * HB + t / (20 + i % 7)) % HB); box(x, y, 2, 1, i % 3 ? '#e8112d' : '#ff7aa8'); }
    }
    function parade(y0, t){
      // sky strip and a city street going up the screen
      box(0, y0, bw, HB, '#1a2240');
      const st = Math.min(bw * .4, 130), sx = bw / 2 - st / 2;
      box(sx, y0, st, HB, '#3a3a46'); for (let y = y0; y < y0 + HB; y += 14) box(bw / 2 - 1, y, 2, 7, '#ffd23f'); box(sx, y0, 2, HB, '#888'); box(sx + st - 2, y0, 2, HB, '#888');
      // buildings each side with lit windows
      const r = rnd(41);
      for (const side of [0, 1]){ let y = y0; while (y < y0 + HB){ const h = 30 + r() * 40, w = (side ? bw - sx - st : sx) - 6, x = side ? sx + st + 6 : 0;
          box(x, y, w, h - 3, ['#2a2f5a', '#3a2a4a', '#24384a', '#3a3a5a'][Math.floor(r() * 4)]);
          for (let wy = y + 4; wy < y + h - 7; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (r() < .6) box(wx, wy, 2, 3, r() < .8 ? '#ffe9a8' : '#29e7ff');
          y += h; }
        // the crowd lining the street, waving flags
        const cx = side ? sx + st - 6 : sx + 2;
        for (let y = y0 + 6; y < y0 + HB; y += 8){ const i = (y - y0) / 8 | 0, wave = Math.floor(t / 200 + i) % 2;
          box(cx, y, 4, 4, ['#e8112d', '#ffd23f', '#1f3fd1', '#ffffff', '#3dff8b'][i % 5]); box(cx + 1, y - 2, 2, 2, SKIN[i % 5]);
          if (i % 3 === 0){ box(cx + (side ? -1 : 4), y - 8, 1, 8, '#ccc'); box(cx + (side ? -6 : 5), y - 8 + wave, 5, 3, ['#e8112d', '#ffd23f', '#29e7ff'][i % 3]); } } }
      // banner across the street
      const by = y0 + 30; box(sx - 4, by, st + 8, 12, '#e8112d'); box(sx - 4, by, st + 8, 1, '#ffd23f'); box(sx - 4, by + 11, st + 8, 1, '#ffd23f'); ctext('CHAMPIONS', bw / 2, by + 4, 1, '#ffffff');
      // the open-top bus with the team and the trophy
      const busY = y0 + HB * .55 + Math.sin(t / 700) * 2, bwid = Math.min(st - 20, 60);
      box(bw / 2 - bwid / 2, busY, bwid, 40, '#c8102e'); box(bw / 2 - bwid / 2 + 3, busY + 3, bwid - 6, 34, '#8a0a20');
      for (let i = 0; i < 4; i++) fan(bw / 2 - bwid / 2 + 9 + i * (bwid - 18) / 3, busY + 26, '#ffd23f', SKIN[i], HAIR[i], true, t + i * 70);
      const tx = bw / 2, ty = busY + 8; glow(tx, ty, 18, '#ffd23f', .6 + .3 * Math.sin(t / 200));
      box(tx - 4, ty - 6, 9, 7, '#ffd23f'); box(tx - 6, ty - 5, 2, 4, '#ffd23f'); box(tx + 5, ty - 5, 2, 4, '#ffd23f'); box(tx - 1, ty + 1, 3, 3, '#e0b020'); box(tx - 3, ty + 4, 7, 2, '#e0b020'); box(tx - 3, ty - 6, 2, 1, '#fff6c2');
      // balloons rising and ticker tape falling
      for (let i = 0; i < 8; i++){ const rr = rnd(i * 13 + 1), x = rr() * bw, y = y0 + HB - ((t / (24 + i * 3) + rr() * HB) % (HB + 20)); box(x, y, 5, 6, NEON[i % 6]); box(x + 2, y + 6, 1, 6, '#ddd'); box(x + 1, y + 1, 1, 1, '#fff'); }
      for (let i = 0; i < 70; i++){ const rr = rnd(i + 99), x = (rr() * bw + Math.sin(t / 500 + i) * 6), y = y0 + ((rr() * HB + t / (14 + i % 9)) % HB); box(x, y, i % 4 ? 1 : 2, 2, NEON[i % 6]); }
    }
    function galaxy(y0, t){
      g.fillStyle = vgrad(y0, y0 + HB, ['#03010a', '#0d0526', '#140a3a', '#03010a']); g.fillRect(0, y0, bw, HB);
      // nebula clouds
      for (let i = 0; i < 4; i++){ const nx = bw * (.2 + i * .22), ny = y0 + HB * (.25 + (i % 2) * .45); glow(nx + Math.sin(t / 3000 + i) * 10, ny, 70, ['#9b5cff', '#ff2e88', '#29e7ff', '#3dff8b'][i], .22); }
      const r = rnd(77); for (let i = 0; i < 160; i++){ const x = r() * bw, y = y0 + r() * HB, tw2 = .4 + .6 * Math.abs(Math.sin(t / (400 + i * 7) + i)); g.globalAlpha = tw2; box(x, y, 1, 1, r() < .2 ? '#ffe9a8' : '#ffffff'); } g.globalAlpha = 1;
      // a ringed planet and a moon
      const px = bw * .82, py = y0 + 40; for (let dy = -12; dy <= 12; dy++){ const w = 12 * Math.sqrt(1 - (dy / 12) ** 2); box(px - w, py + dy, w * 2, 1, dy < -3 ? '#ffb070' : dy < 4 ? '#e8804a' : '#b85a30'); }
      for (let a = 0; a < 6.3; a += .05) { const xx = px + Math.cos(a) * 22, yy = py + Math.sin(a) * 5; if (Math.sin(a) > 0 || Math.abs(xx - px) > 12) box(xx, yy, 1, 1, '#ffe9a8'); }
      box(bw * .12, y0 + 30, 8, 8, '#c9ccd6'); box(bw * .12 + 2, y0 + 32, 2, 2, '#9a9eab');
      // shooting star
      const sk = (t / 2500) % 1; if (sk < .3){ const sx2 = bw * (1 - sk * 3), sy2 = y0 + 20 + sk * 200; for (let k = 0; k < 14; k++){ g.globalAlpha = 1 - k / 14; box(sx2 + k * 2, sy2 - k, 1, 1, '#ffffff'); } g.globalAlpha = 1; }
      // the greats, floating and turning among the stars, with constellation lines between them
      const cols = Math.max(2, Math.min(4, Math.floor(bw / 70))), rows = Math.ceil(GREATS.length / cols), pos = [];
      GREATS.forEach((L, i) => { const c = i % cols, rr = Math.floor(i / cols), ph = i * 1.7;
        pos.push([bw * (c + .5) / cols + Math.sin(t / 1600 + ph) * 8 + (rr % 2 ? 12 : -12), y0 + 30 + (rr + .5) * (HB - 50) / rows + Math.cos(t / 1300 + ph) * 5]); });
      g.globalAlpha = .25; for (let i = 0; i < pos.length - 1; i++){ const [a1, b1] = pos[i], [a2, b2] = pos[i + 1]; for (let k = 0; k < 1; k += .04) box(a1 + (a2 - a1) * k, b1 + (b2 - b1) * k, 1, 1, '#9fd8ff'); } g.globalAlpha = 1;
      GREATS.forEach((L, i) => legend(pos[i][0], pos[i][1], L, t, i));
    }
    function classroom(y0, t){
      box(0, y0, bw, HB, '#d8c8a0'); box(0, y0, bw, 6, '#b8a880'); for (let x = 0; x < bw; x += 40){ box(x + 10, y0 + 6, 20, 3, '#fffbe0'); glow(x + 20, y0 + 10, 20, '#fffbe0', .3); }
      const fl = y0 + HB - 40; box(0, fl, bw, 40, '#8a5a32'); for (let x = 0; x < bw; x += 16) box(x, fl, 1, 40, '#7a4a28'); box(0, fl, bw, 3, '#5a3a1a');
      // chalkboards full of sports knowledge
      const n = bw > 300 ? 3 : bw > 200 ? 2 : 1, bwid = (bw - 16 - (n - 1) * 8) / n, bht = HB * .42, by = y0 + 66;
      for (let b = 0; b < n; b++){ const bx2 = 8 + b * (bwid + 8);
        box(bx2 - 3, by - 3, bwid + 6, bht + 6, '#7a4a20'); box(bx2, by, bwid, bht, '#1f3d2c'); box(bx2, by + bht + 3, bwid, 3, '#9a6a30'); box(bx2 + 6, by + bht + 1, 6, 2, '#f4f4f4');
        g.save(); g.beginPath(); g.rect(bx2 + 2, by + 2, bwid - 4, bht - 4); g.clip();
        if (b === Math.floor(n / 2)){ ctext('A CLASS OF', bx2 + bwid / 2, by + 6, 2, '#f4f4f4'); ctext('ITS OWN', bx2 + bwid / 2, by + 20, 2, '#f4f4f4');
          // X's and O's
          for (let k = 0; k < 5; k++){ text('O', bx2 + 10 + k * 10, by + 44, 1, '#ffd2e0'); text('X', bx2 + 12 + k * 10, by + 58, 1, '#cfe8ff'); }
          for (let k = 0; k < 18; k++) box(bx2 + 14 + k * 2, by + 42 - Math.sin(k / 6) * 10, 1, 1, '#ffe9a8'); box(bx2 + 50, by + 30, 3, 1, '#ffe9a8'); box(bx2 + 52, by + 29, 1, 3, '#ffe9a8');
          ctext('4-3-3', bx2 + bwid / 2, by + bht - 14, 1, '#ffe9a8'); }
        else { const off = b * 5; for (let k = 0; k < 5; k++){ const [who, what] = CHALK[(off + k + Math.floor(t / 6000)) % CHALK.length]; text(who, bx2 + 5, by + 5 + k * 16, 1, '#ffffff'); text(what, bx2 + 5, by + 12 + k * 16, 1, '#bfe6c8'); } }
        g.restore(); }
      // clock with a moving hand, globe, trophy shelf
      const ckx = bw / 2, cky = y0 + 52; box(ckx - 6, cky - 6, 12, 12, '#ffffff'); box(ckx - 6, cky - 6, 12, 1, '#333'); const a = t / 1000; for (let k = 0; k < 5; k++) box(ckx + Math.cos(a) * k, cky + Math.sin(a) * k, 1, 1, '#c8102e'); box(ckx, cky - 4, 1, 4, '#111');
      const shy = by + bht + 16; box(8, shy, bw - 16, 2, '#7a4a20'); for (let k = 0; k < 6; k++){ const tx = 20 + k * (bw - 40) / 5; box(tx - 3, shy - 8, 6, 6, ['#ffd23f', '#c9ccd6', '#cd7f32'][k % 3]); box(tx - 1, shy - 2, 2, 2, '#7a4a20'); }
      // desks
      const dn = Math.max(3, Math.floor(bw / 50));
      for (let k = 0; k < dn; k++){ const dx = (k + .5) * bw / dn, dy = fl + 8; box(dx - 12, dy, 24, 4, '#c8a46a'); box(dx - 11, dy + 4, 2, 10, '#555'); box(dx + 9, dy + 4, 2, 10, '#555'); box(dx - 4, dy - 2, 8, 2, '#f4f4f4'); }
      box(bw * .85, fl - 2, 4, 4, '#e8112d'); box(bw * .85 + 2, fl - 3, 1, 1, '#3dbb5a');
      // chalk dust
      for (let i = 0; i < 20; i++){ const rr = rnd(i * 5 + 2), x = rr() * bw, y = y0 + 40 + ((rr() * 120 + t / (40 + i)) % 140); g.globalAlpha = .4; box(x, y, 1, 1, '#ffffff'); } g.globalAlpha = 1;
    }
    const BANDS = [watchParty, roseBowl, parade, galaxy, classroom];
    function gate(y, i, t){   // the line between two levels
      g.globalAlpha = .85; box(0, y - 6, bw, 12, '#0a0620'); g.globalAlpha = 1;
      for (let x = 0; x < bw; x += 6) box(x, y - 6, 4, 1, NEON[(Math.floor(t / 120) + x / 6) % 6 | 0]);
      for (let x = 0; x < bw; x += 6) box(x + 2, y + 5, 4, 1, NEON[(Math.floor(t / 120) + x / 6 + 3) % 6 | 0]);
      const s = `LEVEL ${i + 1} - ${LV[i][2]}`; ctext(s, bw / 2, y - 2, 1, pts > (i ? LV[i][0] : -1) ? '#ffd23f' : '#8f8aa8');
    }

    const SPEC = { air: 1100, ft: 900, layup: 1200, three: 1300, elite: 1500, world: 1900, one: 2000 };
    const TRAIL = { ft: '#ffffff', layup: '#3dff8b', three: '#ff9f1c', elite: '#ff2a2a', world: '#ffd23f', one: '#ffffff' };
    function draw(now){
      const dt = Math.min(50, now - last); last = now; const t = now;
      let sq = 0, ox = 0, tint = null, extraY = 0, kind = anim && anim.kind;
      spin += dt / (anim ? 60 : 400);
      if (anim){
        const el = now - anim.t0, k = Math.min(1, el / anim.d), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, span = anim.to - anim.from;
        if (kind === 'air'){ const up = Math.sin(Math.min(1, k * 1.4) * Math.PI); shown = anim.from + span * e; extraY = -up * 30; ox = Math.sin(k * 25) * 3 * (1 - k); if (k > .7) sq = Math.sin((k - .7) / .3 * Math.PI) * .8; }
        else if (kind === 'ft'){ shown = anim.from + span * e; }
        else if (kind === 'layup'){ shown = anim.from + span * e; ox = Math.sin(k * Math.PI * 4) * 26 * (1 - k); sq = Math.abs(Math.cos(k * Math.PI * 4)) > .92 ? .6 : 0; }
        else if (kind === 'three'){ shown = anim.from + span * e; ox = Math.sin(k * Math.PI) * anim.dir * Math.min(70, bw * .28); }
        else if (kind === 'elite'){ shown = anim.from + span * e; ox = Math.sin(k * Math.PI * 1.5) * anim.dir * Math.min(60, bw * .22); tint = '#ff2a2a'; }
        else { shown = anim.from + span * e; ox = Math.sin(k * Math.PI * 3) * 40 * (1 - k); tint = '#ffd23f'; }
        if (k < 1 && kind !== 'air' && TRAIL[kind]) for (let i = 0; i < (kind === 'world' || kind === 'one' ? 4 : kind === 'elite' ? 3 : 1); i++)
          parts.push({ x: bw / 2 + ox + (Math.random() - .5) * 6, wy: yOfPts(shown) + extraY + (Math.random() - .5) * 6, vx: (Math.random() - .5) * .6, vy: (kind === 'elite' ? .3 : .2) + Math.random() * .4, life: kind === 'elite' ? 500 : 700, b: 700,
            c: kind === 'world' || kind === 'one' ? NEON[Math.floor(Math.random() * 6)] : kind === 'elite' ? ['#ff2a2a', '#ff9f1c', '#ffd23f'][Math.floor(Math.random() * 3)] : TRAIL[kind], s: kind === 'elite' ? 3 : 2 });
        if (k >= 1 && !anim.landed){ anim.landed = true; shown = anim.to; cheer = 1400;
          const n = { air: 6, ft: 10, layup: 14, three: 20, elite: 28, world: 44, one: 50 }[kind] || 10;
          for (let i = 0; i < n; i++){ const a = i / n * 6.283; parts.push({ x: bw / 2, wy: yOfPts(anim.to), vx: Math.cos(a) * (1 + Math.random()), vy: Math.sin(a) * (1 + Math.random()), life: 700, b: 700, c: kind === 'air' ? '#8f8aa8' : TRAIL[kind] || '#fff', s: 2 }); }
          if (kind === 'three' || kind === 'elite' || kind === 'world' || kind === 'one') fx = { kind: kind === 'three' ? 'ring' : kind, t0: now, ms: kind === 'world' || kind === 'one' ? 1600 : 900 };
          const li = levelIdx(anim.to); if (li > lvlShown){ lvlShown = li; levelUp(li); fx = { kind: 'level', t0: now, ms: 1800 }; } }
        if (el >= anim.d + anim.hold){ const cb = anim.done; anim = null; cb && cb(); }
      } else { shown += (pts - shown) * .15; }
      cheer = Math.max(0, cheer - dt);
      bx += ((anim ? ox : Math.sin(t / 900) * 4) - bx) * .3;
      const wy = yOfPts(shown) + extraY + (anim ? 0 : Math.sin(t / 500) * 2);
      let want = wy - BH * .72; if (shown >= 450 && !anim) want = Math.min(want, HB - BH);   // the classroom: keep the chalkboards in view
      want = Math.max(0, Math.min(TOPW - BH, want));
      camTop += (want - camTop) * Math.min(1, dt / (anim ? 110 : 300));
      const cy = Math.round(camTop), sy = v => v - cy;
      g.fillStyle = '#05030e'; g.fillRect(0, 0, bw, BH);
      // levels
      for (let i = 0; i < NB; i++){ const y0 = sy((NB - 1 - i) * HB); if (y0 > BH || y0 + HB < 0) continue; BANDS[i](y0, t); }
      for (let i = 1; i < NB; i++){ const y = sy((NB - i) * HB); if (y > -10 && y < BH + 10) gate(y, i, t); }
      // particles
      parts = parts.filter(p => (p.life -= dt) > 0);
      for (const p of parts){ p.x += p.vx * dt / 16; p.wy += p.vy * dt / 16; g.globalAlpha = Math.min(1, p.life / 300); box(p.x, sy(p.wy), p.s, p.s, p.c); } g.globalAlpha = 1;
      // the ball
      const X = bw / 2 + bx, Y = sy(wy), R = kind === 'world' || kind === 'one' ? 8 : 7;
      if (tint) glow(X, Y, kind === 'elite' ? 26 : 34, tint, .55 + .2 * Math.sin(t / 60));
      if (kind === 'elite' && anim && !anim.landed) for (let i = 0; i < 6; i++){ const fy = Y + 6 + i * 3 + Math.random() * 2, fw = 8 - i; box(X - fw / 2 + (Math.random() - .5) * 3, fy, fw, 3, ['#ffd23f', '#ff9f1c', '#ff2a2a', '#ff2a2a', '#8a0a0a', '#4a0505'][i]); }
      if (!anim){ g.globalAlpha = .35; box(X - 6, Y + 11, 12, 2, '#000'); g.globalAlpha = 1; }
      ball(X, Y, R, spin, .5 + Math.sin(t / 1300) * .3, sq, tint);
      if (kind === 'air' && anim && anim.landed){ for (let i = 0; i < 3; i++){ const a = t / 180 + i * 2.1; box(X + Math.cos(a) * 11, Y - 10 + Math.sin(a) * 3, 2, 2, '#8f8aa8'); } }
      // big moments
      if (fx){ const k = (now - fx.t0) / fx.ms; if (k >= 1) fx = null; else {
        const rings = fx.kind === 'level' ? 4 : fx.kind === 'ring' ? 1 : 3, col = fx.kind === 'elite' ? '#ff2a2a' : fx.kind === 'ring' ? '#ff9f1c' : null;
        for (let i = 0; i < rings; i++){ const kk = (k + i / rings) % 1; g.globalAlpha = 1 - kk; g.strokeStyle = col || NEON[i % 6]; g.lineWidth = 2; g.beginPath(); g.ellipse(Math.round(X), Math.round(Y), 8 + kk * 110, 6 + kk * 70, 0, 0, 7); g.stroke(); }
        g.globalAlpha = 1;
        if (fx.kind === 'world' || fx.kind === 'one' || fx.kind === 'level'){ if (k < .12){ g.fillStyle = `rgba(255,255,255,${.6 * (1 - k / .12)})`; g.fillRect(0, 0, bw, BH); }
          for (let i = 0; i < 40; i++){ const rx = rnd(i + 3)(), fall = ((now - fx.t0) / 5 + rx * 300) % (BH + 20); box(rx * bw, fall - 10, 2, 3, NEON[i % 6]); } } } }
      out.clearRect(0, 0, canvas.width, canvas.height); out.drawImage(buf, 0, 0, canvas.width, canvas.height);
    }
    const loop = now => { if (!alive) return; draw(now); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    function flash(a, b){ if (!overlay) return; overlay.innerHTML = `<b class="w1">${a}</b><b class="w2">${b}</b>`; overlay.className = 'wc-flash on';
      setTimeout(() => { overlay.className = 'wc-flash'; overlay.innerHTML = ''; }, 1300); }
    function levelUp(i){ setTimeout(() => flash('LEVEL UP', LV[i][2]), 50); }
    return {
      set(p){ pts = p; if (!anim){ shown = p; lvlShown = levelIdx(p); camTop = Math.max(0, Math.min(TOPW - BH, yOfPts(p) - BH * .72)); } },
      play(from, to, kind, done){
        pts = to; const fast = reduced();
        anim = { from, to, kind, t0: performance.now(), d: fast ? 1 : SPEC[kind] || 1000, hold: fast ? 200 : kind === 'world' || kind === 'one' ? 1100 : 600, done, dir: r0() < .5 ? -1 : 1, landed: false };
        if ((kind === 'world' || kind === 'one') && !fast) setTimeout(() => flash('WORLD', 'CLASS'), anim.d * .6);
      },
      cheer(ms = 1400){ cheer = ms; },
      stop(){ alive = false; cancelAnimationFrame(raf); ro && ro.disconnect(); }
    };
  }
  return { make, LV, levelIdx };
})();
