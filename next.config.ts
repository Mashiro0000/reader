import type { NextConfig } from "next";
import pkg from "./package.json" with { type: "json" };

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_APP_VERSION: pkg.version }, // shown in the library so people can tell which version they have
  // Plain static files in out/: the same build runs on the web, in the Windows app (Electron) and the Android app (Capacitor).
  output: "export",
  trailingSlash: true, // every page is <path>/index.html, which every file server and app shell understands
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
