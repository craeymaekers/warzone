// Bundles everything into one self-contained HTML file you can double-click or host anywhere.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const run = async (entry, opts) => (await build({ entryPoints: [entry], bundle: true, write: false, logLevel: 'warning', charset: 'utf8', ...opts })).outputFiles[0].text;
const js = await run('src/main.js', { format: 'iife', target: 'es2021' });
const css = await run('src/styles.css', { loader: { '.woff2': 'dataurl' } });
let html = await readFile('index.html', 'utf8');
html = html
  .replace('<link rel="stylesheet" href="./src/styles.css">', () => `<style>\n${css}</style>`)
  .replace('<script type="module" src="./src/main.js"></script>', () => `<script>\n${js.replaceAll('</script', '<\\/script')}</script>`);
await mkdir('dist', { recursive: true });
await writeFile('dist/bug-warzone.html', html);
console.log(`dist/bug-warzone.html  ${(html.length / 1024).toFixed(0)} KB`);
