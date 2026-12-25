#!/bin/sh
# Pictures of every mockup, from the dev server: sh design/menu/shoot.sh [port]
cd "$(dirname "$0")" && P=${1:-5174}
for d in A B C; do for s in home setup build late; do
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --window-size=430,873 --virtual-time-budget=9000 --user-data-dir="${TMPDIR:-/tmp}/dd-shoot" --screenshot="$PWD/$d-$s.png" "http://localhost:$P/design/menu/index.html?d=$d&s=$s" >/dev/null 2>&1
done; done; ls -la *.png
