#!/usr/bin/env bash
# Build a test APK on the phone without Gradle or an Android SDK.
# It takes an existing Capacitor APK (the "shell"), swaps in the freshly built web app, and signs it.
# Usage: bash scripts/make-apk.sh        (run from the repository root)
set -euo pipefail
REPO=frhq2005-stack/open-chess-hanbit
STORE="${HANBIT_STORE:-$HOME/.hanbit}"; mkdir -p "$STORE"
SHELL_APK="${HANBIT_SHELL:-$STORE/shell.apk}"
KEY="$STORE/test.keystore"
die(){ echo "ERROR: $*" >&2; exit 1; }
[ -f package.json ] && [ -f capacitor.config.ts ] || die "run from the web app's repository root"

missing(){ for t in zip unzip zipalign apksigner keytool node npm; do command -v "$t" >/dev/null || echo -n "$t "; done; }
if [ -n "$(missing)" ]; then
  echo "Installing: $(missing)"
  if [ -n "${TERMUX_VERSION:-}" ] || command -v pkg >/dev/null; then
    pkg install -y zip unzip aapt apksigner openjdk-21 nodejs
  else
    S=""; [ "$(id -u)" = 0 ] || S=sudo
    $S apt-get update && $S apt-get install -y zip unzip zipalign apksigner default-jdk-headless
  fi
fi
[ -z "$(missing)" ] || die "still missing: $(missing)"

# 1. Shell APK (needed once, and again only when native code or Capacitor plugins change)
if [ ! -f "$SHELL_APK" ]; then
  d="$(mktemp -d)"
  id="$(gh run list --repo $REPO --workflow apk-shell.yml --status success --limit 1 --json databaseId --jq '.[0].databaseId' 2>/dev/null || true)"
  if [ -n "$id" ] && [ "$id" != null ]; then gh run download "$id" --repo $REPO -n hanbit-shell -D "$d" || true; fi
  ls "$d"/*.apk >/dev/null 2>&1 || gh release download --repo $REPO --pattern '*.apk' -D "$d" 2>/dev/null || true
  ls "$d"/*.apk >/dev/null 2>&1 || gh release download --repo jupiutrera/open-chess --pattern '*.apk' -D "$d" 2>/dev/null || true
  f="$(ls "$d"/*.apk 2>/dev/null | head -n 1)"
  [ -n "$f" ] || die "no shell APK found. Push branch web/best so 'APK shell' runs, or set HANBIT_SHELL=/path/to/app.apk"
  cp "$f" "$SHELL_APK"
fi
unzip -l "$SHELL_APK" 2>/dev/null | grep -F 'assets/public/index.html' >/dev/null || die "$SHELL_APK is not a Capacitor APK"

# A shell with the real app ID cannot update the installed app (different key). Removing that app erases its data.
if command -v aapt >/dev/null; then
  pkgid="$(aapt dump badging "$SHELL_APK" 2>/dev/null | sed -n "s/^package: name='\([^']*\)'.*/\1/p" || true)"
  case "$pkgid" in
    *.dev|"") ;;
    *) [ "${ALLOW_REAL_ID:-}" = 1 ] || die "shell ID is $pkgid. Installing needs the current app removed, which erases its data. Export a backup first, then rerun with ALLOW_REAL_ID=1." ;;
  esac
fi

# 2. Web build. Type checking is left to CI: it is heavy on a phone.
[ -d node_modules ] || npm ci --no-audit --no-fund
node scripts/copy-engine.mjs
NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=2048}" npx --no-install vite build
[ -f dist/index.html ] || die "web build produced no dist/index.html"

# 3. Swap web files, align, sign
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
cp "$SHELL_APK" "$work/app.apk"
zip -q -d "$work/app.apk" 'assets/public/*' -x 'assets/public/cordova*'
zip -q -d "$work/app.apk" 'META-INF/*.SF' 'META-INF/*.RSA' 'META-INF/*.DSA' 'META-INF/*.EC' 'META-INF/MANIFEST.MF' >/dev/null 2>&1 || true
mkdir -p "$work/stage/assets/public"
cp -R dist/. "$work/stage/assets/public/"
(cd "$work/stage" && zip -q -r "$work/app.apk" assets)
zipalign -p -f 4 "$work/app.apk" "$work/aligned.apk"
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass android -keypass android -alias test -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Hanbit test" >/dev/null 2>&1
out="$STORE/hanbit-test-$(git rev-parse --short HEAD 2>/dev/null || date +%s).apk"
apksigner sign --ks "$KEY" --ks-pass pass:android --key-pass pass:android --ks-key-alias test --out "$out" "$work/aligned.apk"
apksigner verify "$out" || die "signature check failed"
echo "SHA-256: $(sha256sum "$out" | awk '{print $1}')"
echo "RES ENTRIES:"
unzip -l "$out" | grep -E 'res/(mipmap[^/]*/[^[:space:]]+|drawable[^/]*/splash[^[:space:]]*)' || true

for dir in "$HOME/storage/downloads" /sdcard/Download; do
  if [ -d "$dir" ] && cp "$out" "$dir/" 2>/dev/null; then out="$dir/$(basename "$out")"; break; fi
done
echo "APK READY: $out"
echo "Open it from the Downloads folder to install. If Android reports a signature conflict, remove only the .dev test app once."