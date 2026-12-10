// Ballin points ladder: a tall, softly lit world that a soccer ball climbs as your points add up.
// Five levels stacked bottom to top: a sports watch party (0-150), the Rose Bowl at sunset (151-250),
// a championship parade (251-350), the Galaxy of Greats out among the stars (351-449),
// and "A Class of Its Own", a classroom of chalkboards full of sports knowledge (450+).
// Drawn at high resolution with real gradients, light and shadow, then given a light retro finish
// (soft scanlines, a vignette, a pixel font for the level signs). Every answer tier animates the ball its own way.
window.BallinWorld = (() => {
  const HB = 260, NB = 5, TOPW = HB * NB;
  const LV = [[0, 150, 'THE WATCH PARTY'], [150, 250, 'THE ROSE BOWL'], [250, 350, 'THE CHAMPIONSHIP PARADE'], [350, 450, 'THE GALAXY OF GREATS'], [450, 700, 'A CLASS OF ITS OWN']];
  const levelIdx = p => p >= 450 ? 4 : p > 350 ? 3 : p > 250 ? 2 : p > 150 ? 1 : 0;
  const yOfPts = p => { p = Math.max(0, Math.min(700, p)); const i = p >= 450 ? 4 : p >= 350 ? 3 : p >= 250 ? 2 : p >= 150 ? 1 : 0, [lo, hi] = LV[i], f = (p - lo) / (hi - lo);
    if (i === 4) return HB - 45 - Math.min(1, f) * 30;
    return (NB - i) * HB - (i === 0 ? 46 + f * (HB - 46) : f * HB); };
  const F35 = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
    H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101',
    X: '101101010101101', Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
    5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111', ' ': '000000000000000', '-': '000000111000000' };
  const NEON = ['#29e7ff', '#9b5cff', '#3dff8b', '#ff9f1c', '#ff2e88', '#ffd23f'];
  function rnd(s){ return () => ((s = Math.imul(s ^ s >>> 15, 2246822507) ^ Math.imul(s ^ s >>> 13, 3266489909)) >>> 0) / 4294967296; }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GREATS = [['MESSI', 10, '#8fd0ff', '#0d1b3e', 'soc'], ['MARADONA', 10, '#8fd0ff', '#0d1b3e', 'soc'], ['PELE', 10, '#ffd23f', '#1f5fd1', 'soc'], ['CRUYFF', 14, '#ff8a1c', '#ffffff', 'soc'],
    ['RONALDO', 7, '#d8112d', '#155f2e', 'soc'], ['ZIDANE', 10, '#1f3fb1', '#ffffff', 'soc'], ['JORDAN', 23, '#c8102e', '#111111', 'bb'], ['BRADY', 12, '#14244d', '#c9ccd6', 'fb'],
    ['GRETZKY', 99, '#ff8a1c', '#1f3fd1', 'hk'], ['RUTH', 3, '#f4f4f4', '#14244d', 'bs'], ['KOBE', 24, '#5b2a96', '#ffd23f', 'bb'], ['SERENA', 0, '#ff4f9a', '#111111', 'tn']];
  const CHALK = [['Klose', '16 World Cup goals'], ['Russell', '11 NBA titles'], ['Brady', '7 Super Bowl rings'], ['Gretzky', '2,857 NHL points'], ['Pelé', '3 World Cups'],
    ['Bolt', '100m in 9.58'], ['DiMaggio', '56-game hit streak'], ['Chamberlain', '100 pts in a game'], ['Ripken', '2,632 straight games'], ['Phelps', '23 Olympic golds']];
  const SKIN = ['#f1c7a0', '#d9a066', '#a86b3c', '#6e4424', '#f6d5b8'], HAIR = ['#2a1a10', '#111111', '#6a3e16', '#d8b860', '#3a2414'];

  function make(canvas, overlay){
    const out = canvas.getContext('2d');
    canvas.style.imageRendering = 'auto';
    let g = out, BH = 200, bw = 356, RES = 3, alive = true, raf = 0, last = performance.now(), statics = [], scan = null;
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const circ = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, 6.2832); g.fill(); };
    const ell = (x, y, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, 6.2832); g.fill(); };
    const rr = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
    const lin = (x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
    const glow = (x, y, r, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); const ga = g.globalAlpha; g.globalAlpha = ga * a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = ga; };
    const line = (x0, y0, x1, y1, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    const px = (str, x, y, s, c) => { g.fillStyle = c; [...str].forEach((ch, i) => { const f = F35[ch] || F35[' ']; for (let k = 0; k < 15; k++) if (f[k] === '1') g.fillRect(x + (i * 4 + k % 3) * s, y + Math.floor(k / 3) * s, s, s); }); };
    const pxw = (str, s) => (str.length * 4 - 1) * s;
    const noise = (x, y, w, h, n, c, a, seed) => { const r = rnd(seed); g.fillStyle = c; g.globalAlpha = a; for (let i = 0; i < n; i++) g.fillRect(x + r() * w, y + r() * h, .5 + r(), .5 + r()); g.globalAlpha = 1; };

    /* ---------- people ---------- */
    function person(x, y, s, shirt, skin, hair, up, t, num = null){
      const sway = Math.sin(t / 160) * 1.2;
      g.save(); g.translate(x, y); g.scale(s, s);
      if (up){ line(-4, -7, -7 - sway * .3, -17, skin, 2.2); line(4, -7, 7 + sway * .3, -17, skin, 2.2); }
      else { line(-4.5, -7, -5.5, 0, skin, 2.2); line(4.5, -7, 5.5, 0, skin, 2.2); }
      rr(-5, -9, 10, 11, 3, lin(-5, -9, 5, 2, [shirt, shirt, 'rgba(0,0,0,.35)']));
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-4, -8, 3, 8);
      if (num !== null){ g.fillStyle = 'rgba(255,255,255,.92)'; g.font = 'bold 5px Arial'; g.textAlign = 'center'; g.fillText(String(num), 0, -1.5); }
      circ(0, -13, 3.6, skin); circ(-1, -14, 2.4, 'rgba(255,255,255,.18)');
      g.fillStyle = hair; g.beginPath(); g.arc(0, -13.6, 3.8, Math.PI * 1.05, Math.PI * 1.95); g.fill();
      g.restore();
    }
    function legend(x, y, L, t, ph){
      const [name, num, shirt, shorts, sport] = L, k = Math.sin(t / 420 + ph);
      glow(x, y - 8, 26, '#bfe4ff', .22);
      g.save(); g.translate(x, y); g.rotate(Math.sin(t / 1800 + ph) * .12);
      const skin = SKIN[name.length % 5];
      line(-2.5, 2, -4 - k * 2, 12, skin, 2.6); line(2.5, 2, 4 + k * 2, 12, skin, 2.6);
      rr(-5, -1, 10, 5, 2, shorts);
      line(-5, -9, -9, -2 + k * 2, skin, 2.4); line(5, -9, 9, -2 - k * 2, skin, 2.4);
      rr(-5.5, -11, 11, 11, 3, lin(-5, -11, 5, 0, [shirt, shirt, 'rgba(0,0,0,.4)']));
      g.fillStyle = ['#f4f4f4', '#ffd23f', '#8fd0ff'].includes(shirt) ? '#0d1b3e' : '#ffffff'; g.font = 'bold 6px Arial'; g.textAlign = 'center'; if (num) g.fillText(String(num), 0, -3.5);
      circ(0, -15, 4, skin); circ(-1.2, -16, 2.4, 'rgba(255,255,255,.2)');
      g.fillStyle = HAIR[name.length % 5]; g.beginPath(); g.arc(0, -15.6, 4.2, Math.PI * 1.05, Math.PI * 1.95); g.fill();
      if (sport === 'soc') ballAt(8, 13, 3, t / 250 + ph, .4);
      else if (sport === 'bb'){ circ(11, -3, 3.4, '#e8741c'); line(7.6, -3, 14.4, -3, '#5a2a0a', .5); line(11, -6.4, 11, .4, '#5a2a0a', .5); }
      else if (sport === 'fb'){ ell(11, -4, 4, 2.4, '#8b4513', .5); line(9.5, -4.8, 12.5, -3.2, '#fff', .5); }
      else if (sport === 'hk'){ line(9, -8, 11, 10, '#c8a46a', 1.2); line(11, 10, 15, 10, '#c8a46a', 1.4); }
      else if (sport === 'bs') line(9, -14, 12, -2, '#c8a46a', 1.6);
      else { g.strokeStyle = '#ffd23f'; g.lineWidth = .8; g.beginPath(); g.ellipse(11, -9, 3, 4, 0, 0, 6.3); g.stroke(); line(11, -5, 11, 1, '#555', 1); circ(15, -12, 1.3, '#d8f060'); }
      g.restore();
      g.font = 'bold 6px Arial'; g.textAlign = 'center'; const w = g.measureText(name).width + 8;
      rr(x - w / 2, y + 16, w, 9, 3, 'rgba(10,12,30,.75)'); g.strokeStyle = 'rgba(255,233,168,.6)'; g.lineWidth = .5; g.strokeRect(x - w / 2 + .5, y + 16.5, w - 1, 8);
      g.fillStyle = '#ffe9a8'; g.fillText(name, x, y + 22.6);
    }

    /* ---------- the soccer ball: a shaded sphere with stitched pentagon panels ---------- */
    const PATCH = [[0, 0, 1], [0, 0, -1], [.89, 0, .45], [-.89, 0, -.45], [.28, .85, .45], [-.28, -.85, -.45], [-.72, .53, .45], [.72, -.53, -.45], [-.72, -.53, .45], [.72, .53, -.45], [.28, -.85, .45], [-.28, .85, -.45]];
    function ballAt(x, y, r, rot, tilt, sq = 0, tint = null){
      g.save(); g.translate(x, y); g.scale(1 + sq * .22, 1 - sq * .22);
      const body = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.05); body.addColorStop(0, '#ffffff'); body.addColorStop(.6, '#e6e8f0'); body.addColorStop(1, '#8a90a6');
      circ(0, 0, r, body);
      g.save(); g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.clip();
      const ca = Math.cos(rot), sa = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt);
      for (const [px0, py0, pz0] of PATCH){
        let X = px0 * ca + pz0 * sa, Z = -px0 * sa + pz0 * ca, Y = py0 * ct - Z * st; Z = py0 * st + Z * ct;
        if (Z < -.15) continue;
        const pr = r * .34, ang = Math.atan2(Y, X), squash = Math.max(.25, Z);
        g.save(); g.translate(X * r, Y * r); g.rotate(ang); g.scale(squash, 1);
        g.fillStyle = '#1b1e2a'; g.beginPath(); for (let k = 0; k < 5; k++){ const a = k / 5 * 6.2832 + rot; g.lineTo(Math.cos(a) * pr, Math.sin(a) * pr); } g.closePath(); g.fill();
        g.strokeStyle = 'rgba(40,44,60,.45)'; g.lineWidth = r * .04; for (let k = 0; k < 5; k++){ const a = k / 5 * 6.2832 + rot; g.beginPath(); g.moveTo(Math.cos(a) * pr, Math.sin(a) * pr); g.lineTo(Math.cos(a) * pr * 2, Math.sin(a) * pr * 2); g.stroke(); }
        g.restore(); }
      const shade = g.createRadialGradient(-r * .3, -r * .35, r * .2, 0, 0, r); shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(10,12,30,.45)'); circ(0, 0, r, shade);
      if (tint){ g.globalAlpha = .28; circ(0, 0, r, tint); g.globalAlpha = 1; }
      g.restore();
      ell(-r * .38, -r * .45, r * .28, r * .16, 'rgba(255,255,255,.85)', -.6);
      g.restore();
    }

    /* ---------- baked scenery (once per size, in band coordinates) ---------- */
    function bakeWatch(){
      const fl = HB - 46;
      rect(0, 0, bw, HB, lin(0, 0, 0, fl, ['#1c1430', '#2b1d44', '#3a2650']));
      for (let x = 0; x < bw; x += 10) rect(x, 0, 4, fl, 'rgba(255,255,255,.025)');
      rect(0, fl, bw, 46, lin(0, fl, 0, HB, ['#6b4528', '#4a2e1a']));
      for (let y = fl + 3; y < HB; y += 6) rect(0, y, bw, .6, 'rgba(0,0,0,.18)');
      noise(0, fl, bw, 46, 900, '#2a1608', .25, 3);
      ell(bw / 2, fl + 30, Math.min(150, bw * .45), 14, lin(0, fl + 16, 0, fl + 44, ['#7a2a3a', '#4a1424']));
      rect(0, fl - 3, bw, 3, '#24160c');
      for (const wx of [bw * .05, bw * .82]){ const ww = Math.min(46, bw * .14), wy = 64;
        rr(wx - 3, wy - 3, ww + 6, 54, 2, '#3a2a1a'); rect(wx, wy, ww, 48, lin(0, wy, 0, wy + 48, ['#0a1030', '#1a2050', '#3a2a5a']));
        const r = rnd(wx | 0); for (let i = 0; i < 7; i++){ const bh = 14 + r() * 28, bx = wx + i * ww / 7; rect(bx, wy + 48 - bh, ww / 7 - .6, bh, '#10153a'); for (let k = 0; k < bh - 4; k += 3) if (r() < .45) glow(bx + 2, wy + 48 - bh + 3 + k, 2, '#ffe2a0', .9); }
        circ(wx + ww * .72, wy + 9, 3.5, '#f4f0d8'); glow(wx + ww * .72, wy + 9, 12, '#f4f0d8', .35);
        rect(wx + ww / 2 - 1, wy, 2, 48, '#3a2a1a'); rect(wx, wy + 22, ww, 1.5, '#3a2a1a');
        g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + ww * .4, wy); g.lineTo(wx, wy + 30); g.fill(); }
      for (let i = 0; i < 4; i++){ const p0 = bw * (.24 + i * .17), c = ['#d81b5a', '#1aa3c8', '#e0b020', '#22a060'][i];
        g.fillStyle = lin(p0, 34, p0 + 16, 42, [c, c, 'rgba(0,0,0,.3)']); g.beginPath(); g.moveTo(p0, 32); g.lineTo(p0 + 17, 40); g.lineTo(p0, 46); g.fill(); line(p0, 30, p0, 48, '#d8c8a0', .8); }
      const tvw = Math.min(170, bw * .5), tvh = Math.round(tvw * .56), tvy = fl - tvh - 50;
      rect(bw / 2 - 2, tvy + tvh + 2, 4, 10, '#18181c'); rr(bw / 2 - 34, tvy + tvh + 12, 68, 5, 1.5, lin(0, tvy + tvh + 12, 0, tvy + tvh + 17, ['#5a3a22', '#2a1a10']));
      const lx = bw * .9; line(lx, fl - 42, lx, fl, '#8a8a90', 1.2); rr(lx - 7, fl - 50, 15, 9, 2, lin(0, fl - 50, 0, fl - 41, ['#fff3c8', '#e8c878'])); ell(lx, fl, 6, 1.5, '#222');
      glow(lx, fl - 44, 60, '#ffd890', .35);
      const px2 = bw * .08; rr(px2 - 1, fl - 11, 12, 11, 2, lin(px2, 0, px2 + 12, 0, ['#b0603a', '#7a3a1e']));
      for (let k = 0; k < 9; k++){ const a = -1.57 + (k - 4) * .28; ell(px2 + 5 + Math.cos(a) * 8, fl - 13 + Math.sin(a) * 9, 2, 5, k % 2 ? '#2f8a4a' : '#3dab5c', a + 1.57); }
      const v = g.createRadialGradient(bw / 2, HB * .55, HB * .2, bw / 2, HB * .55, HB * .9); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); rect(0, 0, bw, HB, v);
    }
    function bakeRose(){
      rect(0, 0, bw, HB * .64, lin(0, 0, 0, HB * .64, ['#2c1858', '#6a2a7a', '#e2566e', '#ff9a52', '#ffd282']));
      for (let i = 0; i < 7; i++){ const r = rnd(i + 11), cx = r() * bw, cy = 20 + r() * HB * .3; for (let k = 0; k < 5; k++) glow(cx + (k - 2) * 9, cy + Math.sin(k) * 2, 14, i % 2 ? '#ffb6a0' : '#f4a0c0', .35); }
      const sunX = bw * .7, sunY = HB * .56; glow(sunX, sunY, 80, '#ffe6a0', .7); circ(sunX, sunY, 13, lin(0, sunY - 13, 0, sunY + 13, ['#fff8d8', '#ffd27a']));
      const ridge = (base, amp, seed, c) => { const r = rnd(seed); g.fillStyle = c; g.beginPath(); g.moveTo(0, HB); let y = base; for (let x = 0; x <= bw; x += 4){ y += (r() - .5) * amp; y = Math.max(base - amp * 3, Math.min(base + amp, y)); g.lineTo(x, y); } g.lineTo(bw, HB); g.fill(); };
      ridge(HB * .5, 5, 2, 'rgba(150,80,140,.7)'); ridge(HB * .55, 6, 5, 'rgba(100,50,110,.85)'); ridge(HB * .6, 5, 9, '#4a2a5a');
      rect(0, HB * .62, bw, HB * .38, lin(0, HB * .62, 0, HB, ['#3a2a3a', '#2a1e2a']));
      for (const p0 of [bw * .05, bw * .13, bw * .93]){ const py = HB * .66; g.strokeStyle = '#2a1a14'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p0, py); g.quadraticCurveTo(p0 + 3, py - 22, p0 + 1, py - 42); g.stroke();
        for (let k = 0; k < 7; k++){ const a = -3 + k * .5; g.strokeStyle = '#1f5030'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p0 + 1, py - 42); g.quadraticCurveTo(p0 + 1 + Math.cos(a) * 8, py - 46 + Math.sin(a) * 6, p0 + 1 + Math.cos(a) * 15, py - 34 + Math.sin(a) * 6); g.stroke(); } }
      const cx = bw / 2, cy = HB * .76, rx = Math.min(bw * .46, 170), ry = HB * .2;
      ell(cx, cy + 4, rx + 4, ry + 4, 'rgba(0,0,0,.4)'); ell(cx, cy, rx, ry, lin(0, cy - ry, 0, cy + ry, ['#cfc6b6', '#8a8070'])); ell(cx, cy, rx * .94, ry * .9, '#4a3a3a');
      const r = rnd(5); for (let i = 0; i < rx * ry * 1.4; i++){ const a = r() * 6.2832, d = .66 + r() * .27;
        g.fillStyle = ['#c8102e', '#f4f4f4', '#e0b020', '#1f3fb1', '#e8741c', '#f1c7a0', '#3a3a5a'][Math.floor(r() * 7)]; g.fillRect(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d * 1.02, .9, .9); }
      const fw = rx * .6, fh = ry * .52; rr(cx - fw, cy - fh, fw * 2, fh * 2, 3, '#2d8a3e');
      for (let k = 0; k < 10; k++) rect(cx - fw + k * fw / 5, cy - fh, fw / 10, fh * 2, 'rgba(255,255,255,.05)');
      for (let k = -4; k <= 4; k++) rect(cx + k * fw / 5.5, cy - fh, .6, fh * 2, 'rgba(255,255,255,.75)');
      rect(cx - fw, cy - fh, fw * .12, fh * 2, '#a8102a'); rect(cx + fw * .88, cy - fh, fw * .12, fh * 2, '#1a3a9a');
      glow(cx, cy, rx, '#ffd6a0', .18);
      for (let k = 0; k < 6; k++){ const a = k / 6 * 6.28 + .3, lx = cx + Math.cos(a) * rx * 1.02, ly = cy + Math.sin(a) * ry * 1.02; line(lx, ly, lx, ly - 16, '#5a5a6a', 1); rr(lx - 5, ly - 19, 10, 4, 1, '#fff6d8'); glow(lx, ly - 17, 18, '#fff3c0', .45); }
    }
    function bakeParade(){
      rect(0, 0, bw, HB, '#1c2236');
      const st = Math.min(bw * .4, 130), sx = bw / 2 - st / 2;
      rect(sx, 0, st, HB, lin(sx, 0, sx + st, 0, ['#2e2e36', '#3c3c46', '#2e2e36'])); noise(sx, 0, st, HB, 2500, '#000', .25, 8);
      for (let y = 0; y < HB; y += 16) rect(bw / 2 - .8, y, 1.6, 8, '#e8c040');
      rect(sx - 4, 0, 4, HB, '#8a8a92'); rect(sx + st, 0, 4, HB, '#8a8a92');
      const r = rnd(41);
      for (const side of [0, 1]){ let y = 0; while (y < HB){ const h = 34 + r() * 44, w = (side ? bw - sx - st - 4 : sx - 4) - 8, x = side ? sx + st + 12 : 0;
          const base = ['#3a4466', '#4a3a56', '#34485a', '#46465e'][Math.floor(r() * 4)];
          rect(x, y, w, h - 3, lin(x, 0, x + w, 0, side ? ['rgba(0,0,0,.35)', base, base] : [base, base, 'rgba(0,0,0,.35)']));
          rect(x, y + h - 4, w, 1.5, 'rgba(0,0,0,.5)');
          for (let wy = y + 4; wy < y + h - 8; wy += 5.5) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (r() < .55){ const c = r() < .8 ? '#ffe2a0' : '#9fd8ff'; rect(wx, wy, 2.4, 3, c); glow(wx + 1.2, wy + 1.5, 4, c, .25); }
          y += h; } }
      const by = 30; line(sx - 4, by, sx + st + 4, by, '#444', .6); rr(sx + 6, by, st - 12, 12, 2, lin(0, by, 0, by + 12, ['#d8112d', '#8a0a1a']));
      g.fillStyle = '#fff6d8'; g.font = 'bold 8px Georgia'; g.textAlign = 'center'; g.fillText('CHAMPIONS', bw / 2, by + 9);
    }
    function bakeGalaxy(){
      rect(0, 0, bw, HB, lin(0, 0, 0, HB, ['#02010a', '#0a0624', '#120a34', '#02010a']));
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++){ const r = rnd(i * 3 + 1); glow(r() * bw, r() * HB, 40 + r() * 60, ['#6a2cff', '#ff2e88', '#1aa3ff', '#2affb0'][i % 4], .18); }
      g.globalCompositeOperation = 'source-over';
      const r = rnd(77); for (let i = 0; i < 420; i++){ const x = r() * bw, y = r() * HB, s = r(); g.globalAlpha = .3 + s * .7; circ(x, y, s < .9 ? .4 : .9, s < .2 ? '#ffe9b8' : s < .4 ? '#b8d8ff' : '#ffffff'); if (s > .97) glow(x, y, 5, '#ffffff', .5); } g.globalAlpha = 1;
      const px0 = bw * .82, py0 = 40; g.strokeStyle = 'rgba(255,220,170,.55)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(px0, py0, 24, 6, -.2, Math.PI, 6.2832); g.stroke();
      const pl = g.createRadialGradient(px0 - 4, py0 - 5, 2, px0, py0, 13); pl.addColorStop(0, '#ffc890'); pl.addColorStop(.7, '#d0703a'); pl.addColorStop(1, '#5a2410'); circ(px0, py0, 13, pl);
      for (let k = -2; k <= 2; k++) rect(px0 - 12, py0 + k * 4, 24, .8, 'rgba(120,50,20,.25)');
      g.beginPath(); g.ellipse(px0, py0, 24, 6, -.2, 0, Math.PI); g.stroke();
      const mn = g.createRadialGradient(bw * .12 - 2, 30, 1, bw * .12, 32, 6); mn.addColorStop(0, '#eceff6'); mn.addColorStop(1, '#5a5e70'); circ(bw * .12, 32, 6, mn);
    }
    function bakeClass(){
      rect(0, 0, bw, HB, lin(0, 0, 0, HB, ['#cdbb92', '#e2d4b0', '#d2c29c'])); rect(0, 0, bw, 8, '#a89470');
      for (let x = 0; x < bw; x += 44){ rr(x + 12, 8, 22, 3, 1, '#fffbe8'); glow(x + 23, 12, 30, '#fff6d0', .35); }
      g.fillStyle = 'rgba(255,240,200,.12)'; g.beginPath(); g.moveTo(bw * .7, 0); g.lineTo(bw * .9, 0); g.lineTo(bw * .6, HB); g.lineTo(bw * .3, HB); g.fill();
      const fl = HB - 40; rect(0, fl, bw, 40, lin(0, fl, 0, HB, ['#9a6a3e', '#6a4424'])); for (let x = 0; x < bw; x += 14) rect(x, fl, .6, 40, 'rgba(0,0,0,.2)'); noise(0, fl, bw, 40, 700, '#3a2010', .25, 4); rect(0, fl, bw, 2.5, '#4a2e16');
      const n = bw > 300 ? 3 : bw > 200 ? 2 : 1, bwid = (bw - 16 - (n - 1) * 8) / n, bht = HB * .42, by = 66;
      for (let b = 0; b < n; b++){ const bx = 8 + b * (bwid + 8);
        rr(bx - 4, by - 4, bwid + 8, bht + 8, 2, lin(0, by - 4, 0, by + bht + 4, ['#8a5a2c', '#5a3818']));
        rect(bx, by, bwid, bht, lin(bx, by, bx + bwid, by + bht, ['#24463a', '#1c3a2e', '#22423a']));
        noise(bx, by, bwid, bht, bwid * bht * .25, '#ffffff', .05, 10 + b);
        for (let k = 0; k < 5; k++){ const r = rnd(b * 9 + k); glow(bx + r() * bwid, by + r() * bht, 18, '#ffffff', .05); }
        rect(bx - 2, by + bht + 3, bwid + 4, 3, '#7a5228'); rr(bx + 6, by + bht + 1.5, 7, 2, 1, '#f4f4f4'); rr(bx + 16, by + bht + 1.5, 9, 2.5, 1, '#3a3a3a'); }
      const shy = by + bht + 16; rect(8, shy, bw - 16, 2.5, lin(0, shy, 0, shy + 2.5, ['#9a6a3a', '#5a3818']));
      for (let k = 0; k < 6; k++){ const tx = 20 + k * (bw - 40) / 5, c = ['#ffd23f', '#d8dce6', '#cd7f32'][k % 3];
        g.fillStyle = lin(tx - 4, 0, tx + 4, 0, [c, '#ffffff', c]); g.beginPath(); g.moveTo(tx - 4, shy - 10); g.lineTo(tx + 4, shy - 10); g.quadraticCurveTo(tx + 4, shy - 4, tx, shy - 3.5); g.quadraticCurveTo(tx - 4, shy - 4, tx - 4, shy - 10); g.fill();
        rect(tx - .8, shy - 3.5, 1.6, 2, c); rr(tx - 3, shy - 1.6, 6, 1.6, .5, '#3a2a1a'); }
      const dn = Math.max(3, Math.floor(bw / 50));
      for (let k = 0; k < dn; k++){ const dx = (k + .5) * bw / dn, dy = fl + 8; ell(dx, dy + 15, 14, 2, 'rgba(0,0,0,.3)'); rr(dx - 13, dy, 26, 4.5, 1, lin(0, dy, 0, dy + 4.5, ['#d8b47a', '#a87e48'])); line(dx - 11, dy + 4, dx - 11, dy + 14, '#5a5a60', 1.4); line(dx + 11, dy + 4, dx + 11, dy + 14, '#5a5a60', 1.4); rr(dx - 5, dy - 1.5, 9, 1.8, .5, '#f8f8f0'); }
      ell(bw * .85, fl - 1.5, 2.4, 2.2, lin(0, fl - 4, 0, fl, ['#ff4a4a', '#a8101a'])); line(bw * .85, fl - 3.5, bw * .85 + .6, fl - 5, '#3a2a10', .5);
    }
    const BAKE = [bakeWatch, bakeRose, bakeParade, bakeGalaxy, bakeClass];

    /* ---------- live parts of each level ---------- */
    let cheer = 0;
    function liveWatch(y0, t){
      const fl = y0 + HB - 46;
      g.strokeStyle = 'rgba(30,30,30,.8)'; g.lineWidth = .4; g.beginPath(); for (let x = 0; x <= bw; x += 4) g.lineTo(x, y0 + 18 + Math.sin(x / bw * Math.PI * 3) * 5); g.stroke();
      for (let x = 0; x < bw; x += 15){ const sy = y0 + 18 + Math.sin(x / bw * Math.PI * 3) * 5, on = .55 + .45 * Math.sin(t / 500 + x), c = ['#ffd890', '#ff9ab0', '#9fe0ff'][(x / 15 | 0) % 3];
        circ(x, sy + 1.5, 1.1, c); glow(x, sy + 1.5, 7, c, .45 * on); }
      const tvw = Math.min(170, bw * .5), tvh = Math.round(tvw * .56), tvx = bw / 2 - tvw / 2, tvy = fl - tvh - 50;
      glow(bw / 2, tvy + tvh / 2, tvw * .9, '#3a7cff', .22 + .04 * Math.sin(t / 300));
      rr(tvx - 4, tvy - 4, tvw + 8, tvh + 8, 3, '#0c0c10');
      rect(tvx, tvy, tvw, tvh, lin(0, tvy, 0, tvy + tvh, ['#2f9a46', '#1f7a36']));
      for (let x = 0; x < tvw; x += 14) rect(tvx + x, tvy, 7, tvh, 'rgba(255,255,255,.05)');
      g.strokeStyle = 'rgba(240,255,240,.8)'; g.lineWidth = .6; g.strokeRect(tvx + 4, tvy + 4, tvw - 8, tvh - 8); line(bw / 2, tvy + 4, bw / 2, tvy + tvh - 4, 'rgba(240,255,240,.8)', .6);
      g.beginPath(); g.arc(bw / 2, tvy + tvh / 2, tvh * .16, 0, 6.3); g.stroke(); g.strokeRect(tvx + 4, tvy + tvh * .3, tvw * .1, tvh * .4); g.strokeRect(tvx + tvw * .9 - 4, tvy + tvh * .3, tvw * .1, tvh * .4);
      for (let i = 0; i < 10; i++){ const xx = tvx + tvw * (.1 + ((i * .093 + Math.sin(t / 900 + i) * .05 + 1) % .8)), yy = tvy + tvh * (.18 + ((i * 37) % 64) / 100); ell(xx, yy + 1.6, 1.4, .5, 'rgba(0,0,0,.3)'); rr(xx - 1, yy - 1.5, 2, 3, .6, i % 2 ? '#d8112d' : '#f4f4f4'); }
      circ(tvx + tvw * (.3 + .4 * (Math.sin(t / 800) * .5 + .5)), tvy + tvh * (.35 + .3 * (Math.cos(t / 650) * .5 + .5)), 1, '#ffffff');
      rr(tvx + 5, tvy + 5, 26, 8, 1.5, 'rgba(8,10,30,.85)'); g.fillStyle = '#fff'; g.font = 'bold 6px Arial'; g.textAlign = 'left'; g.fillText('2 - 1', tvx + 9, tvy + 11);
      rr(tvx + tvw - 23, tvy + 5, 18, 8, 1.5, 'rgba(8,10,30,.85)'); g.fillStyle = '#ffd23f'; g.fillText("88'", tvx + tvw - 20, tvy + 11);
      g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(tvx, tvy); g.lineTo(tvx + tvw * .45, tvy); g.lineTo(tvx, tvy + tvh * .8); g.fill();
      const cx = bw / 2, cw = Math.min(160, bw * .55), cy = fl + 10, up = cheer > 0;
      ell(cx, cy + 4, cw / 2 + 10, 5, 'rgba(0,0,0,.35)');
      rr(cx - cw / 2, cy - 24, cw, 12, 4, lin(0, cy - 24, 0, cy - 12, ['#8a3c62', '#6a2a4a']));
      const nf = Math.max(3, Math.floor(cw / 26));
      for (let i = 0; i < nf; i++){ const fx2 = cx - cw / 2 + (i + .5) * cw / nf, jump = up ? Math.abs(Math.sin(t / 140 + i)) * 4 : 0;
        person(fx2, cy - 12 - jump, 1.05, ['#d8112d', '#1f3fd1', '#e0b020', '#22a060', '#e8741c', '#f4f4f4'][i % 6], SKIN[i % 5], HAIR[(i + 2) % 5], up, t + i * 90); }
      rr(cx - cw / 2, cy - 14, cw, 15, 4, lin(0, cy - 14, 0, cy + 1, ['#7a3456', '#4a1a34']));
      for (let k = 1; k < 3; k++) rect(cx - cw / 2 + k * cw / 3, cy - 13, .6, 13, 'rgba(0,0,0,.25)');
      rr(cx - cw / 2 - 8, cy - 20, 10, 22, 4, '#5a2042'); rr(cx + cw / 2 - 2, cy - 20, 10, 22, 4, '#5a2042');
      const tx = cx - 32, ty = cy + 14; ell(cx, ty + 12, 34, 2.5, 'rgba(0,0,0,.35)'); rr(tx, ty, 64, 6, 1.5, lin(0, ty, 0, ty + 6, ['#5a3a22', '#2a1a10'])); line(tx + 4, ty + 6, tx + 4, ty + 12, '#2a1a10', 1.4); line(tx + 60, ty + 6, tx + 60, ty + 12, '#2a1a10', 1.4);
      rr(tx + 4, ty - 4, 20, 4, 1, '#e8d2a0'); for (let k = 0; k < 5; k++) circ(tx + 7 + k * 3.6, ty - 2, 1, '#b8281e');
      ell(tx + 33, ty - 2, 6, 2.6, '#d8a020'); for (let k = 0; k < 4; k++) circ(tx + 30 + k * 2, ty - 3.4, 1.1, '#f0c040');
      for (const [ox, c] of [[46, '#c8102e'], [51, '#1aa3c8']]) rr(tx + ox, ty - 8, 3.4, 8, 1, lin(tx + ox, 0, tx + ox + 3.4, 0, [c, '#ffffff', c]));
      const dx = bw * .16, dy = fl + 26, wag = Math.sin(t / 90) * 4; ell(dx + 7, dy + 6, 9, 1.6, 'rgba(0,0,0,.3)');
      ell(dx + 7, dy + 2, 8, 3.4, lin(0, dy - 1, 0, dy + 5, ['#c48a48', '#8a5a2a'])); circ(dx + 15, dy - 1, 3.2, '#c48a48'); ell(dx + 14, dy - 3, 1.4, 2.4, '#7a4a1a', .4); circ(dx + 17, dy - 1.5, .5, '#111'); circ(dx + 18.2, dy, .7, '#222');
      line(dx - 1, dy + 1, dx - 5, dy - 1 + wag * .4, '#c48a48', 1.4);
    }
    function liveRose(y0, t){
      for (let i = 0; i < 30; i++){ const r = rnd(i * 7 + 3), x = ((r() * bw + t / (30 + i)) % (bw + 10)) - 5, y = y0 + ((r() * HB + t / (20 + i % 7)) % HB);
        ell(x, y, 1.6, .8, i % 3 ? '#c8102e' : '#ff7aa8', t / 300 + i); }
      const cx = bw / 2, cy = y0 + HB * .76, rx = Math.min(bw * .46, 170), ry = HB * .2;
      for (let i = 0; i < 14; i++){ const r = rnd(i + Math.floor(t / 300) * 31), a = r() * 6.28, d = .7 + r() * .22; glow(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 3, '#ffffff', .9); }
      rect(0, y0 + HB * .45, bw, HB * .25, lin(0, y0 + HB * .45, 0, y0 + HB * .7, ['rgba(255,170,120,0)', 'rgba(255,170,120,.12)']));
    }
    function liveParade(y0, t){
      const st = Math.min(bw * .4, 130), sx = bw / 2 - st / 2;
      for (const side of [0, 1]){ const cx = side ? sx + st - 4 : sx + 4;
        for (let y = y0 + 6; y < y0 + HB; y += 7){ const i = (y - y0) / 7 | 0, w = Math.sin(t / 200 + i);
          person(cx + (side ? -1 : 1) * (i % 2) * 3, y + 6, .55, ['#d8112d', '#e0b020', '#1f3fd1', '#f4f4f4', '#22a060'][i % 5], SKIN[i % 5], HAIR[i % 5], i % 3 === 0, t + i * 50);
          if (i % 4 === 0){ const fx2 = cx + (side ? -6 : 6), d = side ? -1 : 1; line(fx2, y - 6, fx2, y + 4, '#ccc', .5); g.fillStyle = ['#d8112d', '#e0b020', '#1aa3c8'][i % 3];
            g.beginPath(); g.moveTo(fx2, y - 6); g.quadraticCurveTo(fx2 + d * 4, y - 5 + w, fx2 + d * 8, y - 6 + w * 1.5); g.lineTo(fx2 + d * 8, y - 2 + w * 1.5); g.quadraticCurveTo(fx2 + d * 4, y - 1 + w, fx2, y - 2); g.fill(); } } }
      const busY = y0 + HB * .55 + Math.sin(t / 700) * 1.5, bwid = Math.min(st - 20, 62);
      ell(bw / 2, busY + 44, bwid / 2 + 4, 4, 'rgba(0,0,0,.4)');
      rr(bw / 2 - bwid / 2, busY, bwid, 42, 5, lin(bw / 2 - bwid / 2, 0, bw / 2 + bwid / 2, 0, ['#8a0a1a', '#d8112d', '#8a0a1a']));
      rr(bw / 2 - bwid / 2 + 3, busY + 3, bwid - 6, 36, 3, '#5a0a16');
      for (let i = 0; i < 4; i++) person(bw / 2 - bwid / 2 + 10 + i * (bwid - 20) / 3, busY + 30, .95, '#e0b020', SKIN[i], HAIR[i], true, t + i * 70, [7, 10, 9, 4][i]);
      const tx = bw / 2, ty = busY + 12; glow(tx, ty, 22, '#ffd860', .5 + .25 * Math.sin(t / 200));
      g.fillStyle = lin(tx - 5, 0, tx + 5, 0, ['#c89010', '#fff2a0', '#c89010']); g.beginPath(); g.moveTo(tx - 5, ty - 8); g.lineTo(tx + 5, ty - 8); g.quadraticCurveTo(tx + 5, ty, tx, ty + 1); g.quadraticCurveTo(tx - 5, ty, tx - 5, ty - 8); g.fill();
      g.strokeStyle = '#e0b020'; g.lineWidth = 1; g.beginPath(); g.arc(tx - 6, ty - 5, 2.4, 1.2, 4.8); g.stroke(); g.beginPath(); g.arc(tx + 6, ty - 5, 2.4, -1.6, 1.9); g.stroke();
      rect(tx - .8, ty + 1, 1.6, 3, '#c89010'); rr(tx - 4, ty + 4, 8, 2.4, .8, '#7a5a10'); circ(tx + 2, ty - 6, .8, '#ffffff');
      for (let i = 0; i < 9; i++){ const r = rnd(i * 13 + 1), x = r() * bw, y = y0 + HB - ((t / (24 + i * 3) + r() * HB) % (HB + 20)), c = NEON[i % 6];
        line(x, y + 5, x + Math.sin(t / 400 + i) * 2, y + 14, 'rgba(230,230,230,.7)', .4); ell(x, y, 3.6, 4.4, c); ell(x - 1.2, y - 1.6, 1, 1.4, 'rgba(255,255,255,.6)'); }
      for (let i = 0; i < 90; i++){ const r = rnd(i + 99), x = r() * bw + Math.sin(t / 500 + i) * 6, y = y0 + ((r() * HB + t / (14 + i % 9)) % HB);
        g.save(); g.translate(x, y); g.rotate(t / 200 + i); g.fillStyle = i % 3 ? NEON[i % 6] : '#ffffff'; g.fillRect(-1.2, -.5, 2.4, 1); g.restore(); }
    }
    function liveGalaxy(y0, t){
      const sk = (t / 2600) % 1; if (sk < .3){ const sx = bw * (1 - sk * 3), sy = y0 + 20 + sk * 180; g.strokeStyle = lin(sx, sy, sx + 30, sy - 15, ['#ffffff', 'rgba(255,255,255,0)']); g.lineWidth = 1; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 30, sy - 15); g.stroke(); glow(sx, sy, 4, '#fff', .8); }
      for (let i = 0; i < 18; i++){ const r = rnd(i * 5 + 9); glow(r() * bw, y0 + r() * HB, 3, '#ffffff', .4 + .4 * Math.sin(t / (300 + i * 40) + i)); }
      const cols = Math.max(2, Math.min(4, Math.floor(bw / 70))), rows = Math.ceil(GREATS.length / cols), pos = [];
      GREATS.forEach((L, i) => { const c = i % cols, r = Math.floor(i / cols), ph = i * 1.7;
        pos.push([bw * (c + .5) / cols + Math.sin(t / 1600 + ph) * 8 + (r % 2 ? 12 : -12), y0 + 34 + (r + .5) * (HB - 56) / rows + Math.cos(t / 1300 + ph) * 5]); });
      g.strokeStyle = 'rgba(160,210,255,.22)'; g.lineWidth = .5; g.setLineDash([2, 3]); g.beginPath(); pos.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.setLineDash([]);
      GREATS.forEach((L, i) => legend(pos[i][0], pos[i][1], L, t, i));
    }
    function liveClass(y0, t){
      const n = bw > 300 ? 3 : bw > 200 ? 2 : 1, bwid = (bw - 16 - (n - 1) * 8) / n, bht = HB * .42, by = y0 + 66;
      for (let b = 0; b < n; b++){ const bx = 8 + b * (bwid + 8);
        g.save(); g.beginPath(); g.rect(bx + 2, by + 2, bwid - 4, bht - 4); g.clip(); g.textAlign = 'left';
        if (b === Math.floor(n / 2)){ g.textAlign = 'center'; g.fillStyle = 'rgba(245,245,240,.92)'; g.font = 'italic bold 12px "Comic Sans MS", "Segoe Print", cursive'; g.fillText('A Class of Its Own', bx + bwid / 2, by + 18);
          line(bx + bwid * .2, by + 22, bx + bwid * .8, by + 22, 'rgba(245,245,240,.8)', .6);
          g.font = '9px "Comic Sans MS", cursive'; for (let k = 0; k < 5; k++){ g.fillStyle = 'rgba(255,200,210,.85)'; g.fillText('O', bx + bwid / 2 - 26 + k * 13, by + 42); g.fillStyle = 'rgba(200,225,255,.85)'; g.fillText('X', bx + bwid / 2 - 26 + k * 13, by + 60); }
          g.strokeStyle = 'rgba(255,233,168,.85)'; g.lineWidth = .6; g.beginPath(); g.moveTo(bx + bwid / 2 - 26, by + 33); g.quadraticCurveTo(bx + bwid / 2, by + 22, bx + bwid / 2 + 26, by + 32); g.stroke();
          g.fillStyle = 'rgba(255,233,168,.9)'; g.font = '8px "Comic Sans MS", cursive'; g.fillText('4 - 3 - 3', bx + bwid / 2, by + bht - 10); }
        else { const off = b === 0 ? 0 : 5; g.font = '7.5px "Comic Sans MS", "Segoe Print", cursive';
          for (let k = 0; k < 5; k++){ const [who, what] = CHALK[(off + k + Math.floor(t / 6000)) % CHALK.length]; g.fillStyle = 'rgba(250,250,245,.92)'; g.fillText(who, bx + 6, by + 12 + k * 18); g.fillStyle = 'rgba(200,235,210,.85)'; g.fillText(what, bx + 6, by + 20 + k * 18); } }
        g.restore(); }
      const ckx = bw / 2, cky = y0 + 50; circ(ckx, cky, 8, '#3a3a3a'); circ(ckx, cky, 7, '#fbfbf4'); for (let k = 0; k < 12; k++){ const a = k / 12 * 6.28; rect(ckx + Math.cos(a) * 5.6 - .3, cky + Math.sin(a) * 5.6 - .3, .6, .6, '#333'); }
      line(ckx, cky, ckx + Math.cos(t / 1000) * 5.5, cky + Math.sin(t / 1000) * 5.5, '#c8102e', .4); line(ckx, cky, ckx + Math.cos(t / 60000) * 3.5, cky + Math.sin(t / 60000) * 3.5, '#111', .9);
      for (let i = 0; i < 22; i++){ const r = rnd(i * 5 + 2), x = r() * bw, y = y0 + 40 + ((r() * 140 + t / (40 + i)) % 150); g.globalAlpha = .35; circ(x, y, .5, '#ffffff'); } g.globalAlpha = 1;
    }
    const LIVE = [liveWatch, liveRose, liveParade, liveGalaxy, liveClass];
    function gate(y, i, t){
      rect(0, y - 7, bw, 14, 'rgba(6,4,18,.82)');
      for (let x = 0; x < bw; x += 6){ rect(x, y - 7, 4, .8, NEON[(Math.floor(t / 120) + x / 6) % 6 | 0]); rect(x + 2, y + 6.2, 4, .8, NEON[(Math.floor(t / 120) + x / 6 + 3) % 6 | 0]); }
      const s = `LEVEL ${i + 1} - ${LV[i][2]}`; px(s, Math.round(bw / 2 - pxw(s, 1) / 2), y - 2.5, 1, pts > (i ? LV[i][0] : -1) ? '#ffd23f' : '#8f8aa8');
    }

    function fit(){
      const cw = canvas.clientWidth || 1280, ch = canvas.clientHeight || 720;
      BH = 200; bw = Math.round(BH * cw / ch); if (bw < 150){ bw = 150; BH = Math.round(150 * ch / cw); }
      RES = Math.max(2, Math.min(4, (ch / BH) * .8));          // a touch under screen resolution: crisp but soft
      canvas.width = Math.round(bw * RES); canvas.height = Math.round(BH * RES);
      statics = BAKE.map(fn => { const c = document.createElement('canvas'); c.width = Math.round(bw * RES); c.height = Math.round(HB * RES);
        const prev = g; g = c.getContext('2d'); g.setTransform(RES, 0, 0, RES, 0, 0); fn(); g = prev; return c; });
      scan = document.createElement('canvas'); scan.width = 2; scan.height = 3; const sc = scan.getContext('2d'); sc.fillStyle = 'rgba(0,0,0,.16)'; sc.fillRect(0, 0, 2, 1);
    }
    let pts = 0, shown = 0, anim = null, fx = null, camTop = TOPW - 200, bx = 0, spin = 0, parts = [], lvlShown = 0;
    fit();
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; ro && ro.observe(canvas);
    const r0 = rnd(Math.floor(Math.random() * 1e6));
    const SPEC = { air: 1100, ft: 900, layup: 1200, three: 1300, elite: 1500, world: 1900, one: 2000 };
    const TRAIL = { ft: '#ffffff', layup: '#3dff8b', three: '#ff9f1c', elite: '#ff3a2a', world: '#ffd23f', one: '#ffffff' };
    function draw(now){
      const dt = Math.min(50, now - last); last = now; const t = now;
      let sq = 0, ox = 0, tint = null, extraY = 0; const kind = anim && anim.kind;
      spin += dt / (anim ? 120 : 900);
      if (anim){
        const el = now - anim.t0, k = Math.min(1, el / anim.d), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, span = anim.to - anim.from;
        shown = anim.from + span * e;
        if (kind === 'air'){ extraY = -Math.sin(Math.min(1, k * 1.4) * Math.PI) * 30; ox = Math.sin(k * 25) * 3 * (1 - k); if (k > .7) sq = Math.sin((k - .7) / .3 * Math.PI) * .8; }
        else if (kind === 'layup'){ ox = Math.sin(k * Math.PI * 4) * 26 * (1 - k); sq = Math.abs(Math.cos(k * Math.PI * 4)) > .92 ? .6 : 0; }
        else if (kind === 'three') ox = Math.sin(k * Math.PI) * anim.dir * Math.min(70, bw * .28);
        else if (kind === 'elite'){ ox = Math.sin(k * Math.PI * 1.5) * anim.dir * Math.min(60, bw * .22); tint = '#ff3a2a'; }
        else if (kind === 'world' || kind === 'one'){ ox = Math.sin(k * Math.PI * 3) * 40 * (1 - k); tint = '#ffd23f'; }
        if (k < 1 && kind !== 'air' && TRAIL[kind]) for (let i = 0; i < (kind === 'world' || kind === 'one' ? 4 : kind === 'elite' ? 3 : 1); i++)
          parts.push({ x: bw / 2 + ox + (Math.random() - .5) * 6, wy: yOfPts(shown) + extraY + (Math.random() - .5) * 6, vx: (Math.random() - .5) * .6, vy: .2 + Math.random() * .4, life: kind === 'elite' ? 500 : 700,
            c: kind === 'world' || kind === 'one' ? NEON[Math.floor(Math.random() * 6)] : kind === 'elite' ? ['#ff3a2a', '#ff9f1c', '#ffd23f'][Math.floor(Math.random() * 3)] : TRAIL[kind], s: kind === 'elite' ? 2.4 : 1.4 });
        if (k >= 1 && !anim.landed){ anim.landed = true; shown = anim.to; cheer = 1400;
          const n = { air: 6, ft: 10, layup: 14, three: 20, elite: 28, world: 44, one: 50 }[kind] || 10;
          for (let i = 0; i < n; i++){ const a = i / n * 6.283; parts.push({ x: bw / 2 + bx, wy: yOfPts(anim.to), vx: Math.cos(a) * (1 + Math.random()), vy: Math.sin(a) * (1 + Math.random()), life: 700, c: kind === 'air' ? '#a8a4c0' : TRAIL[kind] || '#fff', s: 1.6 }); }
          if (kind === 'three' || kind === 'elite' || kind === 'world' || kind === 'one') fx = { kind: kind === 'three' ? 'ring' : kind, t0: now, ms: kind === 'world' || kind === 'one' ? 1600 : 900 };
          const li = levelIdx(anim.to); if (li > lvlShown){ lvlShown = li; setTimeout(() => flash('LEVEL UP', LV[li][2]), 50); fx = { kind: 'level', t0: now, ms: 1800 }; } }
        if (el >= anim.d + anim.hold){ const cb = anim.done; anim = null; cb && cb(); }
      } else shown += (pts - shown) * .15;
      cheer = Math.max(0, cheer - dt);
      bx += ((anim ? ox : Math.sin(t / 900) * 4) - bx) * .3;
      const wy = yOfPts(shown) + extraY + (anim ? 0 : Math.sin(t / 500) * 2);
      let want = wy - BH * .72; if (shown >= 450 && !anim) want = Math.min(want, HB - BH);
      want = Math.max(0, Math.min(TOPW - BH, want));
      camTop += (want - camTop) * Math.min(1, dt / (anim ? 110 : 300));
      const sy = v => v - camTop;
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05030e'; g.fillRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < NB; i++){ const y0 = sy((NB - 1 - i) * HB); if (y0 > BH || y0 + HB < 0) continue;
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(statics[i], 0, Math.round(y0 * RES));
        g.setTransform(RES, 0, 0, RES, 0, 0); LIVE[i](y0, t); }
      g.setTransform(RES, 0, 0, RES, 0, 0);
      for (let i = 1; i < NB; i++){ const y = sy((NB - i) * HB); if (y > -10 && y < BH + 10) gate(y, i, t); }
      parts = parts.filter(p => (p.life -= dt) > 0);
      g.globalCompositeOperation = 'lighter';
      for (const p of parts){ p.x += p.vx * dt / 16; p.wy += p.vy * dt / 16; g.globalAlpha = Math.min(1, p.life / 300); circ(p.x, sy(p.wy), p.s, p.c); } g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      const X = bw / 2 + bx, Y = sy(wy), R = kind === 'world' || kind === 'one' ? 8 : 7;
      if (tint){ g.globalCompositeOperation = 'lighter'; glow(X, Y, kind === 'elite' ? 26 : 34, tint, .5 + .2 * Math.sin(t / 60)); g.globalCompositeOperation = 'source-over'; }
      if (kind === 'elite' && anim && !anim.landed){ g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) ell(X + (Math.random() - .5) * 3, Y + 5 + i * 2.2 + Math.random() * 1.5, 5.5 - i * .5, 2.4, ['#ffe080', '#ffb040', '#ff6a20', '#ff3a1a', '#c81a0a'][Math.min(4, i >> 1)]); g.globalCompositeOperation = 'source-over'; }
      ell(X, Y + R + 4, R * .9, 1.8, 'rgba(0,0,0,.35)');
      ballAt(X, Y, R, spin, .5 + Math.sin(t / 1300) * .3, sq, tint);
      if (kind === 'air' && anim && anim.landed) for (let i = 0; i < 3; i++){ const a = t / 180 + i * 2.1; circ(X + Math.cos(a) * 11, Y - 10 + Math.sin(a) * 3, 1.2, '#d8d4f0'); }
      if (fx){ const k = (now - fx.t0) / fx.ms; if (k >= 1) fx = null; else {
        const rings = fx.kind === 'level' ? 4 : fx.kind === 'ring' ? 1 : 3, col = fx.kind === 'elite' ? '#ff3a2a' : fx.kind === 'ring' ? '#ff9f1c' : null;
        for (let i = 0; i < rings; i++){ const kk = (k + i / rings) % 1; g.globalAlpha = 1 - kk; g.strokeStyle = col || NEON[i % 6]; g.lineWidth = 1.4; g.beginPath(); g.ellipse(X, Y, 8 + kk * 110, 6 + kk * 70, 0, 0, 6.3); g.stroke(); }
        g.globalAlpha = 1;
        if (fx.kind === 'world' || fx.kind === 'one' || fx.kind === 'level'){ if (k < .12){ g.fillStyle = `rgba(255,255,255,${.5 * (1 - k / .12)})`; g.fillRect(0, 0, bw, BH); }
          for (let i = 0; i < 50; i++){ const rx = rnd(i + 3)(), fall = ((now - fx.t0) / 5 + rx * 300) % (BH + 20); g.save(); g.translate(rx * bw, fall - 10); g.rotate(i + now / 200); g.fillStyle = NEON[i % 6]; g.fillRect(-1.2, -.6, 2.4, 1.2); g.restore(); } } } }
      // a light retro finish: soft scanlines and a vignette
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(scan, 'repeat'); g.fillRect(0, 0, canvas.width, canvas.height);
      const v = g.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.height * .35, canvas.width / 2, canvas.height / 2, canvas.height * .95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,20,.42)'); g.fillStyle = v; g.fillRect(0, 0, canvas.width, canvas.height);
    }
    const loop = now => { if (!alive) return; draw(now); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    function flash(a, b){ if (!overlay) return; overlay.innerHTML = `<b class="w1">${a}</b><b class="w2">${b}</b>`; overlay.className = 'wc-flash on';
      setTimeout(() => { overlay.className = 'wc-flash'; overlay.innerHTML = ''; }, 1300); }
    return {
      set(p){ pts = p; if (!anim){ shown = p; lvlShown = levelIdx(p); camTop = Math.max(0, Math.min(TOPW - BH, yOfPts(p) - BH * .72)); } },
      play(from, to, kind, done){
        pts = to; const fast = reduced();
        anim = { from, to, kind, t0: performance.now(), d: fast ? 1 : SPEC[kind] || 1000, hold: fast ? 200 : kind === 'world' || kind === 'one' ? 1100 : 600, done, dir: r0() < .5 ? -1 : 1, landed: false };
        if ((kind === 'world' || kind === 'one') && !fast) setTimeout(() => flash('WORLD', 'CLASS'), anim.d * .6);
      },
      stop(){ alive = false; cancelAnimationFrame(raf); ro && ro.disconnect(); }
    };
  }
  return { make, LV, levelIdx };
})();
