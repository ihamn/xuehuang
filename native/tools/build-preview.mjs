import {build} from 'esbuild';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'../..');
await build({entryPoints:[path.join(root,'native/src/tea-rules.ts')],
  outfile:path.join(root,'playtest/assets/native-v003/tea-rules.js'),bundle:true,format:'esm',target:'es2022'});
console.log('Shared native/browser tea rules compiled');
