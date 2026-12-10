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
    for (const k of ['music', 'sfx', 'crowd']){ bus[k] = ctx.createGain(); bus[k].gain.value = vol[k] * vol[k]; bus[k].connect(master); }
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
  const SACK = [[64, .75], [64, .25], [67, 1], [67, .5], [69, .5], [67, 1], [64, 2], [0, .5],
                [65, .75], [65, .25], [69, 1], [69, .5], [71, .5], [69, 1], [67, 2.5], [0, .5],
                [72, 1], [71, .5], [69, .5], [67, 1], [65, 1], [64, 3], [0, 1]];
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
     a quick lead-in, then the big call pitched up and held, with broadcast EQ and stadium echo. Original wording; no real broadcast audio. If a clip can't load, the browser's own voice says the line instead. */
  const CLIPS = { td: ['td1', 'td2', 'td3', 'td4', 'td5', 'td6', 'td7', 'td8'], ohyes: ['ohyes'], unbelievable: ['unbelievable'] }, buf = {};
  let clipsLoading = false;
  function loadClips(){
    if (clipsLoading || !ctx) return; clipsLoading = true;
    Object.values(CLIPS).flat().forEach(n => fetch('sounds/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => ctx.decodeAudioData(a)).then(b => { buf[n] = b; }).catch(() => {}));
  }
  const COMMENTARY = false;   // announcer voice off
  function clip(kind, fallback){
    if (!COMMENTARY) return;
    const names = CLIPS[kind].filter(n => buf[n]);
    if (!ready() || !names.length || vol.sfx <= 0){ if (fallback) fallback(); return; }
    const b = buf[names[Math.floor(Math.random() * names.length)]], src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    src.buffer = b; g.gain.value = .75;                                       // clear over the crowd, but not overpowering
    src.connect(g).connect(bus.sfx); src.start(t);
    for (const k of ['music', 'crowd']) if (bus[k]){ bus[k].gain.setTargetAtTime(vol[k] * vol[k] * .5, t, .06); bus[k].gain.setTargetAtTime(vol[k] * vol[k], t + b.duration + .1, .2); }
  }
  // touchdown calls: generic play-by-play lines (original wording, no real broadcast audio)
  const TD_CALLS = ['Touchdown!', 'Touchdown! Touchdown!', 'He is in! Touchdown!', 'Into the end zone. Touchdown!', 'Nobody is catching him. Touchdown!',
    'Six points! Touchdown!', 'Touchdown, Ballin!', 'Got in! Touchdown!', 'Pay dirt! Touchdown!', 'Down the sideline, he scores! Touchdown!'];
  function tdCall(){ clip('td', () => say(TD_CALLS[Math.floor(Math.random() * TD_CALLS.length)], { anyVoice: true, pitch: .75 + Math.random() * .35, rate: 1 + Math.random() * .15 })); }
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

  return { music, crowd, roar, sfx, setVol, get vol(){ return { ...vol }; }, unlock, say, chant, sackChant, tdCall, get state(){ return ctx ? ctx.state : 'off'; } };
})();
