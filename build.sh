#!/bin/sh
# Build: minify CSS and JS from src/, inline the CSS into index.html (no render-blocking request).
set -e
cd "$(dirname "$0")"
T="${TMPDIR:-/tmp}/gb-site.min.css"
npx -y esbuild@0.24.0 src/site.css --minify --log-level=warning --outfile="$T"
npx -y esbuild@0.24.0 src/site.js --minify --log-level=warning --outfile=assets/site.js
T="$T" python3 - <<'PY'
import hashlib, re, os
css = open(os.environ['T']).read()
js = open('assets/site.js').read()
h = hashlib.sha1(js.encode()).hexdigest()[:8]
html = open('src/index.html').read()
html = html.replace('<link rel="stylesheet" href="assets/site.css?v=1">', '<style>' + css + '</style>')
html = re.sub(r'assets/site\.js\?v=\w+', 'assets/site.js?v=' + h, html)
assert '<style>' in html
open('index.html', 'w').write(html)
print('index.html', len(html), 'bytes; css', len(css), 'js', len(js))
PY
