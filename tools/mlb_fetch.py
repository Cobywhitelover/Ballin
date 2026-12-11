"""Download every MLB season's player stats (per team) from the MLB Stats API into tools/raw/mlb/.
Used by refresh.py to rebuild the baseball team pools with years, through the current season."""
import json, os, sys, time, urllib.request
UA = "BallinTriviaBuilder/1.0 (personal trivia game data build; low volume)"
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw', 'mlb')
def get(url):
    for a in range(4):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60).read())
        except Exception as e: print('retry', url, e, flush=True); time.sleep(5 * (a + 1))
    raise SystemExit('failed ' + url)
def season(y, group, team):
    # per team: the league-wide list only shows a traded player's last team
    fn = os.path.join(D, f'{team}-{y}-{group}.json')
    if os.path.exists(fn): return json.load(open(fn))
    d = get(f'https://statsapi.mlb.com/api/v1/stats?stats=season&group={group}&season={y}&teamId={team}&playerPool=ALL&limit=1000')
    out = [{'id': s['player']['id'], 'name': s['player'].get('fullName', ''), 'team': s['team']['id'], 'tname': s['team']['name'],
            'g': s['stat'].get('gamesPlayed', 0), 'gs': s['stat'].get('gamesStarted', 0)} for s in d['stats'][0]['splits'] if 'team' in s]
    json.dump(out, open(fn, 'w')); time.sleep(0.1); return out
if __name__ == '__main__':
    os.makedirs(D, exist_ok=True)
    a, b = int(sys.argv[1]), int(sys.argv[2])
    json.dump(get('https://statsapi.mlb.com/api/v1/teams?sportId=1&season=2026')['teams'], open(os.path.join(D, 'teams.json'), 'w'))
    teams = [t['id'] for t in json.load(open(os.path.join(D, 'teams.json')))]
    from concurrent.futures import ThreadPoolExecutor
    for y in range(a, b + 1):
        with ThreadPoolExecutor(3) as ex: n = sum(len(r) for r in ex.map(lambda tg: season(y, tg[1], tg[0]), [(t, g) for t in teams for g in ('hitting', 'pitching')]))
        print(y, n, flush=True)
