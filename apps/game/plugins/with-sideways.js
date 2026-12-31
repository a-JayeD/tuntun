/** Landscape, whichever way round the phone is held. Expo's own setting allows only one of the two. */
const { withAndroidManifest, AndroidConfig } = require("expo/config-plugins");
module.exports = (config) => withAndroidManifest(config, (c) => {
  AndroidConfig.Manifest.getMainActivityOrThrow(c.modResults).$["android:screenOrientation"] = "sensorLandscape";
  return c;
});
