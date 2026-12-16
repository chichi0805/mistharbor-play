// Decorative, deterministic scenery. This layer never consumes game dice.
const climates = {
  海港:['#17638a','#126771','#06374a'],
  沙漠边城:['#8a4556','#f0a34e','#7f4533'],
  密林:['#115363','#65a66b','#164c38'],
  山地:['#3d5795','#9faada','#423e74'],
};
const districts = {
  沉钟码头:'#347896', 盐灯街:'#ad5949', 旧钟楼:'#775aa3', 守雾灯塔:'#238e80',
};
const alternate = {流沙驿站:'沉钟码头',赤陶集市:'盐灯街',日轮神殿:'旧钟楼',烽火台:'守雾灯塔'};
const hours = {深夜:1,清晨:6,白天:12,黄昏:18,入夜:20};
const times = [
  // hour, zenith, horizon, UI tint, daylight
  [0, '#0b1232','#556d98','#142349',0],
  [4, '#161d46','#7f809d','#272654',0],
  [5.5,'#4a467c','#fbac86','#884f76',0.25],
  [7, '#557fc0','#ffdf9a','#b06643',0.73],
  [10,'#216b9f','#ace1dd','#236d83',1],
  [14,'#3583b4','#ffe4b6','#356980',1],
  [17,'#615288','#ffbe69','#91475c',0.68],
  [18.4,'#492c60','#f7775c','#903d54',0.32],
  [19,'#232249','#a0537b','#482658',0.1],
  [21,'#101b40','#5483a0','#16274a',0],
  [24,'#0b1232','#556d98','#142349',0],
];
const clamp = (n,a=0,b=1) => Math.max(a,Math.min(b,n));
const mix = (a,b,t) => {
  let result='#';
  for (let i=1;i<7;i+=2) {
    const start=parseInt(a.slice(i,i+2),16);
    result+=Math.round(start+(parseInt(b.slice(i,i+2),16)-start)*clamp(t)).toString(16).padStart(2,'0');
  }
  return result;
};

export function skyTheme(world = {}) {
  const w = world ?? {};
  const minute = Number.isFinite(w.minutes) ? ((w.minutes%1440)+1440)%1440 : (Object.hasOwn(hours,w.time) ? hours[w.time] : 20)*60;
  const hour = minute/60;
  const climate = Object.hasOwn(climates,w.climate) ? w.climate : '海港';
  const district = Object.hasOwn(districts,w.district) ? w.district : Object.hasOwn(alternate,w.location) ? alternate[w.location] : Object.hasOwn(alternate,w.district) ? alternate[w.district] : '沉钟码头';
  const weather = ['浓雾','暴雨','晴夜','晴朗'].includes(w.weather) ? w.weather : '微风';
  const inside = w.outdoors === false;
  const rain = weather === '暴雨', fog = weather === '浓雾';
  const i = times.findIndex(row=>row[0]>hour);
  const [h0,a0,b0,c0,d0] = times[i-1], [h1,a1,b1,c1,d1] = times[i];
  const t=(hour-h0)/(h1-h0);
  const daylight=d0+(d1-d0)*t;
  const [cold,warm,land] = climates[climate];
  const local=districts[district];
  const accent=mix(land,local,0.42);
  let top=mix(mix(a0,a1,t),cold,daylight*0.3+0.14);
  let rim=mix(mix(b0,b1,t),warm,daylight*0.25+0.11);
  let tint=mix(mix(c0,c1,t),accent,0.57);
  const day=Number.isFinite(w.day) ? Math.max(1,Math.trunc(w.day)) : 1;
  // The seasons colour the artwork only. No forecast or rule is inferred from them.
  const season=['春','夏','秋','冬'].includes(w.season) ? w.season : ['春','夏','秋','冬'][Math.floor((day-1)/30)%4];
  const motes={春:'#ffddba',夏:'#deff83',秋:'#ffc565',冬:'#e8f8ff'}[season];
  rim=mix(rim,motes,0.055);
  if (rain || fog) {
    top=mix(top,rain?'#152439':'#94a9b6',rain?0.62:0.32);
    rim=mix(rim,rain?'#546478':'#bdd1c9',rain?0.75:0.55);
    tint=mix(tint,rain?'#213e61':'#668486',0.43);
  }
  if (inside) {
    tint=mix(tint,'#894c32',0.55);
    top=mix(top,'#201626',0.58);
    rim=mix(rim,'#bf713b',0.42);
  }
  if (weather.startsWith('晴')) {
    tint=mix(tint,daylight>0.5?'#e9b864':'#1645a2',0.1);
    top=mix(top,'#143485',0.18);
  }
  const sun=hour>=5 && hour<19;
  const wind=Number.isFinite(w.physics?.wind) ? clamp(w.physics.wind,0,15) : rain?8:fog?0.8:3;
  return { minute,day,hour,sun,daylight,season,motes,climate,district,weather,rain,fog,inside,wind,
    top,rim,tint,accent, panel:mix('#0b101a',tint,0.24+daylight*0.11),
    deep:mix('#080c13',tint,0.18+daylight*0.055),
    trim:mix(mix('#7c878b',tint,0.5),'#ffe3a3',0.06+daylight*0.08),
  };
}

