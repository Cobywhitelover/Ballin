/* Ballin sound: everything is synthesized live with the Web Audio API, so there are no audio files and
   nothing copyrighted. Original chiptune for the home screen, button clicks, a sound for every answer tier,
   and a stadium crowd during drives. Volumes (music, effects, crowd) are saved on the device. */
window.BallinAudio = (() => {
  const KEY = 'ballin:vol';
  const vol = Object.assign({ music: 0.5, sfx: 0.7, crowd: 0.4 }, JSON.parse(localStorage.getItem(KEY) || '{}'));
  let ctx = null, bus = {}, unlocked = false, wantMusic = false, crowdOn = false;

  function init(){
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC();
    const master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    for (const k of ['music', 'sfx', 'crowd']){ bus[k] = ctx.createGain(); bus[k].gain.value = k === 'music' ? 0 : vol[k] * vol[k]; bus[k].connect(master); }
    return ctx;
  }
  // browsers only allow sound after the player touches the page
  // iPhone/iPad: Web Audio is muted by the silent switch unless the page asks for "playback" audio,
  // so ask for it, and also play a silent looping <audio> element, which does the same on older iOS.
  let keepAlive = null;
  function wav(){   // 0.5 s of silence as a WAV file
    const n = 4000, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }
  function iosPlayback(){
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    if (keepAlive) return;
    try { keepAlive = new Audio(wav()); keepAlive.loop = true; keepAlive.setAttribute('playsinline', ''); const p = keepAlive.play(); if (p) p.catch(() => { keepAlive = null; }); } catch (e) { keepAlive = null; }
  }
  // browsers only allow sound after the player touches the page; try again on every touch until it is running
  function unlock(){
    if (!init()) return;
    if (/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) iosPlayback();
    if (ctx.state !== 'running'){ const p = ctx.resume(); if (p) p.then(() => { if (wantMusic) startMusic(); if (crowdOn) startCrowd(); }).catch(() => {}); }
    if (!unlocked){ unlocked = true; if (wantMusic) startMusic(); if (crowdOn) startCrowd(); }
    loadClips();
  }
  ['pointerdown', 'pointerup', 'click', 'keydown', 'touchstart', 'touchend'].forEach(ev => addEventListener(ev, unlock, { capture: true, passive: true }));
  // coming back to the tab: wake the sound up again
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running' && unlocked) ctx.resume().catch(() => {}); });

  function setVol(k, v){ vol[k] = v; localStorage.setItem(KEY, JSON.stringify(vol)); if (bus[k]) bus[k].gain.setTargetAtTime(v * v, ctx.currentTime, .05); }

  /* ---------- building blocks ---------- */
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function tone(out, t, { f = 440, f2, type = 'square', dur = .12, a = .005, peak = .2, duty } = {}){
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .03);
  }
  let noiseBuf = null;
  const noise = () => { if (noiseBuf) return noiseBuf; noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return noiseBuf; };
  function hiss(out, t, { dur = .1, peak = .2, f = 3000, q = .8, type = 'bandpass', f2 } = {}){
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(fl).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  const ready = () => { if (!init() || !unlocked) return false; return true; };

  /* ---------- music: an original 16-bit "Sunday broadcast" anthem (D major, 116 bpm) ----------
     Written for Ballin in the style of big TV football openers: brass fanfare, timpani and a marching snare.
     It is an original tune, not a copy of any network's theme. */
  const BPM = 116, STEP = 60 / BPM / 4;   // sixteenth notes
  function brass(out, t, { f = 440, dur = .3, peak = .08, bright = 2600 } = {}){   // detuned saws through a closing filter
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
    lp.frequency.setValueAtTime(bright, t); lp.frequency.exponentialRampToValueAtTime(bright * .35, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .02); g.gain.setValueAtTime(peak * .8, t + dur * .7); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    lp.connect(g).connect(out);
    for (const d of [-6, 5]){ const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + .03); }
  }
  // lead (MIDI notes, 0 = rest, -1 = hold): phrase A is the fanfare, phrase B the answer
  const LEAD = [
    [62, -1, 62, 66, 69, -1, -1, 74, -1, -1, -1, -1, 73, -1, 71, -1,   69, -1, 66, -1, 67, -1, 69, -1, 71, -1, -1, -1, 0, 0, 69, 71,
     74, -1, 74, 73, 71, -1, 69, -1, 67, -1, 71, -1, 74, -1, 76, -1,   78, -1, -1, -1, 76, -1, 73, -1, 69, -1, -1, -1, 0, 0, 0, 0],
    [71, -1, 71, 74, 78, -1, -1, 76, 74, -1, 71, -1, 74, -1, -1, -1,   67, -1, 67, 71, 74, -1, -1, 73, 71, -1, 67, -1, 69, -1, -1, -1,
     66, -1, 69, -1, 74, -1, 78, -1, 76, -1, 74, -1, 73, -1, 76, -1,   74, -1, -1, -1, -1, -1, -1, -1, 0, 0, 62, 66, 69, 0, 74, 0]
  ];
  const BASS = [[38, 38, 43, 43, 45, 45, 38, 38], [35, 35, 31, 31, 38, 38, 33, 33]];   // D G A D | Bm G D A
  let seqTimer = null, nextT = 0, stepN = 0;
  function schedule(){
    while (nextT < ctx.currentTime + .15){
      const s = stepN % 128, ph = s < 64 ? 0 : 1, k = s % 64, out = bus.music, L = LEAD[ph];
      const n = L[k];
      if (n > 0){ let len = 1; while (k + len < 64 && L[k + len] === -1) len++; brass(out, nextT, { f: hz(n), dur: STEP * len * .95 + .04, peak: .06 }); tone(out, nextT, { f: hz(n + 12), type: 'square', dur: STEP * Math.min(len, 2), peak: .015 }); }
      const root = BASS[ph][Math.floor(k / 8)];
      if (s % 2 === 0) tone(out, nextT, { f: hz(root + (s % 4 === 2 ? 12 : 0)), type: 'triangle', dur: STEP * 1.7, peak: .17 });
      if (k % 16 === 0){ [0, 4, 7].forEach(iv => brass(out, nextT, { f: hz(root + 24 + iv), dur: STEP * 2.5, peak: .03, bright: 3200 })); tone(out, nextT, { f: 98, f2: 52, type: 'sine', dur: .5, peak: .4 }); }   // brass stab + timpani
      if (k % 16 === 8) tone(out, nextT, { f: 82, f2: 48, type: 'sine', dur: .35, peak: .25 });
      if (s % 4 === 2) hiss(out, nextT, { dur: .1, peak: .15, f: 2000, q: .6 });                                       // marching snare
      if (k >= 60 || (k >= 28 && k < 32)) hiss(out, nextT + STEP / 2, { dur: .05, peak: .1, f: 2200, q: .6 });        // snare roll into the next phrase
      if (s % 2 === 1) hiss(out, nextT, { dur: .025, peak: .035, f: 8000, q: 1, type: 'highpass' });
      nextT += STEP; stepN++;
    }
  }
  function startMusic(){ if (!ready() || seqTimer) return; nextT = ctx.currentTime + .08; stepN = 0; seqTimer = setInterval(schedule, 40); schedule(); }
  function stopMusic(){ clearInterval(seqTimer); seqTimer = null; }
  function music(on){ wantMusic = on; if (on) startMusic(); else stopMusic(); }

  /* ---------- crowd: a stadium murmur that can roar ---------- */
  /* ---------- crowd: faint stadium murmur, distant claps and whistles, and an occasional far-off chant ---------- */
  let crowdSrc = null, crowdGain = null, crowdTimer = null;
  function voice(out, t, f, dur, vowel){   // one crowd voice: buzzy saw through two vowel formants
    const o = ctx.createOscillator(), vib = ctx.createOscillator(), vg = ctx.createGain(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = (Math.random() - .5) * 60;
    vib.frequency.value = 4 + Math.random() * 2; vg.gain.value = f * .012; vib.connect(vg).connect(o.frequency);
    const [f1, f2] = vowel === 'a' ? [750, 1150] : vowel === 'e' ? [500, 1700] : [480, 850];
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .06); g.gain.setValueAtTime(.045, t + dur * .75); g.gain.linearRampToValueAtTime(0, t + dur);
    for (const [ff, q] of [[f1, 6], [f2, 8]]){ const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = q; o.connect(b).connect(g); }
    g.connect(out); o.start(t); vib.start(t); o.stop(t + dur + .05); vib.stop(t + dur + .05);
  }
  // original terrace-style chants (rhythm in beats + vowel), sung by a few hundred "voices" far away
  const CHANTS = [
    [[64, 1, 'o'], [64, 1, 'o'], [67, .5, 'e'], [67, .5, 'e'], [64, 1, 'o'], [0, .5], [60, .5, 'a'], [62, .5, 'a'], [64, 1.5, 'o']],
    [[67, .75, 'a'], [67, .25, 'a'], [69, 1, 'e'], [67, 1, 'o'], [64, 1, 'o'], [0, .5], [62, .5, 'e'], [64, 2, 'o']],
    [[60, .5, 'o'], [64, .5, 'e'], [67, 1, 'a'], [67, .5, 'a'], [64, .5, 'e'], [60, 1, 'o'], [0, .5], [62, 1.5, 'e']]
  ];
  function chant(){
    if (!ready()) return;
    const out = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300; out.gain.value = .55;
    out.connect(lp).connect(bus.crowd);
    const c = CHANTS[Math.floor(Math.random() * CHANTS.length)], beat = .42, reps = 2;
    let t = ctx.currentTime + .1;
    for (let r = 0; r < reps; r++) for (const [n, b, v] of c){
      if (n) for (let k = 0; k < 7; k++) voice(out, t + Math.random() * .04, hz(n - 12 + (k % 3 === 0 ? 12 : 0)), b * beat * .95, v);
      if (n && b >= 1) for (let k = 0; k < 6; k++) hiss(out, t + Math.random() * .05, { dur: .04, peak: .06, f: 1500, q: .8 });   // claps on the long notes
      t += b * beat;
    }
  }
  // end-of-run terrace chant for "You're the Manager" when you don't score: a wordless away-end chant
  // on an original melody (crowd voices plus claps), looped until the results screen closes
  // original melody in a terrace-chant shape: two swinging phrases that climb, a long held note, then a stomping answer
  // "You're getting sacked in the morning": the terrace chant's rhythm, two times round, crowd voices plus claps
  const SACK = [[76, 1], [74, .5], [72, .5], [74, 1], [72, 1.5], [0, .5],
                [67, .5], [67, .5], [72, .5], [76, 1], [74, .5], [72, .5], [74, 1], [72, 2], [0, .5],
                [76, 1], [74, .5], [72, .5], [74, 1], [72, 1.5], [0, .5],
                [67, .5], [67, .5], [72, .5], [76, 1], [74, .5], [72, .5], [74, 1], [72, 2.5], [0, 1.5]]
  function sackChant(){
    if (!ready()) return () => {};
    const out = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; out.gain.value = .7;
    out.connect(lp).connect(bus.crowd);
    let stop = false, timer = 0;
    const once = () => {
      if (stop) return;
      const beat = .36; let t = ctx.currentTime + .1, len = 0;
      for (const [n, b] of SACK){
        if (n) for (let k = 0; k < 10; k++) voice(out, t + Math.random() * .05, hz(n - 12 + (k % 3 === 0 ? 12 : 0)) * (1 + (Math.random() - .5) * .012), b * beat * .95, .9);
        if (n) for (let k = 0; k < 8; k++) hiss(out, t + Math.random() * .04, { dur: .04, peak: .07, f: 1500, q: .8 });   // claps on every note
        t += b * beat; len += b * beat;
      }
      timer = setTimeout(once, len * 1000 + 400);
    };
    if (bus.crowd) roar(-1);
    once();
    return () => { stop = true; clearTimeout(timer); try { out.gain.setTargetAtTime(0, ctx.currentTime, .3); } catch (e) {} };
  }
  /* ---------- "Adiós, Míster": an original Cuban son instrumental for when the manager is sacked ----------
     Everything below is synthesized and the melody is original (G major, I–IV–V guajira-son groove).
     Nylon guitar (Karplus–Strong plucks), tumbao bass, bongos in martillo, maracas, 2-3 son clave, cowbell and a
     small brass section in thirds, in a warm room. Form: intro (8 bars) → A → A (brass harmony) → B → A (full band) → ending. */
  const SONG = (() => {
    const CH = { G: { v: [55, 59, 62, 67], b: 43 }, C: { v: [55, 60, 64, 67], b: 36 }, D: { v: [54, 57, 62, 66], b: 38 }, Em: { v: [52, 55, 59, 64], b: 40 } };
    // melody: [midi or 0 for rest, beats]; each row is one 4-beat bar
    const A = [
      [[0, .5], [71, .5], [74, 1], [71, .5], [74, .5], [79, 1]],
      [[76, 1.5], [74, .5], [72, 1], [76, 1]],
      [[78, .5], [76, .5], [74, 1], [69, 1], [72, 1]],
      [[71, .5], [69, .5], [66, 1], [69, 2]],
      [[0, .5], [74, .5], [79, 1], [78, .5], [76, .5], [74, 1]],
      [[76, .5], [79, .5], [76, 1], [72, 1], [76, 1]],
      [[74, 1.5], [72, .5], [69, 1], [66, 1]],
      [[67, 3], [0, 1]]];
    const B = [
      [[71, 1], [76, 1], [79, 1.5], [78, .5]],
      [[76, 1], [72, 1], [76, 2]],
      [[78, 1], [81, 1], [78, 1], [74, 1]],
      [[79, 2], [74, 1], [71, 1]],
      [[76, .5], [78, .5], [79, 1], [83, 1], [79, 1]],
      [[81, .5], [79, .5], [76, 1], [72, 2]],
      [[74, 1], [76, .5], [78, .5], [81, 1], [78, 1]],
      [[74, 3], [0, 1]]];
    const AC = ['G', 'C', 'D', 'D', 'G', 'C', 'D', 'G'], BC = ['Em', 'C', 'D', 'G', 'Em', 'C', 'D', 'D'];
    const bars = [];
    const add = (chords, mel, o) => chords.forEach((c, i) => bars.push(Object.assign({ c, mel: mel ? mel[i] : null }, o)));
    add(['G', 'C', 'D', 'G'], null, { intro: 1 });                        // guitar and percussion vamp
    add(['G', 'C', 'D', 'G'], null, { intro: 1, riff: 1 });               // brass mambo stabs come in
    add(AC, A, {});                                                      // A: solo trumpet
    add(AC, A, { harm: 1, bell: 1 });                                    // A again, second trumpet a third below
    add(BC, B, { harm: 1, bell: 1, hot: 1 });                            // B: the bridge climbs
    add(AC, A, { harm: 1, bell: 1, hot: 1, riffEnd: 1 });                // A: full band
    bars.push({ c: 'D', mel: [[74, .5], [74, .5], [0, .5], [74, .5], [0, 2]], harm: 1, bell: 1, hot: 1 });
    bars.push({ c: 'D', mel: [[78, .5], [76, .5], [74, .5], [72, .5], [71, .5], [69, .5], [66, 1]], harm: 1, bell: 1, hot: 1, roll: 1 });
    bars.push({ c: 'G', mel: [[79, 3.5], [0, .5]], harm: 1, end: 1 });
    return { CH, bars };
  })();
  const ksCache = {};
  function pluckBuf(n){   // Karplus–Strong nylon string, rendered once per note
    if (ksCache[n]) return ksCache[n];
    const sr = ctx.sampleRate, f = hz(n), N = Math.max(2, Math.round(sr / f)), len = Math.floor(sr * 1.6), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    const ring = new Float32Array(N); let prev = 0;
    for (let i = 0; i < N; i++){ prev = prev * .5 + (Math.random() * 2 - 1) * .5; ring[i] = prev; }   // softened pluck = nylon, not steel
    const decay = n > 64 ? .994 : .996;
    for (let i = 0, p = 0; i < len; i++){ const q = (p + 1) % N, v = ring[p]; d[i] = v; ring[p] = decay * .5 * (v + ring[q]); p = q; }
    return ksCache[n] = b;
  }
  function room(){   // small club reverb from a decaying noise impulse
    const c = ctx.createConvolver(), sr = ctx.sampleRate, len = Math.floor(sr * 1.6), ir = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++){ const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    c.buffer = ir; return c;
  }
  function lossSong(){
    if (!ready()) return () => {};
    const out = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), rv = room(), warm = ctx.createBiquadFilter();
    warm.type = 'highshelf'; warm.frequency.value = 6000; warm.gain.value = -6;
    out.gain.value = 1.1; dry.gain.value = 1; wet.gain.value = .32;
    out.connect(warm); warm.connect(dry).connect(bus.music); warm.connect(rv).connect(wet).connect(bus.music);
    const pan = v => { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = v; p.connect(out); return p; };
    const gtrO = pan(-.35), bassO = pan(0), percO = pan(.3), shakeO = pan(.55), brassO = pan(.05), bellO = pan(-.5);
    const beat = 60 / 112;
    const rnd = (a = .012) => (Math.random() - .5) * a;   // humanize: nobody in the band is a metronome

    const guitar = (t, n, g = .22) => { const s = ctx.createBufferSource(), v = ctx.createGain(), lp = ctx.createBiquadFilter();
      s.buffer = pluckBuf(n); lp.type = 'lowpass'; lp.frequency.value = 3200; v.gain.value = g; s.connect(lp).connect(v).connect(gtrO); s.start(t); s.stop(t + 1.6); };
    const strum = (t, ns, g = .16) => ns.forEach((n, i) => guitar(t + i * .014, n, g));
    const bass = (t, n, dur) => { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), v = ctx.createGain();
      o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = o2.frequency.value = hz(n); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(260, t + .25);
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.42, t + .012); v.gain.setTargetAtTime(.22, t + .05, .15); v.gain.setTargetAtTime(0, t + dur * .92, .04);
      o.connect(lp); o2.connect(lp); lp.connect(v).connect(bassO); o.start(t); o2.start(t); o.stop(t + dur + .3); o2.stop(t + dur + .3); };
    const drum = (t, f, f2, dur, g) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur * .6);
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .003); v.gain.exponentialRampToValueAtTime(.0005, t + dur);
      o.connect(v).connect(percO); o.start(t); o.stop(t + dur + .02);
      hiss(percO, t, { dur: .025, peak: g * .25, f: 2500, q: .7 }); };   // skin slap
    const bongo = (t, hi, open, g) => drum(t, hi ? (open ? 420 : 470) : (open ? 290 : 320), hi ? 360 : 240, open ? .22 : .09, g);
    const maraca = (t, g) => hiss(shakeO, t, { dur: .055, peak: g, f: 6500, q: 1.2 });
    const clave = t => { tone(percO, t, { f: 2500, type: 'sine', dur: .06, peak: .16 }); tone(percO, t, { f: 1250, type: 'triangle', dur: .04, peak: .05 }); };
    const bell = (t, low, g = .07) => { const f = low ? 560 : 840, o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), v = ctx.createGain();
      o.type = 'square'; o.frequency.value = f; bp.type = 'bandpass'; bp.frequency.value = f * 1.5; bp.Q.value = 3;
      v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0005, t + .18); o.connect(bp).connect(v).connect(bellO); o.start(t); o.stop(t + .2); };
    const horn = (t, n, dur, g = .09) => {   // one trumpet: detuned saws, a brassy filter that opens on the attack, late vibrato
      const v = ctx.createGain(), lp = ctx.createBiquadFilter(), vib = ctx.createOscillator(), vg = ctx.createGain(), f = hz(n);
      lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.linearRampToValueAtTime(f * 6, t + .05); lp.frequency.setTargetAtTime(f * 3.5, t + .08, .12);
      vib.frequency.value = 5.3; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .006, t + Math.min(dur, .5));
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .035); v.gain.setTargetAtTime(g * .7, t + .06, .1); v.gain.setTargetAtTime(0, t + dur * .95, .035);
      vib.connect(vg); [-7, 0, 6].forEach(dt => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .985, t); o.frequency.linearRampToValueAtTime(f, t + .04); o.detune.value = dt; vg.connect(o.frequency); o.connect(lp); o.start(t); o.stop(t + dur + .3); });
      lp.connect(v).connect(brassO); vib.start(t); vib.stop(t + dur + .3); };
    const SCALE = [55, 57, 59, 60, 62, 64, 66, 67, 69, 71, 72, 74, 76, 78, 79, 81, 83, 84];
    const third = n => { const i = SCALE.indexOf(n); return i >= 2 ? SCALE[i - 2] : n - 4; };

    function playBar(bar, t0, idx){
      const ch = SONG.CH[bar.c], next = SONG.CH[(SONG.bars[idx + 1] || bar).c], B = beat;
      if (bar.end){   // final hit: full strum, bass and brass chord, bongo flam, then let it ring
        strum(t0, ch.v.concat([71, 74]), .2); bass(t0, ch.b, B * 3); bongo(t0, true, true, .3); bongo(t0 + .03, false, true, .3); maraca(t0, .12); clave(t0);
        bar.mel.forEach(([n]) => { if (n){ horn(t0, n, B * 3.5, .1); horn(t0, third(n), B * 3.5, .08); horn(t0, 71, B * 3.5, .06); } });
        return;
      }
      // guitar guajeo on the eighths, a full strum on beat 1
      const pat = [3, 1, 2, 3, 0, 3, 2, 1];
      strum(t0 + rnd(), ch.v, .13);
      for (let e = 1; e < 8; e++) if (e !== 4 || bar.intro) guitar(t0 + e * B / 2 + rnd(), ch.v[pat[e]] + (e % 2 ? 0 : 12), e % 2 ? .2 : .14);
      // tumbao: the fifth on the "and" of 2, the next chord's root anticipated on 4
      if (idx % 4 === 0) bass(t0, ch.b, B * 1.4);
      bass(t0 + B * 1.5 + rnd(.008), ch.b + 7, B * 1.5); bass(t0 + B * 3 + rnd(.008), next.b, B * 1.2);
      // bongos (martillo), maracas, clave 2-3
      for (let e = 0; e < 8; e++){ const tt = t0 + e * B / 2 + rnd(.008);
        bongo(tt, e % 2 === 0, e === 6, e === 0 ? .32 : e % 2 ? .16 : .24);
        maraca(tt, e % 2 ? .1 : .05); }
      const side = idx % 2 === 0 ? [1, 2] : [0, 1.5, 3];
      side.forEach(b => clave(t0 + b * B));
      if (bar.bell) for (let b = 0; b < 4; b++){ bell(t0 + b * B, false, .06); if (bar.hot) bell(t0 + (b + .5) * B, true, .035); }
      if (bar.roll) for (let k = 0; k < 8; k++) bongo(t0 + B * 2 + k * B / 4, k % 2 === 0, false, .14 + k * .02);
      // brass
      const stabs = (bar.riff || (bar.riffEnd && !bar.mel)) ? [[.5, .4], [1.5, .4], [3, .9]] : [];
      stabs.forEach(([b, d]) => ch.v.slice(1).forEach(n => horn(t0 + b * B, n + 12, d * B, .05)));
      if (bar.mel){ let b = 0; for (const [n, d] of bar.mel){ if (n){ horn(t0 + b * B + rnd(.01), n, d * B, .1); if (bar.harm) horn(t0 + b * B + rnd(.01), third(n), d * B, .065); } b += d; } }
    }

    let stop = false, i = 0, tNext = ctx.currentTime + .25;
    if (bus.crowd) roar(-1);
    const pump = () => {   // schedule a little ahead so the band never drifts or stutters
      if (stop) return;
      while (i < SONG.bars.length && tNext < ctx.currentTime + 1.2){ playBar(SONG.bars[i], tNext, i); tNext += beat * 4; i++; }
      if (i < SONG.bars.length) timer = setTimeout(pump, 250);
    };
    let timer = 0; pump();
    return () => { stop = true; clearTimeout(timer); try { const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + .6); setTimeout(() => out.disconnect(), 900); } catch (e) {} };
  }
  /* ---------- half-court buzzer beater (basketball) ---------- */
  function buzzer(){   // arena horn: two detuned square waves, a long nasty blast
    if (!ready()) return; const t = ctx.currentTime;
    [[233, 0], [247, 6]].forEach(([f, dt]) => { const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = 'square'; o.frequency.value = f; o.detune.value = dt; lp.type = 'lowpass'; lp.frequency.value = 2200;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.setValueAtTime(.16, t + 1.3); g.gain.linearRampToValueAtTime(0, t + 1.45);
      o.connect(lp).connect(g).connect(bus.sfx); o.start(t); o.stop(t + 1.5); });
  }
  function swish(){ if (!ready()) return; const t = ctx.currentTime; hiss(bus.sfx, t, { dur: .35, peak: .35, f: 5000, f2: 1800, q: .6 }); hiss(bus.sfx, t + .05, { dur: .25, peak: .15, f: 2500, q: 1 }); }
  // "Last Second": an original upbeat 8-bit chiptune for the celebration (A minor, 132 bpm, Am–F–C–G), NES-style:
  // pulse-wave chord stabs and lead hook, triangle bass, noise-channel hats and claps, a blippy kick. Loops until stopped.
  function heaveSong(){
    if (!ready()) return () => {};
    const out = ctx.createGain(); out.gain.value = 0; out.connect(bus.music);
    out.gain.linearRampToValueAtTime(.9, ctx.currentTime + .4);
    const B = 60 / 132, PROG = [[57, [69, 72, 76]], [53, [69, 72, 77]], [48, [67, 72, 76]], [55, [67, 71, 74]]];
    const HOOK = [[81, .5], [81, .5], [79, .5], [76, 1], [0, .5], [74, .5], [76, .5],
                  [77, .5], [77, .5], [76, .5], [72, 1], [0, .5], [72, .5], [74, .5],
                  [76, .5], [76, .5], [74, .5], [72, .5], [71, .5], [72, .5], [74, 1],
                  [71, 1], [0, .5], [67, .5], [71, .5], [74, .5], [79, 1]];
    const kick = t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
      g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(out); o.start(t); o.stop(t + .32); };
    const saw = (t, n, dur, peak, cut) => { const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(cut * .35, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .01); g.gain.setTargetAtTime(0, t + dur * .8, .05); lp.connect(g).connect(out);
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = hz(n); o.connect(lp); o.start(t); o.stop(t + dur + .2); };   // 8-bit pulse voice
    const bass = (t, n) => { const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = hz(n); lp.type = 'lowpass'; lp.frequency.value = 700;
      g.gain.setValueAtTime(.32, t); g.gain.setTargetAtTime(0, t + B * .35, .03); o.connect(lp).connect(g).connect(out); o.start(t); o.stop(t + B * .5); };
    let stop = false, bar = 0, t0 = ctx.currentTime + .1, timer = 0;
    const playBar = (t, i) => {
      const [root, chord] = PROG[i % 4];
      for (let b = 0; b < 4; b++){ const tb = t + b * B;
        kick(tb); bass(tb + B / 2, root); bass(tb + B * .75, root + 12);
        hiss(out, tb + B / 2, { dur: .09, peak: .1, f: 9000, q: .7 });
        if (b % 2) for (let k = 0; k < 3; k++) hiss(out, tb + k * .008, { dur: .07, peak: .18, f: 1500, q: .9 });
        if (b !== 1) chord.forEach(n => saw(tb + (b === 3 ? B / 2 : 0), n, B * .45, .045, 9000));
        else for (let k = 0; k < 4; k++) saw(tb + k * B / 4, chord[k % 3] + 12, B * .2, .04, 9000); }   // chip arpeggio
      if (i >= 4){ let x = 0; const half = i % 2, notes = HOOK.slice(half ? 14 : 0, half ? HOOK.length : 14);   // hook comes in after the intro
        for (const [n, d] of notes){ if (n){ saw(t + x * B, n, d * B * .9, .085, 9000); saw(t + x * B + .012, n + 12, d * B * .9, .02, 9000); } x += d; } }
    };
    const pump = () => { if (stop) return; while (t0 < ctx.currentTime + 1.2){ playBar(t0, bar); t0 += 4 * B; bar++; } timer = setTimeout(pump, 250); };
    pump();
    return () => { stop = true; clearTimeout(timer); try { const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + .8); setTimeout(() => out.disconnect(), 1000); } catch (e) {} };
  }
  function ambience(){   // the odd whistle, clap run or horn, all far away
    if (!ready() || !crowdSrc) return;
    const t = ctx.currentTime, r = Math.random();
    if (r < .35) for (let k = 0; k < 10; k++) hiss(bus.crowd, t + k * .11 + Math.random() * .03, { dur: .035, peak: .05, f: 1400, q: .8 });
    else if (r < .55) tone(bus.crowd, t, { f: 2200, f2: 2900, type: 'sine', dur: .35, peak: .012 });
    else if (r < .7) tone(bus.crowd, t, { f: 233, type: 'sawtooth', dur: .6, peak: .012 });
    else if (r < .9) chant();
  }
  function startCrowd(){
    if (!ready() || crowdSrc) return;
    crowdSrc = ctx.createBufferSource(); crowdSrc.buffer = noise(); crowdSrc.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 600; lp.Q.value = .5;
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = .17; lfoG.gain.value = 180; lfo.connect(lfoG).connect(lp.frequency); lfo.start();
    crowdGain = ctx.createGain(); crowdGain.gain.value = .07;
    crowdSrc.connect(lp).connect(crowdGain).connect(bus.crowd); crowdSrc.start();
    crowdSrc._lfo = lfo;
    const loop = () => { ambience(); crowdTimer = setTimeout(loop, 4000 + Math.random() * 6000); };
    crowdTimer = setTimeout(() => { chant(); loop(); }, 2500);
  }
  function stopCrowd(){ clearTimeout(crowdTimer); if (crowdSrc){ try { crowdSrc.stop(); crowdSrc._lfo.stop(); } catch (e) {} crowdSrc = null; } }
  function crowd(on){ crowdOn = on; if (on) startCrowd(); else stopCrowd(); }
  /* ---------- the announcer: a short spoken call from the browser's own voice, at a set, moderate level ---------- */
  function say(text, opt = {}){
    if (!COMMENTARY) return;
    try {
      if (!window.speechSynthesis || vol.sfx <= 0) return;
      const u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
      const pick = opt.anyVoice && vs.length ? vs[Math.floor(Math.random() * vs.length)] : vs.find(v => /Daniel|Google UK English Male|Alex|Fred|Male/i.test(v.name)) || vs[0];
      if (pick) u.voice = pick;
      u.volume = Math.min(1, .65 + .6 * vol.sfx);   // calls ride on top of everything else u.pitch = opt.pitch || .8; u.rate = opt.rate || .9;   // same settings for every call unless a call asks otherwise
      // duck the music and crowd while the announcer talks so the call cuts through
      const duck = on => { if (!ctx) return; const t = ctx.currentTime; for (const k of ['music', 'crowd']) if (bus[k]) bus[k].gain.setTargetAtTime(on ? vol[k] * vol[k] * .25 : vol[k] * vol[k], t, .08); };
      u.onstart = () => duck(true); u.onend = u.onerror = () => duck(false); setTimeout(() => duck(false), 4000);
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) {}
  }
  /* ---------- recorded announcer clips (sounds/*.mp3) ----------
     Made for Ballin with Kokoro, an open text-to-speech model (Apache 2.0), in an excited play-by-play style:
     a quick lead-in, then the big call held. The touchdown calls are pitched down to a deep male voice and run through a
     high-school stadium PA (horn-speaker EQ, a little drive, slapback echo off the bleachers). Original wording; no real broadcast audio. If a clip can't load, the browser's own voice says the line instead. */
  const CLIPS = { td: ['td1', 'td2', 'td3', 'td4', 'td5', 'td6', 'td7', 'td8'], ohyes: ['ohyes'], unbelievable: ['unbelievable'] }, buf = {};
  let clipsLoading = false;
  function loadClips(){
    if (clipsLoading || !ctx) return; clipsLoading = true;
    Object.values(CLIPS).flat().forEach(n => fetch('sounds/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => ctx.decodeAudioData(a)).then(b => { buf[n] = b; }).catch(() => {}));
  }
  const COMMENTARY = false;   // announcer voice off
  function clip(kind, fallback, force){
    if (!COMMENTARY && !force) return;
    const names = CLIPS[kind].filter(n => buf[n]);
    if (!ready() || !names.length || vol.sfx <= 0){ if (fallback) fallback(); return; }
    const b = buf[names[Math.floor(Math.random() * names.length)]], src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    src.buffer = b; g.gain.value = .75;                                       // clear over the crowd, but not overpowering
    src.connect(g).connect(bus.sfx); src.start(t);
    return b.duration;
    for (const k of ['music', 'crowd']) if (bus[k]){ bus[k].gain.setTargetAtTime(vol[k] * vol[k] * .5, t, .06); bus[k].gain.setTargetAtTime(vol[k] * vol[k], t + b.duration + .1, .2); }
  }
  // touchdown calls: generic play-by-play lines (original wording, no real broadcast audio)
  const TD_CALLS = ['Touchdown!', 'Touchdown! Touchdown!', 'He is in! Touchdown!', 'Into the end zone. Touchdown!', 'Nobody is catching him. Touchdown!',
    'Six points! Touchdown!', 'Touchdown, Ballin!', 'Got in! Touchdown!', 'Pay dirt! Touchdown!', 'Down the sideline, he scores! Touchdown!'];
  // the touchdown call is always on (the rest of the commentary stays off): the recorded announcer shouts it, then the stadium erupts.
  // No browser-voice fallback here, so it never sounds robotic; if the clips haven't loaded yet, the crowd still goes up.
  const TD_VOICE = false;   // Max: no commentary at all, so the touchdown is just the crowd erupting
  function tdCall(){
    if (!ready()) return;
    const d = TD_VOICE ? clip('td', null, true) : 0;
    roar(1.3, 4.5);                                                           // eruption as the call lands
    if (d) setTimeout(() => roar(1, 3), Math.max(400, d * 1000 - 600));        // and a second wave as the call ends
  }
  if (window.speechSynthesis) try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); } catch (e) {}
  function roar(level = 1, dur = 2){   // swell the crowd: cheers for big plays, a groan when level < 0
    if (!ready()) return; const t = ctx.currentTime;
    if (level < 0){ hiss(bus.crowd, t, { dur: 1.2, peak: .5, f: 500, f2: 220, q: .7 }); return; }
    hiss(bus.crowd, t, { dur, peak: .35 + .45 * level, f: 900, f2: 1400, q: .4 });
    hiss(bus.crowd, t + .05, { dur: dur * .8, peak: .25 * level, f: 2400, q: .6 });
    if (level >= 1) for (let k = 0; k < 6; k++) tone(bus.crowd, t + .1 + k * .12, { f: 1900 + Math.random() * 700, f2: 2600, type: 'sine', dur: .25, peak: .03 });   // whistles
  }

  /* ---------- effects ---------- */
  const S = {
    click(){ const t = ctx.currentTime; tone(bus.sfx, t, { f: 880, f2: 1320, dur: .06, peak: .12 }); },
    type(){ const t = ctx.currentTime; tone(bus.sfx, t, { f: 1500 + Math.random() * 300, dur: .025, peak: .03 }); },
    brick(){ const t = ctx.currentTime; tone(bus.sfx, t, { f: 220, f2: 110, dur: .22, peak: .16 }); tone(bus.sfx, t + .05, { f: 160, f2: 90, dur: .2, peak: .1, type: 'sawtooth' }); },   // wrong answer
    tick(){ const t = ctx.currentTime; tone(bus.sfx, t, { f: 1200, dur: .04, peak: .06, type: 'triangle' }); },
    // one sound per tier, getting bigger as answers get rarer
    air(){ const t = ctx.currentTime; tone(bus.sfx, t, { f: 196, f2: 98, dur: .5, peak: .2, type: 'sawtooth' }); hiss(bus.sfx, t, { dur: .35, peak: .4, f: 300, q: .5 }); roar(-1); },
    common(){ const t = ctx.currentTime; hiss(bus.sfx, t, { dur: .25, peak: .35, f: 400, f2: 150, q: .6 }); tone(bus.sfx, t, { f: 130, f2: 70, dur: .2, peak: .25, type: 'sine' }); },
    cold(){ const t = ctx.currentTime; hiss(bus.sfx, t, { dur: .25, peak: .2, f: 2500, f2: 5000, q: .5 }); tone(bus.sfx, t + .05, { f: 660, f2: 990, dur: .12, peak: .1 }); },
    // a rising whoosh + climbing arpeggio while the ball goes up; lvl 0-4, better answers sound bigger
    rise(ms, lvl){ const t = ctx.currentTime, d = Math.max(.3, (ms || 1000) / 1000), L = lvl || 0;
      tone(bus.sfx, t, { f: 140, f2: 140 * (2.2 + L * .7), dur: d, a: d * .6, peak: .035 + L * .012, type: 'sawtooth' });
      hiss(bus.sfx, t, { dur: d, peak: .05 + L * .025, f: 500, f2: 2600 + L * 1400, q: .7 });
      const steps = Math.round(d * (6 + L * 2)), base = [60, 62, 64, 67, 69, 72];
      for (let i = 0; i < steps; i++) tone(bus.sfx, t + i * d / steps, { f: hz(base[i % 6] + 12 * Math.floor(i / 6) + (L > 2 ? 5 : 0)), dur: .09, peak: .035 + .02 * (i / steps) * (1 + L * .4) }); },
    // a deep, low-pitched hit for the higher tiers when the ball lands: sub drop + low rumble, heavier for rarer answers
    boom(lvl){ const t = ctx.currentTime, L = lvl || 0;
      tone(bus.sfx, t, { f: 72 - L * 6, f2: 30, dur: .7 + L * .25, a: .01, peak: .32 + L * .06, type: 'sine' });
      tone(bus.sfx, t, { f: 55 - L * 4, f2: 41, dur: .5 + L * .2, a: .01, peak: .05 + L * .02, type: 'sawtooth' });
      hiss(bus.sfx, t, { dur: .5 + L * .3, peak: .12 + L * .04, f: 220, f2: 70, q: .9, type: 'lowpass' });
      if (L >= 2) tone(bus.sfx, t + .12, { f: 110, f2: 55, dur: .9, peak: .1, type: 'triangle' }); },
    knower(){ const t = ctx.currentTime; hiss(bus.sfx, t, { dur: .3, peak: .2, f: 1800, f2: 4500, q: .6 }); [72, 76, 79].forEach((n, i) => tone(bus.sfx, t + .3 + i * .07, { f: hz(n), dur: .14, peak: .12 })); roar(.4, 1.4); },
    student(){ const t = ctx.currentTime; hiss(bus.sfx, t, { dur: .9, peak: .18, f: 1500, f2: 6000, q: .5 }); [72, 76, 79, 84].forEach((n, i) => tone(bus.sfx, t + .55 + i * .08, { f: hz(n), dur: .18, peak: .13 })); roar(.7, 1.8); },
    world(){ const t = ctx.currentTime; hiss(bus.sfx, t, { dur: 1, peak: .2, f: 1200, f2: 7000, q: .5 }); tone(bus.sfx, t + 1, { f: 60, f2: 40, dur: .6, peak: .4, type: 'sine' });
      [76, 79, 84, 88].forEach((n, i) => tone(bus.sfx, t + 1.3 + i * .09, { f: hz(n), dur: .3, peak: .12 })); roar(1, 2.4); setTimeout(() => clip('ohyes', () => say('Ohhh, yes!')), 1050); },
    first(){ const t = ctx.currentTime; [67, 72].forEach((n, i) => tone(bus.sfx, t + i * .09, { f: hz(n), dur: .16, peak: .14 })); },
    td(){ const t = ctx.currentTime; [[60, 0], [64, .12], [67, .24], [72, .36], [67, .54], [72, .66]].forEach(([n, d]) => { tone(bus.sfx, t + d, { f: hz(n), dur: .2, peak: .14 }); tone(bus.sfx, t + d, { f: hz(n - 12), dur: .2, peak: .1, type: 'triangle' }); }); roar(1, 3); },
    bad(){ const t = ctx.currentTime; tone(bus.sfx, t, { f: 140, dur: .7, peak: .18, type: 'sawtooth' }); tone(bus.sfx, t, { f: 147, dur: .7, peak: .14, type: 'square' }); roar(-1); },
    // One Of A Kind: rocket whistle, a big boom, crackles, then the crowd erupts
    one(){ const t = ctx.currentTime; tone(bus.sfx, t + .4, { f: 500, f2: 2200, type: 'sine', dur: .85, peak: .12 }); hiss(bus.sfx, t + .4, { dur: .85, peak: .12, f: 3000, q: 2 });
      tone(bus.sfx, t + 1.25, { f: 90, f2: 30, type: 'sine', dur: 1.2, peak: .6 }); hiss(bus.sfx, t + 1.25, { dur: 1.2, peak: .7, f: 800, f2: 200, q: .4, type: 'lowpass' });
      for (let k = 0; k < 14; k++){ const d = 1.6 + Math.random() * 3; hiss(bus.sfx, t + d, { dur: .5, peak: .2, f: 600, f2: 200, q: .6, type: 'lowpass' }); for (let j = 0; j < 5; j++) hiss(bus.sfx, t + d + .3 + Math.random() * .4, { dur: .03, peak: .12, f: 5000, q: 1 }); }
      [72, 76, 79, 84, 88, 91].forEach((n, i) => tone(bus.sfx, t + 1.5 + i * .1, { f: hz(n), dur: .35, peak: .1 })); roar(1.2, 4.5); setTimeout(() => clip('unbelievable', () => say('Unbelievable!')), 1500); }
  };
  function sfx(name){ if (!ready() || !S[name]) return; S[name](); }

  const rise = (ms, lvl) => { if (ready()) S.rise(ms, lvl); };
  const boom = lvl => { if (ready()) S.boom(lvl); };
  /* Max: no music anywhere in the game. Songs, the home tune and the end-of-run chant are all off; sound effects and crowd stay. */
  const NOOP = () => () => {};
  music = () => { stopMusic(); }; lossSong = NOOP; heaveSong = NOOP; sackChant = NOOP; startMusic = () => {};
  return { music, crowd, roar, sfx, rise, boom, setVol, get vol(){ return { ...vol }; }, unlock, say, chant, sackChant, lossSong, tdCall, buzzer, swish, heaveSong, get state(){ return ctx ? ctx.state : 'off'; } };
})();
