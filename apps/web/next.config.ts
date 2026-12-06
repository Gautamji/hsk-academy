import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@hsk/api", "@hsk/auth", "@hsk/curriculum", "@hsk/db"],
};

export default nextConfig;
