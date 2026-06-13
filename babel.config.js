module.exports = function (api) {
  // Cache keyed on NODE_ENV so the production-only plugin below is applied
  // correctly per environment (api.cache(true) would freeze the dev config).
  api.cache.using(() => process.env.NODE_ENV);

  const plugins = [
    [
      "module-resolver",
      {
        root: ["./"],
        alias: {
          "@": "./src",
        },
        extensions: [
          ".ios.js",
          ".ios.ts",
          ".ios.tsx",
          ".android.js",
          ".android.ts",
          ".android.tsx",
          ".js",
          ".jsx",
          ".ts",
          ".tsx",
          ".json",
        ],
      },
    ],
  ];

  // Strip console.* from production builds only; keep them in dev.
  if (process.env.NODE_ENV === "production") {
    plugins.push("transform-remove-console");
  }

  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins,
  };
};