// Low-resolution pixel grid, independent of the screen's device pixel ratio.
function makeLayer(width,height) {
  const node=document.createElement('canvas');
  node.width=width;
  node.height=height;
  const g=node.getContext('2d');
  if (g) g.imageSmoothingEnabled=false;
  return g;
}
function randomSource(value) {
  return n=>{
    value=(Math.imul(1664525,value)+1013904223)>>>0;
    return Math.floor(value*n/4294967296);
  };
}
function box(g,x,y,w,h,color) {
  g.fillStyle=color;
  g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function spot(g,x,y,r,color) {
  for(let j=-r;j<=r;j++) {
    const k=Math.round(Math.sqrt(r*r-j*j));
    box(g,x-k,y+j,k*2+1,1,color);
  }
}
function ray(g,x1,y1,x2,y2,color) {
  const length=Math.max(1,Math.ceil(Math.max(Math.abs(y2-y1),Math.abs(x2-x1))));
  for(let i=0;i<=length;i++) box(g,x1+(x2-x1)*i/length,y1+(y2-y1)*i/length,1,1,color);
}
function halo(g,x,y,r,color) {
  const light=g.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);
  light.addColorStop(1,color.slice(0,7)+'00');
  box(g,x-r,y-r,2*r,2*r,light);
}
function star(g,x,y,color) {
  box(g,x-1,y,3,1,color);
  box(g,x,y-1,1,3,color);
}

function heavens(g,s,W,H,rnd,lights) {
  const horizon=H*0.62;
  for(let top=0;top<H;top+=2) {
    const tint=mix(s.top,s.rim,top/horizon);
    box(g,0,top,W,2,tint);
  }
  if (s.daylight<0.55 && !s.rain) {
    for (let i=0;i<W*H/570;i++) {
      const sx=rnd(W),sy=rnd(horizon*0.82);
      if (sy<1) continue;
      if(i%9===0) lights.push([sx,sy,'#def4ff',true]);
      else box(g,sx,sy,1,1,i%3?'#edf4ff66':'#ffe9cab0');
    }
  }
}

// A brass dial follows in-game hours. The tiny orbiting jewel is the hour
// marker; the solid centre is kept distinct from the sun in the scene.
function paintDial(g,s) {
  const x=21,y=21,r=6;
  const ink=s.sun?'#f6cb77':'#b6dbee';
  const dark=mix(s.deep,s.top,0.2);
  g.clearRect(0,0,43,43);
  spot(g,x,y,17,'#09121c8c');
  spot(g,x,y,16,mix(ink,s.deep,0.48));
  spot(g,x,y,15,dark);
  halo(g,x,y,14,ink+'36');
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6, dx=Math.cos(a), dy=Math.sin(a);
    ray(g,x+dx*14,y+dy*14,x+dx*(i%3?15:18),y+dy*(i%3?15:18),i%3?ink+'a0':ink);
  }
  const angle=(s.hour-3)*Math.PI/6;
  const px=x+Math.round(16*Math.cos(angle)), py=y+Math.round(16*Math.sin(angle));
  spot(g,px,py,2,dark);
  star(g,px,py,'#ffecc0');
  if (s.sun) {
    for (let i=0;i<8;i++) {
      const angle=i*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle);
      ray(g,x+dx*8,y+dy*8,x+dx*10,y+dy*10,ink);
    }
    spot(g,x,y,r,'#daa15a');
    spot(g,x,y-1,r-1,'#ffe6a0');
  } else {
    const offset=3+Math.round(Math.abs((s.day-1)%28-14)/5);
    spot(g,x,y,r+1,ink);
    spot(g,x+offset,y-3,r,dark);
    star(g,x+5,y-4,'#f7daa3');
  }
}

