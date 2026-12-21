/* AshRealm shared platform capabilities. No game-balance logic belongs here. */
(function(root){
  "use strict";
  const ua = navigator.userAgent || "";
  const android = /Android/i.test(ua);
  const native = !!(root.Capacitor && typeof root.Capacitor.isNativePlatform === "function" && root.Capacitor.isNativePlatform());
  const touch = navigator.maxTouchPoints > 0 || "ontouchstart" in root;
  const platform = Object.freeze({android,native,touch,desktop:!android&&!touch});
  root.AshRealmPlatform = platform;
  document.documentElement.dataset.ashrealmPlatform = native ? "android-app" : android ? "android-browser" : "web";
})(window);
