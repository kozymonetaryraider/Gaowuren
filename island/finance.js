// V2：内部预算、委托与普通验证席位。纯计算不读 UI，也不改变旧版 Economy。
const Finance = (() => {
  const ROOT=5, SLOT_COUNT=3, MIN_POWER=100
  const labels=['岛主','矿工','验证侧'], low=[0,33,ROOT+1], high=[33,94,50]
  const presets=[[18,41,41],[10,60,30],[15,35,50]]
  const initial=()=>({split:presets[0].slice(),splitDay:0,backing:0,transfer:0})
  const fmt=n=>Number(n).toFixed(2)
  const sum=xs=>xs.reduce((a,b)=>a+b,0)
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
  const same=(a,b)=>a.every((v,i)=>v===b[i])
  const valid=v=>Array.isArray(v)&&v.length===3&&sum(v)===100&&v.every((x,i)=>Number.isInteger(x)&&x>=low[i]&&x<=high[i])

  // 输入和返回均为整数。先按比例分，再按小数余数补足最小单位（0.01 点）。
  function divide(amount,scores){
    const total=sum(scores)
    if(!total) throw new Error('没有可分配的权重')
    const parts=scores.map(n=>Math.floor(amount*n/total))
    const order=scores.map((n,i)=>({i,rest:amount*n%total})).sort((a,b)=>b.rest-a.rest)
    const rem=amount-sum(parts)
    for(let k=0;k<rem;k++) parts[order[k].i]++
    return parts
  }

  // 同一节点可累积自有和委托支持。小湾有 120 份，可调动其中最多 40 份。
  // 海星固定委托 40 份给灯塔，另有 80 份在其独立的候选验证节点。
  function seats(state){
    const target=[1,2,3].includes(state.backing)?state.backing:0
    const moved=target&&[20,30,40].includes(state.transfer)?state.transfer:0
    const nodes=['灯塔','南风','北辰','海星'].map((name,id)=>{
      const self=[0,140,100,80][id], hx=id===0?40:0
      const xw=id===0?120-moved:id===target?moved:0
      return {name,id,self,xw,hx,fee:[20,12,8,15][id],power:self+xw+hx,stake:0}
    })
    // 同分按教学登记顺序，海星达到 100 仍可能排第 4。
    const ranked=nodes.slice().sort((a,b)=>b.power-a.power||a.id-b.id)
    ranked.forEach((v,i)=>{v.rank=i+1;v.active=i<SLOT_COUNT&&v.power>=MIN_POWER})
    const live=nodes.filter(n=>n.active)
    const pct=divide(10000,live.map(n=>n.power))
    live.forEach((n,i)=>{n.stake=pct[i]/100})
    return nodes
  }

  // 仅复算共识与分配，委托变化不更动测试题、租赁记录或已提交的权重。
  // 一个检测台占一个席位，候选海星取得许可后接替北辰的第三台检测仪。
  function allocate(base,state){
    const [owner,minerPool,validatorPool]=valid(state.split)?state.split:presets[0]
    const nodes=seats(state), live=nodes.filter(n=>n.active)
    const votes=base.votes.map((v,i)=>({...v,...live[i],clipped:[]}))
    const rows=base.rows.map(r=>({...r}))
    const totalPower=sum(live.map(v=>v.power))
    const ranks=rows.map((r,i)=>{
      const byWeight=votes.slice().sort((a,b)=>b.weights[i]-a.weights[i])
      let support=0
      r.cap=byWeight.find(v=>(support+=v.power)*2>=totalPower).weights[i]
      return sum(votes.map(v=>{
        v.clipped[i]=Math.min(v.weights[i],r.cap)
        return v.power*v.clipped[i]
      }))
    })
    const shares=divide(10000,ranks), rewards=divide(minerPool*100,ranks)
    rows.forEach((r,i)=>{r.share=shares[i]/100;r.reward=rewards[i]/100})
    // 省略历史债券平滑。单轮分红比例等价于有效质押 × 裁剪后权重合计。
    const gross=divide((validatorPool-ROOT)*100,votes.map(v=>{
      v.trust=sum(v.clipped)
      return v.power*v.trust
    }))
    const delegates=[0,0]
    votes.forEach((v,i)=>{
      const [fee,net]=divide(gross[i],[v.fee,100-v.fee])
      const [own,xw,hx]=divide(net,[v.self,v.xw,v.hx])
      delegates[0]+=xw
      delegates[1]+=hx
      Object.assign(v,{reward:gross[i]/100,commission:fee/100,selfIncome:own/100,
        personal:(fee+own)/100,delegates:[xw/100,hx/100]})
    })
    return {...base,owner,minerPool,validatorPool,root:ROOT,total:100,rows,votes,
      delegates:delegates.map(n=>n/100),seats:nodes}
  }

  function run(state,weights=null,modes=state.modes,rules=state.rules){
    const fixed=state.fixedFrom>0 && state.round>=state.fixedFrom
    return allocate(Economy.run(state.round,rules,modes,weights,state.builds?.[1]>=0,fixed),state)
  }

  // 固定一个份额时把剩余预算留给第三项。未固定时按拖动起点等比调整。
  function limits(values,i,pin=-1){
    if(pin===i)return [values[i],values[i]]
    const free=[0,1,2].filter(j=>j!==i&&j!==pin)
    const room=100-(pin<0?0:values[pin])
    return [Math.max(low[i],room-sum(free.map(j=>high[j]))),
      Math.min(high[i],room-sum(free.map(j=>low[j])))]
  }
  function adjust(values,i,value,pin=-1){
    if(i===pin)return values.slice()
    const result=values.slice()
    result[i]=clamp(Math.round(value),...limits(values,i,pin))
    const [a,b]=[0,1,2].filter(j=>j!==i&&j!==pin)
    const rest=100-result[i]-(pin<0?0:values[pin])
    if(b==null) result[a]=rest
    else {
      result[a]=clamp(Math.round(rest*values[a]/(values[a]+values[b])),
        Math.max(low[a],rest-high[b]),Math.min(high[a],rest-low[b]))
      result[b]=rest-result[a]
    }
    return result
  }
  let draft, pin, backing, amount
  const due=()=>s.splitDay>=s.round
  const different=()=>!same(draft,s.split)
  const delta=(a,b,unit='')=>{
    const d=Math.round((b-a)*100)
    return !d?'<span class="muted">不变</span>':'<b class="'+(d>0?'green':'warm')+'">'+(d>0?'+':'−')+(unit?Math.abs(d)/100+unit:fmt(Math.abs(d)/100))+'</b>'
  }
  const lockIcon=closed=>'<svg viewBox="0 0 20 20" height="16" width="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="9" width="12" height="9" rx="2"/><path d="M6 9V6a4 4 0 0 1 8 0'+(closed?'v3':'')+'M10 13v1"/></svg>'
  let snapshot
  function open(base=job){
    snapshot=base
    draft=s.split.slice()
    pin=-1
    const blocked=locked()||due()
    const status=locked()?'本轮已锁定。试算不会影响账单，下一单派发前可调整。':
      due()?'本周期已调过分账。今天只能试算，下一天可以再次发布。':
      '每轮共 100 点。拖动色条或滑杆试算，锁住一项可只调另外两项。'
    const sliders=labels.map((name,i)=>`<div class="fin-row">
      <button type="button" data-act="fin-lock" data-n="${i}" id="finLock${i}"></button>
      <span>${name}<small>原${s.split[i]}%</small></span>
      <input type="range" id="finSlider${i}" aria-label="${name}奖励比例" step="1">
      <output id="finValue${i}"></output><span id="finDiff${i}"></span>
    </div>`).join('')
    show('finance','奖励分配 · eTAO','coin',
      '<div class="finance"><p>'+status+'</p>'+
      '<div class="choice fin-presets">'+['初始分配','招募矿工','加强评测'].map((n,i)=>btn('fin-preset',n,'',i)).join('')+'</div>'+
      '<div id="finRibbon" class="fin-ribbon"><i></i><i></i><i></i><span></span><span></span></div>'+
      sliders+'<p id="finNotice"></p><div id="finPreview"></div>'+
      '<details><summary>分账限制与 Root 基线</summary><p>本岛采用普通自建子网规则。岛主 0% 至 33%，矿工至少 33%，验证侧最多 50% 且必须高于 Root 基线。这里用整百分比，每轮只允许发布一次。</p>'+
      '<p>本关把验证侧先留给根网质押者的份额固定为 5 点。真实基线随网络变化，链上调整间隔由参数控制。教学岛不分配销毁、回收或跨子网 Gamma 份额。</p>'+
      '<a href="https://www.bittensor.com/docs/concepts/emission-weights" rel="noopener" target="_blank">查看分配规则 ↗</a></details></div>',
      btn('close',blocked?'关闭试算':'取消')+(blocked?btn('fin-reset','还原本轮'):main('fin-save','应用到本轮','',true)))
    labels.forEach((_,i)=>{
      const slider=$('finSlider'+i)
      let start=null
      slider.onpointerdown=()=>{start=draft.slice()}
      slider.onpointerup=slider.onpointercancel=slider.onblur=()=>{start=null}
      slider.oninput=()=>{draft=adjust(start||draft,i,+slider.value,pin);refresh()}
    })
    const bar=$('finRibbon')
    let drag=null
    bar.onpointerdown=e=>{
      if(e.button!==0||drag)return
      const rect=bar.getBoundingClientRect()
      const x=(e.clientX-rect.left)*100/rect.width
      const i=pin===0?2:pin===2?0:Math.abs(x-draft[0])<=Math.abs(x-(100-draft[2]))?0:2
      drag={id:e.pointerId,i,values:draft.slice(),rect}
      bar.setPointerCapture(e.pointerId)
      bar.onpointermove(e)
    }
    bar.onpointermove=e=>{
      if(!drag||e.pointerId!==drag.id)return
      const x=(e.clientX-drag.rect.left)*100/drag.rect.width
      draft=adjust(drag.values,drag.i,drag.i===0?x:100-x,pin)
      refresh()
    }
    bar.onlostpointercapture=bar.onpointerup=bar.onpointercancel=e=>{
      if(e.pointerId===drag?.id)drag=null
    }
    refresh()
  }
  function refresh(){
    const job=snapshot,preview=allocate(job,{...s,split:draft})
    const bar=$('finRibbon')
    labels.forEach((name,i)=>{
      bar.children[i].style.width=draft[i]+'%'
      const key=$('finLock'+i)
      key.innerHTML=lockIcon(pin===i)
      key.setAttribute('aria-label',(pin===i?'解锁':'锁定')+name+'比例')
      key.title=key.getAttribute('aria-label')
      key.setAttribute('aria-pressed',String(pin===i))
      const slider=$('finSlider'+i)
      const [min,max]=limits(draft,i,pin)
      slider.min=min
      slider.max=max
      slider.value=draft[i]
      slider.disabled=pin===i
      slider.setAttribute('aria-valuetext',draft[i]+'%')
      $('finValue'+i).textContent=draft[i]+'%'
      $('finDiff'+i).innerHTML=delta(s.split[i],draft[i],'点')
    })
    for(const [k,i] of [0,2].entries()){
      const marker=bar.children[3+k]
      marker.style.left=(i===0?draft[0]:100-draft[2])+'%'
      marker.hidden=pin===i
    }
    modal.querySelectorAll('[data-act="fin-preset"]').forEach((button,i)=>{
      button.classList.toggle('on',same(draft,presets[i]))
      button.disabled=pin>=0&&presets[i][pin]!==draft[pin]
    })
    const saveBtn=modal.querySelector('[data-act="fin-save"]')
    if(saveBtn)saveBtn.disabled=!different()||!valid(draft)||locked()||due()
    $('finNotice').textContent=pin>=0?labels[pin]+'已锁定，解锁后可切换所有预设。':
      '岛主 0–33　矿工 ≥ 33　验证侧 6–50，共 100 点。'
    const line=(title,a,b)=>[title,fmt(a),fmt(b),delta(a,b)]
    const a=job.rows[0],b=preview.rows[0]
    const extra=x=>x.votes.find(v=>v.id===3)?.personal||0
    const income=x=>x.rows[0].reward+x.delegates[1]+extra(x)
    const judge=job.seats[3].active
    $('finPreview').innerHTML=
      '<div class="fin-flow"><b>验证侧 '+preview.validatorPool+'</b><span>→</span><span>Root '+ROOT+'</span><span>＋</span><span>节点 '+(preview.validatorPool-ROOT)+'</span></div>'+
      '<div class="hline">'+portrait('miner',0)+'<h3>海星 · 矿工兼质押者'+(judge?'、验证者':'')+'</h3></div>'+
      table(['第 '+s.round+' 天','当前','试算','变化'],[
        line('矿工激励',a.reward,b.reward),line('质押分红',job.delegates[1],preview.delegates[1]),
        ...(judge?[line('验证所得',extra(job),extra(preview))]:[]),
        line('网络合计',income(job),income(preview)),['租金另计',a.rent+' 岛币',b.rent+' 岛币','不变']
      ],judge?3:2)+'<p>固定同一单的评分和质押，只改变奖励池。租金由客户另付。</p>'
  }
  const pledge=()=>({backing,transfer:backing?amount:0})
  const moved=()=>s.backing!==backing||s.transfer!==pledge().transfer
  const mayPledge=()=>s.completed>=1&&!locked()
  function stake(){
    backing=s.backing
    amount=s.transfer||30
    drawStake()
  }
  function drawStake(){
    const future=allocate(job,{...s,...pledge()})
    const change=(x,y)=>x===y?x:x+'→'+y
    const title=!s.completed?'首单后开放调整，现在可以试算。':
      locked()?'本轮已锁定，仅供试算。下一天派单前可调整。':'调整小湾的委托，观察下一次评分谁能投票。'
    const preview=future.seats.slice().sort((a,b)=>a.rank-b.rank)
    const rows=preview.map(n=>{
      const prev=job.seats[n.id],v=future.votes.find(x=>x.id===n.id)
      const status=n.active?prev.active?'在席':'获席':prev.active?'离席':n.power<MIN_POWER?'未达标':'候补'
      return [n.name,change(prev.power,n.power),change(prev.rank,n.rank),v?n.stake+'%':'—',badge(status,n.active?'':'light')]
    })
    const candidate=future.seats[3]
    const comment=candidate.active?'海星超过北辰，接管第三个检测台。它继续提供显卡，原有委托保留。':
      candidate.power<MIN_POWER?'海星有 '+candidate.power+' 份，还差 '+(MIN_POWER-candidate.power)+' 份达标。试着给海星转 20 份。':
      '海星有 100 份，与北辰并列。北辰先登记，保留席位。再转 10 份试试。'
    const earnings=future.votes.map(v=>[v.name,v.fee+'%',v.trust+'%',fmt(v.reward),fmt(v.delegates[0])])
    const transfer=pledge().transfer
    show('stake','小湾的委托 · 验证席位','shield',
      '<div class="finance"><p>'+title+'</p><div class="fin-flow"><b>小湾 120 份</b><span>→</span><span>灯塔 '+(120-transfer)+'</span>'+
      (transfer?'<span>＋</span><span>'+future.seats[backing].name+' '+transfer+'</span>':'')+'</div>'+
      choice('fin-node',['全留灯塔','转南风','转北辰','转海星'],backing)+
      '<div class="gap"></div>'+choice('fin-amount',['20 份','30 份','40 份'],backing?amount/10-2:-1,!backing)+
      '<h3 class="section">普通席位 3 个 · 至少 100 份</h3>'+
      table(['节点','有效质押','排名','投票占比','许可'],rows,preview.indexOf(candidate))+
      note(comment,candidate.active?'good':'yellow')+
      '<div class="fin-flow"><b>小湾分红</b><span>'+fmt(job.delegates[0])+' → '+fmt(future.delegates[0])+' 点</span>'+delta(job.delegates[0],future.delegates[0])+'</div>'+
      '<p>实际分红取决于共识和节点佣金。没有席位的节点本轮不能投票，也没有验证分红。</p>'+
      '<details><summary>查看各节点分账与信任指标</summary>'+
      table(['节点','佣金率','信任','获配','给小湾'],earnings)+
      '<p>有效质押合并自有与委托。海星另有 40 份固定支持灯塔，候选节点自有 80 份。灯塔没有自有质押，起初小湾与海星按 3∶1 分配佣金后的余额。</p>'+
      '<p>信任是裁剪后保留的权重总和，不代表答题正确率。席位按模拟支持量排序，同分按登记顺序。演示用同一组抽检记录试算，忽略价格、锁定和转移成本。</p></details></div>',
      btn('close','返回地图')+(mayPledge()?main('fin-pledge','确认委托','',!moved()):btn('fin-stake','还原试算')))
  }
  function commit(message){
    compute()
    render()
    save()
    close()
    toast(message)
  }
  function action(id,n){
    switch(id){
      case 'fin-open':return open()
      case 'fin-reset':return open()
      case 'fin-stake':return stake()
      case 'fin-lock':
        pin=pin===n?-1:n
        return refresh()
      case 'fin-preset':
        if(pin>=0&&presets[n][pin]!==draft[pin])return
        draft=presets[n].slice()
        return refresh()
      case 'fin-save':
        if(locked()||due()||!valid(draft)||!different())return
        s.split=draft.slice()
        s.splitDay=s.round
        return commit('本轮分账已更新，下个周期可以再次调整。')
      case 'fin-node':
        backing=n
        return drawStake()
      case 'fin-amount':
        amount=[20,30,40][n]
        return drawStake()
      case 'fin-pledge':
        if(!mayPledge()||!moved())return
        Object.assign(s,pledge())
        return commit('小湾已调整委托，验证席位已重算。')
    }
  }
  return {initial,run,allocate,fmt,seats,open,stake,action,adjust,valid,limits}
})();
