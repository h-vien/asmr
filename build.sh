set -e
cd "$(dirname "$0")"
# Tên miền mặc định là https://asmr.vienhuynh.dev. Đổi bằng SITE_URL=https://ten-mien sh build.sh, hoặc SITE_URL= sh build.sh để dùng đường dẫn tương đối.
# Có SITE_URL thì ảnh chia sẻ, og:url và canonical sẽ là đường dẫn đầy đủ (Facebook, Zalo cần vậy).
U="${SITE_URL-https://asmr.vienhuynh.dev}"
U="${U%/}"
if [ -n "$U" ]; then
  IMG="$U/og-image.png"
  TAGS="<link rel=\"canonical\" href=\"$U/\">\\
<meta property=\"og:url\" content=\"$U/\">"
  LD=",\"url\":\"$U/\""
else
  IMG="og-image.png"; TAGS=""; LD=""
fi
{ sed -e "s#__OG_IMAGE__#$IMG#g" -e "s#__LD_URL__#$LD#" -e "s#<!--SITE_URL_TAGS-->#$TAGS#" head.html | sed '/^$/d'
  sed 's/^export //' logic.js; cat game.js; printf '</script>\n</body>\n</html>\n'; } > index.html
wc -c index.html
