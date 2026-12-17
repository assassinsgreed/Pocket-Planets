import html, re, sys
s = open(sys.argv[1], encoding='utf-8', errors='replace').read()
m = re.search(r'<pre id="results">(.*?)</pre>', s, re.S)
text = html.unescape(m.group(1)) if m else '(no results element found)\n' + s[:500]
print(text)
sys.exit(0 if 'SUMMARY ALL PASS' in text else 1)
