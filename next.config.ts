import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better for OneDrive nesting: pin the workspace root to this project
  outputFileTracingRoot: __dirname,
  // pg is a native module — keep it out of the client bundle
  serverExternalPackages: ["pg"],
};

export default nextConfig;
