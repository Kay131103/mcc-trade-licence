import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better for OneDrive nesting: pin the workspace root to this project
  outputFileTracingRoot: __dirname,
  // sql.js is a native-ish module — keep it out of the client bundle
  serverExternalPackages: ["sql.js"],
};

export default nextConfig;
