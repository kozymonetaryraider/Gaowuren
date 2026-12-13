// 运行 node island/test-flow.mjs。只隔离渲染与浏览器 API，业务状态机使用原脚本。
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'
import assert from 'node:assert/strict'

const scripts=['economy','finance','people','incident','game'].map(name=>[
  name+'.js',readFileSync(new URL(name+'.js',import.meta.url),'utf8')
])
const noop=()=>{}
function load(storage){
  const els=new Map()
  function element(id){
    if(!els.has(id))els.set(id,{
      style:{},dataset:{},open:false,scrollTop:0,value:'0',innerHTML:'',
      children:Array.from({length:5},()=>({style:{}})),classList:{toggle:noop,add:noop,remove:noop},
      querySelector:key=>element(id+' '+key),querySelectorAll:()=>[],
      addEventListener:noop,setAttribute:noop,getAttribute:noop,scrollIntoView:noop,
      getContext:()=>({}),toDataURL:()=>'',focus:noop,
      close(){this.open=false},showModal(){this.open=true}
    })
    return els.get(id)
  }
  const ctx=createContext({
    document:{getElementById:element,createElement:element,addEventListener:noop},
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
    requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,clearTimeout:noop,
    fx:{enable:noop,play:noop,unlock:noop},Sprites:{person:noop},Art:{icon:()=>'',glyph:()=>''},
    createWorld:()=>({mark:noop,project:noop,draw:noop,zoom:noop,follow:noop}),
    Atlas:{active:()=>false,enter:noop,refresh:noop,handle:noop}
  })
  for (const [filename,source] of scripts)runInContext(source,ctx,{filename})
  return runInContext('({get s(){return s},get job(){return job},action,tick,modal,finish,prices,resolveIncident})',ctx)
}
const copy=a=>JSON.parse(JSON.stringify(a))
const units=n=>Math.round(n*100)
const sum=a=>a.reduce((a,b)=>a+b,0)
const ledger=s=>copy({
  completed:s.completed,cycles:s.cycles, credits:s.credits, owner:s.ownerTotal, xp:s.xp,
  miners:s.rewards, validators:s.dividends,delegates:s.delegated,rent:s.rents,
  wins:s.wins,history:s.history
})

