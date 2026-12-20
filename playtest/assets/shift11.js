import {Day,recipes} from './day11.js'

const $=id=>document.getElementById(id)
const stamp=t=>[Math.floor(Math.ceil(t)/60),Math.ceil(t)%60].map(n=>String(n).padStart(2,'0')).join(':')
const name=i=>recipes[i][0]
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value}

export function shiftUI(machine,spot,light,showBatch,clock,returnToWork){
 const shell=document.createElement('main')
 shell.id='shift'
 shell.innerHTML=`
 <section id="ledger"><span class="flourish">✧</span> 雪皇的后厨 <em id="period">营业前</em><strong id="timer">05:00</strong>
 <button id="recenter">WASD 走动 · R 看工位</button><span id="takings"></span><button id="pause">暂停</button></section>
 <section id="orders"></section>
 <div id="notice" role="status"></div>
 <section id="task"><span id="instruction"></span><button id="serve"></button></section>
 <section id="curtain"><article id="card"></article></section>`
 document.body.append(shell)
 document.body.classList.add('working')
 const card=$('card'),curtain=$('curtain'),task=$('task'),serve=$('serve'),panel=$('machine')
 let day,mode='intro',paused=false,previous=clock(),sky=-1,noticeUntil=0,selected=null
 $('recenter').onclick=returnToWork
 const cards=new Map()
 const skyAt=i=>{if(i!==sky){sky=i;light(i)}}
 function message(value){
  text($('notice'),value);noticeUntil=clock()+2700
 }
 function dialog(body,title,click){
  curtain.hidden=false
  card.innerHTML='<div class="eyebrow">✦　霜 夜 茶 饮　 /　 SHOP 11</div>'+body+'<button id="primary">'+title+'</button>'
  $('primary').onclick=click
 }
 function intro(){
  showBatch(-1);spot(0);skyAt(0)
  dialog(`<h1>今天，你当班</h1><p>接单贴杯，按提示调饮。封好后移到取餐垫，同单凑齐再叫号。火麒麟直接交棒。</p>
   <div class="rule"><span>营业 5 分钟</span><span>日租 ¥100</span><span>收尾 45 秒</span></div>
   <p>按 <kbd>E</kbd> 或点金色按钮操作。萃取时可先做下一单。<kbd>WASD</kbd> 走动，拖动环顾，<kbd>R</kbd> 回到当前工位。<kbd>Esc</kbd> 暂停。</p>`,'开门营业　→',start)
  card.insertAdjacentHTML('beforeend','<a href="?practice">先练习单杯</a>')
 }
 function start(){
  returnToWork();day=new Day();previous=clock();paused=false;curtain.hidden=true
  cards.clear();$('orders').replaceChildren();$('notice').textContent='';skyAt(0)
  front();render()
 }
 function front(){
  spot(8);machine.begin({number:'—',name:'待接单',part:''})
  showBatch(-1);mode='queue';selected=null
 }
 function work(o,resume=false){
  selected=o;mode='make'
  const i=o.items[o.count]
  spot(recipes[i][1])
  machine.begin({name:name(i),number:o.number,part:(o.count+1)+'/'+o.items.length},resume)
  task.hidden=true
 }
 function choose(o){
  if(mode!=='queue'||!o||paused)return
  const resume=o.stage==='brewed'
  if(!day.start(o))return
  work(o,resume)
 }
 function place(){
  const o=day.active
  day.place()
  if(o.items[0]!==1){
   spot(8);machine.begin({number:o.number,name:'取餐',part:''})
   showBatch.pickup(o.items.slice(0,o.count),o.number)
  }
  mode='pickup'
 }
 function defaultOrder(){
  return day.queue.find(o=>o.stage==='brewed')??day.queue.find(o=>o.stage==='waiting'&&(!day.brewing||o.items[0]!==3))
 }
 function click(){
  if(paused||!day||day.finished)return
  if(mode==='queue')choose(defaultOrder())
  else if(mode==='park'){
   front()
  }else if(mode==='place')place()
  else if(mode==='pickup'){
   const o=day.active
   if(day.nextCup())work(o)
   else {
    const amount=day.deliver()
    front()
    message('#'+o.number+' 已取餐　+¥'+amount+'　·　连单 ×'+day.combo)
    if(day.finished)finish()
   }
  }
  render()
 }
 function finish(){
  returnToWork();mode='report';skyAt(2);task.hidden=true;panel.hidden=true
  $('orders').replaceChildren();$('notice').textContent=''
  spot(1);machine.begin({number:'—',name:'休息',part:''});showBatch(-1)
  const rate=day.served/Math.max(1,day.history.length)
  const rank=day.profit<0?'D':rate>=.95?'S':rate>=.8?'A':rate>=.6?'B':'C'
  dialog(`<h1>打烊小票　${rank}</h1>
   <p>交付 ${day.served} 单 · ${day.cups} 份　流失 ${day.lost} 单　最高连单 ${day.best}</p>
   <div class="bill"><div>营业收入 <strong>¥${day.sales}</strong></div><div>流失扣款 <strong>−¥${day.sales-day.cash}</strong></div>
   <div>当日房租 <strong>−¥100</strong></div><div>净收入 <strong>¥${day.profit}</strong></div></div>
   <p>辛苦了。窗外下雪了，去看看吧。</p>`,'下班看雪　→',()=>{
    mode='walk';curtain.hidden=true;render()
   })
  card.insertAdjacentHTML('beforeend','<button id="again">再上一班</button>')
  $('again').onclick=start
 }
 function pause(){
  if(!day||day.finished)return
  if(!paused){
   machine.up(clock(),true)
   paused=true
   dialog('<h1>休息一下</h1><p>计时、顾客耐心和机器都已暂停。</p>','继续营业',pause)
   card.insertAdjacentHTML('beforeend','<a href="?shift">重新开店</a>')
  }else{paused=false;previous=clock();curtain.hidden=true}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)pause()})
 function render(){
  shell.dataset.mode=mode
  if(!day)return
  if(mode==='walk'){
   text($('period'),'已下班');text($('timer'),'雪夜');text($('pause'),'再上一班')
   task.hidden=false;text($('instruction'),'WASD 走动　拖动环顾　滚轮变焦');serve.hidden=false
   text(serve,'回到拱窗');return
  }
  text($('pause'),'暂停')
  text($('period'),day.finished?'已打烊':day.closing?'清场 · 耐心冻结':['午班','日暮','晚班'][sky])
  text($('timer'),stamp(day.left));text($('takings'),'¥'+day.cash+'　'+day.cups+' 份　连单 ×'+day.combo)
  if(day.finished)return
  for(const [o,node] of cards)if(!day.queue.includes(o)){node.remove();cards.delete(o)}
  for(const o of day.queue){
   if(!cards.has(o)){
    const node=document.createElement('button')
    node.innerHTML='<div><strong>#'+o.number+'</strong><small></small></div><span>'+o.items.map(name).join('<br>')+'</span><i><u></u></i>'
    node.onclick=()=>choose(o);$('orders').append(node);cards.set(o,node)
   }
   const node=cards.get(o)
   const label={waiting:'待接单',working:'制作 '+(o.count+1)+'/'+o.items.length,next:'待凑单',ready:'待叫号',brewing:'萃取 '+Math.ceil(o.until-day.time)+'s',brewed:'萃取完成'}
   text(node.querySelector('small'),label[o.stage])
   node.disabled=mode!=='queue'||!['waiting','brewed'].includes(o.stage)||!!(o.stage==='waiting'&&day.brewing&&o.items[0]===3)
   node.classList.toggle('current',day.active===o)
   node.classList.toggle('urgent',o.left/o.max<.25)
   node.querySelector('u').style.width=(100*o.left/o.max).toFixed(1)+'%'
  }
  if(clock()>noticeUntil)text($('notice'),'')
  task.hidden=mode==='make';serve.hidden=false
  let info='',button=''
  if(mode==='queue'){
   const o=defaultOrder()
   if(o){
    info='#'+o.number+'　'+o.items.map(name).join(' ＋ ')
    button=o.stage==='brewed'?'取回咖啡':o.items[0]===1?'接单取筒':'接单贴杯'
   }else info=day.brewing?'咖啡萃取中 · 可等下一单':'取餐垫已清空 · 等待下一位顾客'
  }else if(mode==='park'){
   info='咖啡自动萃取中　'+Math.ceil(day.brewing.until-day.time)+' 秒';button='先接别单'
  }else if(mode==='place'){
   info='#'+selected.number+'　'+name(selected.items[selected.count])
   button=selected.items[0]===1?'确认接棒':'取出封杯，放上取餐垫'
  }else if(mode==='pickup'){
   info='#'+selected.number+'　已备 '+selected.count+'/'+selected.items.length
   button=selected.stage==='next'?'贴杯 · '+name(selected.items[selected.count]):'叫号交付'
  }
  text($('instruction'),info);serve.hidden=!button;text(serve,'E · '+button)
 }
 $('pause').onclick=()=>mode==='walk'?start():pause()
 serve.onclick=()=>mode==='walk'?spot(1):click()
 intro();render()
 return {
  get background(){
   const o=day?.brewing
   if(o&&mode!=='park')return {number:o.number,elapsed:30+day.time-o.until}
   return null
  },
  get paused(){return paused},
  get canMove(){return mode!=='intro'&&mode!=='report'&&!paused},
  get walking(){return mode==='walk'},
  key(e){
   if(e.code==='Escape'){pause();return true}
   if(paused||mode==='report'||mode==='intro')return true
   if(e.code==='KeyE'&&mode!=='make'){if(!e.repeat&&mode!=='walk')click();return true}
   return false
  },
  frame(now){
   const dt=(now-previous)/1000;previous=now
   if(!day||day.finished||paused)return
   const lost=day.lost
   day.advance(Math.max(0,dt))
   skyAt(day.time<135?0:day.time<225?1:2)
   if(day.lost>lost)message('顾客离开了 · 连单中断')
   if(selected?.stage==='lost')front()
   if(day.finished){finish();render();return}
   const stage=machine.stage
   if(mode==='make'&&stage==='brew'&&day.extract())mode='park'
   if(mode==='park'&&day.brewing?.stage==='brewed')chooseBrewed()
   if(mode==='make'&&(stage==='done'||stage==='served'))mode='place'
   if(mode!=='make')panel.hidden=true
   render()
  }
 }
 function chooseBrewed(){day.start(selected);work(selected,true)}
}
