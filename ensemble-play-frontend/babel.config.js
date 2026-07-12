module.exports = {
  presets: ["module:@react-native/babel-preset"],
  plugins: [
    [
      "module-resolver",
      {
        root: ["./src"],
        extensions: [".ts", ".tsx", ".js", ".jsx", ".json"],
        alias: {
          "@components": "./src/components",
          "@screens": "./src/screens",
          "@config": "./src/config",
          "@constants": "./src/constants",
          "@navigation": "./src/navigation",
          "@store": "./src/store",
          "@hooks": "./src/hooks",
          "@context": "./src/context",
        },
      },
    ],
    [
      "module:react-native-dotenv",
      {
        moduleName: "@env",
        path: ".env",
      },
    ],
    "react-native-reanimated/plugin",
  ],
};
