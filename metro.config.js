
const { getDefaultConfig } = require('@react-native/metro-config');

/** @type {import('@react-native/metro-config').MetroConfig} */
module.exports = (async () => {
  const config = await getDefaultConfig(__dirname);

  config.resolver.assetExts = [...config.resolver.assetExts, 'MP4'];
  return config;
})();
