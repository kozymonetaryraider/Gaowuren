'use strict'
const $=id=>document.getElementById(id), {icon:I,glyph:G}=Art, E=Economy, modal=$('modal')
const key='gpu-island-v2',names=['显卡工坊','水冷站','中继站'],cost=[100,35,36]
const init=()=>({
 ownerDuty:false,dutyTotal:0,
 name:'显卡岛',phase:'charter',credits:120,xp:0,rules:E.defaults.slice(),modes:[0,0,0],builds:[-1,-1,-1],construct:0,
 t:0,round:1,weights:null,guess:-1,sound:false,labels:true,auto:false,completed:0,
 rewards:[0,0,0],rents:[0,0,0],...Finance.initial(),fixedLoad:false,caseStage:0,remedy:'',caseLog:null,ownerTotal:0,cycles:0,delegated:[0,0],dividends:[0,0,0,0],wins:[0,0,0],history:[],right:0,fixedFrom:0
})
let s=init(),saved=true
try{const x=JSON.parse(localStorage.getItem(key));if(x?.name&&x.round&&x.builds)s={...s,...x}}catch{saved=false}
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{saved=false}}
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(id,label,cls='btn',n='',disabled=false,title='')=>`<button class="${cls}" data-act="${id}" data-n="${n}" ${title?'title="'+title+'" aria-label="'+title+'"':''} ${disabled?'disabled':''}>${label}</button>`
const main=(id,label,n='',locked=false)=>btn(id,label,'btn main',n,locked)
const badge=(t,c='')=>`<span class="badge ${c}">${t}</span>`
const cash=v=>`<span class="amount">${I('coin',20)}${v}</span>`
const note=(t,c='')=>`<div class="note ${c}">${t}</div>`
const track=p=>`<span class="track"><i style="width:${Math.min(100,p)}%"></i></span>`
const table=(cols,rows,best=-1)=>`<table class="table"><thead><tr>${cols.map(c=>'<th>'+c+'</th>').join('')}</tr></thead><tbody>${rows.map((row,i)=>'<tr class="'+(i===best?'good':'')+'">'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')}</tbody></table>`
const choice=(id,values,index,off=false)=>`<div class="choice">${values.map((text,i)=>btn(id,text,i===index?'on':'',i,off)).join('')}</div>`
const images={}
function portrait(kind,i){
 const id=kind+i
 if(!images[id]){
  const a=document.createElement('canvas');a.width=a.height=32
  Sprites.person(a.getContext('2d'),16,38,1.31,kind,i,'idle',1,1)
  images[id]=a.toDataURL()
 }
 return '<img alt="" class="crew px" src="'+images[id]+'">'
}
function facility(i){
 const a=document.createElement('canvas');a.width=a.height=220
 const img=$('buildings')
 if(img.naturalWidth)a.getContext('2d').drawImage(img,i*724,0,724,724,0,0,220,220)
 return '<img class="buildimg" alt="" src="'+a.toDataURL()+'">'
}
let inRules=false
let speed=1,previous=1,selection=null,fold=false,time=0,job,toastId,draft,modes,vote,guess,tab
const world=createWorld(action)
function simulate(weights=null,modes=s.modes,rules=s.rules){
 const result=Finance.run(s,weights,modes,rules)
 result.loadCheck=s.fixedLoad?Incident.continuous(result.rows[result.winner],s.remedy,s.builds[1]>=0):null
 result.dispute=s.round===3&&!s.fixedLoad
 return result
}
function compute(){job=simulate(s.weights)}
const active=()=>['work','test','vote','consensus','pay','complaint'].includes(s.phase)
const settled=()=>s.phase==='receipt'
const locked=()=>active()||settled()||s.phase==='build'||s.phase==='arrival'
const online=()=>s.builds[0]>=0&&!['arrival','plan','charter'].includes(s.phase)&&!(s.phase==='build'&&s.construct===0)
const level=()=>1+Math.floor(s.xp/100)
const prices=()=>s.builds.reduce((x,p,i)=>x+(p>=0?cost[i]:0),0)
function toast(str){$('toast').textContent=str;clearTimeout(toastId);toastId=setTimeout(()=>$('toast').textContent='',3000)}
function show(id,title,icon,html,footer=''){
 const oldBody=modal.querySelector('.body'),scroll=oldBody&&modal.open&&modal.dataset.panel===id?oldBody.scrollTop:0
 modal.dataset.panel=id
 modal.innerHTML=`<div class="mhead"><h2 class="hline" id="title">${I(icon,32)}${title}</h2>${btn('close',G('close'),'', '',false,'关闭')}</div><div class="body">${html}</div><div class="btns">${footer}</div>`
 if(!modal.open)modal.showModal()
 modal.querySelector('.body').scrollTop=scroll
}
function close(){modal.close()}
modal.addEventListener('click',e=>{
 if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!b||b.disabled)return
 fx.unlock();fx.play('pick');action(b.dataset.act,Number(b.dataset.n))
})
addEventListener('keydown',e=>{
 if(Atlas.active()||modal.open||e.target.tagName==='INPUT')return
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();action('pause')}
 if(e.key==='Escape'&&selection!==null)action('cancel')
 if(e.key==='+'||e.key==='=')world.zoom(1.2)
 if(e.key==='-')world.zoom(.83)
})
const durations={build:2.4,arrival:9,work:6.5,test:5.8,consensus:3.6,pay:3.4}
function phaseDuration(){if(s.phase==='test'&&job?.loadCheck)return durations.test+1.5;return durations[s.phase]||(s.auto&&({ready:4,vote:4,receipt:4})[s.phase])||0}
function progress(){return phaseDuration()?Math.min(s.t/phaseDuration(),1):0}
function phase(p){
 s.phase=p;s.t=0
 if(!speed)speed=previous
 fx.play(({build:'launch',arrival:'ready',ready:'catch',work:'launch',test:'ready',vote:'point',consensus:'streak',pay:'win',receipt:'point'})[p]||'ready')
 render();save()
}
function begin(){
 s.guess=guess;s.weights=null;compute();close();phase('work')
}
function finish(){
 if(s.phase!=='pay'||s.cycles>=s.round)return
 s.cycles++;s.credits+=job.owner+5;s.ownerTotal+=job.owner
 const hit=s.guess===job.winner,add=30+(hit?15:0)+(s.weights?5:0)
 if(hit)s.right++
 s.xp+=add
 job.rows.forEach((r,i)=>{s.rewards[i]+=r.reward;s.wins[i]+=+(i===job.winner)})
 job.votes.forEach(v=>s.dividends[v.id]+=v.personal)
 if(s.ownerDuty)s.dutyTotal+=job.votes[0].personal
 job.delegates.forEach((v,i)=>s.delegated[i]+=v)
 if(!job.dispute){s.rents[job.winner]+=job.rent;s.completed++}
 s.history.unshift({round:s.round,name:job.order.name,winner:job.rows[job.winner].name,rent:job.dispute?0:job.rent,owner:job.owner,xp:add,split:s.split.slice()})
 s.history.length=Math.min(s.history.length,20)
 if(job.dispute)fold=false
 phase(job.dispute?'complaint':'receipt')
}
function resolveIncident(){
 if(s.phase!=='complaint'||s.fixedLoad||s.caseStage!==3||!s.remedy)return
 s.xp+=30;s.fixedLoad=true;s.completed++
 s.rents[job.winner]+=job.rent
 s.history[0].rent=job.rent;s.history[0].xp+=30
 compute();close();phase('receipt');fx.play('win')
 toast('复测通过！'+job.rows[job.winner].name+'收到 '+job.rent+' 岛币租金，经验 +30')
}
function next(){
 close();s.round++;s.weights=null;s.guess=-1;compute();phase('ready')
}
function tick(){
 switch(s.phase){
  case 'build': phase(s.construct===0?'arrival':'ready');break
  case 'arrival': phase('ready');break
  case 'ready':guess=-1;begin();break
  case 'work':phase('test');break
  case 'test':phase('vote');break
  case 'vote':phase('consensus');break
  case 'consensus':phase('pay');break
  case 'pay':finish();break
  case 'receipt':next();break
 }
}
let last=0,redraw=true
$('buildings').addEventListener('load',()=>redraw=true)
function frame(now){
 if(Atlas.active()){last=now;requestAnimationFrame(frame);return}
 const d=Math.min(.16,(now-last)/1000);last=now
 if((modal.open||!speed||document.hidden)&&!redraw){requestAnimationFrame(frame);return}
 redraw=false
 if(!modal.open&&speed&&!document.hidden){
  time+=d*speed
  if(phaseDuration()&&selection===null){
   s.t+=d*speed
   if(progress()>=1)tick()
   const bar=$('phaseBar')
   if(bar)bar.style.width=progress()*100+'%'
  }
 }
 world.draw(s,time,progress(),job,selection)
 requestAnimationFrame(frame)
}
function render(){
 redraw=true
 const stat=(key,img,title,value)=>btn(key,I(img,32)+'<small>'+title+'</small>'+value,'')
 $('head').innerHTML=
 btn('person',`<span class="face">${I('mayor',56)}</span><span><span class="name">${esc(s.name)}${G('edit',15)}</span><span class="level">Lv.${level()} ${track(s.xp%100)}</span></span>`,'idcard panel',6,false,'岛主档案')+
 `<div class="stats panel">${stat('bank','coin','岛币',s.credits)}${stat('miners','gpu','矿工',online()?3:0)}${stat('verify','shield','验证者',3)}</div>`+
 `<div class="tools">${btn('atlas-home',G('back',17)+'<span>海图</span>','key toAt','',false,'返回大群岛')}${btn('help',I('book',33),'key','',false,'岛主手册')}${btn('sound',G(s.sound?'sound':'mute',23),'key','',false,s.sound?'关闭音效':'开启音效')}${btn('settings',G('settings',23),'key','',false,'设置')}</div>`
 $('clock').className='panel'
 $('clock').innerHTML=`<span class="day">${I('sun',28)}第 ${s.round} 天</span>`+btn('pause',G(speed?'pause':'play',17),'speed '+(!speed?'on':''),'',false,speed?'暂停':'继续')+[1,2,4].map(n=>btn('speed',n+'×','speed '+(speed===n?'on':''),n)).join('')
 $('camera').innerHTML=btn('center',G('center',23),'key','',false,'复位视角')+'<div class="panel zgroup"><button data-act="zoomIn" id="in" aria-label="放大">'+G('plus')+'</button><button data-act="zoomOut" id="out" aria-label="缩小">'+G('minus')+'</button></div>'
 $('dock').className='panel'
 $('dock').innerHTML=[['build','建造','build'],['rules','岛规','rules'],['orders','订单','mail'],['miners','矿工','gpu'],['verify','验证','check'],['crew','角色','mayor'],['rank','排行','rank']].map(([id,label,g])=>{
  const ping=({plan:'build',ready:'orders',vote:'verify',complaint:'orders',receipt:'orders'})[s.phase]===id||id==='miners'&&s.completed>0&&!s.fixedFrom
  return btn(id,I(g,42)+label+(ping?'<span class="dot"></span>':''),'dockitem '+(selection!==null&&id==='build'?'selected':''))
 }).join('')
 mission()
 world.mark(s,selection,s.labels)
 world.project()
}
function mission(){
 const p=s.phase,win=job.rows[job.winner],set=(n,txt,more,act,label)=>[n,`<h3>${txt}</h3><p>${more}</p>`,act,label]
 const step=(i,n,txt)=>`<div class="step ${n>i?'done':n===i?'live':''}"><i>${n>i?G('ok',14):''}</i>${txt}</div>`
 const first=n=>['制定显卡岛规则','建造第一座显卡工坊','完成首笔租赁订单'].map((t,i)=>step(i,n,t)).join('')
 const m={
  charter:['岛主任务',first(0),'rules','制定岛规'],
  plan:['岛主任务',first(1),'build','开始建造'],
  build:set('岛屿建设',names[s.construct]+'施工中','工人正在安装设备。'),
  arrival:set('矿工登岛','首批矿工抵达','海星、珊瑚和白鲸带着显卡，正赶往显卡工坊。'),
  ready:set('收到新订单',job.order.name,job.order.client+' 需要 '+job.order.mem+' GB 显存，预算 '+job.order.budget+' 岛币。','orders','查看订单'),
  work:set('矿工接单',win.name+' 正在运算',job.reason+'正在交付 '+job.order.work+' 批计算。','orders','查看进度'),
  test:set('验证者抽检','核对计算结果',job.loadCheck?'三人独立抽检，加测接单机组连续 30 分钟的负载。':'三位验证者分别抽测每位准入矿工 '+E.rules[2].options[s.rules[2]]+' 样本。'),
  vote:set('验证者评分','轮到你来打分','根据实测结果，给灯塔节点分配权重。','verify','参与评分'),
  consensus:set('汇总权重','Yuma 共识','按质押比例汇总三份评分，裁掉缺乏支持的高分。','verify','查看权重'),
  pay:set('发放奖励','分配 100 点网络奖励',job.dispute?'验证者已通过，等待客户验收。':'另有 '+job.rent+' 岛币租金归'+win.name+'。'),
  complaint:set('客户投诉','三个绿勾，一张投诉单','三位验证者都通过了。为什么客户拒付租金？','case','调查投诉'),
  receipt:set('订单已完成','岛主获得 '+job.owner+' 点奖励',job.order.name+' 已交付，'+win.name+'收到 '+job.rent+' 岛币租金。','report','查看账单')
 }
 const [title,text,act,label]=selection!==null?set('选择地块','建造'+names[selection],'点击草地上的黄色加号，选择建筑位置。','cancel','取消选址'):m[p]
 $('mission').className='panel'+(fold?' fold':'')
 $('mission').innerHTML=btn('fold','<span>'+I(p==='ready'?'mail':'task',27)+title+'</span>'+G(fold?'down':'up',17),'mh')+
 `<div class="mb">${text}${phaseDuration()&&selection===null?'<span class="track"><i id="phaseBar"></i></span>':''}${act?main(act,label+' '+G('arrow',17)):''}</div>`
 $('strip').innerHTML=selection!==null?btn('cancel',I('build',24)+' 取消选址 '+cash(cost[selection]),''):!speed?'游戏已暂停 '+btn('pause','继续游戏 '+G('play',15),''):p==='complaint'?btn('case','客户拒收 · 查看原因 '+G('right',16),''):s.auto?'自动运营中 '+btn('auto','切换手动',''):p==='vote'?btn('suggest','按实测结果自动评分 '+G('right',16),''):p==='receipt'?btn('next','进入下一天 '+G('right',16),''):''
}

