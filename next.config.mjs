/** @type {import('next').NextConfig} */
const isStatic = process.env.NEXT_PUBLIC_STATIC === "1";

const nextConfig = {
  reactStrictMode: true,
  ...(isStatic && {
    output: "export",
    basePath: "/ledger-simulator",
    assetPrefix: "/ledger-simulator/",
    images: { unoptimized: true },
    trailingSlash: true,
  }),
};
export default nextConfig;
