// Native pixel frames are cached at 1× so diagonal edges stay crisp at any map zoom.
const Sprites = (() => {
  const ink = '#162745', white = '#fffdee', gold = '#ffce3e'
  const colors = {
    K: ink, W: white, S: '#bee0ee', B: '#5880aa', D: '#364c70', Y: gold,
    E: '#e68423', R: '#f5523c', L: '#ffb542', Q: '#56e1ef', T: '#22879f', F: '#23867d'
  }
  // Palette order: cap / highlight / shade / skin / shadow / blush / hair / highlight.
  const skin = [
    ['#ffdda2','#ed965f','#ff936b','#723840','#a95438'],
    ['#ffe9b7','#f4a171','#ff9891','#303058','#534670'],
    ['#dd9063','#ad5349','#f37254','#372641','#633343']
  ]
  const dyes = {
    miner:[['#ffb92c','#fff589','#dc601d'],['#fc6847','#ffc564','#c03342'],['#39c9ca','#9fffea','#1e75ab']],
    judge:[['#9b75ec','#e2b9ff','#6242ac'],['#9f79fa','#edd4ff','#6235b7'],['#746ddd','#d7ccff','#4845a6']],
    owner:[['#fffde8','#fff','#a2d5f2']],
    local:[['#20cda7','#a5f776','#208694'],['#ff7786','#ffb685','#c3366e'],['#309deb','#8ffbff','#285ca7']]
  }

  const cache = new Map()
  function frame(key, w, h, ox, oy, draw) {
    if(cache.has(key)) return cache.get(key)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const c = canvas.getContext('2d')
    c.translate(ox, oy)
    function rect(color,x,y,width=1,height=1) {
      c.fillStyle = colors[color] || color
      c.fillRect(x,y,width,height)
    }
    function stamp(x,y,rows,palette=colors) {
      rows.forEach((line,j) => {
        for(let i=0; i<line.length; i++) {
          const k = line[i]
          if(k !== '.') rect(palette[k] || k, x+i, y+j)
        }
      })
    }
    draw(rect,stamp)
    if(cache.size>=400) cache.delete(cache.keys().next().value)
    cache.set(key,canvas)
    return canvas
  }

  const face = [
    '...KKKKKKKKKKK...',
    '..KhhaahhhhhhhK..',
    '.KhaahhhhhhaahhK.',
    '.KhhhhhhhhhhaahK.',
    'KhhhhhhhhhhhhhhhK',
    'KhhhhuuhhhhuuuhhK',
    'KhhhuuuphpupppuhK',
    'KhhhupKpppppKpphK',
    'KuhuppKpppppKpppK',
    'KpuhppKpppppKpppK',
    '.KuppbbppppppbbpK',
    '..KhpppppuhppppK.',
    '...KKupppppppuK..',
    '.....KKKKKKKKK...'
  ]
  const helmet = [
    '.....KKKKKKK......',
    '...KKlllcccdKK....',
    '..KllcccccccdlK...',
    '.KllccccKDDDKccK..',
    '.KlccccKBWWWBDcK..',
    'KlcddddKBWYYBDddK.',
    'KddddcccKDDDKlclKK',
    'KKKKKclllllllccccK',
    '.....KKKKKKKKKKKK.'
  ]
  const captain = [
    '.....KKKKKKKKK....',
    '...KKWWWWWWWWWKK..',
    '..KWWWWWWKKKWWWWK.',
    '.KWWWWWWKYYYKWWWSK',
    '.KSSWWWWKWEYKSSSSK',
    '..KKKKKKKYYYKKKKK.',
    '..KDDDYYYYYYYDDDK.',
    '..KKKKDDDDDDDDDDKK',
    '......KKKKKKKKKKKK'
  ]
  const glasses = [
    '....KKKKKKKKK....',
    '..KKlccllllccKK..',
    '.KcccccclcccclcK.',
    '.KcllllllcccclcK.',
    'KllccccKKKKKKKKK.',
    'KccccKKSWWBBKSWBK',
    '.KKKKSSWWBQDKSWQK',
    '...KKKKKKKKKKKKK.'
  ]
  const gpu = [
    '.KKKKKKKKKKKKKKKKK.',
    'KSTTTTTTTTTTTTTTTTK',
    'KBKKBSSBKTKKBSSBKTK',
    'KDKSBKDBSKKSBKDBSKK',
    'KDKBKQKBKDKBKQKBKKK',
    'KBKSBDKBSKKSBDKBSKK',
    'KBKKBSSBKTKKBSSBKQK',
    'KKFFFFFFFFFFFFFFFFK',
    '..KKYYYYKYKYKYKYKK.',
    '....KKKK.K.K.K.K...'
  ]
  const lens = [
    '....KKKK....',
    '..KKWSSSKK..',
    '.KWQQQQQTWK.',
    '.KSQWWQQQSK.',
    '.KQQWQQQQSK.',
    '.KTQQQQQTSK.',
    '..KKTTTTKK..',
    '...KKKKK....',
    '..KEEK......',
    '.KYEK.......',
    '..KK........'
  ]
  const note = [
    '..KKKKKK.', '.KSEEEESK', '.KWWYYWWK', '.KWTWWWKK', 'KWWWWTTK.',
    'KWRWWWWK.', 'KWTWTWWK.', 'KSSSSSK..', '.KKKKK...'
  ]
  function person(ctx,x,y,s,kind,i,action,dir,t) {
    if(!(s>0)) return
    i = Math.abs(i|0)%3
    const miner = kind==='miner', judge = kind==='judge', captainRole = kind==='owner'
    const walking = action==='walk'||action==='carry', happy = action==='cheer'
    const working = action==='work', inspect = action==='inspect'
    const time = Math.max(0,t) + i*.391 + (judge ? .18 : 0)
    const step = (Math.floor(time*9.2)%4+4)%4
    const blink = Math.cos(time*1.87 + (miner?3:0))>.995
    const breath = Math.sin(time*3.8)>0 ? 0 : 1
    const swing = Math.sin(time*6.3)>0 ? 1 : 0
    const jump = happy? Math.max(0,Math.round(Math.sin(time*10)*4)) : 0
    const bob = walking ? step%2 : happy ? swing : working ? swing+1 : breath
    const frameKey = [kind,i,action,walking?step:0,+blink,bob,inspect?swing:0].join(':')
    const image = frame(frameKey,32,35,16,33,(box,stamp) => {
      const [c,l,d] = (dyes[kind]||dyes.local)[i % (dyes[kind]?.length || 3)]
      const [p,u,b,h,a] = skin[(i+(judge?1:0))%3]
      const pal = {c,l,d,p,u,b,h,a}
      const foot = (dx,dy) => {
        box('K',dx,dy-5,4,5)
        box('K',dx+1,dy-3,4,3)
        box('D',dx+1,dy-5,2,2)
        box(h,dx+1,dy-2,3)
        box(a,dx+2,dy-2)
      }
      const stride = walking ? [0,2,0,-1][step] : happy ? 1 : 0
      foot(-4-stride, walking&&step===2?-2:0)
      foot(1+stride, walking&&step===0?-2:0)

      // Far arm, jacket and belt.
      const arm = (dx,dy,raised) => {
        const sy = raised ? dy-2 : dy+2
        box('K',dx-2,dy-2,5,5)
        box(c,dx-1,dy-1,3,3)
        box(l,dx-1,dy-1,2)
        box('K',dx-1,sy-2,4,4)
        box(p,dx,sy-1,2,2)
        box(u,dx+1,sy)
      }
      const reach = happy ? 8 : 5
      const sleeveY = (happy ? -11 : -8)+bob
      arm(reach-stride,sleeveY,happy)
      box('K',-5,-12+bob,11,9-bob)
      box(c,-4,-10+bob,9,6-bob)
      box(d,-4,-7+bob,9,3-bob)
      if(miner) {
        box('D',-2,-9+bob,6,5-bob)
        box('B',-2,-10+bob,2,4)
        box('B',2,-10+bob,2,4)
        box('Y',-1,-8+bob)
        box('Y',3,-8+bob)
      } else if(judge||captainRole) {
        box('W',-1,-10+bob,5,3)
        box(judge?'Y':'R',1,-10+bob,1,4)
        box('K',-4,-5,9)
        box('Y',0,-5,2)
      } else box('W',-4,-7+bob,9)
      arm(-reach+stride,sleeveY,happy)

      // Hair and face look a few pixels toward the walking direction.
      if((kind==='local'&&i===1)||(judge&&i===0)) {
        stamp(-11,-22+bob,['..KKK.', '.KaahK', 'KahhhK', 'KhhhcK', '.KhhK.', '..KK..'],pal)
      }
      const top = -24+bob
      stamp(-8,top,face,pal)
      if(blink || happy) {
        for(const eye of [-2,4]) {
          box(p,eye,top+7,1,3)
          box('K',eye-1,top+8,3)
          if(happy) {
            box('K',eye,top+7)
            box(p,eye,top+8)
          }
        }
      } else {
        box('W',-2,top+7)
        box('W',4,top+7)
        box('K',0,top+11,2)
        box(h,-1,top+10)
        box(h,2,top+10)
        box(p,2,top+11)
      }
      if(happy) {
        box('K',0,top+10,3,2)
        box('R',1,top+11)
      }
      if(miner) stamp(-8,top-3,helmet,pal)
      else if(captainRole) stamp(-8,top-3,captain)
      else if(judge) stamp(-8,top-2,glasses,pal)
      else if(i===0) {
        stamp(-9,top-2,[
          '.....KKKKKKKKK.....',
          '....KWWWYYYYYYK....',
          '...KWYYYYYYYYYEK...',
          '...KRRRRRRRRRRRK...',
          '.KKKYYYYYYYYYYYEKK.',
          'KWWYYYYYYYYYYYYEEEK',
          '.KKKKKKKKKKKKKKKKK.'
        ])
      } else if(i===1) {
        stamp(-8,top-1,['.KK.KK.', 'KllKccK', 'KccYcdK', '.KK.KK.'],pal)
      } else {
        stamp(-7,top-1,['..KKK.KKK.', '.KaahKhhaK','KahhhhhhhK'],pal)
      }

      function hand(x,y) {
        stamp(x,y,['.KK.', 'KppK', 'KpuK', '.KK.'],pal)
      }
      if(action==='carry') {
        stamp(-8,-13+bob,gpu)
        hand(-9,-9+bob)
        hand(7,-9+bob)
      } else if(inspect) {
        stamp(2,-17+swing,lens)
        hand(2,-10+swing)
      } else if(working&&miner) {
        const wy = -16+bob*2
        stamp(4,wy,['..KK.KK','..KS.KW','..KSSSK','..KWSK.', '.KWSK..', 'KBWK...', '.KK....'])
        hand(3,wy+4)
      } else if((judge&&!happy)||working) {
        stamp(2,-12+bob,note)
        hand(1,-8+bob)
      }
    })
    ctx.save()
    ctx.translate(Math.round(x),Math.round(y))
    ctx.scale(dir<0?-s:s,s)
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = 'rgba(22,40,69,.26)'
    ctx.fillRect(-7,-1,14,2)
    ctx.fillRect(-5,1,10,1)
    ctx.drawImage(image,-16,-33-jump)
    ctx.restore()
  }
  function hull(box,stamp) {
    // Aft deck, engine chimney, rails, radio antenna and two-tone wheelhouse.
    const trim = '#be3941'
    box('K',-29,-10,58,6)
    box('K',-26,-11,49,3)
    box('S',-27,-10,50,3)
    box('K',-22,-23,8,13)
    box('R',-21,-22,6,12)
    box('Y',-21,-20,6,2)
    box('K',-23,-24,10,3)
    box('B',-22,-23,5)
    box('K',-28,-15,11)
    for(const x of [-28,-24,-19]) {
      box('K',x,-15,2,5)
      box('W',x,-14,1,4)
    }
    box('K',-8,-32,1,11)
    box('K',-12,-29,9)
    box('R',-8,-32)
    box('W',-7,-28,1,6)
    box('K',-5,-28,1,5)
    box('K',4,-27,4,6)
    box('Y',5,-26,2,4)
    box('K',-13,-22,28,13)
    box('K',-11,-23,24,2)
    box('W',-12,-21,26,10)
    box('S',-12,-18,6,7)
    box('R',-12,-22,26,2)
    box('L',-10,-22,22)
    for(const x of [-11,-5,1,8]) {
      stamp(x,-18,['KKKKK','KSQQK','KQQTK','KQTTK','KKKKK'])
    }
    box('K',14,-12,5,2)
    box('W',14,-11,4)
    box('K',16,-14,9)
    for(const x of [18,22,24]) box('K',x,-14,1,4)
    // Stepped prow and dark waterline.
    for(let j=0; j<9; j++) {
      const x=-29+Math.floor(j*.75)
      const w=59-Math.floor(j*.75)-Math.max(0,j-1)*2
      box('K',x,-10+j,w)
      if(j) {
        box(['','W','S','L','L','R','R',trim,trim][j],x+1,-10+j,w-3)
        if(j===3) box('Y',x+4,-10+j,w-10)
      }
    }
    box('K',-23,-1,38)
    box('K',20,-11,10)
    box('K',25,-12,6,3)
    box('W',24,-10,5)
    box('W',26,-11,4)
    for(const x of [-23,-4,4]) {
      stamp(x,-9,['.KKKK.','KBDDDK','KDKKDK','KDKKDK','KDDDDK','.KKKK.'])
    }
    stamp(-15,-12,[
      '..KKKKK..','.KWRRRWK.','KWWRRRWWK','KRKKKKKRK','KRKSSSKRK',
      'KRKKKKKRK','KWWRRRWWK','.KWRRRWK.','..KKKKK..'
    ])
    box('W',13,-7,7)
    box('W',13,-6,4)
  }

  function sail(box,stamp) {
    box('K',-1,-39,2,33)
    stamp(-10,-40,['......KKKK','...KKKRRRK','KKKRRRRRRK','...KKKLLLK','......KKKK'])
    for(let j=0; j<22; j++) {
      const left = -Math.ceil((j+1)*.86)-1
      const right = Math.floor((j+1)*.72)+3
      box('K',left,-32+j,-left)
      box('K',1,-32+j,right)
      if(j>1&&j<21) {
        box(j>17?'S':'W',left+1,-32+j,-left-2)
        box(j>12?'S':'W',2,-32+j,right-2)
        if(j>=6 && j<=10) box('R',left+1,-32+j,-left-2)
        if(j>=13 && j<=16) box('L',2,-32+j,right-2)
      }
    }
    box('K',-17,-8,32,4)
    box('B',-16,-7,29)
    box('K',-21,-7,43,3)
    box('W',-20,-6,40)
    box('K',-19,-4,38,2)
    box('Q',-18,-5,37,2)
    box('T',-16,-3,32)
    box('K',-15,-2,30,2)
    box('W',-14,-2,27)
  }

  function boat(ctx,x,y,s,kind,dir,t,moving) {
    if(!(s>0)) return
    const ferry = kind==='ferry'
    const image = frame(ferry?'ferry':'sail',64,46,32,44,ferry?hull:sail)
    const wave = Math.round(Math.sin(t*2.7))
    ctx.save()
    ctx.translate(Math.round(x),Math.round(y))
    ctx.scale(dir<0?-s:s,s)
    ctx.imageSmoothingEnabled = false
    const box = (color,x,y,w,h=1) => {
      ctx.fillStyle=color
      ctx.fillRect(x,y,w,h)
    }
    const r=ferry?26:17, opacity=ctx.globalAlpha
    box('rgba(0,62,119,.27)',-r,-2,2*r,5)
    box('rgba(0,79,119,.24)',-r+4,3,2*r-8,2)
    if(moving) {
      for(let i=0;i<12;i++) {
        const age = (t*1.45+i/12)%1
        const dx = Math.round(-r+5-age*31), dy = Math.round((1+age*5)*(i%2?1:-1))
        ctx.globalAlpha = opacity*(1-age)
        box(i%3?'#f6ffff':'#74efff',dx,dy,5,2)
        ctx.globalAlpha = opacity
      }
    }
    if(ferry) {
      for(let i=0;i<4;i++) {
        const age = (t*.63+i/4)%1
        const dx = -19-Math.round(age*(moving?17:3)+Math.sin(age*7)*2)
        const dy = -23-Math.round(age*16)
        const size = 2+Math.round(age*5)
        ctx.globalAlpha = opacity*.8*(1-age)
        box('#ffffff',dx+1,dy,size-1,size)
        box('#ffffff',dx,dy+1,size+1,size-2)
        ctx.globalAlpha = opacity
      }
    }
    ctx.drawImage(image,-32,-44+wave)
    for(let n=0; n<6; n++) {
      const fx=Math.ceil((t*(moving?13:4)+8*n)%(2*r))
      box(n%2?'#a6fff3':'#ffffff',r-fx,1+Math.round(Math.sin(t*3+n)),n%2?5:3)
    }
    ctx.restore()
  }
  return {person,boat}
})()

