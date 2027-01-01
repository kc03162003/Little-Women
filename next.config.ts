import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // GitHub Pages serves static files only. Generate an index.html at the
  // artifact root so the project page can load without a server runtime.
  output: 'export',
};

export default nextConfig;
