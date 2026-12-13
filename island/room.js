// A cutaway of the local workshop. The map simulation pauses while a dialog is open.
// Device diagnostics replay an existing test sample, without changing the ledger.
function openRoom(){
 if(s.builds[0]<0||s.phase==='build'&&s.construct===0)return action('build')
 const P=s.phase,arriving=P==='arrival',working=P==='work'
 const checking=['test','vote','consensus'].includes(P),failed=P==='complaint'
 const finished=P==='receipt',busy=['work','test','vote','consensus','pay','receipt','complaint'].includes(P)
 const orderAct=failed?'case':finished?'report':'orders'
 const task=arriving?'等待矿工':!busy?'等待派单':working?'运算 '+Math.floor(progress()*100)+'%':failed?'验收失败':finished?'已验收':P==='pay'?'结算中':'已交付'
 const door=(act,title,cls,n='')=>'<button class="room-door '+cls+'" data-act="'+act+'" data-n="'+n+'">'+title+'</button>'
 const desks=job.rows.map((r,i)=>
  '<button class="desk" data-stand="'+i+'" aria-label="查看'+r.name+'工位" aria-pressed="false"><span>'+r.name+' · '+r.mem+'G</span></button>').join('')
 const html='<div class="room-header"><strong>'+ticket()+'　'+job.order.name+'</strong>'+badge(task,failed?'gold':'')+'</div>'+
  '<div class="lab-floor"><canvas id="room-scene" width="432" height="218" aria-label="工坊内部，三台显卡、接单终端、交付台、验证者和岛主"></canvas>'+
  '<div class="desks">'+desks+'</div>'+
  door(orderAct,failed?'待处理投诉':'订单终端','room-terminal')+
  door('verify','验算台','room-bench')+door('rules','子网管理','room-office')+'</div>'+
  '<div id="room-status" class="room-info"></div>'
 const footer=btn('close','返回地图')+btn('miners','设备档位')+main(failed?'case':P==='vote'?'verify':orderAct,
  failed?'处理投诉':P==='vote'?'参与评分':finished?'查看账单':P==='ready'?'查看订单':'查看任务')
 show('room','显卡工坊','gpu',html,footer)
 const scene=$('room-scene'),host=$('room-status'),controls=modal.querySelectorAll('[data-stand]')
 let selected=busy?job.winner:0,testAt=-1,completed=false
 function status(i){
  if(arriving)return '安装中'
  const r=job.rows[i]
  if(!r.admitted)return '未准入'
  if(working&&job.winner===i)return Math.floor(job.order.work*progress())+' / '+job.order.work+' 批'
  if(checking)return '抽检中'
  if(failed&&i===job.winner)return '降频'
  return busy&&i===job.winner?'已交付':'待命'
 }
 function inspect(i){
  selected=i;testAt=-1;completed=false
  controls.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  const m=job.rows[i]
  host.innerHTML='<div class="room-machine"><b>'+m.name+' · '+m.model+'</b><span>'+status(i)+'</span>'+
   '<small>'+Economy.modes[m.mode]+'档　'+m.speed+' 批/h　'+temp(i)+'°C</small></div>'+
   '<div class="room-inspect">'+btn('person','人物卡','btn mini',i)+
   '<button class="btn mini main" id="room-diag" '+(arriving||!m.admitted?'disabled':'')+'>运行自检</button></div>'+
   '<div id="room-proof" aria-live="polite">'+(arriving?'矿工正在入驻，返回地图等他们完成安装。':
   !m.admitted?'显存低于岛规要求，这台机器暂停服务。':'点选上方工位，运行一次样本自检。查看设备时，地图已暂停。')+'</div>'
  $('room-diag').onclick=()=>{
   testAt=performance.now();completed=false
   $('room-diag').disabled=true
   $('room-proof').textContent='正在核对向量点积…'
  }
 }
 function result(){
  completed=true
  const v=job.votes[0],test=v.checks[selected]
  const sample=test.samples.find(sample=>!sample.ok)||test.samples[0]
  if(sample){
   const sum=sample.a.map((a,j)=>a+'×'+sample.b[j]).join(' + ')
   $('room-proof').innerHTML='<b class="'+(sample.ok?'green':'warm')+'">'+(sample.ok?'样本通过':'样本出错')+'</b>　'+sum+' = '+sample.expected+'，设备返回 '+sample.actual+'。'+
    (sample.ok?'一次通过仍需检查持续负载。':'打开矿工面板检查程序和档位。')
  }else $('room-proof').textContent='没有可用的抽检样本。'
  $('room-diag').disabled=false
 }
 controls.forEach((b,i)=>b.onclick=()=>inspect(i))
 inspect(selected)
 const c=scene.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let last=-100
 function animate(now){
  if(!modal.open||!scene.isConnected)return
  if(now-last>50){
   last=now
   if(testAt>=0&&!completed&&now-testAt>1000)result()
   workshopPaint(c,reduced?0:now/1000,selected,testAt>=0&&!completed,working,checking,arriving)
  }
  requestAnimationFrame(animate)
 }
 animate(performance.now())
}

