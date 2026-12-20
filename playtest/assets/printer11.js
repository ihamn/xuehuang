import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {pickupZ} from './aisle11.js'
import {recipes} from './day11.js'

// One strip per order, one detachable label per cup. Parked cups already have labels.
const firstPending=o=>o.count+Number(o.stage!=='waiting'&&o.stage!=='next')
export function pendingLabels(o){
 const first=firstPending(o)
 return o.items.slice(first).map((id,i)=>({
  number:o.number,part:(first+i+1)+'/'+o.items.length,name:recipes[id][0]
 }))
}

function sound(){
 let ctx
 return {
  enable(){
   try{
    ctx??=new AudioContext()
    ctx.resume().catch(()=>{})
   }catch{} // A silent printer still feeds paper.
  },
  pause(){ctx?.suspend().catch(()=>{})},
  play(cups){
   if(!ctx||ctx.state==='closed')return
   const rate=ctx.sampleRate,seconds=cups ? .49*cups+.07 : .13
   const data=ctx.createBuffer(1,Math.ceil(rate*seconds),rate)
   const samples=data.getChannelData(0)
   let previous=0
   for(let i=0;i<samples.length;i++){
    const t=i/rate,u=t%.49,noise=Math.random()*2-1
    const grit=noise-previous;previous=noise
    const motor=.038*Math.sin(2*Math.PI*(225*u+7*Math.sin(6*u)))+.018*grit
    const feed=motor*(.55+.45*Math.sin(2*Math.PI*83*u))*T.MathUtils.smoothstep(u,0,.03)*(1-T.MathUtils.smoothstep(u,.31,.42))
    const tap=t-seconds+.065
    samples[i]=(cups?feed:.068*grit*(1-t/seconds))+(tap>0 ? .095*Math.exp(-tap*82)*(noise+Math.sin(2700*tap)) : 0)
   }
   const src=ctx.createBufferSource()
   src.buffer=data;src.connect(ctx.destination);src.start()
  }
 }
}

function printStrip(g,labels){
 for(const [i,line] of labels.entries()){
  g.save();g.translate(0,i*640)
  g.fillStyle='#fffcf2';g.fillRect(0,0,512,640)
  g.fillStyle='#172f42';g.font='bold 34px Microsoft YaHei';g.fillText('霜 夜 茶 饮',30,58)
  g.font='28px Consolas';g.textAlign='right';g.fillText('TAKE AWAY',480,56)
  g.fillRect(28,80,456,4)
  g.textAlign='left';g.font='bold 142px Arial';g.fillText('#'+line.number,22,226)
  g.font='bold 48px Arial';g.textAlign='right';g.fillText(line.part,482,224)
  g.textAlign='left';g.font='bold 56px Microsoft YaHei';g.fillText(line.name,27,324,462)
  g.font='34px Microsoft YaHei';g.fillText(line.name==='白芝麻火麒麟'?'甜筒  /  交棒':'外带  /  封口',30,390)
  g.fillRect(28,425,456,4)
  const digits=line.number+line.part[0]
  for(let j=0,x=35;x<471;j++){
   const width=3+3*((Number(digits[j%4])+j*7)%4)
   g.fillRect(x,465,width,80);x+=width+4+j%3
  }
  for(let x=0;x<512;x+=22)g.fillRect(x,619,11,2)
  const shade=g.createLinearGradient(0,0,0,640)
  shade.addColorStop(0,'#fffbef00');shade.addColorStop(.65,'#5a719610');shade.addColorStop(1,'#24334c49')
  g.fillStyle=shade;g.fillRect(0,0,512,640);g.restore()
 }
}

