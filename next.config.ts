import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  experimental: process.env.VERCEL
    ? undefined
    : {
        turbopackPluginRuntimeStrategy: 'forceWorkerThreads',
      },
};

export default nextConfig;
