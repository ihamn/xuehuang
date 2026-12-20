// Shop 11's single-player clock. Durations are real seconds of foreground play.
export const recipes=[
 ['干冰干柠檬水',4,30],['白芝麻火麒麟',10,32],['空杯满杯千溴水',6,44],
 ['现萃速溶咖啡',14,24],['牛顿苹果奶绿',15,34],['蟠桃四季春',5,36]
]
export const hours=300,grace=45,rent=100
export class Day {
 constructor(random=Math.random){
  this.random=random
  this.time=0;this.next=0;this.queue=[];this.history=[]
  this.sequence=[[5],[3],[1],[2],[4,0]]
  this.cash=this.sales=this.combo=this.best=this.lost=this.served=this.cups=0
  this.finished=false;this.active=null;this.brewing=null
  this.arrive()
 }
 get closing(){return this.time>=hours}
 get left(){return Math.max(0,(this.closing?hours+grace:hours)-this.time)}
 arrive(){
  const number=String(32+this.history.length).padStart(3,'0')
  // Opening tickets introduce every station. Keep cones single, delivered straight away.
  const items=this.sequence.shift()??[Math.floor(this.random()*6)]
  const max=38+12*items.length+(items.includes(3)?28:0)
  const order={number,items,at:this.time,max,left:max,stage:'waiting',count:0}
  this.queue.push(order);this.history.push(order)
  const slowdown=1+Math.max(0,(this.time/hours-.65)/.35)*3
  const interval=number==='032'?12:number==='033'?8:(19+this.random()*8)*slowdown
  this.next=this.time+interval
 }
 canStart(o){
  if(!this.queue.includes(o)||!['waiting','brewed','stored'].includes(o.stage))return false
  return !this.brewing||this.brewing===o||o.items[o.count]!==3||o.resumeAt===13
 }
 store(next,station){
  const o=this.active
  if(!o||!this.canStart(next)||!['working','next'].includes(o.stage))return false
  if(![4,5,6,10,12,13,14,15].includes(station))return false
  if(!o.storedOnce){o.left=Math.min(o.max,o.left+10);o.storedOnce=true}
  o.resumeAt=station;o.stage='stored';this.active=null
  return true
 }
 start(o){
  if(this.active||!this.canStart(o))return false
  this.active=o;o.stage='working'
  if(this.brewing===o)this.brewing=null
  return true
 }
 extract(){
  const o=this.active
  if(!o||o.items[o.count]!==3||this.brewing)return false
  o.stage='brewing';o.until=this.time+30;this.brewing=o;this.active=null
  return true
 }
 place(){
  const o=this.active
  if(!o||o.stage!=='working')return
  o.count++;o.left=Math.min(o.max,o.left+5)
  o.stage=o.count===o.items.length?'ready':'next'
 }
 nextCup(){
  if(this.active?.stage!=='next')return false
  this.active.stage='working'
  return true
 }
 deliver(){
  const o=this.active
  if(!o||o.stage!=='ready')return
  this.combo++;this.best=Math.max(this.combo,this.best)
  const tip=Math.min(30,this.combo*2),rush=this.time-o.at<25?12:0
  const earned=o.items.reduce((n,id)=>n+26+Math.floor(recipes[id][2]*.2)+4+tip+rush,0)
  this.sales+=earned;this.cash+=earned;this.served++;this.cups+=o.count
  o.stage='served';this.queue.splice(this.queue.indexOf(o),1);this.active=null
  if(this.closing&&!this.queue.length)this.finish()
  return earned
 }
 finish(){
  if(this.finished)return
  this.finished=true
  for(const o of this.queue)this.leave(o)
  this.queue=[];this.active=this.brewing=null
  this.profit=this.cash-rent
 }
 leave(o){
  if(this.active===o)this.active=null
  if(this.brewing===o)this.brewing=null
  this.lost++;o.stage='lost';this.cash=Math.max(0,this.cash-30);this.combo=0
 }
 advance(seconds){
  if(this.finished)return
  const old=this.time
  this.time+=seconds
  if(this.brewing&&this.time>=this.brewing.until)this.brewing.stage='brewed'
  const drain=Math.max(0,Math.min(hours,this.time)-old)
  for(const o of this.queue){
   o.left-=drain*(['waiting','stored'].includes(o.stage)?.6:o.stage==='ready'?.35:1)
   if(o.left<=0)this.leave(o)
  }
  this.queue=this.queue.filter(o=>o.stage!=='lost')
  if(!this.closing && this.queue.length<3 && this.time>=this.next)this.arrive()
  if(this.closing&&(!this.queue.length||this.left===0))this.finish()
 }
}
