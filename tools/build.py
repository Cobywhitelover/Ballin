import re, json, os, glob
from gen_parse import parse, clean
import nba as NBA
R = lambda t: open(f'raw/{t}.txt', encoding='utf-8').read() if os.path.exists(f'raw/{t}.txt') else ''
pools = []
def add(pid, sport, kind, label, season, players, extra=None):
    # merge duplicate titles, drop junk
    m = {}
    for p in players:
        if not p.get('title') or len(p['name'].split()) < 2 and not re.match(r'^[A-ZÀ-Ý][a-zà-ÿ]+$', p['name']): continue
        if re.search(r'\b(F\.C\.|FC|team|season|League|Cup|draft|Hall of Fame|records?)\b', p['title']): continue
        ws = p['name'].split()
        if not ws or not all(w[0].isupper() or w[0] in "'\"(" or w.lower() in ('de', 'da', 'van', 'von', 'der', 'del', 'la', 'le', 'di', 'dos', 'das', 'do', 'ter', 'den', 'el', 'al', 'bin', 'ibn', 'y') or w[0].isdigit() for w in ws): continue
        if re.search(r'(Quarterback|Running back|Wide receiver|Head coach|Coach|Pro Bowl|Touchdown|Interception|Super Bowl|Overtime|Tie)', p['name']): continue
        k = p['title']
        if k not in m: m[k] = {'name': p['name'], 'title': k, 'stints': [], 'hof': False, 'star': False, 'caps': 0}
        m[k]['stints'] += p.get('stints', [])
        for f in ('hof', 'star'): m[k][f] = m[k][f] or bool(p.get(f))
        m[k]['caps'] = max(m[k]['caps'], p.get('caps', 0))
    pl = list(m.values())
    if len(pl) < 21: return
    d = {'id': pid, 'sport': sport, 'kind': kind, 'label': label, 'season': season, 'players': pl}
    if extra: d.update(extra)
    pools.append(d)

# NBA: stints are season start years → display years [a, b+1]
for t in NBA.TEAMS:
    ps = NBA.parse(NBA.page(t))
    for p in ps: p['stints'] = [[a, b + 1] for a, b in p['stints']]
    add('nba-' + re.sub(r'\W+', '-', t.lower()), 'Basketball', 'team', t, 'split', ps)

# MLB
MLB = ["Arizona Diamondbacks","Atlanta Braves","Baltimore Orioles","Boston Red Sox","Chicago Cubs","Chicago White Sox","Cincinnati Reds","Cleveland Guardians","Colorado Rockies","Detroit Tigers","Houston Astros","Kansas City Royals","Los Angeles Angels","Los Angeles Dodgers","Miami Marlins","Milwaukee Brewers","Minnesota Twins","New York Mets","New York Yankees","Athletics","Philadelphia Phillies","Pittsburgh Pirates","San Diego Padres","San Francisco Giants","Seattle Mariners","St. Louis Cardinals","Tampa Bay Rays","Texas Rangers","Toronto Blue Jays","Washington Nationals"]
for t in MLB:
    txt = R(f'{t} all-time roster')
    if t == 'Philadelphia Phillies': txt = '\n'.join(R(x.strip()) for x in open('phil.txt'))
    ps = [p for p in parse(txt) if p['name'] != t and t.split()[-1] not in p['name']]
    withy = sum(1 for p in ps if p['stints'])
    season = 'cal' if withy > len(ps) * .6 else 'none'
    if season == 'cal': ps = [p for p in ps if p['stints']]
    add('mlb-' + re.sub(r'\W+', '-', t.lower()), 'Baseball', 'team', 'the ' + t if t == 'Athletics' else t, season, ps)

# NHL
for f in sorted(glob.glob('raw/List of * players.txt')):
    t = f[len('raw/List of '):-len(' players.txt')]
    if t in ('Detroit Lions',) or 'F.C.' in t or 'A.F.C.' in t: continue
    ps = [p for p in parse(open(f, encoding='utf-8').read()) if p['stints'] and p['name'] != t]
    if len(ps) < 100: continue
    add('nhl-' + re.sub(r'\W+', '-', t.lower()), 'Hockey', 'team', t, 'split', ps)

