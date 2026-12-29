/** @type {import('next').NextConfig} */
const nextConfig = {
  // Old menu pages: keep links and search results working.
  async redirects() {
    return ['/menu/services', '/menu/drinks'].map(source => ({
      source,
      destination: '/menu',
      permanent: true,
    }))
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'places.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: 'maps.googleapis.com',
      },
    ],
  },
}

export default nextConfig
