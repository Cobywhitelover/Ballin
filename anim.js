// Ballin 16-bit reveal scenes.
// Everything is drawn on a 320x200 buffer, then blown up with crisp pixels onto the visible canvas.
// Each scene is f(t, ms): t runs 0 → 1 over the scene's length, ms is elapsed time.
window.BallinAnim = (() => {
  const W = 320, H = 200, OL = '#140c22';
  const buf = document.createElement('canvas'); buf.width = W; buf.height = H;
  const g = buf.getContext('2d');
  const R = Math.PI / 180;
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const out = k => 1 - (1 - k) * (1 - k);
  function rnd(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function tone(hex, k){ // k>0 lighten, k<0 darken
    const n = parseInt(hex.slice(1), 16), f = k < 0 ? 0 : 255, a = Math.abs(k);
    const ch = v => Math.round(v + (f - v) * a);
    return `rgb(${ch(n >> 16)},${ch(n >> 8 & 255)},${ch(n & 255)})`;
  }
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function capsule(x0, y0, x1, y1, w, col, hl = true){
    g.lineCap = 'round';
    const st = (lw, c, ox = 0, oy = 0) => { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(x0 + ox, y0 + oy); g.lineTo(x1 + ox, y1 + oy); g.stroke(); };
    st(w + 2, OL); st(w, col);
    if (hl){ st(Math.max(1, w * .35), tone(col, -.28), w * .2, w * .2); st(Math.max(1, w * .3), tone(col, .3), -w * .18, -w * .18); }
  }
  function disc(x, y, r, col, hl = true){
    g.fillStyle = OL; g.beginPath(); g.arc(x, y, r + 1, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    if (hl){ g.fillStyle = tone(col, -.25); g.beginPath(); g.arc(x + r * .25, y + r * .25, r * .7, 0, 7); g.fill();
      g.fillStyle = col; g.beginPath(); g.arc(x - r * .1, y - r * .1, r * .72, 0, 7); g.fill();
      g.fillStyle = tone(col, .35); g.beginPath(); g.arc(x - r * .35, y - r * .4, r * .25, 0, 7); g.fill(); }
  }
  function poly(pts, col, line = true){ g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = col; g.fill(); if (line){ g.lineWidth = 1; g.strokeStyle = OL; g.stroke(); } }
  // two-bone IK: returns [elbow, hand]
  function ik(sx, sy, tx, ty, l1, l2, bend){
    let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || .01;
    const dd = Math.min(Math.max(d, Math.abs(l1 - l2) + .01), l1 + l2 - .01);
    const a = Math.atan2(dy, dx), A = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd))));
    const e = [sx + Math.cos(a + bend * A) * l1, sy + Math.sin(a + bend * A) * l1];
    const hx = sx + dx / d * dd, hy = sy + dy / d * dd;
    return [e, [hx, hy]];
  }
  // tiny 3x5 digit font for jersey numbers
  const DIG = { 1: '010110010010111', 3: '111001111001111', 5: '111100111001111', 7: '111001010010010', 9: '111101111001111', 0: '111101101101111', 2: '111001111100111', 4: '101101111001001', 8: '111101111101111' };
  function num(str, x, y, col){ [...String(str)].forEach((d, i) => { const b = DIG[d]; if (!b) return; for (let k = 0; k < 15; k++) if (b[k] === '1') rect(x + i * 4 + k % 3, y + Math.floor(k / 3), 1, 1, col); }); }

  /* ---------- the athlete ----------
     o.x,o.y = pelvis. o.face = 1 (right) / -1 (left). o.front = facing the camera.
     limbs: angle arrays [upper, lower] in degrees (0 down, 180 up, + toward facing), or {t:[x,y], b:±1} IK targets. */
  function athlete(o){
    const s = o.s || 1, f = o.face || 1, fr = !!o.front, k = o.kit;
    const at = (x, y, a, len) => [x + Math.sin(a * R) * len * (fr ? 1 : f), y + Math.cos(a * R) * len];
    const lean = o.lean ?? 180, L = { th: 22 * s, sh: 21 * s, ua: 15 * s, fa: 14 * s, torso: 30 * s };
    const neck = at(o.x, o.y, lean, L.torso);
    const sw = fr ? 11 * s : 2 * s, hw = fr ? 6 * s : 2 * s, side = fr ? 1 : f;
    const shB = at(o.x - sw * side, o.y, lean, L.torso - 4 * s), shF = at(o.x + sw * side, o.y, lean, L.torso - 4 * s);
    const hipB = [o.x - hw * side, o.y], hipF = [o.x + hw * side, o.y];
    const limb = (base, spec, l1, l2) => spec && spec.t ? ik(base[0], base[1], spec.t[0], spec.t[1], l1, l2, spec.b * (fr ? 1 : f)) :
      (() => { const e = at(base[0], base[1], spec[0], l1); return [e, at(e[0], e[1], spec[1], l2)]; })();
    const arm = (sh, spec) => { const [e, h] = limb(sh, spec, L.ua, L.fa);
      capsule(sh[0], sh[1], e[0], e[1], 7 * s, k.sleeve ? k.jersey : k.skin);
      if (k.sleeve) capsule(sh[0], sh[1], lerp(sh[0], e[0], .45), lerp(sh[1], e[1], .45), 8 * s, k.jersey);
      capsule(e[0], e[1], h[0], h[1], 6 * s, k.under || k.skin); disc(h[0], h[1], 3 * s, k.glove || k.skin); return h; };
    const leg = (hip, spec) => { const [kn, an] = limb(hip, spec, L.th, L.sh);
      capsule(hip[0], hip[1], kn[0], kn[1], 9 * s, k.pants || k.skin); capsule(kn[0], kn[1], an[0], an[1], 7 * s, k.pants ? k.pants : k.skin);
      capsule(lerp(kn[0], an[0], k.pants ? .35 : .55), lerp(kn[1], an[1], k.pants ? .35 : .55), an[0], an[1], 7 * s, k.socks || '#f4f4f4', false);
      const toe = fr ? [an[0] + (hip === hipB ? -2 : 2) * s, an[1] + 2 * s] : [an[0] + 7 * s * f, an[1] + 1 * s];
      capsule(an[0], an[1] + s, toe[0], toe[1], 5 * s, k.shoes || '#222'); return an; };
    const hands = {};
    if (!fr) hands.b = arm(shB, o.armB || [-10, -5]);
    leg(hipB, o.legB || [-4, 0]); leg(hipF, o.legF || [4, 0]);
    if (!k.pants){ capsule(hipB[0], hipB[1], hipB[0] + Math.sin((o.legB ? o.legB[0] || 0 : 0) * R) * 12 * s * (fr ? 1 : f), hipB[1] + 12 * s, 12 * s, k.shorts);
      capsule(hipF[0], hipF[1], hipF[0] + Math.sin((o.legF ? o.legF[0] || 0 : 0) * R) * 12 * s * (fr ? 1 : f), hipF[1] + 12 * s, 12 * s, k.shorts); }
    // torso
    const pw = fr ? 9 * s : 7 * s, tw = fr ? 13 * s : 8 * s;
    const perp = [Math.cos(lean * R), -Math.sin(lean * R) * (fr ? 1 : f)];
    const top = at(o.x, o.y, lean, L.torso - 2 * s);
    const T = [[o.x - perp[0] * pw, o.y - perp[1] * pw], [top[0] - perp[0] * tw, top[1] - perp[1] * tw], [top[0] + perp[0] * tw, top[1] + perp[1] * tw], [o.x + perp[0] * pw, o.y + perp[1] * pw]];
    poly([[T[0][0], T[0][1] + 2 * s], ...T.slice(1, 3), [T[3][0], T[3][1] + 2 * s]], k.jersey);
    poly([T[0], T[1], [lerp(T[1][0], T[2][0], .35), lerp(T[1][1], T[2][1], .35)], [lerp(T[0][0], T[3][0], .35), lerp(T[0][1], T[3][1], .35)]], tone(k.jersey, fr ? .12 : -.25), false);
    if (k.pin){ g.save(); g.beginPath(); T.forEach(([px_, py_], i) => i ? g.lineTo(px_, py_) : g.moveTo(px_, py_)); g.closePath(); g.clip();
      for (let i = -20; i <= 20; i += 3) rect(o.x + i * s, o.y - 40 * s, .7, 44 * s, k.pin); g.restore(); }
    if (k.trim){ capsule(T[1][0], T[1][1], T[2][0], T[2][1], 2 * s, k.trim, false); }
    if (fr && k.num) num(k.num, o.x - 3 * s, o.y - 22 * s, k.trim || '#fff');
    if (!fr && k.num) num(k.num, o.x - 2, o.y - 22 * s, k.trim || '#fff');
    // head
    const hc = at(neck[0], neck[1], lean + (o.tilt || 0), 9 * s);
    capsule(neck[0], neck[1] + 2 * s, hc[0], hc[1], 6 * s, k.skin, false);
    head(hc[0], hc[1], 7.5 * s, f, fr, k, o);
    if (fr){ hands.b = arm(shB, o.armB || [-10, -5]); }
    hands.f = arm(shF, o.armF || [10, 5]);
    return { hands, head: hc, neck, shF, shB };
  }
  function head(x, y, r, f, fr, k, o){
    g.save(); g.translate(x, y); g.scale(fr ? 1 : f, 1);
    if (k.helmet){
      disc(0, 0, r, k.skin, false);
      g.fillStyle = OL; g.beginPath(); g.arc(-r * .15, -r * .1, r * 1.32, fr ? Math.PI * .95 : Math.PI * .62, fr ? Math.PI * 2.05 : Math.PI * 2.08); g.fill();
      g.fillStyle = k.helmet; g.beginPath(); g.arc(-r * .15, -r * .1, r * 1.25, fr ? Math.PI * .97 : Math.PI * .64, fr ? Math.PI * 2.03 : Math.PI * 2.06); g.fill();
      g.fillStyle = tone(k.helmet, .4); g.fillRect(-r * .7, -r * 1.05, r * .5, r * .3);
      if (k.stripe){ g.fillStyle = k.stripe; g.fillRect(fr ? -1 : -r, -r * 1.35, fr ? 2 : r * 1.2, fr ? r * .6 : 2); }
      eyes(r, fr, o); g.strokeStyle = '#9aa3b5'; g.lineWidth = 1.2;
      if (fr){ [r * .2, r * .55].forEach(yy => { g.beginPath(); g.moveTo(-r * .8, yy); g.lineTo(r * .8, yy); g.stroke(); }); g.beginPath(); g.moveTo(0, -r * .1); g.lineTo(0, r * .7); g.stroke(); }
      else { g.beginPath(); g.moveTo(r * .5, r * .15); g.lineTo(r * 1.25, r * .15); g.moveTo(r * .5, r * .6); g.lineTo(r * 1.2, r * .6); g.moveTo(r * 1.2, -r * .3); g.lineTo(r * 1.2, r * .75); g.stroke(); }
    } else {
      disc(0, 0, r, k.skin, false);
      g.fillStyle = tone(k.skin, -.2); g.beginPath(); g.arc(fr ? 0 : -r * .2, r * .2, r * .8, 0, Math.PI); g.fill();
      if (!fr){ g.fillStyle = k.skin; g.beginPath(); g.arc(r * .95, r * .1, r * .28, 0, 7); g.fill(); g.fillStyle = tone(k.skin, -.3); g.beginPath(); g.arc(-r * .3, r * .05, r * .22, 0, 7); g.fill(); }
      else { [-1, 1].forEach(sx => { g.fillStyle = tone(k.skin, -.15); g.beginPath(); g.arc(sx * r, 0, r * .22, 0, 7); g.fill(); }); }
      g.fillStyle = k.hair || '#1b1410'; g.beginPath(); g.arc(0, 0, r * 1.02, fr ? Math.PI * 1.05 : Math.PI * .85, fr ? Math.PI * 1.95 : Math.PI * 1.88); g.closePath(); g.fill();
      if (k.cap){ g.fillStyle = OL; g.beginPath(); g.arc(0, -r * .1, r * 1.08, Math.PI, Math.PI * 2); g.fill(); g.fillStyle = k.cap; g.beginPath(); g.arc(0, -r * .1, r, Math.PI, Math.PI * 2); g.fill();
        g.fillStyle = tone(k.cap, .35); g.fillRect(-r * .5, -r * .85, r * .35, r * .25);
        const bx = k.capBack ? -1 : 1; g.fillStyle = OL; g.fillRect(bx > 0 ? r * .2 : -r * 1.8, -r * .35, r * 1.6, 2.6); g.fillStyle = k.cap; g.fillRect(bx > 0 ? r * .25 : -r * 1.75, -r * .3, r * 1.5, 1.6); }
      eyes(r, fr, o);
    }
    g.restore();
  }
  function eyes(r, fr, o){
    g.fillStyle = '#120a10';
    const closed = o.eyes === 'closed';
    if (fr){ [-1, 1].forEach(sx => closed ? g.fillRect(sx * r * .38 - 1.2, -r * .05, 2.6, 1) : g.fillRect(sx * r * .38 - .8, -r * .25, 1.8, 2));
      if (o.mouth === 'open'){ g.fillStyle = '#5a0f1a'; g.beginPath(); g.ellipse(0, r * .5, r * .3, r * .25, 0, 0, 7); g.fill(); }
      else if (o.mouth === 'frown'){ g.fillRect(-r * .3, r * .55, r * .6, 1); }
      else if (o.mouth){ g.fillRect(-r * .3, r * .45, r * .6, 1); g.fillRect(-r * .35, r * .35, 1, 1); g.fillRect(r * .3, r * .35, 1, 1); } }
    else { closed ? g.fillRect(r * .35, -r * .05, 2.4, 1) : g.fillRect(r * .45, -r * .3, 1.6, 2); g.fillRect(r * .3, r * .55, r * .4, 1); }
  }

  /* ---------- props ---------- */
  function basketball(x, y, r = 4.5, spin = 0){
    disc(x, y, r, '#e0702a');
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.strokeStyle = '#3a1606'; g.lineWidth = .9;
    g.beginPath(); g.moveTo(x - r, y + Math.sin(spin) * 1.5); g.lineTo(x + r, y - Math.sin(spin) * 1.5); g.stroke();
    g.beginPath(); g.ellipse(x + Math.cos(spin) * r * .4, y, r * .45, r, 0, 0, 7); g.stroke(); g.restore();
  }
  function baseball(x, y, r = 2.2){ disc(x, y, r, '#f4f1ea', false); rect(x - .5, y - 1, 1, 1, '#c22'); }
  function hoop(sway = 0){
    // stanchion + pad
    poly([[300, 170], [320, 170], [320, 160], [306, 150]], '#1b2f6e'); rect(306, 60, 6, 92, '#2b2b3a'); rect(306, 60, 2, 92, '#4a4a60');
    rect(292, 54, 18, 5, '#2b2b3a');
    // glass backboard edge-on
    rect(289, 24, 4, 42, 'rgba(210,235,255,.55)'); rect(289, 24, 1, 42, '#f4fbff'); rect(288, 23, 6, 1, OL); rect(288, 66, 6, 1, OL);
    rect(283, 57, 8, 3, '#3a3a48');
    // net with diamond mesh
    const top = [[262, 60], [286, 60]], bot = [[267 + sway, 80], [281 + sway, 80]];
    g.strokeStyle = 'rgba(245,245,255,.85)'; g.lineWidth = 1;
    for (let i = 0; i <= 6; i++){ const a = i / 6; g.beginPath(); g.moveTo(lerp(top[0][0], top[1][0], a), 60); g.lineTo(lerp(bot[0][0], bot[1][0], 1 - a), 80); g.stroke(); }
    for (let yy = 66; yy <= 80; yy += 5){ const k = (yy - 60) / 20; g.beginPath(); g.moveTo(lerp(262, 267 + sway, k), yy); g.lineTo(lerp(286, 281 + sway, k), yy); g.stroke(); }
    // rim
    capsule(261, 59, 287, 59, 2.4, '#ff5a1f');
  }
  function trophy(x, y, sc = 1){ // (x,y) = bottom of the base
    const s = sc;
    poly([[x - 7 * s, y], [x + 7 * s, y], [x + 5 * s, y - 7 * s], [x - 5 * s, y - 7 * s]], '#3a3f4f');
    poly([[x - 4 * s, y - 7 * s], [x + 4 * s, y - 7 * s], [x + 1.5 * s, y - 28 * s], [x - 1.5 * s, y - 28 * s]], '#c9ced9');
    poly([[x - 4 * s, y - 7 * s], [x - 1 * s, y - 7 * s], [x - .2 * s, y - 28 * s], [x - 1.5 * s, y - 28 * s]], '#eef2f8', false);
    g.save(); g.translate(x + 1 * s, y - 33 * s); g.rotate(-35 * R);
    g.fillStyle = OL; g.beginPath(); g.ellipse(0, 0, 10 * s, 6 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#d8dde8'; g.beginPath(); g.ellipse(0, 0, 9 * s, 5 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#f8fbff'; g.beginPath(); g.ellipse(-2 * s, -2 * s, 4 * s, 1.6 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#8c94a6'; g.fillRect(-3 * s, -.5, 6 * s, 1); for (let i = -2; i <= 2; i++) g.fillRect(i * 1.3 * s, -1.5, 1, 3);
    g.restore();
  }

  /* ---------- backdrops (cached per scene) ---------- */
  const cache = {};
  function crowdBand(y0, y1, seed, cols, scale = 1){
    const r = rnd(seed);
    for (let y = y0, row = 0; y < y1; y += 7 * scale, row++){
      const dark = .55 + .45 * (y - y0) / (y1 - y0);
      for (let x = (row % 2) * 4; x < W; x += 8 * scale){
        const shirt = cols[Math.floor(r() * cols.length)], skin = ['#f1c27d', '#c68642', '#8d5524', '#e0ac69', '#5c3a1e'][Math.floor(r() * 5)];
        g.globalAlpha = dark; rect(x - 3 * scale, y + 2 * scale, 6 * scale, 5 * scale, shirt); rect(x - 2 * scale, y - 1 * scale, 4 * scale, 4 * scale, skin); g.globalAlpha = 1;
      }
    }
  }
  function arenaBg(){
    if (cache.arena) return g.drawImage(cache.arena, 0, 0);
    const grd = g.createLinearGradient(0, 0, 0, 112); grd.addColorStop(0, '#05030f'); grd.addColorStop(1, '#1d1240'); g.fillStyle = grd; g.fillRect(0, 0, W, 112);
    for (let x = 10; x < W; x += 46){ rect(x, 2, 18, 4, '#d8d0ff'); rect(x + 2, 6, 14, 1, '#fffbe0'); }
    crowdBand(22, 100, 7, ['#c8102e', '#ffffff', '#1d428a', '#fdb927', '#552583', '#222222', '#c8102e']);
    rect(0, 18, W, 84, 'rgba(8,4,24,.5)');
    rect(0, 100, W, 10, '#0b0a1a'); for (let x = 0; x < W; x += 2) rect(x, 102, 1, 6, x % 6 ? '#1a1a3a' : '#2a6cff');
    // floor
    const fl = g.createLinearGradient(0, 110, 0, 200); fl.addColorStop(0, '#b2692c'); fl.addColorStop(1, '#d98c45'); g.fillStyle = fl; g.fillRect(0, 110, W, 90);
    for (let y = 112; y < 200; y += 4) rect(0, y, W, 1, 'rgba(110,55,20,.35)');
    for (let i = 0; i < 40; i++) rect((i * 53) % W, 112 + (i * 37) % 86, 14, 1, 'rgba(120,60,20,.3)');
    poly([[205, 118], [320, 118], [320, 196], [180, 196]], 'rgba(160,30,40,.55)', false);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(205, 118); g.lineTo(180, 196); g.stroke(); g.beginPath(); g.moveTo(0, 118); g.lineTo(W, 118); g.stroke();
    g.beginPath(); g.ellipse(300, 157, 165, 42, 0, Math.PI * .52, Math.PI * 1.48); g.stroke();
    for (let x = 20; x < W; x += 60) rect(x, 120, 8, 78, 'rgba(255,235,200,.08)');
    cache.arena = snap();
  }
  function stadiumBg(snowy){
    const key = 'stadium';
    if (cache[key]) return g.drawImage(cache[key], 0, 0);
    const grd = g.createLinearGradient(0, 0, 0, 110); grd.addColorStop(0, '#030616'); grd.addColorStop(1, '#14204f'); g.fillStyle = grd; g.fillRect(0, 0, W, 110);
    const r = rnd(3); for (let i = 0; i < 50; i++) rect(r() * W, r() * 40, 1, 1, '#9fb0ff');
    [[18, 8], [282, 8]].forEach(([x, y]) => { rect(x + 8, y + 18, 3, 40, '#333'); rect(x - 2, y, 24, 18, '#222'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) rect(x + i * 6, y + 2 + j * 5, 4, 3, '#fffbe0');
      g.fillStyle = 'rgba(255,250,210,.06)'; g.beginPath(); g.moveTo(x, y + 18); g.lineTo(x + 20, y + 18); g.lineTo(x < 100 ? 200 : 120, 200); g.lineTo(x < 100 ? 90 : 230, 200); g.fill(); });
    crowdBand(44, 102, 11, ['#0b1f4d', '#ff7a1f', '#ffffff', '#0b1f4d', '#c83803', '#999999']);
    rect(0, 40, W, 64, 'rgba(4,6,24,.5)');
    rect(0, 102, W, 6, '#0c3b1c');
    for (let y = 108, i = 0; y < H; y += 10, i++) rect(0, y, W, 10, i % 2 ? '#2f8f3e' : '#2a8238');
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.2;
    for (let x = -60; x < 380; x += 48){ g.beginPath(); g.moveTo(x, 108); g.lineTo(lerp(x, 160, -.45), 200); g.stroke(); }
    for (let x = -40; x < 360; x += 12) rect(lerp(x, 160, -.2), 150, 1, 3, 'rgba(255,255,255,.7)');
    cache[key] = snap();
  }
  // Night game on the South Side: upper-deck roof lined with light banks, dark green seats, black-and-silver crowd,
  // and a giant center-field scoreboard topped with pinwheels that go off after a home run.
  function ballparkBg(){
    if (cache.park) return g.drawImage(cache.park, 0, 0);
    const grd = g.createLinearGradient(0, 0, 0, 90); grd.addColorStop(0, '#02030a'); grd.addColorStop(1, '#0d1530'); g.fillStyle = grd; g.fillRect(0, 0, W, 90);
    const r = rnd(9); for (let i = 0; i < 30; i++) rect(r() * W, r() * 20, 1, 1, '#6f7cab');
    // light haze over the field
    const hz = g.createRadialGradient(160, 120, 10, 160, 120, 220); hz.addColorStop(0, 'rgba(200,215,255,.18)'); hz.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hz; g.fillRect(0, 0, W, H);
    // left and right upper decks with roof canopies and light banks
    [[0, 150, 1], [W, 290, -1]].forEach(([x0, x1, d]) => {
      const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
      poly([[x0, 26], [x1, 58], [x1, 98], [x0, 98]], '#0e2a22', false);
      for (let y = 30; y < 98; y += 5) for (let x = lo; x < hi; x += 5){ const yTop = 26 + (58 - 26) * Math.abs(x - x0) / Math.abs(x1 - x0); if (y < yTop + 2) continue;
        const c = r(); rect(x, y, 3, 3, c < .45 ? '#1a1a1a' : c < .7 ? '#e8e8e8' : c < .85 ? '#9aa0a8' : ['#f1c27d', '#8d5524', '#c68642'][Math.floor(r() * 3)]); }
      rect(lo, 60, hi - lo, 2, '#1d4a3a');
      poly([[x0, 14], [x1, 48], [x1, 52], [x0, 20]], '#1b1f2b');
      for (let i = 0; i < 9; i++){ const k = i / 8, x = lerp(x0, x1, k) - 5, y = lerp(9, 43, k); rect(x, y, 10, 6, '#2a2f3d'); for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) rect(x + 1 + a * 3, y + 1 + b * 2.5, 2, 2, '#fffbe8'); }
    });
    // bleachers + outfield wall
    for (let y = 66; y < 98; y += 4) for (let x = 120; x < 200; x += 4){ const c = r(); rect(x, y, 3, 3, c < .5 ? '#1a1a1a' : c < .8 ? '#e8e8e8' : '#9aa0a8'); }
    rect(0, 98, W, 12, '#0c3b2b'); rect(0, 98, W, 2, '#f7d046'); for (let x = 0; x < W; x += 54) rect(x, 101, 1, 9, '#082a1f');
    // field: diagonal mow pattern under the lights
    for (let y = 110, i = 0; y < H; y += 8, i++) for (let x = -16; x < W; x += 32) rect(x + (i % 2) * 16, y, 16, 8, '#2f9a43'), rect(x + ((i + 1) % 2) * 16, y, 16, 8, '#2a8a3c');
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 110, W, 90);
    g.fillStyle = '#b97a4b'; g.beginPath(); g.ellipse(70, 198, 130, 34, 0, 0, 7); g.fill();
    g.fillStyle = '#a66a3d'; g.beginPath(); g.ellipse(70, 200, 110, 24, 0, 0, 7); g.fill();
    g.strokeStyle = '#f4f4f4'; g.lineWidth = 1; g.strokeRect(40, 180, 26, 18); g.strokeRect(92, 180, 26, 18);
    poly([[72, 188], [86, 188], [86, 191], [79, 194], [72, 191]], '#f8f8f8');
    cache.park = snap();
  }
  // the center-field scoreboard: quiet before the swing, explodes after the homer
  function scoreboard(t, ms, boom){
    const x = 196, y = 22, w = 96, h = 46;
    rect(x + 10, y + h, 6, 32, '#14161e'); rect(x + w - 16, y + h, 6, 32, '#14161e');
    rect(x - 2, y - 2, w + 4, h + 4, '#05060a'); rect(x, y, w, h, '#14161e');
    // video board
    const vb = [x + 18, y + 8, w - 36, 22];
    const v = g.createLinearGradient(vb[0], 0, vb[0] + vb[2], 0);
    if (boom){ const hue = (ms / 8) % 360; v.addColorStop(0, `hsl(${hue},90%,55%)`); v.addColorStop(1, `hsl(${(hue + 120) % 360},90%,55%)`); }
    else { v.addColorStop(0, '#1d2b4f'); v.addColorStop(1, '#2c3d6b'); }
    g.fillStyle = v; g.fillRect(...vb);
    if (boom && Math.floor(ms / 120) % 2) rect(vb[0], vb[1], vb[2], vb[3], 'rgba(255,255,255,.35)');
    // bulb rows that chase when it goes off
    for (let i = 0; i < 22; i++) for (const yy of [y + 3, y + h - 6]){
      const on = boom ? ((i + Math.floor(ms / 60)) % 3 === 0) : i % 4 === 0;
      rect(x + 4 + i * 4, yy, 2, 2, on ? ['#ffd23f', '#ff4f6d', '#4fd1ff', '#ffffff'][(i + (yy > y + 10 ? 1 : 0)) % 4] : '#3a3d4a'); }
    rect(x + 4, y + 33, w - 8, 6, '#0b0c12'); for (let i = 0; i < 11; i++) rect(x + 6 + i * 8, y + 34, 5, 4, boom && (i + Math.floor(ms / 90)) % 2 ? '#ff7a1f' : '#2b2e3a');
    // pinwheels on top
    [x + 6, x + 26, x + w - 26, x + w - 6].forEach((cx, n) => {
      const cy = y - 9, spin = boom ? ms / 30 * (n % 2 ? -1 : 1) : 0;
      rect(cx - .5, cy, 1, 9, '#5a5e6e');
      for (let a = 0; a < 8; a++){ const an = spin * R * 6 + a * Math.PI / 4;
        g.strokeStyle = boom ? ['#ff4f6d', '#ffd23f', '#4fd1ff', '#ffffff'][(a + n) % 4] : '#4a4e5e'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * 8, cy + Math.sin(an) * 8); g.stroke(); }
      disc(cx, cy, 1.5, boom ? '#fff' : '#777', false);
      if (boom){ g.fillStyle = 'rgba(255,230,150,.18)'; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill(); }
    });
    if (boom){ const gl = g.createRadialGradient(x + w / 2, y + h / 2, 10, x + w / 2, y + h / 2, 90); gl.addColorStop(0, 'rgba(255,220,140,.25)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.fillRect(x - 90, y - 60, w + 180, h + 120); }
  }
  function snap(){ const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(buf, 0, 0); return c; }
  function flashes(ms, y0, y1, n = 6){ const r = rnd(Math.floor(ms / 140)); for (let i = 0; i < n; i++){ const x = r() * W, y = y0 + r() * (y1 - y0); rect(x, y, 2, 2, '#fff'); rect(x - 1, y + .5, 4, 1, 'rgba(255,255,255,.6)'); } }
  function confetti(ms, n){
    const cols = ['#ffd23f', '#ff4fa3', '#4fd1ff', '#ffffff', '#c9ced9', '#2ed47a', '#c8102e', '#1d428a'];
    for (let i = 0; i < n; i++){ const sp = .025 + (i % 7) * .006, x = (i * 47.3 + Math.sin(ms / 400 + i) * 8 + 3000) % W, y = ((i * 31.7) + ms * sp) % (H + 10) - 5;
      const w = 1 + Math.abs(Math.sin(ms / 150 + i)) * 2; rect(x, y, w, 2, cols[i % cols.length]); }
  }
  function fireworks(t, list){
    list.forEach(([a, x, y, col]) => { const k = seg(t, a, a + .25); if (k <= 0 || k >= 1) return;
      if (k < .2){ rect(x, lerp(200, y, k / .2), 1, 4, '#fff6cc'); return; }
      const kk = (k - .2) / .8;
      for (let i = 0; i < 24; i++){ const an = i / 24 * Math.PI * 2, r = out(kk) * 30; g.globalAlpha = 1 - kk;
        rect(x + Math.cos(an) * r, y + Math.sin(an) * r + kk * kk * 10, 2, 2, col); rect(x + Math.cos(an) * r * .7, y + Math.sin(an) * r * .7 + kk * kk * 8, 1, 1, '#fff'); }
      g.globalAlpha = 1; });
  }
  function vignette(col = 'rgba(0,0,0,.45)'){ const v = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 210); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, col); g.fillStyle = v; g.fillRect(0, 0, W, H); }
  const arc = (x0, y0, x1, y1, h, k) => [lerp(x0, x1, k), lerp(y0, y1, k) - h * 4 * k * (1 - k)];
  const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : { t: [lerp(a.t[0], b.t[0], k), lerp(a.t[1], b.t[1], k)], b: a.b };

  /* ---------- jump shot, shared by three scenes ---------- */
  const GROUND = 172;
  function jumper(x, t, rel, kit, ms, after){
    // phases: dribble → gather → rise & release → follow-through hold
    const gather = rel - .14, s = 1.05, base = GROUND - 43 * s;
    let p, ball = null;
    if (t < gather){
      const b = Math.abs(Math.sin(ms / 140));
      p = { x, y: base + 3, armF: [25, lerp(20, 70, b)], armB: [-20, -10], legF: [18, -10], legB: [-6, -12] };
      ball = [x + 16, lerp(base + 4, GROUND - 5, b)];
    } else if (t < rel){
      const k = ease(seg(t, gather, rel));
      p = { x, y: base + lerp(6, -8, k), armF: mix([60, 150], [168, 176], k), armB: mix([40, 155], [150, 178], k), legF: mix([28, -22], [2, -2], k), legB: mix([16, -24], [-4, -6], k) };
    } else {
      const k = seg(t, rel, rel + .12);
      p = { x, y: base + lerp(-8, 0, out(k)), armF: [165, 110], armB: [150, 175], legF: [4, -4], legB: [-4, -2] };
    }
    if (after) p = { ...p, ...after(x, base) };
    const r = athlete({ ...p, s, face: 1, kit });
    if (t >= gather && t < rel) ball = [r.hands.f[0] + 2, r.hands.f[1] - 5];
    return { r, ball };
  }
  const KITS = {
    purple: { skin: '#8d5524', jersey: '#5b2a86', shorts: '#5b2a86', trim: '#f2c14e', socks: '#f4f4f4', shoes: '#f4f4f4', num: '5' },
    red:    { skin: '#e0ac69', jersey: '#f4f4f4', shorts: '#f4f4f4', trim: '#c8102e', socks: '#f4f4f4', shoes: '#c8102e', num: '21', hair: '#5a3a1a' },
    blue:   { skin: '#c68642', jersey: '#1d4ed8', shorts: '#1d4ed8', trim: '#fdb927', socks: '#f4f4f4', shoes: '#fdb927', num: '9' },
    qb:     { skin: '#8d5524', jersey: '#0b1f4d', trim: '#ff7a1f', pants: '#f0f0f0', socks: '#0b1f4d', shoes: '#f4f4f4', helmet: '#0b1f4d', stripe: '#ff7a1f', sleeve: true, under: '#0b1f4d', num: '7' },
    bat:    { skin: '#5c3a1e', jersey: '#f4f4f4', pin: '#1a1a1a', trim: '#111111', pants: '#f4f4f4', socks: '#111111', shoes: '#111', cap: '#111111', capBack: true, sleeve: true, under: '#111111', num: '3' },
    champ:  { skin: '#f1c27d', jersey: '#0a2240', trim: '#c9ced9', pants: '#c9ced9', socks: '#0a2240', shoes: '#111', hair: '#4a3020', sleeve: true, num: '10' }
  };

  const scenes = {
    // Clock ran out: short jumper that hits nothing.
    airball(t, ms){
      arenaBg();
      const rel = .38, x = 150, sad = t > .78;
      const { r, ball } = jumper(x, t, rel, KITS.purple, ms, sad ? (x, base) => ({ armF: [30, -70], armB: [-30, 60], tilt: 25 }) : null);
      if (ball) basketball(ball[0], ball[1], 4.5, ms / 80);
      if (t >= rel){ const k = seg(t, rel, .74); const [bx, by] = arc(x + 18, 98, 252, 166, 58, k); if (k < 1) basketball(bx, by, 4.5, ms / 60); else basketball(lerp(252, 236, seg(t, .74, 1)), 166 - Math.abs(Math.sin(seg(t, .74, 1) * 6)) * 10 * (1 - seg(t, .74, 1)), 4.5, ms / 90); }
      hoop(0); vignette();
    },
    // Household Name: free throw rattles out, hands on head.
    household(t, ms){
      arenaBg();
      const rel = .4, x = 175, miss = t > .66;
      const { r, ball } = jumper(x, t, rel, KITS.red, ms, miss ? (x, base) => ({ y: base, armF: { t: [x + 4, base - 58], b: -1 }, armB: { t: [x - 3, base - 59], b: 1 }, tilt: -10 }) : null);
      if (ball) basketball(ball[0], ball[1], 4.5, ms / 80);
      if (t >= rel && t < .66){ const [bx, by] = arc(x + 16, 92, 262, 53, 34, ease(seg(t, rel, .66))); basketball(bx, by, 4.5, ms / 60); }
      else if (t >= .66){ const k = seg(t, .66, .98); const [bx, by] = arc(262, 53, 222, 167, 36, k); basketball(bx, by, 4.5, -ms / 60); }
      hoop(t > .64 && t < .72 ? Math.sin(ms / 20) : 0);
      if (t > .64 && t < .7) rect(258, 50, 8, 1, '#fff6cc');
      vignette();
    },
    // Cold Take: runs in, turns to camera, arms hugged across the chest rubbing his biceps, shivering. ("Iceman", after Cole Palmer)
    cold(t, ms){
      stadiumBg();
      const s = 1.15, run = seg(t, 0, .28), ground = 188, x = lerp(-20, 160, out(run));
      if (run < 1){
        const ph = ms / 70, a = Math.sin(ph);
        athlete({ x, y: ground - 44 * s + Math.abs(Math.cos(ph)) * -3, s, face: 1, lean: 170, kit: KITS.qb,
          legF: [35 * a, 35 * a - 40], legB: [-35 * a, -35 * a - 40], armF: [-45 * a, -45 * a + 80], armB: [45 * a, 45 * a + 80] });
      } else {
        const rub = Math.sin(ms / 55) * 14, sh = (Math.floor(ms / 45) % 2 ? 1 : -1) * (t > .32 ? 1 : 0);
        athlete({ x: 160 + sh, y: ground - 44 * s - (Math.floor(ms / 90) % 2), s, front: true, kit: KITS.qb, tilt: Math.sin(ms / 90) * 3,
          armB: [12, 95 + rub], armF: [-12, -95 + rub], legF: [-6, 0], legB: [6, 0] });
        // breath fog
        const k = (ms % 900) / 900; g.globalAlpha = .7 * (1 - k); disc(170 + k * 14, 112 - k * 8, 3 + k * 5, '#e8f7ff', false); g.globalAlpha = 1;
      }
      const f = seg(t, .25, 1);
      for (let i = 0; i < 160 * f; i++) rect((i * 41.3 + ms * .012 * (1 + i % 3) + Math.sin(ms / 500 + i) * 6) % W, (i * 23.1 + ms * .035 * (1 + i % 4)) % H, 1 + (i % 3 === 0), 1 + (i % 3 === 0), '#eefaff');
      g.fillStyle = `rgba(150,220,255,${.22 * f})`; g.fillRect(0, 0, W, H);
      const r = rnd(5); for (let i = 0; i < 40; i++){ const x0 = r() * W, h = (4 + r() * 22) * f; poly([[x0 - 4, H], [x0 + 4, H], [x0, H - h]], 'rgba(200,240,255,.85)', false); poly([[x0 - 3, 0], [x0 + 3, 0], [x0, h * .6]], 'rgba(200,240,255,.7)', false); }
      vignette('rgba(10,30,70,.55)');
    },
    // Good Pull: deep three, turns away before it lands, then "night night" (palms together by the cheek).
    goodpull(t, ms){
      arenaBg();
      const rel = .3, x = 70, turned = t > .42, sleep = t > .66;
      if (!turned){ const { ball } = jumper(x, t, rel, KITS.blue, ms); if (ball) basketball(ball[0], ball[1], 4.5, ms / 80); }
      else if (!sleep){ const k = seg(t, .42, .66), ph = ms / 110, a = Math.sin(ph) * k;
        athlete({ x: x - k * 14, y: GROUND - 43 * 1.05 - Math.abs(Math.cos(ph)) * 1.5 * k, s: 1.05, face: -1, kit: KITS.blue, legF: [20 * a, 20 * a - 15], legB: [-20 * a, -20 * a - 15], armF: [-20 * a, 10], armB: [20 * a, 10] }); }
      else { const hx = x - 14, base = GROUND - 43 * 1.05, tilt = 24 * out(seg(t, .66, .74));
        const r = athlete({ x: hx, y: base, s: 1.05, front: true, kit: KITS.blue, tilt: -tilt, eyes: 'closed', mouth: 'smile', legF: [-4, 0], legB: [4, 0],
          armF: { t: [hx + 13, base - 51], b: 1 }, armB: { t: [hx + 13, base - 55], b: -1 } }); }
      if (t >= rel){
        if (t < .62){ const [bx, by] = arc(x + 18, 96, 274, 50, 74, seg(t, rel, .62)); basketball(bx, by, 4.5, ms / 60); }
        else if (t < .72) basketball(274, lerp(52, 92, seg(t, .62, .72)), 4.5, ms / 60);
        else { const k = seg(t, .72, 1); basketball(lerp(274, 240, k), GROUND - 5 - Math.abs(Math.sin(k * 9)) * 14 * (1 - k), 4.5, -ms / 80); }
      }
      hoop(t > .62 && t < .85 ? Math.sin(ms / 35) * 2 * (1 - seg(t, .62, .85)) : 0);
      if (t > .66) flashes(ms, 24, 98, 8);
      vignette();
    },
    // Student of the Game: smooth swing, one-handed high finish, watches it fly out of the park.
    student(t, ms){
      ballparkBg();
      scoreboard(t, ms, t > .55);
      const s = 1.15, x = 80, base = 178 - 44 * s, shY = base - 26 * s;
      const cont = .36;
      let grip, batA, armB, armF, tilt = 0, lean = 172;
      if (t < .26){ const w = Math.sin(ms / 160) * 6; grip = [x - 6, shY - 6]; batA = 205 + w; }
      else if (t < .32){ const k = seg(t, .26, .32); grip = [x - 6 - 5 * k, shY - 6 + 2 * k]; batA = 212; }
      else if (t < cont){ const k = ease(seg(t, .32, cont)); grip = [lerp(x - 11, x + 6, k), lerp(shY - 4, shY + 14, k)]; batA = lerp(212, 92, k); lean = lerp(172, 165, k); }
      else if (t < .46){ const k = out(seg(t, cont, .46)); grip = [lerp(x + 6, x - 2, k), lerp(shY + 14, shY - 22, k)]; batA = lerp(92, -150, k); lean = lerp(165, 190, k); }
      else { grip = [x - 2, shY - 22]; batA = -150; lean = 190; tilt = -18; }
      const oneHand = t > .42;
      armF = { t: grip, b: -1 }; armB = oneHand ? [-30, -20] : { t: [grip[0] - 1, grip[1] + 2], b: 1 };
      // pitch
      const contact = [x + 6 + Math.sin(92 * R) * 34, shY + 14];
      if (t > .1 && t < cont){ const k = seg(t, .1, cont); baseball(lerp(330, contact[0], k), lerp(120, contact[1], k) - Math.sin(k * Math.PI) * 6, lerp(1.4, 2.4, k)); }
      athlete({ x, y: base, s, face: 1, kit: KITS.bat, lean, tilt, armF, armB: { t: oneHand ? [x - 14, shY + 18] : [grip[0] - 1, grip[1] + 2], b: 1 }, legF: [22, t > cont ? -2 : 6], legB: [-26, t > cont ? -30 : -4] });
      // bat
      const end = [grip[0] + Math.sin(batA * R) * 36, grip[1] + Math.cos(batA * R) * 36];
      g.lineCap = 'round'; g.strokeStyle = OL; g.lineWidth = 5; g.beginPath(); g.moveTo(grip[0], grip[1]); g.lineTo(end[0], end[1]); g.stroke();
      g.strokeStyle = '#d9a066'; g.lineWidth = 3; g.beginPath(); g.moveTo(lerp(grip[0], end[0], .35), lerp(grip[1], end[1], .35)); g.lineTo(end[0], end[1]); g.stroke();
      g.lineWidth = 2; g.beginPath(); g.moveTo(grip[0], grip[1]); g.lineTo(lerp(grip[0], end[0], .4), lerp(grip[1], end[1], .4)); g.stroke();
      disc(grip[0], grip[1], 3.2 * s, '#5c3a1e');
      if (t > cont - .01 && t < cont + .04){ g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.beginPath(); g.arc(contact[0], contact[1], 8, 0, 7); g.stroke(); }
      if (t >= cont && t < .58){ const k = out(seg(t, cont, .58)); const [bx, by] = arc(contact[0], contact[1], 236, 40, 80, k); baseball(bx, by, lerp(2.4, .7, k)); }
      fireworks(t, [[.56, 206, 8, '#ffd23f'], [.6, 282, 6, '#ff4f6d'], [.66, 244, 2, '#ffffff'], [.72, 214, 12, '#4fd1ff'], [.78, 270, 10, '#ffd23f'], [.84, 236, 4, '#ff4f6d']]);
      if (t > .55) flashes(ms, 30, 96, 8);
      vignette();
    },
    // World Class: QB hoists the silver trophy overhead in a storm of confetti.
    world(t, ms){
      stadiumBg();
      for (let i = 0; i < 3; i++){ const a = Math.sin(ms / 900 + i * 2) * .6; g.fillStyle = 'rgba(255,245,200,.07)'; g.beginPath(); g.moveTo(60 + i * 100, 0); g.lineTo(60 + i * 100 + Math.sin(a) * 160 - 26, 200); g.lineTo(60 + i * 100 + Math.sin(a) * 160 + 26, 200); g.fill(); }
      fireworks(t, [[.3, 60, 40, '#ffd23f'], [.42, 260, 34, '#4fd1ff'], [.55, 110, 26, '#ff4fa3'], [.66, 220, 46, '#ffffff'], [.76, 40, 30, '#2ed47a'], [.86, 280, 28, '#ffd23f']]);
      flashes(ms, 46, 100, t > .25 ? 10 : 3);
      const s = 1.2, x = 160, base = 192 - 44 * s, lift = ease(seg(t, .08, .3)), pump = t > .3 ? Math.abs(Math.sin((t - .3) * 14)) * 4 * (1 - seg(t, .7, .9)) : 0;
      const hy = lerp(base - 18, base - 72 - pump, lift);
      athlete({ x, y: base, s, front: true, kit: KITS.champ, mouth: t > .3 ? 'open' : 'smile', tilt: 0,
        armF: { t: [x + 4, hy], b: 1 }, armB: { t: [x - 4, hy + 2], b: -1 }, legF: [-8, 0], legB: [8, 0] });
      trophy(x, hy + 4, 1.1);
      if (t > .3 && Math.floor(ms / 160) % 2){ rect(x + 9, hy - 44, 2, 2, '#fff'); rect(x - 10, hy - 26, 1, 1, '#fff'); }
      confetti(ms, t > .25 ? 220 : 40);
      vignette('rgba(0,0,0,.35)');
    }
  };
  function play(canvas, name, dur, onEnd, reduced){
    canvas.width = W * 4; canvas.height = H * 4;
    const c = canvas.getContext('2d'); c.imageSmoothingEnabled = false;
    const draw = (ms, t) => { g.clearRect(0, 0, W, H); scenes[name](t, ms); c.drawImage(buf, 0, 0, W * 4, H * 4); };
    if (reduced){ draw(dur, 1); const tm = setTimeout(onEnd, 200); return () => clearTimeout(tm); }
    const t0 = performance.now(); let raf, stopped = false;
    const f = now => { if (stopped) return; const ms = now - t0, t = Math.min(1, ms / dur); draw(ms, t); if (t < 1) raf = requestAnimationFrame(f); else onEnd(); };
    raf = requestAnimationFrame(f);
    return () => { stopped = true; cancelAnimationFrame(raf); };
  }
  return { play, scenes: Object.keys(scenes) };
})();
