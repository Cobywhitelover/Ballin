"""Rebuild every MLB team pool from the MLB Stats API (raw/mlb, see mlb_fetch.py): every player who appeared for the
franchise, with years, through the latest season. Players already in a pool keep their spot (fame order); new ones are
slotted in by games played for the team. Also builds 'gs5' pools: pitchers with 5+ career starts for the franchise."""
import json, glob, os, sys
from refresh_common import load, save, nk, Names, stints, merge_order
NOW = int(os.environ.get('MLB_NOW', 2026))
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw', 'mlb')
teams = {t['id']: t['name'] for t in json.load(open(os.path.join(R, 'teams.json')))}
fr = {}   # team id -> pid -> {name, years:set, g, gs, gsyears}
for y in range(1901, NOW + 1):
    for grp in ('hitting', 'pitching'):
        for s in [x for t in teams for x in json.load(open(os.path.join(R, f'{t}-{y}-{grp}.json')))]:
            if s['team'] not in teams or not s['name']: continue
            e = fr.setdefault(s['team'], {}).setdefault(s['id'], {'name': s['name'], 'years': set(), 'g': 0, 'gs': 0, 'gsyears': set(), 'pg': 0})
            e['years'].add(y)
            if grp == 'hitting': e['g'] = e['g'] + s['g']
            else:
                e['pg'] += s['g']; e['gs'] += s['gs']
                if s['gs']: e['gsyears'].add(y)
pre, D = load(); N = Names(D)
byid = {p['i']: p for p in D['pools']}
import re
slug = lambda s: re.sub(r'\W+', '-', s.lower()).strip('-')
stats = []
for tid, tname in sorted(teams.items(), key=lambda x: x[1]):
    pid = 'mlb-' + slug(tname); P = byid[pid]
    old = P['m']; oldkey = {}
    for i, r in enumerate(old): oldkey.setdefault(nk(D['names'][r[0]]), i)
    byold, newrows, W, ent = {}, [], {}, []
    for e in fr[tid].values():
        games = max(e['g'], e['pg'])
        i = oldkey.get(nk(e['name'])); last = max(e['years'])
        if i is not None and i not in byold:
            row = [old[i][0]]; byold[i] = row
        else:
            # skip deep pre-1960 obscurities (same rule as the original build) unless they played a lot for the team
            if last < 1960 and games < 300 and e['gs'] < 100: continue
            row = [N.get(e['name'])]; newrows.append(row)
        for a, b in stints(e['years']): row += [a, b]
        W[id(row)] = games + 3 * e['gs']; ent.append((row, e))
    kept_rows = [byold[i] for i in range(len(old)) if i in byold]
    # old rows the API didn't match (19th-century players, nicknames like Fergie / Ferguson Jenkins): keep them as they were
    unmatched = [old[i][:] if P['z'] != 'none' else old[i][:1] for i in range(len(old)) if i not in byold]
    m = merge_order(kept_rows, newrows, lambda r: W.get(id(r), 0)) + unmatched
    stats.append((tname, P['z'], len(old), len(m), len(newrows), len(unmatched), [D['names'][u[0]] for u in unmatched][:8]))
    P['m'] = m; P['z'] = 'cal'
    # gs5: pitchers with 5+ starts for the franchise, in the team pool's order
    pos = {r[0]: j for j, r in enumerate(m)}
    g5 = [(r, e) for r, e in ent if e['gs'] >= 5 and r[0] in pos]
    g5.sort(key=lambda x: pos[x[0][0]])
    gm = [[r[0]] + [v for ab in stints(e['gsyears']) for v in ab] for r, e in g5]
    gp = {'i': 'mlbgs5-' + slug(tname), 's': 'Baseball', 'k': 'gs5', 'l': P['l'], 'z': 'none', 'm': gm}
    if gp['i'] in byid: byid[gp['i']].update(gp)
    else: D['pools'].append(gp); byid[gp['i']] = gp
for s in stats: print(*s)
save(pre, D)