# NFL: starting quarterbacks and first-round picks (one year per entry)
NFL = sorted(set(re.sub(r'^List of (.*) starting quarterbacks$', r'\1', l.strip()) for l in open('nflsoc.txt') if 'starting quarterbacks' in l))
for t in NFL:
    txt = clean(R(f'List of {t} starting quarterbacks')); qb = {}
    for row in re.split(r'\n\|-', txt):
        m = re.search(r'\[\[(\d{4}) [^|\]]*season\|', row) or re.search(r'\[\[(\d{4}) NFL season', row)
        if not m: continue
        y = int(m.group(1))
        for lm in re.finditer(r'\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]', row[m.end():]):
            ti = lm.group(1).strip()
            if re.search(r'season|NFL|playoff|Bowl|record|\d{4}', ti): continue
            nm = re.sub(r'\s*\([^)]*\)$', '', lm.group(2) or ti).strip()
            qb.setdefault(ti, {'name': nm, 'title': ti, 'stints': []})['stints'].append([y, y])
    add('nflqb-' + re.sub(r'\W+', '-', t.lower()), 'Football', 'qb', t, 'cal', list(qb.values()))
    txt = clean(R(f'List of {t} first-round draft picks')); dp = {}; y = None
    for row in re.split(r'\n\|-', txt):
        m = re.search(r'\[\[(\d{4}) (?:NFL|AFL|NFL/AFL)[^|\]]*draft', row)
        if m: y = int(m.group(1))
        sm = re.search(r'\{\{sortname\|([^}]*)\}\}', row)
        if not (sm and y): continue
        pos = [p for p in sm.group(1).split('|') if '=' not in p]
        if len(pos) < 2: continue
        nm = (pos[0] + ' ' + pos[1]).strip(); ti = pos[2].strip() if len(pos) > 2 and pos[2].strip() else nm
        dp.setdefault(ti, {'name': nm, 'title': ti, 'stints': []})['stints'].append([y, y])
    add('nfldraft-' + re.sub(r'\W+', '-', t.lower()), 'Football', 'draft', t, 'cal', list(dp.values()))

# Soccer: squads per tournament, per nation and the whole tournament
TOURN = [(f'{y} FIFA World Cup squads', f'{y} World Cup', y) for y in (1930, 1934, 1938, 1950, 1954, 1958, 1962, 1966, 1970, 1974, 1978, 1982, 1986, 1990, 1994, 1998, 2002, 2006, 2010, 2014, 2018, 2022, 2026)] + \
        [(f'UEFA Euro {y} squads', f'Euro {y}', y) for y in (2004, 2008, 2012, 2016, 2020, 2024)] + [('2024 Copa América squads', '2024 Copa América', 2024)]
NATION = {}
for page, label, y in TOURN:
    txt = clean(R(page)); allp = []
    parts = re.split(r'\n===\s*([^=\n]+?)\s*===\s*\n', txt)
    for i in range(1, len(parts), 2):
        nation = re.sub(r'\[\[|\]\]|\{\{[^}]*\}\}', '', parts[i]).strip(); body = parts[i + 1]
        sq = []
        for m in re.finditer(r'\{\{(?:nat fs (?:g |r )?player|National football squad player)\|(.*?)\}\}\s*$', body, re.M):
            nm = re.search(r'name=\[\[([^\]|]+)(?:\|([^\]]+))?\]\]', m.group(1))
            if nm: ti = nm.group(1).strip(); d = re.sub(r'\s*\([^)]*\)$', '', nm.group(2) or ti).strip()
            else:
                sn = re.search(r'name=\{\{sortname\|([^}]*)\}\}', m.group(1))
                if not sn: continue
                pos = [p for p in sn.group(1).split('|') if '=' not in p]
                if len(pos) < 2: continue
                d = (pos[0] + ' ' + pos[1]).strip(); ti = pos[2].strip() if len(pos) > 2 and pos[2].strip() else d
            cm = re.search(r'caps=(\d+)', m.group(1))
            sq.append({'name': d, 'title': ti, 'stints': [[y, y]], 'caps': int(cm.group(1)) if cm else 0})
        comp = 'World Cup' if 'World Cup' in label else 'Euro' if 'Euro' in label else None
        if comp: NATION.setdefault((comp, nation), []).extend(sq)
