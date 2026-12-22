/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/sintonize", destination: "/sintonia", permanent: true },
    ];
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org",
        port: "",
        pathname: "/**",
      },
    ],
    // TMDB já entrega imagens redimensionadas via CDN gratuita (w342, w500, w780, w1280).
    // Desativar o proxy evita que 100% das imagens consumam bandwidth e créditos de Functions/Image CDN.
    unoptimized: true,
  },
};

export default nextConfig;
