"""Add the current NFL season (2026) to each nfl-<team> pool from Wikipedia's '<Team> roster' templates
(raw/wp/Template:<Team>_roster.txt): active roster and reserve lists, no practice squad."""
import re, os, json
from refresh_common import load, save, nk, Names
SEASON = 2026
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw', 'wp')
pre, D = load(); N = Names(D)
tot = 0
for P in D['pools']:
    if not P['i'].startswith('nfl-'): continue
    fn = os.path.join(R, f"Template:{P['l'].replace(' ', '_')}_roster.txt")
    s = open(fn, encoding='utf-8').read(); j = re.search(r'\|\s*Practice [Ss]quad', s); s = s[:j.start()] if j else s
    have = {nk(D['names'][r[0]]): r for r in P['m']}; new = []
    for m in re.finditer(r'\{\{NFLplayer\|[^|}]*\|([^|}]+)', s):
        nm = m.group(1).strip(); lm = re.match(r'\[\[([^\]|]+)(?:\|([^\]]+))?\]\]', nm)
        if lm: nm = lm.group(2) or re.sub(r'\s*\([^)]*\)$', '', lm.group(1))
        r = have.get(nk(nm))
        if r is None: r = [N.get(nm)]; new.append(r); have[nk(nm)] = r
        if SEASON in r[1:]: continue
        if len(r) > 2 and r[-1] == SEASON - 1: r[-1] = SEASON
        else: r += [SEASON, SEASON]
    L = len(P['m'])
    for k, r in enumerate(new): P['m'].insert(int(L * 0.4) + k, r)
    tot += len(new)
print('new NFL names', tot); save(pre, D)
