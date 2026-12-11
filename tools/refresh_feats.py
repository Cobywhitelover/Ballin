"""Stat-feat pools (Max: 'name a pitcher to record a save in 2024', 'an NFL player with a sack in 2023', 'a 50+ yard TD from 2022 to 2026',
heights, Thanksgiving touchdowns ...). Each pool lists the players who did it with the years they did it, so roster.js can ask for one year,
a span, or 'since <year>'. Fields: q = prompt with {when}, qa = the all-time wording, ys = years are NBA/NHL seasons (end year).
Sources: MLB Stats API (raw/mlbseason), nflverse (raw/nflverse), basketball-/hockey-reference league pages (raw/ref)."""
import json, os, re, csv, gzip, glob, html
from refresh_common import load, save, nk, Names, stints
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw')
pre, D = load(); N = Names(D)
D['pools'] = [p for p in D['pools'] if not p['i'].startswith('feat-')]
pv = {}
for i, n in enumerate(D['names']): pv[nk(n)] = max(pv.get(nk(n), 0), D['pv'][i])
def pool(pid, sport, q, qa, hits, ys=False, minyear=0):
    """hits: name -> list of (year, size of the feat)."""
    ps = []
    for name, h in hits.items():
        yrs = sorted({y for y, v in h if y >= minyear})
        if not yrs: continue
        best = max(v for y, v in h)
        fame = pv.get(nk(name), 0) + 12 * min(len(yrs), 8) + 2 * min(best, 40) + (8 if yrs[-1] >= 2020 else 0)
        ps.append((fame, name, yrs))
    if len(ps) < 21: print('small', pid, len(ps)); return
    ps.sort(key=lambda x: -x[0])
    m = [[N.get(n)] + [v for ab in stints(y) for v in ab] for f, n, y in ps]
    d = {'i': 'feat-' + pid, 's': sport, 'k': 'feat', 'l': q, 'z': 'cal', 'm': m, 'q': q, 'qa': qa}
    if ys: d['ys'] = 1
    D['pools'].append(d); print(pid, len(m))
def add(h, name, y, v): h.setdefault(name, []).append((y, v))

