import sys, os, time, urllib.request, urllib.parse
UA = "BallinTriviaBuilder/1.0 (personal trivia game data build; low volume)"
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw')
def raw(title):
    fn = os.path.join(D, title.replace('/', '_') + '.txt')
    if os.path.exists(fn): return open(fn, encoding='utf-8').read()
    url = "https://en.wikipedia.org/w/index.php?" + urllib.parse.urlencode({'title': title, 'action': 'raw'})
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            txt = urllib.request.urlopen(req, timeout=30).read().decode('utf-8')
            open(fn, 'w', encoding='utf-8').write(txt); time.sleep(2.5); return txt
        except urllib.error.HTTPError as e:
            if e.code == 404: open(fn, 'w').write(''); return ''
            time.sleep(10 * (attempt + 1))
    print('SKIP', title, flush=True); time.sleep(60); return ''
if __name__ == '__main__':
    for t in sys.argv[1:]:
        print(t, len(raw(t)), flush=True)
