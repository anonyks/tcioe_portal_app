<div align="center">

<img src="docs/img/banner.png" alt="TCIOE Portal, an unofficial student app for Android" width="100%">

[![Latest release](https://img.shields.io/github/v/release/anonyks/tcioe_portal_app?label=release)](https://github.com/anonyks/tcioe_portal_app/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/anonyks/tcioe_portal_app/total)](https://github.com/anonyks/tcioe_portal_app/releases)
![Android 8+](https://img.shields.io/badge/Android-8.0%2B-3ddc84)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

**[Download the APK](https://github.com/anonyks/tcioe_portal_app/releases/latest/download/tcioe-portal.apk)** · [Website](https://anonyks.github.io/tcioe_portal_app/) · [Changelog](CHANGELOG.md) · [Privacy](PRIVACY.md)

</div>

The [Thapathali Campus student portal](https://portal.tcioe.edu.np), made to feel like a phone app.

> **Unofficial.** A student project, not made or run by the campus. Sign-in and all student data stay with the college portal; the app changes how it looks and adds tools that live on your phone.

## Screenshots

<table>
<tr>
<td align="center" width="25%"><img src="docs/img/home-dark.jpg" width="180" alt="Home screen"></td>
<td align="center" width="25%"><img src="docs/img/routine.jpg" width="180" alt="Weekly routine"></td>
<td align="center" width="25%"><img src="docs/img/notices.jpg" width="180" alt="Campus notices"></td>
<td align="center" width="25%"><img src="docs/img/menu.jpg" width="180" alt="Side menu"></td>
</tr>
<tr>
<td align="center" valign="top"><b>Home</b><br><sub>Next class, to-do list and the figures you choose</sub></td>
<td align="center" valign="top"><b>Routine</b><br><sub>The week as a list, with today highlighted</sub></td>
<td align="center" valign="top"><b>Notices</b><br><sub>Search and filter public campus notices</sub></td>
<td align="center" valign="top"><b>Side menu</b><br><sub>Every portal page, plus Reminder and App lock</sub></td>
</tr>
</table>

<sub>Names and figures shown are placeholders.</sub>

## Features

**A phone layout for the portal**
- Bottom bar for Home, Routine, Classroom and Notices; alerts and bug report at the top.
- Light and dark mode, smooth page changes, pull to refresh.
- Choose what Home shows, and the name it greets you by.

**Built for a slow connection**
- The last Home screen appears while the app starts.
- Home, Routine, Results, Marks and alerts show their last saved copy while the live page loads.
- Public notices stay readable offline, with search and filters by department and type.

**Tools on your phone**
- A reminder 10 minutes before each class.
- A to-do list with due dates, reminders, repeats, priorities and steps.
- Optional app lock using your fingerprint or screen lock.
- Mail, Drive and Calendar links open in their own apps.

## Install

1. Download [`tcioe-portal.apk`](https://github.com/anonyks/tcioe_portal_app/releases/latest/download/tcioe-portal.apk) on your phone.
2. Open it and allow installs from your browser when Android asks.
3. Sign in on the college's own page.

The app checks this repository for new versions and offers to update. Releases are signed with a key whose SHA-256 fingerprint is:

```
C0:FD:91:F3:61:63:4D:EE:91:AF:8A:DE:8B:BE:10:C8:CC:34:01:48:2F:1E:0F:91:F1:C5:3A:FB:75:9F:2B:51
```

## Known limits

- Passkey sign-in waits on the college adding the app to its site ([what is needed](docs/passkey-request.md)). Use the password and code for now.
- The portal's Campus Single Sign-On does not work at present, and is marked so in the app.
- The app changes the portal's pages on your phone, so a portal redesign can break parts of the layout. [Report it](https://github.com/anonyks/tcioe_portal_app/issues).
- Some phones stop reminders when they force close apps. Opening the app sets them again.

## Build it yourself

Needs JDK 17 or newer and the Android SDK (API 36).

```bash
git clone https://github.com/anonyks/tcioe_portal_app.git
```

Open the `android` folder in Android Studio and press Run. Release builds need your own signing key in `~/.tcioe-portal/signing.properties` (`storeFile`, `password`, `alias`).

| Path | What is there |
| --- | --- |
| `android/app/src/main/java` | The app: web view, reminders, notices, app lock, updates |
| `android/app/src/main/assets` | The layout added to portal pages, the to-do list and the notices screen |
| `docs` | Website and notes for the college IT team |
| `ios` | An early iOS wrapper, not tested and not released |
| `scripts/release.sh` | Builds the signed APK and publishes a release |

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Please report security problems privately, as described in [SECURITY.md](SECURITY.md).

## Credits and licence

Code is under the [MIT licence](LICENSE). Uses AndroidX (Apache 2.0) and icon shapes from Lucide (ISC). The Thapathali Campus name and logo belong to the campus and are not covered by that licence.