function workshopPaint(c,t,focus,diag,work,check,arriving){
 const ink='#203353',white='#fffde9',shade='#5881aa',sky='#6de0fa',mint='#47e4b8',yellow='#ffca43',wood='#b36543'
 const rect=(color,x,y,w=1,h=1)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
 const box=(color,x,y,w,h,d=1)=>{rect(ink,x,y,w,h);rect(color,x+d,y+d,w-2*d,h-2*d)}
 function lamp(x,y,color){
  rect(ink,x-1,y,7,5);rect(color,x,y+1,5,3);rect(white,x+1,y+1,2)
 }
 function stripe(x,y,n){
  for(let i=0;i<n;i++){
   rect(ink,x+i*4,y,4,3);rect(ink,x+i*4+1,y-1,4)
   rect(yellow,x+i*4+2,y,2,3)
  }
 }
 function plant(x,y){
  box(wood,x-7,y-10,14,10);box('#ef994c',x-9,y-13,18,5)
  rect('#ffcf77',x-5,y-7,3,4)
  for(const dir of [-1,1]){
   rect('#166857',x+(dir<0?-11:0),y-20,12,7)
   rect('#169660',x+(dir<0?-12:2),y-22,10,6)
   rect('#65d448',x+(dir<0?-11:2),y-22,8,3)
   rect('#c0f874',x+dir*10,y-23,2,2)
  }
  box('#18a066',x-4,y-29,8,13)
  rect('#8be754',x-3,y-27,3,7)
 }
 // Rear wall, recessed lights, pipework and lookout windows.
 rect('#a1c6dc',0,0,432,218)
 rect('#6586b1',0,0,432,74)
 rect('#b8d3e2',0,6,432,59)
 for(let x=0;x<432;x+=27){rect('#7b9bbd',x,2,1,67);rect('#d8edf1',x+1,2,2,65)}
 box('#79a1bd',-2,0,436,9,2);rect('#d8f5fb',0,2,432,2)
 box(shade,-2,61,436,15,2);rect(sky,0,64,432,3)
 for(const x of [7,139,271,403]){
  box('#5d83a3',x,4,22,75,2)
  rect('#bbdded',x+3,7,9,67);rect(white,x+3,7,3,63)
  box('#426986',x,16,22,6);box('#426986',x,53,22,6)
  lamp(x+8,35,mint)
 }
 for(const x of [39,171,303]){
  box(shade,x,14,90,41,2)
  box(sky,x+4,17,82,35)
  rect('#4bbbef',x+5,19,80,11)
  rect('#fefee1',x+7,28,29,3);rect('#fefee1',x+17,25,11,3);rect('#fefee1',x+64,22,18,3)
  rect('#11a2d9',x+5,37,80,14);rect('#0acee1',x+5,41,80,8);rect(white,x+5,36,80)
  for(let i=0;i<7;i++)rect('#c7ffff',x+6+(t*4+i*13)%73,39+i%4*3,5)
  for(const dx of [29,59])box('#a4dff5',x+dx,16,4,37)
  box('#82b4cb',x-2,53,94,6);rect(white,x,54,90)
  box(shade,x+19,5,52,7);rect('#fff7a9',x+21,8,48,3);rect(white,x+24,8,42)
 }
 // Tile floor and the central cable duct with strands to each rig.
 for(let y=76;y<218;y+=16){
  for(let x=0;x<432;x+=24){
   rect('#789cb7',x,y,24,16)
   rect((x/24+y/16)%2<1?'#adcbd4':'#bddbe0',x+1,y+1,23,15)
   rect('#deeeed',x+1,y+1,23)
  }
 }
 box(shade,-2,149,436,10);rect(ink,0,153,432,2)
 for(let i=0;i<18;i++)rect(i%2?mint:sky,Math.floor((i*24+t*24)%432),153,7,2)
 for(const x of [84,216,348]){
  box(shade,x-3,116,7,42);rect(mint,x,118,2,38)
 }
 function fan(x,y,r,phase){
  for(let j=-r;j<=r;j++){
   const d=Math.floor(Math.sqrt(r*r-j*j))
   rect(ink,x-d,y+j,d*2+1)
  }
  for(let j=0;j<5;j++){
   const n=j*Math.PI*.4+phase
   for(let k=2;k<r;k++)rect(k<r-2?'#b1ecff':'#40adeb',x+Math.cos(n+k*.1)*k-1,y+Math.sin(n+k*.1)*k-1,3,2)
  }
  rect(white,x-1,y-1,3,3)
 }
 // Three individual stations. Fans speed up while processing or replaying a sample.
 for(let i=0;i<3;i++){
  const x=84+i*132,busy=work&&i===job.winner||diag&&focus===i,selected=focus===i
  const tone=[yellow,'#ff8265',mint][i],glow=!job.rows[i].admitted?'#9eaabe':selected?tone:sky
  rect('#5f8cab',x-52,111,104,16)
  box('#346396',x-53,87,106,35,2)
  box('#acd9eb',x-48,99,96,23,2)
  for(const dx of [-44,28]){
   box('#719cbd',x+dx,102,16,16)
   rect(ink,x+dx+4,105,8,2);rect(ink,x+dx+4,109,8,2)
  }
  box('#f0c07c',x-56,86,112,13,2);rect('#fff8b7',x-54,88,108,3);rect(wood,x-54,94,108,3)
  box('#5788ad',x-32,80,22,8)
  box('#86becd',x-49,48,57,36,2)
  box('#143e64',x-45,52,49,27,2)
  rect(glow,x-42,55,39,2)
  rect('#7399aa',x-42,59,23);rect('#7399aa',x-42,61,12)
  for(let k=0;k<10;k++){
   const v=Math.round((Math.sin(k*3+t*(busy?13:3))*.5+.5)*(busy?11:5))+2
   rect(glow,x-42+k*4,76-v,3,v)
  }
  box('#36556f',x-42,89,43,6);for(let k=0;k<10;k++)rect(white,x-40+k*4,91,3,2)
  box('#567691',x+15,43,39,47,2);box('#c2e7ef',x+15,43,32,47,2)
  rect(white,x+17,45,28,2);rect('#426280',x+48,52,4,30)
  lamp(x+19,48,busy||Math.floor(t*2+i)%2?glow:shade)
  rect(ink,x+29,49,12,2)
  for(let k=0;k<2;k++)fan(x+30,61+k*17,8,t*(busy?10:2)+k*2)
  if(selected){rect(yellow,x-53,99,106,3);stripe(x-17,115,8)}
  if(!arriving||s.t>6.7+i*1.05)Sprites.person(c,x-8,128,1.32,'miner',i,busy?'work':check?'inspect':'idle',1,t)
 }
 plant(14,123);plant(416,123)
 for(const [x,color] of [[75,sky],[216,'#ab8bf8'],[357,yellow]]){
  rect('#64859c',x-39,187,78,10)
  box('#506e96',x-37,170,74,24,2);rect(color,x-34,182,68,3)
  box('#daedf5',x-41,168,82,12,2);rect(white,x-38,170,76,2)
  stripe(x-10,188,5)
 }
 box('#22466f',47,150,27,23,2);rect(sky,51,154,18,13)
 rect(white,54,157,11,2);rect(white,54,161,8,2)
 Sprites.person(c,95,173,1.1,'local',1,'work',-1,t)
 for(let i=0;i<3;i++)Sprites.person(c,189+i*27,175,1,'judge',i,check?'inspect':'idle',i===2?-1:1,t)
 box(wood,329,158,19,15);rect('#fffbe4',331,158,15,13);rect(wood,333,160,8,2);rect(wood,333,164,10)
 Sprites.person(c,366,175,1.15,'owner',0,'work',-1,t)
 plant(14,213);plant(416,213)
}