function cloudLayer(s,W,H,rnd) {
  const layer=makeLayer(W,H);
  const color=mix(s.top,s.rain?'#0f1b31':'#eeefdb',s.rain?0.6:0.47);
  for(let i=0;i<Math.ceil(W/11);i++) {
    const x=rnd(W),y=rnd(H-2),w=8+rnd(46),h=1+rnd(2);
    for (const dx of [x,x-W]) {
      box(layer,dx,y,w,h,color+'36');
      box(layer,dx+w*0.2,y-2,w*0.62,2,color+'47');
      box(layer,dx+w*0.42,y-4,w*0.24,2,color+'2c');
      box(layer,dx+2,y+2,w*0.73,1,s.rim+'33');
    }
  }
  return layer.canvas;
}

function ridge(g,s,W,H,rnd,level) {
  const mountain=s.climate==='山地', dunes=s.climate==='沙漠边城';
  const c=mix(s.rim,s.deep,[0.28,0.51,0.73][level]);
  const shade=mix(c,s.deep,0.23);
  const y0=(0.37+level*0.104)*H, scale=H*(mountain?0.13:dunes?0.047:0.072);
  let jagged=0;
  for(let x=0;x<W;x+=2){
    const wave=Math.sin(x/39+level*7)+0.53*Math.cos(x/21-level*3);
    if (!dunes) jagged=clamp(jagged+rnd(5)-2,-7,7);
    const y=Math.floor(y0+wave*scale+jagged);
    box(g,x,y,2,H-y,c);
    if (mountain && level===0 && wave<-.46) {
      box(g,x,y,2,Math.ceil(-wave*8)+rnd(5),mix(s.rim,'#eaf4ff',0.41));
    }
    if (dunes && level<2) box(g,x,y,2,2,mix(c,s.rim,0.38));
    if (!dunes && rnd(5)===0) box(g,x,y+10+rnd(15),2,15+rnd(35),shade);
    if (s.climate==='密林' && x%6===0) pine(g,x,y+2,7+rnd(13),shade);
  }
}

