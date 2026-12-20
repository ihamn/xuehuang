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
export const labelWidth=.064, labelHeight=.028
export function labelArt(g,line){
 g.fillStyle='#fff9ed';g.fillRect(0,0,384,168)
 g.fillStyle='#192943';g.font='bold 59px Arial';g.fillText('# '+line.number,16,62)
 g.font='bold 39px Arial';g.fillText(line.part,274,59)
 g.font='bold 40px Microsoft YaHei';g.fillText(line.name,16,131)
}

export function wrapGeometry(radius=.0393,taper=.10625){
 const arc=labelWidth/radius
 return new T.CylinderGeometry(radius+taper*labelHeight/2,radius-taper*labelHeight/2,labelHeight,40,1,true,-arc/2,arc)
}

// The slot is on the right, clear of the display. The roll bends over the
// employee side of the island (world Z = .90, top Y = 1.045).
const slotX=.078,slotZ=.111,slotY=.208,stickerLift=.0006
// Feed a narrow strip of bare liner ahead of each die-cut label.
const labelGap=.0025,pitch=labelHeight+labelGap
// Feed towards the employee, print side up. Local -Y on the sticker
// follows the stock, local +Z points away from the outside of the roll.
const slope=.26,feedY=-Math.sin(slope),feedZ=Math.cos(slope)
// The opening roll has a short blank leader left from aligning the stock.
const leader=.34
function releaseLiner(root){
 const segments=128,width=labelWidth+.006
 const geo=new T.PlaneGeometry(width,1,1,segments)
 const paper=new T.Mesh(geo,new T.MeshStandardMaterial({
  color:0x569dd7,roughness:.72,side:T.DoubleSide
 }))
 paper.name='Blue release liner'
 paper.position.set(slotX,slotY,slotZ)
 paper.visible=false
 root.add(paper)
 const scrap=paper.clone()
 scrap.geometry=geo.clone()
 scrap.material=paper.material.clone()
 scrap.material.transparent=true; scrap.material.depthWrite=false
 scrap.name='Torn liner'
 root.add(scrap)
 const pos=geo.attributes.position
 let tail=0,change=-Infinity,previous=-1,previousFeed=-1,tornAt=0,settled=false
 const ready=now=>tail>0&&now-change>=310
 return {
  ready,
  reset(length=0){
   change=-Infinity;tail=length;previous=previousFeed=-1
   paper.visible=scrap.visible=false
  },
  tear(now){
   if(!ready(now))return false
   // Copy only the exposed backing. The next printed sticker stays on the roll.
   const a=scrap.geometry.attributes.position
   const from=Math.ceil(segments*previousFeed/(previousFeed+tail+.002))
   for(let i=0;i<a.count;i++)a.copyAt(i,pos,Math.max(from*2+i%2,i))
   a.needsUpdate=true
   scrap.geometry.computeVertexNormals();scrap.geometry.computeBoundingSphere()
   tornAt=now; scrap.visible=true
   tail=0
   return true
  },
  peel(now){
   tail+=pitch
   change=now
  },
  frame(now,feed){
   if(scrap.visible){
    const t=T.MathUtils.clamp((now-tornAt)/390,0,1)
    scrap.position.copy(paper.position)
    scrap.position.z+=.22*t; scrap.position.y+=.055*Math.sin(t*Math.PI)-.24*t*t
    scrap.rotation.z=-.34*t
    scrap.material.opacity=1-T.MathUtils.smoothstep(t,.38,1)
    scrap.visible=t<1
   }
   const age=now-change
   if(settled&&tail===previous&&feed===previousFeed)return
   previous=tail;previousFeed=feed;settled=age>=480
   paper.visible=tail+feed>0
   if(!paper.visible)return
   // Integrate tangent angles at fixed arc length. The roll remembers its
   // curvature at the free end while gravity straightens the hanging section.
   const step=(feed+tail+.002)/segments
   const sway=settled?0:.18*Math.sin(age*.018)*(1-age/480)**2
   let y=0,z=0
   for(let i=0;i<=segments;i++){
    if(i){
     const s=Math.max(0,(i-.5)*step-feed)
     const bend=Math.min(Math.PI,Math.PI/2+slope+Math.max(0,s-.105)/.095)
     const curl=Math.max(0,s-Math.max(.23,tail-.13))
     const angle=bend+curl*(27+55*curl)+sway*T.MathUtils.smoothstep(s,.2,.32)
     y+=step*Math.cos(angle)
     z+=step*Math.sin(angle)
    }
    pos.setXYZ(i*2,-width*.5,y,z)
    pos.setXYZ(i*2+1,width*.5,y,z)
   }
   pos.needsUpdate=true
   geo.computeVertexNormals();geo.computeBoundingSphere()
  }
 }
}

