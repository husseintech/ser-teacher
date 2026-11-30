import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // رفع شعار المدرسة/الدولة (بعد ضغطه في المتصفح) يمر عبر Server Actions.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

export default nextConfig;
