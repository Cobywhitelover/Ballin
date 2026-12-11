/* Live answer check (Max): when an answer isn't on a roster question's list, look the player up online before calling it wrong.
   Baseball: the MLB Stats API (every season, every team). Basketball, football and hockey: the player's Wikipedia infobox.
   (The sports-reference sites don't let a web page read them, so these two are what the browser can reach.)
   BALLIN_VERIFY(q, text) resolves to the player's name when they did play for the team in the question's years, else null. */
window.BALLIN_VERIFY = (() => {
  const MLB = {"Athletics":133,"Pittsburgh Pirates":134,"San Diego Padres":135,"Seattle Mariners":136,"San Francisco Giants":137,"St. Louis Cardinals":138,"Tampa Bay Rays":139,
    "Texas Rangers":140,"Toronto Blue Jays":141,"Minnesota Twins":142,"Philadelphia Phillies":143,"Atlanta Braves":144,"Chicago White Sox":145,"Miami Marlins":146,"New York Yankees":147,
    "Milwaukee Brewers":158,"Los Angeles Angels":108,"Arizona Diamondbacks":109,"Baltimore Orioles":110,"Boston Red Sox":111,"Chicago Cubs":112,"Cincinnati Reds":113,
    "Cleveland Guardians":114,"Colorado Rockies":115,"Detroit Tigers":116,"Houston Astros":117,"Kansas City Royals":118,"Los Angeles Dodgers":119,"Washington Nationals":120,"New York Mets":121};
  const TWO = ['Red Sox', 'White Sox', 'Blue Jays', 'Maple Leafs', 'Red Wings', 'Blue Jackets', 'Golden Knights', 'Trail Blazers', 'Golden State'];
  const nick = t => { t = t.replace(/^the /, ''); const two = TWO.find(x => t.endsWith(x)); return two || t.split(' ').pop(); };
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, '').replace(/[^a-z]/g, '');
  const lev = (a, b) => { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++){ let p = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++){ const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
  const same = (typed, name) => { const a = norm(typed), b = norm(name.replace(/\s*\(.*\)/, '')); return a.length >= 5 && (a === b || lev(a, b) <= (b.length >= 10 ? 2 : 1)); };
  const get = (u, ms = 6000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(u, { signal: c.signal }).then(r => r.ok ? r.json() : null).finally(() => clearTimeout(t)); };
  const cache = new Map();
  // q.win: [X, Y] years of the question (null = any time); split seasons (NBA/NHL) count by start year
  const inWin = (q, a, b) => !q.win || (a <= q.win[1] && b >= q.win[0]);
  const teamsOf = q => q.teams || [q.label];

  async function mlb(q, text){
    const ids = teamsOf(q).map(t => MLB[t.replace(/^the /, '')]).filter(Boolean); if (!ids.length) return null;
    const s = await get('https://statsapi.mlb.com/api/v1/people/search?names=' + encodeURIComponent(text) + '&sportIds=1');
    for (const p of (s && s.people || []).filter(p => same(text, p.fullName)).slice(0, 3)){
      for (const g of ['hitting', 'pitching']){
        const r = await get(`https://statsapi.mlb.com/api/v1/people/${p.id}/stats?stats=yearByYear&group=${g}`);
        const sp = (r && r.stats && r.stats[0] && r.stats[0].splits) || [];
        if (sp.some(x => x.team && ids.includes(x.team.id) && inWin(q, +x.season, +x.season))){
          if (q.kind === 'gs5'){ const gs = sp.filter(x => x.team && ids.includes(x.team.id)).reduce((a, x) => a + (x.stat.gamesStarted || 0), 0); if (g !== 'pitching' || gs < 5) continue; }
          return p.fullName;
        }
      }
    }
    return null;
  }
  const WP = 'https://en.wikipedia.org/w/api.php?format=json&origin=*&';
  const SPORT = { Basketball: 'basketball', Football: 'American football', Hockey: 'ice hockey' };
  async function wiki(q, text){
    const s = await get(WP + 'action=query&list=search&srlimit=4&srsearch=' + encodeURIComponent(text + ' ' + SPORT[q.sport]));
    const hits = (s && s.query && s.query.search || []).filter(h => same(text, h.title)).slice(0, 2);
    for (const h of hits){
      const r = await get(WP + 'action=query&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(h.title));
      const pg = r && r.query && Object.values(r.query.pages)[0], src = pg && pg.revisions && pg.revisions[0].slots.main['*'] || '';
      const box = src.slice(0, src.search(/\n'''|\n==/) > 0 ? src.search(/\n'''|\n==/) : 20000);
      for (const team of teamsOf(q)){ if (played(box, nick(team), q)) return h.title.replace(/\s*\(.*\)$/, ''); }
    }
    return null;
  }
  const yrs = s => (s.match(/\b(19|20)\d\d\b/g) || []).map(Number).concat(/present/i.test(s) ? [2027] : []);
  function played(box, nk, q){
    const lines = box.split('\n');
    // basketball / hockey style: | team3 = [[Los Angeles Lakers]] and | years3 = 2018–present
    for (const l of lines){
      const m = l.match(/^\|\s*team(\d+)\s*=(.*)/); if (!m || !m[2].includes(nk)) continue;
      const yl = lines.find(x => new RegExp('^\\|\\s*years' + m[1] + '\\s*=').test(x)); const y = yl ? yrs(yl.split('=').slice(1).join('=')) : [];
      if (!y.length) return !q.win; if (inWin(q, Math.min(...y) - 1, Math.max(...y))) return true;
    }
    // football style: * [[Kansas City Chiefs]] ({{NFL Year|2017}}–present)
    const pt = box.match(/\|\s*past_?teams\s*=([\s\S]*?)(\n\|\s*[a-z_]+\s*=|$)/);
    if (pt) for (const l of pt[1].split('\n')){
      if (!l.includes(nk)) continue; const y = yrs(l); if (!y.length) return !q.win; if (inWin(q, Math.min(...y), Math.max(...y))) return true;
    }
    // hockey: | played_for = [[Edmonton Oilers]]<br>... (no years: check the career span)
    const pf = box.match(/\|\s*played_for\s*=([^\n]*)/), cur = box.match(/\|\s*(?:current_)?team\s*=([^\n]*)/);
    if ((pf && pf[1].includes(nk)) || (cur && cur[1].includes(nk))){
      if (!q.win) return true;
      const cs = box.match(/\|\s*career_start\s*=\s*(\d{4})/), ce = box.match(/\|\s*career_end\s*=\s*(\d{4})/);
      if (cs && inWin(q, +cs[1] - 1, ce ? +ce[1] : 2027)) return true;
    }
    return false;
  }
  return function verify(q, text){
    if (!q || !q.roster || !['team', 'div', 'gs5'].includes(q.kind) || !text || text.trim().split(/\s+/).length < 2) return Promise.resolve(null);
    const key = q.id + '|' + norm(text); if (cache.has(key)) return cache.get(key);
    const p = (q.sport === 'Baseball' ? mlb(q, text) : SPORT[q.sport] ? wiki(q, text) : Promise.resolve(null)).catch(() => null);
    cache.set(key, p); return p;
  };
})();
