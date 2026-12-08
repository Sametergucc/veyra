import type { NextConfig } from "next";

const config: NextConfig = {
  turbopack: { root: process.cwd() },
  serverExternalPackages: ["@pm-amm/sdk", "@anchor-lang/core", "@velocity-exchange/sdk"],
};
export default config;