# every nation across all its tournaments: "Name a player who played for Japan at a World Cup" (no year)
for (comp, nation), sq in NATION.items():
    add('nat-' + re.sub(r'\W+', '-', (comp + ' ' + nation).lower()).strip('-'), 'Soccer', 'nation', nation, 'none', sq, {'event': comp})


# ---------- expansion: NFL rosters, NFL drafts, college football, Premier League, older World Cups, MLB drafts ----------
slug = lambda s: re.sub(r'\W+', '-', s.lower()).strip('-')
def sortname(s):
    pos = [p for p in s.split('|') if '=' not in p]
    if len(pos) < 2: return None
    nm = re.sub(r"'''?", '', (pos[0] + ' ' + pos[1]).strip()); ti = pos[2].strip() if len(pos) > 2 and pos[2].strip() else nm
    return nm, ti
# NFL: final rosters per team-season (active + reserve lists, no practice squad)
NS = json.load(open('nflseasons.json')); nflteam = {}
for page, (team, y) in NS.items():
    txt = R(page); i = txt.find('{{NFL final roster')
    if i < 0: continue
    body = txt[i:]; j = body.find('|Practice Squad'); body = body[:j if j > 0 else 20000]
    for m in re.finditer(r'\{\{NFLplayer\|[^|}]*\|([^|}]+)', body):
        nm = m.group(1).strip(); ti = 'NFL:' + nm
        lm = re.match(r'\[\[([^\]|]+)(?:\|([^\]]+))?\]\]', nm)
        if lm: ti = lm.group(1); nm = lm.group(2) or re.sub(r'\s*\([^)]*\)$', '', ti)
        nflteam.setdefault(team, {}).setdefault(ti, {'name': nm, 'title': ti, 'stints': []})['stints'].append([y, y])
for team, d in nflteam.items():
    add('nfl-' + slug(team), 'Football', 'team', team, 'cal', list(d.values()), {'one': 1})
# NFL drafts by year, and by college
college = {}
for y in range(1985, 2027):
    txt = clean(R(f'{y} NFL draft')); r1 = []; allp = []
    for m in re.finditer(r'\{\{NFLDraft-row(.*?)\n', txt):
        f = dict(re.findall(r'\|\s*(\w[\w ]*?)\s*=\s*([^|{}]*)', re.split(r'\|\s*note\s*=', m.group(1))[0]))
        if not f.get('first') or not f.get('last'): continue
        nm = (f['first'].strip() + ' ' + f['last'].strip()).strip()
        ti = f.get('link', '').strip() or 'NFL:' + nm   # unlinked names are scoped to football (no mix-ups with other sports)
        p = {'name': nm, 'title': ti, 'stints': [[y, y]], 'hof': f.get('hof', '').strip() == 'yes', 'star': f.get('probowl', '').strip() == 'yes',
             'pick': int(re.sub(r'\D', '', f.get('picknum', '0')) or 0)}
        allp.append(p)
        if f.get('round', '').strip() == '1': r1.append(p)
        ct = (f.get('collegeteam') or '').strip()
        if ct: college.setdefault(ct, {}).setdefault(ti, {'name': nm, 'title': ti, 'stints': [], 'star': p['star'], 'hof': p['hof']})['stints'].append([y, y])
    add(f'nfld-{y}-r1', 'Football', 'class1', f'{y} NFL draft', 'none', r1)
for ct, d in college.items():
    add('cfb-' + slug(ct), 'College Football', 'college', ct, 'cal', list(d.values()))
