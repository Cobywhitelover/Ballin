import json, re
pools = json.load(open('pools.json')); pv = json.load(open('pv.json'))
# word-familiarity signal: how common the player's name is in everyday English text (wordfreq, CC BY-SA 4.0)
from wordfreq import zipf_frequency
WF = {}
def wf(name):
    if name not in WF: WF[name] = zipf_frequency(re.sub(r'\s*\(.*\)|,? (Jr\.?|Sr\.?|III|II)$', '', name), 'en')
    return WF[name]
CUR = json.load(open('curation.json')) if __import__('os').path.exists('curation.json') else {}
FAMOUS = set(CUR.get('famous', []))
names, idx, views = [], {}, []
def nid(p):
    k = p['title']
    if k not in idx:
        idx[k] = len(names); names.append(p['name']); views.append(pv.get(k, 0))
    return idx[k]
out = []; dropped = 0
for P in pools:
    m = []; order = {q['title']: i for i, q in enumerate(P['players'])}
    def local(p):   # how strongly this player is tied to THIS team: fame + years with the team
        yrs = sum(b - a + (0 if P['season'] == 'split' else 1) for a, b in p['stints'])
        b = 5 * min(yrs, 15) if P['kind'] in ('team', 'qb', 'od', 'club100') else 4 * min(p.get('with', 0), 12) if P['kind'] == 'mates' else 0
        if P['kind'] == 'goals': b = min(p.get('caps', 0), 80) / 4        # more goals at that World Cup = better known
        if P['kind'] == 'sbtd': b = 6 * min(len(p['stints']), 5)
        if P['kind'] == 'class1': b = 12 * (1 - order[p['title']] / len(P['players']))   # earlier picks are better known
        # word familiarity only counts when the name is distinctive: "Michael Curry" or "Mike Williams" are common words, not famous people
        w = p['name'].replace('.', '').split(); first, last = (w[0], w[-1]) if len(w) > 1 else ('', w[0] if w else '')
        generic = bool(first) and zipf_frequency(first, 'en') >= 4.0 and zipf_frequency(last, 'en') >= 3.6
        fam = pv.get(p['title'], 0) + b + (-25 if generic and p['title'].startswith('NFL:') else 0 if generic else 7 * max(0, wf(p['name']) - 1.5))   # unlinked common names may merge several players
        if p['name'] in FAMOUS: fam += 60
        c = CUR.get('pools', {}).get(P['id'], {})
        if p['name'] in c.get('top', []): fam += 400 - 10 * c['top'].index(p['name'])   # curated order wins
        if p['name'] in c.get('deep', []) or p['name'] in CUR.get('obscure', []): fam -= 400
        return fam
    for p in sorted(P['players'], key=lambda p: -local(p)):
        st = sorted({tuple(s) for s in p['stints']})
        last = max((b for a, b in st), default=9999)
        v = pv.get(p['title'], 0)
        # trim the deepest pre-1960 obscurities to keep the file small
        if P['season'] != 'none' and last < 1960 and v < 30: dropped += 1; continue
        if P['season'] == 'none' and P['kind'] == 'team' and v < 3: dropped += 1; continue
        row = [nid(p)]
        for a, b in st: row += [a, b]
        m.append(row)
    if len(m) < 21: continue
    d = {'i': P['id'], 's': P['sport'], 'k': P['kind'], 'l': P['label'], 'z': P['season'], 'm': m}
    if P.get('event'): d['e'] = P['event']
    if P.get('one'): d['o'] = 1
    out.append(d)
js = '/* Generated from Wikipedia rosters and squads (CC BY-SA). names: players; pv: fame score; each pool lists players are listed most-common first; pools: teams/squads. */\nwindow.BALLIN_ROSTER_DATA=' + json.dumps({'names': names, 'pv': views, 'pools': out}, ensure_ascii=False, separators=(',', ':')) + ';\n'
open('/home/user/ballin/rosters-data.js', 'w', encoding='utf-8').write(js)
print('pools', len(out), 'names', len(names), 'dropped', dropped, 'bytes', len(js.encode()))
