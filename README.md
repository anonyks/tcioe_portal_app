<div align="center">

<img src="docs/img/banner.png" alt="TCIOE Portal, an unofficial student app for Android" width="100%">

[![Latest release](https://img.shields.io/github/v/release/anonyks/tcioe_portal_app?label=release)](https://github.com/anonyks/tcioe_portal_app/releases/latest)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

**[Download the APK](https://github.com/anonyks/tcioe_portal_app/releases/latest/download/tcioe-portal.apk)** · [Website](https://anonyks.github.io/tcioe_portal_app/) · [Changelog](CHANGELOG.md) · [Privacy](PRIVACY.md)

</div>

TCIOE Portal is an Android app for the [Thapathali Campus student portal](https://portal.tcioe.edu.np). It opens the portal in a layout made for phones and adds class reminders, a to-do list and campus notices.

This is a student project. The campus does not make or run it. You sign in on the portal's own page, and your student records stay with the portal.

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

## What the app does

The portal gets a bottom bar for Home, Routine, Classroom and Notices, with alerts and bug reports at the top. You can switch between light and dark mode, pull down to refresh, and choose what Home shows, including the name it greets you by.

The portal can be slow, so the app keeps a copy of Home, Routine, Classroom, Results, Marks and your alerts. It shows that copy while the live page loads, and keeps it on screen when the portal fails or you have no connection. The side menu and bottom bar belong to the app, so they still work then. Public notices can be searched, filtered by department and type, and read without a connection.

New portal alerts pop up as phone notifications, and tapping one opens the list. You can switch this off in the side menu. The app checks about every half hour in the background, except at night or on a low battery, so they can arrive late.

It can remind you 10 minutes before each class, using your own routine. The to-do list has due dates, reminders, repeats, priorities and steps, and stays on your phone. You can also lock the app with your fingerprint or screen lock. Links to Mail, Drive and Calendar open in those apps.

The app has no server, ads or analytics of its own.

## Install

1. Download [`tcioe-portal.apk`](https://github.com/anonyks/tcioe_portal_app/releases/latest/download/tcioe-portal.apk) on your phone.
2. Open it and allow installs from your browser when Android asks.
3. Sign in on the college's own page.

### Updates

You install the APK once. After that the app looks for a newer release when you open it, at most twice a day, and offers to update. Tap Update and confirm when Android asks. The first time, Android also asks you to allow installs from TCIOE. You can check at any moment from About this app in the side menu.

Releases are signed with a key whose SHA-256 fingerprint is:

```
C0:FD:91:F3:61:63:4D:EE:91:AF:8A:DE:8B:BE:10:C8:CC:34:01:48:2F:1E:0F:91:F1:C5:3A:FB:75:9F:2B:51
```

## Known limits

Everything shown comes from the college portal. When a page says a service is unreachable or a request failed, the portal itself is having trouble; the app shows your last saved copy where it has one.

- Passkey sign-in will not work until the college lists this app on its website ([details](docs/passkey-request.md)). Use your password and code.
- Campus Single Sign-On is not working on the portal at present, and the app says so.
- The app restyles the portal's pages, so a change to the portal can break parts of the layout. Please [report it](https://github.com/anonyks/tcioe_portal_app/issues) if you see one.
- Some phones cancel reminders when they force close an app. Opening the app sets them again.

## Build it yourself

Needs JDK 17 or newer and the Android SDK (API 36).

```bash
git clone https://github.com/anonyks/tcioe_portal_app.git
```

Open the `android` folder in Android Studio and press Run. Release builds need your own signing key in `~/.tcioe-portal/signing.properties` (`storeFile`, `password`, `alias`).

| Path | What is there |
| --- | --- |
| `android/app/src/main/java` | The app: web view, reminders, notices, app lock, updates |
| `android/app/src/main/assets` | What is added to portal pages (`portal/`, in order), the to-do list and the notices screen |
| `docs` | Website and notes for the college IT team |
| `ios` | An early iOS wrapper, not tested and not released |
| `scripts/check.sh` | Syntax check of the page scripts |
| `scripts/release.sh` | Builds the signed APK and publishes a release |

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Please report security problems privately, as described in [SECURITY.md](SECURITY.md).

## Credits and licence

Code is under the [MIT licence](LICENSE). Uses AndroidX (Apache 2.0) and icon shapes from Lucide (ISC). Thapathali Campus name and logo belong to the campus and are not covered by that licence.