function action(id,n=0){
 if(id.startsWith('atlas-'))return Atlas.handle(id,n)
 if(id==='fin-open')inRules=modal.open&&modal.dataset.panel==='rules'
 if(inRules&&modal.dataset.panel==='finance'&&id==='close'){inRules=false;return rules()}
 if(id.startsWith('fin-')){
  if(inRules&&(id==='fin-open'||id==='fin-reset'))return Finance.open(locked()?job:simulate(null,s.modes,draft))
  Finance.action(id,n)
  if(inRules&&id==='fin-save'&&!modal.open){inRules=false;return rules()}
  return
 }
 if(id.startsWith('case-'))return Incident.action(id,n)
 if(id.startsWith('rule-')){draft[+id.slice(5)]=n;return rules()}
 if(id.startsWith('mode-')){modes[+id.slice(5)]=n;return miners()}
 switch(id){
  case 'close':return close()
  case 'person':return person(n)
  case 'crew':return roster()
  case 'duty':
   if(locked())return
   s.ownerDuty=!s.ownerDuty;save();render();return person(6)
  case 'follow':close();world.follow(n);redraw=true;return
  case 'room':return openRoom()
  case 'case':return Incident.open()
  case 'pause':speed=speed?0:previous;break
  case 'speed':speed=previous=n;break
  case 'sound':s.sound=!s.sound;fx.enable(s.sound);fx.play('point');Atlas.refresh();toast(s.sound?'音效已开启':'音效已关闭');break
  case 'zoomIn':return world.zoom(1.23)
  case 'zoomOut':return world.zoom(1/1.23)
  case 'center':return world.zoom(0)
  case 'fold':fold=!fold;break
  case 'rules':draft=s.rules.slice();return rules()
  case 'publish':
   if(locked())return
   s.rules=draft.slice();selection=null;close();compute()
   if(s.phase==='charter'){s.xp+=15;phase('plan');toast('岛规已发布，选择一块草地建造显卡工坊。');return}
   toast('新岛规已生效');break
  case 'build':return shop()
  case 'plan':
   if(locked()||s.credits<cost[n]||s.builds[n]!==-1)return
   close();selection=n;fold=false;world.zoom(0);break
  case 'plot':{
   const k=s.builds.indexOf(n)
   if(k!==-1)return shop()
   if(s.phase==='charter')return action('rules')
   if(locked())return shop()
   if(selection===null&&s.phase!=='plan')return shop()
   const target=selection??0
   show('site','确认选址','build',`<div class="row">${facility(target)}<div><h3>${['西','东','南'][n]}侧地块 · ${names[target]}</h3><p>花费 ${cost[target]} 岛币，建成后余额 ${s.credits-cost[target]} 岛币。</p></div></div>`,btn('close','换块地')+main('place','确认建造',n));return
  }
  case 'place':{
   const k=selection??0
   if(s.builds.includes(n)||s.builds[k]!==-1||s.credits<cost[k]||!['plan','ready'].includes(s.phase))return
   close();s.construct=k;s.builds[k]=n;s.credits-=cost[k];s.xp+=25;selection=null
   compute();phase('build');return
  }
  case 'cancel':selection=null;break
  case 'lab':return lab(-1)
  case 'tryFix':return lab(n)
  case 'fix':
   if(s.fixedFrom||!s.completed)return
   s.fixedFrom=s.round+(active()||settled()?1:0)
   s.xp+=30;compute();save();render();fx.play('win');return lab(1)
  case 'miners':modes=s.modes.slice();return miners()
  case 'configure':if(locked())return;s.modes=modes.slice();compute();close();toast('设备档位已更新');break
  case 'orders':if(s.phase==='complaint')return Incident.open();if(settled())return report();guess=s.guess;return orders()
  case 'guess':guess=n;return orders()
  case 'launch':if(s.phase==='ready'){selection=null;begin()}return
  case 'verify':
   if(s.phase==='vote'){vote=job.votes[0].suggested.slice();return review()}
   if(['consensus','pay','receipt','complaint'].includes(s.phase))return consensus()
   return validators()
  case 'recommended':vote=job.votes[0].suggested.slice();return review()
  case 'biased':vote=[100,0,0];return review()
  case 'submit':
  case 'suggest':
   if(s.phase!=='vote')return
   if(id==='submit'&&!vote.some(Boolean))return
   close();s.weights=id==='submit'?vote.slice():null;compute();phase('consensus');return
  case 'report':if(settled())return report();return ledger()
  case 'next':if(settled())next();return
  case 'bank':return ledger()
  case 'rank':tab=0;return rank()
  case 'rank-tab':tab=n;return rank()
  case 'auto':
   if(s.builds[2]===-1)return
   close();s.auto=!s.auto;selection=null;if(!durations[s.phase])s.t=0;break
  case 'profile':return profile()
  case 'rename':{
   const name=$('newName').value.trim()
   if(!name){$('newName').focus();return}
   s.name=name;close();break
  }
  case 'settings':return settings()
  case 'labels':s.labels=!s.labels;settings();break
  case 'reset':return show('reset','重新开岛','flag',note('这会清除本机这个存档里的建筑、岛币和成绩。确定重新开始吗？','yellow'),btn('close','保留存档')+main('confirmReset','重新开岛'))
  case 'confirmReset':close();s=init();time=0;speed=previous=1;fold=false;selection=null;fx.enable(s.sound);compute();world.zoom(0);break
  case 'help':if(Atlas.active())return Atlas.handle('atlas-guide');tab=0;return help()
  case 'page':tab=n;return help()
  case 'chat':return toast(['按住海面拖一拖，跟着我逛岛吧！','租金看接单，网络奖励看评分。','点一下紫帽子验证者，看看他在查什么。'][n])
 }
 render();save()
}
function rules(){
 const start=s.phase==='charter',ro=locked(), r=simulate(null,s.modes,draft)
 const banner=start?`<div class="row">${I('gpu',46)}<div class="fill"><h3>显卡岛 · GPU 租赁</h3><p>你是岛主。让矿工带卡上岛，为租客提供算力。</p></div>${badge('已选')}</div>`:
 ro?note(settled()?'本轮已结算，进入下一天后可修改岛规。':'本轮规则已锁定，等下一单再调整。'):
 '<p>规则会同时影响矿工准入、订单归属和网络评分。</p>'
 const list=E.rules.map((rule,i)=>`<div class="rule"><div class="mline"><b>${i+1}. ${rule.name}</b>${choice('rule-'+i,rule.options,draft[i],ro)}</div><p>${rule.hint}</p></div>`).join('')
 show('rules',start?'创建子网 · 制定岛规':'子网管理 · 五项岛规','rules',banner+list+'<div class="gap"></div>'+note('准入矿工　<b>'+r.rows.filter(m=>m.admitted).map(m=>m.name).join('、')+'</b>　共 '+r.rows.filter(m=>m.admitted).length+' 人'+(online()&&!ro?'<br>下单预演 · '+r.reason:'')+(s.fixedLoad?'<br>新增评测 · 连续 30 分钟，频率始终 ≥ 85%':''),'good'),
 btn('fin-open','分账 '+s.split.join(' / '))+(ro?btn('close','返回地图'):main('publish',start?'发布岛规，创建显卡岛':'发布新岛规')))
}
function shop(){
 const charter=s.phase==='charter'
 const desc=['接通岛外租赁，吸引三名带卡矿工登岛。','保护加速档矿工，消除过热引起的漏算。','自动接单、按实测评分并进入下一天，可随时切回手动。']
 const items=names.map((name,i)=>{
  const built=s.builds[i]>=0,need=cost[i]-s.credits
  const ui=built?(s.phase==='build'&&i===s.construct?badge('施工中','gold'):badge(['西','东','南'][s.builds[i]]+'侧 · 已建')):
   i>0&&!online()?badge('先建显卡工坊','light'):need>0?badge('还差 '+need+' 币','light'):locked()?badge('待下一单','light'):main(charter?'rules':'plan',charter?'先定岛规':'选址',i)
  return `<div class="card"><div class="row">${facility(i)}<div class="fill"><div class="hline"><h3>${name}</h3>${cash(cost[i])}</div><p>${desc[i]}</p></div>${ui}</div></div>`
 }).join('')
 show('shop','岛屿建造','build','<div class="mline"><b>已用地块 '+s.builds.filter(x=>x>=0).length+' / 3</b>'+cash(s.credits)+'</div><div class="gap"></div>'+items,s.builds[2]!==-1&&s.phase!=='build'?main('auto',s.auto?'关闭自动运营':'开启自动运营'):btn('close','返回地图'))
}
function miners(){
 const ro=locked()||!online(),r=simulate(null,modes)
 const body=r.rows.map((m,i)=>`<div class="card"><div class="cardhead"><div class="hline">${btn('person',portrait('miner',i)+m.name,'plink',i)} · ${m.mem} GB</div>${badge(!online()?'待登岛':!m.admitted?'未准入':s.phase==='work'&&i===job.winner?'运算中':'已登记',m.admitted?'':'light')}</div>
 <p>${m.speed} 批 / 小时　${m.price} 币 / 小时　在线率 ${m.uptime}%</p>${choice('mode-'+i,E.modes,m.mode,ro)}</div>`).join('')
 show('miners','显卡工坊 · Miner','gpu','<p>矿工提供显卡算力。加速档更快，报价也更高，过热时可能漏算。节能档报价低，适合长任务。</p>'+body+
 (s.builds[1]!==-1?note('水冷站正在保护加速档矿工。','good'):'')+(s.completed?'<div class="gap"></div>'+btn('lab',I('build',22)+(s.fixedFrom?'已修复标准档 · 复习排错':'矿工排错挑战　+30 经验'),'link'):''),
 !online()?main(s.phase==='charter'?'rules':s.phase==='plan'?'build':'close',s.phase==='charter'?'制定岛规':s.phase==='plan'?'建造显卡工坊':'等待矿工登岛'):ro?btn('close','返回地图'):btn('close','取消')+main('configure','保存档位'))
}
function orders(){
 if(!online())return show('orders','订单码头','mail',note('码头还没有可用的显卡。发布岛规、建好显卡工坊后，三名矿工就会带着显卡来报到。'),main(s.phase==='charter'?'rules':s.phase==='plan'?'build':'close',s.phase==='charter'?'先定岛规':s.phase==='plan'?'建造显卡工坊':'返回地图'))
 const o=job.order,ready=s.phase==='ready',policy=E.rules[1].options[s.rules[1]]
 const rows=job.rows.map((m,i)=>[m.name,m.mem+' GB',m.time+' h',m.cost+' 币',m.uptime+'%',m.eligible?(ready?'可接':m.reason):!m.admitted?'未准入':m.mem<o.mem?'显存低':'超支'])
 const question=ready?`<h3 class="section">小挑战 · 猜猜谁会接单？</h3><p>猜对多得 15 经验，也可以直接派单。</p>${choice('guess',job.rows.map(m=>m.name),guess)}`:note(job.reason,'good')
 show('orders',o.name+' · '+o.client,'mail',`<div class="mline"><b>API 港口 · ${ticket()}</b>${btn('person','查看租客','btn mini',8)}</div><p>${o.desc}${s.round===3?' 要求持续运行 30 分钟，频率不得低于额定值的 85%。':''}</p><div class="cardhead card"><b>${o.work} 批</b><b>显存 ≥ ${o.mem} GB</b>${cash('预算 '+o.budget)}</div>
 <h3 class="section">本岛按「${policy}」优先派单</h3><p>先核对门槛与预算。同等条件依次比较总价、用时和在线率。</p>`+table(['矿工','显存','用时','总价','在线率','状态'],rows,ready?-1:job.winner)+question+apiLog(),
 ready?btn('miners','调整矿工')+main('launch','按岛规派单 '+G('arrow',17)):btn('close','返回地图'))
}


