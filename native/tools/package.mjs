import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import luaparse from 'luaparse';
import {loadGiaProto} from '../node_modules/genshin-ts/dist/src/injector/proto.js';
import {loadGiaGraph,getGraphId} from '../node_modules/genshin-ts/dist/src/injector/node_graph.js';
const root=path.resolve(import.meta.dirname,'../..'),pack=path.join(root,'dist/miliastra-v003');
fs.mkdirSync(pack,{recursive:true});
const source=fs.readFileSync(path.join(root,'lua/src/tea_station.lua'),'utf8');
const ast=luaparse.parse(source,{luaVersion:'5.3',ranges:true}),strings=[];
function walk(v){if(!v||typeof v!=='object')return;if(v.type==='StringLiteral'&&/[^\x00-\x7f]/u.test(v.raw))strings.push(v);for(const child of Object.values(v)){if(Array.isArray(child))child.forEach(walk);else if(child&&typeof child==='object')walk(child);}}
walk(ast);
let ascii=source;
for(const literal of strings.sort((a,b)=>b.range[0]-a.range[0])){
 const escaped=literal.raw.replace(/[^\x00-\x7f]/gu,c=>[...Buffer.from(c,'utf8')].map(b=>'\\'+String(b).padStart(3,'0')).join(''));
 ascii=ascii.slice(0,literal.range[0])+escaped+ascii.slice(literal.range[1]);
}
if(/[^\x00-\x7f]/u.test(ascii))throw Error('Unexpected non-ASCII outside Lua string literals');
luaparse.parse(ascii,{luaVersion:'5.3'});
fs.writeFileSync(path.join(pack,'tea-client.lua'),ascii);
const candidate=path.join(pack,'03-tea-logic-UNBOUND.gia');
fs.copyFileSync(path.join(root,'native/dist/graphs/tea.gia'),candidate);
fs.copyFileSync(path.join(root,'native/dist/graphs/tea.json'),path.join(pack,'tea-logic.ir.json'));
const proto=loadGiaProto(),graph=loadGiaGraph(fs.readFileSync(candidate),proto.rootMessage,proto.nodeGraphMessage);
const preflight=JSON.parse(fs.readFileSync(path.join(pack,'level-preflight.json'),'utf8'));
const importDir=path.join(os.homedir(),'AppData/LocalLow/miHoYo/原神/BeyondLocal/Beyond_Local_Export');
fs.mkdirSync(importDir,{recursive:true});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const staged=[];
// Only validated geometry is staged; unresolved signal graph stays in the work pack.
for(const name of ['01-shop-fixed-v003.gia','02-tea-moving-v003.gia']){
 const data=fs.readFileSync(path.join(pack,name)),destination=path.join(importDir,name);
 if(fs.existsSync(destination)&&sha(fs.readFileSync(destination))!==sha(data))fs.copyFileSync(destination,destination+'.'+Date.now()+'.bak');
 fs.writeFileSync(destination,data);if(sha(fs.readFileSync(destination))!==sha(data))throw Error('Staging hash mismatch');
 staged.push({name,sha256:sha(data),bytes:data.length});
}
const report={build:'native-tea-v003',graphCandidateId:getGraphId(graph),graphNodes:graph.nodes?.length,
 graphDecoded:true,clientBytes:Buffer.byteLength(ascii),geometryStaged:staged,
 savedEditorGraphFound:preflight.expectedGraphFound,signalBindingsResolved:false,
 runtimeEntityBindingsResolved:false,nativeInteractionVerified:false,liveSaveModified:false};
fs.writeFileSync(path.join(pack,'integration-status.json'),JSON.stringify(report,null,2));
const files={};for(const name of fs.readdirSync(pack)){const p=path.join(pack,name);if(name==='manifest.json'||!fs.statSync(p).isFile())continue;const b=fs.readFileSync(p);files[name]={bytes:b.length,sha256:sha(b)};}
fs.writeFileSync(path.join(pack,'manifest.json'),JSON.stringify({build:'native-tea-v003',files},null,2));
console.log(JSON.stringify(report,null,2));
