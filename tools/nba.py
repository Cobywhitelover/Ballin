import re, json, glob, os
TEAMS = ["Atlanta Hawks","Boston Celtics","Brooklyn Nets","Charlotte Hornets","Chicago Bulls","Cleveland Cavaliers","Dallas Mavericks","Denver Nuggets","Detroit Pistons","Golden State Warriors","Houston Rockets","Indiana Pacers","Los Angeles Clippers","Los Angeles Lakers","Memphis Grizzlies","Miami Heat","Milwaukee Bucks","Minnesota Timberwolves","New Orleans Pelicans","New York Knicks","Oklahoma City Thunder","Orlando Magic","Philadelphia 76ers","Phoenix Suns","Portland Trail Blazers","Sacramento Kings","San Antonio Spurs","Toronto Raptors","Utah Jazz","Washington Wizards"]
def page(t):
    f = f'raw/{t} all-time roster.txt'
    s = open(f, encoding='utf-8').read() if os.path.exists(f) else ''
    if s.startswith('#REDIRECT'): s = open(f'raw/{t} all-time roster and statistics leaders.txt', encoding='utf-8').read()
    return s
def parse(s):
    out = []
    for row in re.split(r'\n\|-', s):
        m = re.search(r'\{\{sortname\|([^}]*)\}\}', row)
        if not m: continue
        parts = [p for p in m.group(1).split('|')]
        pos = [p for p in parts if '=' not in p]
        if len(pos) < 2: continue
        name = (pos[0] + ' ' + pos[1]).strip()
        title = pos[2].strip() if len(pos) > 2 and pos[2].strip() else name
        if any(p.strip() == 'nolink=1' or p.strip()=='nolink=y' for p in parts): title = None
        body = re.sub(r'<ref.*?(</ref>|/>)', '', row, flags=re.S)
        ys = [int(y) for y in re.findall(r'\{\{nbay\|(\d{4})(?:\|[^}]*)?\}\}', body)]
        stints = [[ys[i], ys[i + 1] if i + 1 < len(ys) else ys[i]] for i in range(0, len(ys), 2)]
        stints = [[min(x), max(x)] for x in stints]
        if not stints: continue
        mk = re.search(r'\{\{sortname\|[^}]*\}\}\s*([*^+]+)', row)
        out.append({'name': re.sub(r'\s+', ' ', name), 'title': title, 'stints': stints, 'hof': bool(mk and '^' in mk.group(1)), 'star': bool(mk and '*' in mk.group(1))})
    return out
if __name__ == '__main__':
    res = {}
    for t in TEAMS:
        ps = parse(page(t)); res[t] = ps
        yrs = [y for p in ps for s in p['stints'] for y in s]
        print(t, len(ps), min(yrs) if yrs else None, max(yrs) if yrs else None, sum(1 for p in ps if any(b >= 2025 for a,b in p['stints'])))
    json.dump(res, open('nba.json', 'w'))
