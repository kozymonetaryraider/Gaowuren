// node island/test-finance.mjs
import {readFileSync} from 'node:fs'
import {runInThisContext} from 'node:vm'
import assert from 'node:assert/strict'

const code=['economy','finance'].map(f=>readFileSync(new URL(f+'.js',import.meta.url),'utf8')).join('\n')
const {F,E}=runInThisContext('(()=>{'+code+'; return {F:Finance,E:Economy} })()')
const state={...F.initial(),round:1,rules:E.defaults,modes:[0,0,0],builds:[0,-1,-1]}
const cents=n=>Math.round(n*100)
const paid=(a,total)=>{
  for(const n of a) assert(Number.isFinite(n)&&n>=0&&Math.abs(n-cents(n)/100)<1e-7)
  assert.equal(a.reduce((s,n)=>s+cents(n),0),cents(total))
}
function verify(j){
  const {owner,minerPool,validatorPool,votes,seats,delegates,rows,root,rent}=j
  assert.equal(root,5)
  paid([owner,minerPool,validatorPool],100)
  paid(rows.map(r=>r.reward),minerPool)
  paid(rows.map(r=>r.share),100)
  paid(rows.map(r=>r.rent),rent)
  paid(votes.map(v=>v.reward),validatorPool-root)
  paid(votes.map(v=>v.stake),100)
  paid([owner,...rows.map(r=>r.reward),root,...votes.map(v=>v.personal),...delegates],100)
  assert.equal(votes.length,3)
  assert.equal(seats.filter(v=>v.active).length,3)
  assert.equal(seats.reduce((x,v)=>x+v.power,0),480)
  assert.equal(seats.reduce((x,v)=>x+v.hx,0),40)
  assert.equal(seats.reduce((x,v)=>x+v.xw,0),120)
  for(const v of votes){
    assert(seats[v.id].active&&v.rank<=3&&v.power>=100)
    paid([v.personal,...v.delegates],v.reward)
    paid([v.selfIncome,v.commission],v.personal)
    assert(Math.abs(v.commission-v.reward*v.fee/100)<=0.005001)
    assert.equal(v.trust,v.clipped.reduce((x,w)=>x+w,0))
  }
  delegates.forEach((p,i)=>paid(votes.map(v=>v.delegates[i]),p))
  rows.forEach((r,i)=>{
    const support=test=>votes.filter(v=>test(v.weights[i])).reduce((n,v)=>n+v.power,0)
    const half=support(()=>true)/2
    assert(support(w=>w>=r.cap)>=half && support(w=>w>r.cap)<half)
  })
}
const first=F.run(state)
verify(first)
assert.equal(first.rent,48)
assert.deepEqual(first.votes.map(v=>v.stake),[40,35,25])
assert.deepEqual(first.votes[0].delegates,first.delegates)
assert.equal(first.votes[0].selfIncome,0)
const biased=F.run(state,[100,0,0])
assert.deepEqual(biased.votes[0].clipped,[19,0,0])
assert(biased.votes[0].personal<first.votes[0].personal)
assert.deepEqual(F.run(state),first)

// 仅改变预算。保留客户、测量和权重，观察兼职矿工的两项收入反向变化。
const recruit=F.allocate(first,{...state,split:[10,60,30]})
assert.equal(recruit.rent,first.rent)
assert(recruit.rows[0].reward>first.rows[0].reward)
assert(recruit.delegates[1]<first.delegates[1])
assert.deepEqual(recruit.votes.map(v=>v.weights),first.votes.map(v=>v.weights))
assert.deepEqual(first,F.run(state))
const move=transfer=>F.run({...state,backing:3,transfer})
assert.equal(move(20).seats[3].power,100)
assert.equal(move(20).seats[3].rank,4)
assert.equal(move(20).seats[3].active,false)
assert.equal(move(30).seats[2].active,false)
assert.equal(move(30).votes[2].id,3)
assert(move(30).votes[2].personal>0)
assert(move(30).delegates[1]>0)
assert.deepEqual(move(30).rows.map(r=>r.rent),first.rows.map(r=>r.rent))
assert.deepEqual(F.allocate(move(40),state),first)

const all=[]
let slides=0
for(let a=0;a<=33;a++)for(let b=33;b<=94;b++){
  const split=[a,b,100-a-b]
  if(!F.valid(split))continue
  all.push(split)
  for(const pin of [-1,0,1,2])for(const i of [0,1,2]){
    const [lo,hi]=F.limits(split,i,pin)
    for(const input of [-5,lo,Math.round((hi+lo)/2),hi,105]){
      const out=F.adjust(split,i,input,pin)
      assert(F.valid(out))
      assert.equal(out[i],Math.min(hi,Math.max(lo,input)))
      if(pin!==-1)assert.equal(out[pin],split[pin])
      slides++
    }
  }
}
for(const bad of [[0,95,5],[34,33,33],[0,49,51],[15,34,50],[18,32,50]])
  assert.equal(F.valid(bad),false)
let count=0
for(const split of all){
  for(const [backing,transfer] of [[0,0],...[1,2,3].flatMap(i=>[20,30,40].map(n=>[i,n]))]){
    const scenario={...state,split,round:1+(count%6),backing,transfer}
    const j=F.run(scenario,count%3===1?[100,0,0]:null)
    verify(j)
    count++
  }
}
for(const modes of [[0,1,1],[1,2,1],[2,0,2]]){
  for(const cooled of [-1,1])for(const fixedFrom of [0,1])for(const rules of [[0,0,1,0,1],[2,0,2,0,2],[0,2,1,1,1]]){
    const data={...state,builds:[0,cooled,-1],fixedFrom}
    const j=F.run(data,[100,0,0],modes,rules)
    verify(j)
    assert.deepEqual(j.votes[0].checks,E.run(1,rules,modes,[100,0,0],cooled!==-1,fixedFrom===1).votes[0].checks)
  }
}
console.log('通过 '+slides+' 次滑动与锁定，'+all.length+' 套分配 × 10 种委托 = '+count+' 次结算。网络分配、节点二次分配和独立租金均守恒。')