# College starting quarterbacks
for f_ in sorted(glob.glob('raw/List of * starting quarterbacks.txt')):
    t = f_[len('raw/List of '):-len(' starting quarterbacks.txt')]
    if t in NFL: continue
    txt = clean(open(f_, encoding='utf-8').read()); qb = {}
    for row in re.split(r'\n\|-', txt):
        ys = sorted({int(y) for y in re.findall(r'\[\[(\d{4}) [^\]|]*football team\|', row)})
        if not ys: continue
        sn = re.search(r'\{\{[Ss]ortname\|([^}]*)\}\}', row); p = None
        if sn: p = sortname(sn.group(1))
        if not p:
            lm = re.search(r'^\|\s*\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]', row, re.M)
            if lm and not re.search(r'football|\d{4}|Bowl|Conference', lm.group(1)): p = (lm.group(2) or re.sub(r'\s*\([^)]*\)$', '', lm.group(1)).strip(), lm.group(1).strip())
        if not p: continue
        e = qb.setdefault(p[1], {'name': p[0], 'title': p[1], 'stints': []})
        e['stints'] += [[a, b] for a, b in zip(ys[::2], ys[1::2] or ys[:1])] if len(ys) == 2 else [[y_, y_] for y_ in ys]
    add('cfbqb-' + slug(t), 'College Football', 'qb', t, 'cal', list(qb.values()))
# Premier League clubs (players lists with tenure years)
PL_NOW = {'Arsenal', 'Aston Villa', 'Bournemouth', 'Brentford', 'Brighton & Hove Albion', 'Burnley', 'Chelsea', 'Crystal Palace', 'Everton', 'Fulham', 'Leeds United',
          'Liverpool', 'Manchester City', 'Manchester United', 'Newcastle United', 'Nottingham Forest', 'Sunderland', 'Tottenham Hotspur', 'West Ham United', 'Wolverhampton Wanderers'}
for f_ in sorted(glob.glob('raw/List of *F.C. players.txt') + ['raw/List of Manchester United F.C. players (100+ appearances).txt']):
    t = re.sub(r' players( \(100\+ appearances\))?\.txt$', '', f_[len('raw/List of '):])
    raw_ = open(f_, encoding='utf-8').read()
    if not re.search(r'(at least|or more|more than) 100|100 or more|100\+ appearances', raw_[:15000]): continue
    ps = [p for p in parse(raw_) if p['stints']]
    for p in ps: p['stints'] = [[a, b + (1 if a == b else 0)] for a, b in p['stints']]
    lab = re.sub(r'^A\.F\.C\. (.*)$', r'\1', re.sub(r' F\.C\.$| A\.F\.C\.$', '', t)).replace('A.F.C. ', '')
    if lab not in PL_NOW or len(ps) < 100: continue       # only 2025-26 Premier League clubs, and only lists that parsed in full
    add('pl-' + slug(lab), 'Soccer', 'club100', lab, 'split', ps)
# World Cup goal scorers per tournament (from each World Cup page's Goalscorers list)
def linkname(m):
    ti = m.group(1).strip(); return re.sub(r'\s*\([^)]*\)$', '', m.group(2) or ti).strip(), ti
for y in (1930, 1934, 1938, 1950, 1954, 1958, 1962, 1966, 1970, 1974, 1978, 1982, 1986, 1990, 1994, 1998, 2002, 2006, 2010, 2014, 2018, 2022):
    txt = clean(R(f'{y} FIFA World Cup')); i = txt.find('{{Goalscorers')
    if i < 0:
        m_ = re.search(r'==+\s*Goalscorers\s*==+', txt); i = m_.start() if m_ else -1
    if i < 0: continue
    j = re.search(r'(?i)own goals?\s*(=|\'\'\'|\n)|^;\s*\d+ own goal|\n==[^=]', txt[i + 20:]); body = txt[i:i + 20 + j.start()] if j else txt[i:i + 40000]
    sc = []; cur = 0
    for ln in body.split('\n'):
        gm = re.match(r"\s*(?:\|\s*|'''\s*|;\s*)(\d+) goals?\s*(?:=|''')?\s*$", ln)
        if gm: cur = int(gm.group(1)); continue
        if not ln.lstrip().startswith('*') or not cur: continue
        lm = re.search(r'\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]', ln)
        if lm: nm, ti = linkname(lm); sc.append({'name': nm, 'title': ti, 'stints': [[y, y]], 'caps': cur * 10})
    add(f'goals-{y}', 'Soccer', 'goals', f'{y} World Cup', 'none', sc, {'event': f'{y} World Cup'})
