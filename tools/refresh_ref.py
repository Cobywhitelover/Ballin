"""Add recent NBA and NHL seasons to the team pools from basketball-reference / hockey-reference league pages
(raw/ref/NBA_<end year>_per_game.html, NHL_<end year>_skaters.html and _goalies.html). Stints are [start year, end year]."""
import re, os, glob, html
from refresh_common import load, save, nk, Names
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw', 'ref')
NBA = dict(ATL='Atlanta Hawks', BOS='Boston Celtics', BRK='Brooklyn Nets', CHO='Charlotte Hornets', CHI='Chicago Bulls', CLE='Cleveland Cavaliers', DAL='Dallas Mavericks',
  DEN='Denver Nuggets', DET='Detroit Pistons', GSW='Golden State Warriors', HOU='Houston Rockets', IND='Indiana Pacers', LAC='Los Angeles Clippers', LAL='Los Angeles Lakers',
  MEM='Memphis Grizzlies', MIA='Miami Heat', MIL='Milwaukee Bucks', MIN='Minnesota Timberwolves', NOP='New Orleans Pelicans', NYK='New York Knicks', OKC='Oklahoma City Thunder',
  ORL='Orlando Magic', PHI='Philadelphia 76ers', PHO='Phoenix Suns', POR='Portland Trail Blazers', SAC='Sacramento Kings', SAS='San Antonio Spurs', TOR='Toronto Raptors',
  UTA='Utah Jazz', WAS='Washington Wizards')
NHL = dict(ANA='Anaheim Ducks', BOS='Boston Bruins', BUF='Buffalo Sabres', CGY='Calgary Flames', CAR='Carolina Hurricanes', CHI='Chicago Blackhawks', COL='Colorado Avalanche',
  CBJ='Columbus Blue Jackets', DAL='Dallas Stars', DET='Detroit Red Wings', EDM='Edmonton Oilers', FLA='Florida Panthers', LAK='Los Angeles Kings', MIN='Minnesota Wild',
  MTL='Montreal Canadiens', NSH='Nashville Predators', NJD='New Jersey Devils', NYI='New York Islanders', NYR='New York Rangers', OTT='Ottawa Senators', PHI='Philadelphia Flyers',
  PIT='Pittsburgh Penguins', SJS='San Jose Sharks', STL='St. Louis Blues', TBL='Tampa Bay Lightning', TOR='Toronto Maple Leafs', VAN='Vancouver Canucks', VEG='Vegas Golden Knights',
  WSH='Washington Capitals', WPG='Winnipeg Jets', SEA='Seattle Kraken', UTA='Utah Mammoth')
def rows(fn):
    s = open(fn, encoding='utf-8').read()
    for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', s, re.S):
        n = re.search(r'data-stat="name_display"[^>]*>(?:<a[^>]*>)?([^<]+)', tr); t = re.search(r'data-stat="team_name_abbr"[^>]*>(?:<a[^>]*>)?([A-Z0-9]+)', tr)
        g = re.search(r'data-stat="(?:games|goalie_games)"[^>]*>(?:<strong>)?(\d+)', tr)
        if n and t: yield html.unescape(n.group(1)).strip(), t.group(1), int(g.group(1)) if g else 0
pre, D = load(); N = Names(D); byid = {p['i']: p for p in D['pools']}
slug = lambda s: re.sub(r'\W+', '-', s.lower()).strip('-')
seen = {}   # pool id -> name key -> [years set, games]
for lg, M, pat in (('Basketball', NBA, 'NBA_*_per_game.html'), ('Hockey', NHL, 'NHL_*_*.html')):
    for fn in sorted(glob.glob(os.path.join(R, pat))):
        E = int(re.search(r'_(\d{4})_', fn).group(1))
        if E < 2022: continue   # older seasons are already in the Wikipedia-built pools
        for name, ab, g in rows(fn):
            if ab not in M: continue
            pid = ('nba-' if lg == 'Basketball' else 'nhl-') + slug(M[ab])
            e = seen.setdefault(pid, {}).setdefault(nk(name), {'name': name, 'years': set(), 'g': 0, 'sport': lg, 'team': M[ab]})
            e['years'].add(E - 1); e['g'] += g
added = {}
for pid, ps in seen.items():
    P = byid.get(pid)
    if not P:
        e0 = next(iter(ps.values())); P = {'i': pid, 's': e0['sport'], 'k': 'team', 'l': e0['team'], 'z': 'split', 'm': []}; D['pools'].append(P); byid[pid] = P
    have = {nk(D['names'][r[0]]): r for r in P['m']}
    new = []
    for k, e in ps.items():
        r = have.get(k)
        if r is None: r = [N.get(e['name'])]; new.append((r, e['g']))
        sts = [[r[i], r[i + 1]] for i in range(1, len(r), 2)]
        for y in sorted(e['years']):
            if any(a <= y and y + 1 <= b for a, b in sts): continue
            j = next((i for i, (a, b) in enumerate(sts) if b == y), None)
            if j is not None: sts[j][1] = y + 1
            else: sts.append([y, y + 1])
        sts.sort(); merged = []
        for a, b in sts:
            if merged and a <= merged[-1][1]: merged[-1][1] = max(merged[-1][1], b)
            else: merged.append([a, b])
        r[1:] = [v for ab in merged for v in ab]
    # new names: more games = more common answer; slot them between 20% and 75% of the list
    L = len(P['m'])
    if not L: P['m'] = [r for r, g in sorted(new, key=lambda x: -x[1])]; new = []
    for r, g in sorted(new, key=lambda x: x[1]):
        P['m'].insert(int(L * (0.75 - 0.55 * min(g, 250) / 250)) if L else len(P['m']), r)
    added[pid] = len(new)
print(sorted(added.items(), key=lambda x: -x[1])[:10], sum(added.values()))
save(pre, D)
