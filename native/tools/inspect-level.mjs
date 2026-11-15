// Read-only inspection and snapshot of the user's selected new level.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {parseGilPayloadFields} from '../node_modules/genshin-ts/dist/src/cli/gil_extract_utils.js';
import {loadGiaProto} from '../node_modules/genshin-ts/dist/src/injector/proto.js';
import {buildNodeGraphFieldIndex,isNodeGraphEmptyForInjection} from '../node_modules/genshin-ts/dist/src/injector/node_graph.js';
import {extractSignalsFromParsedGil} from '../node_modules/genshin-ts/dist/src/cli/gil_signals.js';
const root=path.resolve(import.meta.dirname,'../..');
const pack=path.join(root,'dist/miliastra-v003');fs.mkdirSync(pack,{recursive:true});
const level=path.join(os.homedir(),'AppData/LocalLow/miHoYo/原神/BeyondLocal/190800866/Beyond_Local_Save_Level/1073741825/1073741825.gil');
const bytes=fs.readFileSync(level),sha256=crypto.createHash('sha256').update(bytes).digest('hex');
const parsed=parseGilPayloadFields(bytes),proto=loadGiaProto();
const index=buildNodeGraphFieldIndex(parsed.payload,parsed.fields),graphs=[];
for(const [id,rows] of index)for(const {field} of rows){
 const message=proto.nodeGraphMessage.decode(parsed.payload.subarray(field.dataStart,field.dataEnd));
 const obj=proto.nodeGraphMessage.toObject(message,{longs:Number});
 graphs.push({id,name:obj.name,nodes:obj.nodes?.length||0,empty:isNodeGraphEmptyForInjection(obj)});
}
const signalFile=path.join(pack,'level-signals-'+sha256.slice(0,10)+'.ts');
const signals=extractSignalsFromParsedGil({parsed,outPath:signalFile,format:false});
const backupDir=path.join(pack,'backups');fs.mkdirSync(backupDir,{recursive:true});
const backup=path.join(backupDir,'before-tea-'+sha256.slice(0,12)+'.gil');
if(!fs.existsSync(backup))fs.writeFileSync(backup,bytes);
const result={bytes:bytes.length,sha256,modified:fs.statSync(level).mtime.toISOString(),graphs,signals,
  expectedGraphFound:graphs.some(g=>g.name?.trim()==='_GSTS_TeaStation'&&g.empty),saveWritten:false};
fs.writeFileSync(path.join(pack,'level-preflight.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
