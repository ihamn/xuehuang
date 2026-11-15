// Stage v002 as a separate asset, preserving the imported v001 and all .gil files.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
const root=path.resolve(import.meta.dirname,'..');
const pack=path.join(root,'dist/miliastra-v002');
const source=path.join(pack,'xuehuang-shop-detail-v002.gia');
const directory=path.join(os.homedir(),'AppData/LocalLow/miHoYo/原神/BeyondLocal/Beyond_Local_Export');
const destination=path.join(directory,path.basename(source));
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const data=fs.readFileSync(source),sha256=hash(data);
const validation=JSON.parse(fs.readFileSync(path.join(pack,'native-validation.json'),'utf8'));
if(validation.sha256!==sha256||validation.checks.worldTransforms!=='passed'||validation.checks.coordinateConversion!=='passed')throw Error('Generated asset has no matching successful validation');
fs.mkdirSync(directory,{recursive:true});
if(fs.existsSync(destination)&&hash(fs.readFileSync(destination))!==sha256)fs.copyFileSync(destination,destination+'.'+Date.now()+'.bak');
fs.writeFileSync(destination,data);
if(hash(fs.readFileSync(destination))!==sha256)throw Error('Staged asset checksum mismatch');
const record={source,destination,sha256,bytes:data.length,nativeEditorAccepted:false,gameSaveModified:false};
fs.writeFileSync(path.join(pack,'staging.json'),JSON.stringify(record,null,2));
const files={};
for(const name of fs.readdirSync(pack)){
 if(name==='manifest.json'||!fs.statSync(path.join(pack,name)).isFile())continue;
 const contents=fs.readFileSync(path.join(pack,name));files[name]={bytes:contents.length,sha256:hash(contents)};
}
fs.writeFileSync(path.join(pack,'manifest.json'),JSON.stringify({build:'native-equipment-detail-v002',files},null,2));
console.log(JSON.stringify(record,null,2));
