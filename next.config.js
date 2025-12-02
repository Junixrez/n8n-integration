/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Disable body parsing for file uploads (formidable handles it)
  api: {
    bodyParser: false,
  },
};

module.exports = nextConfig;
