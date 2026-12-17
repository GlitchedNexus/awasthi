import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    // TypeScript 7 has no JavaScript API, so let `next build` run `tsc` instead.
    useTypeScriptCli: true,
  },
};

export default nextConfig;
