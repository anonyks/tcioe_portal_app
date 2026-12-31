# Contributing

## Reporting a bug
Open an issue with the app version (About screen), phone model, Android version and what you did. Blur names, roll numbers, marks and anything else personal in screenshots.

## Sending a change
1. Fork the repository and make a branch.
2. Build with Android Studio and try it on a phone.
3. Write a commit message that says plainly what changed.
4. Open a pull request.

## Ground rules
- The app never handles passwords. Sign-in stays on the college's own pages.
- No trackers, ads or third-party servers.
- Do not commit signing keys, cookies, network captures or real student data.

## Releasing (maintainer)
Raise `versionCode` and `versionName` in `android/app/build.gradle.kts`, add the changes to `CHANGELOG.md`, commit and push, then run `scripts/release.sh`. Back up `~/.tcioe-portal/`: without that key, installed copies cannot be updated.

Before a pull request that touches the page scripts, run `scripts/check.sh`.
