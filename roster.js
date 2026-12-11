/* Roster questions built from real team rosters and tournament squads (downloaded from Wikipedia, see rosters-data.js).
   Each team becomes many questions: single recent seasons, 3-, 5- and 10-year windows ("Name a Detroit Pistons player from 2021 to 2026"),
   plus an all-time question. Squads become "Name a player in Brazil's squad at the 2022 World Cup".
   Answers are ranked by how often each player's Wikipedia page is read (most read = most common answer).
   Questions are light stubs; the answer list is only built the first time a question is used. */
window.BALLIN_ROSTER = (() => {
  const D = window.BALLIN_ROSTER_DATA; if (!D) return [];
  const NOW = 2026, MIN_ANSWERS = 21;
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]/g, '');
  const an = w => /^[aeiou]/i.test(w) ? 'an' : 'a';
  const the = l => /^(the |Athletics)/.test(l) ? l : 'the ' + l;
  const inWin = (p, X, Y, split) => { for (let k = 1; k < p.length; k += 2){ const a = p[k], b = p[k + 1]; if (split ? (a < Y && b > X) : (a <= Y && b >= X)) return true; } return false; };

  function answersFor(pool, X, Y){
    const split = pool.z === 'split', list = pool.m.filter(p => X == null || inWin(p, X, Y, split));
    // pools are already stored most-common first (fame + years with the team)
    const names = list.map(p => D.names[p[0]]);
    // surname shortcut = everything after the first name ("Di María", "De Paul", "Cunningham"), only when unique in this question
    const last = n => { const w = n.replace(/\s*\(.*\)/, '').replace(/,? (Jr\.?|Sr\.?|III|II|IV)$/, '').split(' '); return w.length > 1 ? w.slice(1).join(' ') : w[0]; };
    const counts = {}; names.forEach(n => { const w = norm(last(n)); counts[w] = (counts[w] || 0) + 1; });
    return names.map(n => { const al = [n], w = last(n); if (w !== n && counts[norm(w)] === 1 && norm(w).length >= 4) al.push(w); return al; });
  }
  function prompt(pool, X, Y){
    const L = pool.l.replace(/^the /, ''), span = X == null ? null : `from ${X} to ${Y}`;
    if (X != null && X === Y && pool.k === 'team') return `Name a player on the ${Y} ${L}`;
    switch (pool.k){
      case 'team': return span ? `Name ${an(L)} ${L} player ${span}` : `Name anyone who has played for ${the(L)}`;
      case 'qb': return span ? `Name ${an(L)} ${L} starting quarterback ${span}` : `Name a starting quarterback in ${L} history`;
      case 'draft': return span ? `Name ${an(L)} ${L} first-round draft pick ${span}` : `Name a first-round draft pick in ${L} history`;
      case 'college': return span ? `Name ${an(L)} ${L} player drafted into the NFL ${span}` : `Name ${an(L)} ${L} player who was drafted into the NFL since 1985`;
      case 'class1': return `Name a player taken in the first round of the ${pool.l}`;
      case 'od': return span ? `Name ${an(L)} ${L} Opening Day starting pitcher ${span}` : `Name a pitcher who started on Opening Day for ${the(L)}`;
      case 'mates': return pool.e === 'NBA' ? `Name a player who was an NBA teammate of ${pool.l}` : `Name a ${pool.e} teammate of ${pool.l}`;
      case 'club100': return span ? `Name ${an(L)} ${L} player from ${X} to ${Y} who made 100+ appearances for the club` : `Name a player who made 100+ appearances for ${L}`;
      case 'nation': return `Name a player who played for ${L} at ${pool.e === 'World Cup' ? 'a men\'s World Cup' : 'a European Championship'}`;
      case 'goals': return `Name a player who scored a goal at the ${pool.e}`;
      case 'sbtd': return `Name a player who scored a touchdown in a Super Bowl`;
      case 'fergie': return `Name a player who played for Manchester United under Sir Alex Ferguson (100+ club appearances)`;
      case 'squad': return `Name a player in ${L}'s squad at ${/^Euro/.test(pool.e) ? '' : 'the '}${pool.e}`;
      case 'event': return `Name any player from any squad at ${/^Euro/.test(pool.e) ? '' : 'the '}${pool.e}`;
    }
  }
  // college draft questions: notable FBS programs only (Max). Power conference schools, Notre Dame and Boise State.
  const FBS = new Set(['Virginia Tech Hokies','Pittsburgh Panthers','Texas A&M Aggies','USC Trojans','Florida Gators','Washington Huskies','Indiana Hoosiers',
    'Wisconsin Badgers','Ohio State Buckeyes','Miami Hurricanes','North Carolina Tar Heels','Michigan Wolverines','Ole Miss Rebels','Kentucky Wildcats','Texas Longhorns',
    'Clemson Tigers','Florida State Seminoles','Tennessee Volunteers','Alabama Crimson Tide','Oklahoma Sooners','BYU Cougars','Nebraska Cornhuskers','Arizona Wildcats',
    'Purdue Boilermakers','Maryland Terrapins','Virginia Cavaliers','Iowa Hawkeyes','Notre Dame Fighting Irish','Stanford Cardinal','SMU Mustangs','Vanderbilt Commodores',
    'Houston Cougars','LSU Tigers','Auburn Tigers','Baylor Bears','TCU Horned Frogs','Northwestern Wildcats','Illinois Fighting Illini','Arizona State Sun Devils',
    'Michigan State Spartans','Georgia Tech Yellow Jackets','West Virginia Mountaineers','Georgia Bulldogs','Syracuse Orange','Boston College Eagles','Missouri Tigers',
    'NC State Wolfpack','Texas Tech Red Raiders','Iowa State Cyclones','UCLA Bruins','Oklahoma State Cowboys','Penn State Nittany Lions','Louisville Cardinals',
    'Rutgers Scarlet Knights','South Carolina Gamecocks','Colorado Buffaloes','Wake Forest Demon Deacons','Washington State Cougars','Minnesota Golden Gophers',
    'California Golden Bears','Kansas State Wildcats','Oregon State Beavers','Oregon Ducks','Arkansas Razorbacks','Kansas Jayhawks','Utah Utes','Mississippi State Bulldogs',
    'Duke Blue Devils','Cincinnati Bearcats','UCF Knights','Boise State Broncos']);
  const out = [];
  function stub(pool, X, Y, n){
    const q = { id: `r:${pool.i}:${X == null ? 'all' : X + '-' + Y}`, sport: pool.s, topic: 'r:' + pool.i, roster: true, size: n, prompt: prompt(pool, X, Y), kind: pool.k, label: pool.l, ev: pool.e };
    if (pool.k === 'mates') q.mates = true;
    if (pool.k === 'college' && !FBS.has(pool.l)) q.minor = true;   // kept out of the pool (smaller schools)
    let cache = null;
    Object.defineProperty(q, 'answers', { get(){ return cache || (cache = answersFor(pool, X, Y)); }, enumerable: true });
    out.push(q);
  }
  for (const pool of D.pools){
    const split = pool.z === 'split';
    const count = (X, Y) => { let c = 0; for (const p of pool.m) if (inWin(p, X, Y, split)) c++; return c; };
    if (pool.z === 'none'){ stub(pool, null, null, pool.m.length); continue; }
    let lo = Infinity; pool.m.forEach(p => { for (let k = 1; k < p.length; k += 2) lo = Math.min(lo, p[k]); });
    const seen = new Set();
    // college draft questions are all-time only (no year range)
    // no year ranges for college draft picks or club soccer (World Cup questions are built per tournament instead),
    // and none that reach back before 1980
    const noYears = pool.k === 'college' || pool.s === 'Soccer';
    // weighted to recent years (Max): single seasons back to 2012 and 3-year windows back to 2005 for every team,
    // 5- and 10-year windows back to 1995, and long 15-year windows only for pools without single seasons
    const WIN = noYears ? [] : [[0, 2012, 1], [3, 2005, 3], [5, 1995, 5], [10, 1995, 5]].concat(pool.o ? [] : [[15, 1990, 5]]);
    for (const [len, floor, step] of WIN){
      for (let Y = NOW; Y - len >= Math.max(lo, floor); Y -= step){
        const X = Y - len, key = X + '-' + Y; if (seen.has(key)) continue; seen.add(key);
        const n = count(X, Y); if (n >= MIN_ANSWERS && n <= 400) stub(pool, X, Y, n);
      }
    }
    if (pool.m.length >= MIN_ANSWERS) stub(pool, null, null, pool.m.length);
  }
  return out;
})();
