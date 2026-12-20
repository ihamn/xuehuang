import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {pickupZ} from './aisle11.js'
import {recipes} from './day11.js'

// One strip per order, one detachable label per cup. Parked cups already have labels.
const firstPending=o=>o.count+Number(o.stage!=='waiting'&&o.stage!=='next')
function cupLabel(o,i){
 return {number:o.number,part:(i+1)+'/'+o.items.length,name:recipes[o.items[i]][0]}
}
export function pendingLabels(o){
 const first=firstPending(o)
 return o.items.slice(first).map((_,i)=>cupLabel(o,first+i))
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

// A single thermal sticker master, shared by the feed, cup, stand and pickup mat.
export const labelWidth=.078, labelHeight=.035
export function labelArt(g,line){
 g.fillStyle='#fffef7';g.fillRect(0,0,780,350)
 g.fillStyle='#121921';g.font='bold 124px Arial'
 g.fillText('#'+line.number,31,124,305)
 g.font='bold 69px Microsoft YaHei';g.fillText(line.name,342,83,411)
 g.font='bold 61px Arial';g.fillText(line.part,344,150)
 g.font='36px Microsoft YaHei';g.fillText('霜夜茶饮',584,144)
 // Decorative thermal bars, keyed by order and cup sequence.
 const digits=line.number+line.part[0]
 for(let j=0,x=40;x<728;j++){
  const digit=Number(digits[j%4])
  const width=6*(1+(digit+j*7+Math.floor(j/4))%3)
  g.fillRect(x,171,width,117);x+=width+6*(1+(digit+j)%2)
 }
 g.font='bold 41px Consolas';g.textAlign='center'
 g.fillText('0 0   '+line.number.split('').join(' ')+'   0 '+line.part[0],390,332)
}

export function wrapGeometry(radius=.0393,taper=.10625){
 const arc=labelWidth/radius
 return new T.CylinderGeometry(radius+taper*labelHeight/2,radius-taper*labelHeight/2,labelHeight,40,1,true,-arc/2,arc)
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
 box(0,.19,.068,.118,.012,.038,deep)
 box(0,.195,.047,.119,.009,.007,rim)
 box(0,.197,.088,.12,.008,.008,gold)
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
 const audio=sound(),stack=new Map(),masters=new Map()
 let audible=true
 function label(o,i=o.count){
  if(!masters.has(o))masters.set(o,[])
  const set=masters.get(o)
  if(!set[i]){
   const line=cupLabel(o,i)
   set[i]=paint(g=>labelArt(g,line),780,350)
   set[i].name='Ticket '+o.number+' '+line.part
  }
  return set[i]
 }
 function remove(strip){
  root.remove(strip)
  for(const child of strip.children){child.geometry.dispose();child.material.dispose()}
 }
 const pitch=labelHeight
 function add(o,time){
  const strip=new T.Group()
  strip.position.set(0,.198,.067);root.add(strip)
  const first=firstPending(o)
  strip.userData={first,time,number:o.number}
  for(let i=first;i<o.items.length;i++){
   const paper=new T.Mesh(new T.PlaneGeometry(labelWidth,labelHeight),flat(label(o,i)))
   paper.material.side=T.DoubleSide;strip.add(paper)
  }
  return strip
 }
 // Expose the leading edge without scaling the printed content.
 function feed(strip,now,index){
  const {time}=strip.userData
  const progress=Math.min(1,(now-time)/(490*strip.children.length))
  if(strip.userData.index===index&&strip.userData.done)return false
  strip.userData.index=index;strip.userData.done=progress===1
  strip.rotation.z=.14*index;strip.position.x=-.012*index
  strip.position.z=.067-index*.006
  strip.children.forEach((paper,i)=>{
   const edge=pitch*(progress*strip.children.length-i)
   const height=Math.min(labelHeight,Math.max(0,edge))
   paper.visible=height>0
   paper.position.y=.002+edge-height/2
   const {position,uv}=paper.geometry.attributes
   for(let j=0;j<4;j++){
    position.setY(j,(j<2 ? .5 : -.5)*height)
    uv.setY(j,j<2?1:1-height/labelHeight)
   }
   position.needsUpdate=uv.needsUpdate=true
  })
  return progress<1
 }
 return {
  label,
  start(){if(audible)audio.enable();this.clear()},
  pause(){audio.pause()},
  resume(){if(audible)audio.enable()},
  mute(value){audible=!value;if(value)audio.pause()},
  take(o){
   const paper=stack.get(o)?.children[0]
   return paper?{position:paper.getWorldPosition(new T.Vector3()),rotation:paper.getWorldQuaternion(new T.Quaternion())}:null
  },
  clear(){
   for(const strip of stack.values())remove(strip)
   for(const set of masters.values())set.forEach(map=>map.dispose())
   masters.clear();stack.clear();screen('----');led.color.setHex(0x71e9cc)
  },
  frame(queue,now,preferred){
   for(const [o,set] of masters)if(!queue.includes(o)){
    set.forEach(map=>map.dispose());masters.delete(o)
   }
   for(const [o,strip] of stack){
    if(queue.includes(o)&&firstPending(o)===strip.userData.first)continue
    remove(strip);stack.delete(o)
    if(!queue.includes(o))continue
    if(firstPending(o)<o.items.length)stack.set(o,add(o,now-1000))
    if(audible)audio.play(0)
   }
   for(const o of queue){
    if(stack.has(o)||firstPending(o)>=o.items.length)continue
    const strip=add(o,now)
    stack.set(o,strip);if(audible)audio.play(strip.children.length)
   }
   const papers=queue.map(o=>stack.get(o)).filter(Boolean)
   const top=stack.get(preferred)
   if(top)papers.unshift(...papers.splice(papers.indexOf(top),1))
   screen(papers.length?'#'+papers[0].userData.number:'----')
   let feeding=false
   papers.forEach((strip,i)=>{if(feed(strip,now,i))feeding=true})
   led.color.setHex(feeding&&Math.floor(now/75)%2?0xffb852:0x71e9cc)
  }
 }
}
