import type { NextConfig } from "next";
const config: NextConfig = {
  agentRules: false,
  serverExternalPackages: ["node:sqlite"],
  poweredByHeader: false,
  outputFileTracingExcludes: { "/*": ["./.env*", "./.data/**/*"] },
};
export default config;