# Super Bowl touchdown scorers, every Super Bowl
sbt = {}
for f_ in glob.glob('raw/Super Bowl *.txt'):
    txt = clean(open(f_, encoding='utf-8').read())
    ym = re.search(r'\[\[(\d{4}) NFL season', txt); y = int(ym.group(1)) + 1 if ym else 0
    for m in re.finditer(r'\{\{AmFootballScoreSummaryEntry(.*?)\n?\}\}', txt, re.S):
        e = m.group(1)
        if not re.search(r'Type\s*=\s*\w*TD', e): continue
        fm = re.search(r'\|\s*(?:Receiver|Rusher|Runner|Def|Player|Returner|Scorer|Recoverer)\s*=\s*\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]', e)
        if not fm: continue
        nm, ti = linkname(fm)
        sbt.setdefault(ti, {'name': nm, 'title': ti, 'stints': []})['stints'].append([y, y])
add('sbtd', 'Football', 'sbtd', 'Super Bowl', 'none', list(sbt.values()))
# Sir Alex Ferguson's Manchester United (Nov 1986 - May 2013), from the 100+ appearances list
mu = next((P for P in pools if P['id'] == 'pl-manchester-united'), None)
if mu: add('fergie', 'Soccer', 'fergie', 'Sir Alex Ferguson', 'none', [p for p in mu['players'] if any(a < 2013 and b > 1986 for a, b in p['stints'])])
# MLB: first-round picks and Opening Day starters per team, first round of each draft
for t in MLB:
    txt = clean(R(f'List of {t} first-round draft picks')); dp = {}; y = None
    for row in re.split(r'\n\|-', txt):
        m = re.search(r'\[\[(\d{4}) Major League Baseball (?:draft|June draft)', row)
        if m: y = int(m.group(1))
        sn = re.search(r'\{\{sortname\|([^}]*)\}\}', row)
        if not (sn and y): continue
        p = sortname(sn.group(1))
        if p: dp.setdefault(p[1], {'name': p[0], 'title': p[1], 'stints': []})['stints'].append([y, y])
    pass   # MLB draft questions removed (too obscure)
    txt = clean(R(f'List of {t} Opening Day starting pitchers')); od = {}
    for row in re.split(r'\n\|-', txt):
        m = re.search(r'\[\[(\d{4}) [^\]|]*season\|', row); sn = re.search(r'\{\{sortname\|([^}]*)\}\}', row)
        if not (m and sn): continue
        p = sortname(sn.group(1)); y = int(m.group(1))
        if p: od.setdefault(p[1], {'name': p[0], 'title': p[1], 'stints': []})['stints'].append([y, y])
    add('mlbod-' + slug(t), 'Baseball', 'od', t, 'cal', list(od.values()))
for y in range(2000, 2026):
    txt = clean(R(f'{y} Major League Baseball draft')); r1 = []
    sec = re.split(r'\n==+\s*(?:Second|Competitive balance round|Compensation)', txt)[0]
    for sn in re.finditer(r'\{\{sortname\|([^}]*)\}\}', sec):
        p = sortname(sn.group(1))
        if p: r1.append({'name': p[0], 'title': p[1], 'stints': [[y, y]]})
    pass   # MLB draft questions removed


