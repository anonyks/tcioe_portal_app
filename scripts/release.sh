#!/bin/sh
# Builds the signed app and publishes it as a GitHub release, which installed apps pick up.
# Needs JAVA_HOME, ANDROID_HOME, gradle, gh and the key in ~/.tcioe-portal.
set -eu
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first."; exit 1; }
[ -f "$HOME/.tcioe-portal/signing.properties" ] || { echo "The signing key is missing."; exit 1; }
version=$(sed -n 's/.*versionName = "\(.*\)"/\1/p' android/app/build.gradle.kts)
notes=$(awk -v v="## $version" '$0 == v {on=1; next} /^## / {on=0} on' CHANGELOG.md)
[ -n "$notes" ] || { echo "CHANGELOG.md has no section for $version."; exit 1; }
(cd android && gradle :app:assembleRelease --console=plain)
cp android/app/build/outputs/apk/release/app-release.apk android/app/build/tcioe-portal.apk
gh release create "v$version" android/app/build/tcioe-portal.apk \
  --repo anonyks/tcioe_portal_app --target "$(git rev-parse HEAD)" \
  --title "TCIOE Portal $version" --notes "$notes"
