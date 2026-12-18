import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
await build({
  entryPoints:['src/particles-entry.jsx'],
  outdir:'public',
  entryNames:'particles',
  bundle:true,
  minify:true,
  target:['es2022'],
  loader:{'.jsx':'jsx'},
  jsx:'automatic'
});
const jar='public/downloads/Karan-Client-2.1.7-26.2.jar';
const hash=createHash('sha256').update(readFileSync(jar)).digest('hex');
writeFileSync('public/downloads/SHA256SUMS.txt',hash+'  Karan-Client-2.1.7-26.2.jar\n');
console.log('Static site ready. Vercel deploys the license and Cashfree API functions separately.');
