import {distanceToStation,inReach} from './aisle11.js'
import {Day,recipes} from './day11.js'

const $=id=>document.getElementById(id)
const stamp=t=>[Math.floor(Math.ceil(t)/60),Math.ceil(t)%60].map(n=>String(n).padStart(2,'0')).join(':')
const name=i=>recipes[i][0]
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value}

export function shiftUI(machine,spot,light,showBatch,clock,nav,printer){
 const shell=document.createElement('main')
 shell.id='shift'
 shell.innerHTML=`
 <section id="ledger"><span class="flourish">✧</span> 雪皇的后厨 <em id="period">营业前</em><strong id="timer">05:00</strong>
 <span id="recenter"></span><span id="takings"></span><button id="pause">暂停</button></section>
 <section id="orders"></section>
 <div id="waypoint" hidden></div><div id="notice" role="status"></div>
 <section id="task"><span id="instruction"></span><button id="serve"></button><button id="tearLiner" hidden>E · 撕底纸</button></section>
 <section id="curtain"><article id="card"></article></section>`
 document.body.append(shell)
 document.body.classList.add('working')
 const card=$('card'),curtain=$('curtain'),task=$('task'),serve=$('serve'),panel=$('machine')
 let day,mode='intro',paused=false,previous=clock(),sky=-1,noticeUntil=0,selected=null
 let muted=false
 try{muted=localStorage.getItem('shop11.silentPrinter')==='1'}catch{}
 printer.mute(muted)
 const stations={
  4:[-2.94,'干冰机'],5:[-4.13,'桃柜与切台'],6:[3.7,'滴定台'],8:[1.52,'取餐垫'],
  10:[-3.96,'火麒麟机'],12:[-.28,'03 号四季春'],13:[2.66,'封口机'],14:[1.24,'咖啡机'],15:[-.94,'绿茶与苹果台']
 }
 const firstAction={
  4:'固定杯身',5:'打开蟠桃冷柜',6:'量取果浆',10:'将甜筒对准喷嘴',
  12:'接四季春',13:'放杯并封口',14:'取粉并解锁手柄',15:'接绿茶'
 }
 let callAt=0
 let target=8,priority=null
 const near=i=>inReach(nav.position,stations[i][0],i)
 const turn=i=>nav.turn(stations[i][0],i===8)
 const available=i=>near(i)&&!turn(i)
 const canTear=()=>!paused&&(mode==='route'||mode==='queue')&&printer.canTear(clock())&&nav.facingPrinter(printer.position)
 function tear(){
  if(canTear()&&printer.tear(clock()))render()
 }
 const desk=o=>o?.stage==='brewed'?14:8
 function leave(next){
  mode='route';target=next;panel.hidden=true;nav.exit()
 }
 function enter(){
  mode='make';nav.enter();task.hidden=true
  machine.startStation(target)
 }
 const cards=new Map()
 const skyAt=i=>{if(i!==sky){sky=i;light(i)}}
 function message(value){
  text($('notice'),value);noticeUntil=clock()+2700
 }
 function dialog(body,title,click){
  curtain.hidden=false
  card.innerHTML='<div class="eyebrow">✦　霜 夜 茶 饮　 /　 SHOP 11</div>'+body+'<button id="primary">'+title+'</button>'
  $('primary').onclick=click
  if(!day||paused){
   $('primary').insertAdjacentHTML('beforebegin','<label id="lookSpeed">视角灵敏度<input type="range" min="0.75" max="4" step="0.25"><output></output></label>')
   const slider=$('lookSpeed').querySelector('input'),out=$('lookSpeed').querySelector('output')
   slider.value=nav.sensitivity
   out.value=slider.value+'×'
   slider.oninput=()=>{nav.sensitivity=slider.value;out.value=slider.value+'×'}
   $('primary').insertAdjacentHTML('afterend','<label id="soundOption"><input type="checkbox"> 小票机音效</label>')
   const audio=$('soundOption').querySelector('input')
   audio.checked=!muted
   audio.onchange=()=>{
    muted=!audio.checked;printer.mute(muted)
    try{localStorage.setItem('shop11.silentPrinter',muted?'1':'0')}catch{}
   }
  }
 }
 function intro(){
  showBatch(-1);spot(0);skyAt(0)
  dialog(`<h1>今天，你当班</h1><p>接单贴杯，按提示调饮。封好后放上取餐垫，同单凑齐自动叫号。火麒麟直接交棒。</p>
   <div class="rule"><span>营业 5 分钟</span><span>日租 ¥100</span><span>收尾 45 秒</span></div>
   <p><kbd>WASD</kbd> 走动，移动鼠标环顾。面向工位按 <kbd>F</kbd> 交互，按提示用 <kbd>E</kbd> 操作。<kbd>Esc</kbd> 暂停。</p>
   <p>按小票上的 <kbd>1 / 2 / 3</kbd>，或按 <kbd>C</kbd> 后点小票。在取餐垫前直接接单或换杯，离开前台可预选下一单。</p>`,'开门营业　→',start)
  card.insertAdjacentHTML('beforeend','<a href="?practice">先练习单杯</a>')
 }
 function start(){
  priority=null;nav.capture();nav.start();day=new Day();previous=clock();paused=false;curtain.hidden=true
  printer.start()
  cards.clear();$('orders').replaceChildren();$('notice').textContent='';skyAt(0)
  front();render()
 }
 function front(){
  spot(8);machine.begin({number:'—',name:'待接单',part:''})
  showBatch(-1);mode='queue';selected=null;nav.exit()
 }
 function present(o){
  const items=o.items.slice(0,o.count)
  showBatch.pickup(items,o.number,items.map((_,i)=>printer.label(o,i)))
 }
 function work(o,resume=false,saved=null){
  selected=o
  const i=o.items[o.count]
  const job={name:name(i),number:o.number,part:(o.count+1)+'/'+o.items.length,label:printer.label(o)}
  // Carry an empty labelled cup before docking. No remote activation of the machine.
  const filled=saved===12||saved===13
  spot(filled?recipes[i][1]:resume?14:8)
  machine.begin(job,resume,!saved&&!resume?printer.take(o):null)
  if(filled)machine.restore(saved)
  if(o.count)present(o)
  leave(saved??(resume?13:recipes[i][1]))
 }
 function choose(o){
  if(mode!=='queue'||!o||paused||!available(desk(o)))return
  const resume=o.stage==='brewed',saved=o.resumeAt
  if(!day.start(o))return
  priority=null;delete o.resumeAt
  message(saved?'#'+o.number+' 已取回 · 接着做':'#'+o.number+' 已接单')
  machine.clearStored();showBatch.clearHeld()
  work(o,resume,saved)
  render()
 }
 function canPark(){
  return (mode==='route'&&target!==8)||(mode==='pickup'&&selected.stage==='next')
 }
 function switching(){
  return priority&&day.canStart(priority)&&canPark()
 }
 // The ticket and its shortcut share the same range and facing checks as F.
 function directAction(o){
  if(mode==='queue'&&available(desk(o)))return o.stage==='brewed'?'取咖啡':o.stage==='stored'?'取回续做':'接单'
  if(canPark()&&available(8))return desk(o)===14?'暂存，去取咖啡':'暂存并换单'
  return ''
 }
 function pick(o){
  if(!o||paused||day.finished)return
  if(o===selected){
   message(priority?'已取消优先单':'正在制作 #'+o.number)
   priority=null
  }else if(!day.canStart(o)){
   message(o.stage==='brewing'?'萃取还没结束，完成后可取杯':'咖啡机正在使用中')
  }else if(directAction(o)){
   priority=o
   click()
   return
  }else if(o===priority){
   priority=null;message('已取消优先单')
  }else{
   priority=o
   const hint=mode==='make'?'先完成当前工位':switching()?'回取餐垫按 F 暂存换单':selected?'交付后优先制作':desk(o)===14?'到咖啡机按 F 取杯':'到取餐垫按 F 确认'
   message('已选 #'+o.number+' · '+hint)
  }
  render()
 }
 function exchange(){
  const old=selected,next=priority,empty=mode==='pickup'
  const station=empty?recipes[old.items[old.count]][1]:target
  if(!day.store(next,station))return
  machine.storeCup(old,empty,printer.label(old))
  if(old.count)showBatch.hold(old)
  front()
  if(desk(next)===8)choose(next)
  message('#'+old.number+' 已暂存 · '+(desk(next)===14?'请到咖啡机取杯':'已换至 #'+next.number))
 }
 function defaultOrder(){
  if(priority&&day.canStart(priority))return priority
  const saved=day.queue.find(o=>o.stage==='stored'&&day.canStart(o))
  if(saved)return saved
  const ready=day.queue.find(o=>o.stage==='brewed')
  const waiting=day.queue.find(o=>o.stage==='waiting'&&(!day.brewing||o.items[0]!==3))
  if(waiting&&available(8))return waiting
  return ready??waiting
 }
 function click(){
  if(paused||!day||day.finished)return
  if(mode==='queue')choose(defaultOrder())
  else if(switching()){if(available(8))exchange()}
  else if(mode==='route'&&available(target)){
   if(target!==8)enter()
   else{
    day.place()
    if(selected.items[0]===1)deliver()
    else{
     nav.enter();spot(11);machine.begin({number:selected.number,name:'取餐',part:''})
     present(selected)
     mode='pickup'
     if(selected.stage==='ready')callAt=clock()+900
    }
   }
  }else if(mode==='pickup'&&available(8)&&day.nextCup())work(selected)
  render()
 }
 function deliver(){
  const num=selected.number,amount=day.deliver()
  front()
  message('#'+num+' 已取餐　+¥'+amount+'　·　连单 ×'+day.combo)
  if(day.finished)finish()
 }
 function finish(){
  printer.clear()
  nav.release();nav.enter();mode='report';skyAt(2);task.hidden=true;panel.hidden=true
  $('orders').replaceChildren();$('notice').textContent=''
  spot(1);machine.begin({number:'—',name:'休息',part:''});showBatch(-1)
  const rate=day.served/Math.max(1,day.history.length)
  const rank=day.profit<0?'D':rate>=.95?'S':rate>=.8?'A':rate>=.6?'B':'C'
  dialog(`<h1>打烊小票　${rank}</h1>
   <p>交付 ${day.served} 单 · ${day.cups} 份　流失 ${day.lost} 单　最高连单 ${day.best}</p>
   <div class="bill"><div>营业收入 <strong>¥${day.sales}</strong></div><div>流失扣款 <strong>−¥${day.sales-day.cash}</strong></div>
   <div>当日房租 <strong>−¥100</strong></div><div>净收入 <strong>¥${day.profit}</strong></div></div>
   <p>辛苦了。窗外下雪了，去看看吧。</p>`,'下班看雪　→',()=>{
    mode='walk';curtain.hidden=true;nav.capture();render()
   })
  card.insertAdjacentHTML('beforeend','<button id="again">再上一班</button>')
  $('again').onclick=start
 }
 function pause(){
  if(!day||day.finished)return
  if(!paused){
   machine.up(clock(),true)
   paused=true;nav.release();printer.pause()
   dialog('<h1>休息一下</h1><p>计时、顾客耐心和机器都已暂停。</p>','继续营业',pause)
   card.insertAdjacentHTML('beforeend','<a href="?shift">重新开店</a>')
  }else{paused=false;previous=clock();curtain.hidden=true;nav.capture();printer.resume()}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)pause()})
 function render(){
  shell.dataset.mode=mode; $('waypoint').hidden=true
  $('tearLiner').hidden=true
  machine.clearStored();showBatch.clearHeld()
  if(!day)return
  if(mode==='walk'){
   text($('period'),'已下班');text($('timer'),'雪夜');text($('pause'),'再上一班')
   task.hidden=false;text($('instruction'),'WASD 走动　鼠标环顾　C 光标　滚轮变焦');serve.hidden=false
   serve.disabled=false;text(serve,'回到拱窗');return
  }
  text($('pause'),'暂停')
  text($('recenter'),mode==='make'?'E 操作　1–3 预选下一单　C 光标':'WASD 移动　F 交互　E 操作　1–3 切单　C 光标')
  text($('period'),day.finished?'已打烊':day.closing?'清场 · 耐心冻结':['午班','日暮','晚班'][sky])
  text($('timer'),stamp(day.left));text($('takings'),'¥'+day.cash+'　'+day.cups+' 份　连单 ×'+day.combo)
  if(day.finished)return
  printer.frame(day.queue,clock(),priority??(mode==='queue'?defaultOrder():selected))
  $('tearLiner').hidden=!canTear()
  for(const [o,node] of cards)if(!day.queue.includes(o)){node.remove();cards.delete(o)}
  for(const o of day.queue){
   if(!cards.has(o)){
    const node=document.createElement('button')
    node.innerHTML='<div><kbd></kbd><strong>#'+o.number+'</strong><small></small></div><span>'+o.items.map(name).join('<br>')+'</span><i><u></u></i><b></b>'
    node.onclick=()=>{pick(o);nav.capture()};$('orders').append(node);cards.set(o,node)
   }
   const node=cards.get(o)
   const label={stored:'已暂存',waiting:'待接单',working:'制作 '+(o.count+1)+'/'+o.items.length,next:'待凑单',ready:'待叫号',brewing:'萃取 '+Math.ceil(o.until-day.time)+'s',brewed:'萃取完成'}
   text(node.querySelector('small'),label[o.stage])
   const pickable=day.canStart(o)
   text(node.querySelector('kbd'),String(day.queue.indexOf(o)+1))
   node.disabled=!pickable&&!(o===selected&&priority)
   node.classList.toggle('priority',priority===o)
   const direct=pickable&&directAction(o)
   const hint=direct||(priority===o?'已预选 · 再按取消':pickable?'预选':o.stage==='waiting'?'等待咖啡机':'')
   text(node.querySelector('b'),hint)
   node.classList.toggle('current',day.active===o)
   node.classList.toggle('urgent',o.left/o.max<.25)
   node.querySelector('u').style.width=(100*o.left/o.max).toFixed(1)+'%'
  }
  if(clock()>noticeUntil)text($('notice'),'')
  task.hidden=mode==='make';serve.hidden=false
  if(mode==='make')return
  let info='',button=''
  if(mode==='queue'){
   const o=defaultOrder()
   target=desk(o??day.brewing)
   if(o){
    info='#'+o.number+'　'+o.items.map(name).join(' ＋ ')
    button=o.stage==='stored'?'取回暂存杯':o.stage==='brewed'?'取回咖啡':o.items[0]===1?'接单取筒':'接单贴杯'
   }else if(day.brewing){target=14;info='自动萃取中 · 可先接别单'}
   else info='等待下一位顾客'
  }else if(mode==='route'){
   const fire=selected.items[0]===1
   info='#'+selected.number+'　'+(fire&&target===8?'奥林匹克火炬接力 · 最后一棒':name(selected.items[selected.count]))
   button=firstAction[target]
   if(target===8)button=fire?'交棒出餐':selected.count+1===selected.items.length?'放杯并叫号':'放上取餐垫'
  }else if(mode==='pickup'){
   info='#'+selected.number+'　已备 '+selected.count+'/'+selected.items.length
   if(selected.stage==='next')button='贴杯 · '+name(selected.items[selected.count])
   else info+='　正在叫号'
  }
  const destination=switching()?8:target
  if(switching()){
   info='#'+selected.number+' → #'+priority.number
   button=desk(priority)===14?'暂存当前杯，去取咖啡':'暂存并换单'
  }
  const [x,title]=stations[destination],close=near(destination),direction=turn(destination),ok=close&&!direction
  const distance=distanceToStation(nav.position,x,destination===8)
  const marker=$('waypoint')
  marker.hidden=mode==='pickup'||(!button&&!day.brewing)
  if(!marker.hidden)nav.mark(marker,x,destination===8,title,close,direction,distance)
  text($('instruction'),info)
  serve.hidden=!button;serve.disabled=!ok
  if(button)text(serve,ok?'F · '+button:close?direction+' · 对准'+title:'前往'+title+'　'+distance.toFixed(1)+' m')
 }
 $('pause').onclick=()=>mode==='walk'?start():pause()
 $('tearLiner').onclick=tear
 serve.onclick=()=>mode==='walk'?spot(1):click()
 intro();render()
 return {
  get background(){
   const o=day?.brewing
   if(o)return {number:o.number,label:printer.label(o),elapsed:30+day.time-o.until}
   return null
  },
  get active(){return !paused&&mode!=='intro'&&mode!=='report'},
  unlock(){if(!paused&&mode!=='walk')pause()},
  get paused(){return paused},
  get canMove(){return ['queue','route','walk'].includes(mode)&&!paused},
  get carried(){
   if(mode!=='route')return null
   if(selected.items[0]===1)return target===8?'lit':'cone'
   return target===8?'sealed':target===13||target===12?'filled':'empty'
  },
  get walking(){return mode==='walk'},
  key(e){
   if(e.code==='Escape'){if(!e.repeat)pause();return true}
   if(paused||mode==='report'||mode==='intro')return true
   if(/^(Digit|Numpad)[123]$/.test(e.code)&&mode!=='walk'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey){
    if(!e.repeat)pick(day.queue[Number(e.code.at(-1))-1])
    return true
   }
   if(e.code==='KeyF'){if(!e.repeat&&mode!=='walk')click();return true}
   if(e.code==='KeyE'&&mode!=='make'){if(!e.repeat)tear();return true}
   if(e.code==='KeyR'&&mode!=='walk')return true
   if(mode==='make'&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code))return true
   return false
  },
  frame(now){
   const dt=(now-previous)/1000;previous=now
   if(!day||day.finished||paused)return
   const lost=day.lost
   if(mode==='pickup'&&selected.stage==='ready'&&now>=callAt){
    deliver()
    if(day.finished){render();return}
   }
   day.advance(Math.max(0,dt))
   skyAt(day.time<135?0:day.time<225?1:2)
   if(priority&&!day.canStart(priority))priority=null
   if(day.lost>lost)message('顾客离开了 · 连单中断')
   if(selected?.stage==='lost')front()
   if(day.finished){finish();render();return}
   const stage=machine.stage
   if(mode==='make'){
    if(stage==='brew'&&day.extract()){front();message('咖啡自动萃取 30 秒 · 可先接别单')}
    else if(stage==='sliced')leave(12)
    else if((stage==='full'&&selected.items[selected.count]!==4)||stage==='carry')leave(13)
    else if(stage==='done'||machine.lit)leave(8)
   }
   if(mode!=='make'){panel.hidden=true;$('slip').hidden=true}
   render()
  }
 }

}
