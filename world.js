// Ballin points ladder: one tall, seamless world that a football climbs as your points add up.
// Bottom to top with no labels: an empty locker room, the football stadium, the upper deck,
// the Galaxy of Greats out among the stars, and deep space with a drifting space shuttle.
// Realistic gradients, light and shadow with a light retro finish (soft scanlines, vignette).
// A points scale and live tracker runs down the right side. Every answer tier animates the ball its own way.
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
  // animation intensity from settings: 0 LOW, 1 MID, 2 MAX (default)
  const FXL = () => { const v = +localStorage.getItem('ballin:fx'); return localStorage.getItem('ballin:fx') === null || isNaN(v) ? 2 : Math.max(0, Math.min(2, v)); };
  const FXK = () => [.25, .6, 1][FXL()];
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

    /* ---------- the football: leather, laces, white stripes, spinning in a spiral ---------- */
    function footballAt(x, y, r, spin, ang, sq = 0, tint = null){
      const L = r * 1.5, W = r * .92;
      g.save(); g.translate(x, y); g.rotate(ang); g.scale(1 - sq * .2, 1 + sq * .2);
      const shape = () => { g.beginPath(); g.moveTo(0, -L); g.bezierCurveTo(W * 1.25, -L * .55, W * 1.25, L * .55, 0, L); g.bezierCurveTo(-W * 1.25, L * .55, -W * 1.25, -L * .55, 0, -L); g.closePath(); };
      const body = g.createRadialGradient(-W * .35, -L * .3, r * .1, 0, 0, L); body.addColorStop(0, '#b8642c'); body.addColorStop(.55, '#8a4418'); body.addColorStop(1, '#3e1a06');
      shape(); g.fillStyle = body; g.fill();
      g.save(); shape(); g.clip();
      // seams along the long axis, turning with the spiral
      for (const off of [0, Math.PI]){ const sx = Math.sin(spin + off) * W * .55; if (Math.cos(spin + off) < -.1) continue; g.strokeStyle = 'rgba(30,10,2,.55)'; g.lineWidth = r * .05; g.beginPath(); g.moveTo(0, -L); g.quadraticCurveTo(sx * 1.6, 0, 0, L); g.stroke(); }
      // white stripes near both tips
      for (const s of [-1, 1]){ g.strokeStyle = 'rgba(250,246,236,.92)'; g.lineWidth = r * .14; g.beginPath(); g.ellipse(0, s * L * .62, W * .9, r * .12, 0, s < 0 ? 0 : Math.PI, s < 0 ? Math.PI : Math.PI * 2); g.stroke(); }
      // laces on the side facing us
      const c = Math.cos(spin), lx = Math.sin(spin) * W * .5;
      if (c > -.2){ g.globalAlpha = Math.min(1, (c + .2) * 1.6); g.strokeStyle = '#fbf6ea'; g.lineWidth = r * .09; g.lineCap = 'round';
        g.beginPath(); g.moveTo(lx, -L * .38); g.lineTo(lx, L * .38); g.stroke();
        g.lineWidth = r * .07; for (let k = -3; k <= 3; k++){ const yy = k * L * .1; g.beginPath(); g.moveTo(lx - W * .18 * Math.max(.3, c), yy); g.lineTo(lx + W * .18 * Math.max(.3, c), yy); g.stroke(); } g.globalAlpha = 1; }
      const sh = g.createLinearGradient(-W, 0, W, 0); sh.addColorStop(0, 'rgba(255,220,180,.18)'); sh.addColorStop(.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(10,0,0,.35)'); g.fillStyle = sh; g.fillRect(-W * 1.3, -L, W * 2.6, L * 2);
      if (tint){ g.globalAlpha = .26; g.fillStyle = tint; g.fillRect(-W * 1.3, -L, W * 2.6, L * 2); g.globalAlpha = 1; }
      g.restore();
      ell(-W * .35, -L * .35, W * .18, L * .2, 'rgba(255,230,200,.35)', .2);
      g.restore();
    }

    /* ---------- the whole world, baked once per size as one tall picture, so every level blends into the next ----------
       world y (0 = top):    0-300 deep space   300-560 the Galaxy of Greats   560-830 the upper deck under the night sky
                          830-1076 the stadium bowl and field   1076-1300 an empty locker room */
    const Y = { space: 0, galaxy: 300, sky: 560, roof: 640, deck: 660, suites: 800, bowl: 836, wall: 930, field: 936, fieldEnd: 1050, slab: 1076, ceil: 1088, floor: 1250 };
    function bakeWorld(){
      // the sky from deep space down to the night above the stadium, one continuous gradient
      rect(0, 0, bw, Y.slab, lin(0, 0, 0, Y.slab, ['#000004', '#02020c', '#050418', '#0b0a2e', '#16204a', '#1c2a52', '#1c2a52']));
      // stars: sparse in deep space, thicker through the galaxy, fading out over the stadium glow
      const r = rnd(77);
      for (let i = 0; i < 900; i++){ const x = r() * bw, y = r() * 700, s = r(), fade = y > 560 ? Math.max(0, 1 - (y - 560) / 140) : 1; g.globalAlpha = (.25 + s * .75) * fade;
        circ(x, y, s < .92 ? .35 : .8, s < .2 ? '#ffe9b8' : s < .4 ? '#b8d8ff' : '#ffffff'); if (s > .985) glow(x, y, 5, '#ffffff', .5 * fade); } g.globalAlpha = 1;
      // distant galaxies in deep space
      for (let i = 0; i < 4; i++){ const r2 = rnd(i * 17 + 5), x = r2() * bw, y = 20 + r2() * 240, a = r2() * 3; g.save(); g.translate(x, y); g.rotate(a); glow(0, 0, 9, '#c8b8ff', .5); g.globalAlpha = .35; ell(0, 0, 12, 3, '#9fb8ff'); g.globalAlpha = 1; circ(0, 0, 1.2, '#fff6e0'); g.restore(); }
      // the Galaxy of Greats: nebula clouds that fade at the top and bottom
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++){ const r2 = rnd(i * 3 + 1), y = Y.galaxy + 20 + r2() * 220; glow(r2() * bw, y, 40 + r2() * 60, ['#6a2cff', '#ff2e88', '#1aa3ff', '#2affb0'][i % 4], .16); }
      g.globalCompositeOperation = 'source-over';
      const px0 = bw * .84, py0 = Y.galaxy + 40; g.strokeStyle = 'rgba(255,220,170,.55)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(px0, py0, 24, 6, -.2, Math.PI, 6.2832); g.stroke();
      const pl = g.createRadialGradient(px0 - 4, py0 - 5, 2, px0, py0, 13); pl.addColorStop(0, '#ffc890'); pl.addColorStop(.7, '#d0703a'); pl.addColorStop(1, '#5a2410'); circ(px0, py0, 13, pl);
      g.beginPath(); g.ellipse(px0, py0, 24, 6, -.2, 0, Math.PI); g.stroke();
      const mn = g.createRadialGradient(bw * .1 - 2, Y.galaxy + 150, 1, bw * .1, Y.galaxy + 152, 6); mn.addColorStop(0, '#eceff6'); mn.addColorStop(1, '#5a5e70'); circ(bw * .1, Y.galaxy + 152, 6, mn);
      // the stadium's glow lighting the night sky from below
      glow(bw / 2, Y.roof + 30, Math.max(bw, 200) * .9, '#5a7ab8', .35);
      // roof rim: steel truss and banks of lights
      rect(0, Y.roof - 6, bw, 22, lin(0, Y.roof - 6, 0, Y.roof + 16, ['#2a2e3e', '#141824']));
      for (let x = 0; x < bw; x += 8){ line(x, Y.roof - 6, x + 8, Y.roof + 16, 'rgba(120,130,160,.35)', .5); line(x + 8, Y.roof - 6, x, Y.roof + 16, 'rgba(120,130,160,.35)', .5); }
      // upper deck: rows of seats climbing away from you, packed with fans, aisles and railings
      for (let y = Y.deck; y < Y.suites; y += 3.2){ const k = (y - Y.deck) / (Y.suites - Y.deck); rect(0, y, bw, 1.6, `rgba(${30 + k * 20},${24 + k * 14},${60 + k * 20},1)`); rect(0, y + 1.6, bw, 1.6, `rgba(${18 + k * 14},${14 + k * 10},${40 + k * 14},1)`); }
      const rc = rnd(5); for (let y = Y.deck + 1; y < Y.suites - 1; y += 3.2) for (let x = 0; x < bw; x += 1.6){ if (rc() < .14) continue; const k = (y - Y.deck) / (Y.suites - Y.deck);
        g.fillStyle = ['#c8102e', '#f4f4f4', '#e0b020', '#1f3fb1', '#e8741c', '#14244d', '#3a3a5a', '#2a7a3a'][Math.floor(rc() * 8)]; g.globalAlpha = .55 + k * .45; g.fillRect(x, y, 1.1, 1.3); g.fillStyle = SKIN[Math.floor(rc() * 5)]; g.fillRect(x + .1, y - .6, .9, .7); }
      g.globalAlpha = 1;
      for (let x = bw * .1; x < bw; x += bw * .2){ rect(x - 2, Y.deck, 4, Y.suites - Y.deck, lin(0, Y.deck, 0, Y.suites, ['#2a2840', '#4a4860'])); for (let y = Y.deck; y < Y.suites; y += 3.2) rect(x - 2, y, 4, .5, 'rgba(255,255,255,.12)'); }
      rect(0, Y.deck + 46, bw, 1, 'rgba(200,210,230,.5)'); rect(0, Y.deck + 96, bw, 1, 'rgba(200,210,230,.5)');
      // luxury suites
      rect(0, Y.suites, bw, 32, lin(0, Y.suites, 0, Y.suites + 32, ['#1a1e2e', '#0e1220']));
      for (let x = 4; x < bw - 4; x += 22){ rect(x, Y.suites + 6, 19, 16, lin(0, Y.suites + 6, 0, Y.suites + 22, ['#ffe6b0', '#c89a60'])); const r3 = rnd(x | 0); for (let k = 0; k < 3; k++) if (r3() < .7){ const sx = x + 3 + k * 6; circ(sx, Y.suites + 14, 1.4, '#2a1a10'); rect(sx - 1.6, Y.suites + 15, 3.2, 7, '#2a1a10'); }
        rect(x, Y.suites + 6, 19, 1, 'rgba(255,255,255,.5)'); }
      // lower bowl, closer and brighter
      for (let y = Y.bowl; y < Y.wall; y += 4){ rect(0, y, bw, 2, '#2a2448'); rect(0, y + 2, bw, 2, '#1c1834'); }
      for (let y = Y.bowl + 1; y < Y.wall - 1; y += 4) for (let x = 0; x < bw; x += 2.2){ if (rc() < .1) continue;
        g.fillStyle = ['#c8102e', '#f4f4f4', '#e0b020', '#1f3fb1', '#e8741c', '#14244d', '#2a7a3a'][Math.floor(rc() * 7)]; g.fillRect(x, y, 1.6, 1.8); g.fillStyle = SKIN[Math.floor(rc() * 5)]; circ(x + .8, y - .5, .7, g.fillStyle); }
      for (let x = bw * .2; x < bw; x += bw * .3) rect(x - 2, Y.bowl, 4, Y.wall - Y.bowl, '#3a3656');
      rect(0, Y.wall - 3, bw, 6, '#0a0a14');
      // the field from the stands: a green trapezoid narrowing away toward their end zone
      const top = Y.field, bot = Y.fieldEnd, wT = bw * .62, wB = bw * 1.15, xL = y => bw / 2 - (wT + (wB - wT) * (y - top) / (bot - top)) / 2, xR = y => bw - xL(y);
      g.fillStyle = '#20502a'; g.fillRect(0, top, bw, bot - top);
      const yl = f => top + (bot - top) * Math.pow(f, 1.35);
      for (let i = 0; i < 12; i++){ const y1 = yl(i / 12), y2 = yl((i + 1) / 12); g.fillStyle = i === 0 ? '#1a3a8a' : i === 11 ? '#a8102a' : i % 2 ? '#2d8a3e' : '#34984a'; g.beginPath(); g.moveTo(xL(y1), y1); g.lineTo(xR(y1), y1); g.lineTo(xR(y2), y2); g.lineTo(xL(y2), y2); g.fill(); }
      for (let i = 1; i < 12; i++){ const y = yl(i / 12); line(xL(y), y, xR(y), y, 'rgba(255,255,255,.85)', .4 + i * .05); }
      line(xL(top), top, xL(bot), bot, '#ffffff', .8); line(xR(top), top, xR(bot), bot, '#ffffff', .8);
      g.fillStyle = 'rgba(255,255,255,.8)'; g.font = 'bold 5px Arial'; g.textAlign = 'center'; [10, 20, 30, 40, 50, 40, 30, 20, 10].forEach((n, i) => { const y = yl((i + 2) / 12) - 1; g.font = `bold ${3 + i * .5}px Arial`; g.fillText(String(n), xL(y) + 8 + i, y); g.fillText(String(n), xR(y) - 8 - i, y); });
      // far goal post
      const gy = top - 1; line(bw / 2, gy, bw / 2, gy - 8, '#ffd23f', 1); line(bw / 2 - 9, gy - 8, bw / 2 + 9, gy - 8, '#ffd23f', 1); line(bw / 2 - 9, gy - 8, bw / 2 - 9, gy - 22, '#ffd23f', .9); line(bw / 2 + 9, gy - 8, bw / 2 + 9, gy - 22, '#ffd23f', .9);
      glow(bw / 2, (top + bot) / 2, bw * .7, '#fff6d8', .14);
      // field-level wall and the tunnel the players come out of
      rect(0, bot, bw, Y.slab - bot, lin(0, bot, 0, Y.slab, ['#1a1a24', '#0c0c14']));
      const tw2 = Math.min(60, bw * .3); g.fillStyle = '#050508'; g.beginPath(); g.moveTo(bw / 2 - tw2 / 2, Y.slab); g.lineTo(bw / 2 - tw2 / 2, bot + 12); g.quadraticCurveTo(bw / 2, bot + 2, bw / 2 + tw2 / 2, bot + 12); g.lineTo(bw / 2 + tw2 / 2, Y.slab); g.fill();
      glow(bw / 2, Y.slab - 4, tw2, '#ffd8a0', .18);
      // the concrete between the field and the locker room below it
      rect(0, Y.slab, bw, Y.ceil - Y.slab, lin(0, Y.slab, 0, Y.ceil, ['#4a4a52', '#2e2e36'])); noise(0, Y.slab, bw, Y.ceil - Y.slab, 400, '#000', .3, 21);
      // locker room: ceiling lights, lockers, a whiteboard, the bench, the floor
      rect(0, Y.ceil, bw, Y.floor - Y.ceil, lin(0, Y.ceil, 0, Y.floor, ['#2c3240', '#3a4252', '#30384a']));
      for (let x = bw * .15; x < bw; x += bw * .35){ rr(x - 14, Y.ceil + 2, 28, 3, 1, '#f4f8ff'); glow(x, Y.ceil + 8, 50, '#e8f0ff', .35); }
      const lw = 18, n = Math.floor((bw - 12) / lw), lx0 = (bw - n * lw) / 2, lt = Y.ceil + 34, lb = Y.floor - 18;
      for (let i = 0; i < n; i++){ const x = lx0 + i * lw;
        rect(x, lt, lw - 1, lb - lt, lin(x, 0, x + lw, 0, ['#5a2a2a', '#7a3434', '#5a2a2a'])); rect(x, lt, lw - 1, 1, 'rgba(255,255,255,.2)');
        rect(x + 2, lt + 4, lw - 5, 22, 'rgba(0,0,0,.35)');   // open cubby
        if (i % 2 === 0){ const c = ['#c8102e', '#f4f4f4', '#1f3fb1', '#e0b020'][(i / 2) % 4]; rr(x + 4, lt + 30, lw - 9, 26, 2, lin(x, 0, x + lw, 0, [c, c, 'rgba(0,0,0,.3)']));
          g.fillStyle = c === '#f4f4f4' || c === '#e0b020' ? '#14244d' : '#ffffff'; g.font = 'bold 8px Arial'; g.textAlign = 'center'; g.fillText(String([12, 87, 24, 3, 55, 10, 99, 7, 33, 21][(i / 2) % 10]), x + lw / 2 - .5, lt + 47); }
        else { for (let k = 0; k < 6; k++) rect(x + 4, lt + 32 + k * 4, lw - 9, 1.4, 'rgba(0,0,0,.35)'); }
        const hc = ['#c8102e', '#14244d', '#e0b020'][i % 3]; ell(x + lw / 2 - .5, lt + 18, 6, 5, hc); rect(x + lw / 2 + 2, lt + 18, 4, 1.2, '#cfcfcf'); ell(x + lw / 2 - 2, lt + 16, 2, 1.5, 'rgba(255,255,255,.35)');
        rr(x + lw / 2 - 4, lb - 18, 7, 3, .8, '#c8c0a0'); }
      // whiteboard with a play drawn on it
      const wbw = Math.min(70, bw * .3), wbx = bw / 2 - wbw / 2, wby = Y.ceil + 8; rr(wbx - 2, wby - 2, wbw + 4, 26, 1, '#9aa0aa'); rect(wbx, wby, wbw, 22, '#f8f8f4');
      g.font = 'bold 6px Arial'; for (let k = 0; k < 5; k++){ g.fillStyle = '#1f3fb1'; g.fillText('O', wbx + wbw / 2 - 16 + k * 8, wby + 9); g.fillStyle = '#c8102e'; g.fillText('X', wbx + wbw / 2 - 16 + k * 8, wby + 18); }
      g.strokeStyle = '#1f3fb1'; g.lineWidth = .5; g.beginPath(); g.moveTo(wbx + wbw / 2 + 16, wby + 7); g.quadraticCurveTo(wbx + wbw - 4, wby + 4, wbx + wbw - 6, wby + 14); g.stroke();
      // bench and floor
      rr(8, lb - 2, bw - 16, 5, 1.5, lin(0, lb - 2, 0, lb + 3, ['#c8a06a', '#8a6a3a'])); for (let x = 14; x < bw - 14; x += (bw - 28) / 4) rect(x, lb + 3, 2, 12, '#5a5a62');
      rect(0, Y.floor, bw, TOPW - Y.floor, lin(0, Y.floor, 0, TOPW, ['#3a4048', '#22262e'])); for (let x = 0; x < bw; x += 12) line(x, Y.floor, x - (x - bw / 2) * .3, TOPW, 'rgba(0,0,0,.25)', .4);
      for (let y = Y.floor + 8; y < TOPW; y += 10) rect(0, y, bw, .5, 'rgba(0,0,0,.25)');
      glow(bw / 2, Y.floor + 10, bw * .5, '#aab8d8', .12);
      rr(bw * .78, Y.floor + 14, 14, 6, 2, '#f4f4f4'); rr(bw * .8, Y.floor + 11, 10, 4, 2, '#e8e8e8');   // towels
      g.fillStyle = '#ff7a1c'; for (const cx of [bw * .14, bw * .2]){ g.beginPath(); g.moveTo(cx - 3, Y.floor + 22); g.lineTo(cx + 3, Y.floor + 22); g.lineTo(cx, Y.floor + 12); g.fill(); rect(cx - 1.6, Y.floor + 16, 3.2, 1, '#ffffff'); }
    }

    /* ---------- the parts that move ---------- */
    function live(t, top, bot){
      const on = (a, b) => b > top - 20 && a < bot + 20;
      if (on(0, 300)){   // a space shuttle drifting in orbit
        const ph = t / 9000, sx = bw / 2 + Math.sin(ph) * bw * .34, sy = 110 + Math.sin(t / 3000) * 10, dir = Math.cos(ph) >= 0 ? 1 : -1;
        g.save(); g.translate(sx, sy); g.scale(1.6 * dir, 1.6); g.rotate(-.12 + Math.sin(t / 4000) * .05);
        glow(-22, 0, 12, '#9fd8ff', .5 + .2 * Math.sin(t / 80));
        g.fillStyle = lin(0, -5, 0, 5, ['#ffffff', '#d8dce6', '#8a90a0']); g.beginPath(); g.moveTo(22, 0); g.quadraticCurveTo(20, -4.5, 12, -4.5); g.lineTo(-18, -4.5); g.lineTo(-18, 4.5); g.lineTo(12, 4.5); g.quadraticCurveTo(20, 4.5, 22, 0); g.fill();
        g.fillStyle = '#1a1a22'; g.beginPath(); g.moveTo(22, 0); g.quadraticCurveTo(21, -3, 17, -3.6); g.lineTo(17, 3.6); g.quadraticCurveTo(21, 3, 22, 0); g.fill();
        g.fillStyle = '#c8ccd6'; g.beginPath(); g.moveTo(4, 4); g.lineTo(-14, 14); g.lineTo(-18, 14); g.lineTo(-16, 4); g.fill(); g.beginPath(); g.moveTo(-10, -4.5); g.lineTo(-18, -13); g.lineTo(-20, -13); g.lineTo(-18, -4.5); g.fill();
        rect(14, -2.4, 3, 1.4, '#2a3040'); rect(9, -2.4, 3, 1.4, '#2a3040'); rect(-18, -1, 6, .6, '#c8102e');
        for (const yy of [-2.5, 0, 2.5]) circ(-19, yy, 1.2, '#3a3a44');
        g.restore();
        for (let i = 0; i < 10; i++){ const r = rnd(i * 41 + 7); glow(r() * bw, r() * 290, 2.5, '#ffffff', .3 + .4 * Math.sin(t / (400 + i * 60) + i)); }
      }
      if (on(300, 560)){
        const sk = (t / 2600) % 1; if (sk < .3){ const sx = bw * (1 - sk * 3), sy = Y.galaxy + 20 + sk * 180; g.strokeStyle = lin(sx, sy, sx + 30, sy - 15, ['#ffffff', 'rgba(255,255,255,0)']); g.lineWidth = 1; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 30, sy - 15); g.stroke(); glow(sx, sy, 4, '#fff', .8); }
        const cols = Math.max(2, Math.min(4, Math.floor(bw / 70))), rows = Math.ceil(GREATS.length / cols), pos = [];
        GREATS.forEach((L, i) => { const c = i % cols, r = Math.floor(i / cols), ph = i * 1.7;
          pos.push([bw * (c + .5) / cols + Math.sin(t / 1600 + ph) * 8 + (r % 2 ? 12 : -12), Y.galaxy + 30 + (r + .5) * 200 / rows + Math.cos(t / 1300 + ph) * 5]); });
        g.globalAlpha = .32;   // the greats are faded, like ghosts among the stars
        g.strokeStyle = 'rgba(160,210,255,.2)'; g.lineWidth = .5; g.setLineDash([2, 3]); g.beginPath(); pos.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.setLineDash([]);
        GREATS.forEach((L, i) => legend(pos[i][0], pos[i][1], L, t, i));
        g.globalAlpha = 1;
      }
      if (on(Y.roof - 10, Y.wall + 10)){
        for (let x = 6; x < bw; x += 18){ const c = .6 + .4 * Math.sin(t / 700 + x); rr(x, Y.roof + 2, 12, 5, 1, '#fffbe8'); g.globalCompositeOperation = 'lighter'; glow(x + 6, Y.roof + 6, 26, '#fff4d0', .28 * c); g.globalCompositeOperation = 'source-over'; }
        for (let i = 0; i < 16; i++){ const r = rnd(i + Math.floor(t / 250) * 31); glow(r() * bw, Y.deck + r() * (Y.wall - Y.deck), 2.6, '#ffffff', .9); }   // camera flashes
        for (let x = 0; x < bw; x += 5) rect(x, Y.suites + 29, 4, 2, NEON[(Math.floor(t / 140) + x / 5) % 6 | 0]);   // LED ribbon
        for (let x = 0; x < bw; x += 5) rect(x + 1, Y.wall - 2, 4, 2, NEON[(Math.floor(t / 140) + x / 5 + 3) % 6 | 0]);
        for (let i = 0; i < 5; i++){ const fx2 = bw * (i + .5) / 5, fy = Y.deck + 20 + (i % 2) * 70, w = Math.sin(t / 220 + i); line(fx2, fy, fx2, fy + 10, '#ccc', .4);
          g.fillStyle = ['#c8102e', '#e0b020', '#1f3fb1', '#f4f4f4', '#2a7a3a'][i]; g.beginPath(); g.moveTo(fx2, fy); g.quadraticCurveTo(fx2 + 4, fy + w, fx2 + 9, fy + w * 1.4); g.lineTo(fx2 + 9, fy + 4 + w * 1.4); g.quadraticCurveTo(fx2 + 4, fy + 4 + w, fx2, fy + 4); g.fill(); }
      }
      if (on(Y.field, Y.fieldEnd)){   // two teams lined up on the field, shuffling
        const top2 = Y.field, bot2 = Y.fieldEnd, yl = f => top2 + (bot2 - top2) * Math.pow(f, 1.35), ys = yl(.55), sc = .35 + .5 * .55;
        for (let i = 0; i < 11; i++){ const x = bw / 2 + (i - 5) * bw * .045 * (1 + .55), j = Math.sin(t / 300 + i) * .6;
          person(x + j, ys - 2, sc, '#c8102e', SKIN[i % 5], '#111', false, t + i * 40); person(x - j, ys + 5, sc, '#f4f4f4', SKIN[(i + 2) % 5], '#111', false, t + i * 60); }
      }
      if (on(Y.ceil, TOPW)){ const fl2 = .9 + .1 * Math.sin(t / 37) * (Math.sin(t / 1900) > .96 ? 1 : 0); g.fillStyle = `rgba(0,0,0,${(1 - fl2) * 2})`; g.fillRect(0, Y.ceil, bw, TOPW - Y.ceil);
        const ckx = bw * .88, cky = Y.ceil + 18; circ(ckx, cky, 6, '#222'); circ(ckx, cky, 5.2, '#fbfbf4'); line(ckx, cky, ckx + Math.cos(t / 1000) * 4, cky + Math.sin(t / 1000) * 4, '#c8102e', .35); line(ckx, cky, ckx, cky - 3, '#111', .7); }
    }

    // points → world y: the locker room floor at 0, the field at 150, top of the suites at 250, above the upper deck at 350, top of the galaxy at 450, deep space beyond
    const PY = [[0, 1262], [150, 1040], [250, 818], [350, 600], [450, 320], [700, 70]];
    const yOf = p => { p = Math.max(0, Math.min(700, p)); for (let i = 1; i < PY.length; i++) if (p <= PY[i][0]){ const [a, ya] = PY[i - 1], [b, yb] = PY[i]; return ya + (yb - ya) * (p - a) / (b - a); } return PY[PY.length - 1][1]; };

    // the points scale and tracker down the right side, scrolling with the world
    const host = canvas.parentNode, gauge = document.createElement('div');
    gauge.className = 'pgauge'; gauge.setAttribute('aria-hidden', 'true');
    const CAPS = { 100: 'first down', 200: 'red zone', 300: 'touchdown', 400: 'hall of fame', 500: 'legend status', 600: 'out of this world' };
    gauge.innerHTML = `<div class="pg-rail"></div><div class="pg-strip">${Array.from({ length: 15 }, (_, i) => i * 50).map(p => `<i class="pg-tick${p % 100 ? ' half' : ''}" data-p="${p}"><b>${p} pts</b></i>${CAPS[p] ? `<em class="pg-cap" data-p="${p}">${CAPS[p]}</em>` : ''}`).join('')}<span class="pg-now"></span></div>`;
    host && host.appendChild(gauge);
    const tag = document.createElement('div'); tag.className = 'btag'; tag.hidden = true; host && host.appendChild(tag);   // your answer rides along under the ball
    const strip = gauge.querySelector('.pg-strip'), now = gauge.querySelector('.pg-now');
    let K = 1;
    const place = () => strip.querySelectorAll('[data-p]').forEach(el => { el.style.top = (yOf(+el.dataset.p) * K) + 'px'; });

    let world = null;
    function fit(){
      const cw = canvas.clientWidth || 1280, ch = canvas.clientHeight || 720;
      BH = 200; bw = Math.round(BH * cw / ch); if (bw < 150){ bw = 150; BH = Math.round(150 * ch / cw); }
      RES = Math.max(1.6, Math.min(3, (ch / BH) * .8));
      canvas.width = Math.round(bw * RES); canvas.height = Math.round(BH * RES);
      world = document.createElement('canvas'); world.width = Math.round(bw * RES); world.height = Math.round(TOPW * RES);
      const prev = g; g = world.getContext('2d'); g.setTransform(RES, 0, 0, RES, 0, 0); bakeWorld(); g = prev;
      scan = document.createElement('canvas'); scan.width = 2; scan.height = 3; const sc = scan.getContext('2d'); sc.fillStyle = 'rgba(0,0,0,.14)'; sc.fillRect(0, 0, 2, 1);
      K = ch / BH; place();
    }
    let pts = 0, shown = 0, anim = null, fx = null, camTop = TOPW - 200, bx = 0, spin = 0, parts = [];
    fit();
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; ro && ro.observe(canvas);
    const r0 = rnd(Math.floor(Math.random() * 1e6));
    const SPEC = { air: 1100, ft: 1000, layup: 1450, three: 1800, elite: 2200, world: 2700, one: 2800 };   // good answers climb slower so you can enjoy it
    const DIM = { air: 0, ft: .1, layup: .2, three: .35, elite: .88, world: .94, one: .97 };   // Elite Pull and up: near blackout with a spotlight on the ball, darker the rarer
    const TRAIL = { ft: '#efe3a6', layup: '#46b3ff', three: '#3dff8b', elite: '#ff3a2a', world: '#fff1a8', one: '#ffffff' };
    const GOLD = ['#ffd23f', '#ffffff', '#fff1a8'];
    const hist = [];
    const RIB = { layup: { c: '143,216,255', a: .85, w: 4, core: true }, elite: { c: '255,58,42', a: .9, w: 6, core: true } };   // World Class: stars only, no streak (Max)
    const rr0 = () => Math.random() - .5;
    function star(x, y, r, c, rot){ g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = c; g.beginPath();
      for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4, rad = i % 2 ? r * .38 : r; g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } g.closePath(); g.fill(); g.restore(); }
    function dust(x, wy, n, spread){ for (let i = 0; i < n; i++) parts.push({ t: 'dust', x: x + rr0() * spread, wy: wy + 6 + rr0() * 4, vx: rr0() * 1.2, vy: -Math.random() * .5, drag: .94, life: 900 + Math.random() * 500, s: 2 + Math.random() * 2.5, c: ['#8f8778', '#a89f8e', '#6f685c'][i % 3] }); }
    function bills(x, wy, n){ for (let i = 0; i < n; i++){ const d = Math.random() < .5 ? -1 : 1; parts.push({ t: 'bill', x, wy, vx: d * (.8 + Math.random() * 1.4), vy: -.4 + rr0() * .8, g: .03, drag: .985, vr: rr0() * .3, life: 1200 }); } }
    // chunky 8-bit dollar bills that fling out sideways from the 3 Pointer streak
    function cash(x, wy, n){ for (let i = 0; i < n; i++){ const d = Math.random() < .5 ? -1 : 1; parts.push({ t: 'cash', x: x + d * 6, wy, vx: d * (1.2 + Math.random() * 1.8), vy: -.6 + Math.random() * .8, g: .035, drag: .985, flip: Math.random() * 6, vf: .12 + Math.random() * .15, life: 1400 }); } }
    // what streams off the ball on the way up, per tier
    function emit(kind, x, wy, k, el){
      const R = Math.random;
      if (kind === 'air'){ if (el < 60 && !emit.air){ emit.air = true; dust(x, wy, 16, 14); } return; }
      emit.air = false;
      if (kind === 'ft'){ if (R() < .35) parts.push({ x: x + rr0() * 4, wy: wy + 8, vx: rr0() * .3, vy: .3, life: 400, c: '#efe3a6', s: 1 }); return; }
      if (kind === 'layup'){ if (R() < .5) parts.push({ t: 'streak', x: x + rr0() * 5, wy: wy + 10, vx: 0, vy: .9, life: 300, c: 'rgba(190,235,255,.8)', s: .8 }); return; }
      if (kind === 'three'){   // big cartoon streak (drawn with the ball) shedding 8-bit cash
        if (R() < .12) cash(x, wy + 20 + R() * 40, 1); return; }
      if (kind === 'elite'){ for (let i = 0; i < 3; i++) parts.push({ x: x + rr0() * 5, wy: wy + 10, vx: rr0() * 1.2, vy: .8 + R() * 1.2, life: 450, c: ['#ff3a2a', '#ff7a1a', '#ffd23f'][i], s: 2 });
        if (R() < .5) parts.push({ t: 'streak', x: x + rr0() * 10, wy: wy + 6, vx: rr0() * .3, vy: 2, life: 220, c: 'rgba(255,120,90,.9)', s: 1 }); return; }
      if (kind === 'world'){ for (let i = 0; i < 2; i++) parts.push({ t: 'star', x: x + rr0() * 10, wy: wy + 8 + rr0() * 4, vx: rr0() * .8, vy: .3 + R() * .5, life: 900, c: GOLD[Math.floor(R() * 3)], s: 1.6 + R() * 1.8 }); return; }
      if (kind === 'one'){ if (R() < .6) parts.push({ t: 'streak', x: x + (R() < .5 ? -1 : 1) * (10 + R() * 8), wy: wy + 10 + R() * 30, vx: 0, vy: 2.6, life: 220, c: `hsla(${R() * 360},100%,72%,.9)`, s: 1.2 }); }
    }
    // what bursts out where the ball lands, per tier
    // keep only part of the newly added particles at LOW / MID intensity
    function thin(n0){ const k = FXK(); if (k >= 1) return; const add = parts.splice(n0); for (const p of add) if (Math.random() < k) parts.push(p); }
    function land(kind, x, wy){
      const R = Math.random;
      if (kind === 'air'){ dust(x, wy, 22, 18); return; }
      const n = { ft: 8, layup: 12, three: 16, elite: 18, world: 34, one: 60 }[kind] || 8;
      for (let i = 0; i < n; i++){ const a = i / n * 6.283, v = 1 + R() * (kind === 'one' ? 2.6 : 1.4);
        parts.push({ t: kind === 'world' || (kind === 'one' && i % 2) ? 'star' : 'dot', x, wy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: .97, life: 800,
          c: kind === 'one' ? NEON[i % 6] : kind === 'world' ? GOLD[i % 3] : { ft: '#efe3a6', layup: '#8fd8ff', three: '#3dff8b', elite: '#ff3a2a' }[kind], s: kind === 'world' || kind === 'one' ? 2.4 : 1.6 }); }
      if (kind === 'three') cash(x, wy, 14);
      if (kind === 'one') bills(x, wy, 12);
    }
    let lastX = 0, lastY = 0, ang = 0;
    function draw(nowT){
      const dt = Math.min(50, nowT - last); last = nowT; const t = nowT;
      let sq = 0, ox = 0, tint = null, extraY = 0, dimA = 0; const kind = anim && anim.kind;
      spin += dt / (anim ? 70 : 600);
      if (anim){
        const el = nowT - anim.t0, k = Math.min(1, el / anim.d), e = kind === 'elite' || kind === 'world' || kind === 'one' ? 1 - Math.pow(1 - Math.pow(k, 2.2), 1.6) : k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, span = anim.to - anim.from;
        shown = anim.from + span * e;
        if (kind === 'air'){ extraY = -Math.sin(Math.min(1, k * 1.4) * Math.PI) * 30; ox = Math.sin(k * 25) * 3 * (1 - k); if (k > .7) sq = Math.sin((k - .7) / .3 * Math.PI) * .8; }
        else if (kind === 'layup'){ ox = Math.sin(k * Math.PI * 4) * 5 * (1 - k); extraY = -Math.sin(k * Math.PI) * 10; }
        else if (kind === 'three'){ ox = 0; extraY = -Math.sin(k * Math.PI) * 16; }
        else if (kind === 'elite'){ ox = Math.sin(k * Math.PI * 2) * anim.dir * Math.min(8, bw * .03); extraY = -Math.sin(k * Math.PI) * 22; tint = '#ff3a2a'; }
        else if (kind === 'world'){ ox = Math.sin(k * Math.PI * 4) * 5 * (1 - k); extraY = -Math.sin(k * Math.PI) * 30; tint = '#ffd23f'; }
        else if (kind === 'one'){ ox = 0; extraY = -Math.sin(k * Math.PI) * 30; tint = '#ffffff'; }   // straight up, rocket style
        else if (kind === 'ft') extraY = -Math.sin(k * Math.PI) * 6;
        // the better the answer, the darker the world gets on the way up; it lifts once the ball lands
        dimA = (DIM[kind] || 0) * (k < 1 ? Math.min(1, k / (DIM[kind] >= .85 ? .45 : .85)) : Math.max(0, 1 - (el - anim.d) / 450));
        if (k < 1){ const n0 = parts.length; emit(kind, bw / 2 + ox, yOf(shown) + extraY, k, el); thin(n0); }
        if (k >= 1 && !anim.landed){ anim.landed = true; shown = anim.to;
          const bl = { three: 0, elite: 1, world: 2, one: 3 }[kind]; if (bl !== undefined && window.BallinAudio && BallinAudio.boom) BallinAudio.boom(bl);
          { const n0 = parts.length; land(kind, bw / 2 + bx, yOf(anim.to)); thin(n0); }
          if (kind === 'three' || kind === 'elite' || kind === 'world' || kind === 'one') fx = { kind: kind === 'three' ? 'ring' : kind, t0: nowT, ms: kind === 'world' || kind === 'one' ? 1600 : 900 }; }
        if (el >= anim.d + anim.hold){ const cb = anim.done; anim = null; cb && cb(); }
      } else shown += (pts - shown) * .15;
      bx += ((anim ? ox : Math.sin(t / 900) * 4) - bx) * .3;
      const wy = yOf(shown) + extraY + (anim ? 0 : Math.sin(t / 500) * 2);
      const want = Math.max(0, Math.min(TOPW - BH, wy - BH * .72));
      camTop += (want - camTop) * Math.min(1, dt / (anim ? 110 : 300));
      const sy = v => v - camTop;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(world, 0, Math.round(camTop * RES), canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
      g.setTransform(RES, 0, -0, RES, 0, -camTop * RES); live(t, camTop, camTop + BH);
      g.setTransform(RES, 0, 0, RES, 0, 0);
      if (dimA > 0){
        if (kind === 'elite' || kind === 'world' || kind === 'one'){   // blackout with just an illuminated circle following the ball up (no beam, per Max)
          const sx = bw / 2 + bx, sy0 = wy - camTop, rad = kind === 'one' ? 20 : kind === 'world' ? 24 : 28;
          const sp = g.createRadialGradient(sx, sy0, rad * .35, sx, sy0, rad * 1.8);
          sp.addColorStop(0, 'rgba(2,2,8,0)'); sp.addColorStop(.45, `rgba(2,2,8,${dimA * .55})`); sp.addColorStop(1, `rgba(2,2,8,${dimA})`);
          g.fillStyle = sp; g.fillRect(0, 0, bw, BH);
          const beam = kind === 'elite' ? '255,120,90' : kind === 'world' ? '255,236,170' : '255,255,255';
          g.globalCompositeOperation = 'lighter';
          g.fillStyle = `rgba(${beam},${.12 * dimA})`; g.beginPath(); g.ellipse(sx, sy0, rad * 1.1, rad * .9, 0, 0, 6.3); g.fill();
          g.globalCompositeOperation = 'source-over';
        } else { g.fillStyle = `rgba(2,2,8,${dimA})`; g.fillRect(0, 0, bw, BH); }
      }
      if (anim && !anim.landed && kind !== 'air'){   // speed lines streaking past on the way up, more for better answers
        const n = Math.round(({ ft: 4, layup: 8, three: 12, elite: 18, world: 0, one: 28 }[kind] || 0) * FXK()), col = kind === 'elite' ? '255,90,60' : kind === 'world' || kind === 'one' ? '255,226,120' : '200,230,255';
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < n; i++){ const r = rnd(i * 13 + 5), x = r() * bw, len = 10 + r() * 30, sp = .25 + r() * .35, y = ((t * sp / 4 + r() * BH * 2) % (BH + len)) - len;
          g.strokeStyle = `rgba(${col},${.18 + r() * .3})`; g.lineWidth = .6 + r() * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + len); g.stroke(); }
        g.globalCompositeOperation = 'source-over'; }
      parts = parts.filter(p => (p.life -= dt) > 0);
      g.globalCompositeOperation = 'lighter';
      for (const p of parts){ p.x += p.vx * dt / 16; p.wy += p.vy * dt / 16; if (p.g) p.vy += p.g * dt / 16; if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; }
        const a = Math.min(1, p.life / 300), Y = sy(p.wy); g.globalAlpha = a;
        if (p.t === 'dust'){ g.globalCompositeOperation = 'source-over'; g.globalAlpha = a * .55; p.s += .045 * dt / 16; circ(p.x, Y, p.s, p.c); g.globalCompositeOperation = 'lighter'; }
        else if (p.t === 'star') star(p.x, Y, p.s, p.c, (p.rot = (p.rot || 0) + .08));
        else if (p.t === 'bill'){ g.globalCompositeOperation = 'source-over'; p.rot = (p.rot || 0) + p.vr; g.save(); g.translate(p.x, Y); g.rotate(p.rot); g.scale(1, Math.cos(p.rot * 2.3)); g.fillStyle = '#2f9e4a'; g.fillRect(-4, -2, 8, 4); g.fillStyle = '#bff5c8'; g.fillRect(-3, -1.2, 6, 2.4); g.fillStyle = '#1d6b30'; g.fillRect(-1, -1.2, 2, 2.4); g.restore(); g.globalCompositeOperation = 'lighter'; }
        else if (p.t === 'cash'){ g.globalCompositeOperation = 'source-over'; p.flip += p.vf; const sx2 = Math.cos(p.flip), px = 1.7, W = 12, H = 6;
          g.save(); g.translate(Math.round(p.x), Math.round(Y)); g.scale(Math.abs(sx2) < .2 ? .2 : sx2, 1);
          const BILL = ['xxxxxxxxxxxx','x.o......o.x','x...$$$$...x','x...$$$$...x','x.o......o.x','xxxxxxxxxxxx'];
          for (let r = 0; r < H; r++) for (let c = 0; c < W; c++){ const ch = BILL[r][c]; g.fillStyle = ch === 'x' ? '#0f4a1f' : ch === '$' ? '#eaffd0' : ch === 'o' ? '#9be8a8' : '#3fbf5c'; g.fillRect((c - W / 2) * px, (r - H / 2) * px, px + .05, px + .05); }
          g.restore(); g.globalCompositeOperation = 'lighter'; }
        else if (p.t === 'streak'){ g.strokeStyle = p.c; g.lineWidth = p.s; g.beginPath(); g.moveTo(p.x, Y); g.lineTo(p.x - p.vx * 4, Y - p.vy * 4); g.stroke(); }
        else circ(p.x, Y, p.s, p.c); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      // the football: nose points where it is going, idle it hovers at a tilt
      const X = bw / 2 + bx, Yb = sy(wy), R = kind === 'world' || kind === 'one' ? 7.5 : 6.5;
      if (anim && !anim.landed){ hist.push([X, wy]); if (hist.length > 46) hist.shift(); } else if (hist.length) hist.splice(0, Math.max(1, hist.length >> 3));
      if (hist.length > 2 && RIB[kind]){   // the trail ribbon behind the ball
        const rb = RIB[kind]; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        for (let i = 1; i < hist.length; i++){ const f = i / hist.length, [x0, y0] = hist[i - 1], [x1, y1] = hist[i];
          g.strokeStyle = rb.rainbow ? `hsla(${(t / 4 + i * 14) % 360},100%,62%,${f * .9})` : `rgba(${rb.c},${f * rb.a})`; g.lineWidth = rb.w * f + .5;
          g.beginPath(); g.moveTo(x0, sy(y0)); g.lineTo(x1, sy(y1)); g.stroke();
          if (rb.core){ g.strokeStyle = `rgba(255,255,255,${f * .6})`; g.lineWidth = rb.w * f * .35; g.beginPath(); g.moveTo(x0, sy(y0)); g.lineTo(x1, sy(y1)); g.stroke(); } }
        g.globalCompositeOperation = 'source-over'; }
      if (kind === 'three' && hist.length > 3){   // the swish: two neon-green contrails twisting around each other under the ball
        const X0 = bw / 2 + bx, Y0 = sy(wy), len = Math.min(170, hist.length * 4.5), n = 40;
        g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        const sg = g.createLinearGradient(0, Y0, 0, Y0 + len); sg.addColorStop(0, 'rgba(61,255,139,.28)'); sg.addColorStop(1, 'rgba(61,255,139,0)');
        g.fillStyle = sg; g.beginPath(); g.moveTo(X0 - 9, Y0); g.lineTo(X0 + 9, Y0); g.lineTo(X0 + 2, Y0 + len); g.lineTo(X0 - 2, Y0 + len); g.closePath(); g.fill();
        for (const ph of [0, Math.PI]){
          for (let i = 1; i < n; i++){ const f0 = (i - 1) / (n - 1), f1 = i / (n - 1);
            const P = f => [X0 + Math.sin(f * 9 - t / 90 + ph) * (9 * (1 - f) + 1.5), Y0 + 6 + f * len];
            const [x0, y0] = P(f0), [x1, y1] = P(f1), front = Math.cos(f1 * 9 - t / 90 + ph) > 0, a = (1 - f1) * (front ? 1 : .45);
            g.strokeStyle = `rgba(${front ? '200,255,220' : '61,255,139'},${a})`; g.lineWidth = (front ? 2.4 : 1.6) * (1 - f1 * .6);
            g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } }
        g.globalCompositeOperation = 'source-over';
      }
      if (kind === 'one' && hist.length > 3){   // One Of A Kind: a straight rainbow trail rocketing up behind the ball
        const X0 = bw / 2 + bx, Y0 = sy(wy), len = Math.min(260, hist.length * 7), cols = ['#ff3a5a', '#ff9a2a', '#ffe14a', '#3dff8b', '#3fa8ff', '#a24bff'], sw = 2.6;
        for (let c = 0; c < 6; c++){ const x = X0 + (c - 2.5) * sw; const gr = g.createLinearGradient(0, Y0, 0, Y0 + len);
          gr.addColorStop(0, cols[c]); gr.addColorStop(.6, cols[c] + 'aa'); gr.addColorStop(1, cols[c] + '00'); g.fillStyle = gr; g.fillRect(x - sw / 2, Y0 + 2, sw + .3, len); }
        g.globalCompositeOperation = 'lighter'; const gl = g.createLinearGradient(0, Y0, 0, Y0 + len * .7); gl.addColorStop(0, 'rgba(255,255,255,.45)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gl; g.fillRect(X0 - 2.2, Y0 + 2, 4.4, len * .7); g.globalCompositeOperation = 'source-over';
      }
      if (kind === 'ft' && anim){ const el2 = nowT - anim.t0; for (let i = 0; i < 2; i++){ const kk = ((el2 / 520) + i * .5) % 1; g.globalAlpha = (1 - kk) * .9; g.strokeStyle = '#efe3a6'; g.lineWidth = 1.4; g.beginPath(); g.arc(X, Yb, 6 + kk * 22, 0, 6.3); g.stroke(); } g.globalAlpha = 1; }
      if (kind === 'one' && anim && !anim.landed && FXL() > 0){ const sh = FXL() === 1 ? 1 : 2.2; g.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh); }
      const vx = X - lastX, vy = (wy - lastY); lastX = X; lastY = wy;
      const target = anim && !anim.landed && Math.hypot(vx, vy) > .15 ? Math.atan2(vx, -vy) : .45 + Math.sin(t / 1200) * .12;
      ang += (target - ang) * .2;
      if (tint){ g.globalCompositeOperation = 'lighter'; glow(X, Yb, kind === 'elite' ? 26 : 34, tint, .5 + .2 * Math.sin(t / 60)); g.globalCompositeOperation = 'source-over'; }
      if (kind === 'elite' && anim && !anim.landed){ g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) ell(X + (Math.random() - .5) * 3, Yb + 8 + i * 2.2 + Math.random() * 1.5, 5.5 - i * .5, 2.4, ['#ffe080', '#ffb040', '#ff6a20', '#ff3a1a', '#c81a0a'][Math.min(4, i >> 1)]); g.globalCompositeOperation = 'source-over'; }
      ell(X, Yb + R * 1.6 + 3, R * .9, 1.6, 'rgba(0,0,0,.3)');
      footballAt(X, Yb, R, spin, ang, sq, tint);
      if (kind === 'air' && anim && anim.landed) for (let i = 0; i < 3; i++){ const a = t / 180 + i * 2.1; circ(X + Math.cos(a) * 12, Yb - 12 + Math.sin(a) * 3, 1.2, '#d8d4f0'); }
      if (fx){ const k = (nowT - fx.t0) / fx.ms; if (k >= 1) fx = null; else {
        const L = FXL(), el2 = fx.kind === 'elite', wc = fx.kind === 'world';   // World Class: a small golden shockwave (Max)   // Elite Pull shockwaves toned down (Max): two smaller, fainter rings
        const rings = Math.max(1, Math.min(fx.kind === 'ring' ? 1 : el2 ? 2 : 3, L + 1)), col = el2 ? '#ff3a2a' : fx.kind === 'ring' ? '#ff9f1c' : null, golds = ['#ffd23f', '#fff1a8', '#e0a800'];
        const sx3 = el2 ? 62 : wc ? 46 : 110, sy3 = el2 ? 40 : wc ? 30 : 70, a0 = (el2 ? .55 : 1) * [.5, .75, 1][L];
        for (let i = 0; i < rings; i++){ const kk = (k + i / rings) % 1; g.globalAlpha = (1 - kk) * a0; g.strokeStyle = col || (wc ? golds[i % 3] : NEON[i % 6]); g.lineWidth = el2 ? 1.1 : 1.4; g.beginPath(); g.ellipse(X, Yb, 8 + kk * sx3, 6 + kk * sy3, 0, 0, 6.3); g.stroke(); }
        g.globalAlpha = 1;
        if (fx.kind === 'world' || fx.kind === 'one'){ if (k < .12 && L > 0){ g.fillStyle = `rgba(255,255,255,${(L === 1 ? .22 : .5) * (1 - k / .12)})`; g.fillRect(0, 0, bw, BH); }
          for (let i = 0; i < (wc ? 0 : [0, 22, 50][L]); i++){   /* no confetti stripes on World Class (Max) */ const rx = rnd(i + 3)(), fall = ((nowT - fx.t0) / 5 + rx * 300) % (BH + 20); g.save(); g.translate(rx * bw, fall - 10); g.rotate(i + nowT / 200); g.fillStyle = NEON[i % 6]; g.fillRect(-1.2, -.6, 2.4, 1.2); g.restore(); } } } }
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(scan, 'repeat'); g.fillRect(0, 0, canvas.width, canvas.height);
      const v = g.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.height * .35, canvas.width / 2, canvas.height / 2, canvas.height * .95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,20,.4)'); g.fillStyle = v; g.fillRect(0, 0, canvas.width, canvas.height);
      // the tracker follows the ball
      strip.style.transform = `translateY(${-camTop * K}px)`;
      now.style.top = (wy * K) + 'px'; now.textContent = Math.round(shown) + ' pts';
      if (!tag.hidden){ tag.style.left = (X * K) + 'px'; tag.style.top = ((Yb - R * 1.9 - 4) * K) + 'px'; }
    }
    const loop = nowT => { if (!alive) return; draw(nowT); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    function flash(a, b){ if (!overlay) return; overlay.innerHTML = `<b class="w1">${a}</b><b class="w2">${b}</b>`; overlay.className = 'wc-flash on';
      setTimeout(() => { overlay.className = 'wc-flash'; overlay.innerHTML = ''; }, 1300); }
    return {
      set(p){ pts = p; if (!anim){ shown = p; camTop = Math.max(0, Math.min(TOPW - BH, yOf(p) - BH * .72)); } },
      play(from, to, kind, done, label){
        if (label){ tag.textContent = '\u201C' + label + '\u201D'; tag.className = 'btag k-' + kind; tag.hidden = false; } else tag.hidden = true;
        pts = to; const fast = reduced(); hist.length = 0;
        anim = { from, to, kind, t0: performance.now(), d: fast ? 1 : SPEC[kind] || 1000, hold: fast ? 200 : kind === 'world' || kind === 'one' ? 1100 : 600, done, dir: r0() < .5 ? -1 : 1, landed: false };
        if ((kind === 'world' || kind === 'one') && !fast) setTimeout(() => kind === 'one' ? flash('ONE OF', 'A KIND') : flash('WORLD', 'CLASS'), anim.d * .6);
        const lvl = { ft: 0, layup: 1, three: 2, elite: 3, world: 4, one: 4 }[kind];
        if (lvl !== undefined && !fast && window.BallinAudio && BallinAudio.rise) BallinAudio.rise(anim.d * .92, lvl);
      },
      untag(){ tag.hidden = true; },
      stop(){ alive = false; cancelAnimationFrame(raf); ro && ro.disconnect(); gauge.remove(); tag.remove(); }
    };
  }
  return { make };
})();