export function printer(scene,paint){
 const root=new T.Group()
 root.name='Thermal printer';root.position.set(.99,1.046,pickupZ-.68)
 root.rotation.y=Math.PI-.13;scene.add(root)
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
 mesh(new T.PlaneGeometry(.39,.39),shade,0,.002,0).rotation.x=-Math.PI/2
 box(0,.018,0,.258,.035,.265,deep,.013)
 box(0,.08,0,.276,.125,.285,ivory,.018)
 box(0,.132,0,.275,.018,.281,ink,.007)
 box(0,.162,-.012,.274,.056,.258,ink,.016)
 box(0,.189,-.046,.246,.007,.156,deep)
 box(0,.193,-.046,.236,.006,.145,rim)
 box(slotX,.196,slotZ-.018,.098,.022,.034,deep)
 box(slotX,.208,slotZ-.015,.099,.009,.017,rim)
 box(slotX,.197,slotZ+.009,.1,.008,.008,gold)
 const led=new T.MeshBasicMaterial({color:0x71e9cc,toneMapped:false})
 box(0,.091,.14,.242,.073,.014,deep,.007)
 const display=paint(()=>{},768,208)
 mesh(new T.PlaneGeometry(.146,.045),flat(display),-.036,.091,.1475)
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
 const liner=releaseLiner(root)
 let audible=true
 function label(o,i=o.count){
  if(!masters.has(o))masters.set(o,[])
  const set=masters.get(o)
  if(!set[i]){
   const line=cupLabel(o,i)
   set[i]=paint(g=>labelArt(g,line),384,168)
   set[i].name='Ticket '+o.number+' '+line.part
  }
  return set[i]
 }
 function remove(strip){
  root.remove(strip)
  for(const child of strip.children){child.geometry.dispose();child.material.dispose()}
 }
 function add(o,time){
  const strip=new T.Group()
  strip.rotation.x=slope-Math.PI/2
  root.add(strip)
  const first=firstPending(o)
  strip.userData={first,time,number:o.number}
  for(let i=first;i<o.items.length;i++){
   const paper=new T.Mesh(new T.PlaneGeometry(labelWidth,labelHeight),flat(label(o,i)))
   strip.add(paper)
  }
  return strip
 }
 // Each order occupies a consecutive length of the same backing. New stock
 // emerging from the slot pushes earlier labels towards its free end.
 function feed(strip,now,offset){
  const {time}=strip.userData
  const progress=Math.min(1,(now-time)/(490*strip.children.length))
  if(strip.userData.offset===offset&&strip.userData.done)return false
  strip.userData.exposed=progress*pitch*strip.children.length
  strip.userData.offset=offset;strip.userData.done=progress===1
  strip.position.set(slotX,slotY+feedY*offset+feedZ*stickerLift,slotZ+feedZ*offset-feedY*stickerLift)
  strip.children.forEach((paper,i)=>{
   const edge=pitch*(progress*strip.children.length-i)-labelGap
   const height=Math.min(labelHeight,Math.max(0,edge))
   paper.visible=height>0
   paper.position.y=-Math.max(0,edge)+height/2
   const {position,uv}=paper.geometry.attributes
   for(let j=0;j<4;j++){
    position.setY(j,(j<2 ? .5 : -.5)*height)
    uv.setY(j,j<2?height/labelHeight:0)
   }
   position.needsUpdate=uv.needsUpdate=true
  })
  return progress<1
 }
 return {
  label,
  position:root.position,
  canTear:liner.ready,
  tear(now){
   if(!liner.tear(now))return false
   if(audible)audio.play(0)
   return true
  },
  start(){if(audible)audio.enable();this.clear();liner.reset(leader)},
  pause(){audio.pause()},
  resume(){if(audible)audio.enable()},
  mute(value){audible=!value;if(value)audio.pause()},
  take(o){
   const paper=stack.get(o)?.children[0]
   return paper?{position:paper.getWorldPosition(new T.Vector3()),rotation:paper.getWorldQuaternion(new T.Quaternion())}:null
  },
  clear(){
   liner.reset()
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
    liner.peel(now)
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
   let feeding=false,exposed=0
   for(let i=papers.length-1;i>=0;i--){
    const strip=papers[i]
    if(feed(strip,now,exposed))feeding=true
    exposed+=strip.userData.exposed
   }
   liner.frame(now,exposed)
   led.color.setHex(feeding&&Math.floor(now/75)%2?0xffb852:0x71e9cc)
  }
 }
}
