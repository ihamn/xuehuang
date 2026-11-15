// Explicit local-session smoke check: run only against the disposable playtest.
import fs from 'node:fs';
const base='http://127.0.0.1:4178/api/';
async function call(route,data){const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!r.ok)throw Error(await r.text());return r.json();}
let {state:s}=await call('start',{mode:'fast'});
for(let i=0;i<800 && s.afterwork.phase==='business';i++){
  const sl=s.slips[0];if(sl)await call('action',{action:sl.ready?'pack':sl.next.st});
  ({state:s}=await call('tick',{dt:1}));
}
if(s.afterwork.phase!=='settlement'||s.served<1)throw Error('Failed to serve and settle');
const settled={day:s.day,served:s.served,money:s.money,rentPaid:s.rentPaid,rentDebt:s.rentDebt,totalLeft:s.totalLeft};
await call('action',{action:'rest'});
const first=await call('action',{action:'exit'});
await call('action',{action:'cancel'});
const stale=await call('action',{action:'loaded',token:first.result.request});
if(stale.result.ok)throw Error('Stale callback accepted');
const second=await call('action',{action:'exit'});
await call('action',{action:'loaded',token:second.result.request});
for(let i=0;i<30;i++)({state:s}=await call('tick',{dt:1}));
for(const k of ['day','money','rentPaid','rentDebt','totalLeft'])if(s[k]!==settled[k])throw Error('Offshift changed '+k);
await call('action',{action:'return'});
const open=await call('action',{action:'open'});
if(open.state.day!==2||!open.result.ok)throw Error('Next day did not open');
const double=await call('action',{action:'open'});
if(double.result.ok)throw Error('Duplicate open skipped day');
// Leave the view at the next evening for actual browser walking verification.
s=double.state;
for(let i=0;i<800 && s.afterwork.phase==='business';i++){
  const sl=s.slips[0];if(sl)await call('action',{action:sl.ready?'pack':sl.next.st});
  ({state:s}=await call('tick',{dt:1}));
}
const report={date:new Date().toISOString(),http:true,served_first_day:settled.served,offshift_frozen:true,stale_callback_rejected:true,day_two_opened:true,duplicate_open_rejected:true,final_phase:s.afterwork.phase};
fs.mkdirSync(new URL('../preview/',import.meta.url),{recursive:true});
fs.writeFileSync(new URL('../preview/http-smoke.json',import.meta.url),JSON.stringify(report,null,2));
console.log(report);
