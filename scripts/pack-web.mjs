// Packs the Expo web export (dist/) into one self-contained HTML file, so the app can be
// opened from a single link on any phone: JS and fonts inline, no other requests.
// Usage: EXPO_OFFLINE=1 npx expo export -p web && node scripts/pack-web.mjs [out.html]
import fs from 'node:fs';
import path from 'node:path';

const dist = 'dist';
const out = process.argv[2] ?? 'dist-preview/index.html';
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

const scripts = [...html.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)].map((m) => m[1]);
// Images the bundle points at (dish photos) go inline as data URIs, so the page needs no other files.
const MIME = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' };
const inlineAssets = (code) =>
  code.replace(/"(\/assets\/[^"]+\.(webp|png|jpg))"/g, (m, url, ext) => {
    const file = path.join(dist, url);
    return fs.existsSync(file) ? `"data:${MIME[ext]};base64,${fs.readFileSync(file).toString('base64')}"` : m;
  });
const js = scripts.map((src) => inlineAssets(fs.readFileSync(path.join(dist, src)).toString('utf8')).replace(/<\/script/gi, '<\\/script'));

const FONTS = ['Figtree_400Regular', 'Figtree_500Medium', 'Figtree_600SemiBold', 'Figtree_700Bold', 'Figtree_800ExtraBold', 'ReemKufi_700Bold', 'IBMPlexMono_400Regular', 'IBMPlexMono_600SemiBold', 'ArchivoCondensed_800', 'Fraunces_700Bold_Italic'];
const findFont = (name) => {
  if (name === 'ArchivoCondensed_800') return 'assets/fonts/ArchivoCondensed_800.ttf';
  const pkg = name.startsWith('Reem') ? 'reem-kufi' : name.startsWith('IBMPlexMono') ? 'ibm-plex-mono' : name.startsWith('Fraunces') ? 'fraunces' : 'figtree';
  const dir = path.join('node_modules/@expo-google-fonts', pkg, name.replace(/^[A-Za-z]+_/, ''));
  return path.join(dir, `${name}.ttf`);
};
const fontCss = FONTS.map((f) => `@font-face{font-family:"${f}";src:url(data:font/ttf;base64,${fs.readFileSync(findFont(f)).toString('base64')}) format("truetype");font-display:block}`).join('\n');

const head = `<meta name="theme-color" content="#FCFAF6" />
<style>${fontCss}\nbody{background:#FCFAF6}</style>
<script>
window.__SUFRA_INLINE_FONTS = true;
// Expo Router reads the page path. Hosted previews live under their own path, so start at "/".
try { if (location.pathname !== '/') history.replaceState(null, '', '/'); } catch (e) {}
</script>`;

let page = html
  .replace(/<link rel="icon"[^>]*\/>/, '')
  .replace(/<script src="[^"]+"[^>]*><\/script>/g, '')
  .replace('</head>', () => `${head}\n</head>`)
  .replace('</body>', () => `${js.map((s) => `<script>${s}</script>`).join('\n')}\n</body>`);

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, page);
console.log(`${out}: ${(page.length / 1024 / 1024).toFixed(2)} MB`);
