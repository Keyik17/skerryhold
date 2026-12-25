// Bundles the game and writes every page: node build.mjs [--watch]
import * as esbuild from 'esbuild'; import { mkdirSync, copyFileSync, writeFileSync, readFileSync, rmSync, existsSync, cpSync, watch } from 'node:fs'; import { createHash } from 'node:crypto';
const out = 'dist/assets';
async function run() {
  rmSync('dist', { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  const o = { bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none' };
  await Promise.all([esbuild.build({ ...o, splitting: true, entryPoints: { game: 'src/client/main.js', site: 'site/site.js' }, outdir: out, entryNames: '[name]', chunkNames: 'c-[hash]' }), esbuild.build({ ...o, entryPoints: ['src/client/ai-worker.js'], outfile: out + '/worker.js' })]);
  const css = async (name, text) => writeFileSync(`${out}/${name}`, (await esbuild.transform(text, { loader: 'css', minify: true })).code);
  await css('game.css', readFileSync('src/client/game.css', 'utf8') + readFileSync('src/client/lobby.css', 'utf8')); await css('site.css', readFileSync('site/site.css', 'utf8'));
  for (const w of [400, 600, 700]) copyFileSync(`node_modules/@fontsource/cabin/files/cabin-latin-${w}-normal.woff2`, `${out}/cabin-${w}.woff2`); copyFileSync('node_modules/@fontsource/grenze-gotisch/files/grenze-gotisch-latin-700-normal.woff2', `${out}/grenze-700.woff2`);
  if (existsSync('public')) cpSync('public', 'dist', { recursive: true });
  const v = createHash('sha256').update(readFileSync(out + '/game.js')).update(readFileSync(out + '/game.css')).update(readFileSync(out + '/site.css')).update(readFileSync(out + '/worker.js')).update(readFileSync(out + '/site.js')).digest('hex').slice(0, 10), { pages } = await import('./site/pages.mjs?' + Date.now());
  // a picture's address changes when the picture does, so nobody is shown an old one from their cache
  const seen = {}, stamp = t => t.replace(/(\/(?:a|img)\/[\w-]+\.webp|\/og\.jpg)(?=["' )])/g, u => u + (seen[u] ??= existsSync('public' + u) ? '?v=' + createHash('sha256').update(readFileSync('public' + u)).digest('hex').slice(0, 8) : (console.error('missing picture', u), '')));
  for (const [file, text] of Object.entries(pages(readFileSync('src/client/index.html', 'utf8')))) { const p = 'dist/' + file; mkdirSync(p.replace(/\/[^/]*$/, ''), { recursive: true }); writeFileSync(p, file.endsWith('.html') ? stamp(text.replaceAll('__V__', v)) : text.replaceAll('__V__', v)); }
  console.log('built', v, Math.round(readFileSync(out + '/game.js').length / 1024) + ' KB');
}
await run(); if (process.argv.includes('--watch')) { let t; for (const d of ['src', 'site']) watch(d, { recursive: true }, () => { clearTimeout(t); t = setTimeout(() => run().catch(e => console.error(e.message)), 200); }); }
