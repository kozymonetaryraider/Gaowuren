// Cards always read this order's snapshot. A pre-settlement preview never credits a wallet.
function ticket(){return 'GPU-'+String(s.round).padStart(4,'0')}
function temp(i){
 const r=job.rows[i]
 if(!online()||!r.admitted)return 32
 if(i===2&&s.round===3&&((s.phase==='work'&&progress()>.33)||['test','vote','consensus','pay','complaint','receipt'].includes(s.phase)))
  return (s.fixedLoad||s.caseStage===3)?(s.remedy.includes('水冷')?68:75):90
 if(job.loadCheck&&job.winner===i&&['test','vote','consensus','pay','receipt'].includes(s.phase))return job.loadCheck.peak
 const load=s.phase==='work'&&job.winner===i?progress():s.phase==='test'?.6:0
 return Math.round(42+load*([28,41,15][r.mode]-(s.builds[1]>=0?10:0)))
}
function apiLog(){
 const o=job.order,stage=s.phase==='complaint'?'验收退回 · 暂扣租金':settled()?'200 OK · 已验收':s.phase==='ready'?'202 Accepted · 等待派单':active()?'202 Accepted · 处理中':'等待港口开放'
 const call=`POST /v1/gpu/jobs
{"id":"${ticket()}", "vram_gb":${o.mem},
 "batches":${o.work}, "budget":${o.budget}${s.round===3?',\n "duration_min":30, "min_clock_pct":85':''}}
GET /v1/gpu/jobs/${ticket()}`
 return `<details class="ticket"><summary>${ticket()} · 模拟 API 请求</summary><pre>${call}</pre><b>${stage}</b>${active()||settled()?'<p>工坊 → '+job.rows[job.winner].name+' · 预计用时 '+job.rows[job.winner].time+' 小时</p>':''}<p>船把租客的请求送到港口。工坊按岛规分派，结果随船送回。租客验收服务，验证者独立评测矿工。</p></details>`
}
function islanders(){
 const jobs=['矿工','验证者','岛主','质押者','租客'],kinds=['miner','judge','owner','local','local']
 return [...job.rows.map(m=>m.name),...job.votes.map(v=>v.name),'岛主 · 你','小湾',job.order.client].map((name,i)=>{
  const k=i<3?0:i<6?1:i-4
  return {name,k,role:jobs[k],face:portrait(kinds[k],i<6?i%3:i===8?1:0)}
 })
}
function roster(){
 const cards=islanders().map(({name,k,role,face},i)=>btn('person',face+'<b>'+name+'</b><small>'+role+'</small>','portrait-card c'+k,i)).join('')
 show('crew','岛民与访客','mayor','<div class="residents">'+cards+'</div><p>点一张卡看看这个人在忙什么。海星还委托了灯塔，获得席位后也能兼职验证。</p>'+note('同一个人可以承担多个角色。更改小湾的委托，观察第三个验证席位和海星的身份变化。'),btn('fin-stake','查看委托')+main('close','回到岛上'))
}
function person(i){
 const {name,k,role,face}=islanders()[i],o=job.order,fmt=Finance.fmt
 const paying=s.phase==='pay',paid=settled()||s.phase==='complaint'||paying,price=settled()||paying&&!job.dispute?job.rent:0
 const checks=['consensus','pay','receipt','complaint'].includes(s.phase)
 const dual=job.votes.find(v=>v.id===3)
 let say,subtitle,rows,desc,goal,percent,link
 const points=n=>paid?'+'+fmt(n)+' 点':'待结算'
 if(k===0){
  const r=job.rows[i],seat=job.seats[3],onDuty=(active()||settled())&&job.winner===i
  subtitle=i===0?'矿工 · 质押者'+(dual?' · 验证者':''):'矿工 · Miner'
  say=!online()?'显卡打包好了，就等工坊开门！':!r.admitted?'显存没过门槛，我得升级设备了。':onDuty?s.phase==='complaint'?'短测明明过了，怎么还被退回了？':settled()?'收到租金了！下次还找我。':'正在赶「'+o.name+'」这单。':['小卡也有优势，我的报价低。','在线率 99%，断线可要赔口碑。','大单交给我，小心机房太热。'][i]
  const extra=i===0?job.delegates[1]+(dual?.personal||0):0
  rows=[['随身显卡',r.model+' · '+r.mem+' GB'],['工况',E.modes[r.mode]+'档 · '+temp(i)+'°C'],['本轮租金',!paid?'待验收':onDuty&&!price?'暂扣':(onDuty?price:0)+' 岛币'],['个人网络所得',points(r.reward+extra)]]
  desc='每小时 '+r.speed+' 批，报价 '+r.price+' 岛币。累计接单 '+s.wins[i]+' 次，获得 '+s.rents[i]+' 岛币租金。'
  if(onDuty&&s.phase==='work')desc+=' 正在计算第 '+Math.max(1,Math.ceil(o.work*progress()))+' / '+o.work+' 批。'
  if(checks&&r.admitted)desc+=' 抽检 '+job.votes.map(v=>v.name+' '+v.checks[i].hits+'/'+v.checks[i].count).join('、')+'。'
  if(i===0){
   desc+=' 已委托灯塔 40 份。'+(paid?'本轮挖矿 '+fmt(r.reward)+' 点，委托 '+fmt(job.delegates[1])+' 点'+(dual?'，验证 '+fmt(dual.personal)+' 点':'')+'。':'')
   goal=seat.active?'已兼任验证者 · 排名第 '+seat.rank:'验证席位 · '+seat.power+' 份，需至少 100 份且排名前三'
   percent=seat.active?100:Math.min(95,seat.power/110*100)
   link=main('fin-stake','查看席位')
  }else{
   goal='接单能手 · 已接 '+s.wins[i]+' / 5 单';percent=s.wins[i]*20
   link=main('miners','设备档位')
  }
 }else if(k===1){
  const v=job.votes[i-3]
  subtitle=i===3&&s.ownerDuty?'验证者 · 岛主兼任':v.id===3?'验证者 · 兼任矿工':'验证者 · Validator'
  say=s.phase==='complaint'?'我们漏测了哪种情况？':s.phase==='test'?'放大镜就位，再算一遍！':['给高分，也得拿出证据。','我会自己出题，再跟大家对答案。','我在第三个检测台值班。'][i-3]
  rows=[['有效质押',v.power+' 份 · '+v.stake+'%'],['本轮信任',checks?v.trust+'%':'等待共识'],['节点获配',points(v.reward)],['个人验证所得',points(v.personal)]]
  desc='节点收取 '+v.fee+'% 佣金，其余按自有和委托份额分配。信任是裁剪后保留的权重总和。累计验证所得 '+fmt(s.dividends[v.id])+' 点。'
  desc+=' 其中本轮佣金 '+points(v.commission)+'，自有质押分红 '+points(v.selfIncome)+'。'
  goal='验证许可 · 排名第 '+v.rank+'，跌出前三失去席位'
  percent=v.power/Math.max(...job.seats.map(x=>x.power))*100
  link=main('verify',s.phase==='vote'?'参与打分':'查看验证')
 }else if(k===2){
  subtitle=s.ownerDuty?'岛主 · 兼任验证者':'岛主 · Subnet Owner'
  say='我定下的规则，能招来什么样的矿工？'
  rows=[['管理子网',esc(s.name)],['建设余额',s.credits+' 岛币'],['奖励比例',job.owner+'%'],['本轮所得',points(job.owner)]]
  desc=s.ownerDuty?'你在经营子网的同时操作灯塔节点。本轮验证所得 '+points(job.votes[0].personal)+'，累计 '+fmt(s.dutyTotal)+' 点。已计入灯塔，不重复发放。':'你负责制定规则和评测标准。派单前可以接管灯塔的验证工作，拿到节点佣金。'
  goal='岛主 Lv.'+level()+' · 距下一级还差 '+(100-s.xp%100)+' 经验';percent=s.xp%100
  link=btn('profile','改名')+main('fin-open','奖励分账')
 }else if(k===3){
  subtitle='质押者 · Staker'
  say='我的委托，能让谁坐上验证席？'
  rows=[['委托总额','120 份'],['支持节点',job.seats.filter(v=>v.xw).map(v=>v.name+v.xw).join(' / ')],['累计分红',fmt(s.delegated[0])+' 点'],['本轮分红',points(job.delegates[0])]]
  desc='支持验证者，按委托份额分享扣除佣金后的收益。如果支持的节点失去席位，这部分委托本轮没有分红。'
  goal=s.completed?'已解锁调整委托 · 每次派单前可改':'完成首单后可调整委托';percent=s.completed?100:0
  link=main('fin-stake','模拟委托')
 }else{
  subtitle='外部租客 · API Client'
  say=s.phase==='complaint'?'才跑十分钟，算力怎么只剩六成？':settled()?'结果收到了，验收通过！':o.desc
  rows=[['任务',o.name],['最低显存',o.mem+' GB'],['需求',o.work+' 批'],['租赁预算',o.budget+' 岛币']]
  desc=(s.round===3?'要求连续运行 30 分钟，频率始终 ≥ 85%。':'')+(settled()?'已向'+job.rows[job.winner].name+'支付 '+price+' 岛币。':'按交付结果验收，验收后支付租金。')
  link=main(s.phase==='complaint'?'case':'orders',s.phase==='complaint'?'处理投诉':settled()?'查看账单':'查看订单')
 }
 const canFind=i>=3&&i<8||i<3&&online()||i===8&&online()
 const switches=(i===0&&dual?btn('person','切到海星的验证身份','btn mini',5):i===5&&dual?btn('person','切到海星的矿工身份','btn mini',0):i===6?btn('duty',s.ownerDuty?'交还灯塔验证席':'兼任灯塔验证者','btn mini','',locked())+btn('rules','子网管理','btn mini'):i===3&&s.ownerDuty?btn('person','切到岛主身份','btn mini',6):'')
 const body=`<div class="person-card c${k}"><div class="pc-face">${face}<div><small>${subtitle}</small><h3>${name}</h3></div></div><div class="pc-quote">“${say}”</div><div class="pc-facts">${rows.map(([label,value])=>'<div><small>'+label+'</small><b>'+value+'</b></div>').join('')}</div><p>${desc}</p>${switches?'<div class="role-swap">'+switches+'</div>':''}${paying?'<p>结算中 · 以上为本轮预计金额。</p>':''}${k===4?apiLog():'<div class="pc-goal">'+goal+track(percent)+'</div>'}</div>`
 show('person',role+'名片',['gpu','shield','mayor','coin','mail'][k],body,btn('crew','全员')+(canFind?btn('follow','跟随','btn',i):'')+link)
}
