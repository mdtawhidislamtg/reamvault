/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@reamvault/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
