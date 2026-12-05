const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["@prisma/client"],
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
};

export default nextConfig;
