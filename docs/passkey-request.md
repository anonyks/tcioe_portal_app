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
        "C0:FD:91:F3:61:63:4D:EE:91:AF:8A:DE:8B:BE:10:C8:CC:34:01:48:2F:1E:0F:91:F1:C5:3A:FB:75:9F:2B:51"
      ]
    }
  }
]
```

## 2. Accept the app as a passkey origin

Add this to the allowed origins in the server's WebAuthn verification:

```
android:apk-key-hash:wP2R82FjTe6Rr4rei74QyMw0AUgvHg-R8cU6-3WfK1E
```

Both values come from the app's release signing key.