function pine(g,x,y,h,c) {
  box(g,x-1,y-h,2,h,c);
  for(let i=0;i<3;i++){
    const top=y-h+h*i*0.22;
    for(let j=1;j<h*0.39;j+=2) {
      const half=Math.round(j*(0.36+i*0.1));
      box(g,x-half,top+j,2*half+1,2,c);
    }
  }
}
function spire(g,x,y,w,h,c,edge) {
  for(let j=0;j<h;j++) {
    const d=Math.round(w*j/(h*2));
    box(g,x-d,y-h+j,2*d+1,1,c);
    box(g,x-d,y-h+j,1,1,edge);
  }
}
function town(g,s,W,H,rnd,lights) {
  const sand=s.climate==='沙漠边城';
  const sea=s.climate==='海港';
  const horizon=Math.round(H*0.71);
  const far=mix(s.deep,s.accent,0.31);
  const near=mix(s.deep,s.accent,0.11);
  const edge=mix(s.rim,near,0.49);
  const gold=mix('#ffca62',s.rim,s.daylight*0.65);
  function lamp(x,y,scale=1){
    halo(g,x,y,5*scale,'#ff993935');
    box(g,x,y,scale,scale+1,gold);
    if(!s.inside) lights.push([x,y,'#ffda8f',false]);
  }
  // Receding village roofs, chimneys and lit windows.
  for (let x=-3;x<W;) {
    const w=8+rnd(14), h=7+rnd(22), base=horizon-rnd(16);
    const roof=base-h;
    box(g,x,roof,w,H-roof,far);
    box(g,x,roof,w*0.24,H-roof,near+'80');
    if (sand) {
      if (rnd(4)===0) spot(g,x+w/2,roof,Math.floor(w/3),far);
      box(g,x-1,roof,w+2,2,edge);
      box(g,x+1,roof-2,2,3,far);
    } else {
      box(g,x+2,roof-7,2,8,far);
      spire(g,x+w/2,roof,w+4,w*(s.district==='盐灯街'?0.7:0.49),near,edge);
    }
    for(let y=roof+3;y<base-2;y+=6) for(let j=3;j<w-2;j+=5) {
      if (rnd(7)<2) lamp(x+j,y);
      else box(g,x+j,y,1,2,near);
    }
    x+=w-2;
  }
  // The district's landmark always has an outline visible in the gutter.
  const x=W-Math.max(7,Math.round(W*0.02));
  const top=Math.floor(H*(s.district==='旧钟楼'?0.31:0.4));
  const w=clamp(Math.floor(W/70),6,15);
  if (s.district==='旧钟楼' || s.district==='守雾灯塔') {
    const clock=s.district==='旧钟楼';
    box(g,x-w,top,w*2+1,H-top,near);
    box(g,x-w,top,2,H-top,edge);
    box(g,x-w-2,top,w*2+5,2,edge);
    box(g,x-w-2,top+w*2+4,w*2+5,2,far);
    if (sand) spot(g,x,top-1,w,near);
    else spire(g,x,top,2*w+6,3*w,near,edge);
    ray(g,x,top-w*3-6,x,top-w*3,edge);
    if (clock) {
      spot(g,x,top+w+2,w-2,gold);
      ray(g,x,top+w+2,x-2,top+5,near);
      ray(g,x,top+w+2,x+w-4,top+w+2,near);
    } else {
      box(g,x-w+3,top+4,2*w-5,w+3,gold);
      box(g,x,top+4,1,w+3,near);
      halo(g,x,top+w,4*w,'#ffcd6270');
      lights.push([x,top+w,'#fff5b7',false]);
    }
    for(let y=top+w*2+12;y<horizon;y+=17) lamp(x-1,y,2);
  } else if (sand || s.district==='盐灯街') {
    for(let i=0;i<3;i++) {
      const xx=i===0?x:Math.round(W*(i===1?0.021:0.257));
      const y=top+i*19;
      box(g,xx-5,y,10,H-y,near);
      box(g,xx-8,y+3,16,2,edge);
      box(g,xx-3,y-14,6,14,near);
      spire(g,xx,y-13,13,13,near,edge);
      lamp(xx-1,y-10,2);
      for(let j=8;j<50;j+=13) lamp(xx-1,y+j,2);
    }
  } else {
    for(const [xx,k] of [[x,0],[W*0.022,17],[W*0.26,30]]) {
      const y=top+k;
      box(g,xx-1,y,2,horizon-y,near);
      box(g,xx-14,y+14,29,1,near);
      ray(g,xx,y+2,xx-24,horizon,far);
      ray(g,xx,y+2,xx+22,horizon,far);
      for(let j=0;j<9;j++) box(g,xx+j,y+1,1,6-Math.floor(j/2),'#ac6042');
      lamp(xx-1,y+12,2);
    }
  }
  for(let y=horizon;y<H;y++) {
    const depth=(y-horizon)/(H-horizon);
    box(g,0,y,W,1,mix(sea?mix(s.rim,s.deep,0.48):far,s.deep,depth));
  }
  if (sea) {
    for(let i=0;i<W*0.82;i++) box(g,rnd(W),horizon+rnd(H-horizon),2+rnd(13),1,i%2?edge+'45':near+'60');
    for(let j=0;j<24;j++) {
      box(g,x-2-rnd(5),horizon+2*j,3+rnd(7),1,'#ffbe6466');
    }
  } else {
    for(let x=0;x<W;x+=3) {
      const y=H*(0.8+0.045*Math.sin(x/46)+0.02*Math.cos(x/24));
      box(g,x,y,3,H-y,near);
      if (sand) box(g,x,y,3,2,edge);
      else if (rnd(14)===0) pine(g,x,y,12+rnd(32),near);
    }
  }
  if (s.climate==='密林' || s.climate==='山地') {
    for(let i=0;i<22;i++) {
      const x=i%2?rnd(W*0.13):W-rnd(W*0.13);
      pine(g,x,H,H*(0.23+rnd(35)/100),s.deep);
    }
  }
  if (s.inside) {
    for (const xx of [0,W-9]) {
      box(g,xx,0,9,H,'#1f171d');
      box(g,xx+2,0,2,H,'#573633');
      for(let j=0;j<H;j+=52) box(g,xx,j,9,2,'#b17c49');
    }
    box(g,0,0,W,3,'#211821');
    box(g,0,H-8,W,8,'#211821');
  }
  for (const xx of [Math.max(7,Math.round(W*0.018)),x]) {
    const y=Math.round(H*(s.inside?0.36:0.8));
    const pole=s.inside?0:H;
    box(g,xx-1,Math.min(pole,y),2,Math.abs(pole-y),near);
    box(g,xx-4,y-7,9,13,near);
    box(g,xx-5,y-7,11,2,edge);
    box(g,xx-2,y-4,5,8,'#ffb758');
    box(g,xx-1,y-3,2,6,'#ffeb96');
    halo(g,xx,y,22,'#ffa72c74');
    lights.push([xx,y,'#ffde7c',false]);
  }
}

