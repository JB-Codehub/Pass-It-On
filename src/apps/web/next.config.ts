import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  logging: { incomingRequests: false },
  experimental: { authInterrupts: true },
};
export default config;
