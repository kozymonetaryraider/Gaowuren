// 运行 node island/test-economy.mjs，不依赖浏览器与第三方模块。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInThisContext} from 'node:vm'

const source = readFileSync(new URL('./economy.js', import.meta.url), 'utf8')
const E = runInThisContext('(() => {' + source + '; return Economy })()')
const sum = values => values.reduce((a,b) => a+b,0)
const choices = (n,size) => Array.from({length:size},(_,i) => Math.floor(n/3**i)%3)
const paid = (values,amount) => {
  assert(values.every(x => Number.isInteger(x) && x>=0))
  assert.equal(sum(values),amount)
}

const first = E.run()
assert.equal(first.winner,0)
assert.equal(first.rent,48)
assert.deepEqual(first.rows.map(r => r.reward),[7,15,19])
assert.deepEqual(first.votes.map(v => v.reward),[16,15,10])
assert.deepEqual(first.rows.map(r => r.cap),[17,36,47])
assert.deepEqual(first.votes[0].clipped,[15,33,47])
assert.equal(first.votes[0].checks[0].samples[1].ok,false)
assert.equal(first.votes[2].checks[0].samples[1].ok,true)
assert.equal(E.run(1,[0,1,1,0,0]).winner,2)
assert.equal(E.run(1,[0,2,1,0,0]).winner,1)
assert.equal(E.run(1,[1,0,1,0,0]).winner,1)
assert.equal(E.run(1,[2,0,1,0,0]).winner,2)
assert.equal(E.run(1,[0,0,0,0,2]).votes[0].checks[0].pass,true)
assert.equal(E.run(1,[0,0,2,0,1]).votes[0].checks[0].pass,true)
assert.notDeepEqual(E.run(1,[0,0,1,1,0]).rows.map(r => r.reward), first.rows.map(r => r.reward))
const strict = E.run(1,[0,0,1,0,1])
assert.equal(strict.votes[0].checks[0].pass,false)
assert.equal(strict.rows[0].reward,0)
assert.equal(strict.rows[0].rent,48)
assert.equal(E.run(1,E.defaults,[2,0,0]).votes[0].checks[0].hits,3)
assert.equal(E.run(1,E.defaults,[1,0,0]).rows[0].time,4)
assert.deepEqual(E.run(1,E.defaults,[0,0,0],[0,0,0]),first)

const biased = E.run(1,E.defaults,[0,0,0],[1,0,0])
assert.deepEqual(biased.votes[0].weights,[100,0,0])
assert.deepEqual(biased.votes[0].clipped,[19,0,0])
assert(biased.votes[0].reward<first.votes[0].reward)
assert.equal(biased.winner,first.winner)
assert.equal(biased.rent,first.rent)
assert.deepEqual(biased.votes[0].suggested,first.votes[0].weights)
assert.deepEqual(E.run(1,E.defaults,[0,0,0],[10,0,0]),biased)
assert.deepEqual(E.run(),first)

function verify(result, config) {
  const {rows,votes,winner,rent,order,owner,total,minerPool,validatorPool} = result
  assert.equal(total,100)
  assert.equal(owner+minerPool+validatorPool,total)
  paid(rows.map(r => r.share),100)
  paid(rows.map(r => r.reward),minerPool)
  paid(votes.map(v => v.reward),validatorPool)
  assert(rows[winner].eligible)
  assert.equal(rows[winner].cost,rent)
  assert.equal(rows[winner].rent,rent)
  assert(rent<=order.budget)
  paid(rows.map(r => r.rent),rent)
  const metric = r => [r.cost,r.time,-r.uptime][config[1]]
  assert.equal(metric(rows[winner]),Math.min(...rows.filter(r => r.eligible).map(metric)))
  for (const vote of votes) {
    paid(vote.weights,100)
    assert.equal(vote.trust,sum(vote.clipped))
    assert.equal(vote.clipped.length,rows.length)
  }
  for (const row of rows) {
    const i = row.i
    assert.equal(row.admitted,row.mem>=[16,24,32][config[0]])
    assert.equal(row.eligible,row.admitted && row.mem>=order.mem && row.cost<=order.budget)
    if (!row.admitted) assert.equal(row.reward,0)
    const support = f => sum(votes.filter(v => f(v.weights[i])).map(v => v.stake))
    assert(support(w => w>=row.cap)>=50)
    assert(support(w => w>row.cap)<50)
    for (const v of votes) {
      assert.equal(v.clipped[i],Math.min(row.cap,v.weights[i]))
      const {samples,hits,count,pass} = v.checks[i]
      assert.equal(count,row.admitted ? [1,3,5][config[2]] : 0)
      assert.equal(count,samples.length)
      assert.equal(hits,samples.filter(s => s.ok).length)
      assert.equal(pass,count>0 && hits/count>=[0.6,0.8,1][config[4]])
      if (!pass) assert.equal(v.suggested[i],0)
      for (const p of samples) {
        assert.equal(p.expected,sum(p.a.map((a,j) => a*p.b[j])))
        assert.equal(p.ok,p.expected===p.actual)
      }
    }
  }
}

const fixed=E.run(1,E.defaults,[0,0,0],null,false,true)
assert.equal(fixed.votes[0].checks[0].hits,3)
assert(fixed.rows[0].reward>first.rows[0].reward)
assert.equal(fixed.rent,first.rent)
const hot=E.run(1,E.defaults,[1,1,0],null,false,true)
const cool=E.run(1,E.defaults,[1,1,0],null,true,true)
assert.equal(hot.votes[0].checks[0].hits,2)
assert.equal(cool.votes[0].checks[0].hits,3)
// 穷举 6 份订单 × 243 套岛规 × 27 组矿工配置，并逐一用极端票复测。
let tested = 0
for (let round=1; round<=6; round++) {
  for (let n=0; n<3**5; n++) {
    const config = Object.freeze(choices(n,5))
    for (let m=0; m<3**3; m++) {
      const modes = Object.freeze(choices(m,3))
      const auto = E.run(round,config,modes)
      verify(auto,config)
      const skew = E.run(round,config,modes,[100,0,0])
      verify(skew,config)
      assert.equal(auto.winner,skew.winner)
      assert.equal(auto.rent,skew.rent)
      tested++
    }
  }
}
console.log(`${tested} 组配置全部通过，含自动评分、极端权重、抽检验算、接单条件与资金守恒。`)
