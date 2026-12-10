import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better for OneDrive nesting: pin the workspace root to this project
  outputFileTracingRoot: __dirname,
  // @libsql/client is a native module — keep it out of the client bundle
  serverExternalPackages: ["@libsql/client"],
};

export default nextConfig;
