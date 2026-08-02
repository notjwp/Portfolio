import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev overlay badge sits on top of the composition and lands in every
  // screenshot taken for design review. Compile and runtime errors are still
  // surfaced without it.
  devIndicators: false,
};

export default nextConfig;
