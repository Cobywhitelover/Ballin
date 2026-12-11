"""Walk-off home runs 2022-2026 from the MLB Stats API (regular season + postseason)."""
import json, os, time, urllib.request
R = os.path.join(os.path.dirname(__file__), 'raw', 'walkoff')
def get(u):
    for t in range(4):
        try: return json.load(urllib.request.urlopen(u, timeout=60))
        except Exception as e: time.sleep(3 * (t + 1))
    raise SystemExit('fail ' + u)
out = {}
for y in range(2022, 2027):
    d = get(f'https://statsapi.mlb.com/api/v1/schedule?sportId=1&season={y}&gameType=R,F,D,L,W&startDate={y}-03-01&endDate={y}-11-30&hydrate=linescore')
    cands = []
    for dt in d['dates']:
        for g in dt['games']:
            ls = g.get('linescore') or {}; inn = ls.get('innings') or []
            if g['status']['abstractGameState'] != 'Final' or not inn: continue
            if g['teams']['home'].get('isWinner') and 'runs' in inn[-1].get('home', {}) and len(inn) >= 9: cands.append(g['gamePk'])
    print(y, len(cands), flush=True)
    for pk in cands:
        f = os.path.join(R, f'{pk}.json')
        if not os.path.exists(f):
            p = get(f'https://statsapi.mlb.com/api/v1/game/{pk}/playByPlay?fields=allPlays,result,eventType,about,isComplete,matchup,batter,fullName,id')
            last = [a for a in p.get('allPlays', []) if a.get('result', {}).get('eventType')]
            json.dump(last[-1:] , open(f, 'w')); time.sleep(0.15)
        a = json.load(open(f))
        if a and a[0]['result']['eventType'] == 'home_run':
            b = a[0]['matchup']['batter']; out.setdefault(b['fullName'], []).append(y)
json.dump(out, open(os.path.join(R, 'walkoff_hr.json'), 'w'))
print('players', len(out))
