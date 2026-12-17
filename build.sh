set -e
cd "$(dirname "$0")"
{ cat head.html; sed 's/^export //' logic.js; cat game.js; printf '</script>\n</body>\n</html>\n'; } > index.html
wc -c index.html
