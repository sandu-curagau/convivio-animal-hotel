import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root=new URL('../',import.meta.url);
const dist=new URL('dist/',root);
const vendor=new URL('vendor/',dist);
const html=new URL('index.html',dist);
await cp(new URL('public/',root),dist,{recursive:true});
await mkdir(vendor,{recursive:true});

await build({
  entryPoints:[fileURLToPath(new URL('scripts/pages-transport.mjs',root))],
  outfile:fileURLToPath(new URL('transport.js',dist)),
  bundle:true,
  platform:'browser',
  format:'esm',
  target:'es2022',
  minify:true,
  legalComments:'eof'
});
for(const [source,destination] of [
  ['sql.js/dist/sql-wasm-browser.wasm','sql-wasm-browser.wasm'],
  ['sql.js/LICENSE','LICENSE-sql.js.txt'],
  ['@noble/hashes/LICENSE','LICENSE-noble-hashes.txt']
]) await cp(new URL('node_modules/'+source,root),new URL(destination,vendor));

const source=await readFile(html,'utf8');
const policy="default-src 'self'; img-src 'self'; style-src 'self'; font-src 'self'; script-src 'self' 'wasm-unsafe-eval'; object-src 'none'; base-uri 'none'; form-action 'self'";
await writeFile(html,source.replace('<head>','<head>\n  <meta http-equiv="Content-Security-Policy" content="'+policy+'">'));
await writeFile(new URL('.nojekyll',dist),'');