// Boot the local simulation. Pause simulation time when the page is hidden.
fx.enable(s.sound);compute();render();Atlas.enter()
requestAnimationFrame(frame)
addEventListener('pagehide',save)
document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)save()})


function loadSummary(r){
 const m=r.loadCheck
 return r.rows[r.winner].name+'连续负载 '+m.minutes+' 分钟，峰值温度 '+m.peak+'°C，最低频率 '+m.min+'%。'+(m.passed?'达到 85% 合格线。':'低于 85% 合格线。')
}
function validators(){
 const now=s.phase==='test'
 show('verify','验证中心 · Validator','shield',
  note(now?'抽检进行中。返回地图等三人测完，你就能替灯塔打分。':'验证者会给每位达到岛规门槛的矿工发测试题，即使他没拿到这一笔租金。')+
  table(['验证者','有效质押占比','个人累计'],job.votes.map((v,i)=>[btn('person',portrait('judge',i)+v.name,'plink',i+3),v.stake+'%',Finance.fmt(s.dividends[v.id])+' 点']))+btn('fin-stake','质押与席位 · 小湾的委托','btn mini')+ (s.fixedLoad?btn('case','回顾投诉','btn mini'):'')+
  `<h3 class="section">他们怎么判？</h3><p>每人独立抽检 ${E.rules[2].options[s.rules[2]]}，低于 ${E.rules[4].options[s.rules[4]]} 给零分。其余按${E.rules[3].options[s.rules[3]]}和正确率打分，换算成相对权重。</p><p>三人提交权重后，由 Yuma 共识按质押汇总，过高的票会被裁剪。准确评估矿工，有助于验证者和支持他们的质押者获得分红。</p>`,btn('help','查看手册')+main('close','返回地图'))
}
function proof(v){
 return '<details><summary>'+v.name+'的抽检明细 · 点积验算</summary><p>把两行对应位置的数相乘，再把乘积相加，得到标准答案。</p>'+v.checks.map((c,i)=>
  '<div><b>'+E.miners[i].name+'</b>　'+(!c.count?'低于门槛，跳过抽检':c.hits+' / '+c.count+' 正确')+'</div>'+
  c.samples.map((p,k)=>'<div class="'+(p.ok?'green':'warm')+'">'+(k+1)+'.　'+p.a.map((a,j)=>a+'×'+p.b[j]).join(' + ')+' = '+p.expected+'　返回 '+p.actual+' '+(p.ok?'✓':'✕')+'</div>').join('')).join('')+'</details>'
}
function review(){
 const v=job.votes[0],hdr=`<p>${s.ownerDuty?'你兼任灯塔节点的验证者':'你代替「灯塔」评分'}，节点的有效质押占 ${v.stake}%。本岛看重<b>${E.rules[3].options[s.rules[3]]}</b>，抽检正确率低于 ${E.rules[4].options[s.rules[4]]} 建议给零分。</p>`
 const rows=v.checks.map((c,i)=>[job.rows[i].name,c.count?c.hits+'/'+c.count:'未准入',c.count?c.speed+' 批/h':'—',s.rules[3]===2?job.rows[i].uptime+'%':job.rows[i].price+' 币/h',v.suggested[i]+'%'])
 const controls=job.rows.map((r,i)=>`<label class="adjust">${portrait('miner',i)}${r.name}<input type="range" aria-label="${r.name}评分" id="score${i}" min="0" max="100" value="${vote[i]}"><output id="w${i}"></output></label>`).join('')
 show('vote','验证者挑战 · 提交权重','check',hdr+(s.round===2?note('偏票挑战 · 试试全投海星，提交前先看有多少权重会被裁掉。','yellow'):s.round===3?note('客户要求连续运行 30 分钟。这轮每个人都只抽测了 10 秒。','yellow'):job.loadCheck?note(loadSummary(job),job.loadCheck.passed?'good':'yellow'):'')+table(['矿工','正确','实测速率',s.rules[3]===2?'在线率':'报价','建议'],rows)+proof(v)+
  `<div class="gap"></div><div class="mline"><h3>你的评分</h3><div class="hline">${btn('recommended','恢复建议','btn mini')}${btn('biased','全投海星','btn mini')}</div></div>`+controls+
  note('<div id="advice"></div>'),btn('suggest','自动评分')+main('submit','提交权重 +5 经验'))
 const update=()=>{
  const sum=vote.reduce((a,b)=>a+b,0),r=simulate(vote)
  for(let i=0;i<3;i++)$('w'+i).textContent=(sum?r.votes[0].weights[i]:0)+'%'
  modal.querySelector('[data-act="submit"]').disabled=!sum
  $('advice').textContent=!sum?'请至少给一位矿工打分。':r.votes[0].weights.some((n,i)=>Math.abs(n-v.suggested[i])>=16)?
   '预览 · 灯塔提交的 100% 权重里，'+r.votes[0].trust+'% 被保留。节点预计获得 '+Finance.fmt(r.votes[0].reward)+' 点，按建议打分为 '+Finance.fmt(v.reward)+' 点。':'滑杆分数会按比例换成权重。试试全投海星，再看共识如何裁剪。'
 }
 vote.forEach((_,i)=>$('score'+i).oninput=e=>{vote[i]=+e.target.value;update()})
 update()
}
function consensus(){
 const r=job,v=r.votes[0],sample=v.weights.findIndex((w,i)=>w>v.clipped[i])
 const clipped=sample<0?'灯塔的三项权重都未超过上限。':'灯塔给'+r.rows[sample].name+'的权重从 <b>'+v.weights[sample]+'%</b> 裁到了 <b>'+v.clipped[sample]+'%</b>。'
 const baseline=simulate().votes[0].reward
 const comparison=s.weights&&baseline!==v.reward?' 按建议评分可分 '+baseline+' 点，本次灯塔节点分到 '+v.reward+' 点。':''
 const rows=r.votes.map(v=>[v.name+' '+v.stake+'%',...v.weights.map((w,i)=>w>v.clipped[i]?'<span class="warm">'+w+'→'+v.clipped[i]+'</span>':w)])
 rows.push(['上限',...r.rows.map(m=>m.cap)],['奖励占比',...r.rows.map(m=>m.share+'%')])
 show('consensus','Yuma 共识 · 权重裁剪','shield',
  '<p>每一列是一位矿工。把投票从高到低排列，累计质押达到 50% 时的那一票就是该列上限。表中权重单位为 %。</p>'+
  table(['验证者 / 质押',...r.rows.map(m=>m.name)],rows,4)+note(clipped+' 裁剪后按各验证者的质押加权，再按比例分掉矿工池。'+comparison)+
  '<h3 class="section">验证者及其质押者</h3>'+
  table(['验证者','有效权重合计','本轮分红'],r.votes.map(v=>[v.name,v.trust+'%',Finance.fmt(v.reward)+' 点']))+
  '<p>本关按质押占比 × 裁剪后的有效权重合计分配分红。省略历史债券。分红扣除佣金后按份额分给质押者。</p>'+r.votes.map(proof).join(''),
  settled()?main('report','返回账单'):main('close','返回地图'))
}
function report(){
 const r=job,w=r.rows[r.winner],entry=s.history[0],fmt=Finance.fmt
 const result=s.guess===-1?'订单完成':s.guess===r.winner?'接单预测正确':'你猜的是'+r.rows[s.guess].name+'，由'+w.name+'接单'
 const amt=s.split.map((v,i)=>badge(['岛主','矿工','验证侧'][i]+' '+v+'%', ['gold','','purple'][i])).join('')
 show('report','第 '+s.round+' 天 · '+r.order.name,'coin',
  note(result+'　+'+entry.xp+' 经验　　岛主 <b>+'+r.owner+' 点</b>'+(s.ownerDuty?'<br>岛主兼任灯塔验证者，另得 '+fmt(r.votes[0].personal)+' 点，已计入下方灯塔一栏。':''),'good')+
  '<h3 class="section">租客付费 · '+ticket()+'</h3><p>'+r.order.client+' 已验收，向'+w.name+'支付 '+r.rent+' 岛币。'+(s.round===3?'复测通过，补发的是原先暂扣的租金。':'')+'</p>'+
  (s.round===3?btn('case','回顾投诉','btn mini'):'')+apiLog()+
  '<div class="mline"><h3>网络奖励 · 100 点</h3>'+btn('fin-open','分账试算','btn mini')+'</div><div class="pie">'+s.split.map(v=>'<i style="width:'+v+'%"></i>').join('')+'</div>'+
  '<div class="cardhead">'+amt+'</div>'+
  table(['矿工','租金','矿工奖励','奖励占比'],r.rows.map((m,i)=>[btn('person',m.name,'plink',i),m.rent+' 币',fmt(m.reward)+' 点',m.share+'%']),r.winner)+
  '<p>租金给接单者。网络奖励看评测，没接单也能得分。</p>'+(r.loadCheck?note(loadSummary(r),'good'):'')+
  table(['验证节点','获配','个人所得','委托人所得'],r.votes.map((v,i)=>[btn('person',v.name,'plink',i+3),fmt(v.reward),fmt(v.personal),fmt(v.reward-v.personal)]))+
  '<p>验证侧先留 '+r.root+' 点给根网。上表委托人共分得 '+fmt(r.delegates[0]+r.delegates[1])+' 点，其中小湾 '+fmt(r.delegates[0])+' 点，海星 '+fmt(r.delegates[1])+' 点。</p>'+
  note('岛主的 '+r.owner+' 点按 1∶1 折成建设岛币。每轮另补贴 5 岛币，余额 '+s.credits+'。')+
  '<p>本岛用一单模拟一个周期。租金和网络奖励分别记账。</p>',
  btn('verify','查看评分与裁剪')+(!s.fixedFrom?btn('lab','矿工排错'):'')+main('next','进入下一天 '+G('arrow',17)))
}
function rank(){
 const judges=tab===2,backers=tab===3
 const entries=judges?job.seats:backers?[{name:'小湾'},{name:'海星'}]:E.miners
 const rows=entries.map((r,i)=>({name:r.name,i,amount:Math.round([s.rewards,s.rents,s.dividends,s.delegated][tab][i]*100)/100})).sort((a,b)=>b.amount-a.amount)
 const order=rows.map((r,i)=>{
  const slot=job.votes.findIndex(v=>v.id===r.i),n=judges?slot<0?-1:3+slot:backers?r.i===0?7:0:r.i
  return [r.amount?rows.findIndex(x=>x.amount===r.amount)+1:'—',n<0?r.name:btn('person',islanders()[n].face+r.name,'plink',n),
   judges?slot<0?'候补':job.seats[r.i].stake+'%':backers?r.i?'40 份':'120 份':s.wins[r.i]+' 单',tab===1?r.amount+' 币':Finance.fmt(r.amount)+' 点']
 })
 show('rank','岛内排行榜','rank',choice('rank-tab',['矿工激励','租金收入','验证所得','委托分红'],tab)+table(['名次','成员',judges?'有效质押':backers?'委托':'接单','累计收益'],order,rows[0].amount?0:-1)+
  note(['矿工的奖励取决于测试表现与共识权重。','租金只给接单矿工，客户验收后才会入账。','验证者个人所得包括节点佣金和自有质押分红。','委托人按支持份额分享节点扣除佣金后的收益。'][tab])+
  '<h3 class="section">岛主成绩</h3><p>已交付 '+s.completed+' 单　预测命中 '+s.right+' 次　累计经验 '+s.xp+'</p>',btn('bank','查看账本')+main('close','返回地图'))
}
function ledger(){
 const list=s.history.length?table(['天数','任务','接单','租金','岛主'],s.history.map(h=>[h.round,h.name,h.winner,h.rent||'暂扣','+'+h.owner])):'<p>完成首单后可对照租金和岛主奖励。</p>'
 show('bank','岛主账本','coin',note('当前余额　<b>'+s.credits+' 岛币</b>','yellow')+
 table(['开岛资金','设施支出','岛主奖励','建设补贴'],[[120,'−'+prices(),'+'+s.ownerTotal,'+'+s.cycles*5]])+
 '<p>每轮的岛主奖励 1 点换 1 岛币，另领 5 岛币建设补贴。租金只给接单矿工。补贴与兑换是游戏设定。</p>'+
 '<h3 class="section">最近 20 单</h3>'+list,btn('rank','排行榜')+main('close','返回地图'))
}
function profile(){
 show('profile','岛主档案','mayor',`<div class="row">${I('mayor',58)}<div><h3>岛主 Lv.${level()}</h3><p>${s.xp} 经验 · 距离下一级还需 ${100-s.xp%100} 经验</p></div></div>
 <h3 class="section">岛屿名称</h3><div class="gap"></div><input type="text" id="newName" value="${esc(s.name)}" aria-label="岛屿名称" maxlength="6"><p>最多 6 个字。子网类型为显卡租赁。</p>`,
 btn('close','取消')+main('rename','保存名称'))
 $('newName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)action('rename')}
}
function settings(){
 show('settings','游戏设置','build',`<div class="cardhead card"><b>建筑标签</b>${btn('labels',s.labels?'隐藏标签':'显示标签','btn mini')}</div>
 <div class="cardhead card"><b>自动运营</b>${s.builds[2]>=0&&s.phase!=='build'?btn('auto',s.auto?'关闭':'开启','btn mini'):badge('建好中继站后开启','light')}</div>
 <p>${saved?'进度自动保存在此浏览器。':'浏览器未开放本地存储，关闭网页后进度会丢失。'}在地图上拖动平移，滚轮或双指缩放。空格键暂停。</p>`,
 btn('reset','重新开岛')+main('close','返回地图'))
}
function help(){
 const pages=[
  '<h3>一座岛就是一个子网</h3><p>作为岛主兼子网开发者，你定义矿工提供的服务、准入门槛与计分方法。先发布五项岛规，再选地建造显卡工坊。</p><h3 class="section">谁来接单？</h3><p>矿工 Miner 带来显卡，通过计算提供价值。外部租客指定预算和显存，岛内矿工按派单偏好竞争。这是本岛设计的一种服务市场。</p>'+note('小实验 · 首单保持低价优先，再对比哪位矿工的网络奖励最高。','yellow'),
  '<h3>验证者会亲自出题</h3><p>验证者 Validator 给准入矿工发送测试向量，检查答案并测速。性能越好，建议权重越高。一个人会为多位矿工分配权重。</p><h3 class="section">为什么要多人评分？</h3><p>每个矿工都有一道由质押支持的权重上限。超过上限的部分会被裁去，剩余权重按质押加权，决定矿工池的分配。</p>'+note('小实验 · 评分时点「全投海星」，结算后查看橙色数字，看有多少权重被裁去。','yellow'),
  '<h3>服务收入和网络激励</h3><p>租客从自己的预算里付租金。网络另有奖励，按周期在岛主、矿工、验证者及其质押者之间分配。验证者提交的权重接近共识，通常更有利于获得分红。</p><p>本作只模拟一个子网内部的竞争。一单代表一个周期，岛主可以用 eTAO 滑杆调整分配。验证侧先留 5 点给根网，剩余部分由三个节点及其质押者分享。根网份额和席位数量是教学设定，省略了历史债券与跨子网分配。</p><p>显卡性能和客户任务是模拟数据。浏览器本地执行小向量验算，不连接钱包或区块链。</p><h3 class="section">继续学习 · 官方文档</h3><p>'+[['矿工','guides/mining'],['验证者','guides/validating'],['Yuma 共识','internals/consensus'],['激励','concepts/emissions']].map(([t,p])=>'<a href="https://www.bittensor.com/docs/'+p+'" target="_blank" rel="noopener">'+t+' ↗</a>').join('')+'</p>'
 ]
 show('help','岛主手册 · Bittensor','book',choice('page',['开岛与挖矿','验证与共识','奖励与进阶'],tab)+'<div class="gap"></div>'+pages[tab],
  btn('close','回到岛上')+(tab<2?main('page','下一页 '+G('arrow',16),tab+1):''))
}


// The same failing sample as day one's standard rig. No user-supplied code is evaluated.
function lab(pick){
 const base=E.run(),example=base.votes[0].checks[0].samples[1]
 const {a,b,expected}=example,answers=['a.length - 1','a.length','a.length + 1']
 const solved=!!s.fixedFrom
 const n=solved?1:pick
 const limit=n<0?a.length-1:a.length+n-1
 let actual=0
 for(let i=0;i<limit;i++)actual+=a[i]*b[i]
 const after=E.run(1,E.defaults,[0,0,0],null,false,true)
 const gain='以首日默认比例 18 / 41 / 41 复测，海星的矿工奖励从 '+base.rows[0].reward+' 增至 '+after.rows[0].reward+' 点，租金仍为 '+after.rent+' 币。'
 const feedback=solved?note('补丁已保存，从第 '+s.fixedFrom+' 天起修复标准档漏算。加速档过热仍需要水冷站。'+gain,'good')
 :n===1?note('验算通过！三项都参与了计算。'+gain,'good')
 :n===0?note('还是只算了两项。漏掉末项 '+a[2]+' × '+b[2]+'，结果少了 '+a[2]*b[2]+'。','yellow')
 :n===2?note('循环多走了一步。下标 3 越界，结果变为 NaN。再试一次。','yellow')
 :note('当前程序只返回 '+example.actual+'，标准答案是 '+expected+'。改变循环上限，看看漏算了哪一项。')
 const pairs=a.map((v,i)=>`<span class="pair ${i>=limit?'skipped':''}">${v} × ${b[i]}</span>`).join(' + ')
 const footer=btn(settled()?'report':'miners',settled()?'返回账单':'返回工坊')+
 (solved?main('close','回到岛上'):main('fix','应用补丁 +30 经验',0,n!==1))
 show('lab','矿工排错 · 修复漏算','build',
  `<p>重现海星标准档的故障。验证者给出两组数，矿工要把相同位置的数相乘，再把所有乘积相加。</p>
  <div class="card"><div class="pairs">${pairs} = <b>${actual}</b></div>
  <pre>let sum = 0
for (let i = 0; i &lt; <mark>${answers[Math.max(0,n)]}</mark>; i++) {
  sum += a[i] * b[i]
}</pre>
  <p>a.length 表示数组长度。下标从 0 开始。</p></div>
  <h3 class="section">循环上限应该填什么？</h3><div class="gap"></div>${choice('tryFix',answers,n,solved)}<div class="gap"></div>`+feedback,footer)
}

