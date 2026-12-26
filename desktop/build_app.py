"""Assemble the offline copy of Lazymc Studio in desktop/build/app (run by build.ps1).

Takes the repo's index.html, js/, earth/, logo.webp, intro.mp4 and the npm packages in build/dl/,
points every CDN link at a local vendor/ folder, and downloads the woff2 font
files listed in build/dl/fonts.css (latin + latin-ext only).

It also makes the copy an installable web app (web/: manifest, icons, pwa.js and an offline
cache, sw.js, that lists every file): that is what GitHub Pages serves to phones.
"""
import hashlib, json, os, re, shutil, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get('LZ_ROOT') or os.path.dirname(HERE)
DL = os.environ.get('LZ_DL') or os.path.join(HERE, 'build', 'dl')
APP = os.environ.get('LZ_APP') or os.path.join(HERE, 'build', 'app')
VEN = os.path.join(APP, 'vendor')

shutil.rmtree(APP, ignore_errors=True)
os.makedirs(os.path.join(VEN, 'fonts'))

# libraries
kat = os.path.join(DL, 'katex-0.16.9', 'package', 'dist')
os.makedirs(os.path.join(VEN, 'katex', 'fonts'))
for f in os.listdir(os.path.join(kat, 'fonts')):  # woff2 is listed first in katex.css; the rest are never fetched
    if f.endswith('.woff2'):
        shutil.copy(os.path.join(kat, 'fonts', f), os.path.join(VEN, 'katex', 'fonts', f))
for f in ('katex.min.css', 'katex.min.js'):
    shutil.copy(os.path.join(kat, f), os.path.join(VEN, 'katex', f))
shutil.copy(os.path.join(DL, 'mathjs-12.4.2', 'package', 'lib', 'browser', 'math.js'), os.path.join(VEN, 'math.js'))
shutil.copy(os.path.join(DL, 'three-0.128.0', 'package', 'build', 'three.min.js'), os.path.join(VEN, 'three.min.js'))

# fonts: keep latin + latin-ext blocks, download their files
css = open(os.path.join(DL, 'fonts.css'), encoding='utf-8').read()
blocks = re.findall(r'/\* ([a-z-]+) \*/\s*(@font-face \{.*?\})', css, re.S)
out = []
for subset, block in blocks:
    if subset not in ('latin', 'latin-ext'):
        continue
    url = re.search(r'url\((https://fonts\.gstatic\.com/[^)]+)\)', block).group(1)
    fam = re.search(r"font-family: '([^']+)'", block).group(1).replace(' ', '')
    wt = re.search(r'font-weight: (\d+)', block).group(1)
    name = f'{fam}-{wt}-{subset}.woff2'
    dest = os.path.join(VEN, 'fonts', name)
    if not os.path.exists(dest):
        urllib.request.urlretrieve(url, dest)
    out.append(f'/* {subset} */\n' + block.replace(url, f'fonts/{name}'))
open(os.path.join(VEN, 'fonts.css'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')

# page
s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
swaps = [
    ('<link rel="preconnect" href="https://fonts.googleapis.com">\n', ''),
    ('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n', ''),
    ('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Michroma&display=swap', 'vendor/fonts.css'),
    ('https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css', 'vendor/katex/katex.min.css'),
    ('https://cdn.jsdelivr.net/npm/mathjs@12.4.2/lib/browser/math.js', 'vendor/math.js'),
    ('https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js', 'vendor/katex/katex.min.js'),
    ('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'vendor/three.min.js'),
]
for a, b in swaps:
    assert s.count(a) == 1, a
    s = s.replace(a, b)
# installable web app: manifest, icons and the script that registers the offline cache
pwa_head = '''<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#000000">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="Lazymc">
</head>'''
for a, b in (('</head>', pwa_head), ('</body>', '<script src="pwa.js"></script>\n</body>')):
    assert s.count(a) == 1, a
    s = s.replace(a, b)
left = re.findall(r'https?://[^"\' )]+', s)
assert not [u for u in left if 'googleapis' in u or 'jsdelivr' in u or 'cloudflare' in u or 'gstatic' in u], left
open(os.path.join(APP, 'index.html'), 'w', encoding='utf-8').write(s)
for f in ('logo.webp', 'intro.mp4'):
    shutil.copy(os.path.join(ROOT, f), os.path.join(APP, f))
for d in ('js', 'earth'):  # earth/: the maps of the Earth story
    shutil.copytree(os.path.join(ROOT, d), os.path.join(APP, d))
WEB = os.path.join(ROOT, 'web')
for f in ('manifest.webmanifest', 'pwa.js'):
    shutil.copy(os.path.join(WEB, f), os.path.join(APP, f))
shutil.copytree(os.path.join(WEB, 'icons'), os.path.join(APP, 'icons'))

# offline cache: every file of the app, and a version that changes whenever any of them does
files = sorted(os.path.relpath(os.path.join(d, f), APP).replace(os.sep, '/') for d, _, fs in os.walk(APP) for f in fs)
h = hashlib.sha256()
for f in files:
    h.update(f.encode())
    h.update(open(os.path.join(APP, f), 'rb').read())
sw = open(os.path.join(WEB, 'sw.js'), encoding='utf-8').read()
assert '__VERSION__' in sw and '__FILES__' in sw
sw = sw.replace('__VERSION__', h.hexdigest()[:12]).replace('__FILES__', json.dumps(['./'] + files, indent=1))
open(os.path.join(APP, 'sw.js'), 'w', encoding='utf-8').write(sw)

n = sum(len(fs) for _, _, fs in os.walk(APP))
size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(APP) for f in fs)
print(f'app ready: {n} files, {size/1e6:.1f} MB; fonts: {len(out)}; other links left: {sorted(set(left))}')
