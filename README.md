# TCIOE Portal app

Unofficial student project: a mobile wrapper around https://portal.tcioe.edu.np.
The portal handles sign-in and all data; the app only displays it and keeps you signed in between launches.

Android adds a phone layout on top of the portal: a bottom bar, notifications, and the public
campus notices, which stay readable offline. It also keeps offline copies of the home, routine,
results and marks pages (deleted on sign-out) and has an optional fingerprint lock in the side menu.

## iOS

Open `ios/TCIOEPortal.xcodeproj` in Xcode (iOS 17 or later) and press Run.

## Android

Open the `android` folder in Android Studio (Android 8 or later) and press Run.

## Credits

Made by [anonyks](https://github.com/anonyks).
The portal and its data belong to Thapathali Campus, IOE; the emblem belongs to Tribhuvan University.
AndroidX is Apache 2.0; icon shapes are adapted from Lucide (ISC).

[Privacy policy](PRIVACY.md) · [Passkey request for campus IT](docs/passkey-request.md)
