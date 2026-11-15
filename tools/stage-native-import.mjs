// Place only the calibration GIA in the documented shared import directory.
// Never edit a .gil or guess a target account/level.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'dist/miliastra-v001/xuehuang-shop-calibration.gia');
const directory=path.join(os.homedir(),'AppData/LocalLow/miHoYo/原神/BeyondLocal/Beyond_Local_Export');
const destination=path.join(directory,'xuehuang-shop-calibration-v001.gia');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const data=fs.readFileSync(source),sha256=hash(data);
if(fs.existsSync(destination)&&hash(fs.readFileSync(destination))!==sha256){
 const backup=destination+'.'+Date.now()+'.bak';fs.copyFileSync(destination,backup);
}
fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(destination,data);
if(hash(fs.readFileSync(destination))!==sha256)throw Error('Staged GIA checksum mismatch');
const record={source,destination,sha256,bytes:data.length,gameImportVerified:false};
fs.writeFileSync(path.join(root,'dist/miliastra-v001/staging.json'),JSON.stringify(record,null,2));
console.log(JSON.stringify(record,null,2));