function exercise(cooling){
  const storage=new Map()
  let game=load(storage)
  const act=(id,n=0)=>game.action(id,n)
  const phase=p=>assert.equal(game.s.phase,p,'预期阶段 '+p+'，实际 '+game.s.phase)
  const reload=()=>{
    const before=ledger(game.s),stage=game.s.phase
    game=load(storage)
    phase(stage)
    assert.deepEqual(ledger(game.s),before,'刷新不能改变账本')
  }
  function build(k){
    act('build');act('plan',k);act('plot',k);act('place',k)
    phase('build');game.tick()
    if(k===0){phase('arrival');game.tick()}
    phase('ready')
  }
  function delegate(n){
    act('fin-stake');act('fin-node',3);act('fin-amount',n);act('fin-pledge');act('close')
  }
  function publishSplit(n){
    act('fin-open');act('fin-preset',n);act('fin-save');act('close')
  }
  function deliver(day,manual=false){
    phase('ready')
    assert.equal(game.s.round,day)
    const before=ledger(game.s)
    if(game.s.auto)game.tick()
    else {act('orders');act('launch')}
    phase('work')
    const config=copy([game.s.split,game.s.backing,game.s.transfer])
    publishSplit(2)
    act('fin-stake');act('fin-node',0);act('fin-pledge');act('close')
    assert.deepEqual(copy([game.s.split,game.s.backing,game.s.transfer]),config,'派单后不能改分配和委托')
    game.tick();phase('test')
    game.tick();phase('vote')
    if(manual){act('verify');act('biased');act('submit')}
    else if(game.s.auto)game.tick()
    else act('suggest')
    phase('consensus')
    game.tick();phase('pay')
    assert.deepEqual(ledger(game.s),before,'播放发奖动画时不提前入账')
    const j=copy(game.job)
    game.tick()
    phase(day===3?'complaint':'receipt')
    const after=ledger(game.s)
    assert.equal(after.completed,day===3?2:day)
    assert.equal(after.owner-before.owner,j.owner)
    assert.equal(after.cycles,day)
    assert.equal(after.credits,120-game.prices()+after.owner+5*day)
    assert.equal(after.credits-before.credits,5+j.owner)
    const personal=[0,0,0,0]
    j.votes.forEach(v=>{personal[v.id]=v.personal})
    for(const [field,expected] of [['miners',j.rows.map(r=>r.reward)],['validators',personal],['delegates',j.delegates]]){
      assert.deepEqual(after[field].map((n,i)=>units(n-before[field][i])),expected.map(units),field+' 按人只入账一次')
    }
    const distributed=after.owner+sum(after.miners)+sum(after.validators)+sum(after.delegates)+day*j.root
    assert.equal(units(distributed),day*10000,'累计网络分配守恒')
    assert.equal(sum(after.rent)-sum(before.rent),day===3?0:j.rent)
    game.finish()
    assert.deepEqual(ledger(game.s),after,'重复发奖调用不能重复入账')
    return j
  }

  phase('charter')
  publishSplit(1)
  publishSplit(2)
  assert.deepEqual(copy(game.s.split),[10,60,30],'同周期不能重复发布')
  act('rules');act('publish');phase('plan')
  build(0)
  delegate(1)
  assert.equal(game.s.transfer,0,'未完成首单，委托只能试算')
  deliver(1)
  assert.equal(sum(game.s.rents),48)
  delegate(1)
  assert.equal(game.s.transfer,0,'已结算账单不能回改')
  act('next');phase('ready')
  if(cooling)build(1)
  delegate(0)
  assert.equal(game.job.seats[3].power,100)
  assert.equal(game.job.seats[3].active,false)
  delegate(1)
  assert.equal(game.job.votes[2].id,3,'海星超越北辰取得第 3 席')
  publishSplit(0)
  assert.deepEqual(copy(game.s.split),[18,41,41])
  reload()
  const second=deliver(2,true)
  assert.deepEqual(second.votes[0].weights,[100,0,0])
  assert(second.votes[0].trust<100)
  act('next')
  if(!cooling){
    build(2)
    act('auto')
    assert(game.s.auto)
  }
  const third=deliver(3)
  const hold=ledger(game.s)
  assert.equal(hold.history[0].rent,0)
  assert.equal(third.winner,2)
  assert(third.votes.every(v=>v.checks[third.winner].pass),'第三单应通过三次短测')
  act('next');game.tick()
  phase('complaint')
  for(let i=0;i<9;i++){act('person',i);act('close')}
  act('case')
  assert.equal(game.s.caseLog.id,'GPU-0003')
  act('case-resolve')
  phase('complaint')
  act('case-judge',2)
  act('case-benchmark')
  for(const miss of [0,1]){
    act('case-test',miss)
    assert.equal(game.s.caseStage,1)
    assert.match(game.modal.innerHTML,/客户验收失败/)
  }
  act('case-test',2)
  assert.equal(game.s.caseStage,2)
  reload();act('case')
  assert.equal(game.s.caseStage,2)
  if(!cooling){
    act('case-fix',1)
    assert.equal(game.s.caseStage,2,'未建水冷站不能接回水冷管')
  }
  act('case-fix',cooling?1:0)
  assert.equal(game.s.caseStage,3)
  assert.equal(game.s.remedy,cooling?'接回水冷管':'调低功率档')
  assert.deepEqual(ledger(game.s),hold,'改评测和两次复测不发奖')
  reload();act('case')
  act('case-resolve');phase('receipt')
  const paid=copy(hold)
  paid.completed++
  paid.xp+=30
  paid.rent[third.winner]+=third.rent
  paid.history[0].rent=third.rent
  paid.history[0].xp+=30
  assert.deepEqual(ledger(game.s),paid,'验收只补客户租金和结案经验')
  for(const id of ['case-resolve','case','case-compare','case-resolve','report','verify','close'])act(id)
  game.resolveIncident();game.finish()
  reload()
  assert.deepEqual(ledger(game.s),paid,'重复提交、回看、刷新仍只结案一次')
  if(game.s.auto)game.tick()
  else act('next')
  act('next')
  phase('ready')
  assert.equal(game.s.round,4)
  act('case');act('case-resolve');act('close')
  assert.deepEqual(ledger(game.s),paid,'次日回顾不能改变历史入账')
  act('person',6);act('duty');act('close')
  assert.equal(game.s.ownerDuty,true)
  assert(game.job.loadCheck.passed)
  const fourth=deliver(4)
  assert.equal(game.s.dutyTotal,fourth.votes[0].personal)
  act('duty')
  assert.equal(game.s.ownerDuty,true,'已派单不能改变节点管理人')
  reload()
  assert.equal(game.s.dutyTotal,fourth.votes[0].personal,'兼任所得只是节点分红的个人明细')
  assert.deepEqual(ledger(game.s).history.slice(1),paid.history)
  assert.equal(game.s.history.length,4)
}
exercise(false)
exercise(true)
console.log('两条四日流程通过。已覆盖委托换席、偏票、第三单投诉、存档恢复、两种维修、验收补款和防重复入账。')
