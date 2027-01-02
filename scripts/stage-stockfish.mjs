import {mkdir,copyFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const base=resolve('node_modules/stockfish'),dest=resolve('public/stockfish');
await mkdir(dest,{recursive:true});
for(const flavor of ['single','lite-single'])for(const ext of ['js','wasm']){
 const file=`stockfish-19-${flavor}.${ext}`;
 await copyFile(resolve(base,'bin',file),resolve(dest,file));
}
await copyFile(resolve(base,'Copying.txt'),resolve(dest,'COPYING.txt'));
await writeFile(resolve(dest,'SOURCE.txt'),`Stockfish.js 19.0.2, unmodified browser builds, GPL-3.0.
Copyright Stockfish contributors and Stockfish.js contributors.
Corresponding source and build instructions: https://github.com/nmrugg/stockfish.js/tree/v19.0.2
Release: https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2
Upstream: https://github.com/official-stockfish/Stockfish
License: COPYING.txt
`);

// Lite compatibility worker: the stock engine still does all chess evaluation.
// A few browsers have unreliable streaming compilation; retry with an ArrayBuffer.
await writeFile(resolve(dest,'lite-compat.js'),`/* Rookhouse compatibility launcher for unmodified Stockfish.js 19 Lite. */
WebAssembly.instantiateStreaming=async (response,imports)=>WebAssembly.instantiate(await (await response).arrayBuffer(),imports);
importScripts('/stockfish/stockfish-19-lite-single.js');
`);
