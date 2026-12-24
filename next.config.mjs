/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: '/cabinet', has: [{ type: 'query', key: 'tab', value: 'wishlist' }], destination: '/wishlist', permanent: false },
      { source: '/catalog', has: [{ type: 'query', key: 'tab', value: 'saved' }], destination: '/wishlist', permanent: false },
    ];
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
