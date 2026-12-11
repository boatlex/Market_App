const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");

const baseConfig = getDefaultConfig(__dirname);
baseConfig.maxWorkers = 2;

// Apply NativeWind FIRST so our resolveRequest wrapper runs after it
const config = withNativeWind(baseConfig, { input: "./global.css" });

// Escape __dirname for Windows regexes so node_modules/**/dist is NOT blocked
const escapedRoot = __dirname.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const existingBlockList = Array.isArray(config.resolver.blockList)
  ? config.resolver.blockList
  : config.resolver.blockList
  ? [config.resolver.blockList]
  : [];

config.resolver.blockList = [
  ...existingBlockList,
  new RegExp(`^${escapedRoot}[\\\\/]\\.git[\\\\/].*`),
  new RegExp(`^${escapedRoot}[\\\\/]\\.expo[\\\\/].*`),
  new RegExp(`^${escapedRoot}[\\\\/]android[\\\\/]build[\\\\/].*`),
  new RegExp(`^${escapedRoot}[\\\\/]ios[\\\\/]build[\\\\/].*`),
  new RegExp(`^${escapedRoot}[\\\\/]dist[\\\\/].*`),
  new RegExp(`^${escapedRoot}[\\\\/]web-build[\\\\/].*`),
];

const shimPath = path.resolve(__dirname, "react-native-web-shim.js");
const webImageViewPath = path.resolve(
  __dirname,
  "components/CrossPlatformImageView.web.tsx"
);
const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    platform === "web" &&
    (moduleName === "react-native-web" ||
      moduleName === "react-native-web/dist/index" ||
      moduleName === "react-native-web/dist/index.js") &&
    context.originModulePath !== shimPath
  ) {
    return {
      filePath: shimPath,
      type: "sourceFile",
    };
  }

  if (
    platform === "web" &&
    moduleName === "react-native-image-viewing" &&
    context.originModulePath !== webImageViewPath
  ) {
    return {
      filePath: webImageViewPath,
      type: "sourceFile",
    };
  }

  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;



// const { getDefaultConfig } = require("expo/metro-config");
// const { withNativeWind } = require("nativewind/metro");
// const path = require("path");

// const baseConfig = getDefaultConfig(__dirname);
// baseConfig.maxWorkers = 2;

// // Apply NativeWind FIRST so our resolveRequest wrapper runs after it
// const config = withNativeWind(baseConfig, { input: "./global.css" });

// const shimPath = path.resolve(__dirname, "react-native-web-shim.js");
// const webImageViewPath = path.resolve(
//   __dirname,
//   "components/CrossPlatformImageView.web.tsx"
// );
// const defaultResolveRequest = config.resolver.resolveRequest;

// config.resolver.resolveRequest = (context, moduleName, platform) => {
//   if (
//     platform === "web" &&
//     (moduleName === "react-native-web" ||
//       moduleName === "react-native-web/dist/index" ||
//       moduleName === "react-native-web/dist/index.js") &&
//     context.originModulePath !== shimPath
//   ) {
//     return {
//       filePath: shimPath,
//       type: "sourceFile",
//     };
//   }

//   if (
//     platform === "web" &&
//     moduleName === "react-native-image-viewing" &&
//     context.originModulePath !== webImageViewPath
//   ) {
//     return {
//       filePath: webImageViewPath,
//       type: "sourceFile",
//     };
//   }

//   if (defaultResolveRequest) {
//     return defaultResolveRequest(context, moduleName, platform);
//   }

//   return context.resolveRequest(context, moduleName, platform);
// };

// module.exports = config;