# ---------- teammates of superstars ----------
NBA_STARS = ["LeBron James","Kobe Bryant","Michael Jordan","Shaquille O'Neal","Stephen Curry","Kevin Durant","Tim Duncan","Dirk Nowitzki","Kevin Garnett","Chris Paul",
  "Dwyane Wade","Giannis Antetokounmpo","James Harden","Russell Westbrook","Kawhi Leonard","Allen Iverson","Carmelo Anthony","Vince Carter","Paul Pierce","Steve Nash",
  "Nikola Jokić","Luka Dončić","Damian Lillard","Jayson Tatum","Anthony Davis","Kyrie Irving","Magic Johnson","Larry Bird","Hakeem Olajuwon","Charles Barkley",
  "Karl Malone","Scottie Pippen","Jason Kidd","Ray Allen","Dwight Howard","Pau Gasol","Tony Parker","Chris Bosh","Klay Thompson","Joel Embiid","Kareem Abdul-Jabbar",
  "Patrick Ewing","Tracy McGrady","Derrick Rose","Paul George","Jimmy Butler","Devin Booker","Anthony Edwards","Shai Gilgeous-Alexander","Victor Wembanyama"]
TEAM_STARS = [  # (star, team pool label) — teammates on one team, for leagues where we only trust single-team rosters
  ("Patrick Mahomes","Kansas City Chiefs"),("Travis Kelce","Kansas City Chiefs"),("Josh Allen","Buffalo Bills"),("Lamar Jackson","Baltimore Ravens"),("Joe Burrow","Cincinnati Bengals"),
  ("Tom Brady","Tampa Bay Buccaneers"),("Russell Wilson","Seattle Seahawks"),("Peyton Manning","Denver Broncos"),("Aaron Donald","Los Angeles Rams"),("Justin Jefferson","Minnesota Vikings"),
  ("Jalen Hurts","Philadelphia Eagles"),("Saquon Barkley","New York Giants"),("Dak Prescott","Dallas Cowboys"),("Christian McCaffrey","Carolina Panthers"),("Derrick Henry","Tennessee Titans"),
  ("Derek Jeter","New York Yankees"),("Aaron Judge","New York Yankees"),("Mike Trout","Los Angeles Angels"),("Shohei Ohtani","Los Angeles Dodgers"),("Shohei Ohtani","Los Angeles Angels"),
  ("David Ortiz","Boston Red Sox"),("Albert Pujols","St. Louis Cardinals"),("Clayton Kershaw","Los Angeles Dodgers"),("Ichiro Suzuki","Seattle Mariners"),("Ken Griffey Jr.","Seattle Mariners"),
  ("Mariano Rivera","New York Yankees"),("Buster Posey","San Francisco Giants"),("Barry Bonds","San Francisco Giants"),("Chipper Jones","Atlanta Braves"),("Cal Ripken Jr.","Baltimore Orioles"),
  ("Sidney Crosby","Pittsburgh Penguins"),("Alexander Ovechkin","Washington Capitals"),("Connor McDavid","Edmonton Oilers"),("Wayne Gretzky","Edmonton Oilers"),("Mario Lemieux","Pittsburgh Penguins"),
  ("Steve Yzerman","Detroit Red Wings"),("Patrick Kane","Chicago Blackhawks"),("Auston Matthews","Toronto Maple Leafs")]
nkey = lambda s: nk(s.replace('Alex Ovechkin', 'Alexander Ovechkin'))
def overlap(p, s, split):
    return any((a < b2 and b > a2) if split else (a <= b2 and b >= a2) for a, b in p['stints'] for a2, b2 in s)
def mates(star, pls):   # pls: list of (pool, starEntry)
    out = {}
    for P, me in pls:
        split = P['season'] == 'split'
        for p in P['players']:
            if p['title'] == me['title'] or not overlap(p, me['stints'], split): continue
            e = out.setdefault(p['title'], {'name': p['name'], 'title': p['title'], 'stints': [], 'with': 0})
            e['stints'] += [s for s in p['stints']]
            e['with'] += sum(min(b, b2) - max(a, a2) + (0 if split else 1) for a, b in p['stints'] for a2, b2 in me['stints'] if min(b, b2) >= max(a, a2))
    return list(out.values())
