/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@docscanner/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
