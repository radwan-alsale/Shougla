/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  async redirects() {
    return [
      { source: '/professional/offers/:id', destination: '/my-offers', permanent: false },
      { source: '/professional/requests/:id', destination: '/requests/:id', permanent: false },
    ];
  },
};

module.exports = nextConfig;
