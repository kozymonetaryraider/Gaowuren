// All HUD artwork is drawn on a 32 px grid. Render once, then share between buttons.
const Art = (()=>{
 const cache={},ink='#20334c',white='#fffbe1',gold='#ffb721',shine='#ffeb67',copper='#c16222',
  blue='#397bcf',sky='#76dcff',aqua='#25cda0',teal='#168375',red='#f05037',wood='#a45132'
 function make(id) {
  const a=document.createElement('canvas'); a.width=a.height=32
  const g=a.getContext('2d')
  const r=(c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  function b(c,x,y,w,h,d=1){r(ink,x,y,w,h);r(c,x+d,y+d,w-d*2,h-d*2)}
  function e(c,x,y,w,h=w){
   for(let j=-h;j<=h;j++){let i=Math.round(w*Math.sqrt(1-j*j/((h+.24)**2))); r(c,x-i,y+j,2*i+1)}
  }
  function l(c,x,y,X,Y,n=1){
   const m=Math.max(Math.abs(X-x),Math.abs(Y-y),1)
   for(let j=0;j<=m;j++)r(c,Math.round(x+(X-x)*j/m),Math.round(y+(Y-y)*j/m),n,n)
  }
  function poly(c,...p){
   for(let y=0;y<32;y++){
    const hits=[]
    for(let i=0;i<p.length;i+=2){
     const k=(i+2)%p.length,x1=p[i],x2=p[k],y1=p[i+1],y2=p[k+1]
     if(y>=Math.min(y1,y2)&&y<Math.max(y1,y2))hits.push(Math.round(x1+(x2-x1)*(y-y1)/(y2-y1)))
    }
    hits.sort((a,b)=>a-b)
    for(let i=0;i<hits.length;i+=2)r(c,hits[i],y,hits[i+1]-hits[i]+1)
   }
  }
  function star(x,y,c=white){r(c,x,y-3,1,7);r(c,x-3,y,7);r(c,x-1,y-1,3,3)}
  function fan(x,y,s=5){
   e(ink,x,y,s);e('#457187',x,y,s-1)
   for(let i=0;i<4;i++){r('#8eaebe',x-1,y-s+1,2,2);r(ink,x+1,y-s+2);g.translate(x+0.5,y+0.5);g.rotate(Math.PI/2);g.translate(-x-.5,-y-.5)}
   e(ink,x,y,2);e('#b1f4f2',x,y,1)
  }
  if(id==='mayor'){
   b(blue,5,25,22,12,2);r('#effaf4',11,26,10,8);r('#ff9444',14,26,4,4);r(ink,9,28,2,4);r(ink,21,28,2,4)
   e(ink,15,16,11,11);r(ink,4,16,23,8);r(ink,6,20,19,6);r('#713836',5,14,20,9)
   e(ink,6,19,3,4);e('#ffaf68',6,19,2,3);e(ink,25,19,3,4);e('#ffaf68',25,19,2,3)
   e(ink,16,19,10,9);e('#ffb06c',16,19,9,8);e('#ffda9a',16,19,9,7)
   r('#73392c',7,12,3,6);r('#73392c',23,12,2,5);l('#73392c',10,16,14,12,2)
   for(let x of [12,20]){r(ink,x,17,2,4);r('white',x,17)}
   r('#f6845b',9,21,3,2);r('#f6845b',21,21,3,2);r(ink,15,23,4);r(ink,14,22);r(ink,19,22)
   e(ink,15,10,11,9);e(gold,15,10,10,8);r(ink,3,10,26,5);r(copper,5,12,22,2);r(gold,4,11,24,2);r(shine,5,11,22)
   l(shine,7,8,11,4,2);r(white,9,5,3,2);r(copper,21,6,2,5)
   b(gold,13,0,6,10);r(shine,14,1,2,7);r(gold,13,8,6,3);r(ink,10,29,2);r(ink,21,29,2)
  }else if(id==='coin'){
   e(ink,16,16,13,14);e(copper,16,16,11,12);e(gold,15,15,11,12);e(shine,15,14,10,11)
   e(copper,15,15,8,9);e('#ffad12',15,16,7,8)
   l(white,6,11,11,6,2);r(white,12,4,6,2);r(shine,19,25,3)
   poly('#e37911',16,9,21,16,16,23,11,16);poly('#fff88b',15,9,19,15,15,21,11,15)
  }else if(id==='gpu'){
   b(ink,3,6,27,18);b(gold,8,21,16,6);r(ink,18,24,1,3)
   r(teal,4,8,24,14);r(aqua,4,8,23,12);r('#adffbe',5,8,19)
   b('#bad6d5',1,4,4,23);r(ink,0,4,5,2);r(ink,1,12,3,2)
   fan(11,15);fan(22,15);r(white,25,8,2);r('#80f775',6,20,4)
  }else if(id==='shield'){
   poly(ink,2,6,16,1,29,6,28,19,24,25,16,32,7,25,3,19)
   poly('#7752bd',4,7,16,3,27,7,26,18,23,23,16,29,8,23,5,18)
   poly('#bb8ffc',4,7,16,3,16,26,8,21,5,17);l(white,6,8,15,5)
   l(ink,9,15,13,19,4);l(ink,13,19,21,11,4);l(white,9,14,13,18,3);l(white,13,18,21,10,3)
  }else if(id==='rules'){
   b(ink,7,3,21,6);b(ink,5,5,21,22);b(ink,2,21,22,8)
   r('#cd733b',23,5,4,3);r('#fec976',7,5,18,21);r('#fff1b7',7,5,16,18);r('#ffda8c',8,4,16)
   r(white,7,5,2,16);r(white,8,5,14);r(wood,10,9,10,2);r(wood,10,13,12);r(wood,10,16,6)
   b('#e1944f',3,22,20,6);r('#ffd98b',4,23,17,2)
   poly(ink,16,22,26,19,29,29,24,28,21,31,20,29,16,30);r(red,17,24,4,4);r(red,23,24,3,3)
   e(ink,22,21,6);e('#bb3334',22,21,5);e(red,21,20,4);star(21,20,shine)
  }else if(id==='mail'){
   b('#e79439',2,7,28,21,2);r('#ffd966',4,9,24,15)
   l(ink,4,24,14,15,2);l(ink,17,15,26,24,2)
   poly(ink,3,9,29,9,16,21);poly('#fff0a8',4,9,27,9,16,19);r(white,4,9,23,2)
   e(ink,16,18,4);e(red,16,18,3);r('#ffbd78',15,16,2)
   r(ink,3,26,26,2);r('#fff392',7,24,5);r('#fff392',20,24,6)
   l(ink,19,6,26,2,2);r(ink,11,2,2,3);r(ink,17,1,2,4)
  }else if(id==='build'){
   l(ink,3,24,19,8,7);l(wood,4,25,18,11,5);l('#eb8d38',4,24,18,10,3);l('#ffcf67',5,24,18,11)
   poly(ink,6,7,12,1,19,2,30,13,22,22,12,12,5,12)
   poly('#48618a',7,7,13,3,18,4,28,14,22,19,13,10,7,10)
   poly('#a2c5d9',7,7,13,3,18,4,24,10,20,14,13,8,7,10)
   l('#effefa',9,6,13,3);l('#effefa',14,3,18,4);l('#effefa',19,5,23,9)
   l(ink,18,16,25,9,2);l(sky,20,17,26,11);r(ink,3,29,7);r(ink,2,24,2,5);star(25,25,gold)
  }else if(id==='check'){
   b('#b47445',3,4,20,25,2);b(white,5,6,16,21);b('#87aed0',8,2,10,6);r(white,10,3,6)
   for(let y of [11,16,21]){r('#68a692',8,y,3,2);r('#4997cb',13,y,5,2)}
   l(ink,20,20,27,26,5);l(wood,22,22,28,27,3);l(gold,22,22,28,27)
   e(ink,19,17,9);e('#4b7190',19,17,7);e('#6fd2fb',19,16,6);e('#b2f5ff',18,15,5)
   l('#fff',15,15,18,12,2);r('white',15,18,2)
  }else if(id==='rank'){
   for(let x of [1,21]){b(gold,x,6,10,10,2);r(ink,x+3,9,4,4);r(ink,x+2,15,7,2);r(copper,x+4,14,4,1)}
   b(gold,12,17,8,9,2);b(wood,6,24,20,6,2);r('#f9ad3d',10,26,12,2)
   poly(ink,6,3,25,3,24,15,21,19,16,22,10,19,7,15)
   poly(copper,8,5,23,5,22,15,19,18,16,20,10,16)
   poly(gold,8,5,21,5,20,15,16,19,10,15)
   r(shine,9,6,3,9);b(gold,5,1,22,6,2);r('#fff895',7,3,16)
   star(16,12,white);l(shine,12,22,19,22,2)
  }else if(id==='sun'){
   for(let i=0;i<8;i++){const x=Math.cos(i*Math.PI/4),y=Math.sin(i*Math.PI/4);l(ink,14+11*x,14+11*y,14+13*x,14+13*y,4);l(gold,15+11*x,15+11*y,15+13*x,15+13*y,2)}
   e(ink,16,16,9);e('#ff9225',16,16,7);e(shine,15,15,6);r(white,12,12,3,2)
  }else if(id==='book'){
   b('#be542c',3,4,26,25,2);b('#b44330',3,4,7,25)
   poly(ink,3,3,10,3,16,6,22,3,28,3,28,25,22,25,16,28,9,25,3,25)
   poly('#f9d483',5,5,10,5,15,7,15,25,9,23,5,23);poly(white,17,7,22,5,26,5,26,23,22,23,17,25)
   for(let y of [10,14,18]){l(wood,7,y,12,y+1);l(wood,19,y+1,24,y)}
   r(red,20,4,4,10);r('#ff8560',20,4,2,9)
  }else if(id==='task'){
   b('#c97947',5,4,22,26,2);b(white,7,6,18,21);b('#97b9cd',10,1,12,8,2);r(white,13,3,6);l(teal,10,16,13,19,3);l(teal,13,19,20,12,3)
  }else if(id==='star'){
   const pts=[16,1,20,10,30,11,23,19,25,29,16,25,7,29,9,19,2,11,12,10]
   poly(ink,...pts);poly(gold,...pts.map(x=>Math.round(16+(x-16)*.78)));star(13,14,shine)
  }else if(id==='flag'){
   b('#ab7151',6,2,4,27);b('#e24333',9,4,17,13);r('#ff7845',10,5,12,8);star(16,10,white);b(gold,4,1,8,6);b('#6c9c5c',2,27,14,4)
  }else if(id==='power'){
   poly(ink,15,1,26,1,20,12,28,12,9,32,12,19,4,19)
   poly(gold,16,3,23,3,17,14,24,14,12,26,15,17,7,17);l(shine,9,16,16,4,2)
  }
  return a.toDataURL()
 }
 const icon=(id,n=30)=>'<img class="px" aria-hidden="true" draggable="false" width="'+n+'" height="'+n+'" src="'+(cache[id]??=make(id))+'">'
 function glyph(id,size=20){
  const p={
   close:'M6 6l12 12M6 18 18 6',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
   right:'M8 5l7 7-7 7',down:'M5 9l7 7 7-7',up:'M5 15l7-7 7 7',
   arrow:'M4 12h16m-7-7 7 7-7 7',center:'M12 2v4m0 12v4M2 12h4m12 0h4M12 4a8 8 0 1 0 .01 0M12 10a2 2 0 1 0 .01 0',
   edit:'M4 15L16 3l5 5L9 20l-6 1zM13 6l5 5', sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
   mute:'M3 9h4l5-5v16l-5-5H3zM16 10l5 5m-5 0 5-5',
   settings:'M9 3l1-2h4l1 3 2 1 3-.5 2 4-2 2v3l2 2-2 4-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5-2-4 2-2v-3l-2-2 2-4 3 .5zM12 8a4 4 0 1 0 .01 0',
   ok:'M3 12l6 6L21 5',info:'M12 3a9 9 0 1 0 .01 0M12 11v6M12 7v.25',
   pause:'M7 5h3v14H7ZM15 5h3v14h-3Z',play:'M6 4l13 8-13 8z',
   fast:'M2 5l10 7-10 7zM13 5l10 7-10 7z',back:'M20 12H4m7-7-7 7 7 7',
   reset:'M4 11a8 8 0 1 1 2 7M3 4v7h7',expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
   bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20h4'
  }
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(['play','pause','fast'].includes(id)?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+p[id]+'"/></svg>'
 }
 return {icon,glyph}
})()
