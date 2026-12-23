#!/usr/bin/env bash
# alc-overview.html 을 alc-overview.pdf 로 다시 만든다(Chrome·Edge·Chromium headless).
# 사용: bash docs/overview/render.sh   (브라우저 경로를 바꾸려면 CHROME=/path/to/chrome)
# Windows 에서는 Git Bash 로 실행한다. PDF 를 만들지 못하면 오류로 끝나고 기존 PDF 는 그대로 둔다.
set -euo pipefail
dir="$(cd "$(dirname "$0")" && pwd)"
case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) windows=1 ;; *) windows= ;; esac
chrome="${CHROME:-}"
if [ -z "$chrome" ]; then
  for c in \
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" \
    "$(command -v google-chrome || true)" \
    "$(command -v chromium || true)" \
    "$(command -v chromium-browser || true)"; do
    if [ -n "$c" ] && [ -x "$c" ]; then chrome="$c"; break; fi
  done
fi
if [ -z "$chrome" ] && [ -n "$windows" ]; then
  for c in \
    "$(cygpath -u 'C:\Program Files')/Google/Chrome/Application/chrome.exe" \
    "$(cygpath -u 'C:\Program Files (x86)')/Google/Chrome/Application/chrome.exe" \
    "$(cygpath -u 'C:\Program Files')/Microsoft/Edge/Application/msedge.exe" \
    "$(cygpath -u 'C:\Program Files (x86)')/Microsoft/Edge/Application/msedge.exe"; do
    if [ -x "$c" ]; then chrome="$c"; break; fi
  done
fi
if [ -z "$chrome" ]; then echo "오류: Chrome/Edge/Chromium 을 찾지 못함. CHROME=<경로> 로 지정" >&2; exit 1; fi

# 같은 폴더의 임시 파일에 먼저 만들고, PDF 인지 확인한 뒤 제자리로 옮긴다.
tmp="$dir/.alc-overview.$$.pdf"
profile=
trap 'rm -f "$tmp"; if [ -n "$profile" ]; then rm -rf "$profile" 2>/dev/null || true; fi' EXIT
args=(--headless=new --disable-gpu --no-pdf-header-footer)
if [ -n "$windows" ]; then
  # 브라우저는 /c/... 경로를 모른다. 임시 프로필이 없으면 이미 떠 있는 브라우저에 붙어 PDF 없이 끝난다.
  profile="$(mktemp -d)"
  args+=(--no-first-run "--user-data-dir=$(cygpath -m "$profile")" \
    "--print-to-pdf=$(cygpath -m "$tmp")" "file:///$(cygpath -m "$dir/alc-overview.html")")
else
  args+=("--print-to-pdf=$tmp" "file://$dir/alc-overview.html")
fi
status=0
"$chrome" "${args[@]}" 2>/dev/null || status=$?
if [ "$status" -ne 0 ] || [ ! -s "$tmp" ] || [ "$(head -c 5 "$tmp")" != "%PDF-" ]; then
  echo "오류: PDF 를 만들지 못함(브라우저 종료 코드 $status). 기존 PDF 는 그대로 둠: $chrome" >&2
  exit 1
fi
mv -f "$tmp" "$dir/alc-overview.pdf"
echo "만듦: $dir/alc-overview.pdf"
