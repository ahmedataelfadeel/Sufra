import path from 'node:path';
import type { NextConfig } from 'next';

// Static export: the whole app is plain files, so it can be hosted anywhere (Vercel, GitHub
// Pages, Netlify). Data and logic are shared with the phone app from ../src/data.
const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: path.join(__dirname, '..') },
  outputFileTracingRoot: path.join(__dirname, '..'),
};

export default config;
