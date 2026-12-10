/* 16-bit first-down celebrations: a small animated player pops up under FIRST DOWN! for about 0.7 seconds, then dissolves pixel by pixel.
   Generic players in team-style colours: no names, numbers or logos. */
window.BallinCelly = (() => {
  const W = 48, H = 64, OUT = '#120c1c', SKIN = ['#8d5a3b', '#6e4329', '#a8704c'], GLOVE = ['#ffffff', '#d9dde6', '#aab1c0'];

  function paint(g){
    const set = new Map();
    const px = (x, y, c) => { set.set(x + ',' + y, c); };
    // shaded block, lit from the upper left: light edge, base, dark edge
    const block = (x, y, w, h, pal) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){
      const t = w === 1 ? .5 : i / (w - 1); px(x + i, y + j, t < .2 ? pal[2] || pal[0] : t > .78 ? pal[1] : pal[0]); } };
    const oval = (cx, cy, rx, ry, pal) => { for (let y = -ry; y <= ry; y++){ const k = 1 - (y / ry) ** 2; if (k < 0) continue; const w = Math.round(rx * Math.sqrt(k));
      for (let x = -w; x <= w; x++){ const t = (x + w) / Math.max(1, 2 * w); px(cx + x, cy + y, y < -ry * .45 && t < .5 ? pal[2] || pal[0] : t > .72 ? pal[1] : pal[0]); } } };
    const line = (x0, y0, x1, y1, w, pal) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= n; k++){ const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); block(x - (w >> 1), y - (w >> 1), w, w, pal); } };
    const flush = () => {
      // dark outline around everything, then draw
      const keys = [...set.keys()];
      keys.forEach(k => { const [x, y] = k.split(',').map(Number); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const kk = (x + dx) + ',' + (y + dy); if (!set.has(kk)) set.set(kk, OUT); }); });
      set.forEach((c, k) => { const [x, y] = k.split(',').map(Number); if (x < 0 || y < 0 || x >= W || y >= H) return; g.fillStyle = c; g.fillRect(x, y, 1, 1); });
    };
    return { px, block, oval, line, flush, set };
  }

  // body shared by every pose. c: colour set. headDy: bow the head down.
  function body(p, c, headDy = 0){
    // legs and cleats
    p.block(15, 46, 8, 11, c.pants); p.block(25, 46, 8, 11, c.pants);
    p.block(15, 50, 8, 1, c.stripe); p.block(25, 50, 8, 1, c.stripe);
    p.block(16, 57, 6, 3, c.socks); p.block(26, 57, 6, 3, c.socks);
    p.block(15, 60, 8, 2, ['#1b1b22', '#0b0b10', '#3a3a46']); p.block(25, 60, 8, 2, ['#1b1b22', '#0b0b10', '#3a3a46']);
    // belt + torso (jersey over shoulder pads)
    p.block(15, 44, 18, 2, c.pants);
    p.block(13, 30, 22, 14, c.jersey);
    p.block(9, 23, 30, 8, c.jersey);
    p.block(9, 23, 6, 6, c.sleeve); p.block(33, 23, 6, 6, c.sleeve);
    p.block(9, 27, 6, 1, c.stripe); p.block(33, 27, 6, 1, c.stripe);
    p.block(21, 23, 6, 2, c.collar || c.sleeve);
    // neck
    p.block(21, 20 + headDy, 6, 3, SKIN);
    // helmet: shell, stripe, dark visor, grey facemask
    p.oval(24, 13 + headDy, 9, 9, c.helmet);
    if (c.hstripe) for (let y = 4 + headDy; y <= 12 + headDy; y++) p.block(23, y, 2, 1, c.hstripe);
    p.block(17, 14 + headDy, 12, 4, c.visor || ['#3a3f55', '#24283a', '#6c7390']);
    for (let x = 16; x <= 30; x += 3) p.block(x, 18 + headDy, 1, 4, ['#9aa3b2', '#6b7384', '#c9cfda']);
    p.block(16, 18 + headDy, 15, 1, ['#9aa3b2', '#6b7384', '#c9cfda']); p.block(16, 21 + headDy, 15, 1, ['#9aa3b2', '#6b7384', '#c9cfda']);
  }

  const TEAMS = {
    // purple, white and gold road look
    purple: { helmet: ['#5b2c9a', '#3b1a6a', '#8a5ad0'], hstripe: ['#ffffff', '#cfcfe0'], jersey: ['#f4f4f8', '#c8c8d8', '#ffffff'], sleeve: ['#5b2c9a', '#3b1a6a', '#8a5ad0'],
              stripe: ['#ffc62f', '#d39a00'], pants: ['#f4f4f8', '#c8c8d8', '#ffffff'], socks: ['#5b2c9a', '#3b1a6a'] },
    // silver helmet, white jersey with navy
    silver: { helmet: ['#c3cad2', '#8c949e', '#eef1f4'], hstripe: ['#0d2a5c', '#061736'], jersey: ['#f4f4f8', '#c8c8d8', '#ffffff'], sleeve: ['#f4f4f8', '#c8c8d8'],
              stripe: ['#0d2a5c', '#061736'], collar: ['#0d2a5c', '#061736'], pants: ['#a9b6bd', '#7d8a92', '#cfd8dc'], socks: ['#0d2a5c', '#061736'] },
    green:  { helmet: ['#1d6b4a', '#0f4430', '#3f9a72'], jersey: ['#1d6b4a', '#0f4430', '#3f9a72'], sleeve: ['#1d6b4a', '#0f4430'], stripe: ['#ffffff', '#cccccc'],
              pants: ['#f4f4f8', '#c8c8d8', '#ffffff'], socks: ['#1d6b4a', '#0f4430'] },
    blue:   { helmet: ['#1e3f9a', '#10256a', '#4a6fd0'], hstripe: ['#c8202f', '#8a101c'], jersey: ['#1e3f9a', '#10256a', '#4a6fd0'], sleeve: ['#1e3f9a', '#10256a'], stripe: ['#c8202f', '#8a101c'],
              pants: ['#c9cdd4', '#9aa0aa', '#eceef2'], socks: ['#1e3f9a', '#10256a'] },
    lake:   { helmet: ['#c3cad2', '#8c949e', '#eef1f4'], hstripe: ['#1679c0', '#0c4f82'], jersey: ['#1679c0', '#0c4f82', '#4aa3e0'], sleeve: ['#1679c0', '#0c4f82'], stripe: ['#ffffff', '#c8c8d8'],
              pants: ['#c3cad2', '#8c949e', '#eef1f4'], socks: ['#1679c0', '#0c4f82'] },
    red:    { helmet: ['#c8202f', '#8a101c', '#ee5060'], hstripe: ['#ffffff', '#cfcfe0'], jersey: ['#c8202f', '#8a101c', '#ee5060'], sleeve: ['#c8202f', '#8a101c'], stripe: ['#ffd23f', '#d3a000'],
              pants: ['#ffd23f', '#d3a000', '#fff1a8'], socks: ['#c8202f', '#8a101c'] }
  };

  const ease = k => k < 0 ? 0 : k > 1 ? 1 : 1 - (1 - k) ** 3;
  const lerp = (a, b, k) => Math.round(a + (b - a) * k);
  // every pose is drawn fresh each frame; k runs 0 → 1 over the time the player is on screen
  const POSES = [
    // the point: arm cocks back, then fires straight out to point the way (your first photo)
    { name: 'point', w: 30, draw(p, k){ const c = TEAMS.purple, f = ease(k / .35); body(p, c);
      p.line(38, 25, lerp(37, 45, f), lerp(20, 25, f), 4, c.sleeve); p.block(lerp(36, 43, f), lerp(16, 23, f), 4, 4, GLOVE); if (f > .9) p.block(47 - 1, 24, 2, 1, GLOVE);
      p.line(10, 26, 10, 33, 4, c.sleeve); p.line(11, 34, 19, 31, 3, SKIN); p.block(18, 29, 4, 4, GLOVE); p.block(22, 30, 2, 1, GLOVE); } },
    // silver-and-navy receiver: quick hand sweep past the facemask, then the first-down point downfield (your second photo)
    { name: 'sweep-point', w: 30, draw(p, k){ const c = TEAMS.silver, a = ease(k / .3), b = ease((k - .38) / .3); body(p, c, b > 0 ? 0 : 2);
      for (let j = 0; j < 4; j++) p.line(33 + j, 15 + j, 33 + j + (j % 2), 30 - (j % 3) * 2, 1, ['#3a2416', '#241509', '#5a3a24']);
      p.line(10, 26, 11, 40, 4, SKIN); p.block(8, 23, 5, 5, c.sleeve); p.block(9, 40, 4, 3, GLOVE);
      p.block(34, 23, 5, 5, c.sleeve);
      if (b <= 0){ const hx = lerp(30, 18, a); p.line(36, 28, 33, 33, 3, SKIN); p.line(33, 33, hx + 3, 22, 3, SKIN); p.block(hx, 20, 6, 4, GLOVE); }
      else { p.line(37, 26, lerp(37, 45, b), lerp(30, 25, b), 4, SKIN); p.block(lerp(36, 43, b), lerp(28, 23, b), 4, 4, GLOVE); if (b > .9) p.block(46, 24, 2, 1, GLOVE); } } },
    // the double flex, pumping twice
    { name: 'flex', w: 14, draw(p, k){ const c = TEAMS.red, up = Math.floor(k * 5) % 2 === 0; body(p, c);
      const fy = up ? 12 : 17;
      p.line(9, 25, 2, 25, 4, c.sleeve); p.line(2, 25, 3, fy + 3, 4, SKIN); p.block(1, fy - 2, 5, 5, GLOVE);
      p.line(39, 25, 45, 25, 4, c.sleeve); p.line(45, 25, 44, fy + 3, 4, SKIN); p.block(42, fy - 2, 5, 5, GLOVE);
      if (up){ p.block(1, 21, 4, 2, ['#a8704c', '#8d5a3b']); p.block(43, 21, 4, 2, ['#a8704c', '#8d5a3b']); } } },
    // the backflip after moving the chains: crouch, launch, full turn, land (rotated as a whole below)
    { name: 'backflip', w: 13, spin: true, draw(p, k){ const c = TEAMS.blue; body(p, c);
      p.line(12, 25, 9, 12, 4, SKIN); p.block(7, 8, 5, 5, GLOVE); p.line(36, 25, 39, 12, 4, SKIN); p.block(37, 8, 5, 5, GLOVE); } },
    // the "flick": a finger to the facemask, then a big comedic flick off to the side
    { name: 'flick', w: 13, draw(p, k){ const c = TEAMS.lake, b = ease((k - .4) / .25); body(p, c);
      p.line(10, 26, 11, 40, 4, SKIN); p.block(8, 23, 5, 5, c.sleeve); p.block(9, 40, 4, 3, GLOVE); p.block(34, 23, 5, 5, c.sleeve);
      if (b <= 0){ p.line(36, 28, 33, 33, 3, SKIN); p.line(33, 33, 27, 23, 3, SKIN); p.block(23, 19, 5, 4, GLOVE); }
      else { p.line(37, 27, lerp(34, 44, b), lerp(22, 18, b), 3, SKIN); p.block(lerp(32, 42, b), lerp(18, 14, b), 4, 4, GLOVE);
        const fx = lerp(44, 47, b), fy = lerp(14, 2, b); p.px(fx, fy, '#9be37b'); } } }
  ];

  let last = -1;
  // your two favourites show up most (30% each); the others share the rest
  function pick(){ const tot = POSES.reduce((a, q) => a + q.w, 0); let r = Math.random() * tot, i = 0;
    for (; i < POSES.length; i++){ r -= POSES[i].w; if (r < 0) break; } if (i >= POSES.length) i = 0; if (i === last) i = (i + 1) % POSES.length; last = i; return POSES[i]; }

  function show(host, { hold = 750, fade = 420 } = {}){
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wrap = document.createElement('div'); wrap.className = 'celly';
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; wrap.appendChild(cv); host.appendChild(wrap);
    const g = cv.getContext('2d'), pose = pick(); wrap.dataset.pose = pose.name;
    const off = document.createElement('canvas'); off.width = W; off.height = H; const og = off.getContext('2d');
    const render = k => {
      og.clearRect(0, 0, W, H); const p = paint(og); pose.draw(p, k); p.flush();
      g.clearRect(0, 0, W, H);
      if (pose.spin){ const f = Math.min(1, Math.max(0, (k - .12) / .7)), lift = Math.sin(f * Math.PI) * 9, crouch = k < .12 ? 3 : 0;
        g.save(); g.translate(W / 2, H / 2 - lift + crouch); g.rotate(-f * Math.PI * 2); g.drawImage(off, -W / 2, -H / 2); g.restore(); }
      else { const bob = Math.round(Math.sin(k * Math.PI * 4) * 1); g.drawImage(off, 0, bob); }
    };
    const t0 = performance.now(); let img = null, base = null, order = null;
    const frame = now => {
      const el = now - t0;
      if (el <= hold){ render(el / hold); requestAnimationFrame(frame); return; }
      if (!img){ render(1); img = g.getImageData(0, 0, W, H); base = new Uint8ClampedArray(img.data); order = new Float32Array(W * H);
        for (let i = 0; i < order.length; i++) order[i] = Math.random() * .75 + (1 - Math.floor(i / W) / H) * .25; }
      const k = Math.min(1, (el - hold) / fade);
      for (let i = 0; i < order.length; i++){ const a = base[i * 4 + 3]; if (!a) continue;
        if (order[i] < k) img.data[i * 4 + 3] = 0;
        else if (order[i] < k + .08){ img.data[i * 4] = 255; img.data[i * 4 + 1] = 240; img.data[i * 4 + 2] = 170; img.data[i * 4 + 3] = a; } }
      g.putImageData(img, 0, 0); wrap.style.transform = `translateY(${-k * 8}px)`;
      if (k >= 1){ wrap.remove(); return; }
      requestAnimationFrame(frame);
    };
    if (reduced){ render(1); setTimeout(() => wrap.remove(), hold); return; }
    requestAnimationFrame(frame);
  }
  function preview(cv, i, k = 1){ const g = cv.getContext('2d'), p = paint(g); POSES[i].draw(p, k); p.flush(); }
  return { show, POSES, preview };
})();
