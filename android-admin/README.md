# Sellappa Admin – Android app

This app opens https://sellappasiddhaayurvedichospital.org.lk/admin full-screen on Android, using Chrome as a Trusted Web Activity. All features come from the website: login, slips, Confirm + WhatsApp, and calling patients. Website changes show up in the app without rebuilding the APK.

- **Requirements:** Android 7.0 or newer, with Google Chrome installed (it is on almost every Android phone).
- **Download:** https://sellappasiddhaayurvedichospital.org.lk/downloads/sellappa-admin.apk. The same link is on the admin page as "📱 Android app".
- **Install:** open the downloaded file. If Android asks, allow "Install unknown apps" for Chrome or your file manager.

## ⚠️ Back up the signing key

`release.jks` and `keystore.properties` (the key's password) are **not in git**. Copy both to a safe place, such as a USB drive or private cloud storage.

- Without them, a new version can't be installed over the old one; staff would have to uninstall the app first.
- The website's `/.well-known/assetlinks.json` holds this key's fingerprint. With a different key the app still works, but it shows a browser address bar.

## Rebuild the APK

Only needed if you change the app name, icon or start address:

```
cd C:\Hospital\android-admin
gradlew.bat assembleRelease
copy app\build\outputs\apk\release\app-release.apk ..\HospitalUI\src\downloads\sellappa-admin.apk
```

Raise `versionCode` in `app/build.gradle.kts` before every new release, then push the website so the new APK can be downloaded.
