/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // Load pdfjs-dist as an external at runtime instead of bundling it into
    // the server build (it is large and loaded dynamically on upload).
    serverComponentsExternalPackages: ["pdfjs-dist"],
  },
};

export default nextConfig;
