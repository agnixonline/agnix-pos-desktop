# Agnix POS — Android app

A Trusted Web Activity (Chrome-powered, full screen) that opens https://pos.agnixglobal.com/app.
Package: `com.agnixglobal.pos` · min Android 7 (API 24).

The signing key (`keys/agnix-pos.keystore` + password) is NOT in this repo. Keep it safe:
every update must be signed with the same key, and its SHA-256 fingerprint is published at
https://pos.agnixglobal.com/.well-known/assetlinks.json (that is what hides the browser bar).

## Build a new version
1. Bump `versionCode` and `versionName` in `twa/app/build.gradle`.
2. Put the keystore at `keys/agnix-pos.keystore`.
3. Build and sign:

       cd twa && ./gradlew assembleRelease
       zipalign -f -p 4 app/build/outputs/apk/release/app-release-unsigned.apk ../out/aligned.apk
       apksigner sign --ks ../keys/agnix-pos.keystore --ks-key-alias agnixpos --out ../out/Agnix-POS.apk ../out/aligned.apk

4. Replace `Agnix-POS.apk` on the `downloads` branch (and update its size in the agnix-pos-blog Worker).
