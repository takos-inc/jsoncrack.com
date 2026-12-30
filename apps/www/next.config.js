const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
});

/**
 * @type {import('next').NextConfig}
 */
const config = {
  output: "export",
  transpilePackages: ["monaco-editor"],
  reactStrictMode: false,
  productionBrowserSourceMaps: process.env.NEXT_PUBLIC_DISABLE_EXTERNAL_MODE !== "true",
  compiler: {
    styledComponents: true,
  },
  turbopack: {
    resolveAlias: {
      fs: {
        browser: "./shims/empty.ts",
      },
    },
  },
  webpack: (config, { isServer, webpack }) => {
    config.resolve.fallback = { fs: false };
    config.output.webassemblyModuleFilename = "static/wasm/[modulehash].wasm";
    config.experiments = { asyncWebAssembly: true, layers: true };

    if (!isServer) {
      // Monaco's ESM tree includes a separate snapshot of DOMPurify. Use
      // our locked dependency for that import as well as the application.
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(
          /^\.\/dompurify\/dompurify\.js$/,
          require.resolve("dompurify")
        )
      );
      config.output.environment = { ...config.output.environment, asyncFunction: true };
    }

    return config;
  },
};

const configExport = () => {
  if (process.env.ANALYZE === "true") return withBundleAnalyzer(config);
  return config;
};

module.exports = configExport();
