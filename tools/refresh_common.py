"""Shared helpers for refreshing rosters-data.js in place (keeps every pool's order = how common each answer is)."""
import json, re, unicodedata, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FN = os.path.join(ROOT, 'rosters-data.js')
HEAD = 'window.BALLIN_ROSTER_DATA='
def load():
    s = open(FN, encoding='utf-8').read(); i = s.index(HEAD) + len(HEAD)
    return s[:i], json.loads(s[i:].rstrip().rstrip(';'))
def save(pre, D):
    open(FN, 'w', encoding='utf-8').write(pre + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
def nk(s):
    s = re.sub(r'\s*\(.*?\)', '', s)
    s = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'\b(jr|sr|ii|iii|iv)\b\.?', '', s)
    return re.sub(r'[^a-z]', '', s)
class Names:
    def __init__(self, D): self.D = D; self.idx = {n: i for i, n in enumerate(D['names'])}
    def get(self, name):
        if name not in self.idx: self.idx[name] = len(self.D['names']); self.D['names'].append(name); self.D['pv'].append(0)
        return self.idx[name]
def stints(years, split=False):
    ys = sorted(set(years)); out = []
    for y in ys:
        if out and y == out[-1][1] + (0 if split else 1) - (0 if not split else 0) and not split: out[-1][1] = y
        elif out and split and y == out[-1][1]: out[-1][1] = y + 1
        else: out.append([y, y + 1] if split else [y, y])
    return out
def merge_order(old_rows, new_rows, weight):
    """old_rows: existing rows in fame order. new_rows: rows not in old. weight(row) -> games etc.
    New rows go in at the spot where old rows of similar weight sit (by percentile)."""
    if not old_rows: return sorted(new_rows, key=lambda r: -weight(r))
    ws = sorted((weight(r) for r in old_rows), reverse=True); n = len(old_rows)
    slots = {}
    for r in sorted(new_rows, key=lambda r: -weight(r)):
        w = weight(r); k = sum(1 for x in ws if x > w)   # how many old rows outrank it
        slots.setdefault(k, []).append(r)
    out = []
    for i in range(n + 1):
        out += slots.get(i, [])
        if i < n: out.append(old_rows[i])
    return out