// Find the wider gap if the nav and the wordmark touch on a tablet.
// Layout is measured only on rebuild, never inside an animation frame.
function placeDial(dial,s){
  const rect=selector=>document.querySelector(selector)?.getBoundingClientRect();
  const brand=rect('.brand'), nav=rect('.headerInner nav'), controls=rect('.controls');
  const header=rect('body > header');
  if(!brand || !nav || !header || !controls || !dial) return;
  const stacked=nav.top>=brand.bottom-1;
  let left=brand.right, right=stacked?controls.left:nav.left;
  if (!stacked && right-left<58) {
    const saved=rect('#saved'), first=saved?.width?saved:rect('#audio');
    if(first && first.left-nav.right>right-left) {
      left=nav.right;
      right=first.left;
    }
  }
  const room=right-left;
  const x=(left+right)/2-header.left;
  const y=(brand.top+brand.bottom)/2-header.top;
  const size=clamp(room-8,0,stacked?43:51);
  for(const [name,value] of [['x',x],['y',y],['clear',clamp(room*0.57,0,155)],['dial',size]]) {
    document.body.style.setProperty('--sky-'+name,value+'px');
  }
  dial.canvas.hidden=size<22;
  if(!dial.canvas.hidden) paintDial(dial,s);
}

function scenery(canvas,s) {
  const width=document.documentElement.clientWidth, height=window.innerHeight;
  const scale=Math.max(2,width/840,height/590);
  const W=canvas.width=Math.ceil(width/scale), H=canvas.height=Math.ceil(height/scale);
  const g=canvas.getContext('2d');
  if (!g || !W || !H) return;
  const district=Object.keys(districts).indexOf(s.district);
  const region=Object.keys(climates).indexOf(s.climate);
  const seed=27011+153*district+904*region;
  const lights=[], landscape=makeLayer(W,H);
  heavens(landscape,s,W,H,randomSource(3401),lights);
  for(let level=0;level<3;level++) ridge(landscape,s,W,H,randomSource(seed+67*level),level);
  town(landscape,s,W,H,randomSource(seed+331),lights);
  const clouds=cloudLayer(s,W,Math.ceil(H*0.31),randomSource(seed+9));
  const mist=makeLayer(W,Math.ceil(H*0.4));
  const rnd=randomSource(seed+707);
  if (s.fog) {
    for (let i=0;i<W*0.3;i++) {
      const x=rnd(W),y=rnd(mist.canvas.height),w=14+rnd(65);
      for(const dx of [x,x-W]) {
        box(mist,dx,y,w,2,s.rim+'24');
        box(mist,dx-w/6,y+2,w*1.46,3,s.rim+'20');
      }
    }
  }
  const particles=Array.from({length:Math.ceil(W*H/(s.rain?1120:5400))},
    ()=>[rnd(W),rnd(H),1+rnd(4),rnd(600)/100]);
  function drift(image,x,y,alpha) {
    g.globalAlpha=alpha;
    const offset=Math.floor(x)%W;
    g.drawImage(image,offset,y);
    g.drawImage(image,offset-W,y);
    g.globalAlpha=1;
  }
  return t=>{
    g.drawImage(landscape.canvas,0,0);
    drift(clouds,(0.65+s.wind*0.36)*t,0,s.weather.startsWith('晴')?0.36:0.93);
    if(s.fog) {
      box(g,0,0,W,H,s.rim+'2e');
      drift(mist.canvas,t*2.2,Math.round(H*0.23),0.91);
      drift(mist.canvas,t*4.1,Math.round(H*0.48),0.72);
    }
    for(const [x,y,color,twinkle] of lights) {
      const a=Math.sin(t*(twinkle?1.2:2.1)+x*0.54+y*1.31);
      g.globalAlpha=(0.49+0.39*a)*(s.fog?0.46:1);
      if(twinkle && a>0.83) star(g,x,y,color);
      else box(g,x,y,1,twinkle?1:2,color);
    }
    for(const [x0,y0,z,p] of particles) {
      if(s.rain) {
        const speed=49+z*18, distance=(y0+t*speed)%(H+10);
        const x=(x0+W-Math.floor(distance*0.16))%W;
        g.globalAlpha=(0.11+0.055*z)*(s.inside?0.38:1);
        box(g,x,distance-7,1,z+1,'#c2dcff');
        box(g,x-1,distance+z-6,1,z,'#c2dcff');
      } else {
        const x=(x0+t*(2+s.wind*z*0.81))%W;
        const y=y0+Math.sin(t*0.55+p)*2.8;
        const wave=s.climate==='海港' && y0>0.72*H && !s.inside;
        g.globalAlpha=(0.43+0.32*Math.sin(t+p))*(s.fog?0.48:1);
        box(g,x,wave?y0:y,wave?2*z:1,1,wave?'#c3eeee':s.inside?'#ffc783':s.motes);
      }
    }
    g.globalAlpha=1;
  };
}

