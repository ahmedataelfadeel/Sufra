// Builds the web app into one self-contained HTML file (JS, CSS, fonts inline) for the
// claude.ai demo link. Usage: run `npx next build` first (for Tailwind's CSS), then
// `node demo/build.mjs` from web/. Output: demo/dist/index.html
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const esbuild = require(process.env.ESBUILD || 'esbuild');

const web = path.resolve(import.meta.dirname, '..');
const shims = path.join(web, 'demo/shims');
const res = await esbuild.build({
  entryPoints: [path.join(web, 'demo/entry.tsx')],
  bundle: true, write: false, minify: true, format: 'iife', jsx: 'automatic', target: 'es2020',
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.css': 'empty', '.png': 'dataurl' },
  alias: {
    'next/link': path.join(shims, 'link.tsx'),
    'next/navigation': path.join(shims, 'navigation.ts'),
    'next/dynamic': path.join(shims, 'dynamic.tsx'),
    '@': path.join(web, 'src'),
    '@data': path.resolve(web, '../src/data'),
  },
  nodePaths: [path.join(web, 'node_modules')],
});
let js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// Tailwind CSS from the Next build, with its font URLs swapped for inline data.
const out = path.join(web, 'out');
const chunks = path.join(out, '_next/static/chunks');
let css = fs.readdirSync(chunks).filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(path.join(chunks, f), 'utf8')).join('\n');
css = css.replace(/url\((?:\.\.\/media\/|\/_next\/static\/media\/)([^)]+)\)/g, (_, f) => {
  const file = path.join(out, '_next/static/media', f);
  if (!fs.existsSync(file)) return 'url()';
  const mime = f.endsWith('.woff2') ? 'font/woff2' : 'image/png';
  return `url(data:${mime};base64,${fs.readFileSync(file).toString('base64')})`;
});
// next/font puts the font variables on <html> via generated class names; read them from the export.
const indexHtml = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const htmlClass = (indexHtml.match(/<html[^>]*class="([^"]+)"/) || [])[1] || '';

const html = `<!DOCTYPE html><html lang="en" class="${htmlClass}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sufra demo</title><style>${css}</style></head><body class="bg-paper text-ink antialiased"><div id="root"></div><script>${js}</script></body></html>`;
fs.mkdirSync(path.join(web, 'demo/dist'), { recursive: true });
fs.writeFileSync(path.join(web, 'demo/dist/index.html'), html);
console.log('demo/dist/index.html', (html.length / 1e6).toFixed(2), 'MB');