nk = lambda s: re.sub(r'[^a-z0-9]', '', __import__('unicodedata').normalize('NFD', s).encode('ascii', 'ignore').decode().lower())
def find(P, star):
    k = nkey(star)
    return next((p for p in P['players'] if nk(p['name']) == k or nk(p['title']) == k or nk(re.sub(r'\s*\(.*\)', '', p['title'])) == k), None)
base = [P for P in pools if P['kind'] == 'team']
for star in NBA_STARS:
    pls = [(P, me) for P in base if P['sport'] == 'Basketball' for me in [find(P, star)] if me and me['stints']]
    if not pls: print('no star', star); continue
    add('mates-' + slug(star), 'Basketball', 'mates', star, 'none', mates(star, pls), {'event': 'NBA', 'mates': 1})
for star, team in TEAM_STARS:
    P = next((P for P in base if P['label'].replace('the ', '') == team and P['season'] != 'none'), None)
    me = P and find(P, star)
    if not (P and me and me['stints']): print('no star', star, team); continue
    if P['sport'] == 'Football' and min(a for a, b in me['stints']) < 2013 and star not in ('Russell Wilson', 'Peyton Manning'): print('pre-2012 career', star); continue
    add('mates-' + slug(star + ' ' + team), P['sport'], 'mates', star, 'none', mates(star, [(P, me)]), {'event': team, 'mates': 1})

# fame: how well known a player is, from signals in the data itself (no extra downloads)
awards = json.load(open('awards.json')); AW = json.load(open('awards_sport.json'))
nk = lambda s: re.sub(r'[^a-z0-9]', '', __import__('unicodedata').normalize('NFD', s).encode('ascii', 'ignore').decode().lower())
fame = {}
for P in pools:
    for p in P['players']:
        f = fame.setdefault(p['title'], {'sports': set(), 'seasons': 0, 'squads': 0, 'caps': 0, 'qb': 0, 'draft': 0, 'hof': False, 'star': False, 'last': 0, 'name': p['name']})
        yrs = sum(b - a + (0 if P['season'] == 'split' else 1) for a, b in p['stints'])
        if P['kind'] in ('team', 'club100'): f['seasons'] += yrs
        if P['kind'] == 'qb': f['qb'] += len(p['stints'])
        if P['kind'] in ('draft', 'class1', 'college'): f['draft'] += 1
        if P['kind'] == 'od': f['qb'] += len(p['stints'])
        if P['kind'] == 'nation': f['squads'] += len(p['stints'])
        if P['kind'] in ('goals', 'sbtd'): f['draft'] += 2 * len(p['stints'])
        f['sports'].add('Football' if P['sport'] == 'College Football' else P['sport']); f['caps'] = max(f['caps'], p.get('caps', 0)); f['hof'] |= p.get('hof', False); f['star'] |= p.get('star', False)
        f['last'] = max([f['last']] + [b for a, b in p['stints']])
score = {}
for t, f in fame.items():
    s_ = min(f['seasons'], 20) * 2 + f['squads'] * 6 + min(f['caps'], 150) / 6 + f['qb'] * 3 + f['draft'] * 4 + (30 if f['hof'] else 0) + (14 if f['star'] else 0)
    s_ += 16 * min(max([AW.get(sp, {}).get(nk(f['name']), 0) for sp in f['sports']] + [0]), 6)
    s_ += 6 if f['last'] >= 2015 else 3 if f['last'] >= 1995 else 0
    score[t] = round(s_, 1)
json.dump(score, open('pv.json', 'w'))
json.dump(pools, open('pools.json', 'w'))
from collections import Counter
c = Counter((p['sport'], p['kind'], p['season']) for p in pools)
for k, v in sorted(c.items()): print(k, v)
print('pools', len(pools), 'entries', sum(len(p['players']) for p in pools), 'titles', len({q['title'] for p in pools for q in p['players']}))
