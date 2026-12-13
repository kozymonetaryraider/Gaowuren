// 显卡岛的本地教学模型。游戏把一单当作一个结算周期，租金和激励分开记账。
// https://www.bittensor.com/docs/concepts/emissions
// https://www.bittensor.com/docs/internals/consensus
const Economy = (() => {
  const rules = [
    {name:'显存门槛', options:['16 GB','24 GB','32 GB'], hint:'低于门槛的显卡不能接单，也不参加本轮评分。'},
    {name:'派单偏好', options:['低价','速度','稳定'], hint:'从符合租客要求的矿工中，按总价、用时或在线率择优。'},
    {name:'抽检批次', options:['1 批','3 批','5 批'], hint:'每位验证者独立出题。多测几批，更容易发现偶发的计算错误。'},
    {name:'评分重点', options:['速度','性价比','稳定'], hint:'按实测速度、每币算力或在线率计分，再乘以抽检正确率。'},
    {name:'合格线', options:['60%','80%','100%'], hint:'抽检正确率低于合格线时，该验证者会给出零分。'}
  ]
  const defaults = [0,0,1,0,0]
  const modes = ['标准','加速','节能']
  // 速度以每小时完成的批次计，报价为每小时的岛币数。性能来自教学设定。
  const miners = [
    {name:'海星', model:'G16', mem:16, speed:16, price:8,  uptime:95},
    {name:'珊瑚', model:'G24', mem:24, speed:24, price:15, uptime:99},
    {name:'白鲸', model:'G48', mem:48, speed:32, price:24, uptime:97}
  ]
  const validators = [
    {name:'灯塔',stake:40}, {name:'南风',stake:35}, {name:'北辰',stake:25}
  ]
  const missions = [
    ['云海渲染','云帆影社','为飞艇节渲染一段穿过云海的镜头。',16,96,110],
    ['鲸歌降噪','深蓝电台','从海浪声里分离出座头鲸的歌声。',24,120,120],
    ['风暴预测','海角气象站','分析卫星云图，预测明天的风暴路径。',32,144,150],
    ['星图拼接','月湾天文台','把长曝光照片拼成一张夏季星图。',16,80,80],
    ['珊瑚普查','浅滩研究所','标记潜水相机拍到的每一片珊瑚礁。',24,160,150],
    ['灯会海报','灯塔美术馆','绘制能印在热气球上的巨幅海报。',16,108,115]
  ]
  function order(round = 1) {
    const [name, client, desc, mem, work, budget] = missions[(round - 1) % missions.length]
    return {name,client,desc,mem,work,budget}
  }

  // 最大余数法。只在实际需要展示整数的环节按比例分配，尾差不会增发岛币。
  function split(amount, scores) {
    const sum = scores.reduce((a,b) => a+b, 0)
    const exact = scores.map(s => amount*s/sum)
    const parts = exact.map(Math.floor)
    const byRemainder = parts.map((n,i) => ({i, extra:exact[i]-n})).sort((a,b) => b.extra-a.extra)
    const rest = amount - parts.reduce((a,b) => a+b, 0)
    for (let k=0; k<rest; k++) parts[byRemainder[k].i]++
    return parts
  }

  function quote(i, mode, minimum, job) {
    const m = miners[i]
    const speed = m.speed + [0,8,-4][mode]
    const price = [m.price, Math.ceil(m.price*1.4), Math.floor(m.price*0.7)][mode]
    const uptime = Math.min(100,m.uptime+[0,-6,2][mode])
    const time = Math.ceil(job.work/speed)
    const cost = time * price
    const admitted = m.mem >= minimum
    const reason = !admitted ? '低于岛规门槛' : m.mem < job.mem ? '租客要求 '+job.mem+' GB' :
      cost > job.budget ? '超出租客预算' : '可接单'
    return {...m, i, mode, speed,price,uptime,time,cost,admitted,
      eligible:admitted && m.mem>=job.mem && cost<=job.budget, reason, rent:0}
  }

  // 客户向一个矿工租卡。允许合规但未中标的矿工参与独立的网络测试。
  function match(rows, preference) {
    const metrics = r => [r.cost,r.time,-r.uptime]
    const priority = [...new Set([preference,0,1,2])]
    const eligible = rows.filter(r => r.eligible)
    eligible.sort((a,b) => {
      for (const k of priority) {
        const diff = metrics(a)[k] - metrics(b)[k]
        if (diff) return diff
      }
      return a.i-b.i
    })
    const [winner,next] = eligible
    const criterion = next && priority.find(k => metrics(winner)[k]!==metrics(next)[k])
    const why = !next ? '只有它满足接单条件' :
      criterion===undefined ? '同等条件下最先挂牌' :
      [`总价最低（${winner.cost} 币）`,`用时最短（${winner.time} 小时）`,`在线率最高（${winner.uptime}%）`][criterion]
    winner.rent = winner.cost
    winner.reason = '已接单'
    return {winner:winner.i, reason:winner.name+'接单，'+why+'。', rent:winner.cost}
  }

  // 每位验证者向所有准入矿工发送同一组小向量，独立计算预期点积。
  // 海星、珊瑚偶尔漏算最后一项，第二批起才可能发现。白鲸保留可靠的基准样本。
  function probe(round, station, row, count, threshold, cooled) {
    if (!row.admitted) return {pass:false,hits:0,count:0,speed:0,samples:[]}
    const speed = row.speed + (round+station*2+row.i*4)%5-2
    const samples = []
    for (let k=0; k<count; k++) {
      const a = [2+station,1+k,3+round%4]
      const b = [3+k,2+round%3,2+station]
      const expected = a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
      const intermittent = !row.patched && row.mode===0 && row.i===(round-1)%2 && (station+round)%3!==0
      const hot = !cooled && row.mode===1 && (k===1 || (k===3 && station===0))
      const fault = row.i!==2 && ((k===1 && intermittent) || hot)
      let actual = 0
      for (let j=0; j<a.length-(fault?1:0); j++) actual += a[j]*b[j]
      samples.push({a,b,actual,expected,ok:actual===expected})
    }
    const hits = samples.filter(s => s.ok).length
    return {pass:hits*100>=threshold*count,hits,count,speed,samples}
  }

  function ballot(round, station, rows, config, manual, cooled) {
    const count = [1,3,5][config[2]], threshold = [60,80,100][config[4]]
    const checks = rows.map(row => probe(round,station,row,count,threshold,cooled))
    const scores = checks.map((c,i) => {
      if (!c.pass) return 0
      const metric = [c.speed, c.speed/rows[i].price, rows[i].uptime][config[3]]
      return metric*c.hits/c.count
    })
    const suggested = split(100,scores)
    // 手动评分允许有意提交极端权重，以便观察多数质押如何限制偏差。
    const custom = station===0 && Array.isArray(manual) && manual.length===rows.length &&
      manual.every(n => Number.isFinite(n) && n>=0) && manual.some(n => n>0)
    const weights = custom ? split(100,manual) : suggested.slice()
    return {...validators[station],checks,suggested,weights,clipped:[]}
  }

  function settle(rows,votes) {
    // 采用历史默认分配。验证者和质押者合并展示，省略根网拆分与历史债券平滑。
    const total = 100, owner = 18, minerPool = 41, validatorPool = 41
    const ranks = rows.map((row,i) => {
      const desc = [...votes].sort((a,b) => b.weights[i]-a.weights[i])
      let support = 0
      row.cap = desc.find(v => (support+=v.stake)>=50).weights[i]
      return votes.reduce((rank,v) => {
        v.clipped[i] = Math.min(v.weights[i],row.cap)
        return rank + v.stake*v.clipped[i]
      },0)
    })
    const shares = split(100,ranks)
    const rewards = split(minerPool,ranks)
    rows.forEach((r,i) => {r.share=shares[i]; r.reward=rewards[i]})
    // 单周期即时债券下，分红等价于按有效质押 × 裁剪后权重总和分配。
    const dividends = split(validatorPool,votes.map(v => {
      v.trust = v.clipped.reduce((a,b) => a+b, 0)
      return v.stake*v.trust
    }))
    votes.forEach((v,j) => {v.reward=dividends[j]})
    return {total,owner,minerPool,validatorPool}
  }

  function run(round=1, config=defaults, settings=[0,0,0], weights=null, cooled=false, patched=false) {
    const job = order(round)
    const rows = miners.map((m,i) => quote(i,settings[i],[16,24,32][config[0]],job))
    if (patched) rows.forEach(r => { r.patched = true })
    const deal = match(rows,config[1])
    const votes = validators.map((v,j) => ballot(round,j,rows,config,weights,cooled))
    return {order:job, rows, votes, ...deal, ...settle(rows,votes)}
  }

  return {rules, defaults, modes, miners, validators, order, run}
})();
