// Positions are in native map pixels. All tours, interactions and tracking use the same coordinates.
function createWorld(action) {
 const $=id=>document.getElementById(id), view=$('view'), world=$('world'), pins=$('pins')
 const W=1672,H=941,canvas=$('life'), ctx=canvas.getContext('2d'), atlas=$('buildings')
 canvas.width=W; canvas.height=H
 const plots=[[411,453],[869,449],[844,692]]
 const foot=[[422,480],[872,489],[844,715]], pier=[193,758], port=[418,651], steps=[446,535]
 const west=[592,481],center=[876,503],east=[1092,500],school=[1274,448]
 const fork=[522,482],square=[665,500],south=[678,612]
 const toPlots=[
  [port,[396,605],steps,fork],
  [port,[396,605],steps,fork,west,square,center],
  [port,[600,651],south,[718,656],[720,710]]
 ]
 const toTests=[
  [[1153,457],east,center,square,west],
  [[1153,457],east],
  [[1153,457],east,[1196,531],[1237,580],[1166,649]]
 ]
 const classnames=['显卡工坊','水冷站','中继站']
 const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const small=()=>innerWidth<740
 let z=1,dx=0,dy=0,scale=1,contacts=new Map(),dragged=false,actors=[],oldWidth=0
 let coinText=[]
 let followId=-1,target=null,state,sites=[],tagHits=[],touch=false
 const beacon=document.createElement('div'),tip=document.createElement('div')
 beacon.className='hot-boundary'
 tip.className='hot-brief panel'
 tip.setAttribute('role','region')
 world.append(beacon)
 view.after(tip)
 function dismiss(){
  beacon.hidden=tip.hidden=true
  target=null
  view.classList.remove('can-visit')
 }
 dismiss()
 function follow(id){
  dismiss()
  const a=actors.find(p=>p.id===id)
  if(!a)return
  followId=id
  z=small()?2.65:2.1
  project()
  centerActor(a,1)
 }
 function centerActor(a,p){
  const tx=(W/2-a.x)*scale,ty=(H/2-a.y+35)*scale
  dx+=(tx-dx)*p;dy+=(ty-dy)*p;project()
 }
 function at(e){
  const r=world.getBoundingClientRect()
  return [(e.clientX-r.left)/scale,(e.clientY-r.top)/scale]
 }
 function findPerson(x,y){
  let best=null,limit=Math.max(29,(touch?19:14)/scale)
  for (const p of actors){
   if(p.id<0)continue
   const d=Math.hypot(x-p.x,y-p.y+12*p.scale)
   if(d<limit){limit=d;best=p}
  }
  return best
 }
 function hitTag(x,y){
  return tagHits.find(p=>Math.abs(p.x-x)<p.w/2+5&&Math.abs(p.y-y)<19)
 }
 function findSite(x,y){
  return sites.find(p=>Math.abs(x-p.x)<p.w/2&&Math.abs(y-p.y)<p.h/2)
 }
 // Only an intentional click or tap opens a building card. Map labels remain shortcuts.
 function siteInfo(site){
  target=site
  followId=-1
  beacon.hidden=tip.hidden=false
  const {x,y,w,h,title,term,desc,status,players,level,act,n,label}=site
  const style=(x,y)=>x*100/y+'%'
  beacon.style.cssText='left:'+style(x-w/2,W)+';top:'+style(y-h/2,H)+';width:'+style(w,W)+';height:'+style(h,H)
  tip.setAttribute('aria-label',title+'信息')
  tip.innerHTML='<div class="cardhead"><b>'+title+'</b><small>'+term+'</small><button class="brief-close" aria-label="关闭建筑信息">'+Art.glyph('close',16)+'</button></div>'+
   '<div class="hot-label">Lv.'+level+' · '+players+'　'+status+'</div><p>'+desc+'</p>'+
   '<button class="btn main mini" data-act="'+act+'" data-n="'+n+'">'+label+' '+Art.glyph('arrow',15)+'</button>'
  const bounds=beacon.getBoundingClientRect(),tw=tip.offsetWidth,th=tip.offsetHeight
  const tag=pins.querySelector('.maptag[data-site="'+sites.indexOf(site)+'"]')
  const top=tag?Math.min(bounds.top,tag.getBoundingClientRect().top):bounds.top
  const cx=bounds.left+(bounds.width-tw)/2,cy=bounds.top+(bounds.height-th)/2
  const positions=[[cx,top-th-12],[bounds.right+12,cy],[bounds.left-tw-12,cy],[cx,bounds.bottom+12]]
  const [px,py]=positions.find(([x,y])=>x>=8&&x+tw<=innerWidth-8&&y>=8&&y+th<=innerHeight-10)
   ||[cx,top-th>20?top-th-12:bounds.bottom+12]
  tip.style.cssText='left:'+clamp(px,9,innerWidth-tw-9)+'px;top:'+clamp(py,8,innerHeight-th-10)+'px'
 }
 tip.addEventListener('click',e=>{if(e.target.closest('button'))dismiss()})
 view.addEventListener('pointerleave',()=>view.classList.remove('can-visit'))
 document.addEventListener('pointerdown',e=>{
  if(!tip.contains(e.target)&&(!view.contains(e.target)||e.target.closest('button')))dismiss()
 },true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){dismiss();followId=-1}})
 function project(){
  const w=view.clientWidth,h=view.clientHeight, portrait=h>w*1.05
  const fit=portrait?Math.min(w*1.18/W,h*.75/H):Math.min(w*.925/W,h*.962/H)
  scale=fit*z
  const maxX=Math.max(0,(scale*W-w*.74)/2),maxY=Math.max(0,(scale*H-h*.60)/2)
  dx=clamp(dx,-maxX,maxX);dy=clamp(dy,-maxY,maxY)
  const left=Math.round((w-scale*W)/2+dx+(!small()&&z<=1.1?w*.022:0))
  const top=Math.round((h-scale*H)/2+dy+(portrait?h*.038:h*.003))
  world.style.cssText='width:'+Math.round(W*scale)+'px;height:'+Math.round(H*scale)+'px;transform:translate3d('+left+'px,'+top+'px,0);--sz:'+clamp(scale*1.24,small()?.62:.78,1.15)
  view.classList.toggle('tiny',scale<.45)
  if($('out'))$('out').disabled=z<=.75
  if($('in'))$('in').disabled=z>=2.65
 }
 function zoom(f,x,y){
  dismiss();followId=-1
  const prev=z
  z=f===0?1:clamp(z*f,.75,2.65)
  if(!f) dx=dy=0
  else {
   const mx=(x??innerWidth/2)-innerWidth/2,my=(y??innerHeight/2)-innerHeight/2
   dx=mx+(dx-mx)*z/prev;dy=my+(dy-my)*z/prev
  }
  project()
 }
 addEventListener('resize',()=>{if(oldWidth!==innerWidth){oldWidth=innerWidth;zoom(0)}else project()})
 view.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001),e.clientX,e.clientY)},{passive:false})
 const separation=()=>dist(...Array.from(contacts.values()))
 view.onpointerdown=e=>{
  if(e.target.closest('button')||e.button!==0)return
  touch=e.pointerType==='touch'||e.pointerType==='pen'
  if(!contacts.size) dragged=false
  contacts.set(e.pointerId,[e.clientX,e.clientY])
  view.setPointerCapture(e.pointerId)
 }
 view.onpointermove=e=>{
  const id=e.pointerId, last=contacts.get(id)
  if(!last){
   if(e.pointerType!=='mouse')return
   const b=e.target.closest('button')
   const [x,y]=at(e),hit=findPerson(x,y)||hitTag(x,y)
   const site=b?sites[Number(b.dataset.site)]:!hit&&findSite(x,y)
   view.classList.toggle('can-visit',!!(site||hit))
   return
  }
  const now=[e.clientX,e.clientY]
  if(contacts.size===2){
   dismiss();followId=-1
   dragged=true
   const p=separation();contacts.set(id,now)
   if(p>4) zoom(separation()/p)
  }else if(dragged||dist(now,last)>4){
   dismiss();followId=-1;dragged=true;contacts.set(id,now);dx+=now[0]-last[0];dy+=now[1]-last[1]
   view.classList.add('moving');project()
  }
 }
 view.onpointerup=view.onpointercancel=e=>{
  if(!contacts.delete(e.pointerId))return
  view.classList.remove('moving')
  if(dragged||e.type==='pointercancel')return
  const [x,y]=at(e)
  const tag=hitTag(x,y),a=findPerson(x,y)
  if(tag||a) {
   dismiss()
   const id=tag?tag.id:a.id
   action(id===8&&state.phase==='complaint'?'case':'person',id)
   return
  }
  const site=findSite(x,y)
  if(site){
   if(target!==site)siteInfo(site)
   else{dismiss();action(site.act,site.n)}
   return
  }
  dismiss()
  if(Math.abs(x-104)<73&&Math.abs(y-780)<42){action(state.phase==='complaint'?'case':'orders');return}
  if(Math.abs(x-1570)<45&&Math.abs(y-432)<90){action('help');return}
  for(const [i,p] of plots.entries())if(Math.abs(p[0]-x)<94&&y>p[1]-82&&y<p[1]+15){action('plot',i);return}
 }
 function mark(s,selection,labels) {
  state=s;sites=[];dismiss()
  const P=s.phase,live=s.builds[0]>=0&&!(P==='build'&&s.construct===0)
  const registered=live&&(P!=='arrival')?3:0
  const facilityLevel=1+s.builds.slice(1).filter((v,k)=>v>=0&&!(P==='build'&&s.construct===k+1)).length
  const working=['test','vote','consensus'].includes(P)
  const place=(x,y,html)=>'<div class="anchor" style="left:'+x*100/W+'%;top:'+y*100/H+'%">'+html+'</div>'
  const tag=(x,y,id,g,name,focus=false,n=0,site=-1)=>place(x,y,'<button class="maptag '+(focus?'goal':'')+'" data-act="'+id+'" data-n="'+n+'" data-site="'+site+'">'+Art.icon(g,22)+name+(focus?'<b>!</b>':'')+'</button>')
  const addSite=(x,y,w,h,title,term,level,players,status,desc,act,label,n=0)=>
   sites.push({x,y,w,h,title,term,level,players,status,desc,act,label,n})-1
  const judge=addSite(1294,297,276,299,'验证中心','Validator',1,'登记 3 人',working?'评测中':'待命',
   '验证者独立检查合规矿工的样本，再按实测结果提交权重。','verify','查看验证')
  const portAct=P==='complaint'?'case':P==='receipt'?'report':'orders'
  const portSite=addSite(242,736,256,130,'API 港口','服务网关',1,'客户 '+(registered?1:0)+' 人',P==='ready'?'有新委托':P==='complaint'?'客户投诉':registered?'已连通':'待开通',
   '岛外应用把需求发到这里，服务网关依照本岛规则将任务交给矿工。',portAct,P==='complaint'?'处理投诉':P==='receipt'?'查看账单':'查看订单')
  let h=labels?tag(1308,119,'verify','shield','验证中心',P==='vote',0,judge):''
  if(P==='charter')h+=tag(874,383,'rules','flag','制定岛规',true)
  if(P==='ready'&&selection===null) h+=tag(small()?286:226,617,'orders','mail','新委托',true,0,portSite)
  else if(P==='complaint')h+=tag(small()?286:222,592,'case','mail','客户投诉',true,0,portSite)
  else if(P==='receipt')h+=tag(small()?286:222,616,'report','coin','查看收益',true,0,portSite)
  else if(labels)h+=tag(small()?286:220,638,'orders','mail','API 港口',false,0,portSite)
  plots.forEach(([x,y],i)=>{
   const k=s.builds.indexOf(i)
   if(k===-1&&(selection!==null||P==='plan'||P==='charter'&&i===2)){
    h+=place(x,y-33,'<button class="site '+(selection!==null||P==='plan'?'hot':'')+'" aria-label="选择'+['西','东','南'][i]+'侧地块" data-act="plot" data-n="'+i+'">'+Art.glyph('plus',24)+'</button>')
   }else if(k>=0 && (P!=='build'||s.construct!==k)){
    const [w,bh]=dimensions(k,i),act=k===0?'room':'plot'
    const site=addSite(x,y-bh/2,w*.94,bh,classnames[k],['Miner','散热设施','通信设施'][k],
     k===0?facilityLevel:1,'登记 '+(k===0?registered:0)+' 人',
     [P==='work'?'运算中':P==='arrival'?'入驻中':working?'接受抽检':'已开机','冷却中',s.auto?'自动运营':'手动运营'][k],
     ['矿工在这里部署显卡、接收任务。进入机房可查看设备和管理子网。','降低显卡持续运转时的温度，保护加速档矿工。','建成后可让显卡岛自动接单、评分和结算。'][k],
     act,k===0?'进入工坊':'管理设施',i)
    if(labels&&(!working||k===0)&&P!=='pay'&&P!=='arrival')
      h+=tag(x,y-bh-26,act,['gpu','power','mail'][k],classnames[k],false,i,site)
    if(!labels||P==='pay'||P==='arrival')h+=place(x,y-bh*.46,'<button aria-label="'+(k===0?'进入':'管理')+classnames[k]+'" class="facility" data-site="'+site+'" data-act="'+act+'" data-n="'+i+'"></button>')
   }
  })
  pins.innerHTML=h
 }
 // Travel at uniform speed along a polyline, including bends and stairs.
 function walk(path,p){
  const lengths=path.slice(1).map((b,i)=>dist(path[i],b)),total=lengths.reduce((a,b)=>a+b,0)
  let d=clamp(p)*total
  for(let i=0;i<lengths.length;i++){
   const [x,y]=path[i],[X,Y]=path[i+1]
   if(!lengths[i])continue
   if(d<=lengths[i]||i===lengths.length-1)return [x+(X-x)*d/lengths[i],y+(Y-y)*d/lengths[i],X<x?-1:1]
   d-=lengths[i]
  }
  return path[0]
 }
 const box=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 function shine(x,y,n){
  box('#b2faff',x-n*1.7,y-1,Math.ceil(n*3.4),2)
  box('#fffde4',x-1,y-n,2,n*2)
  box('#fff',x-2,y-2,4,4)
 }
 function water(t){
  for(let i=0;i<88;i++){
   let x=(i*237.7)%W,y=(i*103)%H
   if(y>106&&y<824&&x>65&&x<1596&&!(x<256&&y<218)&&!(x>1420&&y<235)&&!(x>1244&&y>742)&&!(x<123&&y>683))continue
   if(x>1548&&y>347&&y<614)continue
   const e=(t*.51+.7863*i)%1
   ctx.globalAlpha=Math.sin(Math.PI*e)*.89
   x+=e*14
   if(i%4===0)shine(x,y,Math.ceil(5*Math.sin(Math.PI*e)))
   else {box('#76f8ff',x,y,16,2);box('#b7ffff',x+16,y-2,7,2);box('#94ffff',x-7,y+2,4,2)}
  }
  ctx.globalAlpha=1
  for(let i=0;i<3;i++) {
   const x=(t*39+i*39+1380)%(W+210)-90,y=107+i*23+Math.sin(t+i)*6
   const wing=Math.round(Math.sin(t*5+i)*4)
   for(const side of [-1,1])for(let j=0;j<5;j++){
    const h=y+j*wing*.42-3*Math.sin(j*.76)
    box('#2564a4',x+side*j*2,h+2,3,3);box('#fffef3',x+side*j*2,h,3,3)
   }
  }
  Sprites.boat(ctx,1380+Math.cos(t*.08)*109,821+Math.sin(t*.12)*22,1.64,'sail',Math.sin(t*.08)>0?-1:1,t,true)
 }
 function bubble(x,y,text,t,bg='#fff9e6',id=-1,sign=''){
  ctx.save();ctx.font='900 18px "PingFang SC",sans-serif'
  const w=Math.ceil(ctx.measureText(text).width)+22+(sign?24:0)
  x=Math.round(x);y=Math.round(y-70+Math.sin(t*4)*2)
  ctx.beginPath();ctx.roundRect(x-w/2,y-16,w,32,9);ctx.fillStyle=bg;ctx.strokeStyle='#20334b';ctx.lineWidth=3;ctx.fill();ctx.stroke()
  ctx.textAlign='center';ctx.fillStyle='#1f3548';ctx.fillText(text,x+(sign?12:0),y+6)
  if(sign){
   const cx=x-w/2+17,ok=sign==='ok'
   ctx.fillStyle=ok?'#0d915a':'#da4330';ctx.beginPath();ctx.roundRect(cx-10,y-10,20,20,4);ctx.fill()
   ctx.beginPath();ctx.strokeStyle='white';ctx.lineCap='round';ctx.lineWidth=3
   if(ok){ctx.moveTo(cx-5,y);ctx.lineTo(cx-1,y+4);ctx.lineTo(cx+6,y-5)}
   else{ctx.moveTo(cx-5,y-5);ctx.lineTo(cx+5,y+5);ctx.moveTo(cx-5,y+5);ctx.lineTo(cx+5,y-5)}
   ctx.stroke()
  }
  if(id>=0)tagHits.push({x,y,w,id})
  ctx.restore()
 }
 const money=n=>Number(n.toFixed(2))
 function coins(a,text,p,offset=0,color='#ffdf5d'){
  if(!a||p<0||p>1)return
  const {x,y,id}=a
  for(let j=0;j<4;j++){
   const k=(p*1.6-j*.14);if(k<=0||k>1)continue
   const X=x+Math.cos(j*4)*k*51,Y=y-26-k*96-Math.sin(k*Math.PI)*45
   ctx.globalAlpha=clamp(4-4*k)
   box('#703b24',X-7,Y-8,15,17);box('#ffba19',X-5,Y-6,11,13);box('#fff5a1',X-2,Y-4,4,8)
   tagHits.push({x:X,y:Y,w:21,id})
  }
  ctx.globalAlpha=1;coinText.push([x,y-offset-15*p,text,p,color,id])
 }
 function pay(people,job,p){
  coinText=[]
  const person=n=>people.find(a=>a.id===n)
  const show=(n,amt,off=0,from=.26,to=1,prefix='',bg)=>{
   if(amt>0)coins(person(n),prefix+'+'+money(amt)+' 点',(p-from)/(to-from),off,bg)
  }
  if(p<.33){
   if(job.rent>0&&!job.dispute){
    const customer=person(8)
    if(customer)bubble(customer.x,customer.y,'−'+money(job.rent)+' 岛币',p,'#ffeaa7',8)
    coins(person(job.winner),'租金 +'+money(job.rent)+' 币',p/.33,0,'#b2f7ed')
   }else if(job.dispute)bubble(209,745,'暂停付款',p,'#ffc3aa',8)
  }
  show(6,job.owner,0,.17)
  job.rows.forEach((r,i)=>show(i,r.reward,i===1?45:0,.33+i*.055))
  job.votes.forEach((v,i)=>show(i+3,v.personal??v.reward,i===1?38:0,.37+i*.055,1,'','#eadbff'))
  show(7,job.delegates?.[0],0,.53,1,'分红 ','#baffd5')
  show(0,job.delegates?.[1],90,.57,1,'分红 ','#baffd5')
  for(const label of coinText)bubble(...label)
  if(p>=.26&&job.root>0)bubble(1335,320,'根网 +'+money(job.root)+' 点',p,'#eadbff')
 }
 function dimensions(k,i){
  const w=(i===2?201:245)*(k===0?1:.8)
  return [w,w*cuts[k][3]/cuts[k][2]]
 }
 function construction(s,t,selection,progress,actor){
  const P=s.phase
  plots.forEach(([x,y],i)=>{
   const k=s.builds.indexOf(i)
   if(k<0){
    if(selection!==null||P==='plan'||P==='charter'&&i===2){
     ctx.save();ctx.beginPath();ctx.ellipse(x,y-28,106,41,0,0,Math.PI*2)
     ctx.fillStyle='rgba(255,242,159,.28)';ctx.fill();ctx.setLineDash([11,7]);ctx.strokeStyle='#fff9cf';ctx.lineWidth=4;ctx.lineDashOffset=-t*18;ctx.stroke();ctx.restore()
    }
    // Empty plots have low wooden survey stakes, leaving grass and paths visible.
    for(const [ax,ay] of [[-84,-6],[84,-6],[-84,-63],[84,-63]]){
     box('#64402d',x+ax-5,y+ay-20,10,21)
     box('#da8b3d',x+ax-3,y+ay-18,6,15);box('#ffe789',x+ax-3,y+ay-18,6,4)
     box('#fff5c3',x+ax-4,y+ay-12,8,4)
    }
    return
   }
   const building=P==='build'&&s.construct===k,a=building?progress:1
   const [sx,sy,sw,sh]=cuts[k],[w,h]=dimensions(k,i)
   ctx.fillStyle='#214a4259';ctx.beginPath();ctx.ellipse(x,y-9,w*.51,23,0,0,Math.PI*2);ctx.fill()
   ctx.save();ctx.beginPath();ctx.rect(x-w/2,y-h*a-2,w,h+5);ctx.clip()
   if(atlas.naturalWidth)ctx.drawImage(atlas,sx,sy,sw,sh,x-w*.5,y-h,w,h)
   ctx.restore()
   if(building){
    for(let j=0;j<6;j++)shine(x+Math.sin(t*3+j*5)*w*.48,y-h*a+Math.cos(t*5+j)*18,4)
    actor('local',2,[x-w*.45,y+8,1],'work','施工中')
   }else if(k===0){
    if(P==='work'||P==='test')for(const f of [-1,1]){
     const cx=x+f*w*.123,cy=y-h*.82
     for(let j=0;j<3;j++){
      const rot=t*7+j*Math.PI*2/3
      box('#aafaff',cx+Math.cos(rot)*w*.058,cy+Math.sin(rot)*w*.055,4,4)
     }
    }
    if(P==='pay')shine(x,y-h*.36,9)
   }
  })
 }
 function stripe(path,t,c,speed=.42){
  ctx.save();ctx.lineCap='round'
  ctx.beginPath();for(const [x,y] of path)ctx.lineTo(x,y)
  ctx.strokeStyle='#152c56a1';ctx.lineWidth=7;ctx.stroke()
  ctx.strokeStyle=c;ctx.lineWidth=3;ctx.stroke()
  for(let j=0;j<9;j++){
   const [x,y]=walk(path,(t*speed+j/9)%1)
   box('#1f4464',x-5,y-4,11,10);box(c,x-3,y-2,7,6);box('white',x-2,y-2,3,3)
  }
  ctx.restore()
 }
 function draw(s,t,progress,job,selection){
  const P=s.phase,dt=s.t,people=[]
  tagHits=[]
  ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=false
  water(t)
  const f=P==='arrival'?clamp(dt/1.6):0
  const outbound=P==='build'&&s.construct===0
  const complaint=P==='complaint'&&!s.fixedLoad
  const boatX=P==='arrival'?-82+f*185:outbound?106-progress*205:106+Math.cos(t*.33)*8
  Sprites.boat(ctx,boatX,811+Math.sin(t*2)*3,2.14,'ferry',outbound?-1:1,t,P==='arrival'&&f<1||outbound)
  const actor=(kind,i,[x,y,d],a='idle',note='',scale=2.06)=>{
   const id=kind==='miner'?i:kind==='judge'?3+i:kind==='owner'?6:i<2?7+i:-1
   people.push({kind,i,x,y,d:d||1,a,note,scale,id})
  }
  const cliff=[[584,232],[682,215],[841,199],[1020,211]]
  actor('local',2,walk([...cliff,...cliff.slice(0,-1).reverse()],(t*.046)%1),'walk','',1.28)
  const station=Math.max(0,s.builds[0]),dest=foot[station]
  const minersHere=s.builds[0]>=0&&!outbound
  const checking=['test','vote','consensus'].includes(P),paying=P==='pay'
  construction(s,t,selection,progress,actor)
  // The harbor representative stays with the same request until the receipt.
  if(minersHere&&P!=='arrival'){
   const client=walk([[218,748],[291,704],[350,681],[371,674]],P==='work'?Math.sin(progress*Math.PI):0)
   const status=complaint?'验收失败':P==='work'?(progress<.25?'API 请求':progress>.8?'收取结果':'等待交付'):P==='receipt'?'验收通过':P==='ready'&&s.labels?ticket():''
   if(P==='work'&&progress>.5)client[2]=-1
   actor('local',1,client,P==='work'?'walk':P==='receipt'?'cheer':complaint?'inspect':'idle',status,2)
  }
  const dayWalk=(t*.035)%1
  const traderPath=!minersHere||station!==0?[[514,483],west,square,[735,501],square,west,[514,483]]:
    [[880,498],[947,501],east,[947,501],[880,498]]
  const trader=walk(traderPath,Math.min(dayWalk/.83,1))
  actor('local',0,trader,paying?'cheer':dayWalk>.83?'idle':'walk',s.labels&&!paying&&!checking&&P!=='arrival'?'小湾 · 质押者':'',1.94)
  const owner=!minersHere?[874,467,1]:station===1?[783,592,1]:station===0?[742,498,1]:[871,466,1]
  actor('owner',0,owner,paying||P==='arrival'?'cheer':P==='charter'?'idle':'work')
  const orderRoute=[pier,[345,681],...toPlots[station]]
  if(minersHere){
   for(let i=0;i<3;i++){
    const path=[...orderRoute,[dest[0]+(i-1)*60,dest[1]+(i===1?14:0)]]
    const p=P==='arrival'?(dt-1.55-i*1.05)/5.15:1
    if(p<0)continue
    let pos=walk(path,p)
    const busy=job.winner===i&&P==='work'
    const admitted=job.rows[i].admitted
    let a=p<1?'carry':paying&&job.rows[i].reward+job.rows[i].rent?'cheer':busy||checking&&admitted?'work':'idle'
    let note=''
    if(busy){
     const run=progress<.22?progress/.22:progress>.8?(1-progress)/.2:1
     const side=station===0?1:-1
     const route=[pos,[dest[0]+side*124,dest[1]+11],[dest[0]+side*149,dest[1]-31]]
     pos=walk(route,run)
     if(run<1){a=progress<.22?'carry':'walk';pos[2]=progress<.22?side:-side}
     note=job.rows[i].name+(progress<.22?'接单！':progress>.8?'交付！':' '+Math.floor((progress-.22)/.58*100)+'% · '+temp(i)+'°C')
     if(run===1)for(let j=0;j<4;j++)shine(pos[0]+(j%2?29:-29),pos[1]-20-(j*16+t*37)%35,3)
    }
    if(checking&&!admitted)note='未准入'
    if(p>=1&&!busy&&!checking&&!paying&&P!=='arrival'&&P!=='work'){
     const u=(t*.061+i*.36)%1
     if(u<.42&&i!==1){pos[0]+=(i===0?-1:1)*Math.sin(u/.42*Math.PI)*28;pos[2]=(i===0?-1:1)*(u<.21?1:-1);a='walk'}
     if(u>.81)note=admitted?['等新单','机器就绪','♪'][i]:'未准入'
    }
    if(P==='arrival'&&p<1&&i===0&&p>.18&&p<.74)note='带卡上岛！'
    actor('miner',i,pos,a,note,2.17)
   }
  }
  const testArea=[[618,576],[1050,582],[1075,681]][station]
  const [tx,ty]=testArea
  for(let i=0;i<3;i++){
   const p=P==='test'?clamp((progress-i*.055)*2.25):P==='vote'?1:P==='consensus'?1-clamp(progress*1.16-i*.08):0
   const start=[1200+i*64,466-(i%2)*15,-1]
   const path=[start,...toTests[station],[tx+(i-1)*102,ty+(i%2)*14]]
   let pos=walk(path,p),a=p>0&&p<1?'walk':p===1?'inspect':paying?'cheer':'idle'
   if(P==='consensus')pos[2]=1
   if(!p&&i===0&&!paying&&!checking){
    const q=(t*.055)%1
    pos=walk([start,[1155,462],[1092,499],[1155,462],start],clamp(q*1.4));a=q<.71?'walk':'inspect'
   }
   actor('judge',i,pos,a,'',1.96)
  }
  actors=people.sort((a,b)=>a.y-b.y)
  const byId=n=>people.find(a=>a.id===n)
  if(P==='work'){
   const response=progress>.8
   const route=[[byId(8).x,byId(8).y],[345,681],...toPlots[station],[byId(job.winner).x,byId(job.winner).y]]
   const path=response?route.reverse():route
   stripe(path,t,response?'#fff680':'#26ffec')
   if(progress<=.22||response){
    const [x,y]=walk(path,response?(progress-.8)/.2:progress/.22)
    box('#173850',x-17,y-21,34,25)
    box(response?'#ffc341':'#65deff',x-14,y-18,28,19)
    for(let j=0;j<8;j++){
     box('#173850',x-14+j*2,y-18+j,3,3);box('#173850',x+12-j*2,y-18+j,3,3)
    }
    box('#d94838',x-3,y-11,7,7);box('#ffd779',x-1,y-10,3,2)
   }
  }
  if(P==='test'||P==='consensus'){
   const route=[school,...toTests[station],testArea,dest]
   stripe(P==='test'?route:route.reverse(),t,'#e8afff')
  }
  if(paying){
   const winner=byId(job.winner)
   if(progress<.34&&job.rent>0&&!job.dispute)stripe([...orderRoute,[winner.x,winner.y]],t,'#ffe75c')
   else{
    stripe([school,east,center,owner],t,'#ffe75c')
    stripe([owner,dest],t,'#ffe75c')
    if(progress>.52&&job.delegates?.[0])stripe([school,trader],t,'#90ffac')
   }
  }
  const focus=followId>=0?byId(followId):null
  if(followId>=0){
   if(!focus)followId=-1
   else{
    centerActor(focus,.13)
    ctx.lineWidth=6;ctx.strokeStyle='#ffe411';ctx.beginPath();ctx.ellipse(focus.x,focus.y,32,12,0,0,2*Math.PI);ctx.stroke()
    if(followId===7||followId===0)job.votes.forEach((v,i)=>{
     if(followId===7?v.xw:v.hx){
      const judge=byId(i+3)
      stripe([[focus.x,focus.y],[judge.x,judge.y]],t,'#9effcc',.21)
     }
    })
   }
  }
  for(const p of people)Sprites.person(ctx,p.x,p.y,p.scale,p.kind,p.i,p.a,p.d,t)
  for(const p of people)if(p.note)bubble(p.x,p.y,p.note,t,p.id===7?'#beffdf':p.id===8?complaint?'#ffb49e':'#bcf7ff':'#fff9e6',p.id)
  // Compare the same miner's samples across validators. A red mark indicates a missed
  // sample even if the score later clears the island's overall threshold.
  if((P==='test'&&progress>.56)||P==='vote'){
   const eligible=job.rows.map((r,i)=>r.admitted?i:-1).filter(i=>i!==-1)
   const ix=job.dispute||P==='vote'?job.winner:eligible[Math.min(eligible.length-1,Math.floor((progress-.56)/.44*eligible.length))]
   const name=job.rows[ix].name
   job.votes.forEach((v,i)=>{
    const check=v.checks[ix],ok=check.hits===check.count
    const a=byId(3+i)
    bubble(a.x,a.y-3,name+' '+check.hits+'/'+check.count,t,ok?'#e4ffde':'#ffd6c2',a.id,ok?'ok':'fail')
   })
  }
  if(paying)pay(people,job,progress)
  if(focus&&!focus.note&&!paying&&!checking){
   const label=[...job.rows.map(m=>m.name),...job.votes.map(v=>v.name),'岛主','小湾',job.order.client][followId]
   bubble(focus.x,focus.y,label,t,'#fff9be',followId)
  }
  if((P==='ready'||P==='charter')&&Math.sin(t*1.7)>.2)shine(1575,385,13)
 }
 const cuts=[[30,128,664,510],[754,108,664,536],[1478,74,664,573]]
 setTimeout(()=>{oldWidth=innerWidth;project()},0)
 return {mark,draw,zoom,project,follow}
}

