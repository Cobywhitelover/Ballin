/* Touchdown spike: a detailed pixel-art tight end rears back and slams the ball into the turf, it rockets back up, he spreads his arms.
   Original character (no real player's likeness, name or number). Plays at a fixed 38 frames per second. */
window.BallinSpike = (() => {
  const W = 128, H = 112, FPS = 38, FRAMES = 72;
  // white road jersey with navy and red trim, navy pants, silver helmet (generic: no logo, no number)
  const C = { out: '#0d1226', jer: '#eef0f4', jerL: '#ffffff', jerD: '#b9bfcc', trim: '#1d2b57', red: '#c8102e', pant: '#22336a', pantD: '#16224a', pantL: '#3d5296',
    helm: '#c3c9d4', helmL: '#f1f4f8', helmD: '#868e9e', mask: '#e9ecf2', skin: '#e0ac86', skinD: '#b98361', sock: '#1d2b57', shoe: '#14141c',
    ball: '#8a3d14', ballL: '#b85c24', lace: '#fff', turf: '#2f8f3a', turfD: '#23702d', dust: '#cbb89a' };
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  // pose keyframes: hip position, torso lean, and joint angles (radians) for arms/legs
  // fields: x, y (hip), lean, ua/la (throwing upper/lower arm), ub/lb (other arm), th1/sh1 (front leg), th2/sh2 (back leg)
  // the move: trot in with the ball, plant, rear back with the ball high over his head,
  // then whip the arm straight down and fire it into the turf in front of his feet; it bounces sky-high and he spreads his arms
  const P = {
    run1:  { x: 16, y: 70, lean: .22, ua: .5, la: -1.6, ub: .9, lb: 1.5, th1: .7, sh1: 1.8, th2: -.5, sh2: .4 },
    run2:  { x: 28, y: 68, lean: .22, ua: .4, la: -1.7, ub: -.4, lb: 1.1, th1: -.4, sh1: .5, th2: .8, sh2: 1.9 },
    plant: { x: 38, y: 70, lean: .05, ua: .3, la: -1.8, ub: 1.2, lb: .4, th1: .5, sh1: .3, th2: -.35, sh2: .4 },
    load:  { x: 40, y: 69, lean: -.35, ua: -2.75, la: -.35, ub: 2.0, lb: -.1, th1: .55, sh1: .25, th2: -.4, sh2: .35 },
    slam:  { x: 46, y: 74, lean: .5, ua: -5.73, la: .15, ub: -1.3, lb: .4, th1: .85, sh1: 1.0, th2: -.6, sh2: .35 },
    hold:  { x: 47, y: 75, lean: .55, ua: -5.68, la: .2, ub: -1.2, lb: .5, th1: .9, sh1: 1.1, th2: -.6, sh2: .4 },
    rise:  { x: 47, y: 69, lean: -.08, ua: -8.23, la: -.15, ub: 1.95, lb: -.15, th1: .35, sh1: .1, th2: -.35, sh2: .1 },
    rise2: { x: 47, y: 68, lean: -.12, ua: -8.38, la: -.25, ub: 2.1, lb: -.25, th1: .38, sh1: .1, th2: -.38, sh2: .1 },
  };
  // timeline in frames: [from frame, pose]
  // (throwing-arm angles past -pi make the arm come OVER the top of his head, not swing underhand)
  const TL = [[0, 'run1'], [6, 'run2'], [12, 'plant'], [16, 'load'], [24, 'load'], [27, 'slam'], [36, 'hold'], [48, 'rise'], [60, 'rise2'], [72, 'rise']];
  function poseAt(f){
    for (let i = 0; i < TL.length - 1; i++){ const [f0, a] = TL[i], [f1, b] = TL[i + 1];
      if (f < f1){ const t = f1 === f0 ? 1 : (f - f0) / (f1 - f0), k = a === 'load' && b === 'slam' ? t * t * t : ease(t), A = P[a], B = P[b], o = {};
        for (const key in A) o[key] = lerp(A[key], B[key], k); return o; } }
    return P[TL[TL.length - 1][1]];
  }
  function make(cv){
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const px = (x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    // thick pixel limb: outline pass, fill pass, highlight stripe
    function limb(x1, y1, x2, y2, w, fill, hi){
      const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1)));
      for (const [ww, c] of [[w + 2, C.out], [w, fill]]) for (let i = 0; i <= n; i++){ const t = i / n; box(lerp(x1, x2, t) - ww / 2, lerp(y1, y2, t) - ww / 2, ww, ww, c); }
      if (hi) for (let i = 1; i < n; i++){ const t = i / n; px(lerp(x1, x2, t) - w / 2 + 1, lerp(y1, y2, t) - 1, hi); }
    }
    const end = (x, y, a, l) => [x + Math.sin(a) * l, y + Math.cos(a) * l];   // angle 0 = straight down
    function ball(x, y, rot, sq = 1){
      g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(rot); g.scale(1 / sq, sq);
      g.fillStyle = C.out; g.beginPath(); g.ellipse(0, 0, 7, 4.5, 0, 0, 7); g.fill();
      g.fillStyle = C.ball; g.beginPath(); g.ellipse(0, 0, 6, 3.5, 0, 0, 7); g.fill();
      g.fillStyle = C.ballL; g.fillRect(-4, -3, 6, 1);
      g.fillStyle = C.lace; g.fillRect(-2, -1, 5, 1); for (let i = -2; i <= 2; i += 2) g.fillRect(i, -2, 1, 3);
      g.restore();
    }
    function player(p, f){
      const { x, y, lean } = p, sx = Math.sin(lean), cy = Math.cos(lean);
      const neck = [x + sx * 26, y - cy * 26], shR = [neck[0] + 5, neck[1] + 3], shL = [neck[0] - 4, neck[1] + 3];
      // back leg, back arm (darker, behind)
      const k2 = end(x - 2, y, p.th2, 15), f2 = end(...k2, p.th2 - p.sh2, 15);
      limb(x - 2, y, ...k2, 7, C.pantD); box(k2[0] - 2, k2[1] - 1, 4, 2, C.red); limb(...k2, ...f2, 5, C.sock); box(f2[0] - 3, f2[1] - 1, 8, 4, C.shoe);
      const eB = end(...shL, p.ub, 11), hB = end(...eB, p.ub + p.lb, 10);
      limb(...shL, ...eB, 6, C.jerD); box(eB[0] - 2, eB[1] - 2, 4, 2, C.trim); limb(...eB, ...hB, 5, C.skinD);
      // torso: jersey block rotated with the lean, with shoulder pads and trim
      g.save(); g.translate(x, y); g.rotate(lean);
      box(-10, -29, 20, 30, C.out); box(-9, -28, 18, 22, C.jer); box(-9, -28, 18, 4, C.jerL); box(5, -24, 4, 18, C.jerD);
      box(-12, -29, 24, 6, C.out); box(-11, -28, 22, 4, C.jerL);                                   // shoulder pads
      box(-11, -25, 22, 2, C.trim); box(-11, -23, 22, 1, C.red);                                     // shoulder stripes
      box(-9, -6, 18, 7, C.pant); box(-9, -6, 18, 2, C.trim); box(-8, -3, 2, 4, C.pantL);           // belt and pants
      g.restore();
      // front leg
      const k1 = end(x + 2, y, p.th1, 15), f1 = end(...k1, p.th1 - p.sh1, 15);
      limb(x + 2, y, ...k1, 8, C.pant, C.pantL); limb(...k1, ...f1, 6, C.sock); box(f1[0] - 3, f1[1] - 1, 9, 4, C.shoe); box(f1[0] - 3, f1[1] + 2, 9, 1, '#fff');
      // helmet with facemask and visor stripe
      const hx = neck[0] + sx * 7, hy = neck[1] - cy * 7;
      g.fillStyle = C.out; g.beginPath(); g.arc(Math.round(hx), Math.round(hy), 9, 0, 7); g.fill();
      g.fillStyle = C.helm; g.beginPath(); g.arc(Math.round(hx), Math.round(hy), 8, 0, 7); g.fill();
      box(hx - 6, hy - 6, 5, 2, C.helmL); box(hx - 2, hy - 8, 1, 14, C.red); box(hx - 1, hy - 8, 2, 14, C.trim); box(hx + 1, hy - 8, 1, 14, C.red); box(hx + 3, hy + 1, 4, 6, C.helmD);
      for (let i = 0; i < 3; i++) box(hx + 6, hy - 1 + i * 3, 5, 1, C.mask); box(hx + 10, hy - 1, 1, 8, C.mask);
      // throwing arm (front)
      const eA = end(...shR, p.ua, 11), hA = end(...eA, p.ua + p.la, 10);
      limb(...shR, ...eA, 7, C.jer, C.jerL); box(eA[0] - 2, eA[1] - 2, 4, 2, C.trim); box(eA[0] - 2, eA[1], 4, 1, C.red); limb(...eA, ...hA, 6, C.skin);
      return hA;
    }
    function turf(){
      box(0, 92, W, H - 92, C.turf); for (let x = 0; x < W; x += 4) box(x + ((x / 4) % 2), 93, 1, 2, C.turfD);
      box(0, 98, W, 1, 'rgba(255,255,255,.6)');
    }
    let dust = [], gx = P.slam.x + 26, rel = [0, 0];   // gx: where the ball hits the turf; rel: where it left his hand
    function frame(f){
      g.clearRect(0, 0, W, H); turf();
      const p = poseAt(f), hand = player(p, f);
      // ball: in his hand until the arm comes down, then fired into the turf just in front of his feet, then a huge bounce
      const REL = 26, HIT = 27, gy = 89;
      if (f < REL){ ball(hand[0], hand[1], f < 16 ? .6 : -1.2, 1); rel = hand.slice(); }
      // swoosh arc while the arm whips down
      if (f >= 24 && f <= 27) for (let k = 0; k < 7; k++){ const a = -2.6 + k * .5 + (f - 24) * .4, r = 22; box(p.x + 9 + Math.sin(a) * r, p.y - 24 - Math.cos(a) * r, 2, 2, `rgba(255,255,255,${.25 + k * .1})`); }
      if (f === REL){ ball(lerp(rel[0], gx, .55), lerp(rel[1], gy, .55), 1.4, 1);   // a blur of the ball rocketing down
        for (let k = 1; k < 5; k++) box(lerp(rel[0], gx, .55 - k * .1) - 1, lerp(rel[1], gy, .55 - k * .1) - 1, 3, 3, `rgba(255,255,255,${.5 - k * .1})`); }
      if (f >= HIT){
        const t = (f - HIT) / FPS, by = gy - 260 * t + 300 * t * t, bx = gx + 30 * t;
        if (f === HIT) for (let i = 0; i < 34; i++) dust.push({ x: gx, y: 92, vx: (Math.random() - .5) * 3.6, vy: -Math.random() * 2.8, life: 1 });
        if (f < HIT + 3) ball(gx, gy + 1, 0, .45);                             // squashed flat on impact
        else if (by > -12) ball(bx, Math.min(gy, by), (f - HIT) * .6, 1);       // flying back up, end over end
        if (f < HIT + 6){ const r = 5 + (f - HIT) * 5;                         // impact burst and speed lines
          for (let a = 0; a < 14; a++){ const ang = Math.PI + a / 13 * Math.PI; box(gx + Math.cos(ang) * r, 91 + Math.sin(ang) * r * .7, 2, 2, a % 2 ? '#fff' : '#ffd23f'); }
          box(gx - 10, 93, 20, 1, 'rgba(0,0,0,.35)'); }
      }
      dust = dust.filter(d => (d.life -= .035) > 0);
      dust.forEach(d => { d.x += d.vx; d.y += d.vy; d.vy += .12; box(d.x, Math.min(d.y, 94), 2, 2, `rgba(203,184,154,${d.life})`); });
    }
    return { frame };
  }
  // overlay: show it big in the middle of the screen, then fade it away
  function show(host){
    return new Promise(done => {
      const wrap = document.createElement('div'); wrap.className = 'spike';
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; wrap.appendChild(cv); host.appendChild(wrap);
      const a = make(cv), t0 = performance.now(); let last = -1, raf;
      const tick = now => {
        const f = Math.floor((now - t0) / (1000 / FPS));     // fixed 38 fps, whatever the screen's refresh rate
        if (f >= FRAMES){ wrap.classList.add('out'); setTimeout(() => { wrap.remove(); done(); }, 260); return; }
        if (f !== last){ last = f; a.frame(f); }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
  }
  return { show, make, FPS, FRAMES };
})();
