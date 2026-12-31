# Request to campus IT: passkey sign-in in the student app

The portal supports passkeys, but Android only lets an app use a site's passkeys if the site says
it trusts that app. Two changes on the college side are needed.

## 1. Publish this file

At `https://portal.tcioe.edu.np/.well-known/assetlinks.json` (and on the passkey RP ID's host, if
that is a different one, such as `tcioe.edu.np`), served as `application/json` with no redirect:

```json
[
  {
    "relation": [
      "delegate_permission/common.get_login_creds",
      "delegate_permission/common.handle_all_urls"
    ],
    "target": {
      "namespace": "android_app",
      "package_name": "com.anonyks.tcioeportal",
      "sha256_cert_fingerprints": [
        "1B:61:EB:B5:B3:CE:62:2A:DE:A0:74:D3:C9:CF:A5:BD:09:01:B0:95:D6:16:2E:45:69:0A:42:8F:9A:D9:02:2F"
      ]
    }
  }
]
```

## 2. Accept the app as a passkey origin

Add this to the allowed origins in the server's WebAuthn verification:

```
android:apk-key-hash:G2HrtbPOYireoHTTyc-lvQkBsJXWFi5FaQpCj5rZAi8
```

Both values come from the current **debug** signing key. A release build has its own key, so send
that key's values instead once there is one.
