import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 🚨 核心修改 1：关掉纯静态导出，让 Vercel 帮你把 API 跑起来！
  // output: 'export',

  // 🚨 核心修改 2：Vercel 不需要强制加斜杠，关掉它能避免很多 API 路径匹配错误
  // trailingSlash: true,

  // 下面这些可以保留
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true, // 忽略 TS 错误，方便快速部署
  },
  async redirects() {
    return [
      { source: '/timeline', destination: '/articles', permanent: true },
      { source: '/timeline/:path*', destination: '/articles/:path*', permanent: true },
      { source: '/photowall', destination: '/moments', permanent: true },
      { source: '/photowall/:path*', destination: '/moments', permanent: true },
    ];
  },
};

export default nextConfig;
