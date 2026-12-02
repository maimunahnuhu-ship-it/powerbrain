import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Connecteur MCP en ligne : la fiche « ressource protégée » (RFC 9728) est attendue à ces adresses standard.
  async rewrites() {
    return [
      { source: "/.well-known/oauth-protected-resource", destination: "/api/oauth-protected-resource" },
      { source: "/.well-known/oauth-protected-resource/mcp", destination: "/api/oauth-protected-resource" },
    ];
  },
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