function mountSky(){
  const canvas=document.createElement('canvas');
  canvas.id='worldSky';
  canvas.setAttribute('aria-hidden','true');
  document.body.prepend(canvas);
  const dial=makeLayer(43,43);
  if(dial){
    dial.canvas.id='skyDial';
    dial.canvas.setAttribute('aria-hidden','true');
    document.querySelector('body > header')?.append(dial.canvas);
  }
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let theme, signature, frame, timer, resize;
  function draw(){
    clearTimeout(timer);
    if(document.hidden || !frame) return;
    frame(motion.matches?0:performance.now()/1000);
    if(!motion.matches) timer=setTimeout(draw,theme.rain?100:155);
  }
  function rebuild(){
    if(!theme) return;
    placeDial(dial,theme);
    frame=scenery(canvas,theme);
    draw();
  }
  function resizeSoon() {
    if(theme)placeDial(dial,theme);
    clearTimeout(resize);
    resize=setTimeout(rebuild,110);
  }
  document.addEventListener('visibilitychange',draw);
  motion.addEventListener('change',draw);
  window.addEventListener('resize',resizeSoon);
  document.addEventListener('harbor-nav-change',()=>{if(theme)placeDial(dial,theme);});
  document.fonts?.ready.then(rebuild);
  return s=>{
    const key=JSON.stringify(s);
    if(key===signature) return;
    signature=key;
    theme=s;
    document.body.dataset.sky=s.sun?'day':'night';
    for(const name of ['panel','deep','trim','tint','rim']) {
      document.body.style.setProperty('--sky-'+name,s[name]);
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',s.deep);
    rebuild();
  };
}

let renderSky;
export function setSky(world) {
  const theme=skyTheme(world);
  if(typeof document!=='undefined' && document.body) {
    renderSky??=mountSky();
    renderSky(theme);
  }
  return theme;
}
