/**
 * Two things RealtimeKit's Android library needs in release builds that its own plugin does not add:
 * the full dex classpath, and a file-provider authority that is unique to this app.
 */
const { withGradleProperties, withStringsXml, AndroidConfig } = require("expo/config-plugins");
module.exports = (config) => {
  config = withGradleProperties(config, (c) => {
    const key = "android.useFullClasspathForDexingTransform";
    c.modResults = [...c.modResults.filter((p) => p.key !== key), { type: "property", key, value: "true" }];
    return c;
  });
  return withStringsXml(config, (c) => {
    c.modResults = AndroidConfig.Strings.setStringItem([{ $: { name: "blob_provider_authority", translatable: "false" }, _: `${config.android?.package}.blobs` }], c.modResults);
    return c;
  });
};
