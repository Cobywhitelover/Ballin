import re
YR = re.compile(r'^(\d{4})(?:\s*[–—-]\s*(\d{4}|\d{2}|present|Present))?$')
def clean(s):
    s = re.sub(r'<ref[^>]*/>', '', s); s = re.sub(r'<ref.*?</ref>', '', s, flags=re.S)
    s = re.sub(r'<!--.*?-->', '', s, flags=re.S); return s
def player(rec):
    m = re.search(r'\{\{sortname\|([^}]*)\}\}', rec)
    if m:
        parts = m.group(1).split('|'); pos = [p for p in parts if '=' not in p]
        if len(pos) >= 2:
            name = (pos[0] + ' ' + pos[1]).strip(); title = pos[2].strip() if len(pos) > 2 and pos[2].strip() else name
            name = re.sub(r"'''?", '', name)
            if ',' in name: a, b = name.split(',', 1); name = b.strip() + ' ' + a.strip()
            return name, title
    for m in re.finditer(r'\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]', rec):
        t = m.group(1).strip()
        if re.match(r'(File|Image|Category|List of|Lists of|Hall of Fame)', t, re.I): continue
        if re.search(r'(baseball|hockey|football|basketball|soccer|Hall of Fame|National|League|Cup|Award|Trophy|draft|season|captain|Stanley)', t) and not re.search(r'\((baseball|ice hockey|American football|footballer|basketball|soccer|athlete|pitcher|catcher|infielder|outfielder|first baseman|second baseman|shortstop|third baseman)', t): continue
        d = (m.group(2) or re.sub(r'\s*\([^)]*\)$', '', t)).strip()
        d = re.sub(r"'''?", '', d)
        if ',' in d: a, b = d.split(',', 1); d = b.strip() + ' ' + a.strip()
        if len(d) < 3 or len(d.split()) > 5: continue
        return d, t
    return None
def years(rec, now=2026):
    out = []
    cells = re.split(r'\|\||\n\||\n!|, ', rec)
    for c in cells:
        c = re.sub(r'<br\s*/?>', ', ', c)
        c = re.sub(r'\{\{(?:sort|nts)\|[^|}]*\|([^}]*)\}\}', r'\1', c)
        c = re.sub(r'\{\{(?:center|nowrap|small|nobr)\|([^{}]*)\}\}', r'\1', c)
        c = re.sub(r"<[^>]+>|'''?|\{\{[^}]*\}\}|style=\"[^\"]*\"\s*\|?|align=\"?\w+\"?\s*\|?", '', c).strip()
        if not c: continue
        if out and not re.search(r'\d{4}', c): break
        pieces = [p.strip() for p in re.split(r'[,;]\s*|<br\s*/?>', c) if p.strip()]
        ok = []
        for p in pieces:
            m = YR.match(p)
            if not m: ok = None; break
            a = int(m.group(1)); b = m.group(2)
            if b is None: b = a
            elif b.lower() == 'present': b = now
            elif len(b) == 2: b = int(str(a)[:2] + b) if int(b) >= a % 100 else int(str(a)[:2] + b) + 100
            else: b = int(b)
            if not (1870 <= a <= now and a <= b <= now + 1): ok = None; break
            ok.append([a, b])
        if ok: out += ok
        elif out: break          # tenure cells come together; stop before notes/award years
    return out
def records(text):
    text = clean(text); recs = []
    for chunk in re.split(r'\n\|-', text):
        lines = chunk.split('\n'); buf = []
        for ln in lines:
            if ln.startswith('*'):
                if buf: recs.append('\n'.join(buf)); buf = []
                recs.append(ln.lstrip('* '))
            else: buf.append(ln)
        if buf: recs.append('\n'.join(buf))
    return recs
def parse(text):
    out = []
    for r in records(text):
        p = player(r)
        if not p: continue
        ys = years(r[r.find(p[1]) if p[1] in r else 0:])
        hof = bool(re.search(r"'''''?\s*(\{\{sortname|\[\[)|HHOF|\[\[HHOF|Hall of Fame", r))
        out.append({'name': p[0], 'title': p[1], 'stints': ys, 'hof': hof})
    return out
