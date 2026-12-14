{
const STATIC = window.BALLIN_QUESTIONS, GEN = window.BALLIN_GEN || [], ROSTER = window.BALLIN_ROSTER || [], EXTRA = window.BALLIN_EXTRA || [];
// no year ranges on soccer: the hand-written Ballon d'Or question uses the full all-time list instead of 1990-2024
{ const bd = STATIC.find(q => q.id === 'ballon-dor'), all = GEN.find(q => q.id === 'g:ballon:all');
  if (bd && all){ bd.prompt = all.prompt; bd.answers = all.answers; } }
// "Name a player who played for <country> at a World Cup / Euro": only these countries are ever asked (Max's list)
const NATION_OK = new Set(['Italy', 'France', 'Belgium', 'United States', 'Mexico', 'Poland', 'Sweden', 'Spain', 'Portugal', 'Argentina', 'Morocco', 'Netherlands', 'England']);
const cutNation = q => q.kind === 'nation' && !NATION_OK.has(q.label);
const ALLQ = STATIC.concat(GEN, ROSTER, EXTRA), Q = ALLQ.filter(q => !cutNation(q));   // hand-written + generated award histories + real team rosters and squads                       // hand-written questions + thousands of generated year-range ones
// hand-written questions that cover the same history as a generated set (so one game never asks both)
const STATIC_TOPIC = { 'nba-mvp': 'nbamvp', 'finals-mvp': 'finalsmvp', 'nba-no1': 'nbano1', 'nba-roy': 'nbaroy', 'heisman': 'heisman', 'nfl-mvp': 'nflmvp',
  'sb-mvp-qb': 'sbmvp', 'sb-mvp-nonqb': 'sbmvp', 'cy-young': 'cy', 'mlb-mvp': 'mlbmvp', 'ballon-dor': 'ballon', 'nhl-hart': 'hart', 'stanley-1990': 'stanley', 'ws-2000': 'ws', 'ws-all-time': 'ws',
  'conn-smythe': 'connsmythe', 'pl-golden-boot': 'plboot', 'ucl-winners': 'ucl', 'march-madness': 'ncaab', 'sb-coach': 'sbcoach' };
const topicOf = q => q.topic || STATIC_TOPIC[q.id] || q.id;
const PLAYS = 7, SECONDS = 30, START = 50;          // 7 plays a drive, from the 50-yard line
// Dev updates on the home page's Developers note: Max's "(X2)" messages, newest first, with when he posted them (Central time)
const DEV_UPDATES = [
  { t: 'Dec 10, 2026 · 6:36 PM CT', title: 'Quality of life: animation intensity and audio sliders', text: 'quality of life changes have been added (Animation intensity slider) in the settings bar you may adjust the animation intesity to make the game less in your face. also an audio slider has been added to do the same' },
  { t: 'Dec 10, 2026 · 5:55 PM CT', title: 'Unlimited going pay to play + Your sport coming soon', text: 'Unlimited mode will be pay to play in about a week or so, for 2-5 dollars (Just a heads up) and coming soon is your sport only mode!' },
];
const NEW_DAY = 345;   // pool additions (Dec 2026) only reach dailies from this number on, so dailies already out stay identical
// shown daily number: Max restarted the count so Dec 11 2026 (UTC) is Ballin #2; the puzzles still come from dayNum()
const dailyNo = d => d - 342;
const EPOCH = Date.UTC(2026, 0, 1);                 // Ballin #1 = Jan 1 2026 (UTC)
const PRICES = { knockout: "$2", unlimited: "$1", sport: "$1", allSports: "$5" }; // shown on cards; payments not wired up
const BONUS = { first: 10, td: 70, fg: 30 };        // points on top of rarity points
const app = document.getElementById('app');
const byId = Object.fromEntries(ALLQ.map(q => [q.id, q]));   // every question, so old results still show

/* ---------- helpers ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d){ try { const v = localStorage.getItem('ballin:'+k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v){ try { localStorage.setItem('ballin:'+k, JSON.stringify(v)); } catch {} }
};
function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(arr, r = Math.random){ const a = arr.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/&/g,' and ').replace(/\b(the|fc|afc)\b/g,'').replace(/[^a-z0-9]/g,'');
function lev(a, b){ const m = a.length, n = b.length; let p = Array.from({length:n+1},(_,i)=>i);
  for (let i = 1; i <= m; i++){ const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j]+1, c[j-1]+1, p[j-1]+(a[i-1]===b[j-1]?0:1)); p = c; } return p[n]; }
const sum = (rs, k = 'pts') => rs.reduce((a, r) => a + (r[k] || 0), 0);
const ordinal = n => n + (['th','st','nd','rd'][(n % 100 - 20) % 10] || ['th','st','nd','rd'][n % 100] || 'th');
const current = { cleanup: [] };
const SND = (n) => { if (window.BallinAudio) BallinAudio.sfx(n); };
const later = (fn, ms) => { const t = setTimeout(fn, ms); current.cleanup.push(() => clearTimeout(t)); };
function hud(v){ const el = document.getElementById('hud'); if (!el) return; if (v == null){ el.hidden = true; return; }
  el.hidden = false; const b = document.getElementById('hudv'); if (b.textContent !== String(v)){ b.textContent = v; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }

/* Rarity: answers are ordered most → least common; share follows a Zipf curve.
   Most common answer = 0 pts, rarest answer = 100 pts. */
/* name suffixes and quoted nicknames don't have to be typed (Jr., Sr., III, 'Night Train') */
const unsuf = n => n.replace(/["'‘’“”][^"'‘’“”]+["'‘’“”]/g, ' ').replace(/,?\s+(jr|sr|ii|iii|iv|v)\.?$/i, '');
function scored(q){
  if (q._s) return q._s;
  const w = q.answers.map((_, i) => 1 / Math.pow(i + 1, 0.9)), tot = w.reduce((a, b) => a + b, 0);
  const pmax = w[0] / tot, span = 1 - w[w.length - 1] / w[0];
  return q._s = q.answers.map((names, i) => { const p = w[i] / tot; return { name: names[0], keys: [...new Set(names.flatMap(n => [norm(n), norm(unsuf(n))]))], pts: Math.round(100 * (1 - p / pmax) / span) }; });
}
const NICK = (Object.entries({ michael: 'mike mikey', vladimir: 'vlad', christopher: 'chris', christian: 'chris', matthew: 'matt', alexander: 'alex', nicholas: 'nick', thomas: 'tom tommy', james: 'jim jimmy jamie', robert: 'bob bobby rob robbie', william: 'bill billy will willie', daniel: 'dan danny', joseph: 'joe joey', joshua: 'josh', benjamin: 'ben', samuel: 'sam sammy', anthony: 'tony', steven: 'steve', stephen: 'steve', david: 'dave', edward: 'ed eddie', richard: 'rich rick ricky dick', charles: 'charlie chuck', kenneth: 'ken kenny', jonathan: 'jon', johnathan: 'jon', zachary: 'zach zack', jacob: 'jake', patrick: 'pat', timothy: 'tim', gregory: 'greg', andrew: 'andy drew', donald: 'don', ronald: 'ron', lawrence: 'larry', frederick: 'fred', gerald: 'jerry', jeffrey: 'jeff', douglas: 'doug', raymond: 'ray', theodore: 'ted teddy', nathaniel: 'nate', nathan: 'nate', cameron: 'cam', maximilian: 'max', giannis: 'greek' })
  .flatMap(([full, ss]) => ss.split(' ').map(n => [n, full]))
  .reduce((m, [n, full]) => (m[n] = [...(m[n] || []), full], m), {}))
  ;
function judge(q, text){
  const t = norm(text || ''), t2 = norm(unsuf(text || '')); if (!t) return null;
  const list = scored(q);
  let hit = list.find(a => a.keys.includes(t) || a.keys.includes(t2));
  if (!hit) for (const a of list) for (const k of a.keys){
    const tol = k.length >= 13 ? 3 : k.length >= 8 ? 2 : k.length >= 5 ? 1 : 0;
    if (tol && lev(t, k) <= tol){ hit = a; break; }
  }
  if (!hit && !judge.nick){   /* short first names: Mike = Michael, Vlad = Vladimir, Chris = Christopher ... */
    const w = (text || '').trim().split(/\s+/), alt = NICK[(w[0] || '').toLowerCase().replace(/\./g, '')];
    if (alt && w.length > 1){ judge.nick = true; try { for (const f of alt){ hit = judge(q, [f, ...w.slice(1)].join(' ')); if (hit) break; } } finally { judge.nick = false; } }
  }
  return hit || null;
}


/* Live check (Max): an answer that isn't on a roster question's list gets looked up online (verify.js) before it's called wrong.
   A player who checks out counts as a deep cut: placed just above the single rarest answer. */
function liveCheck(q, text, inp, msg, isDone, ok, miss){
  const V = window.BALLIN_VERIFY, p = V && V(q, text);
  if (!p || !q.roster || !['team', 'div', 'gs5'].includes(q.kind) || text.trim().split(/\s+/).length < 2) return miss();
  inp.disabled = true; msg.textContent = 'Checking the record books…';
  p.then(name => {
    if (isDone()) return; inp.disabled = false; msg.textContent = '';
    if (!name) { miss(); inp.focus(); return; }
    const list = scored(q), have = judge(q, name);
    if (have) return ok(have);
    const last = list[list.length - 1], h = { name, keys: [...new Set([norm(name), norm(unsuf(name)), norm(text)])], pts: last ? last.pts : 100, live: true };
    list.splice(Math.max(0, list.length - 1), 0, h); ok(h);
  });
}

// autofill: when what you've typed is close to (but not quite) a name on the list, offer that name with a question mark
function suggest(q, text){
  // middle strength (Max): finishes a name once you've typed most of it (70%+, at most one slip), or fixes a
  // misspelled full name; never from a last name alone or a short start of a name
  const t = norm(text || ''); if (t.length < 4 || judge(q, text)) return null;
  let best = null, bd = 99;
  {
    const w = norm1(text).split(' '); if (w.length >= 2 && w[0].length >= 2){
      const first = w[0], rest = w.slice(1).join('');
      if (rest.length >= 2) for (const a of scored(q)){
        const nw = norm1(unsuf(a.name)).split(' '); if (nw.length < 2 || nw[0] !== first) continue;
        const last = nw.slice(1).join(''); if (rest.length >= last.length) continue;
        const pre = last.slice(0, rest.length);
        const close = pre === rest || (rest.length >= 3 && lev(rest, pre) <= 1) || (rest.length >= 3 && Math.abs(rest.length - last.length) <= 2 && rest.slice(-2) === last.slice(-2) && lev(rest, last) <= 2);   // rhymes / close
        if (close){ best = a; break; }
      }
    }
  }
  if (best) return best;
  for (const a of scored(q)) for (const k of a.keys){
    if (k.length < 6) continue;
    let d = 99;
    if (t.length >= 6 && t[0] === k[0] && t.length >= Math.ceil(k.length * .7) && t.length < k.length) d = lev(t, k.slice(0, t.length)) + .5;   // finishing a name
    if (Math.abs(t.length - k.length) <= 2) d = Math.min(d, lev(t, k));                                    // fixing a spelling
    if (d <= Math.max(1.5, Math.round(k.length * .2)) && d < bd){ bd = d; best = a; }
  }
  return best;
}
const norm1 = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();

/* Autofill, buffed (Max): up to 3 names as you type. Matches the start of a full name or of any first/last name
   from 3 letters, forgives a slip or two, and fixes misspelled full names. Tab or tap fills; arrows pick; Enter on a
   picked name fills it and answers. */
function suggestions(q, text){
  const t = norm1(text || ''), tc = t.replace(/ /g, ''); if (tc.length < 4) return [];   /* nerfed a little (Max): 4 letters, 2 names, fewer typo matches */
  const out = [], list = scored(q);
  list.forEach((a, rank) => {
    let best = 99;
    for (const nm of new Set([a.name, ...(q.answers[rank] || []).slice(1)])){
      const full = norm1(unsuf(nm)), fc = full.replace(/ /g, ''), words = full.split(' ');
      if (!fc) continue;
      if (fc === tc){ best = -1; break; }
      if (fc.startsWith(tc)) best = Math.min(best, 0);
      else if (words.some(w => w === tc)) best = Math.min(best, .8);   /* a whole first or last name */
      else if (words.some(w => w.length > tc.length && w.startsWith(tc))) best = Math.min(best, 1);
      if (best <= 0) continue;
      const tw = t.split(' ');
      if (tw.length >= 2 && words.length >= 2 && tw[0] === words[0]){ const rest = tw.slice(1).join(''), last = words.slice(1).join('');
        if (rest.length >= 1 && (last.startsWith(rest) || (rest.length >= 3 && lev(rest, last.slice(0, rest.length)) <= 1))) best = Math.min(best, .5); }
      const slip = tc.length >= 9 ? 2 : tc.length >= 5 ? 1 : 0;
      if (slip && tc.length < fc.length){ const d = lev(tc, fc.slice(0, tc.length)); if (d <= slip) best = Math.min(best, 2 + d); }
      if (Math.abs(tc.length - fc.length) <= 3){ const d = lev(tc, fc); if (d <= Math.max(2, Math.round(fc.length * .25))) best = Math.min(best, 2 + d); }
    }
    if (best < 99) out.push({ a, s: best, rank });
  });
  out.sort((x, y) => x.s - y.s || x.rank - y.rank);
  if (out.length && out[0].s <= 1) for (let k = out.length - 1; k >= 0; k--) if (out[k].s >= 3) out.splice(k, 1);   /* fuzzy word matches only when nothing closer */
  const seen = new Set(); return out.filter(o => !seen.has(o.a.name) && seen.add(o.a.name)).slice(0, 2).map(o => o.a);
}
function autofill(inp, host, q){
  const box = document.createElement('div'); box.className = 'sugg'; box.hidden = true; box.setAttribute('role', 'listbox'); host.appendChild(box);
  let items = [], sel = -1;
  const draw = () => { box.innerHTML = items.map((a, i) => `<button type="button" class="sg${i === sel ? ' on' : ''}" data-i="${i}">${esc(a.name)}</button>`).join('') + '<small>TAB</small>'; box.hidden = !items.length; };
  const fill = i => { const a = items[i]; if (!a) return false; inp.value = a.name; items = []; sel = -1; draw(); inp.focus(); return true; };
  box.addEventListener('pointerdown', e => { const b = e.target.closest('.sg'); if (b){ e.preventDefault(); fill(+b.dataset.i); } });
  inp.addEventListener('input', () => { items = suggestions(q, inp.value); sel = -1; draw(); });
  inp.addEventListener('keydown', e => {
    if (!items.length) return;
    if (e.key === 'Tab'){ e.preventDefault(); fill(sel < 0 ? 0 : sel); }
    else if (e.key === 'ArrowDown'){ e.preventDefault(); sel = (sel + 1) % items.length; draw(); }
    else if (e.key === 'ArrowUp'){ e.preventDefault(); sel = (sel - 1 + items.length) % items.length; draw(); }
    else if (e.key === 'Enter' && sel >= 0){ fill(sel); }   // fills, then the form submits it
    else if (e.key === 'Escape'){ items = []; draw(); }
  });
  return box;
}

/* ---------- tiers → yards ----------
   A drive starts at the 50, so it is 50 yards to score. Common answers barely move the chains; only a run of rare answers scores. */
const TIERS = {
  air:     { key: 'air', name: 'Sacked',            cls: 't-air',  sq: '⬛' },
  common:  { key: 'common', name: 'Stuffed',      cls: 't-com',  sq: '⬜' },
  cold:    { key: 'cold', name: 'Screen Pass',           cls: 't-cold', sq: '🟦' },
  knower:  { key: 'knower', name: 'Good Pull',           cls: 't-know', sq: '🟩' },
  student: { key: 'student', name: 'Big Play', cls: 't-stu',  sq: '🟧' },
  world:   { key: 'world', name: 'World Class',         cls: 't-wc',   sq: '🟨' },
  one:     { key: 'one', name: 'One Of A Kind',         cls: 't-one',  sq: '🎆' }   // hidden tier: never listed on the home page
};
/* Tiers by where the answer sits in the list, from most common (0%) to rarest (100%):
   Stuffed = the most common 7%, Screen Pass = next 13%, Good Pull = next 30%, Big Play = next 35%,
   World Class = the rarest 15% (except the very last), One Of A Kind = the single rarest answer. */
function placeOf(q, hitName){
  if (!hitName || !q) return null;
  const list = scored(q), i = list.findIndex(a => a.name === hitName);
  return i < 0 ? null : { i, n: list.length, f: list.length > 1 ? i / (list.length - 1) : 1 };   // f: 0 = most common, 1 = rarest
}
const BANDS = [['common', 0, .07], ['cold', .07, .20], ['knower', .20, .50], ['student', .50, .85], ['world', .85, 1]];   // generous
// You're the Manager is about 10 points more generous: World Class = rarest 25%, Big Play = next 35%, Good Pull = next 28%, Screen Pass = next 8%, Bad Footing = most common 4%
const SOC_BANDS = [['common', 0, .04], ['cold', .04, .12], ['knower', .12, .40], ['student', .40, .75], ['world', .75, 1]];
const bands = () => SOC ? SOC_BANDS : BANDS;
function tierOf(q, hitName){
  const p = placeOf(q, hitName);
  if (!p) return TIERS.air;
  if (p.i === p.n - 1) return TIERS.one;                    // the single rarest answer: One Of A Kind
  const B = bands(), b = B.find(([, lo, hi]) => p.f < hi) || B[B.length - 1];
  return TIERS[b[0]];
}
function yardsFor(q, hit){
  const t = tierOf(q, hit && hit.name), p = placeOf(q, hit && hit.name);
  if (t === TIERS.air) return -5;                           // sack
  if (t === TIERS.world || t === TIERS.one) return 35;      // World Class breaks a long one (One Of A Kind is a TD in the drive)
  const [, lo, hi] = bands().find(b => b[0] === t.key), k = Math.min(1, Math.max(0, (p.f - lo) / (hi - lo)));
  const [a, b] = { common: [0, 2], cold: [3, 5], knower: [8, 11], student: [12, 18] }[t.key];
  return Math.round(a + (b - a) * k);                       // rarer inside the band = a few more yards
}
let SOC = false;   // true during "You're the Manager" (soccer): same game, soccer words and a soccer pitch
const SOC_NAME = { air: 'Tackled', common: 'Bad Footing', cold: 'Short Pass', knower: 'Well In', student: 'Man of the Match', world: 'World Class', one: 'Puskas Goal' };
const tname = t => SOC && SOC_NAME[t.key] ? SOC_NAME[t.key] : t.name;
const chip = t => `<em class="chip ${t.cls}">${tname(t)}</em>`;
const yd = n => (n > 0 ? '+' : '') + n + (SOC ? ' M' : ' YDS');
const spot = y => SOC ? (y >= 100 ? 'in the net' : y <= 0 ? 'own goal' : `${100 - y}m out`) : y >= 100 ? 'the end zone' : y <= 0 ? 'your end zone' : y === 50 ? 'the 50' : y < 50 ? `OWN ${y}` : `OPP ${100 - y}`;

/* ---------- the drive ---------- */
const SOC_START = 40;   // You're the Manager kicks off 60m out
function newDrive(start = START){ return { ball: start, down: 1, ltg: start + 10, plays: [], firstDowns: 0, over: null, trail: [start] }; }
function runPlay(d, yds, moveChains){   // moveChains: Big Play / World Class always earn a first down
  const from = d.ball; let to = Math.max(0, Math.min(100, from + yds)), ev = null;
  if (to >= 100){ ev = 'td'; d.over = 'td'; }
  else if (to <= 0){ ev = 'safety'; d.over = 'safety'; }
  else if (to >= d.ltg || moveChains){ ev = 'first'; d.firstDowns++; d.down = 1; d.ltg = Math.min(to + 10, 100); }
  else { d.down++; if (d.down > 4){ ev = 'turnover'; d.over = 'turnover'; } }
  d.ball = to; d.trail.push(to);
  if (!d.over && d.plays.length + 1 >= PLAYS) d.over = to >= 65 ? 'fg' : 'punt';   // out of plays: kick it
  return { from, to, ev };
}
const downText = d => SOC ? `attack ${d.down} of 4` : `${ordinal(d.down)} & ${d.ltg >= 100 ? 'Goal' : d.ltg - d.ball}`;
const RESULT_FB = { td: 'TOUCHDOWN', fg: 'FG', punt: 'PUNT', turnover: 'TURNOVER', safety: 'SAFETY' };
// You're the Manager win screen: a random terrace / football-meme line instead of plain GOAL
const WIN_SOC = ['THAT TASTES LIKE PROMOTION!', 'ONE WORD: PURE CLASS.', 'WHAT A HIT, SON! WHAT A HIT!', 'SIUUU!', 'TOP BINS!', 'ABSOLUTE SCENES!', 'LIMBS!',
  'GET IN THERE!', 'THE BOYS ARE ON THE BUS!', 'BOTTLED IT? NOT TODAY.', 'NOBODY SAW THAT COMING!', 'PUT IT ON THE TELLY!', 'BACK OF THE NET!', 'GIVE THAT MAN A CONTRACT!', 'TEXTBOOK. ABSOLUTELY TEXTBOOK.'];
const RESULT_SOC = { td: 'GOAL', fg: 'NO GOAL', punt: 'NO GOAL', turnover: 'NO GOAL', safety: 'NO GOAL' };
const RESULT = new Proxy({}, { get: (_, k) => (SOC ? RESULT_SOC : RESULT_FB)[k] });
const tdIn = d => d.over === 'td' ? d.plays.length : null;          // the score: how many plays it took to reach the end zone
const plays = n => `${n} play${n === 1 ? '' : 's'}`;
const resultLine = d => d.over === 'td' ? `TOUCHDOWN in ${plays(d.plays.length)}` : RESULT[d.over];
const drivePts = d => sum(d.plays);
/* Points by exact place in the answer list: N answers, most common = place 1, rarest = place N.
   Place r scores 110 x r / N (45th of 50 = 99), and the single rarest answer scores 1000. Sacked = 0. */
function placePts(q, hitName){
  if (!q || !hitName) return 0;
  const list = scored(q), i = list.findIndex(a => a.name === hitName);
  if (i < 0) return 0;
  return i === list.length - 1 ? 1000 : Math.max(1, Math.round(110 * (i + 1) / list.length));
}

/* ---------- daily schedule (midnight Central, rolls over every day; no question repeats until the whole bank is used) ---------- */
// Since Dec 2026 the daily resets at midnight Central time (America/Chicago, so CST/CDT), per Max.
// The day number is the Chicago calendar date counted from Jan 1 2026, plus one, so the puzzle that went live
// at 00:00 UTC on Dec 11 (Ballin #2) simply stays up until midnight Central, and nothing is skipped or repeated.
const CT_FMT = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
const ctParts = ms => { const o = {}; CT_FMT.formatToParts(new Date(ms)).forEach(p => { if (p.type !== 'literal') o[p.type] = +p.value; }); return o; };
const dayNum = (ms = Date.now()) => { const c = ctParts(ms); return Math.round((Date.UTC(c.year, c.month - 1, c.day) - EPOCH) / 864e5) + 1; };
// 7 questions with no two from the same history: `nStatic` hand-written ones, the rest generated
function pick7(r, statics, gens, nStatic = 4){
  const out = [], topics = new Set(), add = q => { out.push(q); topics.add(topicOf(q)); };
  for (const q of shuffle(statics, r)){ if (out.length >= nStatic) break; if (!topics.has(topicOf(q))) add(q); }
  for (const q of shuffle(gens, r)){ if (out.length >= PLAYS) break; if (!topics.has(topicOf(q))) add(q); }
  for (const q of shuffle(statics.concat(gens), r)){ if (out.length >= PLAYS) break; if (!out.includes(q)) add(q); }
  return shuffle(out, r);
}
// daily: 4 hand-written questions (none repeats until the whole bank is used) + 3 generated ones picked by the date
/* Dailies already played are frozen (daily-frozen.js): same questions in the same order, whatever the pool does later */
const FROZEN = window.BALLIN_FROZEN_DAYS || {}, QBYID = new Map(ALLQ.map(q => [q.id, q]));
const qById = id => QBYID.get(id) || (window.BALLIN_ROSTER_BYID && window.BALLIN_ROSTER_BYID(id)) || null;
function dayQuestions(d){
  if (FROZEN[d]){ const qs = FROZEN[d].map(qById); if (qs.every(Boolean)) return qs; }
  const out = [], topics = new Set(), N = 4;
  for (let k = 0; k < N; k++){
    const slot = d * N + k, cycle = Math.floor(slot / STATIC.length);
    let q = shuffle(STATIC, rng(cycle * 7919 + 17))[slot % STATIC.length];
    if (out.includes(q) || topics.has(topicOf(q))) q = shuffle(STATIC, rng(d * 31 + k)).find(x => !out.includes(x) && !topics.has(topicOf(x)));
    out.push(q); topics.add(topicOf(q));
  }
  const r = rng(d * 977 + 3), hk = rng(d * 131 + 7);
  // from Ballin #345 on, two of the seven are roster questions (earlier dailies keep the mix they were played with)
  if (d >= 344 && ROSTER.length){ const keep = out.splice(0, 3); out.length = 0; topics.clear(); keep.forEach(q => { out.push(q); topics.add(topicOf(q)); });
    let n = 0; for (const q of shuffle(ROSTER, rng(d * 613 + 11))){ if (n >= 2) break; if (q.size <= 160 && !cutNation(q) && !(q.minor && d >= NEW_DAY) && !(q.kind === 'od' && d >= NEW_DAY) && !topics.has(topicOf(q)) && (d < 344 || (isRecent(q) && (q.sport !== 'Hockey' || hk() > HOCKEY_SKIP)))){ out.push(q); topics.add(topicOf(q)); n++; } } }
  for (const q of shuffle(d < 344 ? GEN.filter(q => !q.short && !q.fresh) : d < NEW_DAY ? GEN.filter(q => !q.fresh) : GEN, r)){ if (out.length >= PLAYS) break; if (!topics.has(topicOf(q)) && (d < 344 || (isRecent(q) && (q.sport !== 'Hockey' || hk() > HOCKEY_SKIP)))){ out.push(q); topics.add(topicOf(q)); } }
  if (d >= NEW_DAY){   /* Max: no questions with fewer than 20 possible answers (new dailies only) */
    const keep = out.filter(q => q.answers.length >= 20), tp = new Set(keep.map(topicOf));
    for (const q of shuffle([].concat(STATIC, GEN), rng(d * 389 + 5))){ if (keep.length >= out.length) break; if (q.answers.length >= 20 && !keep.includes(q) && !tp.has(topicOf(q)) && (isRecent(q) || q.sport !== 'Hockey')){ keep.push(q); tp.add(topicOf(q)); } }
    out.length = 0; out.push(...keep);
  }
  return shuffle(out, r);
}
const dateLabel = d => new Date(EPOCH + (d - 1) * 864e5).toLocaleDateString(undefined, { timeZone:'UTC', month:'short', day:'numeric', year:'numeric' });
function countdown(){ const now = Date.now(), c = ctParts(now), ms = 864e5 - ((c.hour % 24) * 3600 + c.minute * 60 + c.second) * 1000 - now % 1000;   /* until midnight Central */ const h = Math.floor(ms/36e5), m = Math.floor(ms%36e5/6e4), s = Math.floor(ms%6e4/1e3);
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`; }

/* ---------- one question in a card (knockout): 30s clock, keep guessing until correct or time runs out ---------- */
function askQuestion(mount, q, onAnswer){
  mount.innerHTML = `<span class="tag">${esc(q.sport)}</span><h2 class="q">${esc(q.prompt)}</h2>
    <div class="clock"><div class="timer"><i id="tb"></i></div><b id="secs">${SECONDS}</b></div>
    <form class="ans" id="f"><input id="in" autocomplete="off" autocapitalize="words" placeholder="Rarest answer wins…" aria-label="Your answer"><button class="btn">${SOC ? 'Kick' : 'Snap'}</button></form>
    <div class="msg" id="msg" aria-live="polite"></div><div class="misses" id="miss"></div>`;
  const inp = mount.querySelector('#in'), msg = mount.querySelector('#msg'), missEl = mount.querySelector('#miss');
  const tb = mount.querySelector('#tb'), secs = mount.querySelector('#secs');
  inp.focus(); const form = mount.querySelector('#f'); form.style.position = 'relative'; const sug = autofill(inp, form, q);
  const misses = [], end = Date.now() + SECONDS * 1000;
  let done = false;
  const tick = setInterval(() => {
    const left = Math.max(0, end - Date.now());
    tb.style.width = (left / (SECONDS * 10)) + '%'; secs.textContent = Math.ceil(left / 1000);
    secs.classList.toggle('low', left < 5000);
    if (left <= 0) finish(null, null);
  }, 100);
  current.cleanup.push(() => clearInterval(tick));
  function finish(text, hit){ if (done) return; done = true; clearInterval(tick); inp.disabled = true; onAnswer(text, hit); }
  mount.querySelector('#f').addEventListener('submit', e => {
    e.preventDefault(); if (done) return;
    const text = inp.value.trim(); if (!text){ msg.textContent = 'Type an answer first.'; return; }
    const hit = judge(q, text);
    if (hit) return finish(text, hit);
    const miss = () => { misses.push(text); inp.value = ''; sug.hidden = true; msg.textContent = 'Incomplete! Not a correct answer. Run it back.';
      missEl.innerHTML = misses.map(m => `<span>✗ ${esc(m)}</span>`).join('');
      inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); };
    liveCheck(q, text, inp, msg, () => done, h => finish(text, h), miss);
  });
}

/* ---------- a drive screen (daily + unlimited): the field is the whole background ---------- */
const ZONES = [
  [10, 'BACKED UP', 'deep in your own end. no room for errors.'],
  [40, 'OWN TERRITORY', 'plenty of grass ahead.'],
  [50, 'APPROACHING MIDFIELD', 'the 50 is in sight.'],
  [51, 'MIDFIELD', 'right on the 50. half the field to go.'],
  [65, 'PLUS TERRITORY', 'across midfield. keep the chains moving.'],
  [80, 'FIELD GOAL RANGE', 'a kick is on the table.'],
  [101, 'THE RED ZONE', 'only the deep cuts punch it in.']
];
const ZONES_SOC = [
  [30, 'OWN HALF', 'deep in your own half. build from the back.'],
  [50, 'MIDFIELD', 'win the middle of the park.'],
  [66, 'OPPOSITION HALF', 'push the lines up.'],
  [84, 'FINAL THIRD', 'the box is in sight.'],
  [101, 'IN THE BOX', 'only the deep cuts find the net.']
];
const zoneOf = y => { const Z = SOC ? ZONES_SOC : ZONES; return Z.find(z => y < z[0]) || Z[Z.length - 1]; };
const RING = 2 * Math.PI * 26;

// one prompt: centred question box + bottom bar (circular clock, answer box, HINT, SNAP)
// one hint per drive: shows the first letter of each word of a deep-cut answer, the rest as blanks ("S____ C____")
function hintFor(q){
  const list = scored(q), lo = Math.floor(list.length * .55), hi = Math.max(lo, list.length - 2);
  const a = list[lo + Math.floor(Math.random() * (hi - lo + 1))] || list[0];
  return a.name.split(' ').map(w => w[0] + w.slice(1).replace(/[A-Za-zÀ-ÿ0-9]/g, '_')).join(' ');
}
function askDrive(qb, bar, q, onAnswer, hint = '▲ rarer answers gain more yards ▲', hints = { left: 0 }){
  q._hinted = false;
  qb.innerHTML = `<span class="cat">${esc(q.sport)}</span><h2 class="qq">${esc(q.prompt)}</h2>${q.teams ? `<p class="qteams">${q.teams.map(esc).join(' · ')}</p>` : ''}
    <p class="qhint">${hint}</p><div class="msg" id="msg" aria-live="polite"></div><div class="misses" id="miss"></div>`;
  bar.innerHTML = `<div class="ring" aria-hidden="true"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" class="rb"/><circle cx="30" cy="30" r="26" class="rf" id="rf" stroke-dasharray="${RING}"/></svg><b id="secs">${SECONDS}</b></div>
    <input id="in" autocomplete="off" autocapitalize="words" placeholder="type one answer…" aria-label="Your answer">
    <button type="button" class="pass hintb" id="hintb" title="Show part of a deep-cut answer (1 per drive)" ${hints.left > 0 ? '' : 'disabled'}>HINT<small>${hints.left}</small></button><button type="button" class="pass idkb" id="idkb" title="Don't know it? Give up this play (counts as no answer)">IDK</button><button class="btn snap">${SOC ? 'KICK' : 'SNAP'}</button>`;
  const inp = bar.querySelector('#in'), msg = qb.querySelector('#msg'), missEl = qb.querySelector('#miss');
  const rf = bar.querySelector('#rf'), secs = bar.querySelector('#secs'), ring = bar.querySelector('.ring');
  if (matchMedia('(pointer:fine)').matches) inp.focus();
  const sug = autofill(inp, bar, q);
  const misses = [], end = Date.now() + SECONDS * 1000;
  let done = false;
  const tick = setInterval(() => {
    const left = Math.max(0, end - Date.now());
    rf.style.strokeDashoffset = RING * (1 - left / (SECONDS * 1000)); secs.textContent = Math.ceil(left / 1000);
    ring.classList.toggle('low', left < 5000);
    const sec = Math.ceil(left / 1000); if (sec <= 5 && sec > 0 && sec !== tick.last){ tick.last = sec; SND('tick'); }
    if (left <= 0) finish(null, null);
  }, 100);
  current.cleanup.push(() => clearInterval(tick));
  function finish(text, hit){ if (done) return; done = true; clearInterval(tick); bar.onsubmit = null; inp.disabled = true; bar.querySelectorAll('button').forEach(b => b.disabled = true); onAnswer(text, hit); }
  bar.querySelector('#idkb').onclick = () => { if (done) return; SND('click'); finish(null, null); };   // IDK: give up the play, same as the clock running out
  bar.querySelector('#hintb').onclick = () => {
    if (done || hints.left <= 0) return;
    hints.left--; SND('click'); q._hinted = true;   /* a hinted answer tops out at 3 Pointer (Max) */
    const hb = bar.querySelector('#hintb'); hb.disabled = true; hb.querySelector('small').textContent = '0';
    qb.querySelector('.qhint').innerHTML = `HINT: <b class="hintw">${esc(hintFor(q))}</b>`;
    inp.focus();
  };
  bar.onsubmit = e => {
    e.preventDefault(); if (done) return;
    const text = inp.value.trim(); if (!text){ msg.textContent = 'Type an answer first.'; return; }
    const hit = judge(q, text);
    if (hit) return finish(text, hit);
    const miss = () => { misses.push(text); inp.value = ''; sug.hidden = true; msg.textContent = 'Incomplete! Run it back.'; SND('brick');
      missEl.innerHTML = misses.map(m => `<span>✗ ${esc(m)}</span>`).join('');
      inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); };
    liveCheck(q, text, inp, msg, () => done, h => finish(text, h), miss);
  };
}

/* ONE OF A KIND: fade to black, a rocket climbs and bursts cartoon-style, fireworks across the screen,
   ONE OF A KIND flashing gold and white with the TOUCHDOWN graphic under it */
function oneOfAKind(host, sub = null){
  return new Promise(resolve => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ov = document.createElement('div'); ov.className = 'ooak';
    ov.innerHTML = `<canvas></canvas><div class="ooak-t"><b class="o1">${SOC ? 'PUSKAS GOAL' : 'ONE OF A KIND'}</b><b class="o2">${sub || (SOC ? 'SENSATIONAL' : 'TOUCHDOWN')}</b></div>`;
    host.appendChild(ov);
    const cv = ov.querySelector('canvas'), S = 3, W = Math.ceil(host.clientWidth / S), H = Math.ceil(host.clientHeight / S);
    cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const COLS = ['#ffd23f', '#ffffff', '#fff1a8', '#ff2e88', '#29e7ff', '#ffb000'];
    const parts = [], rx = W / 2, top = H * .36, t0 = performance.now();
    let burst = false, nextFw = 1500, raf;
    const pop = (x, y, n, sp, cols, life = 1400) => { for (let k = 0; k < n; k++){ const a = Math.PI * 2 * k / n + Math.random() * .2, v = sp * (.6 + Math.random() * .5);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: cols[k % cols.length], b: performance.now(), life: life * (.7 + Math.random() * .5) }); } };
    const star = (x, y, r, pts, rot, fill, line) => { g.beginPath(); for (let k = 0; k < pts * 2; k++){ const rr = k % 2 ? r * .5 : r, a = rot + Math.PI * k / pts; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 2; g.strokeStyle = line; g.stroke(); };
    const END = reduced ? 1800 : 5200;
    if (reduced) ov.classList.add('txt', 'td');
    const frame = now => {
      const el = now - t0; g.clearRect(0, 0, W, H);
      g.fillStyle = `rgba(0,0,0,${Math.min(.94, el / 400 * .94)})`; g.fillRect(0, 0, W, H);
      if (!reduced){
        // the rocket climbing from the bottom with a sparkling tail
        if (el > 400 && el < 1250){ const k = (el - 400) / 850, e = 1 - (1 - k) ** 2, y = H + 6 - (H + 6 - top) * e, x = rx + Math.sin(k * 9) * 1.5;
          g.fillStyle = '#ff2e88'; g.fillRect(x - 1, y - 4, 3, 7); g.fillStyle = '#fff'; g.fillRect(x, y - 6, 1, 2); g.fillStyle = '#ffd23f'; g.fillRect(x - 2, y + 2, 5, 1);
          if (Math.random() < .9) parts.push({ x: x + (Math.random() - .5) * 2, y: y + 4, vx: (Math.random() - .5) * .3, vy: .4 + Math.random() * .5, c: Math.random() < .5 ? '#ffd23f' : '#ff9a1f', b: now, life: 500 }); }
        // cartoon explosion: white flash, jagged star that swells and fades, then a big ring of sparks
        if (el >= 1250 && !burst){ burst = true; pop(rx, top, 48, 1.6, ['#ffd23f', '#ffffff', '#fff1a8']); pop(rx, top, 24, .9, ['#ff2e88', '#29e7ff']); }
        if (el >= 1250 && el < 1800){ const k = (el - 1250) / 550;
          if (k < .2){ g.fillStyle = `rgba(255,255,255,${.85 * (1 - k / .2)})`; g.fillRect(0, 0, W, H); }
          g.globalAlpha = 1 - Math.max(0, k - .5) * 2; star(rx, top, 8 + k * 34, 9, k * .6, '#ffd23f', '#ff7a1f'); star(rx, top, 4 + k * 18, 7, -k, '#ffffff', '#ffd23f'); g.globalAlpha = 1; }
        // more fireworks across the whole screen
        if (el >= nextFw && el < END - 900){ nextFw = el + 230 + Math.random() * 160;
          const fx = W * (.1 + Math.random() * .8), fy = H * (.12 + Math.random() * .45), c = COLS[Math.floor(Math.random() * COLS.length)];
          pop(fx, fy, 22 + Math.floor(Math.random() * 14), .7 + Math.random() * .6, [c, '#ffffff', COLS[(COLS.indexOf(c) + 1) % COLS.length]]); }
        if (el > 1400) ov.classList.add('txt'); if (el > 2000) ov.classList.add('td');
      }
      for (let k = parts.length - 1; k >= 0; k--){ const p = parts[k], age = now - p.b; if (age > p.life){ parts.splice(k, 1); continue; }
        p.x += p.vx; p.y += p.vy; p.vy += .018; p.vx *= .985; const a = 1 - age / p.life;
        g.globalAlpha = a; g.fillStyle = (age / 90 | 0) % 4 === 3 ? '#ffffff' : p.c; g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        if (a > .5){ g.fillRect(Math.round(p.x - p.vx * 2), Math.round(p.y - p.vy * 2), 1, 1); } g.globalAlpha = 1; }
      if (el > END - 400) ov.style.opacity = Math.max(0, (END - el) / 400);
      if (el >= END){ ov.remove(); resolve(); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    current.cleanup.push(() => { cancelAnimationFrame(raf); ov.remove(); });
  });
}
function driveScreen(title, qs, base, onDone, opts = {}){
  SOC = !!opts.soccer; current.cleanup.push(() => { SOC = false; });
  const d = newDrive(SOC ? SOC_START : START), hints = { left: 1 };   // one hint per drive
  app.innerHTML = `<section class="arena" id="arena">
    <canvas id="field" class="bgfield" aria-label="${SOC ? 'Soccer pitch showing your attack' : 'Football field showing your drive'}"></canvas>
    <div class="wc-flash" id="wcf" aria-hidden="true"></div><div class="call" id="call" aria-live="polite"></div>
    <div class="ghud">
      <div class="gl"><div class="gbox"><small>${SOC ? 'BALL' : 'BALL ON'}</small><b id="spot"></b><span id="dd"></span></div>
        <div class="zone"><b id="zn"></b><i id="zf"></i></div></div>
      <div class="gc"><div class="pips" id="pips"></div><small id="pl"></small><span class="gt">${esc(title)}</span></div>
      <div class="gr"><div class="gbox"><small>${SOC ? 'M TO GOAL' : 'YDS TO TD'}</small><b id="gp"></b></div><div class="gbox pts"><small>POINTS</small><b id="gpt">0</b></div><button class="qbtn" data-go="home">QUIT</button></div>
    </div>
    <div class="stage"><div class="qbox" id="qb"></div><div class="toast" id="toast" aria-live="polite"></div></div>
    <form class="gbar" id="bar"></form>
  </section>`;
  document.body.classList.add('turf');
  if (window.BallinAudio){ BallinAudio.music(false); BallinAudio.crowd(true); current.cleanup.push(() => BallinAudio.crowd(false)); }
  const field = window.BallinField.make(document.getElementById('field'), document.getElementById('wcf'), { soccer: SOC });
  current.cleanup.push(() => field.stop());
  field.set({ ball: d.ball, los: d.ball, ltg: d.ltg, trail: d.trail.slice() });
  const $ = id => document.getElementById(id);
  const arena = $('arena'), qb = $('qb'), bar = $('bar'), call = $('call'), toast = $('toast'), tiers = [];
  const refresh = () => {
    const z = zoneOf(d.ball), pts = Math.max(0, 100 - d.ball);
    $('spot').textContent = spot(d.ball).toUpperCase(); $('dd').textContent = d.over ? RESULT[d.over] : downText(d);
    $('zn').textContent = d.ball >= 100 ? (SOC ? 'GOAL' : 'THE END ZONE') : z[1]; $('zf').textContent = d.ball >= 100 ? (SOC ? 'back of the net.' : 'six points.') : z[2];
    $('pl').textContent = `PLAY ${Math.min(d.plays.length + 1, PLAYS)} OF ${PLAYS}`;
    $('pips').innerHTML = Array.from({ length: PLAYS }, (_, i) => `<i class="${tiers[i] ? tiers[i].cls : i === d.plays.length && !d.over ? 'now' : ''}"></i>`).join('');
    const bumpTo = (el, v) => { if (el.textContent !== String(v)){ el.textContent = v; el.parentNode.classList.remove('bump'); void el.offsetWidth; el.parentNode.classList.add('bump'); } };
    bumpTo($('gp'), pts); bumpTo($('gpt'), base + drivePts(d));
    hud(null);
  };
  refresh();
  const step = i => {
    if (d.over) return finishDrive();
    const q = qs[i];
    arena.classList.remove('playing'); toast.innerHTML = '';
    askDrive(qb, bar, q, (text, hit) => {
      const t = tierOf(q, hit && hit.name), yds = t === TIERS.one ? 100 - d.ball : yardsFor(q, hit);   // One Of A Kind = automatic touchdown
      const res = runPlay(d, yds, t === TIERS.student || t === TIERS.world || t === TIERS.one);
      const pp = placePts(q, hit && hit.name);
      d.plays.push({ id: q.id, hit: hit ? hit.name : null, pts: pp, yds: res.to - res.from, ev: res.ev });
      tiers.push(t);
      arena.classList.add('playing');
      toast.innerHTML = `<div class="outcome ${t.cls}">${chip(t)}<b>${t === TIERS.one ? (SOC ? 'GOAL' : 'TOUCHDOWN') : yd(res.to - res.from)}</b><b class="opts">+${pp} PTS</b><span>${hit ? esc(hit.name) : 'no answer'}</span></div>`;
      call.className = 'call'; call.textContent = '';
      SND(t.key);
      const go = Promise.resolve();   /* no One Of A Kind intro (Max) */
      if (t === TIERS.one && !SOC && window.BallinAudio) later(() => BallinAudio.tdCall(), 1500);   // One Of A Kind is a touchdown too: the announcer calls it as TOUCHDOWN flashes up
      go.then(() => field.play(res.from, res.to, t.key, () => {
        field.set({ los: d.ball, ltg: d.ltg, trail: d.trail.slice() });
        const ev = res.ev || (d.over === 'fg' || d.over === 'punt' ? d.over : yds < 0 ? 'sack' : null);
        let msg = (SOC ? { td: 'GOAL!', turnover: 'POSSESSION LOST', safety: 'OWN GOAL', fg: 'OFF THE POST', punt: 'CLEARED', sack: 'TACKLED!' }
          : { td: 'TOUCHDOWN!', first: 'FIRST DOWN!', turnover: 'TURNOVER', safety: 'SAFETY', fg: 'FG', punt: 'PUNT', sack: 'SACKED!' })[ev];
        // soccer: the call follows the move. a strong first touch is a counter attack, then good passes,
        // a through ball once the box is near, and a scoring chance once a Well In answer would finish it
        if (SOC && !msg){ const left = 100 - d.ball, gained = res.to - res.from, strong = [TIERS.knower, TIERS.student, TIERS.world].includes(t);
          msg = left <= 11 ? 'SCORING CHANCE!' : left <= 25 ? 'THROUGH BALL!' : i === 0 && strong ? 'COUNTER ATTACK!' : gained > 0 ? 'GOOD PASS' : null; }
        if (ev === 'td') field.effect('td', 2600); else if (ev === 'first') field.effect('first'); else if (ev === 'fg') field.effect('fg', 1800);
        else if (['turnover', 'safety', 'sack'].includes(ev)) field.effect('bad');
        if (ev === 'td' && t !== TIERS.one){ SND('td'); if (window.BallinAudio && !SOC) setTimeout(() => BallinAudio.tdCall(), 350); }   // football only: no TOUCHDOWN call on a soccer goal
        if (ev === 'td' && t !== TIERS.one && window.BallinSpike && !SOC) BallinSpike.show(arena);   // touchdown spike celebration (38 fps)
        if (ev === 'first') SND('first');
        else if (ev === 'fg') SND('first'); else if (ev === 'turnover' || ev === 'safety') SND('bad');
        if (msg && t !== TIERS.one){ call.textContent = msg; call.className = 'call on ' + (ev === 'td' || ev === 'fg' ? 'big' : ev === 'first' || (SOC && !['turnover', 'safety', 'sack', 'punt'].includes(ev)) ? 'good' : ev === 'punt' ? '' : 'bad'); }
        refresh();
        later(() => step(i + 1), t === TIERS.one ? 1400 : ev === 'td' ? 3000 : msg ? 1800 : 1000);
      }));
    }, undefined, hints);
  };
  const finishDrive = () => { document.body.classList.remove('turf'); onDone(d, qs); window.scrollTo(0, 0); };
  step(0);
}
function driveSummary(title, d){
  const yards = d.ball - d.trail[0];
  return `<div class="meta"><b>${esc(title)}</b></div>
    <h2 class="q result-h ${d.over}">${SOC && d.over === 'td' ? WIN_SOC[Math.floor(Math.random() * WIN_SOC.length)] : RESULT[d.over]}</h2>
    <div class="score two"><div>${d.over === 'td' ? `<b>${d.plays.length}</b><span>PLAY${d.plays.length === 1 ? '' : 'S'} TO SCORE</span>` : `<b>—</b><span>${SOC ? 'NO GOAL' : 'NO TOUCHDOWN'}</span>`}</div>
      <div><b>${drivePts(d)}</b><span>POINTS</span></div></div>
    <div class="stats"><span><b>${yards}</b> ${SOC ? 'metres' : 'yards'}</span><span><b>${d.plays.length}</b> plays</span><span><b>${d.firstDowns}</b> ${SOC ? 'attacks' : 'first downs'}</span><span>Ended at <b>${spot(d.ball)}</b></span></div>
    <ul class="list">${d.plays.map(p => { const q = byId[p.id]; return `<li><span>${esc(q ? q.prompt : p.id)}<br><small>${p.hit ? esc(p.hit) : 'No answer'}</small></span>
      <span class="r">${chip(tierOf(q, p.hit))}<b>${tierOf(q, p.hit) === TIERS.one ? (SOC ? 'GOAL' : 'TD') : yd(p.yds)}</b><small class="lp">${p.pts || 0} pts</small></span></li>`; }).join('')}</ul>`;
}
// answer index (unlimited only): your answer next to the rarest possible answer for every question
function answerIndex(d){
  return `<div class="aidx"><h3>Answer index</h3><p class="hint">Your answer vs. the most obscure answer for each question. The rarer the answer, the more points.</p>
    <ol>${d.plays.map(p => { const q = byId[p.id]; if (!q) return '';
      const list = scored(q), best = list[list.length - 1], mi = p.hit ? list.findIndex(a => a.name === p.hit) : -1, mine = list[mi], t = ltierOf(q, p.hit), got = mine && mine.name === best.name;
      return `<li><div class="aq">${esc(q.prompt)}</div>
        <div class="ar"><span class="al">You</span><span class="an">${mine ? `${esc(mine.name)} <small>#${mi + 1} of ${list.length}</small>` : '<i>No answer</i>'}</span>${chip(t)}<b class="ap">${ansPts(q, p.hit)}</b></div>
        <div class="ar best${got ? ' got' : ''}"><span class="al">Rarest</span><span class="an">${esc(best.name)}${got ? ' ✓' : ''} <small>#${list.length} of ${list.length}</small></span>${chip(LTIERS.one)}<b class="ap">100</b></div></li>`; }).join('')}</ol></div>`;
}
const shareText = (n, r) => ladderShare(`Ballin #${n} 🏆`, r);
function copyBtn(text, label = 'Copy result'){
  return { html: `<button class="btn ghost" id="cp">${label}</button>`, bind(){ const b = document.getElementById('cp'); b.onclick = async () => {
    if (navigator.share && matchMedia('(pointer:coarse)').matches){ try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied!'; } catch { b.textContent = 'Copy failed'; } }; } };
}

/* ---------- DAILY ---------- */
function daily(){
  const n = dayNum(), key = 'ladder:' + n, title = `Ballin #${dailyNo(n)} · ${dateLabel(n)}`;
  const show = (r, practice) => {
    hud(null);
    const off = store.get(key);
    const cp = copyBtn(shareText(dailyNo(n), off || r), 'Share result');
    /* First attempt = the official result; Highest attempt = best of every try today (Max) */
    const best = Math.max(store.get('ladderbest:' + n, 0), off ? off.pts : 0, r.pts); store.set('ladderbest:' + n, best);
    const att = `<div class="attempts"><div><span>First attempt points</span><b>${off ? off.pts : r.pts}</b></div><div><span>Highest attempt</span><b>${best}</b></div></div>`;
    app.innerHTML = `<section class="band"><div class="col">${ladderSummary(practice ? title + ' · Replay' : title, r).replace('<ul class="list">', att + '<ul class="list">')}
      ${practice && off ? `<p class="hint">Replay: your official result today stays <b>${ladderOf(off.pts)[1]} · ${off.pts} pts</b>.</p>` : ''}
      <p class="next">Next daily in <b id="cd">${countdown()}</b></p>
      <div class="actions three"><button class="btn" id="again">Replay daily</button><button class="btn ghost" data-go="home">Locker room</button>${cp.html}</div></div></section>`;
    cp.bind(); startClock();
    document.getElementById('again').onclick = () => ladderScreen(title + ' · Replay', dayQuestions(n), 0, r2 => show(r2, true));
  };
  const saved = store.get(key);
  if (saved) return show(saved);
  ladderScreen(title, dayQuestions(n), 0, r => { store.set(key, r); bumpStats(r); show(r); });
}
function bumpStats(r){ const s = store.get('stats', { played: 0 }); s.played++; s.best = Math.max(s.best || 0, r.pts); store.set('stats', s); }
let clock = null;
function startClock(){ clearInterval(clock); clock = setInterval(() => { const el = document.getElementById('cd'); if (!el) return clearInterval(clock); el.textContent = countdown(); if (countdown() === '00:00:00') setTimeout(() => route('daily'), 1500); }, 1000); }
/* ---------- DEV UPDATES: a little forum board of Max's (X2) posts ---------- */
function devUpdates(){
  const posts = DEV_UPDATES.map((u, i) => `<article class="fpost${i === 0 ? ' pinned' : ''}">
      <aside class="fauthor"><div class="favatar" aria-hidden="true">B</div><b>Ballin.io</b><span class="fbadge">DEV</span><small>Posts: ${DEV_UPDATES.length}</small></aside>
      <div class="fbody"><header><h3>${i === 0 ? '<span class="fpin">📌 PINNED</span>' : ''}${esc(u.title || 'Dev update')}</h3><time>${esc(u.t)}</time></header>
        <p>${esc(u.text)}</p><footer><span>#${DEV_UPDATES.length - i}</span><span class="freply">Replies coming soon</span></footer></div></article>`).join('');
  app.innerHTML = `<section class="band forum"><div class="fcrumbs"><button class="flink" data-go="home">Ballin</button> › <span>Forum</span> › <b>Dev updates</b></div>
    <div class="fhead"><div><h2>Dev updates</h2><p>News straight from the developers: what changed, what's next, and what's coming soon.</p></div>
      <div class="fstats"><b>${DEV_UPDATES.length}</b><small>${DEV_UPDATES.length === 1 ? 'POST' : 'POSTS'}</small></div></div>
    ${posts || '<p class="fnone">No updates yet. Check back soon.</p>'}
    <div class="actions"><button class="btn" data-go="home">Back home</button></div></section>`;
}
function archive(){
  app.innerHTML = `<section class="band"><div class="col soon"><h2 class="q">Past puzzles</h2><p class="big-soon">COMING SOON!</p>
    <p class="hint">Replaying every daily drive you missed is on the way.</p><div class="actions"><button class="btn" data-go="daily">Play today's daily</button></div></div></section>`;
}

/* ---------- UNLIMITED: drive after drive, new questions every drive ---------- */
const inf = { lastTopics: new Set(), games: 0, total: 0 };
/* Unlimited quality of life (Max): a Next game button right at the top, and Enter / Space / N starts it */
function againBar(go){
  const top = document.createElement('div'); top.className = 'again-top';
  top.innerHTML = `<button class="btn" type="button">▶ Next game</button><small>or press Enter</small>`;
  const col = app.querySelector('.col'); col && col.prepend(top);
  top.querySelector('button').onclick = go;
  const key = e => { if (e.target.closest && e.target.closest('input,textarea,select')) return; if (['Enter', ' ', 'n', 'N'].includes(e.key)){ e.preventDefault(); go(); } };
  setTimeout(() => addEventListener('keydown', key), 400);
  current.cleanup.push(() => removeEventListener('keydown', key));
  top.querySelector('button').focus({ preventScroll: true });
}
function unlimited(fresh = true){
  if (fresh){ inf.games = 0; inf.total = 0; inf.best = 0; }
  const qs = unlimitedQs(); inf.games++;
  const title = `Unlimited · Game ${inf.games}`;
  ladderScreen(title, qs, inf.total, r => {
    inf.total += r.pts; inf.best = Math.max(inf.best || 0, r.pts);
    const ever = Math.max(store.get('infBest', 0), r.pts); store.set('infBest', ever);
    hud(inf.total);
    app.innerHTML = `<section class="band"><div class="col">${ladderSummary(title, r)}
      <div class="stats"><span>Run points <b>${inf.total}</b></span><span>Best game <b>${inf.best} pts</b></span><span>Games <b>${inf.games}</b></span><span>Best game ever <b>${ever} pts</b></span></div>
      <div class="actions"><button class="btn" id="nr">Next game</button><button class="btn ghost" data-go="home">End run</button></div></div></section>`;
    const go = () => { route.clean(); unlimited(false); window.scrollTo(0, 0); };
    document.getElementById('nr').onclick = go; againBar(go); window.scrollTo(0, 0);
  });
}

// pick all sports or one sport, then play forever
function unlimitedPick(){
  const tiles = [['all', '🏟️', 'All sports', 'Every sport mixed']].concat(Object.entries(SPORTS).map(([k, s]) => [k, s.icon, s.name, k === 'soccer' ? 'Endless attacks' : 'Endless climbs']));
  app.innerHTML = `<section class="band"><div class="wrap"><h2 class="q" style="text-align:center">Unlimited</h2>
    <p class="hint" style="text-align:center">Pick your sport. Every game brings new questions, and your run keeps going until you stop.</p>
    <div class="unl-grid">${tiles.map(([k, i, n, d]) => `<button class="soc-s unl" data-go="unlimited-${k}"><span aria-hidden="true">${i}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>
    <div class="actions" style="justify-content:center"><button class="btn ghost" data-go="home">Locker room</button></div></div></section>`;
}
const infS = { k: null, games: 0, total: 0, best: 0, tds: 0 };
function unlimitedSport(k, fresh = true){
  const sp = SPORTS[k];
  if (fresh || infS.k !== k) Object.assign(infS, { k, games: 0, total: 0, best: 0, tds: 0 });
  infS.games++;
  const title = `Unlimited ${sp.name} · Game ${infS.games}`, qs = sportQs(k);
  const next = `<button class="btn" id="nr">Next game</button><button class="btn ghost" data-go="home">End run</button>`;
  const bind = () => { const go = () => { route.clean(); unlimitedSport(k, false); window.scrollTo(0, 0); }; document.getElementById('nr').onclick = go; againBar(go); window.scrollTo(0, 0); };
  const stats = () => `<div class="stats"><span>Run total <b>${infS.total}</b></span><span>Games <b>${infS.games}</b></span><span>Best game <b>${infS.best}</b></span>${k === 'soccer' ? `<span>Goals <b>${infS.tds}</b></span>` : ''}</div>`;
  if (k === 'basketball') return climbScreen(title, qs, res => {
    infS.total += res.pts; infS.best = Math.max(infS.best, res.pts);
    hoopsSummary(title, res, stats(), next); hud(infS.total); bind();
  });
  if (k !== 'soccer') return ladderScreen(title, qs, infS.total, r => {
    infS.total += r.pts; infS.best = Math.max(infS.best, r.pts); hud(infS.total);
    app.innerHTML = `<section class="band"><div class="col">${ladderSummary(title, r)}${stats()}<div class="actions three">${next}</div></div></section>`;
    bind();
  });
  driveScreen(title, qs, infS.total, d => {
    infS.total += drivePts(d); infS.best = Math.max(infS.best, drivePts(d)); if (d.over === 'td') infS.tds++;
    hud(infS.total);
    app.innerHTML = `<section class="band"><div class="col">${driveSummary(title, d)}${stats()}
      <div class="actions three">${next}</div></div></section>`;
    bind();
  });
}

/* ---------- KNOCKOUT ---------- */
const CPU_NAMES = ['Buzzer Beater','Slam Dunk Sal','Hat Trick Hal','Big Game Gabi','Sixth Man Sam','Turf Toe Tony','Clutch Carla','Fast Break Fiona','Bench Mob Benny','Triple Double Dee'];
function knockout(){
  const players = [{ name: 'You', you: true, out: false }].concat(shuffle(CPU_NAMES).slice(0, 5).map(n => ({ name: n, out: false })));
  const deck = pick7(Math.random, STATIC, GEN, 3); let round = 0, mine = 0;
  hud(0);
  const next = () => {
    route.clean();
    const alive = players.filter(p => !p.out);
    if (alive.length === 1 || players[0].out) return end();
    const q = deck[round++ % deck.length];
    const hdr = `<div class="sb"><div><small>Knockout</small><b>RD ${round}</b></div><div class="segs">${players.map(p => `<i class="${p.out ? 't-air' : p.you ? 'now' : 't-com'}"></i>`).join('')}</div><div class="r"><small>Alive</small><b>${alive.length}</b></div></div>`;
    app.innerHTML = `<section class="band"><div class="col">${hdr}<div class="qcard" id="qc"></div></div></section>`;
    askQuestion(document.getElementById('qc'), q, (text, hit) => {
      const list = scored(q);
      alive.forEach(p => {
        if (p.you){ p.hit = hit ? hit.name : null; p.pts = hit ? hit.pts : 0; mine += p.pts; hud(mine); return; }
        // CPU: anywhere from worst (sacked) to best (rarest answer), uniformly random.
        if (Math.random() < 0.12){ p.hit = null; p.pts = 0; }
        else { const a = list[Math.floor(Math.random() * list.length)]; p.hit = a.name; p.pts = a.pts; }
      });
      const low = Math.min(...alive.map(p => p.pts)), tied = alive.filter(p => p.pts === low);
      const cut = tied[Math.floor(Math.random() * tied.length)]; cut.out = true;
      const sorted = alive.slice().sort((a, b) => b.pts - a.pts), t = tierOf(q, hit && hit.name);
      app.innerHTML = `<section class="band"><div class="col">${hdr}
        <div class="qcard"><span class="tag">${esc(q.sport)}</span><h2 class="q">${esc(q.prompt)}</h2>
        <div class="outcome ${t.cls}">${chip(t)}<b>+${hit ? hit.pts : 0} PTS</b><span>${hit ? esc(hit.name) : 'No answer'}</span></div></div>
        <h3 class="h3">Round ${round} results</h3>
        <div class="players">${sorted.map(p => `<div class="pl ${p.you ? 'you' : ''} ${p === cut ? 'cut' : ''}"><div class="n">${esc(p.name)}</div>
          ${chip(tierOf(q, p.hit))}<div class="p">${p.pts}</div>${p === cut ? '<div class="ko">KO</div>' : ''}</div>`).join('')}</div>
        ${tied.length > 1 ? `<p class="hint">${tied.length} players tied on ${low}; a coin flip decided who went out.</p>` : ''}
        <p class="hint">${cut.you ? 'Final standings' : players.filter(p => !p.out).length === 1 ? 'You win!' : 'Next round'} in a moment…</p><div class="rv-bar"><i style="animation-duration:5000ms"></i></div></div></section>`;
      later(next, 5000);
    });
  };
  const end = () => {
    const won = !players[0].out, place = won ? 1 : players.filter(p => !p.out).length + 1;
    const rec = store.get('ko', { wins: 0, games: 0 }); rec.games++; if (won) rec.wins++; store.set('ko', rec);
    app.innerHTML = `<section class="band"><div class="col"><div class="meta"><b>Knockout</b><span>Record ${rec.wins} W / ${rec.games} games</span></div>
      <h2 class="q ${won ? 'win' : ''}">${won ? 'Champion!' : 'Game over'}</h2><p class="hint">${won ? 'Last one standing. Rarest in the building.' : `You finished ${ordinal(place)}, knocked out in round ${round}.`}</p>
      <div class="players">${players.map(p => `<div class="pl ${p.you ? 'you' : ''} ${p.out ? 'out' : ''}"><div class="n">${esc(p.name)}</div><div class="a">${p.out ? 'Out' : 'Still standing'}</div></div>`).join('')}</div>
      <div class="actions"><button class="btn" data-go="knockout">Play again</button><button class="btn ghost" data-go="home">Home</button></div></div></section>`;
  };
  app.innerHTML = `<section class="band"><div class="col"><h2 class="q">Knockout</h2>
    <p class="hint">You and five CPU players face the same question each round, with ${SECONDS} seconds on the clock. The lowest score is knocked out. Last player standing wins.</p>
    <div class="players">${players.map(p => `<div class="pl ${p.you ? 'you' : ''}"><div class="n">${esc(p.name)}</div><div class="a">${p.you ? 'Player 1' : 'CPU'}</div></div>`).join('')}</div>
    <div class="actions"><button class="btn" id="go">Kick off</button></div></div></section>`;
  document.getElementById('go').onclick = next;
}

/* ---------- SPORT OF CHOICE ---------- */
const SPORTS = {
  basketball: { name: 'Basketball', icon: '🏀', sports: ['Basketball', 'College Basketball'], mode: 'Climb' },
  baseball:   { name: 'Baseball', icon: '⚾', sports: ['Baseball'], mode: 'Drive' },
  football:   { name: 'Football', icon: '🏈', sports: ['Football', 'College Football'], mode: 'Drive' },
  hockey:     { name: 'Hockey', icon: '🏒', sports: ['Hockey'], mode: 'Drive' },
  soccer:     { name: "You're the Manager", short: 'Soccer', icon: '⚽', sports: ['Soccer'], mode: 'Score a goal' }
};
// every game in a sport gets a fresh combo: questions you've already had are skipped until the pool runs dry
// unlimited: brand-new questions every drive. Skips anything asked before on this device, today's daily,
// and any topic used in the previous drive, so the next drive isn't just a reshuffle
// year span a question covers, from its id ("g:nbamvp:1990-2005", "r:pistons:2021-2026"); all-time = everything
// a year-range question counts as current when it reaches 2018 or later and is centred on 2008 or later; no-range questions count too
// hockey is kept to about 5% of questions (Max); the space goes to everything else
const HOCKEY_SHARE = .04, HOCKEY_SKIP = .97;
const isRecent = q => { const m = /:(\d{4})-(\d{4})$/.exec(q.id); if (!m) return !/\b(19[0-9]{2})\b/.test(q.prompt); return +m[2] >= 2018 && (+m[1] + +m[2]) / 2 >= 2008; };
const spanOf = q => { const m = /:(\d{4})-(\d{4})$/.exec(q.id); return m ? [+m[1], +m[2]] : [-1e9, 1e9]; };
/* Unlimited runs on the question engine (engine.js): procedural questions, long history, rotation (Max) */
let engineReady = false;
function engineQs(){
  const E = window.BallinEngine; if (!E) return null;
  if (!engineReady){
    const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]/g, '');
    const divisions = EXTRA.filter(q => /^x-d-/.test(q.id) && (q.sport === 'Football' || q.sport === 'Basketball')).map(q => ({ key: q.id, sport: q.sport,
      name: q.prompt.replace(/^Name a team that has played in the /, '').replace(/^NBA's /, ''), teams: new Set(q.answers.slice(0, q.sport === 'Basketball' ? 5 : 4).map(a => norm(a[0]))) }));
    E.setup({ pools: [].concat(STATIC, ROSTER.filter(q => !q.minor && !cutNation(q) && q.kind !== 'od'), GEN, EXTRA), divisions });
    engineReady = true;
  }
  const daily = new Set(dayQuestions(dayNum()).map(q => q.id));
  const qs = E.next(PLAYS, { exclude: daily });
  return qs.length === PLAYS ? shuffle(qs, Math.random) : null;
}
function unlimitedQs(){
  const eq = engineQs(); if (eq) return eq;
  // Unlimited (Max): every question topic in the pool has the same chance; anything already asked is skipped
  // until the tab is closed (sessionStorage). Draft-pick questions come up less often.
  const key = 'seen:unl', daily = new Set(dayQuestions(dayNum()).map(q => q.id));
  const ss = { get(){ try { return JSON.parse(sessionStorage.getItem('ballin:' + key)) || []; } catch(e){ return []; } },
               set(v){ try { sessionStorage.setItem('ballin:' + key, JSON.stringify(v)); } catch(e){} } };
  let seen = new Set(ss.get());
  const ALL = [].concat(STATIC, ROSTER.filter(q => !q.minor && !cutNation(q) && q.kind !== 'od')   /* Opening Day questions removed (Max) */, GEN, EXTRA).filter(q => q.answers.length >= 20);   /* 20+ answers (Max) */
  const byTopic = new Map(); ALL.forEach(q => { const t = topicOf(q); if (!byTopic.has(t)) byTopic.set(t, []); byTopic.get(t).push(q); });
  const byId = new Map(ALL.map(q => [q.id, q]));
  // year ranges that overlap one already asked in the same topic count as the same question
  const used = new Map();
  const note = q => { const t = topicOf(q); if (!used.has(t)) used.set(t, []); used.get(t).push(spanOf(q)); };
  seen.forEach(id => { const q = byId.get(id); if (q) note(q); });
  const clash = q => { const r = used.get(topicOf(q)); if (!r) return false; const [a, b] = spanOf(q); return r.some(([x, y]) => a <= y && x <= b); };
  const ok = q => !seen.has(q.id) && !daily.has(q.id) && !clash(q);
  const R = Math.random, DRAFT = new Set(['draft', 'class1', 'college']);
  const topics = shuffle([...byTopic.keys()], R), picked = [], tp = new Set();
  const tryTopic = (t, strict) => {
    if (tp.has(t) || (strict && inf.lastTopics.has(t))) return false;
    const list = byTopic.get(t), s0 = list[0];
    if (strict){
      if (DRAFT.has(s0.kind) && R() < .88) return false;            // fewer draft questions (Max)
      if (s0.sport === 'Hockey' && R() < .72) return false;         // hockey stays rare
      if (s0.sport === 'Soccer' && R() < .7) return false;          // soccer cut back (Max: too common in Unlimited)
      if (s0.kind === 'nation' && R() < (socObscure(s0) ? .95 : .7)) return false;
      if (s0.cat === 'ufc' && R() < .6) return false;
    }
    const cands = list.filter(ok); if (!cands.length) return false;
    const recent = cands.filter(isRecent);
    if (strict && !recent.length && R() < .8) return false;   // topics that are all old history come up less (Max wants current)
    from = recent.length && R() < .85 ? recent : cands, q = from[Math.floor(R() * from.length)];   // lean recent
    picked.push(q); tp.add(t); note(q); return true;
  };
  for (const strict of [true, false]) for (const t of topics){ if (picked.length >= PLAYS) break; tryTopic(t, strict); }
  if (picked.length < PLAYS){                               // the whole pool has been asked this session: start over
    seen = new Set(); used.clear(); picked.forEach(note);
    for (const t of shuffle([...byTopic.keys()], R)){ if (picked.length >= PLAYS) break; tryTopic(t, false); }
  }
  const qs = shuffle(picked, R);
  qs.forEach(q => seen.add(q.id)); inf.lastTopics = new Set(qs.map(topicOf));
  ss.set([...seen]);
  return qs;
}
function sportQs(k){
  const f = q => SPORTS[k].sports.includes(q.sport), key = 'seen:' + k;
  let seen = new Set(store.get(key, []));
  let statics = STATIC.filter(q => f(q) && !seen.has(q.id));
  if (statics.length < 3){ seen = new Set([...seen].filter(id => id.startsWith('g:'))); statics = STATIC.filter(q => f(q) && !seen.has(q.id)); }
  const gens = GEN.filter(q => f(q) && !seen.has(q.id));
  const qs = pick7(Math.random, statics, gens, k === 'basketball' ? 2 : 3);
  qs.forEach(q => seen.add(q.id));
  store.set(key, [...seen].slice(-600));
  return qs;
}
const SOC_RECENT = new Set(['Argentina', 'France', 'Brazil', 'England', 'Spain', 'Germany', 'Portugal', 'Netherlands', 'Italy', 'Belgium', 'Croatia', 'Uruguay', 'Mexico',
  'United States', 'Canada', 'Morocco', 'Japan', 'South Korea', 'Senegal', 'Switzerland', 'Denmark', 'Poland', 'Serbia', 'Australia', 'Ecuador', 'Ghana', 'Cameroon',
  'Saudi Arabia', 'Iran', 'Tunisia', 'Costa Rica', 'Wales', 'Qatar', 'Colombia', 'Sweden', 'Nigeria', 'Egypt', 'Norway', 'Scotland', 'Republic of Ireland', 'Austria', 'Turkey']);
// "who played for <country> at a World Cup / Euro" questions are kept but shown much less: big nations about 1 time in 3, the rest about 1 in 20
const socObscure = q => (q.kind === 'nation' && !SOC_RECENT.has(q.label)) || (q.kind === 'goals' && +(/(\d{4})/.exec(q.ev || q.prompt) || [0, 9999])[1] < 1990);
// Your Sport: 7 questions from one sport, never one you've had before (or a near-copy of one), until that sport runs dry
function freshSportQs(k){
  const f = q => SPORTS[k].sports.includes(q.sport), key = 'seen:ys:' + k;
  let seen = new Set(store.get(key, []));
  const all = Q.filter(f), byIdS = new Map(all.map(q => [q.id, q]));
  const used = new Map(), note = q => { const t = topicOf(q); if (!used.has(t)) used.set(t, []); used.get(t).push(spanOf(q)); };
  seen.forEach(id => { const q = byIdS.get(id); if (q) note(q); });
  const clash = q => { const r = used.get(topicOf(q)); if (!r) return false; const [a, b] = spanOf(q); return r.some(([x, y]) => a <= y && x <= b); };
  let pool = all.filter(q => !seen.has(q.id) && !clash(q));
  if (pool.length < PLAYS){ seen = new Set(); used.clear(); pool = all.slice(); }   // every question in this sport has been asked: start over
  // soccer: stick mostly to countries from recent World Cups and the big football nations;
  // squads of lesser-known countries and goal scorers from old World Cups only turn up now and then (or once the rest are used up)
  if (k === 'soccer'){ const R0 = Math.random, wc = q => /World Cup/.test(q.prompt), main = pool.filter(q => !socObscure(q) && (q.kind !== 'nation' || R0() < .05) && (!wc(q) || R0() < .25)), rare = pool.filter(q => socObscure(q) && R0() < (q.kind === 'nation' ? .01 : .05));
    if (main.length >= PLAYS) pool = main.concat(rare); }
  // a mix: roster questions, award histories and the rest, no two on the same topic
  const R = Math.random;
  // soccer leans on club football (leagues, clubs, derbies, managers, keepers, nicknames); World Cup scorer lists only now and then; at most one country-squad question, and only about 1 game in 10
  const groups = k === 'soccer'
    ? [pool.filter(q => q.roster && q.kind !== 'nation' && (q.kind !== 'goals' || R() < .08)), pool.filter(q => q.gen), pool.filter(q => !q.roster && !q.gen), pool.filter(q => q.kind === 'nation')]
    : [pool.filter(q => q.roster), pool.filter(q => q.gen), pool.filter(q => !q.roster && !q.gen)];
  const picked = [], tp = new Set();
  const takeFrom = g => { for (const q of shuffle(g, R)){ if (tp.has(topicOf(q))) continue; picked.push(q); tp.add(topicOf(q)); note(q); return true; } return false; };
  const plan = k === 'soccer' ? [2, 2, 2, 0, 0, 1, R() < .05 ? 3 : 1] : [0, 0, 0, 1, 1, 2, 2];
  const backup = k === 'soccer' ? [groups[2], groups[0], groups[1], groups[3]] : groups;   // country squads last
  for (const gi of plan) if (!takeFrom(groups[gi])) backup.some(takeFrom);
  while (picked.length < PLAYS && backup.some(takeFrom));
  const qs = shuffle(picked, R);
  qs.forEach(q => seen.add(q.id)); store.set(key, [...seen].slice(-6000));
  return qs;
}
function yourSport(){
  app.innerHTML = `<section class="band"><div class="col"><div class="meta"><b>Your sport</b></div>
    <h2 class="q">Pick your sport</h2>
    <p class="hint">Seven questions from just the sport you pick, new every game. ${PRICES.sport} a sport, or ${PRICES.allSports} for all five.</p>
    <div class="unl-grid">${Object.entries(SPORTS).map(([k, s]) => `<button class="soc-s unl" data-go="sport-${k}"><span aria-hidden="true">${s.icon}</span><b>${s.name}</b><small>${k === 'soccer' ? 'Soccer · get it in the net' : s.mode}</small><i class="soc-price"><s>${PRICES.sport}</s> FREE</i></button>`).join('')}</div>
    <p class="hint all-pass">All five sports: <s>${PRICES.allSports}</s> <b class="free-now">FREE <small>(for now)</small></b></p>
    <div class="actions"><button class="btn ghost" data-go="home">Locker room</button></div></div></section>`;
}
function sportMode(k){
  const sp = SPORTS[k], soc = k === 'soccer', title = soc ? "You're the Manager" : `${sp.name} · Your sport`, qs = freshSportQs(k);
  if (k === 'basketball') return climbScreen(title, qs, res => hoopsSummary(title, res));
  if (!soc) return ladderScreen(title, qs, 0, r => {
    hud(r.pts);
    const cp = copyBtn(ladderShare(`Ballin ${sp.icon} ${sp.name}`, r), 'Share result');
    app.innerHTML = `<section class="band"><div class="col">${ladderSummary(title, r)}
      <div class="actions three"><button class="btn" data-go="sport-${k}">Play again</button><button class="btn ghost" data-go="yoursport">Pick a sport</button>${cp.html}</div></div></section>`;
    cp.bind();
  });
  driveScreen(title, qs, 0, d => {
    hud(drivePts(d));
    const icon = soc ? '⚽' : sp.icon, res = RESULT[d.over];
    const cp = copyBtn(`Ballin ${icon} ${soc ? "You're the Manager" : sp.name} · ${res} · ${drivePts(d)} pts\n${d.plays.map(p => tierOf(byId[p.id], p.hit).sq).join('')}`, 'Share result');
    // didn't score in soccer: the manager's getting sacked, and the away end sings "you're getting sacked in the morning"
    const sacked = soc && d.over !== 'td';
    app.innerHTML = `<section class="band"><div class="col">${sacked ? '<div class="sacked" aria-label="Sacked"><b>SACKED</b><small>the away end has started singing…</small></div>' : ''}${driveSummary(title, d)}
      <div class="actions three"><button class="btn" data-go="sport-${k}">Play again</button><button class="btn ghost" data-go="yoursport">Pick a sport</button>${cp.html}</div></div></section>`;
    cp.bind();
    if (sacked && window.BallinAudio){ const stop = BallinAudio.sackChant(); current.cleanup.push(stop); }
  }, { soccer: soc });
}

/* ---------- BASKETBALL: climb the arena, like diving but up ---------- */
const BTIERS = {
  air:     { key: 'air', name: 'Shot Clock', cls: 't-air', sq: '⬛' },
  common:  { key: 'common', name: 'Brick', cls: 't-com', sq: '⬜' },
  cold:    { key: 'cold', name: 'Free Throw', cls: 't-cold', sq: '🟦' },
  knower:  { key: 'knower', name: 'Layup', cls: 't-know', sq: '🟩' },
  student: { key: 'student', name: '3 Pointer', cls: 't-stu', sq: '🟧' },
  world:   { key: 'world', name: 'Half Courter', cls: 't-wc', sq: '🟨' }
};
BTIERS.one = BTIERS.world;   // basketball has no hidden tier
const LEVELS = [
  [0, 'BENCH', 'courtside. waiting for your name to be called.'],
  [60, 'ROLE PLAYER', "you've got minutes. make them count."],
  [140, 'PROSPECT', 'the scouts are starting to notice.'],
  [220, 'STARTER', 'your name is in the lineup every night.'],
  [300, 'ALL STAR', 'the whole league knows your name.'],
  [380, 'VETERAN', "you've seen every defense there is."],
  [460, 'MVP', 'best player in the building.'],
  [560, 'HALL OF FAME', 'your banner hangs in the rafters.']
];
const levelOf = p => LEVELS.filter(l => p >= l[0]).pop();
// Half Courter (basketball): the screen goes black, a half-court heave hangs in the air as the buzzer sounds,
// it drops through the net, fireworks go off and the celebration track kicks in
let heaveStop = null;
function halfCourter(host){
  return new Promise(resolve => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, A = window.BallinAudio;
    const ov = document.createElement('div'); ov.className = 'ooak hc';
    ov.innerHTML = `<canvas></canvas><div class="hc-clock" aria-hidden="true">0:03.0</div><div class="ooak-t"><b class="o1">HALF COURTER</b><b class="o2">+500 PTS</b></div>`;
    host.appendChild(ov);
    const cv = ov.querySelector('canvas'), clock = ov.querySelector('.hc-clock'), S = 3, W = Math.ceil(host.clientWidth / S), H = Math.ceil(host.clientHeight / S);
    cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const COLS = ['#ffd23f', '#ffffff', '#ff7a1f', '#ff2e88', '#29e7ff', '#7dff6b'];
    const floor = Math.round(H * .86), rimX = Math.round(W * .82), rimY = Math.round(H * .42), x0 = Math.round(W * .1), y0 = floor - 18;
    const peak = Math.round(H * .1), LAUNCH = 900, FLY = 2500, IN = LAUNCH + FLY, BUZZ = 2100, END = reduced ? 2600 : 8200;
    const parts = [], t0 = performance.now(); let raf, buzzed = false, made = false, nextFw = 0, netK = 0;
    const pop = (x, y, n, sp, cols, life = 1500) => { for (let k = 0; k < n; k++){ const a = Math.PI * 2 * k / n + Math.random() * .2, v = sp * (.6 + Math.random() * .5);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: cols[k % cols.length], b: performance.now(), life: life * (.7 + Math.random() * .5) }); } };
    // the ball's path: a high parabola from the half-court line to just above the rim, then straight down through the net
    const path = k => { const x = x0 + (rimX - x0) * k, apex = peak, a = 4 * ((y0 + rimY) / 2 - apex);
      return { x, y: y0 + (rimY - 3 - y0) * k - a * k * (1 - k) }; };
    const ease = u => u < .7 ? u / .7 * .82 : .82 + (1 - Math.pow(1 - (u - .7) / .3, 2)) * .18;   // slows down as it nears the rim
    const court = () => {
      g.fillStyle = '#1a0f05'; g.fillRect(0, floor, W, H - floor);
      g.fillStyle = '#3a220c'; for (let x = 0; x < W; x += 6) g.fillRect(x, floor, 1, H - floor);
      g.fillStyle = '#ffffff'; g.fillRect(0, floor, W, 1); g.fillRect(x0 + 6, floor, 1, H - floor);   // half-court line
      g.fillStyle = '#cfcfcf'; g.fillRect(rimX + 9, rimY - 22, 2, floor - rimY + 22);                  // stanchion
      g.fillStyle = '#ffffff'; g.fillRect(rimX + 6, rimY - 24, 3, 28); g.fillStyle = '#ff2e88'; g.fillRect(rimX + 6, rimY - 12, 3, 8);   // backboard
      const sway = netK > 0 ? Math.sin(netK * 20) * 2 * netK : 0;
      g.fillStyle = '#eeeeee'; for (let k = 0; k < 7; k++){ g.fillRect(rimX - 6 + k * 2 + Math.round(sway * (k / 6)), rimY + 1 + (k % 2), 1, 9 - Math.abs(k - 3)); }   // net
      g.fillStyle = '#ff7a1f'; g.fillRect(rimX - 7, rimY, 15, 2);                                                                          // rim
    };
    const ball = (x, y) => { x = Math.round(x); y = Math.round(y); g.fillStyle = '#ff8a2a'; g.fillRect(x - 2, y - 3, 5, 7); g.fillRect(x - 3, y - 2, 7, 5);
      g.fillStyle = '#7a3a0a'; g.fillRect(x - 3, y, 7, 1); g.fillRect(x, y - 3, 1, 7); g.fillStyle = '#ffc48a'; g.fillRect(x - 1, y - 2, 1, 1); };
    if (A) A.music(false);
    const frame = now => {
      const el = now - t0; g.clearRect(0, 0, W, H);
      g.fillStyle = `rgba(0,0,0,${Math.min(1, el / 350)})`; g.fillRect(0, 0, W, H);
      if (el > 250) ov.classList.add('dark');
      if (el > 350) court();
      // shot clock: 3.0 down to 0.0 while the ball is in the air
      if (el > 350){ const left = Math.max(0, 3 - (el - 350) / 1000 * (3 / ((BUZZ - 350) / 1000))); clock.textContent = '0:0' + left.toFixed(1); if (left <= 0) clock.classList.add('zero'); }
      if (el >= BUZZ && !buzzed){ buzzed = true; if (A) A.buzzer(); }
      if (!made){
        if (el < LAUNCH){ ball(x0 + 2, y0 + Math.sin(el / 80) * 2); }
        else { const k = ease(Math.min(1, (el - LAUNCH) / FLY)), p = path(k);
          for (let s = 1; s <= 4; s++){ const q = path(Math.max(0, k - s * .012)); g.globalAlpha = .25 / s; ball(q.x, q.y); g.globalAlpha = 1; }   // motion trail
          ball(p.x, p.y); }
        if (el >= IN){ made = true; netK = 1; if (A){ A.swish(); A.roar(1.4, 5); if (heaveStop) heaveStop(); heaveStop = A.heaveSong(); current.cleanup.push(() => { if (heaveStop){ heaveStop(); heaveStop = null; } }); }
          pop(rimX, rimY, 40, 1.5, ['#ffd23f', '#ffffff', '#ff7a1f']); ov.classList.add('txt'); }
      } else {
        const d = el - IN; netK = Math.max(0, 1 - d / 900);
        if (d < 400) ball(rimX, rimY + 4 + d / 400 * (floor - rimY - 8));                 // drops through and bounces away
        if (d < 160){ g.fillStyle = `rgba(255,255,255,${.8 * (1 - d / 160)})`; g.fillRect(0, 0, W, H); }
        if (d > 350) ov.classList.add('td');
        if (!reduced && el >= nextFw && el < END - 900){ nextFw = el + 200 + Math.random() * 150;
          const fx = W * (.08 + Math.random() * .84), fy = H * (.08 + Math.random() * .4), c = COLS[Math.floor(Math.random() * COLS.length)];
          pop(fx, fy, 24 + Math.floor(Math.random() * 14), .7 + Math.random() * .6, [c, '#ffffff', COLS[(COLS.indexOf(c) + 2) % COLS.length]]); }
      }
      for (let k = parts.length - 1; k >= 0; k--){ const p = parts[k], age = now - p.b; if (age > p.life){ parts.splice(k, 1); continue; }
        p.x += p.vx; p.y += p.vy; p.vy += .018; p.vx *= .985; const a = 1 - age / p.life;
        g.globalAlpha = a; g.fillStyle = (age / 90 | 0) % 4 === 3 ? '#ffffff' : p.c; g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        if (a > .5) g.fillRect(Math.round(p.x - p.vx * 2), Math.round(p.y - p.vy * 2), 1, 1); g.globalAlpha = 1; }
      if (el > END - 400) ov.style.opacity = Math.max(0, (END - el) / 400);
      if (el >= END){ ov.remove(); resolve(); return; }
      raf = requestAnimationFrame(frame);
    };
    if (reduced){ // no flight: straight to the make
      setTimeout(() => { if (A){ A.buzzer(); A.swish(); if (heaveStop) heaveStop(); heaveStop = A.heaveSong(); current.cleanup.push(() => { if (heaveStop){ heaveStop(); heaveStop = null; } }); } ov.classList.add('dark', 'txt', 'td'); }, 300);
      setTimeout(() => { ov.remove(); resolve(); }, END); current.cleanup.push(() => ov.remove()); return;
    }
    raf = requestAnimationFrame(frame);
    current.cleanup.push(() => { cancelAnimationFrame(raf); ov.remove(); });
  });
}
function climbScreen(title, qs, onDone){
  let pts = 0; const plays = [], tiers = [];
  app.innerHTML = `<section class="arena hoops" id="arena">
    <canvas id="field" class="bgfield" aria-label="Basketball arena showing how high you have climbed"></canvas>
    <div class="wc-flash" id="wcf" aria-hidden="true"></div><div class="call" id="call" aria-live="polite"></div>
    <div class="ghud">
      <div class="gl"><div class="gbox"><small>CLIMB</small><b id="spot"></b><span id="dd"></span></div></div>
      <div class="gc"><div class="pips" id="pips"></div><small id="pl"></small><span class="gt">${esc(title)}</span></div>
      <div class="gr"><div class="gbox pts"><small>POINTS</small><b id="gp">0</b></div><button class="qbtn" data-go="home">QUIT</button></div>
    </div>
    <div class="stage"><div class="qbox" id="qb"></div><div class="toast" id="toast" aria-live="polite"></div></div>
    <form class="gbar" id="bar"></form>
  </section>`;
  document.body.classList.add('turf');
  const scene = window.BallinArena.make(document.getElementById('field'), document.getElementById('wcf'), { levels: LEVELS });
  current.cleanup.push(() => scene.stop());
  const $ = id => document.getElementById(id);
  const arena = $('arena'), qb = $('qb'), bar = $('bar'), call = $('call'), toast = $('toast');
  const refresh = () => {
    const lv = levelOf(pts), nx = LEVELS.find(l => l[0] > pts);
    $('spot').textContent = pts + ' PTS'; $('dd').textContent = lv[1].toLowerCase();
    $('pl').textContent = `SHOT ${Math.min(plays.length + 1, qs.length)} OF ${qs.length}`;
    $('pips').innerHTML = qs.map((_, i) => `<i class="${tiers[i] ? tiers[i].cls : i === plays.length ? 'now' : ''}"></i>`).join('');
    const gp = $('gp'); if (gp.textContent !== String(pts)){ gp.textContent = pts; gp.parentNode.classList.remove('bump'); void gp.offsetWidth; gp.parentNode.classList.add('bump'); }
    hud(pts);
  };
  refresh();
  const step = i => {
    if (i >= qs.length){ document.body.classList.remove('turf'); window.scrollTo(0, 0); recordHigh(title, pts); recordBoard(title, pts); return onDone({ pts, plays }); }
    const q = qs[i];
    arena.classList.remove('playing'); toast.innerHTML = '';
    askDrive(qb, bar, q, (text, hit) => {
      const t = BTIERS[tierOf(q, hit && hit.name).key], gain = !hit ? 0 : t === BTIERS.world ? 500 : hit.pts, from = pts;   // a Half Courter is worth 500
      pts += gain; plays.push({ id: q.id, hit: hit ? hit.name : null, pts: gain }); tiers.push(t);
      arena.classList.add('playing');
      toast.innerHTML = `<div class="outcome ${t.cls}">${chip(t)}<b>+${gain} PTS</b><span>${hit ? esc(hit.name) : 'no answer'}</span></div>`;
      call.className = 'call'; call.textContent = '';
      (t === BTIERS.world ? halfCourter(arena) : Promise.resolve()).then(() => scene.play(Math.min(from, 800), Math.min(pts, 800), t.key, () => {
        if (t.key === 'air'){ call.textContent = 'SHOT CLOCK VIOLATION'; call.className = 'call on bad'; }
        refresh();
        later(() => step(i + 1), t.key === 'air' ? 1600 : 800);
      }));
    }, '▲ rarer answers climb higher ▲');
  };
  step(0);
}
function hoopsSummary(title, res, extra = '', actions = null){
  const lv = levelOf(res.pts);
  hud(res.pts);
  const cp = copyBtn(`Ballin 🏀 ${lv[1]} · ${res.pts} pts\n${res.plays.map(p => BTIERS[tierOf(byId[p.id], p.hit).key].sq).join('')}`, 'Share result');
  app.innerHTML = `<section class="band"><div class="col"><div class="meta"><b>${esc(title)}</b></div>
    <h2 class="q result-h td">${lv[1]}</h2><p class="hint" style="text-align:center">${lv[2]}</p>
    <div class="score"><b>${res.pts}</b><span>PTS</span></div>
    <ul class="list">${res.plays.map(p => { const q = byId[p.id]; return `<li><span>${esc(q.prompt)}<br><small>${p.hit ? esc(p.hit) : 'No answer'}</small></span>
      <span class="r">${chip(BTIERS[tierOf(q, p.hit).key])}<b>+${p.pts}</b></span></li>`; }).join('')}</ul>
    ${extra}<div class="actions three">${actions || '<button class="btn" data-go="sport-basketball">Play again</button><button class="btn ghost" data-go="home">Locker room</button>'}${cp.html}</div></div></section>`;
  cp.bind();
}

/* ---------- THE LADDER: every mode but soccer and basketball. Points from 0 up; a soccer ball climbs five worlds ---------- */
const LTIERS = {
  air:   { key: 'air', name: 'Airball', cls: 'l-air', sq: '⬛', snd: 'air', pts: 10 },
  ft:    { key: 'ft', name: 'Free Throw', cls: 'l-ft', sq: '🟨', snd: 'common', pts: 20 },
  layup: { key: 'layup', name: 'Layup', cls: 't-cold', sq: '🟦', snd: 'cold', pts: 35 },
  three: { key: 'three', name: '3 Pointer', cls: 't-know', sq: '🟩', snd: 'knower', pts: 50 },
  elite: { key: 'elite', name: 'Elite Pull', cls: 't-elite', sq: '🟥', snd: 'student', pts: 70 },
  world: { key: 'world', name: 'World Class', cls: 'l-wc', sq: '⭐', snd: 'world', pts: 85 },
  one:   { key: 'one', name: 'One Of A Kind', cls: 'l-one', sq: '🌈', snd: 'one', pts: 100 }
};
// Krillions-style classification: every tier is worth a fixed number of points, and an answer's tier comes from how
// familiar it is, i.e. roughly what share of players would say it. Each answer gets an estimated share of guesses from
// its familiarity rank (the same ranking that orders the list: real-data signals, everyday-word frequency, hand review).
// Walking down the list from the most familiar name, the answers that soak up the first 30% of guesses are Airballs,
// the next 20% Free Throws, then 16% Layups, 12% 3 Pointers, 10% Elite Pulls, and the last 12% World Class.
// The single rarest answer is One Of A Kind. No answer scores 0.
// every cutoff raised 2.7% (Max, Dec 2026) so each higher tier takes a slightly rarer answer
const LCUT_HARDER = 1.027;
const LCUTS = [[.30, 'air'], [.50, 'ft'], [.66, 'layup'], [.78, 'three'], [.88, 'elite']].map(([v, k]) => [Math.min(.985, v * LCUT_HARDER), k]);
function ladderKey(q, hitName){
  if (!q || !hitName) return null;
  const list = scored(q), i = list.findIndex(a => a.name === hitName); if (i < 0) return null;
  if (i === list.length - 1) return 'one';
  if (!q._cum){ const w = list.map((_, j) => 1 / Math.pow(j + 1, 0.9)), tot = w.reduce((a, b) => a + b, 0); let c = 0; q._cum = w.map(x => { const b = c; c += x / tot; return b; }); }
  const before = q._cum[i], cut = LCUTS.find(([v]) => before < v);
  return cut ? cut[1] : 'world';
}
function ansPts(q, hitName){ const k = ladderKey(q, hitName); return k ? LTIERS[k].pts : 0; }
function ltierOf(q, hitName){ return LTIERS[ladderKey(q, hitName) || 'air']; }
const LADDER = [
  [0, 'THE LOCKER ROOM', 'still lacing up. the climb starts here.'],
  [151, 'THE STADIUM', 'out of the tunnel and under the lights.'],
  [251, 'THE UPPER DECK', 'up in the nosebleeds and still rising.'],
  [351, 'THE GALAXY OF GREATS', 'floating among the legends.'],
  [450, 'OUTER SPACE', 'out of this world. say hi to the shuttle.']
];
// small 8-bit result icons (Max): 9x9 pixel sprites drawn as crisp SVG squares
const PIX = (rows, pal) => `<svg class="pix" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${rows.map((r, y) => [...r].map((c, x) => pal[c] ? `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[c]}"/>` : '').join('')).join('')}</svg>`;
const RESULT_ICON = {
  air: PIX(['.........', '...aa....', '..abba.a.', '.abbbbaba', 'abbbbbbba', 'abbbbbbba', '.abbbbba.', '..aaaaa..', '.........'], { a: '#6f685c', b: '#b7ad9a' }),
  ft: PIX(['..aaaaa..', '.abbbbba.', 'abaaaaaba', 'aba...aba', 'aba.c.aba', 'aba...aba', 'abaaaaaba', '.abbbbba.', '..aaaaa..'], { a: '#efe3a6', b: '#8a7d3a', c: '#ff5a5a' }),
  layup: PIX(['..aaaaa..', '.abbcbba.', 'abbbcbbba', 'acccccccа', 'abbbcbbba', 'abbbcbbba', '.abbcbba.', '..aaaaa..', '.........'].map(r => r.replace('а', 'a')), { a: '#5a2a0a', b: '#ff8a2a', c: '#5a2a0a' }),
  three: PIX(['.........', 'aaaaaaaaa', 'abbbbbbba', 'abccbccba', 'abbcbcbba', 'abccbccba', 'abbbbbbba', 'aaaaaaaaa', '.........'], { a: '#0f4a1f', b: '#3fbf5c', c: '#eaffd0' }),
  elite: PIX(['....a....', '...aa....', '...aba...', '..abba.a.', '.abbcbaa.', '.abccbba.', 'abccccba.', 'abcdddcba', '.aaaaaaa.'].map(r => r.length < 9 ? r + '.' : r), { a: '#c81a0a', b: '#ff3a2a', c: '#ff9a2a', d: '#ffe080' }),
  world: PIX(['....a....', '....a....', '...aba...', 'aaabbbaaa', '.abbbbba.', '..abbba..', '.abbabba.', '.aba.aba.', '.a.....a.'], { a: '#c98a00', b: '#ffd23f' }),
  one: PIX(['.........', '..aaaaa..', '.abbbbba.', 'abcccccba', 'abcdddcba', 'bcd...dcb', 'cd.....dc', 'd.......d', '.........'], { a: '#ff3a5a', b: '#ffb02a', c: '#3dff8b', d: '#3fa8ff' })
};
const RESULT_LINE = { air: 'Everybody said that one. Dig deeper.', ft: 'On the board, but plenty of people knew it.', layup: 'A solid pull from real fans.', three: 'From downtown. Not many went there.', elite: 'Elite. Most people never think of that.', world: 'A true deep cut. Almost nobody goes this far.', one: 'The rarest answer on the list. Nobody else had it.' };
// the tier a saved play was awarded: stored with the play; older saves fall back to the tier worth those points,
// else the old point bands, so a label never disagrees with its points
const OLD_BANDS = [[10, 'air'], [28, 'ft'], [48, 'layup'], [56, 'three'], [80, 'elite'], [99, 'world'], [100, 'one']];
const playTier = (q, p) => LTIERS[p.tier] || Object.values(LTIERS).find(t => p.hit && t.pts === p.pts) || (p.hit ? LTIERS[OLD_BANDS.find(([v]) => (p.pts || 0) <= v)[1]] : LTIERS.air);
const ladderOf = p => LADDER.filter(l => p >= l[0]).pop();
const ladderPts = r => r.plays.reduce((s, p) => s + (p.pts || 0), 0);
function ladderScreen(title, qs, base, onDone){
  let pts = 0; const plays = [], tiers = [];
  app.innerHTML = `<section class="arena climbing" id="arena">
    <canvas id="field" class="bgfield" aria-label="A football climbing from the locker room to outer space as your points add up"></canvas>
    <div class="wc-flash" id="wcf" aria-hidden="true"></div><div class="call" id="call" aria-live="polite"></div>
    <div class="ghud">
      <div class="gl"><div class="gbox"><small>POINTS</small><b id="gp">0</b></div></div>
      <div class="gc"><div class="pips" id="pips"></div><small id="pl"></small><span class="gt">${esc(title)}</span></div>
      <div class="gr"><button class="qbtn" data-go="home">QUIT</button></div>
    </div>
    <div class="stage"><div class="qbox" id="qb"></div><div class="toast" id="toast" aria-live="polite"></div></div>
    <form class="gbar" id="bar"></form>
  </section>`;
  document.body.classList.add('turf');
  if (window.BallinAudio){ BallinAudio.music(false); BallinAudio.crowd(true); current.cleanup.push(() => BallinAudio.crowd(false)); }
  const scene = window.BallinWorld.make(document.getElementById('field'), document.getElementById('wcf'));
  current.cleanup.push(() => scene.stop()); scene.set(0);
  const $ = id => document.getElementById(id), hints = { left: 1 };
  const arena = $('arena'), qb = $('qb'), bar = $('bar'), call = $('call'), toast = $('toast');
  const refresh = () => {
    $('pl').textContent = `QUESTION ${Math.min(plays.length + 1, qs.length)} OF ${qs.length}`;
    $('pips').innerHTML = qs.map((_, i) => `<i class="${tiers[i] ? tiers[i].cls : i === plays.length ? 'now' : ''}"></i>`).join('');
    const gp = $('gp'); if (gp.textContent !== String(pts)){ gp.textContent = pts; gp.parentNode.classList.remove('bump'); void gp.offsetWidth; gp.parentNode.classList.add('bump'); }
    hud(base + pts);
  };
  refresh();
  const step = i => {
    if (i >= qs.length){ document.body.classList.remove('turf'); window.scrollTo(0, 0); recordHigh(title, pts); recordBoard(title, pts); return onDone({ pts, plays }); }
    const q = qs[i];
    arena.classList.remove('playing'); toast.innerHTML = ''; scene.untag();
    askDrive(qb, bar, q, (text, hit) => {
      const name = hit && hit.name, cap = q._hinted && ['elite', 'world', 'one'].includes(ltierOf(q, name).key), t = cap ? LTIERS.three : ltierOf(q, name), gain = cap ? LTIERS.three.pts : ansPts(q, name), from = pts;
      pts += gain; plays.push({ id: q.id, hit: name || null, pts: gain, tier: t.key }); tiers.push(t);
      arena.classList.add('playing');
      toast.innerHTML = ''; call.className = 'call'; call.textContent = '';
      SND(t.snd);
      Promise.resolve().then(   /* no One Of A Kind intro (Max) */ () => scene.play(from, pts, t.key, () => {
        refresh();
        // the result card with a 4 second countdown bottom left before the next question
        const rb = document.createElement('div'); rb.className = `rbox ${t.cls}`;
        rb.innerHTML = `<div class="ri" aria-hidden="true">${RESULT_ICON[t.key] || ''}</div><i class="rt">${hit ? tname(t) : 'NO ANSWER'}</i><span class="ra">${hit ? `\u201C${esc(hit.name)}\u201D` : '\u2014'}</span><b><em>+${gain} PTS</em> \u00B7 ${pts} total</b><small>${hit ? RESULT_LINE[t.key] || '' : 'The clock beat you. Next one.'}</small>`;
        const dim = document.createElement('div'); dim.className = 'rdim'; arena.appendChild(dim);   // the scene fades back so the result reads cleanly
        arena.appendChild(rb);
        const nc = document.createElement('div'); nc.className = 'nextclock'; nc.innerHTML = `<i></i><b>3</b><small>${i + 1 < qs.length ? 'NEXT QUESTION' : 'FINAL SCORE'}</small>`;
        arena.appendChild(nc);
        // result stays 4 seconds (Max); a click or tap anywhere skips straight to the next question
        let n = 4, done = false; nc.querySelector('b').textContent = n;
        const hint = document.createElement('div'); hint.className = 'rskip'; hint.textContent = matchMedia('(pointer: fine)').matches ? 'CLICK OR PRESS SPACE TO SKIP' : 'TAP TO SKIP'; rb.appendChild(hint);
        const go = () => { if (done) return; done = true; arena.removeEventListener('pointerdown', skip); removeEventListener('keydown', key); rb.remove(); dim.remove(); nc.remove(); step(i + 1); };
        const skip = e => { if (e.target.closest('input,button,a')) return; e.preventDefault(); go(); };
        const key = e => { if (e.code === 'Space' || e.key === ' '){ e.preventDefault(); go(); } };   // spacebar skips on a computer (Max)
        later(() => { arena.addEventListener('pointerdown', skip); addEventListener('keydown', key); }, 150);
        current.cleanup.push(() => removeEventListener('keydown', key));
        current.cleanup.push(() => arena.removeEventListener('pointerdown', skip));
        const tick = () => { if (done) return; n--; if (n > 0){ nc.querySelector('b').textContent = n; SND('tick'); later(tick, 1000); } else go(); };
        later(tick, 1000);
      }, hit ? hit.name : 'no answer'));
    }, '▲ rarer answers climb higher ▲', hints);
  };
  step(0);
}
function ladderSummary(title, res, extra = '', actions = ''){
  const lv = ladderOf(res.pts);
  return `<div class="meta"><b>${esc(title)}</b></div>
    <h2 class="q result-h td">${lv[1]}</h2><p class="hint" style="text-align:center">${lv[2]}</p>
    <div class="score"><b>${res.pts}</b><span>POINTS</span></div>
    <ul class="list">${res.plays.map(p => { const q = byId[p.id]; return `<li><span>${esc(q ? q.prompt : p.id)}<br><small>${p.hit ? esc(p.hit) : 'No answer'}</small></span>
      <span class="r">${chip(playTier(q, p))}<b>+${p.pts}</b></span></li>`; }).join('')}</ul>${extra}${actions}`;
}
const ladderShare = (head, res) => `${head} · ${ladderOf(res.pts)[1]} · ${res.pts} pts\n${res.plays.map(p => playTier(byId[p.id], p).sq).join('')}`;

/* ---------- HOME ---------- */
const SPORT_LOCKED = true;   // Your sport is locked (under maintenance) per Max; set to false to reopen
const DAILY_ONLY = true;   // other modes switched off for now; set to false to bring them back
function home(){
  const n = dayNum(), done = store.get('ladder:' + n), st = store.get('stats', { played: 0 });
  const cards = [
    ['daily', 'Daily climb', `Seven new sports questions. Rack up points and climb all five levels. Today is Ballin #${dailyNo(n)}.`, 'Free', done ? 'See result' : 'Play today'],
    ['unlimited', 'Unlimited', DAILY_ONLY ? 'Game after game with brand-new questions every time. Your run keeps going until you stop.' : 'Endless games with new questions every time: all sports mixed, or pick basketball, baseball, football, hockey or soccer.', PRICES.unlimited, 'Start'],
    ['yoursport', 'Your sport', `Pick basketball, baseball, football, hockey or soccer (You're the Manager). ${PRICES.sport} a sport or ${PRICES.allSports} for all five.`, `${PRICES.sport} / ${PRICES.allSports}`, 'Pick a sport'],
    ['knockout', 'Knockout', 'You versus five CPUs. The lowest score each round goes home.', 'COMING SOON!', '', true]
  ].slice(0, DAILY_ONLY ? 3 : 4);
  const note = `<div class="card note-card"><h2>Developers note</h2><p>This game is still under development, what you are playing is miles away from our final product, enjoy!</p><button class="devup-btn" data-go="devupdates">Dev updates${DEV_UPDATES.length ? ` <em>${DEV_UPDATES.length}</em>` : ''}</button><p class="sig">-Ballin.io</p></div>`;   // always the last box (bottom right)
  app.innerHTML = `<section class="hero"><div class="wrap"><h1>BALLIN<span>.</span></h1>
    <p class="blink">Welcome Player</p>
    <p class="hero-tag">Name the rarest answer you can. Next daily in <b id="cd">${countdown()}</b></p>
    <p class="stage-note">(Early Access Testing)</p>
</div></section>
    <section class="band"><div class="wrap">
      ${DAILY_ONLY ? '' : `<div class="soc top"><h2>SPORT OF CHOICE</h2><p>Seven questions from just one sport. Basketball climbs the arena.</p>
        <div class="soc-row">${Object.entries(SPORTS).map(([k, s]) => `<button class="soc-s" data-go="sport-${k}"><span aria-hidden="true">${s.icon}</span><b>${s.name}</b><small>${s.mode}</small><i class="soc-price">${PRICES.sport}</i></button>`).join('')}</div></div>`}
      <div class="grid${DAILY_ONLY ? ' solo' : ''}">${cards.map(c => `<div class="card${c[5] ? ' soon-card' : ''}${c[0] === 'yoursport' && SPORT_LOCKED ? ' locked-card' : ''}"><h2>${c[1]}${c[0] === 'yoursport' && SPORT_LOCKED ? ' <small class="maint">(UNDER MAINTENANCE)</small>' : ''}</h2><p>${c[2]}</p>
      ${c[0] === 'yoursport' && !SPORT_LOCKED ? `<div class="ys-icons">${Object.entries(SPORTS).map(([k, s]) => `<button class="ys-i" data-go="sport-${k}" title="${esc(s.name)}" aria-label="${esc(s.name)}">${s.icon}</button>`).join('')}</div>` : ''}
      <div class="row"><span class="price">${['unlimited', 'yoursport'].includes(c[0]) ? `<s>${c[3]}</s><b class="free-now">FREE <small>(for now)</small></b>` : c[3]}</span>${c[5] ? '' : c[0] === 'yoursport' && SPORT_LOCKED ? '<button class="btn" disabled>🔒 Locked</button>' : `<button class="btn" data-go="${c[0]}">${c[4]}</button>`}</div></div>`).join('')}${note}</div>

      <div class="hs"><span>Games played <b>${st.played}</b></span><span>Best score <b>${st.best ? st.best + ' pts' : '—'}</b></span><span>Top level <b>${st.best ? ladderOf(st.best)[1].replace(/^THE /, '') : '—'}</b></span></div></div></section>`;
  document.body.classList.add('home-calm'); current.cleanup.push(() => document.body.classList.remove('home-calm'));   /* calmer home screen (Max) */
  startClock();
}

/* ---------- ticker + routing ---------- */
const QUOTES = [
  // meme quotes (Max asked for these alongside the classics)
  ["IT'S TIME TO GO", 'the internet'],
  ['THAT TASTES LIKE PROMOTION', 'the internet'],
  ["We're talkin' about practice.", 'Allen Iverson'],
  ["I'm just here so I won't get fined.", 'Marshawn Lynch'],
  ['They are who we thought they were!', 'Dennis Green'],
  ['Playoffs?! Don\'t talk about playoffs!', 'Jim Mora'],
  ['You play to win the game!', 'Herm Edwards'],
  ['Mamba out.', 'Kobe Bryant'],
  ['Ball don\'t lie.', 'Rasheed Wallace'],
  ["We want the ball and we're gonna score!", 'Matt Hasselbeck'],
  ['Do your job.', 'Bill Belichick'],
  ["You miss 100% of the shots you don't take.", 'Wayne Gretzky'],
  ["It ain't over till it's over.", 'Yogi Berra'],
  ['Baseball is ninety percent mental. The other half is physical.', 'Yogi Berra'],
  ['Float like a butterfly, sting like a bee.', 'Muhammad Ali'],
  ["I hated every minute of training, but I said, 'Don't quit. Suffer now and live the rest of your life as a champion.'", 'Muhammad Ali'],
  ["I've failed over and over and over again in my life. And that is why I succeed.", 'Michael Jordan'],
  ['Talent wins games, but teamwork and intelligence win championships.', 'Michael Jordan'],
  ['Some people want it to happen, some wish it would happen, others make it happen.', 'Michael Jordan'],
  ['Everything negative, pressure, challenges, is all an opportunity for me to rise.', 'Kobe Bryant'],
  ['Hard work beats talent when talent fails to work hard.', 'Tim Notke'],
  ['Champions keep playing until they get it right.', 'Billie Jean King'],
  ['The more difficult the victory, the greater the happiness in winning.', 'Pelé'],
  ['Today I consider myself the luckiest man on the face of the earth.', 'Lou Gehrig'],
  ['Nobody who ever gave his best regretted it.', 'George Halas'],
  ["The difference between the impossible and the possible lies in a person's determination.", 'Tommy Lasorda'],
  ["There may be people that have more talent than you, but there's no excuse for anyone to work harder than you do.", 'Derek Jeter'],
  ['Age is no barrier. It\'s a limitation you put on your mind.', 'Jackie Joyner-Kersee'],
  ['Never let the fear of striking out keep you from playing the game.', 'Babe Ruth'],
  ['Persistence can change failure into extraordinary achievement.', 'Marv Levy'],
  ['Excellence is the gradual result of always striving to do better.', 'Pat Riley']
];
let lastQuote = -1;
/* high scores per mode, shown in the quote bar (Max). Kept on this device for now. */
const modeOf = t => /^Ballin #/.test(t) ? 'Daily' : t.replace(/ · (Game \d+|Replay|Your sport).*$/, '').replace(/ · .*$/, '');
function recordHigh(title, pts){
  const m = modeOf(title || ''), h = store.get('highs', {});
  if (!m || !(pts > (h[m] ? h[m].pts : -1))) return;
  h[m] = { pts, name: (store.get('name', '') || 'YOU').toUpperCase() }; store.set('highs', h);
}
/* leaderboard entries: Daily (first attempt only) and Unlimited games. On this device until the online board is connected. */
function recordBoard(title, pts){
  const t = title || '', board = /^Ballin #/.test(t) ? (/Replay/.test(t) ? null : 'daily') : /^Unlimited/.test(t) ? 'unlimited' : null;
  if (!board) return;
  const lb = store.get('lb', { daily: [], unlimited: [] });
  lb[board].push({ pts, name: (store.get('name', '') || 'YOU').toUpperCase(), when: Date.now(), no: board === 'daily' ? dailyNo(dayNum()) : null });
  lb[board] = lb[board].sort((a, b) => b.pts - a.pts).slice(0, 25); store.set('lb', lb);
}
function leaderboard(){
  hud(null);
  const lb = store.get('lb', { daily: [], unlimited: [] });
  const col = (name, rows, daily) => `<div class="lbcol"><h3>${name}</h3>${rows.length ? `<ol>${rows.slice(0, 10).map((r, i) => `<li class="${i < 3 ? 'top' + (i + 1) : ''}"><span class="rk">${i + 1}</span><span class="nm">${esc(r.name)}${daily && r.no ? ` <small>#${r.no}</small>` : ''}</span><b>${r.pts}</b></li>`).join('')}</ol>` : '<p class="hint">No scores yet. Go play!</p>'}</div>`;
  app.innerHTML = `<section class="band"><div class="col lbwrap"><h2 class="q td">LEADERBOARD</h2>
    <p class="hint" style="text-align:center">Highest scores on this device for now. The all-players board is coming soon. Set your name in Settings.</p>
    <div class="lbgrid">${col('Daily', lb.daily, true)}${col('Unlimited', lb.unlimited)}</div>
    <div class="actions"><button class="btn ghost" data-go="home">Locker room</button></div></div></section>`;
}
function ticker(){   // a fresh random sports quote every time the page changes
  const t = document.getElementById('tick'); if (!t) return;
  // three different quotes scrolling at once (Max), never the same lead quote twice in a row
  const pick = []; while (pick.length < Math.min(3, QUOTES.length)){ const i = Math.floor(Math.random() * QUOTES.length); if (!pick.includes(i) && !(pick.length === 0 && i === lastQuote)) pick.push(i); }
  lastQuote = pick[0];
  const highs = Object.entries(store.get('highs', {})).sort((a, b) => b[1].pts - a[1].pts)
    .map(([m, h]) => `<span class="hs">HIGH SCORE · ${esc(m.toUpperCase())} <b>${h.pts} PTS — ${esc(h.name)}</b></span>`);
  const quotes = pick.map(i => { const [q, who] = QUOTES[i]; return `<span>"${esc(q)}" <b>— ${esc(who)}</b></span>`; });
  const items = (highs.length ? [highs.join(''), ...quotes] : quotes).join('');
  t.innerHTML = `<div class="tk">${items}${items}</div>`;   // two copies so the scroll loops seamlessly
}
const KNOCKOUT_ON = false;   // knockout is switched off for now; flip to true to bring it back
function knockoutSoon(){
  app.innerHTML = `<section class="band"><div class="col soon"><h2 class="q">Knockout</h2><p class="big-soon">COMING SOON!</p>
    <p class="hint">Head-to-head knockout against five CPUs is on the bench for now.</p><div class="actions"><button class="btn" data-go="daily">Play today's daily</button></div></div></section>`;
}
const views = { home, daily, knockout: KNOCKOUT_ON ? knockout : knockoutSoon, unlimited: unlimitedPick, 'unlimited-all': () => unlimited(true), archive };
if (DAILY_ONLY){ Object.keys(views).forEach(v => { if (v !== 'home' && v !== 'daily') delete views[v]; }); views.unlimited = () => unlimited(true); }
else Object.keys(SPORTS).forEach(k => { views['unlimited-' + k] = () => unlimitedSport(k, true); });
views.yoursport = yourSport; views.devupdates = devUpdates; /* leaderboard and email sign-up removed (Max) */ Object.keys(SPORTS).forEach(k => { views['sport-' + k] = () => sportMode(k); });
/* Start Your Legacy (Max): name + Gmail, required on each device before Unlimited. Kept on the device until the online database is connected. */
const legacy = () => store.get('legacy', null);
function legacyPage(){
  const back = legacyPage.then || 'unlimited', had = legacy() || {};
  app.innerHTML = `<section class="band"><div class="col legwrap"><h2 class="q td">START YOUR LEGACY</h2>
    <p class="hint" style="text-align:center">Sign up once on this device to access more features, like Unlimited and the leaderboard.</p>
    <form id="legf" class="legf" novalidate>
      <label><span>Your name</span><input id="lgn" maxlength="16" autocomplete="nickname" required value="${esc(had.name || store.get('name', ''))}"></label>
      <label><span>Gmail</span><input id="lge" type="email" autocomplete="email" placeholder="you@gmail.com" required value="${esc(had.email || '')}"></label>
      <p class="lgerr" id="lgerr" role="alert"></p>
      <button class="btn" type="submit">${had.email ? 'Save' : 'Start my legacy'}</button>
      <p class="hint small">Used for your Ballin profile and the leaderboard. We won't share it.</p>
    </form>
    <div class="actions"><button class="btn ghost" data-go="home">Locker room</button></div></div></section>`;
  document.getElementById('legf').onsubmit = e => {
    e.preventDefault();
    const name = document.getElementById('lgn').value.trim(), email = document.getElementById('lge').value.trim().toLowerCase(), err = document.getElementById('lgerr');
    if (name.length < 2) return err.textContent = 'Enter your name (2+ letters).';
    if (!/^[^\s@]+@gmail\.com$/.test(email)) return err.textContent = 'Enter a Gmail address (ends in @gmail.com).';
    store.set('legacy', { name, email, when: Date.now() }); store.set('name', name.slice(0, 12));
    const to = legacyPage.then; legacyPage.then = null; route(to || 'home');
  };
}
function route(v){
  route.clean(); hud(null); document.body.classList.remove('turf'); ticker();
  if (!views[v] || (SPORT_LOCKED && (v === 'yoursport' || v.startsWith('sport-')))) v = 'home';
  document.body.classList.toggle('home', v === 'home');   /* home page: no top banner, just the settings button (Max) */
  if (location.hash.slice(1) !== v) history.replaceState(null, '', v === 'home' ? location.pathname : '#' + v);
  if (window.BallinAudio) BallinAudio.music(v === 'home');
  views[v](); window.scrollTo(0, 0);
}
route.clean = () => { current.cleanup.splice(0).forEach(f => f()); };
document.addEventListener('click', e => { if (e.target.closest('button, .btn')) SND('click'); const g = e.target.closest('[data-go]'); if (g) route(g.dataset.go); });

const FX_NAMES = ['LOW', 'MID', 'MAX'];
const FX_LEVEL = () => { const v = localStorage.getItem('ballin:fx'); return v === null || isNaN(+v) ? 2 : Math.max(0, Math.min(2, +v)); };
/* ---------- settings: volume sliders + points index (gear, top right) ---------- */
// points index + how answers are scored (replaces the old FAQ, per Max)
const PTS_INDEX = () => `<h3>Answer tiers</h3>
  <p class="hint">Like Krillions, every tier is worth a fixed number of points, and the rarer your answer, the higher the tier. Seven questions, so a perfect climb is 700.</p>
  <table class="ptab"><tbody>${[['air', 'A household name: one of the first answers most players would give'], ['ft', 'A familiar answer a lot of players would think of'], ['layup', 'Known to real fans, but not the first names people say'], ['three', 'An uncommon answer from the deeper half of the list'], ['elite', 'A rare answer most players would never think of'], ['world', 'A true deep cut that almost nobody says'], ['one', 'The single rarest answer on the list']]
    .map(([k, d]) => `<tr><td>${chip(LTIERS[k])}</td><td><b>${LTIERS[k].pts} pts</b></td><td>${d}</td></tr>`).join('')}</tbody></table>
  <h3>Where your points take you</h3>
  <table class="ptab"><tbody>${[['0–150', 'The locker room'], ['151–250', 'The stadium'], ['251–350', 'The upper deck'], ['351–449', 'The Galaxy of Greats'], ['450+', 'Outer space']].map(([r, d]) => `<tr><td><b>${r}</b></td><td>${d}</td></tr>`).join('')}</tbody></table>
  <h3>How answers are classified</h3>
  <p>Every question has a list of correct answers ranked by familiarity, from the names everyone knows to the deepest cuts. The ranking uses real data (years with the team, honors, Hall of Fame status, caps, goals and draft position), how often a name shows up in everyday English text, and a hand review of the most played questions.</p>
  <p>From that ranking we estimate what share of players would give each answer, the way Krillions sorts answers by how many people say them. The answers that would take the first 30% of guesses are Airballs, the next 20% Free Throws, then 16% Layups, 12% 3 Pointers, 10% Elite Pulls and the last 12% World Class. The single rarest answer is One Of A Kind. So on a list of 50, only the 3 or 4 biggest names are Airballs, and roughly the bottom third is World Class.</p>
  <p>Answers are forgiving: small typos are accepted (one for names of 5+ letters, two for 8+), and a close name pops up with a question mark so you can fill it in. A wrong answer lets you try again until the clock runs out. HINT shows the first letters of a deep cut, and IDK skips the question for 0 points.</p>
  <p>The daily climb changes every day at midnight Central time (CT), and everyone gets the same 7 questions. Soccer and basketball keep their own scoring.</p>`;
function settingsPanel(){
  if (document.getElementById('setp')) return;
  const v = window.BallinAudio ? BallinAudio.vol : { music: .5, sfx: .7, crowd: .4 };
  const p = document.createElement('div'); p.id = 'setp'; p.className = 'setp'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Settings');
  const slider = (k, label) => `<label class="vs"><span>${label}</span><input type="range" min="0" max="100" value="${Math.round(v[k] * 100)}" data-k="${k}"><b>${Math.round(v[k] * 100)}</b></label>`;
  p.innerHTML = `<div class="setbox"><div class="seth"><h2>SETTINGS</h2><button class="x" id="setx" aria-label="Close settings">✕</button></div>
    <div class="tabs"><button class="tab on" data-t="vol">Volume sliders</button><button class="tab" data-t="faq">Points index</button></div>
    <div class="tp" data-p="vol"><label class="vs nm"><span>Your name (for high scores)</span><input type="text" maxlength="12" id="pname" placeholder="YOU" value="${esc(store.get('name', ''))}"></label>${slider('sfx', 'Sound effects')}${slider('crowd', 'Crowd noise')}<label class="vs fxs"><span>Animation intensity</span><input type="range" min="0" max="2" step="1" value="${FX_LEVEL()}" data-fx="1"><b>${FX_NAMES[FX_LEVEL()]}</b></label><div class="actions"><button class="btn ghost" id="tsnd">Test sound</button><span class="hint" id="tst"></span></div>
      <p class="hint">Sound starts after your first tap. No sound? Turn your device volume up, and on an iPhone flip off the silent switch.</p></div>
    <div class="tp pidx" data-p="faq" hidden>${PTS_INDEX()}</div></div>`;
  document.body.appendChild(p);
  const close = () => p.remove();
  p.onclick = e => { if (e.target === p) close(); };
  p.querySelector('#setx').onclick = close;
  p.querySelectorAll('.tab').forEach(b => b.onclick = () => { p.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === b)); p.querySelectorAll('.tp').forEach(x => x.hidden = x.dataset.p !== b.dataset.t); });
  const ts = p.querySelector('#tsnd'); if (ts) ts.onclick = () => { if (!window.BallinAudio) return; BallinAudio.unlock(); SND('td');
    setTimeout(() => { const st = BallinAudio.state; p.querySelector('#tst').textContent = st === 'running' ? 'Sound is on. Hear the fanfare?' : 'Your browser is blocking sound (' + st + '). Tap again, or open the game in its own tab.'; }, 300); };
  p.querySelector('#pname').oninput = e => store.set('name', e.target.value.trim().slice(0, 12));
  p.querySelectorAll('input[data-fx]').forEach(r => r.oninput = () => { localStorage.setItem('ballin:fx', r.value); r.nextElementSibling.textContent = FX_NAMES[r.value]; });
  p.querySelectorAll('input[type=range]:not([data-fx])').forEach(r => r.oninput = () => { r.nextElementSibling.textContent = r.value; if (window.BallinAudio){ BallinAudio.setVol(r.dataset.k, r.value / 100); if (r.dataset.k === 'sfx') SND('tick'); if (r.dataset.k === 'crowd') BallinAudio.roar(.3, .6); } });
  addEventListener('keydown', function esc(e){ if (e.key === 'Escape'){ close(); removeEventListener('keydown', esc); } });
}
document.getElementById('gear').onclick = settingsPanel;
window.addEventListener('hashchange', () => route(location.hash.slice(1)));
route(['legacy', ''].includes(location.hash.slice(1)) ? 'home' : location.hash.slice(1));   /* opening the site lands on home; sign-up only when a feature needs it (Max) */
}