export function printer(scene,paint){
 const root=new T.Group()
 root.name='Thermal printer';root.position.set(.827,1.046,pickupZ-.37)
 root.rotation.y=Math.PI-.47;scene.add(root)
 const mat=(color,metalness=.1,roughness=.53)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const ink=mat(0x132c40),deep=mat(0x091823),rim=mat(0xb2c7d1,.68,.32),ivory=mat(0xe2e7e6,.27),gold=mat(0xdfaf6e,.66,.35)
 const mesh=(geo,m,x,y,z)=>{
  const o=new T.Mesh(geo,m);root.add(o);o.position.set(x,y,z);return o
 }
 const box=(x,y,z,w,h,d,m,r=.003)=>{
  const o=mesh(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
  o.castShadow=o.receiveShadow=true;return o
 }
 const flat=map=>new T.MeshBasicMaterial({map,toneMapped:false})
 const shade=flat(paint(g=>{
  const a=g.createRadialGradient(64,64,26,64,64,64)
  a.addColorStop(0,'#081426b0');a.addColorStop(1,'#08142600')
  g.fillStyle=a;g.fillRect(0,0,128,128)
 },128,128))
 shade.transparent=true;shade.depthWrite=false
 mesh(new T.PlaneGeometry(.48,.48),shade,0,.002,0).rotation.x=-Math.PI/2
 box(0,.018,0,.258,.035,.265,deep,.013)
 box(0,.08,0,.276,.125,.285,ivory,.018)
 box(0,.132,0,.275,.018,.281,ink,.007)
 box(0,.162,-.012,.274,.056,.258,ink,.016)
 box(0,.189,-.046,.246,.007,.156,deep)
 box(0,.193,-.046,.236,.006,.145,rim)
 box(0,.19,.068,.211,.012,.038,deep)
 box(0,.195,.047,.209,.009,.007,rim)
 box(0,.197,.088,.21,.008,.008,gold)
 const led=new T.MeshBasicMaterial({color:0x71e9cc,toneMapped:false})
 box(0,.091,.14,.242,.073,.014,deep,.007)
 const display=paint(()=>{},768,208)
 mesh(new T.PlaneGeometry(.18,.052),flat(display),-.019,.091,.1475)
 box(.095,.091,.149,.03,.043,.008,rim)
 box(.095,.096,.154,.018,.008,.003,led)
 for(const side of [-1,1]){
  box(.138*side,.115,.064,.006,.032,.062,ink)
  for(let j=0;j<6;j++)box(.138*side,.071,-.1+j*.012,.002,.029,.005,deep)
 }
 let shown=''
 function screen(code){
  if(shown===code)return
  shown=code
  const g=display.image.getContext('2d')
  g.fillStyle='#071c29';g.fillRect(0,0,768,208)
  g.fillStyle='#8cfce6';g.font='bold 158px Consolas';g.fillText(code,12,155)
  g.fillStyle='#d3e3ee';g.font='bold 55px Microsoft YaHei'
  g.fillText('小票机',545,92);g.font='40px Consolas';g.fillText('POS 01',545,151)
  display.needsUpdate=true
 }
 screen('----')
 const audio=sound(),stack=new Map()
 let audible=true
 function remove(strip){
  root.remove(strip);strip.geometry.dispose();strip.material.map.dispose();strip.material.dispose()
 }
 function add(labels,time){
  const geo=new T.PlaneGeometry(.16,.2,1,32)
  const m=flat(paint(g=>printStrip(g,labels),512,640*labels.length))
  m.side=T.DoubleSide
  const strip=mesh(geo,m,0,.198,.067)
  strip.frustumCulled=false
  strip.userData={labels,time}
  return strip
 }
 // Feed the leading edge first. Only reveal the printed part of the UV strip.
 function bend(strip,now,index){
  const {labels,time}=strip.userData
  const age=now-time
  const progress=Math.min(1,age/(490*labels.length))
  if(strip.userData.index===index&&strip.userData.done)return false
  strip.userData.index=index
  strip.userData.done=progress===1
  const length=.193*labels.length*progress
  const {position,uv}=strip.geometry.attributes
  strip.rotation.z=.20*index
  strip.position.z=.067-index*.006
  for(let j=0;j<position.count;j+=2){
   const u=j/(position.count-2),s=(1-u)*length
   const curve=labels.length===1?3:1.75,theta=s*curve
   const y=Math.sin(theta)/curve
   const z=(1-Math.cos(theta))/curve+.012*s*Math.sin(14*age/1000)*(1-progress)
   for(const i of [j,j+1]){
    position.setY(i,y);position.setZ(i,z);uv.setY(i,1-u*progress)
   }
  }
  position.needsUpdate=uv.needsUpdate=true
  return progress<1
 }
 return {
  start(){if(audible)audio.enable();this.clear()},
  pause(){audio.pause()},
  resume(){if(audible)audio.enable()},
  mute(value){audible=!value;if(value)audio.pause()},
  take(o){
   const strip=stack.get(o)
   if(!strip)return null
   return strip.localToWorld(new T.Vector3(0,.09,.015))
  },
  clear(){
   for(const o of stack.values())remove(o)
   stack.clear();screen('----');led.color.setHex(0x71e9cc)
  },
  frame(queue,now,preferred){
   for(const [o,strip] of stack){
    if(queue.includes(o)&&o.items.length-firstPending(o)===strip.userData.labels.length)continue
    remove(strip);stack.delete(o)
    if(!queue.includes(o))continue
    const left=pendingLabels(o)
    if(left.length)stack.set(o,add(left,now-1000))
    if(audible)audio.play(0)
   }
   for(const o of queue){
    if(stack.has(o)||firstPending(o)>=o.items.length)continue
    const labels=pendingLabels(o)
    if(!labels.length)continue
    stack.set(o,add(labels,now));if(audible)audio.play(labels.length)
   }
   const papers=queue.map(o=>stack.get(o)).filter(Boolean)
   const top=stack.get(preferred)
   if(top)papers.unshift(...papers.splice(papers.indexOf(top),1))
   screen(papers.length?'#'+papers[0].userData.labels[0].number:'----')
   let feeding=false
   papers.forEach((strip,i)=>{if(bend(strip,now,i))feeding=true})
   led.color.setHex(feeding&&Math.floor(now/75)%2?0xffb852:0x71e9cc)
  }
 }
}
