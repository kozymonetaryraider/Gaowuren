// Atlas art, chart and controls. Geographic layout is illustrative, the five
// public subnet splits are dated configuration snapshots (not daily earnings).
const Atlas=(()=>{
 const islands=[
  {name:'显卡算力岛',skills:[1]},
  {id:64,name:'大模型推理岛',brand:'Chutes',skills:[1,2],desc:'把大量显卡连起来，供应用调用 AI 模型。你输入一句话，矿工的机器就负责跑模型、送回答案。',work:'部署模型、保持显卡在线，尽快返回正确的结果。'},
  {id:62,name:'编程代码岛',brand:'Ridges',skills:[2],desc:'给编程助手一份真实的软件任务，看谁能读懂代码、找出问题并让测试通过。',work:'开发能独立排查问题、修改项目的编程智能体。'},
  {id:34,name:'鉴假侦探岛',brand:'Yugos',skills:[2,3],desc:'这座岛曾用 AI 辨别合成图像。如今的 Yugos 帮应用挑模型，判断一道题用哪个模型能兼顾效果、速度和成本。',work:'为不同问题设计模型选择策略，比较解决效果与开销。',past:true},
  {id:8,name:'金融预测岛',brand:'Vanta',skills:[3],split:[0,50,50],desc:'矿工在模拟市场里提交交易信号。验证者观察一段时间，比较不同策略的结果与承担的风险。',work:'分析时间序列数据，在模拟环境里检验策略。'},
  {id:66,name:'数学猜想岛',brand:'Conjectures',skills:[2,3],desc:'一起挑战多年未解的数学问题。矿工可以寻找证明，也可以找出一个足以推翻猜想的反例。',work:'把推理写成 Lean 4 可以逐步检查的形式化证明。'}
 ]
 const wide=[[50,45],[19,31],[78,28],[22,69],[81,66],[45,13.6]]
 const tall=[[50,43],[22,21],[79,22],[20,65],[81,64],[51,76]]
 let root,stage,canvas,base,units=[],x=0,y=0,z=1,w,h,fit,frameID,filter=0,open=false,lastT=0,t=0
 const cap=(n,min,max)=>Math.max(min,Math.min(max,n))
 const size=(i)=>'background-position:'+(i%3)*50+'% '+Math.floor(i/3)*100+'%'
 const art=i=>'<span class="at-art" style="'+size(i)+'"></span>'
 const tools=()=>btn('help',I('book',33),'key','',false,'群岛手册')+btn('sound',G(s.sound?'sound':'mute',22),'key','',false,s.sound?'关闭音效':'开启音效')
 function init(){
  root=$('atlas')
  root.innerHTML=`<div class="sea">
    <canvas id="tide"></canvas><canvas id="waves"></canvas><div id="ports"></div>
   </div>
   <div class="at-header">
    <div class="at-logo"><span>BITTENSOR</span><h1>大群岛</h1></div>
    <div class="tools" id="at-tools">${tools()}</div>
   </div>
   <div class="at-legend"><b>${I('flag',23)}1 座可经营</b><b>${I('book',22)}5 座有简介</b><b class="at-total">全图 160 岛 · 生态示意</b></div>
   <div class="at-menu panel" aria-label="按能力筛选">${['全部岛屿','我有显卡','我会写代码','我想做数据'].map((v,i)=>btn('atlas-filter',I(['flag','gpu','build','check'][i],25)+v,i?'':'on',i)).join('')}</div>
   <div class="at-zoom">${btn('atlas-reset',G('center',22),'key','',false,'回到显卡算力岛中心')}<div class="panel zgroup">${btn('atlas-in',G('plus'),'','',false,'海图放大')}${btn('atlas-out',G('minus'),'','',false,'海图缩小')}</div></div>
   <div class="at-compass" aria-hidden="true"><svg width="76" height="76" viewBox="-40 -40 80 80"><circle r="26" fill="#167693" stroke="currentColor" stroke-width="2"/><circle r="22" fill="none" stroke="currentColor" stroke-dasharray="1 3"/><g fill="currentColor">${[0,90,180,270].map(i=>'<path transform="rotate('+i+')" d="M-6 -6L0 -32 6 -6 0 0Z" fill="'+(i?'#fff2bf':'#ffd450')+'"/><path transform="rotate('+i+')" d="M0 -32L6 -6 0 0Z" fill="'+(i?'#5a9caa':'#f1913b')+'"/>').join('')}</g><circle r="4" fill="currentColor"/></svg></div>
   <div class="at-hint" id="at-hint" aria-live="polite"></div>`
  stage=$('ports');base=$('tide');canvas=$('waves')
  stage.innerHTML=islands.map((a,i)=>`<button class="harbor ${i?'preview':'open'}" data-act="${i?'atlas-info':'atlas-play'}" data-n="${i}" aria-label="${i?'了解 SN'+a.id+' '+a.name:'进入显卡算力岛'}">
   <span class="at-ring"></span>${art(i)}
   ${i?`<span class="at-tag"><strong>SN${a.id}</strong> ${a.name}</span>`:`<span class="at-play">${I('flag',30)}显卡算力岛 ${G('right',21)}</span><span id="at-go"></span>`}
  </button>`).join('')
  const fingers=new Map()
  let moved=false
  const d=()=>{const [a,b]=[...fingers.values()];return Math.hypot(b.x-a.x,b.y-a.y)}
  const sea=root.querySelector('.sea')
  sea.onpointerdown=e=>{
   if(e.button!==0)return
   if(!fingers.size)moved=false
   fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  }
  sea.onpointermove=e=>{
   const last=fingers.get(e.pointerId)
   if(!last)return
   const now={x:e.clientX,y:e.clientY}
   if(fingers.size===2){const delta=d();fingers.set(e.pointerId,now);if(delta>5){moved=true;adjust(d()/delta)}}
   else if(moved||Math.hypot(now.x-last.x,now.y-last.y)>6){
    moved=true;sea.setPointerCapture(e.pointerId)
    x+=now.x-last.x;y+=now.y-last.y
    fingers.set(e.pointerId,now);place()
   }
  }
  const release=e=>fingers.delete(e.pointerId)
  window.addEventListener('pointerup',release)
  window.addEventListener('pointercancel',release)
  sea.addEventListener('click',e=>{if(moved&&e.detail){e.stopPropagation();e.preventDefault()}moved=false},true)
  sea.onwheel=e=>{e.preventDefault();adjust(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)}
  window.addEventListener('resize',()=>{if(open)layout()})
 }
 function choose(n){
  filter=n
  const tags=['','显卡','编程','数据']
  root.querySelectorAll('[data-act=atlas-filter]').forEach((b,i)=>{
   b.classList.toggle('on',n===i);b.setAttribute('aria-pressed',n===i)
  })
  Array.from(stage.children).forEach((b,i)=>{
   b.classList.toggle('match',n>0&&islands[i].skills.includes(n))
   b.classList.toggle('faint',n>0&&!islands[i].skills.includes(n))
  })
  $('at-hint').textContent=n?'金色虚线标出适合「'+tags[n]+'」的岛屿':''
  if(n)adjust(0)
 }
 function adjust(f,mx=w/2,my=h/2){
  if(!f){x=y=0;z=1}
  else{
   const old=z;z=cap(z*f,.41,2.15)
   x=(x-mx+w/2)*z/old+mx-w/2;y=(y-my+h/2)*z/old+my-h/2
  }
  place()
 }
 function place(){
  const pan=Math.max(0,z-.46)
  x=cap(x,-w*pan,w*pan);y=cap(y,-h*pan,h*pan)
  stage.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+z+')'
  root.querySelector('[data-act=atlas-in]').disabled=z>=2.15
  root.querySelector('[data-act=atlas-out]').disabled=z<=.41
  base.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+z+')'
 }
 function layout(){
  w=root.clientWidth;h=root.clientHeight
  if(!w||!h)return
  const vertical=h>w*1.12
  const tiny=vertical&&h<736
  const grid=tiny?[[50,42],[22,21],[78,21],[21,63],[79,63],[50,73]]:vertical?tall:wide
  fit=vertical?Math.min(w*.315,h*(tiny?.133:.155)):Math.min(w*.174,h*.221)
  root.classList.toggle('at-tall',vertical)
  root.style.setProperty('--unit',fit+'px')
  units=grid.map(([px,py],i)=>{
   const b=stage.children[i]
   b.style.left=px+'%';b.style.top=py+'%'
   const width=fit*(i===0?1.69:i===5&&!vertical?.89:1)
   b.style.width=width+'px'
   return [px/100*w,py/100*h,width]
  })
  canvas.width=w;canvas.height=h
  paintOcean()
  adjust(0)
 }
 function paintOcean(){
  // The chart always contains six marked islands and 154 distant silhouettes.
  // Draw the static reefs at a low resolution to keep the waves on a pixel grid.
  const k=Math.max(1.65,w/980,h/860)
  base.width=Math.round(w*3/k);base.height=Math.round(h*3/k)
  const c=base.getContext('2d'),W=w/k,H=h/k
  c.translate(W,H)
  let seed=16718
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
  const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b))}
  for(let i=0;i<W*H*.021;i++){
   const px=rnd()*W*3-W,py=rnd()*H*3-H,l=3+rnd()*9
   rect(i%3?'#adeefa25':'#054f9526',px,py,l,1)
   if(i%3===0)rect('#bdffff37',px+l-1,py-1,3,1)
  }
  const spots=[]
  for(let n=0;n<154;n++){
   let px,py,R
   for(let tries=0;tries<120;tries++){
    const angle=rnd()*Math.PI*2,dis=n<31?.425+rnd()*.155:.55+rnd()*.77
    px=W*(.5+Math.cos(angle)*dis);py=H*(.5+Math.sin(angle)*dis)
    R=(n<31?.027+.05*rnd():.032+.073*rnd())*Math.min(W,H)
    if(n%4===0)R*=.56
    if(n<31&&tries<90&&(px<0||py<0||px>W||py>H))continue
    if(!units.some(([x,y,s])=>Math.hypot(px-x/k,py-y/k)<s*.72/k+R)&&!spots.some(([x,y,r])=>Math.hypot(px-x,py-y)<(r+R)*.95))break
   }
   spots.push([px,py,R])
   c.save();c.translate(Math.floor(px),Math.floor(py));c.globalAlpha=.34+rnd()*.35
   const island=(col,x,y,rx,ry)=>{for(let j=-ry;j<=ry;j++){const a=rx*Math.sqrt(Math.max(0,1-(j/(ry+.2))**2));rect(col,x-a,y+j,a*2,1)}}
   const r=R*(.62+rnd()*.22)
   island('#5dd6e2',0,1,r+4,Math.round(r*.34+2))
   island('#0a719c',0,1,r+2,Math.round(r*.32+1))
   island('#073f6b',0,0,r,Math.round(r*.31))
   island('#135c79',0,-2,r,Math.round(r*.29))
   for(let j=0;j<9;j++){
    const cx=(rnd()-.5)*1.47*r,a=1+rnd()*.28*r
    island(j%2?'#083c64':'#094a72',cx,-a*.85,a,Math.ceil(a*1.1))
    if(j===2||j===5){
     const th=r*(.26+rnd()*.36)
     rect('#06345b',cx,-th-2,2,th)
     for(let t=-4;t<=4;t++)rect('#07395d',cx+t*th*.076,-th-2-Math.sin(t*.95)**2*th*.2,2,Math.max(1,th*.16))
    }
   }
   rect('#91f3fb',-r*.6,r*.34+2,r*.6,1)
   c.restore()
  }
  c.save();c.scale(1/k,1/k)
  for(let i=1;i<6;i++){
   const [ax,ay]=units[0],[bx,by]=units[i]
   const dx=bx-ax,dy=by-ay
   c.beginPath();c.moveTo(ax,ay);c.quadraticCurveTo((ax+bx)/2-dy*.21,(ay+by)/2+dx*.21,bx,by)
   c.strokeStyle='#d2ffff8f';c.lineCap='round';c.lineWidth=w<650?2:3;c.setLineDash([3,10]);c.stroke()
  }
  c.restore()
 }
 function animate(now){
  if(!open)return
  frameID=requestAnimationFrame(animate)
  if(document.hidden||modal.open||now-lastT<40)return
  t+=Math.min(80,now-lastT)*.001;lastT=now
  const c=canvas.getContext('2d')
  c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false
  c.save();c.translate(w/2+x,h/2+y);c.scale(z,z);c.translate(-w/2,-h/2)
  for(let i=0;i<188;i++){
   const age=(t*.45+i*.7281)%1,xi=Math.round((i*.757891%1)*w*1.4-w*.2+age*6),yi=Math.round((i*.5573%1)*h*1.4-h*.2)
   c.globalAlpha=Math.sin(Math.PI*age)*.85;c.fillStyle='#d2ffff'
   if(i%5){c.fillRect(xi,yi,4+i%10,2);c.fillRect(xi-5,yi+2,4,1)}
   else{const s=2+Math.round(Math.sin(Math.PI*age)*4);c.fillRect(xi-s,yi-1,2*s,2);c.fillRect(xi-1,yi-s,2,2*s)}
  }
  c.globalAlpha=1
  for(const [i,[px,py]] of units.entries()){
   if(i!==1&&i!==4)continue
   const [cx,cy]=units[0],k=(Math.sin(t*.19+i)*.28+.43)
   const X=cx+(px-cx)*k-(py-cy)*.42*k*(1-k),Y=cy+(py-cy)*k+(px-cx)*.42*k*(1-k)
   Sprites.boat(c,X,Y,cap(fit/200,.55,1.13),i===1?'ferry':'sail',Math.cos(t*.19+i)*(px-cx)<0?-1:1,t,true)
  }
  for(let n=0;n<4;n++){
   const X=(t*21+n*24+w*.62)%(w+40)-20,Y=h*.092+n%3*15+Math.sin(t+n)*7
   c.fillStyle='#fffdef'
   for(let j=-4;j<=4;j++)c.fillRect(Math.round(X+j*2),Math.round(Y-4*Math.sin(Math.abs(j)*.8)+Math.abs(j)*Math.sin(4*t+n)),2,3)
  }
  c.restore()
 }
 function enter(){
  close();open=true;$('game').classList.add('sailing')
  if(!root)init()
  $('at-tools').innerHTML=tools()
  $('at-go').textContent=s.phase==='charter'?'开始经营':'继续经营 · 第 '+s.round+' 天'
  layout();choose(0);cancelAnimationFrame(frameID);frameID=requestAnimationFrame(animate)
 }
 function info(i){
  const data=islands[i],split=data.split||[18,41,41]
  show('subnet',data.name,'flag',`<div class="at-detail">${art(i)}<div>${badge('SN'+data.id)}<h3>${data.brand}</h3><p>${data.past?'旧主题 · 现为模型路由':'子网名片'}</p></div></div>
  <p>${data.desc}</p><h3 class="section">矿工做什么？</h3><p>${data.work}</p>
  <h3 class="section">网络奖励怎么分？</h3>
  <div class="pie">${split.map(v=>'<i style="width:'+v+'%"></i>').join('')}</div>
  <div class="cardhead">${['岛主','矿工','验证侧'].map((n,j)=>'<span class="at-share">'+n+' '+split[j]+'%</span>').join('')}</div>
  <p class="at-source">验证侧含质押者。<a href="https://bittensor.ai/subnets/${data.id}" target="_blank" rel="noopener">Bittensor.ai ↗</a> 2026-12-13 快照</p>`,
  badge('尚未开放经营 · 敬请期待','light')+main('close','返回海图'))
 }
 function handle(id,n){
  if(id==='atlas-play'){
   open=false;cancelAnimationFrame(frameID);$('game').classList.remove('sailing')
   render();world.zoom(0);last=performance.now();return
  }
  if(id==='atlas-info')return info(n)
  if(id==='atlas-filter')return choose(n)
  if(id==='atlas-reset'||id==='atlas-in'||id==='atlas-out')return adjust(id==='atlas-reset'?0:id==='atlas-in'?1.22:.82)
  if(id==='atlas-home')return enter()
  if(id==='atlas-guide')return show('chart','探索大群岛','book',
    '<p>一座岛代表一个子网。中央彩色的显卡算力岛是你的教学沙盘，点它就能当岛主。旁边五座半亮的岛可以打开名片，看看矿工的工作和奖励分配。</p><h3 class="section">找一座适合你的岛</h3><p>用下方能力筛选查看推荐，金色虚线标记匹配方向。拖动海面、滚轮或双指缩放就可以看见更多远岛。</p>'+
    note('这张海图用 160 座岛示意生态规模。远岛仅作剪影，数量、大小和亮度不代表主网实时统计或收益。')+
    '<p>显卡岛为原创教学模拟，经营存档留在当前浏览器。其他岛的奖励比例来自 2026-12-13 查阅的公开资料。</p>',main('close','回到海图'))
 }
 return {enter,handle,active:()=>open,refresh:()=>{if(root)$('at-tools').innerHTML=tools()}}
})()

