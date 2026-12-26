const storage = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim()
  .replace(/^\[/, '').replace(/\]\(.*$/, '').replace(/["']/g, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: storage.startsWith('https://') ? [{
      protocol: 'https',
      hostname: new URL(storage).hostname,
      port: '',
      pathname: '/storage/v1/object/public/covers/**',
    }] : [],
  },
  async redirects() {
    return [
      { source: '/cabinet', has: [{ type: 'query', key: 'tab', value: 'wishlist' }], destination: '/wishlist', permanent: false },
      { source: '/catalog', has: [{ type: 'query', key: 'tab', value: 'saved' }], destination: '/wishlist', permanent: false },
    ];
  },
};

export default nextConfig;
