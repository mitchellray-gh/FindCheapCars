import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['@libsql/client', 'libsql'],
  // The SQLite engine is loaded by name at run time, so the build cannot find it by itself.
  outputFileTracingIncludes: { '/api/**': ['../../node_modules/@libsql/linux-x64-gnu/**'] },
};

export default nextConfig;
