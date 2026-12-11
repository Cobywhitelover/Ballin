/* Ballin question engine (Unlimited).
   A separate module that (1) builds new questions procedurally from the roster data, (2) tags every question in the pool
   with sport, format, era and difficulty, and (3) picks games with anti-repetition: a long question history, near-duplicate
   detection, sport / format / team rotation and a lean toward 1990 and later. (Difficulty levels were removed at Max's request.)
   Answers always come from real roster data or hand-checked lists; nothing here invents a fact.
   Public API: window.BallinEngine = { setup(sources), next(n, opts), stats(), describe(q) } */
window.BallinEngine = (() => {
  const D = window.BALLIN_ROSTER_DATA;
  const NOW = 2026, MIN = 20, MAX = 400;   /* Max: at least 20 possible answers */
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]/g, '');
  const the = l => /^(the |Athletics)/.test(l) ? l : 'the ' + l;
  const LEAGUE = { Basketball: 'NBA', Hockey: 'NHL', Football: 'NFL', Baseball: 'MLB' };

  /* ---------- answers from player indexes: most famous first, unique surnames accepted ---------- */
  const fame = i => (D && D.pv[i]) || 0;
  function answerList(idx){
    const ids = [...new Set(idx)].sort((a, b) => fame(b) - fame(a)), names = ids.map(i => D.names[i]);
    const last = n => { const w = n.replace(/\s*\(.*\)/, '').replace(/,? (Jr\.?|Sr\.?|III|II|IV)$/, '').split(' '); return w.length > 1 ? w.slice(1).join(' ') : w[0]; };
    const counts = {}; names.forEach(n => { const w = norm(last(n)); counts[w] = (counts[w] || 0) + 1; });
    return names.map(n => { const al = [n], w = last(n); if (w !== n && counts[norm(w)] === 1 && norm(w).length >= 4) al.push(w); return al; });
  }

  /* ---------- procedural templates built from team rosters ---------- */
  // stints per player per sport: { sport: Map(playerIdx -> [{pool, a, b}]) }, only teams with real years (b = last season)
  function stintIndex(){
    const by = {};
    for (const p of D.pools){
      if (p.k !== 'team' || p.z === 'none' || !LEAGUE[p.s]) continue;
      const split = p.z === 'split', mp = by[p.s] || (by[p.s] = new Map());
      for (const m of p.m){
        let a = 1e9, b = 0; for (let k = 1; k < m.length; k += 2){ a = Math.min(a, m[k]); b = Math.max(b, split ? m[k + 1] - 1 : m[k + 1]); }
        if (!b) continue;
        if (!mp.has(m[0])) mp.set(m[0], []);
        mp.get(m[0]).push({ pool: p, a, b });
      }
    }
    return by;
  }
  const lazy = (q, fn) => { let c = null; Object.defineProperty(q, 'answers', { get(){ return c || (c = answerList(fn())); }, enumerable: true }); return q; };

  function generate(divisions){
    if (!D) return [];
    const out = [], by = stintIndex();
    const SINCE = { Basketball: [1990, 2005, 2015], Hockey: [1995, 2010], Baseball: [1990, 2005, 2015], Football: [2012] };
    for (const sport of Object.keys(by)){
      const mp = by[sport], lg = LEAGUE[sport];
      // 1) franchise lifers (replaces "played for both", per Max): "played 8 or more seasons for the X since YEAR"
      const SINCE = { Basketball: [1990, 2005], Hockey: [1995], Baseball: [1990, 2005], Football: [2012] }[sport] || [];
      for (const p of D.pools){
        if (p.s !== sport || p.k !== 'team' || p.z === 'none') continue;
        const split = p.z === 'split';
        for (const since of SINCE) for (const n of sport === 'Football' ? [5, 7] : [6, 8, 10]){
          const pls = [];
          for (const m of p.m){ let c = 0; for (let k = 1; k < m.length; k += 2){ const a = Math.max(m[k], since), b = split ? m[k + 1] - 1 : m[k + 1]; if (b >= a) c += b - a + 1; } if (c >= n) pls.push(m[0]); }
          if (pls.length < MIN || pls.length > MAX) continue;
          out.push(lazy({ id: `e:loyal:${p.i}:${n}:${since}`, sport, fmt: 'loyal', topic: 'e:loyal:' + sport, sig: 'loyal:' + p.i, ents: [p.i], span: [since, NOW], size: pls.length,
            prompt: `Name a player who played ${n} or more seasons for ${the(p.l)} since ${since}` }, () => pls));
        }
      }
      // 2) journeymen: "played for N or more NBA teams since YEAR" (only leagues where every team has years, so the list is complete)
      if (sport !== 'Baseball') for (const since of [1990, 2000, 2010]) for (const n of [4, 5, 6, 7, 8]){
        if (sport === 'Football' && since !== 2010) continue;
        const pls = []; for (const [pl, st] of mp){ if (new Set(st.filter(s => s.b >= since).map(s => s.pool.i)).size >= n) pls.push(pl); }
        if (pls.length < MIN || pls.length > MAX) continue;
        const yr = sport === 'Football' ? 'since 2012' : `since ${since}`;
        out.push(lazy({ id: `e:journey:${sport}:${n}:${since}`, sport, fmt: 'journey', topic: 'e:journey:' + sport, sig: `journey:${sport}:${n}`, ents: [], span: [since, NOW], size: pls.length,
          prompt: `Name an ${lg} player who played for ${n} or more teams ${yr}` }, () => pls));
      }
      // 3) division hoppers: "played for 2 (or 3) different NFC East teams"
      for (const dv of divisions.filter(d => d.sport === sport && sport !== 'Baseball')){   // current members only, every one with years
        const ids = new Set(D.pools.filter(p => p.k === 'team' && p.z !== 'none' && dv.teams.has(norm(p.l.replace(/^the /, '')))).map(p => p.i));
        if (ids.size !== dv.teams.size) continue;
        for (const n of [2, 3]){
          const since = sport === 'Football' ? 2012 : 1990;
          const pls = []; for (const [pl, st] of mp){ if (new Set(st.filter(s => s.b >= since && ids.has(s.pool.i)).map(s => s.pool.i)).size >= n) pls.push(pl); }
          if (pls.length < MIN || pls.length > MAX) continue;
          out.push(lazy({ id: `e:div:${dv.key}:${n}`, sport, fmt: 'division', topic: 'e:div:' + sport, sig: `div:${dv.key}`, ents: [...ids], span: [since, NOW], size: pls.length,
            prompt: `Name a player who played for ${n} or more of today's ${dv.name} teams since ${since}`, teams: D.pools.filter(p => ids.has(p.i)).map(p => p.l).sort() }, () => pls));   /* teams shown under the question (Max) */
        }
      }
    }
    return out;
  }

  /* ---------- tagging: format, era, difficulty ---------- */
  const spanOf = q => q.span || ((m => m ? [+m[1], +m[2]] : null)(/:(\d{4})-(\d{4})$/.exec(q.id))) || ((m => m ? [+m[1], +m[1]] : [0, NOW])(/\b(19\d\d|20\d\d)\b/.exec(q.prompt)));
  function fmtOf(q){
    if (q.fmt) return q.fmt;
    if (q.roster){ if (q.mates) return 'teammates'; if (['draft', 'class1', 'college'].includes(q.kind)) return 'draft';
      if (q.kind === 'nation' || q.kind === 'squad' || q.kind === 'event') return 'squad'; if (q.kind === 'goals' || q.kind === 'sbtd') return 'scored';
      if (q.kind === 'qb') return 'starters'; return /:all$/.test(q.id) ? 'franchise' : 'roster'; }
    if (/^g:/.test(q.id)) return 'award';
    if (q.cat === 'broad') return /^x-d-/.test(q.id) ? 'division-teams' : /^x-c-/.test(q.id) ? 'coach' : /^x-n-/.test(q.id) ? 'country' : 'broad';
    if (q.cat) return q.cat; return 'classic';
  }
  // difficulty 1 (Rookie) .. 5 (Hall of Fame) = how famous the answers are, not how long the question is
  const pvOf = new Map(); if (D) D.names.forEach((n, i) => { if (!pvOf.has(n)) pvOf.set(n, D.pv[i] || 0); });
  function levelOf(q){
    if (q._lvl) return q._lvl;
    let lvl;
    const top = q.answers.slice(0, 10).map(a => pvOf.get(a[0]));
    if (top.every(v => v != null)){                 // player answers we have fame numbers for
      const f = top.reduce((s, v) => s + v, 0) / top.length;
      lvl = f >= 66 ? 1 : f >= 48 ? 2 : f >= 39 ? 3 : f >= 31 ? 4 : 5;   // fame quintiles of the roster pool
    } else {
      const [a, b] = spanOf(q), w = b - a, n = q.answers.length;
      lvl = n >= 80 ? 1 : n >= 30 ? 2 : 3;
      if (/^g:/.test(q.id)) lvl = w > 60 ? 2 : w >= 15 ? 3 : w >= 5 ? 4 : 5;
    }
    return (q._lvl = lvl);
  }

  /* ---------- history + selection ---------- */
  const LS = { get(k, d){ try { const v = JSON.parse(localStorage.getItem('ballin:' + k)); return v == null ? d : v; } catch(e){ return d; } },
               set(k, v){ try { localStorage.setItem('ballin:' + k, JSON.stringify(v)); } catch(e){} } };
  const HIST = 5000, RECENT = 21;   // remember 5,000 questions; the last 3 games set the rotation
  let BANK = [], byFmt = new Map();
  const SPORT_W = { Football: 1, Basketball: 1, Baseball: .9, 'College Football': .55, 'College Basketball': .45, Soccer: .3, Hockey: .08 };
  const FMT_W = { loyal: 1, journey: .6, division: .7, roster: 1, franchise: .7, teammates: .8, starters: .5, award: 1, broad: 1.2, 'division-teams': .5, coach: .5, country: .6,
                  draft: .15, squad: .12, scored: .15, ufc: .25, classic: .6, trivia: .6, stadium: .3, misc: .4 };

  function setup({ pools, divisions = [], keep = () => true }){
    const made = generate(divisions);
    BANK = [].concat(pools, made).filter(keep);
    byFmt = new Map(); BANK.forEach(q => { q._fmt = fmtOf(q); if (!byFmt.has(q._fmt)) byFmt.set(q._fmt, []); byFmt.get(q._fmt).push(q); });
    return { total: BANK.length, made: made.length };
  }
  const sigOf = q => q.sig || q.topic || q.id;
  const entsOf = q => q.ents || (q.topic ? [q.topic] : []);

  function next(n, { exclude = new Set(), rng = Math.random } = {}){
    const hist = LS.get('qhist', []), seenId = new Set(hist.map(h => h.i));
    const recent = hist.slice(-RECENT), recentSig = new Set(hist.slice(-400).map(h => h.s));
    const recentEnt = new Set(recent.flatMap(h => h.e || [])), recentFmt = recent.map(h => h.f), recentSport = recent.map(h => h.p);
    const spanHist = new Map(); hist.slice(-300).forEach(h => { if (h.r){ if (!spanHist.has(h.s)) spanHist.set(h.s, []); spanHist.get(h.s).push(h.r); } });
    const picked = [], pSig = new Set(), pEnt = new Set(), pFmt = [], pSport = [];
    const count = (arr, v) => arr.reduce((c, x) => c + (x === v), 0);
    const clash = q => { const r = spanHist.get(sigOf(q)); if (!r) return false; const [a, b] = spanOf(q); return r.some(([x, y]) => a <= y && x <= b); };
    const eraW = q => { const [, b] = spanOf(q), [a] = spanOf(q); return b < 1990 ? .08 : a < 1980 && b - a < 40 ? .4 : 1; };   // Max: shy away from before the 1990s
    for (let relax = 0; relax < 3 && picked.length < n; relax++){
      let guard = 0;
      while (picked.length < n && guard++ < 400){
        // 1) a format: equal footing for every format family, scaled down if it was just used
        const fmts = [...byFmt.keys()].map(f => [f, (FMT_W[f] || .5) * Math.pow(.25, count(pFmt, f)) * (relax ? 1 : Math.pow(.7, count(recentFmt, f)))]);
        const f = wpick(fmts, rng); if (!f) break;
        // 2) a sport inside that format, rotated against this game and the last few
        const list = byFmt.get(f), sports = [...new Set(list.map(q => q.sport))];
        const sp = wpick(sports.map(s => [s, (SPORT_W[s] || .5) * Math.pow(.35, count(pSport, s)) * (relax > 1 ? 1 : Math.pow(.85, count(recentSport, s)))]), rng);
        // 3) the question: sample a handful, score them, take the best
        if (sp === 'Hockey' && relax < 2 && rng() < .93) continue;   /* Max: hockey questions way more rare */
        const pool = list.filter(q => q.sport === sp); let best = null, bw = 0;
        for (let t = 0; t < 24; t++){
          const q = pool[Math.floor(rng() * pool.length)]; if (!q) break;
          if (exclude.has(q.id) || picked.includes(q) || pSig.has(sigOf(q))) continue;
          if (!relax && (seenId.has(q.id) || clash(q))) continue;
          if (relax < 2 && seenId.has(q.id)) continue;
          const ent = entsOf(q); if (ent.some(e => pEnt.has(e))) continue;
          const w = eraW(q) * [0, 1.3, 1.1, .75, .3, .12][levelOf(q)] *   /* Max: harder questions less often */ (ent.some(e => recentEnt.has(e)) && !relax ? .2 : 1) * (recentSig.has(sigOf(q)) && !relax ? .3 : 1) * (.5 + rng());
          if (w > bw){ bw = w; best = q; }
        }
        if (!best) continue;
        if (relax < 2 && rng() < [0, 0, 0, .15, .4, .65][levelOf(best)]) continue;   /* harder ones show up less (Max) */
        if (best.answers.length < MIN) continue;   /* too few answers (Max: 20+) */
        picked.push(best); pSig.add(sigOf(best)); entsOf(best).forEach(e => pEnt.add(e)); pFmt.push(best._fmt); pSport.push(best.sport);
      }
    }
    picked.forEach(q => hist.push({ i: q.id, s: sigOf(q), f: q._fmt, p: q.sport, e: entsOf(q), r: q.span || (/:(\d{4})-(\d{4})$/.test(q.id) ? spanOf(q) : null) }));
    LS.set('qhist', hist.slice(-HIST));
    return picked;
  }
  function wpick(items, rng){ const tot = items.reduce((s, [, w]) => s + w, 0); if (!tot) return null; let r = rng() * tot; for (const [v, w] of items){ if ((r -= w) <= 0) return v; } return items[items.length - 1][0]; }

  function stats(){ const s = {}; BANK.forEach(q => { s[q._fmt] = (s[q._fmt] || 0) + 1; }); return { total: BANK.length, formats: s }; }
  const describe = q => ({ id: q.id, prompt: q.prompt, sport: q.sport, format: q._fmt, level: levelOf(q), answers: q.answers.length, span: spanOf(q) });
  return { setup, next, stats, describe, levelOf, clearHistory: () => LS.set('qhist', []) };
})();
