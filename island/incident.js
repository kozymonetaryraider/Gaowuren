// 第三单的争议独立于奖励结算。结案、经验和入账全部由 resolveIncident 处理。
const Incident=(()=>{
 const cold='接回水冷管',power='调低功率档'
 const stages=['查记录','改评测','修设备','再交付']
 let judge=0,attempt=-1,compare=false
 // 同一台设备的模拟遥测。时间单位为秒，频率按设备的额定值归一化。
 const traces={
  fault:[[0,44,100],[10,45,100],[300,69,100],[590,89,100],[600,90,60],[1800,90,60]],
  [cold]:[[0,44,100],[10,45,100],[300,56,100],[600,62,100],[1200,67,100],[1800,68,100]],
  [power]:[[0,44,90],[10,45,90],[300,60,90],[600,70,90],[1200,74,90],[1800,75,90]]
 }
 const tests=[
  {label:'再请一位验证者',desc:'四个人各测 10 秒',end:10,min:85,count:4},
  {label:'提高短测合格线',desc:'前 10 秒必须满频',end:10,min:100,count:3},
  {label:'加入持续负载测试',desc:'连续 30 分钟，频率始终 ≥ 85%',end:1800,min:85,count:3}
 ]
 function inspect(series,test){
  const samples=series.filter(p=>p[0]<=test.end)
  const fail=samples.find(p=>p[2]<test.min)
  return {fail,passed:!fail,min:Math.min(...samples.map(p=>p[2]))}
 }
 function capture(){
  const w=job.rows[job.winner]
  return {id:ticket(),name:job.order.name,client:job.order.client,mem:job.order.mem,
   worker:w.name,index:job.winner,cooling:s.builds[1]>=0,reward:Number(w.reward.toFixed(2)),rent:job.rent,
   votes:job.votes.map(v=>({name:v.name,weight:v.weights[job.winner]}))}
 }
 function open(){
  if(!s.fixedLoad&&s.phase!=='complaint')return
  if(!s.caseLog&&!s.fixedLoad){s.caseLog=capture();save()}
  if(!s.caseLog)return
  judge=0;attempt=-1;compare=true
  renderCase()
 }
 function advance(n){
  s.caseStage=n
  save()
  renderCase(true)
  modal.querySelector('.body').scrollTop=0
 }
 function action(id,n){
  const step=s.caseStage||0
  if(s.fixedLoad){
   if(id==='case-compare'){compare=!!n;renderCase()}
   return
  }
  if(s.phase!=='complaint'||!s.caseLog)return
  if(id==='case-judge'&&step===0&&s.caseLog.votes[n]){judge=n;return renderCase()}
  if(id==='case-benchmark'&&step===0){attempt=-1;return advance(1)}
  if(id==='case-log'&&step===1)return advance(0)
  if(id==='case-test'&&step===1&&tests[n]){
   if(!inspect(traces.fault,tests[n]).passed)return advance(2)
   attempt=n
   renderCase()
   modal.querySelector('.case-retry').scrollIntoView({block:'nearest'})
   return
  }
  if(id==='case-fix'&&step===2&&(n===0||(n===1&&s.caseLog.cooling))){
   const remedy=n?cold:power
   if(!inspect(traces[remedy],tests[2]).passed)return
   s.remedy=remedy
   compare=true
   return advance(3)
  }
  if(id==='case-resolve'&&step===3&&[power,cold].includes(s.remedy))return resolveIncident()
 }
 const x=t=>32+308*t/1800,y=v=>10+(100-v)*1.46
 const line=idx=>p=>x(p[0])+','+y(p[idx])
 function chart(data,replay=false,start=600){
  const plot=(idx,col)=>`<polyline points="${data.map(line(idx)).join(' ')}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`
  return `<section class="case-graph">
   <div class="case-meter"><span data-clock></span><span>温度 <strong data-temp></strong></span><span>频率 <strong data-rate></strong></span></div>
   <div class="case-plot">
    <svg viewBox="0 0 365 126" aria-hidden="true" font-size="11" fill="#bfd7ea">
     ${[100,85,60,40].map(v=>`<path d="M32 ${y(v)} H340" stroke="${v===85?'#e4d89f':'#3e566c'}" stroke-dasharray="${v===85?'4 4':'none'}"/><text x="25" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('')}
     ${[0,10,20,30].map(v=>`<path d="M${x(v*60)} 10 V98" stroke="#3e566c"/><text x="${x(v*60)}" y="116" text-anchor="middle">${v} 分</text>`).join('')}
     <g class="${replay?'case-draw':''}">${plot(1,'#ff9963')}${plot(2,'#60e9d4')}</g>
     <g data-guide><path d="M0 6 V100" stroke="#fff" stroke-dasharray="2 2"/><circle data-hot r="4.6" fill="#ff9963" stroke="#fff" stroke-width="1.6"/><circle data-cool r="4.6" fill="#60e9d4" stroke="#fff" stroke-width="1.6"/></g>
    </svg>
    <input type="range" min="0" max="1800" step="10" value="${start}" aria-label="拖动查看白鲸的温度和频率">
   </div>
   <div class="case-scrub"><span>拖动图表</span>${[10,600,1800].map(t=>`<button type="button" data-at="${t}">${t===10?'10 秒':t/60+' 分钟'}</button>`).join('')}</div>
  </section>`
 }
 function bindChart(series){
  const el=modal.querySelector('.case-graph')
  const find=k=>el.querySelector('[data-'+k+']'),slider=el.querySelector('input')
  function seek(t){
   const end=Math.max(1,series.findIndex(p=>p[0]>=t))
   const a=series[end-1],b=series[end]
   const value=i=>Math.round(a[i]+(b[i]-a[i])*(t-a[0])/(b[0]-a[0]))
   const temp=value(1),rate=value(2),stamp=(Math.floor(t/60)+'').padStart(2,'0')+':'+String(t%60).padStart(2,'0')
   slider.value=t;slider.setAttribute('aria-valuetext',stamp+'，温度 '+temp+' 摄氏度，频率 '+rate+'%')
   find('clock').textContent=stamp;find('temp').textContent=temp+'°C';find('rate').textContent=rate+'%'
   find('guide').setAttribute('transform','translate('+x(t)+' 0)')
   find('hot').setAttribute('cy',y(temp));find('cool').setAttribute('cy',y(rate))
   for(const button of el.querySelectorAll('[data-at]'))button.setAttribute('aria-pressed',+button.dataset.at===t)
  }
  slider.oninput=()=>seek(+slider.value)
  for(const b of el.querySelectorAll('[data-at]'))b.onclick=()=>seek(+b.dataset.at)
  seek(+slider.value)
 }
 function interview(c){
  const v=c.votes[judge]
  const people=c.votes.map((a,i)=>btn('case-judge',portrait('judge',i)+'<span>'+esc(a.name)+'<small>✓ 10 秒</small></span>','case-person'+(i===judge?' active':''),i)).join('')
  return `<div class="case-letter">${I('mail',35)}<div><b>${esc(c.client)} · 需要 ${c.mem} GB</b><p>“我要连续跑 30 分钟，才到第 10 分钟就慢了。三个人都验过，怎么还会这样？”</p></div></div>
  <div class="case-people">${people}</div>
  <p class="case-talk"><b>${esc(v.name)}</b>　我只测了前 10 秒。白鲸通过了短测，这轮我给它的权重是 <b>${esc(v.weight)}%</b>。</p>
  <div class="case-row">${portrait('miner',c.index)}<b>${esc(c.worker)} · 运行日志</b><span>客户要求 ≥ 85% 额定频率</span></div>`+
  chart(traces.fault)+
  `<p>第 10 分钟，温度升到 <b>90°C</b>，显卡为降温把频率降到了 <b>60%</b>。三个绿勾只代表短测通过。</p>`
 }
 function benchmark(c){
  const t=tests[attempt]
  const retry=t?note(`<div role="status" class="case-retry"><b>${t.count} / ${t.count} 仍判通过，客户验收失败。</b><br>这台设备前 10 秒的频率为 ${inspect(traces.fault,t).min}%。${attempt===0?'第四人也在第 10 秒停了下来。':'满频也能过关。'}到第 10 分钟才会降频。再试一种方案。</div>`,'yellow'):''
  return `<div class="case-row">${I('rules',36)}<div><h3>岛主，下一轮怎么测？</h3><p>换一套评测规则（Benchmark），用${esc(c.worker)}的原设备复测。客户要求连续 30 分钟，频率全程不低于额定值的 85%。</p></div></div>
   <div class="case-tests">${tests.map((opt,i)=>btn('case-test',`<span>${'ABC'[i]}</span><div>${opt.label}<small>${opt.desc}</small></div>`+G('right',18),'case-test'+(attempt===i?' miss':''),i)).join('')}</div>`+retry+
   `<p>Yuma 共识按质押汇总权重。三个人都没测到的这段时间，汇总评分时也看不到。</p>`
 }
 function repair(c,replay){
  const {fail}=inspect(traces.fault,tests[2])
  return `<div class="case-row">${portrait('judge',0)}<h3>复测 1 · 只改评测</h3>${badge('未通过','gold')}</div>
   <p>改为连续测试 30 分钟。三位验证者都在第 ${fail[0]/60} 分钟发现频率只有 ${fail[2]}%，低于 85% 的合格线。</p>`+
   chart(traces.fault,replay)+
   `<div class="case-letter">${portrait('miner',c.index)}<div><b>${esc(c.worker)} · 现场排查</b><p>${c.cooling?'“水冷站还在运转，但我这台机器的冷却管松脱了。接好它，或者调低功率，都能稳住这单。”':'“我的散热风扇卡住了，满功率坚持不了半小时。岛上还没有水冷站，先调低一档把这单跑完吧。”'}</p></div></div>
   <p>现在能查出问题了。请修好设备，再按同一条新岛规复测。</p>`
 }
 function results(c,done,replay){
  const trace=traces[s.remedy],{min}=inspect(trace,tests[2])
  return `<div class="case-row">${portrait('miner',c.index)}<h3>复测 2 · ${esc(s.remedy)}</h3>${badge('验收通过')}</div>
   <p>${esc(c.worker)}连续跑满 30 分钟，最高温度 ${Math.max(...trace.map(p=>p[1]))}°C，最低频率 ${min}%。${esc(c.client)}${done?'已付款':'同意付款'}。</p>`+
   (done?choice('case-compare',['故障时','修复后'],+compare):'')+
   chart(compare?trace:traces.fault,replay,compare?1800:600)+
   table(['同一订单','原短测','只改评测','修好设备'],[
    ['检测时长','10 秒','30 分','30 分'],
    ['三人判断','都通过','都拦下','都通过'],
    ['客户验收','失败','待修','通过'],
    ['已发激励',...Array(3).fill(esc(c.reward)+' 点')]
   ])+
   note(`<b>换测试能发现问题，修设备才能交付。</b> ${esc(c.worker)}已获的 ${esc(c.reward)} 点网络奖励照常保留。两次复测都不重复发奖。客户的 ${esc(c.rent)} 岛币租金单独结算。`,'good')
 }
 function renderCase(replay=false){
  const c=s.caseLog,done=!!s.fixedLoad,step=done?3:s.caseStage||0
  let body='',footer='',series=traces.fault
  if(step===0){
   body=interview(c)
   footer=btn('close','回到岛上')+main('case-benchmark','修改评测规则 '+G('arrow',16))
  }else if(step===1){
   body=benchmark(c)
   footer=btn('case-log','回看日志')+btn('close','回到岛上')
  }else if(step===2){
   body=repair(c,replay)
   footer=(c.cooling?btn('case-fix','接回水冷管', 'btn',1):'')+main('case-fix','调低功率档再测',0)
  }else{
   body=results(c,done,replay)
   if(compare)series=traces[s.remedy]
   footer=done?main('close','回到岛上'):main('case-resolve','确认交付 · 收取 '+esc(c.rent)+' 岛币租金')
  }
  const heading=`<div class="case-row case-ticket"><b>${esc(c.id)} · ${esc(c.name)}</b>${badge((done?'已付 ':'暂扣 ')+esc(c.rent)+' 岛币',done?'':'gold')}</div>`
  const steps=done?'':`<div class="case-steps">${stages.map((str,i)=>`<span class="${i<step?'past':i===step?'now':''}">${i<step?'✓':i+1} ${str}</span>`).join('')}</div>`
  show('incident','三个绿勾，一张投诉单','mail','<div class="case-main">'+heading+steps+body+'</div>',footer)
  if(step!==1)bindChart(series)
 }
 // Orders after the incident run the new acceptance check as well as the short probes.
 function continuous(machine,remedy,cooled){
  const peak=[69,82,58][machine.mode]-(cooled?9:0)
  const low=[98,88,92][machine.mode]+(cooled?2:0)
  const sample=machine.i===2?traces[remedy]:[[0,42,100],[600,peak-4,Math.min(100,low+1)],[1800,peak,low]]
  const checked=inspect(sample,tests[2])
  return {...checked,peak:Math.max(...sample.map(p=>p[1])),minutes:tests[2].end/60}
 }
 return {open,action,continuous}
})()