# ---------- MLB (season totals, 1990 on) ----------
mlb = {k: {} for k in ('sv', 'sv30', 'hr40', 'hr30', 'k200', 'w15', 'sb30', 'rbi100', 'avg300', 'tall', 'short')}
for y in range(1990, 2027):
    for grp in ('hitting', 'pitching'):
        for s in json.load(open(f'{R}/mlbseason/{y}-{grp}.json'))['stats'][0]['splits']:
            n = s['player'].get('fullName'); st = s['stat']
            if not n: continue
            if grp == 'pitching':
                if st.get('saves', 0) >= 1: add(mlb['sv'], n, y, st['saves'])
                if st.get('saves', 0) >= 30: add(mlb['sv30'], n, y, st['saves'])
                if st.get('strikeOuts', 0) >= 200: add(mlb['k200'], n, y, st['strikeOuts'] // 10)
                if st.get('wins', 0) >= 15: add(mlb['w15'], n, y, st['wins'])
            else:
                if st.get('homeRuns', 0) >= 40: add(mlb['hr40'], n, y, st['homeRuns'])
                if st.get('homeRuns', 0) >= 30: add(mlb['hr30'], n, y, st['homeRuns'])
                if st.get('stolenBases', 0) >= 30: add(mlb['sb30'], n, y, st['stolenBases'])
                if st.get('rbi', 0) >= 100: add(mlb['rbi100'], n, y, st['rbi'] // 4)
                if st.get('atBats', 0) >= 400 and float(st.get('avg', '0') or 0) >= .300: add(mlb['avg300'], n, y, 20)
    for p in json.load(open(f'{R}/mlbseason/{y}-players.json')).get('people', []):
        m = re.match(r"(\d+)' (\d+)", p.get('height', '')); 
        if not m or y < 2000: continue
        inch = 12 * int(m.group(1)) + int(m.group(2))
        if inch >= 79: add(mlb['tall'], p['fullName'], y, inch - 70)
        if inch <= 68: add(mlb['short'], p['fullName'], y, 75 - inch)
mlb['ws'] = {}
for y in range(1990, 2027):
    for grp in ('hitting', 'pitching'):
        fn = f'{R}/mlbseason/{y}-{grp}-W.json'
        if os.path.exists(fn):
            for s_ in json.load(open(fn))['stats'][0]['splits']:
                n = s_['player'].get('fullName')
                if n: add(mlb['ws'], n, y, 10)
for n in mlb['ws']: mlb['ws'][n] = list(set(mlb['ws'][n]))
pool('mlb-ws', 'Baseball', 'Name a player who played in the World Series {when}', 'since 1990', mlb['ws'])
pool('mlb-save', 'Baseball', 'Name a pitcher who recorded a save {when}', 'since 1990', mlb['sv'])
pool('mlb-30sv', 'Baseball', 'Name a pitcher with a 30-save season {when}', 'since 1990', mlb['sv30'])
pool('mlb-40hr', 'Baseball', 'Name a player with a 40-home run season {when}', 'since 1990', mlb['hr40'])
pool('mlb-30hr', 'Baseball', 'Name a player with a 30-home run season {when}', 'since 1990', mlb['hr30'])
pool('mlb-200k', 'Baseball', 'Name a pitcher with a 200-strikeout season {when}', 'since 1990', mlb['k200'])
pool('mlb-15w', 'Baseball', 'Name a pitcher with a 15-win season {when}', 'since 1990', mlb['w15'])
pool('mlb-30sb', 'Baseball', 'Name a player with a 30-steal season {when}', 'since 1990', mlb['sb30'])
pool('mlb-100rbi', 'Baseball', 'Name a player with a 100-RBI season {when}', 'since 1990', mlb['rbi100'])
pool('mlb-300avg', 'Baseball', 'Name a player who hit .300 or better in a season (400+ at-bats) {when}', 'since 1990', mlb['avg300'])
pool('mlb-tall', 'Baseball', "Name an MLB player listed at 6'7\" or taller who played {when}", 'since 2000', mlb['tall'])
pool('mlb-short', 'Baseball', "Name an MLB player listed at 5'8\" or shorter who played {when}", 'since 2000', mlb['short'])

# ---------- NFL (nflverse, regular season, 1999 on) ----------
nfl = {k: {} for k in ('sack', 'sack10', 'int', 'rush1000', 'rec1000', 'pass4000', 'rushtd10', 'tall', 'short', 'td50', 'thanks', 'xmas')}
for y in range(1999, 2027):
    fn = f'{R}/nflverse/stats_{y}.csv'
    if not os.path.exists(fn): continue
    for r in csv.DictReader(open(fn, encoding='utf-8')):
        n = r['player_display_name']; f = lambda k: float(r.get(k) or 0)
        if f('def_sacks') >= 1: add(nfl['sack'], n, y, f('def_sacks'))
        if f('def_sacks') >= 10: add(nfl['sack10'], n, y, f('def_sacks'))
        if f('def_interceptions') >= 1: add(nfl['int'], n, y, f('def_interceptions') * 3)
        if f('rushing_yards') >= 1000: add(nfl['rush1000'], n, y, f('rushing_yards') / 60)
        if f('receiving_yards') >= 1000: add(nfl['rec1000'], n, y, f('receiving_yards') / 60)
        if f('passing_yards') >= 4000: add(nfl['pass4000'], n, y, f('passing_yards') / 150)
        if f('rushing_tds') >= 10: add(nfl['rushtd10'], n, y, f('rushing_tds'))
ids = {}
for y in range(1999, 2027):
    fn = f'{R}/nflverse/roster_{y}.csv'
    if not os.path.exists(fn): continue
    seen = set()
    for r in csv.DictReader(open(fn, encoding='utf-8')):
        n = r['full_name']; ids[r['gsis_id']] = n
        if y < 2005 or r['status'] not in ('ACT', 'RES', 'INA') or n in seen: continue
        try: h = int(float(r['height']))
        except ValueError:
            m = re.match(r'(\d)-(\d+)', r['height'] or ''); h = 12 * int(m.group(1)) + int(m.group(2)) if m else 0
        if not h: continue
        seen.add(n)
        if h >= 80: add(nfl['tall'], n, y, h - 70)
        if h <= 68: add(nfl['short'], n, y, 75 - h)
nfl['sb'] = {}
for fn in sorted(glob.glob(f'{R}/nflverse/pbp_*.csv.gz')):
    sbw, sbp = 0, {}
    for r in csv.DictReader(gzip.open(fn, 'rt', encoding='utf-8')):
        if r.get('season_type') == 'POST':   # the Super Bowl = the season's last playoff week: everyone credited on a play
            w = int(r['week'] or 0)
            if w > sbw: sbw, sbp = w, {}
            if w == sbw:
                for k, v in r.items():
                    if v and k.endswith('_player_id') and v in ids: sbp[v] = ids[v]
        if r.get('touchdown') != '1' or r.get('season_type') != 'REG': continue
        pid = r.get('td_player_id'); n = ids.get(pid) or r.get('td_player_name'); y = int(r['season'])
        if not n: continue
        if float(r.get('yards_gained') or 0) >= 50 and r.get('td_team') == r.get('posteam'): add(nfl['td50'], n, y, 10)
        d = r.get('game_date', '')
        mo, dd = int(d[5:7] or 0), int(d[8:10] or 0)
        import datetime
        wd = datetime.date(int(d[:4]), mo, dd).weekday() if d else -1
        if mo == 11 and 22 <= dd <= 28 and wd == 3: add(nfl['thanks'], n, y, 10)
        if mo == 12 and dd == 25: add(nfl['xmas'], n, y, 10)
    y = int(re.search(r'(\d{4})', os.path.basename(fn)).group(1)) + 1
    if sbw and y <= 2026: [add(nfl['sb'], n, y, 10) for n in set(sbp.values())]
pool('nfl-sb', 'Football', 'Name a player who recorded a stat in a Super Bowl played {when}', 'since 2013', nfl['sb'])
pool('nfl-sack', 'Football', 'Name an NFL player who recorded a sack {when}', 'since 1999', nfl['sack'])
pool('nfl-10sack', 'Football', 'Name an NFL player with a 10-sack season {when}', 'since 1999', nfl['sack10'])
pool('nfl-int', 'Football', 'Name an NFL player who intercepted a pass {when}', 'since 1999', nfl['int'])
pool('nfl-1000rush', 'Football', 'Name an NFL player with a 1,000-yard rushing season {when}', 'since 1999', nfl['rush1000'])
pool('nfl-1000rec', 'Football', 'Name an NFL player with a 1,000-yard receiving season {when}', 'since 1999', nfl['rec1000'])
pool('nfl-4000pass', 'Football', 'Name an NFL quarterback with a 4,000-yard passing season {when}', 'since 1999', nfl['pass4000'])
pool('nfl-10rushtd', 'Football', 'Name an NFL player with 10+ rushing touchdowns in a season {when}', 'since 1999', nfl['rushtd10'])
pool('nfl-tall', 'Football', "Name an NFL player listed at 6'8\" or taller who was on a roster {when}", 'since 2005', nfl['tall'])
pool('nfl-short', 'Football', "Name an NFL player listed at 5'8\" or shorter who was on a roster {when}", 'since 2005', nfl['short'])
pool('nfl-td50', 'Football', 'Name an NFL player who scored a 50+ yard offensive touchdown {when}', 'since 2012', nfl['td50'])
pool('nfl-thanks', 'Football', 'Name an NFL player who scored a touchdown on Thanksgiving {when}', 'since 2012', nfl['thanks'])
pool('nfl-xmas', 'Football', 'Name an NFL player who scored a touchdown on Christmas Day {when}', 'since 2012', nfl['xmas'])

# ---------- NBA / NHL (season averages and totals; year = season's end year) ----------
def num(v):
    try: return float(v)
    except (TypeError, ValueError): return 0.0
def refrows(fn):
    s = open(fn, encoding='utf-8').read()
    for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', s, re.S):
        n = re.search(r'data-stat="name_display"[^>]*>(?:<a[^>]*>)?([^<]+)', tr)
        if not n: continue
        cells = dict(re.findall(r'data-stat="([a-z0-9_]+)"[^>]*>(?:<[^>]+>)*([^<]*)', tr))
        yield html.unescape(n.group(1)).strip(), cells
nba = {k: {} for k in ('p20', 'p25', 'dd', 'r10', 'a8', 't200')}
for fn in sorted(glob.glob(f'{R}/ref/NBA_*_per_game.html')):
    E = int(re.search(r'_(\d{4})_', fn).group(1)); done = set()
    for n, c in refrows(fn):
        if n in done or n == 'Player': continue   # first row = season total for traded players
        done.add(n); f = lambda k: num(c.get(k))
        if f('games') < 40 and E < 2027: continue
        pts, trb, ast = f('pts_per_g'), f('trb_per_g'), f('ast_per_g')
        if pts >= 20: add(nba['p20'], n, E, pts)
        if pts >= 25: add(nba['p25'], n, E, pts)
        if pts >= 10 and (trb >= 10 or ast >= 10): add(nba['dd'], n, E, 20)
        if trb >= 10: add(nba['r10'], n, E, trb)
        if ast >= 8: add(nba['a8'], n, E, ast * 2)
        if f('fg3_per_g') * f('games') >= 200: add(nba['t200'], n, E, 20)
pool('nba-20ppg', 'Basketball', 'Name an NBA player who averaged 20+ points in a season {when}', 'since 2000', nba['p20'], True)
pool('nba-25ppg', 'Basketball', 'Name an NBA player who averaged 25+ points in a season {when}', 'since 2000', nba['p25'], True)
pool('nba-dd', 'Basketball', 'Name an NBA player who averaged a double-double in a season {when}', 'since 2000', nba['dd'], True)
pool('nba-10rpg', 'Basketball', 'Name an NBA player who averaged 10+ rebounds in a season {when}', 'since 2000', nba['r10'], True)
pool('nba-8apg', 'Basketball', 'Name an NBA player who averaged 8+ assists in a season {when}', 'since 2000', nba['a8'], True)
pool('nba-200threes', 'Basketball', 'Name an NBA player who made 200+ threes in a season {when}', 'since 2000', nba['t200'], True)
nhl = {k: {} for k in ('g30', 'g40', 'p80', 'p100')}
for fn in sorted(glob.glob(f'{R}/ref/NHL_*_skaters.html')):
    E = int(re.search(r'_(\d{4})_', fn).group(1)); done = set()
    for n, c in refrows(fn):
        if n in done or n == 'Player': continue
        done.add(n); f = lambda k: num(c.get(k))
        g, p = f('goals'), f('points')
        if g >= 30: add(nhl['g30'], n, E, g)
        if g >= 40: add(nhl['g40'], n, E, g)
        if p >= 80: add(nhl['p80'], n, E, p / 3)
        if p >= 100: add(nhl['p100'], n, E, p / 3)
pool('nhl-30g', 'Hockey', 'Name an NHL player with a 30-goal season {when}', 'since 2000', nhl['g30'], True)
pool('nhl-40g', 'Hockey', 'Name an NHL player with a 40-goal season {when}', 'since 2000', nhl['g40'], True)
pool('nhl-80p', 'Hockey', 'Name an NHL player with an 80-point season {when}', 'since 2000', nhl['p80'], True)
pool('nhl-100p', 'Hockey', 'Name an NHL player with a 100-point season {when}', 'since 2000', nhl['p100'], True)
save(pre, D)
