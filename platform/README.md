# AshRealm shared platform layer

- `index.html`: existing shared game runtime and UI (unchanged by this setup).
- `platform/platform.js`: feature detection for Android APK, Android browser and desktop browser.
- `platform/android.css`: reserved for Android-only UI styles, scoped to `html[data-ashrealm-platform="android-app"]`.
- `capacitor.config.json`: Android app points to the deployed Cloudflare Pages game.
- `.github/workflows/android-apk.yml`: builds the debug APK.

## Safe rollout
The platform module is currently opt-in and is **not injected into the live game**. Before adopting it, test it on a staging deployment, then add it to the shared web app. Keep game logic and Supabase schemas shared, and isolate platform-specific controls and layout. Do not duplicate gameplay logic or change the desktop HUD in an Android-specific patch.
