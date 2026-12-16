// Atlas coordinates are logical pixels. Only terrain and architecture live here.
// The navigation layer draws the traveller, route lights, captions and weather.
const W=384,H=208,N=W*H;
const towns=[[65,92],[163,157],[302,125],[234,54]];
const {floor,round,abs,min,max,sin,cos,sqrt,imul}=Math;
const clamp=t=>min(1,max(0,t));
function hash(x,y){
  let a=imul(x,1597334677)^imul(y,3812015801);
  a=imul(a^(a>>>16),0x7feb352d);
  return (a^(a>>>15))>>>0;
}
function noise(x,y){
  const i=floor(x),j=floor(y),u=x-i,v=y-j;
  return ((hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v)/4294967296;
}
function mix(a,b,t){
  const u=1-t;
  return round((a>>16)*u+(b>>16)*t)<<16 |
    round((a>>8&255)*u+(b>>8&255)*t)<<8 | round((a&255)*u+(b&255)*t);
}
function segment(x,y,a,b){
  const u=b[0]-a[0],v=b[1]-a[1];
  const dx=x-a[0],dy=y-a[1],t=clamp((dx*u+dy*v)/(u*u+v*v));
  return (dx-u*t)**2+(dy-v*t)**2;
}
// A road enters a settlement from its gate, not through the rooftops. The
// original four indices stay at the foot of each building. Keep forks as
// exact vertices when rounding corners so the glow never leaves the road.
function bend(points){
  const result=[points[0]];
  for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i];
    for(const j of [i-1,i+1]){
      const [u,v]=points[j],t=min(.32,5/sqrt((x-u)**2+(y-v)**2));
      result.push([round(x+(u-x)*t),round(y+(v-y)*t)]);
    }
  }
  result.push(points.at(-1));
  return result;
}
function roads(desert){
  const west=[99,93],south=[191,155],east=[268,129],north=[198,70];
  const quay=bend([towns[0],[77,97],[88,96],west]);
  const coast=bend([west,[99,105],[105,114],[111,119],[125,133],[130,144],
    [138,156],[151,159],towns[1]]);
  const market=bend([towns[1],[172,160],[183,160],south]);
  const farms=bend([south,[202,147],[214,144],[234,147],[247,144],[259,134],east]);
  const steps=bend([east,[280,128],[290,131],[298,129],towns[2]]);
  const ridge=bend([west,[104,82],[114,77],[125,76],[139,64],[151,63],
    [165,69],[177,70],[188,67],north]);
  const beacon=bend([north,[210,69],[220,61],[229,60],towns[3]]);
  const pass=bend([east,[265,117],[254,111],[253,101],[260,91],[260,74],
    [255,65],[243,63],towns[3]]);
  const crossing=bend([south,[195,145],[191,134],[195,126],
    ...(desert?[[206,116],[213,105],[206,95],[208,85]]:
      [[211,119],[217,115],[217,88],[212,81]]),north]);
  const reverse=points=>points.slice().reverse();
  const join=(a,...branches)=>[...a,...branches.flatMap(b=>b.slice(1))];
  const paths={
    '01':join(quay,coast),
    '02':join(quay,coast,market,farms,steps),
    '03':join(quay,ridge,beacon),
    '12':join(market,farms,steps),
    '13':join(market,crossing,beacon),
    '23':join(reverse(steps),pass),
  };
  const segments=[quay,coast,market,farms,steps,ridge,beacon,pass,crossing].flatMap(
    road=>road.slice(1).map((point,i)=>[road[i],point]));
  return {paths,segments};
}
const coastRoads=roads(false),caravanRoads=roads(true);
const roadMap=climate=>climate==='沙漠边城'?caravanRoads:coastRoads;

// Expand an ordered list of stops into the very same polyline as the terrain.
// Return copies: a renderer is free to tween the waypoints without altering it.
export function atlasPath(path,world={}){
  if(!Array.isArray(path)||!path.length)return [];
  for(const i of path)if(!Number.isInteger(i)||!towns[i])return [];
  const mesh=roadMap(world?.climate);
  const points=[towns[path[0]]];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    if(a===b)continue;
    const line=mesh.paths[''+min(a,b)+max(a,b)];
    points.push(...(a<b?line:line.slice().reverse()).slice(1));
  }
  return points.map(([x,y])=>({x,y}));
}

// Rasterize only the short, expanded bounding boxes of individual road
// segments. The exploration fringe reuses this exact distance metric.
function distances(field,segments,radius){
  for(const [v,w] of segments){
    const left=max(0,min(v[0],w[0])-radius),right=min(W-1,max(v[0],w[0])+radius);
    const top=max(0,min(v[1],w[1])-radius),bottom=min(H-1,max(v[1],w[1])+radius);
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const at=y*W+x;
      field[at]=min(field[at],sqrt(segment(x,y,v,w)));
    }
  }
  return field;
}
function routes(mesh){
  return mesh.field??=distances(new Float32Array(N).fill(28),mesh.segments,26);
}
function nearTown(x,y,pad=0){
  return towns.some(([u,v])=>abs(x-u)<28+pad&&y>v-35-pad&&y<v+15+pad);
}

// Coast contours are drawn at sea level. Broken turf lips sit a few pixels
// above them. The northern and southern shores close in around the forest lake.
const shore=[[38,92],[43,77],[69,65],[87,56],[96,38],[122,42],[141,51],[168,42],
  [189,44],[218,27],[242,26],[254,37],[279,32],[306,11],[338,14],[371,-9],[395,-9],
  [395,220],[319,220],[307,192],[274,183],[252,162],[226,166],[198,179],[166,178],
  [142,170],[119,144],[88,130],[74,109],[55,103],[42,100]];
const river=[[108,151],[118,128],[138,118],[151,98],[160,95],[183,104],
  [202,100],[220,103],[244,96],[251,84],[264,82],[275,72]];
const islands=[[20,29,16,8],[42,16,9,4],[158,21,12,5],[93,188,25,9],[67,175,8,5],
  [264,195,19,8],[128,15,5,3]];
const palette={
  海港:[0x115277,0x14749a,0x218ea9,0x46b6b1,0x92d7bc,0xe8f1c9, 0x41664c,0x628557,0x80a05d,0x9cb569,0xb9c276],
  密林:[0x114659,0x156372,0x188582,0x3bad94,0x80d9b2,0xdff4c4, 0x1d5740,0x36774a,0x569055,0x7caa58,0xabc86b],
  山地:[0x1d4565,0x276785,0x3e94ac,0x6fbac8,0xb4e3db,0xf1faf1, 0x436168,0x638278,0x88a391,0xaab7a1,0xc8cfc2],
  沙漠边城:[0x933e37,0xba5b38,0xd68046,0xe6974e,0xefae60,0xffd58a, 0xb65f38,0xcf7340,0xe49250,0xefaa5d,0xf4bb6a],
};

const seasons=['春','夏','秋','冬'];
function seasonOf(world){
  if(seasons.includes(world?.season))return world.season;
  const day=Number.isInteger(world?.day)&&world.day>0?world.day:1;
  return seasons[floor((day-1)/30)%4];
}
function compose(climate,season){
  const desert=climate==='沙漠边城',mountain=climate==='山地',wild=climate==='密林';
  const winter=season==='冬',spring=season==='春',autumn=season==='秋';
  const snow=!desert&&(winter||mountain&&season!=='夏');
  const p=palette[climate].slice();
  if(desert){
    const dust=winter?0x91859a:spring?0xf7db96:autumn?0xff6226:0xffb443;
    for(let i=0;i<p.length;i++)p[i]=mix(p[i],dust,winter ? .32:.12);
  }else if(winter){
    p.splice(6,5,0x647789,0x8aa0ab,0xadc2c4,0xcadbd6,0xf0f2e2);
    for(let i=0;i<6;i++)p[i]=mix(p[i],0x9cb3d1,.25);
  }else if(autumn){
    for(let i=6;i<p.length;i++)p[i]=mix(p[i],0xdf8f3a,.42);
  }else if(!spring){
    for(let i=6;i<p.length;i++)p[i]=mix(p[i],0x185735,.19);
  }
  let seed=286;
  const rnd=n=>floor(n*((seed=(imul(seed,1664525)+1013904223)>>>0)/4294967296));
  const pix=new Uint32Array(N),mask=new Uint8Array(N),dist=routes(roadMap(climate));
  const lamps=[];
  let surface=pix;
  function dot(x,y,c){
    x=round(x);y=round(y);
    if(x>=0&&y>=0&&x<W&&y<H)surface[y*W+x]=c;
  }
  function box(x,y,w,h,c){
    x=round(x);y=round(y);
    const a=max(0,x),b=min(W,x+round(w)),end=min(H,y+round(h));
    if(a>=b)return;
    for(let r=max(0,y);r<end;r++)surface.fill(c,r*W+a,r*W+b);
  }
  function ellipse(x,y,w,h,c){
    for(let i=-h;i<=h;i++){
      const dx=round(w*sqrt(1-i*i/(h*h)));
      box(x-dx,y+i,2*dx+1,1,c);
    }
  }
  function line(x,y,u,v,c){
    const n=max(abs(u-x),abs(v-y),1);
    for(let i=0;i<=n;i++)dot(x+(u-x)*i/n,y+(v-y)*i/n,c);
  }
  function poly(points,c){
    let top=H,bottom=0;
    for(const [,y] of points){top=min(top,y);bottom=max(bottom,y);}
    for(let y=max(0,top);y<min(H,bottom);y++){
      const cuts=[];
      for(let i=0;i<points.length;i++){
        const [a,b]=points[i],[u,v]=points[(i+1)%points.length];
        if((b<=y&&v>y)||(v<=y&&b>y))cuts.push(round(a+(u-a)*(y-b)/(v-b)));
      }
      cuts.sort((a,b)=>a-b);
      for(let j=0;j<cuts.length;j+=2)box(cuts[j],y,cuts[j+1]-cuts[j],1,c);
    }
  }
  function shade(x,y,w,h,t=.36){
    for(let i=-h;i<=h;i++){
      const k=round(w*sqrt(1-i*i/(h*h)));
      if(y+i<0||y+i>=H)continue;
      for(let j=max(0,x-k);j<=min(W-1,x+k);j++){
        const at=(y+i)*W+j;
        pix[at]=mix(pix[at],0x112138,t);
      }
    }
  }
  function lamp(x,y,w=1,h=2,r=5){
    box(x,y,w,h,0xffdf89);
    lamps.push([x,y,w,h,r]);
  }

  surface=mask;
  poly(shore,1);
  for(const [x,y,w,h] of islands)ellipse(x,y,w,h,1);
  if(wild||mountain){
    poly([[-1,-1],[345,-1],[298,42],[235,21],[199,30],[162,46],[102,16],[58,42],[22,52],[-1,85]],1);
    poly([[-1,123],[34,139],[66,169],[116,173],[155,205],[214,187],[267,178],[384,203],[384,210],[-1,210]],1);
  }
  const land=mask.slice();
  surface=pix;
  // Thin slices of river and a sheltered pool cut through the relief.
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
    const xv=x+round(8*(noise(x/13,y/10)-.5)+3*(noise(x/3,y/4)-.5));
    const yv=y+round(7*(noise(x/11+15,y/12)-.5)+2.8*(noise(x/3+24,y/2)-.5));
    const ground=land[min(H-1,max(0,yv))*W+min(W-1,max(0,xv))];
    let water=false;
    if(y>66&&y<155&&x>95&&x<280){
      water=((xv-159)/20)**2+((yv-96)/10)**2<1 || (desert?
        ((xv-234)/14)**2+((yv-100)/6)**2<1:((xv-221)/23)**2+((yv-101)/10)**2<1);
      if(!desert)for(let s=1;s<river.length&&!water;s++){
        const r=x<138?3.7:x>240?1.9:2.6;
        water=segment(x+(xv-x)*.34,y+(yv-y)*.32,river[s-1],river[s])<r*r;
      }
    }
    mask[i]=water?2:ground?1:0;
  }

  // Chamfer distance gives each inlet a shallow shelf and broken foam lines.
  const depth=new Float32Array(N);
  for(let i=0;i<N;i++){
    if(mask[i]===1)continue;
    const x=i%W;
    depth[i]=min(x?depth[i-1]+1:99,i>=W?depth[i-W]+1:99,
      x&&i>=W?depth[i-W-1]+1.41:99,x<W-1&&i>=W?depth[i-W+1]+1.41:99);
  }
  for(let i=N-1;i>=0;i--){
    const x=i%W;
    depth[i]=min(depth[i],x<W-1?depth[i+1]+1:99,i<N-W?depth[i+W]+1:99,
      x&&i<N-W?depth[i+W-1]+1.41:99,x<W-1&&i<N-W?depth[i+W+1]+1.41:99);
  }
  const sand=desert?[0x763932,0xb3603c,0xe38e4a,0xffc973,0xffdc8c]:
    snow?[0x455867,0x8c8979,0xbfac8a,0xe4ceb0,0xecddbf]:
      [0x614337,0x925e40,0xbf8e59,0xdbb670,0xf5d08b];
  const cliff=desert?[0x642d31,0x884037,0xb55433,0xf59545,0xffce7d]:
    snow?[0x25354e,0x475772,0x687895,0x9eafbb,0xedebde]:
      [0x223747,0x394757,0x605958,0x94826b,0xd1b882];
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
    const n=noise(x/21,y/16)*.55+noise(x/7,y/6)*.3+noise(x/3,y/2)*.15;
    const k=hash(x,y)%100;
    const below=i+W,up=i-W;
    const d=depth[i],way=dist[i]+(n-.5)*1.6;
    let color;
    if(!d){
      const level=min(4,max(0,floor(n*7-1)));
      color=p[6+level];
      if(k<5)color=p[6+max(0,level-1)];
      if(depth[up]||depth[below]||depth[i-1]||depth[i+1])color=desert?p[5]:p[10];
      // Short turf or gravel tufts are grouped by value, never pure noise.
      if(k===1&&x>0&&y>0)pix[i-1]=p[6+level];
    }else{
      const riverBed=mask[i]===2;
      const sea=desert&&riverBed?palette.密林:p;
      const tide=d+(n-.5)*7;
      let l=tide<2.5?4:tide<6?3:tide<12?2:tide<23?1:0;
      if(riverBed)l=d<1.4?4:d<2?3:tide<6?2:1;
      color=sea[l];
      if(!riverBed&&desert){
        const crest=y*.18+x*.027+sin(x*.044+cos(y*.065)*.82)*1.6+2.5*n;
        const wave=sin(crest);
        color=sea[wave>.92?5:wave>.24?4:wave>-.74?3:2];
        if(wave>.75&&cos(crest)<0)color=sea[5];
      }else{
        if((d<1.3&&k<75)||(abs(tide-4)<.36&&k<51))color=sea[5];
        if(k<19&&i>=W&&depth[up]===0)color=sea[3];
      }
      const drop=riverBed?2:3+floor(4*noise(x/14,4));
      let face=0;
      for(let f=1;f<=drop&&i-f*W>=0;f++)if(!depth[i-f*W]){face=f;break;}
      if(face){
        const slab=noise(x/3,15);
        color=cliff[face===drop?0:face===1?3:slab>.62?2:slab>.23?1:0];
      }
    }
    const ferry=!desert&&x>=210&&x<=224&&y>=91&&y<=111&&mask[i]===2;
    if(way<4.1&&!ferry){
      if(way>3.2)color=mix(color,sand[0],.45);
      else if(way>2.7)color=sand[1];
      else color=sand[way>2?2:k<7?2:k>93?4:3];
    }
    pix[i]=color;
  }
  for(let i=0;i<1820;i++){
    const x=rnd(W),y=rnd(H),at=y*W+x;
    if(dist[at]<5)continue;
    if(depth[at]>3.6&&(!desert||mask[at]===2)){
      const w=2+rnd(6);
      if(depth[at+w]<2||x+w>=W)continue;
      const color=mix(pix[at],i%3?0x9ddfdc:0x032843,.24);
      box(x,y,w,1,color);
      if(i%11===0)box(x+2,y-1,2,1,0xa0d8cb);
    }else if(!depth[at]){
      box(x,y,rnd(3)+1,1,i%3?p[8]:p[10]);
      if(i%7===0)dot(x+1,y-1,p[10]);
    }
  }

  // The mountains have their own light-facing ridges. The sand country uses
  // the same footprints for flat-topped mesas with eroded, layered faces.
  function peak(x,y,w,h){
    const pt=(a,b)=>[x+round(w*a),y+round(h*b)];
    const facets=(c,...a)=>poly(a.map(([u,v])=>pt(u,v)),c);
    shade(x+6,y,w,4,.25);
    if(desert){
      const steps=[0x602d33,0x954132,0xbf5430,0xd46a38,0xe88a48,0xf8af5b];
      for(let r=-w;r<=w;r++){
        const k=r/w,layer=round(abs(k)*7);
        const ht=h-[0,0,0,1,1,3,6,8][layer]*h/9;
        const f=round(ht*(.9+noise(r/4,y)*.17));
        const l=round(sin((r+x)*.135)*2);
        const light=k<-.3?2:k<.2?1:0;
        box(x+r,y-f,1,f+l+1,steps[light]);
        box(x+r,y-f,1,round(f*.38),steps[light+1]);
        box(x+r,y-f+round(f*.58),1,1,steps[light+1]);
        if(r%5&&noise((r+x)/2,4)>.5)box(x+r,y-f+2,1,round(f*.6),steps[light+1]);
        box(x+r,y-f,1,2+floor((1-abs(k))*4),steps[4]);
        dot(x+r,y-f,steps[5]);
      }
      return;
    }
    const stone=snow?[0x24304f,0x3f5074,0x5e7490,0x8da5b3,0xaac5cb]:
      [0x223446,0x364b59,0x52656a,0x738480,0xabac90];
    const ice=snow?[0x6483ac,0x9ab3cd,0xd3e2e8,0xfff9ed]:[0x5e7788,0x83a2ab,0xbaccbc,0xeae7ce];
    facets(stone[0],[-1.1,0.02],[-.63,-.44],[-.48,-.5],[-.15,-1],[.03,-1],[.27,-.68],[.4,-.61],[1.04,.05],[.73,.16],[.08,.08],[-.26,.14]);
    facets(stone[1],[0,-.97],[.57,-.44],[.77,-.31],[1,0],[.45,-.05],[.22,-.32],[.3,.07],[-.06,-.03]);
    facets(stone[2],[-1,0],[-.59,-.45],[-.45,-.48],[-.11,-1],[.04,-.94],[.03,-.54],[.22,-.11],[-.26,.1],[-.66,-.04]);
    facets(stone[3],[-1,0],[-.55,-.46],[-.44,-.5],[-.1,-.99],[-.21,-.52],[-.43,-.26],[-.3,-.29],[-.64,-.07]);
    facets(stone[1],[-.72,.04],[-.43,-.18],[-.32,-.21],[-.1,-.61],[-.22,-.21],[-.19,-.08],[-.39,.04]);
    facets(stone[4],[-.42,-.04],[-.12,-.4],[-.15,-.2]);
    facets(stone[0],[.29,-.55],[.51,-.36],[.58,-.23],[.82,0],[.53,-.13],[.48,-.26]);
    const cap=winter ? .72:snow ? .57:.32;
    const snowline=[[-.88,.74],[-.48,.52],[-.61,.85],[-.47,.79],[-.42,.91],[-.21,.49],[-.3,.85],[-.12,.66],[.06,1],[.06,.42],[.4,.77],[.34,.52],[.68,.78],[.56,.49],[.82,.68]];
    poly([pt(-.1,-1),pt(.03,-1),...snowline.reverse().map(([a,b])=>pt(a*cap-.04,-1+b*cap))],ice[1]);
    facets(ice[2],[-.1,-1],[-.1-.78*cap,-1+.95*cap],[-.09-.44*cap,-1+.6*cap],[-.11-.43*cap,-1+.92*cap],[-.08,-1+.52*cap],[-.07,-1+.81*cap],[.01,-1+.61*cap],[-.01,-1]);
    facets(ice[3],[-.1,-1],[-.07-.58*cap,-1+.65*cap],[-.11,-1+.32*cap],[.02,-1]);
    for(let j=0;j<w;j++){
      const a=x+rnd(w*2)-w,b=y-4+rnd(7);
      box(a,b,1+rnd(3),1,stone[rnd(4)]);
    }
  }
  if(desert)for(let i=0;i<54;i++){
    const x=rnd(W),y=rnd(H),w=8+rnd(19);
    if(dist[y*W+x]<w*.89||nearTown(x,y,6))continue;
    for(let j=-w;j<w;j++){
      const top=y-round((1-j*j/(w*w))*w*.26);
      box(x+j,top,1,1+floor((w-abs(j))*.25),j<0?0xf9b55f:0xc56735);
      dot(x+j,top,0xffd682);
    }
  }
  for(const group of [
    [352,24,35,31],[374,36,25,26],[306,44,35,32],[334,53,38,49],[363,64,30,34],
    [279,55,18,19],[347,75,24,23],[374,115,22,29],
    [338,185,32,31],[373,191,37,43],[359,204,25,25],
    ...(wild||mountain||desert?[[30,28,28,36],[2,43,29,25],[57,32,28,26],[100,24,28,23],
      [194,19,27,24],[33,187,32,29],[4,198,18,33]]:[])
  ])peak(...group);

  // A few hand-placed wooden spans, aligned exactly with the paths.
  function bridge([x,y],[u,v],half){
    const l=sqrt((x-u)**2+(y-v)**2);
    const dx=(u-x)/l,dy=(v-y)/l;
    const pos=(k,s)=>[round((x+u)/2+k*dx-s*dy),round((y+v)/2+k*dy+s*dx)];
    const [cx,cy]=pos(0,0);
    const timbers=[0x915237,0xe7ac62,0xbd804d,0x6b4333];
    // Sampling along the span avoids pinholes between diagonal planks.
    for(let j=-half-5;j<=half+5;j++)for(let i=-half-5;i<=half+5;i++){
      const long=round(dx*i+dy*j),side=round(dx*j-dy*i);
      if(abs(side)>5||abs(long)>half)continue;
      const c=abs(side)===5?0x452a27:abs(side)===4?0x704027:timbers[(long+half)%4];
      dot(cx+i,cy+j,c);
    }
    for(const s of [-4,4]){
      line(...pos(-half,s).map((z,i)=>z-i),...pos(half,s).map((z,i)=>z-i),0xe7a85f);
      for(const j of [-half,0,half]){
        const [u,v]=pos(j,s);
        box(u-1,v-3,3,5,0x4b2c23);box(u-1,v-3,2,3,0x956238);box(u-1,v-3,2,1,0xffcd7b);
      }
    }
  }
  if(!desert){
    bridge([111,119],[125,133],9);
    bridge([260,74],[260,90],7);
  }

  const fir=snow?[0x11283d,0x1c4351,0x376363,0x609183,0xb8dae1]:
    [0x132f32,0x1e4940,0x336149,0x58844d,0x8da259];
  const green=winter?[0x233245,0x3a4c5f,0x496e7c,0x86a6b3,0xddeaea]:
    autumn?[0x48282b,0x7f4230,0xae612d,0xde862c,0xffc552]:
    wild?[0x102f30,0x12503e,0x187152,0x3c9856,0x86b752]:
    [0x1f3931,0x2c5539,0x487340,0x7a974a,0xb2b85b];
  const blossoms=spring?[0x452b40,0x7e4057,0xb35b66,0xe89a89,0xffd8b0]:
    [0x462932,0x783637,0xaa4e36,0xd47834,0xf4ad47];
  function tree(x,y,h,kind){
    const pine=kind===1;
    const w=round(h*(pine ? .26:.39));
    shade(x+2,y,w+1,2,.39);
    box(x-1,y-h+3,2,h-2,0x372e27);
    dot(x-1,y-1,0x97603b);
    if(desert){
      line(x-1,y,x+1,y-h,0x522e28);line(x,y,x+2,y-h,0x925336);
      for(let i=0;i<6;i++){
        const s=i%2?-1:1,a=i<2?-.3:i<4?-.7:-.1;
        const tx=x+1+round(w*s*(i<2 ? .88:i<4 ? .5:1.18));
        const ty=y-h+round(w*a)+(i%2);
        line(x+1,y-h,tx,ty,green[0]);line(tx,ty,tx+s,ty+3,green[0]);
        line(x+1,y-h-1,tx,ty-1,i<4?0x91ab51:0x397154);
        line(tx,ty-1,tx+s,ty+1,0x5f8739);
        if(i>=4){
          line(x+1,y-h+1,tx-s,ty+3,0x286145);
          line(x+1,y-h,tx-s,ty+1,0x72a142);
          dot(tx-2*s,ty+2,0x72a142);
        }
      }
      dot(x,y-h+1,0xf4923f);return;
    }
    if(pine){
      for(let i=0;i<3;i++){
        const bottom=y-2-round(h*.22*i),height=round(h*.42),radius=round(w*(1-i*.22));
        for(let j=0;j<=height;j++){
          const k=round(radius*j/height),z=bottom-height+j;
          box(x-k,z,2*k+1,1,fir[0]);
          if(j===height)continue;
          box(x-k,z,k+1,1,fir[i+1]);
          if(k>1)box(x+1,z,k-1,1,fir[1]);
          if(j%2===0)dot(x-k,z,fir[3]);
          if(snow&&j%3===1)box(x-k,z,k+1,1,fir[4]);
        }
      }
      dot(x,y-h,fir[4]);
    }else{
      const c=kind===2&&!winter?blossoms:autumn&&hash(x,y)%4===0?
        [0x492934,0x652932,0x9b3831,0xbc4a35,0xf47b3e]:green;
      ellipse(x,y-h+w,w,w,c[0]);
      for(const [u,v,r] of [[-.57,.31,.57],[.48,.3,.56],[.2,-.25,.7],[-.29,-.53,.61],[-.33,.11,.52]]){
        const tx=x+round(w*u),ty=y-h+w+round(w*v),s=max(1,round(w*r));
        ellipse(tx,ty,s,s,c[1]);
        ellipse(tx-1,ty-1,s-1||1,s-1||1,c[v<0?3:2]);
        box(tx-1,ty-s,2,1,c[4]);dot(tx-s,ty-s+1,c[3]);
        if(winter)box(tx-s+1,ty-s+1,s+1,1,0xdde7ef);
      }
    }
  }
  function rock(x,y,r){
    const h=max(1,round(r*.65));
    shade(x+1,y,r+1,1,.29);
    ellipse(x,y-h+1,r,h,cliff[0]);
    box(x-r+1,y-h,2*r-1,h,cliff[1]);
    box(x-r+1,y-h,r,h,cliff[2]);
    box(x-r+1,y-h*2+1,r+1,h,cliff[3]);
    box(x-r+2,y-2*h+1,r,1,cliff[4]);
  }
  const trees=[];
  for(let i=0;i<(wild?3600:desert?540:1900);i++){
    const x=rnd(W+6)-3,y=rnd(H+2)+2,at=y*W+x;
    if(!x||x<0||x>=W||mask[at]!==1||nearTown(x,y,2))continue;
    const density=noise(x/25+4,y/19);
    if(density<(wild ? .24:desert ? .65:.37))continue;
    const h=desert?9+rnd(7):wild?10+rnd(11):7+rnd(10);
    if(dist[at]<8||dist[round(y-h*.64)*W+x]<8)continue;
    if(x>128&&x<253&&y<138&&mask[(y-round(h*.57))*W+x]===2)continue;
    if((x>280&&y<55)||(x>334&&y>164&&y<187))continue;
    const pine=mountain||(!wild?rnd(10)<7:hash(x,y)%9===0);
    trees.push([x,y,h,pine?1:rnd(12)?0:2]);
  }
  for(let i=0;i<220;i++){
    const x=rnd(W),y=rnd(H),at=y*W+x;
    if(dist[at]<7||nearTown(x,y,2)||depth[at]>6||(x>290&&y<41))continue;
    trees.push([x,y,1+rnd(3),3]);
  }
  if(desert)for(const [x,y] of [[135,96],[145,88],[171,87],[176,102],[148,108],[249,100],[224,104],[227,96],[42,82],[76,95],[183,132]])trees.push([x,y,13+rnd(4),0]);
  trees.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,h,k] of trees){
    if(k===3)rock(x,y,h);
    else tree(x,y,h,k);
  }
  // Small flecks of blossom, grain or snow along the unrutted verges.
  for(let j=0;j<650;j++){
    const x=rnd(W),y=rnd(H),i=x+y*W;
    if(mask[i]!==1||dist[i]<5||dist[i]>10||nearTown(x,y))continue;
    const c=desert?0xffda85:winter?0xf5f9ff:autumn?0xffc148:spring?0xffe5be:0xffdf67;
    dot(x,y,c);dot(x+2,y+1,c);
  }

  const ink=0x251f2a,wood=0x73412d,oak=0xb46a3e,gold=0xffcb72,cream=0xffe7ad;
  const stone=desert?[0x642f30,0x964532,0xcd6b3a,0xf0a95b,0xffdb83]:
    [0x333344,0x625362,0x968275,0xc7af8b,0xf4d69b];
  const blue=[0x152536,0x233c58,0x2a6176,0x52858c,0x86bbac];
  const red=[0x411e29,0x7d2f2c,0xb84930,0xe1743e,0xffac54];
  const brass=[0x582632,0x99402d,0xd5732c,0xffbc40,0xffea90];
  function pennant(x,y,c=red){
    box(x,y-9,1,10,ink);
    dot(x,y-10,gold);
    box(x+1,y-8,6,3,c[1]);box(x+1,y-9,4,3,c[3]);
    box(x+5,y-8,3,1,c[2]);box(x+6,y-6,2,1,c[2]);
    dot(x+2,y-8,cream);
  }
  function opening(x,y,w=3,h=5,light=true){
    box(x,y-h+1,w,h,ink);
    box(x+1,y-h,w-2,1,ink);
    if(light)lamp(x+1,y-h+1,w-2,h-2);
    box(x-1,y+1,w+2,1,stone[4]);
  }
  function masonry(x,y,w,h,c=stone){
    box(x,y,w,h,ink);box(x+1,y+1,w-2,h-2,c[2]);
    const k=round(w*.32);
    box(x+w-k-1,y+1,k,h-2,c[1]);
    box(x+1,y+1,2,h-2,c[3]);box(x+1,y+1,w-k-2,1,c[4]);
    for(let j=3;j<h-1;j+=3){
      box(x+1,y+j,2+(j%2),1,c[4]);
      if(w>=10)box(x+round(w*.55)+(j%2),y+j-1,2,1,c[1]);
      dot(x+w-2,y+j,c[2]);
    }
    box(x+1,y+h-2,w-2,1,c[0]);
  }
  function roof(x,y,w,h,c){
    for(let j=0;j<h;j++){
      const r=round(w*(j+1)/h),k=round(r*.32);
      box(x-r,y-h+j,2*r+1,1,c[0]);
      if(r<1)continue;
      box(x-r+1,y-h+j,r+k,1,j%3?c[3]:c[2]);
      box(x+k+1,y-h+j,r-k-1,1,j%3?c[2]:c[1]);
      dot(x-r+1,y-h+j,snow?0xe3f6fc:c[4]);
      if(r>3&&j%2===0)dot(x+k-1,y-h+j,c[4]);
    }
    box(x-w,y,2*w+1,1,ink);
    box(x-w+1,y-1,2*w-1,1,c[1]);
    box(x-w+1,y-1,w+2,1,snow?0xcddeeb:c[3]);
  }
  function house(x,y,r,h,c){
    const top=y-h;
    masonry(x-r,top,2*r+1,h);
    box(x-r+2,top+1,1,h-2,wood);
    box(x+1,top+1,1,h-2,wood);
    if(r>5){
      box(x-r+1,top+5,2*r-1,1,wood);
      line(x-r+1,top+5,x,top+9,wood);line(x+1,top+9,x+r-1,top+5,wood);
    }
    opening(x-r+3,top+4,3,3);
    opening(x+r-4,top+4,3,3);
    box(x-1,y-5,3,5,ink);box(x,y-4,1,3,oak);
    box(x+r-3,top-r-2,3,r+2,ink);
    box(x+r-2,top-r-1,1,r,stone[3]);
    roof(x,top,r+2,r+1,c);
    if(r>=6){box(x-2,top-3,4,3,ink);lamp(x-1,top-2,2,2);roof(x,top-3,2,2,c);}
  }
  function dome(x,y,r,c){
    ellipse(x,y,r+1,r,ink);
    for(let j=0;j<r;j++){
      const k=round(sqrt(r*r-j*j));
      box(x-k,y-j,2*k+1,1,c[1]);box(x-k,y-j,k+2,1,c[2]);
      box(x-round(k*.85),y-j,round(k*.75),1,c[3]);
      dot(x-round(k*.52),y-j,c[4]);
    }
    box(x-r-1,y,2*r+3,3,ink);box(x-r,y+1,2*r+1,1,c[4]);
    box(x,y-r-4,1,5,ink);dot(x,y-r-4,gold);dot(x,y-r-2,gold);
  }
  function awning(x,y,w,c){
    box(x,y-7,w,8,ink);
    for(let i=1;i<w-1;i++)box(x+i,y-7,1,4+(i%3===0?0:1),floor(i/3)%2?cream:c[3]);
    box(x+1,y-6,w-2,1,c[4]);
    box(x+1,y-1,w-2,1,oak);box(x+2,y-2,w-4,1,gold);
    lamp(x+1,y-2,1,2);
  }
  function pedestal(x,y,r){
    shade(x+4,y+1,r+3,5,.33);
    for(let j=3;j>=0;j--){
      const w=r-j*2;
      box(x-w,y-j,2*w+1,1,j%2?stone[2]:stone[0]);
    }
    ellipse(x,y-5,r,4,stone[1]);
    ellipse(x,y-6,r-1,4,stone[3]);
    for(let i=0;i<4;i++)box(x-5-i,y-4+i,11+i*2,1,i%2?stone[1]:stone[4]);
  }
  function lantern(x,y){
    box(x,y-6,1,7,ink);box(x-1,y-7,3,4,ink);
    lamp(x,y-6,1,2,8);dot(x,y-8,gold);
  }
  function sailboat(x,y,r){
    box(x-r-1,y+2,2*r+2,1,0x337985);box(x-r+2,y+4,r,1,0x8bc9c4);
    poly([[x-r-2,y-4],[x+r+2,y-4],[x+r-2,y+1],[x-r+3,y+1]],ink);
    box(x-r,y-3,2*r,2,wood);box(x-r+1,y-3,2*r-2,1,0xc08042);
    box(x,y-2*r-1,1,2*r-2,ink);
    box(x-4,y-2*r-1,4,2,red[3]);
    line(x,y-r*2,x-r-1,y-4,0x3a4a45);
    line(x,y-r*2+1,x+r+1,y-4,0x60362f);
    for(let j=0;j<r*1.5;j++){
      const w=floor(r*sin(j/r*.96)*.95);
      box(x-w-1,y-2*r+2+j,w,1,j%5?0xf3dcaa:0xd3bb8e);
      if(w>4)box(x-w-1,y-2*r+2+j,2,1,0xfff2cb);
      if(j>2)box(x+1,y-2*r+2+j,round(j*.47),1,j%4?0xd07a4a:0x943738);
    }
    lamp(x+r-2,y-5);
    for(let j=0;j<r;j+=2){
      const at=(y+3+j)*W+x;
      const width=round((r-j)*.48);
      for(let k=-width;k<=width;k++){
        const pos=at+k+j%3;
        pix[pos]=mix(pix[pos],k>0?0xba7045:0xe4e3b0,.31);
      }
    }
  }
  // Fingerposts share the four junctions. Their shadows sit outside the track.
  for(const [x,y,flip] of [[93,88,1],[199,77,1],[202,158,-1],[274,123,1]]){
    shade(x+2,y,4,1);
    box(x-1,y-6,2,7,ink);box(x-1,y-5,1,5,oak);
    box(x-3,y-6,7,3,wood);box(x-3,y-6,7,1,gold);
    dot(x+flip*4,y-5,oak);dot(x-1,y-7,cream);
  }
  if(!desert){
    // A meltwater spring feeds the eastern branch above the upper bridge.
    rock(275,68,4);rock(281,66,4);
    line(277,66,273,72,0x296584);line(278,66,274,72,0x60afce);
    line(279,66,276,72,0xceede3);
    box(273,72,5,1,0xddf6e9);box(271,73,3,1,0x84cece);
    // Ferry across the widened pool. A tow line and two short timber jetties
    // leave an actual stretch of water between the banks.
    line(214,91,214,112,0x5a5347);
    for(const y of [89,109]){
      box(213,y,8,6,ink);
      for(let j=0;j<5;j++)box(214,y+j,6,1,j%2?wood:oak);
      for(const x of [213,220]){
        box(x,y-1,1,7,wood);
        box(x,y-1,1,1,gold);box(x,y+4,1,1,gold);
      }
    }
    box(211,104,12,1,0x9fe3d2);box(214,106,6,1,0x76cfc1);
    poly([[210,99],[224,99],[221,104],[213,104]],ink);
    box(213,100,9,2,wood);box(211,99,12,1,gold);
    box(214,96,1,4,ink);box(220,96,1,4,ink);
    box(213,95,9,2,red[2]);box(215,94,5,1,red[4]);
    lamp(216,97,2,2,5);
    if(!mountain&&!wild){
      sailboat(44,157,10);sailboat(88,25,7);sailboat(221,196,6);
    }
    sailboat(23,102,7);
    // Quay, mooring posts and tide steps.
    for(const [x,y,w,h] of [[42,77,25,14],[33,86,24,6],[40,76,6,17]]){
      box(x,y,w,h+1,ink);
      for(let j=1;j<w-1;j++)box(x+j,y+1,1,h-2,j%3?oak:wood);
      box(x,y,w,1,0xeabe76);
    }
    for(const x of [34,40,46])for(const y of [86,91]){
      box(x,y-2,2,4,ink);box(x,y-2,2,1,gold);
    }
    pedestal(66,92,20);
    house(75,82,6,11,red);pennant(72,65);
    house(59,87,8,14,blue);
    house(80,89,5,10,blue);
    // Open crane and a swinging cargo crate.
    box(48,64,2,20,ink);box(48,65,1,17,oak);
    line(48,74,38,66,ink);line(48,73,38,65,oak);
    box(36,64,16,2,wood);box(36,64,16,1,gold);
    box(38,66,1,8,ink);box(36,72,5,5,ink);box(37,73,3,3,oak);line(37,73,39,75,cream);
    lantern(52,88);lantern(71,89);
  }else{
    pedestal(65,92,23);
    pennant(51,70);pennant(74,69);
    masonry(48,69,34,17);
    masonry(56,66,15,18);dome(63,66,7,blue);
    for(let i=0;i<6;i++)opening(49+i*6,76,3,4);
    for(const x of [45,74]){
      masonry(x,71,10,17);dome(x+5,71,5,red);
      opening(x+3,80,3,5);
    }
    masonry(55,76,18,13);awning(55,87,18,red);
    lantern(51,90);lantern(75,90);
  }

  // Market. Only the rural houses share roof tiles with the guild hall.
  pedestal(163,157,24);
  if(!desert){
    house(155,141,6,11,red);
    house(173,141,7,12,blue);
    pennant(152,125,red);
    house(144,150,5,11,blue);house(183,150,5,10,red);
    house(163,148,9,15,red);
  }else{
    masonry(144,130,14,20);dome(151,130,6,red);
    masonry(168,125,12,21);dome(174,125,5,blue);
    for(let j=0;j<2;j++)for(let i=0;i<2;i++)opening(170+5*i,132+j*5,3,4);
    masonry(137,137,17,13);masonry(175,135,13,16);
    masonry(154,136,19,17);dome(163,136,7,brass);
    for(let i=0;i<4;i++)opening(142+12*i,145);
  }
  for(const [x,col] of [[139,red],[153,blue],[171,red]])awning(x,153,14,col);
  for(const x of [139,154,169,185])lantern(x,151);
  for(let i=0;i<15;i++){
    const x=141+3*i,y=137+round(2*sin(i*.41));
    dot(x,y,ink);dot(x+1,y,ink);dot(x+2,y,ink);
    if(i%2)lamp(x+1,y+1,1,1,3);
    else box(x+1,y+1,1,2,red[3]);
  }

  // Clock house or Sun Court.
  pedestal(302,125,23);
  if(!desert){
    for(const side of [-1,1]){
      const x=302+side*14;
      masonry(x-6,104,13,15);
      roof(x,104,8,8,blue);
      opening(x-4,112,3,6);opening(x+1,112,3,6);
      masonry(x+side*5-2,101,5,18);roof(x+side*5,101,3,8,blue);
      dot(x+side*5,92,gold);
    }
    masonry(293,96,19,25);
    masonry(294,91,17,19);
    roof(302,92,10,8,blue);
    box(302,83,1,4,ink);dot(302,83,gold);
    for(const y of [93,107]){
      box(292,y,21,2,ink);box(293,y,19,1,stone[4]);
    }
    for(const x of [294,307])masonry(x,109,4,12);
    opening(299,119,7,8,false);
    ellipse(302,100,6,6,ink);ellipse(302,100,5,5,0xe5a447);
    ellipse(302,100,4,4,0xffe0a1);
    for(let j=0;j<8;j++)dot(302+4*cos(j*.7854),100+4*sin(j*.7854),wood);
    line(302,100,302,97,ink);line(302,100,304,101,ink);
    lamps.push([301,99,0,0,9]);
  }else{
    for(const x of [282,315]){
      masonry(x,97,7,23);dome(x+3,97,4,blue);opening(x+2,108,3,7);
      box(x,110,7,1,gold);
    }
    masonry(288,100,28,19);dome(302,100,12,brass);
    box(286,102,33,3,ink);box(287,102,31,1,gold);
    for(const x of [289,294,306,311])masonry(x,104,4,16);
    opening(298,118,8,11,false);
    for(let i=0;i<8;i++){
      line(302+3*cos(i*.7854),102+3*sin(i*.7854),302+5*cos(i*.7854),102+5*sin(i*.7854),gold);
    }
    ellipse(302,102,2,2,cream);lamp(302,102,1,1,10);
  }
  lantern(292,122);lantern(312,122);

  // The light is painted after the colour grade, so fog catches its amber edge.
  pedestal(234,54,19);
  if(!desert){
    house(246,48,5,8,red);house(221,49,4,7,blue);
    for(let i=0;i<24;i++){
      const k=5+floor(i/9),stripe=i>=8&&i<=12||i>19;
      const colors=stripe?red:[ink,0x737789,0xa3b2b2,0xe1ddc7,0xfff5d9];
      box(234-k,26+i,2*k+1,1,colors[0]);
      box(235-k,26+i,k*2-1,1,colors[1]);
      box(235-k,26+i,k+2,1,colors[2]);box(235-k,26+i,k-1,1,colors[3]);dot(236-k,26+i,colors[4]);
    }
    opening(232,47,4,6,false);opening(232,33,3,4);
    box(226,25,17,3,ink);box(227,26,15,1,oak);
    box(228,18,13,8,ink);box(229,19,11,6,red[2]);
    for(const x of [229,233,237])lamp(x,19,3,5,x===233?19:7);
    roof(234,18,8,5,red);box(234,12,1,3,ink);dot(234,12,gold);
    for(const x of [226,228,240,242])box(x,22,1,4,ink);
  }else{
    for(const x of [217,240]){
      masonry(x,35,11,14);
      for(let i=0;i<3;i++)masonry(x+4*i,33,3,4);
      opening(x+4,44,3,5);
    }
    masonry(226,25,17,25);
    opening(231,48,6,9,false);
    for(const x of [222,244])pennant(x,34);
    box(224,24,21,4,ink);box(225,24,19,2,stone[3]);
    for(let i=0;i<5;i++)box(225+i*4,22,3,3,stone[2]);
    for(let i=0;i<10;i++){
      const r=floor((10-i)*.6);
      box(234-r+round(sin(i)),21-i,r*2+1,1,red[3]);
      box(234-floor(r*.5),22-i,r+1,1,gold);
    }
    lamp(233,18,3,4,18);
  }
  lantern(224,51);lantern(244,50);
  return {climate,season,pix,lamps:lamps.filter(([x,y,w])=>!w||pix[y*W+x]===0xffdf89)};
}

function exploredMask(explored){
  if(explored===undefined)return 15;
  if(!Array.isArray(explored))return 0;
  let mask=0;
  for(const i of explored)if(Number.isInteger(i)&&i>=0&&i<4)mask|=1<<i;
  return mask;
}

// There are two kinds of mist. Weather veils the painted terrain. Unexplored
// regions instead get opaque cloud banks, with no sample from the hidden town.
let mist;
function cloudBanks(){
  if(mist)return mist;
  const depth=new Uint8Array(N),drift=new Int8Array(N);
  for(let i=0;i<N;i++){
    const x=i%W,y=floor(i/W);
    const a=noise(x/55+38,y/37+8);
    const b=noise(x/18+7,y/14);
    const c=noise(x/6,y/5+40);
    drift[i]=round((a-.5)*29+(b-.5)*20+(c-.5)*11+(noise(x/2,y/2)-.5)*5);
    const u=x+20*b+10*a,v=y+12*b+4*c+6*sin(x/39);
    // Distort the broad banks before laying in narrow horizontal streamers.
    const broad=noise(u/54,v/35);
    const middle=noise(u/23+67,v/13);
    const ridge=noise(u/27,v/3.7);
    const haze=clamp(.47*broad+.32*middle+.14*ridge+.07*c);
    depth[i]=min(12,floor(haze*13));
  }
  // A broken, bright lip on the windward side gives the banks some volume.
  for(let y=1;y<H-2;y++)for(let x=0;x<W;x++){
    const i=y*W+x;
    if(depth[i]>=7&&depth[i+W]>=8&&depth[i-W]<7)depth[i]+=2;
    if(depth[i]<5&&depth[i+W*2]<=3)depth[i]=max(0,depth[i]-1);
  }
  // Fine strands curl out of the denser banks in pairs. Their position is
  // fixed to the chart so rewinding or changing the hour cannot shift them.
  for(let j=0;j<220;j++){
    const x=hash(j,3)%W,y=hash(j,11)%H;
    const span=6+hash(j,23)%24;
    for(let k=0;k<span&&x+k<W;k++){
      const u=x+k,v=y+round(1.6*sin(k*.21+j)+k*.1);
      if(v<0||v>=H-2)continue;
      const i=v*W+u;
      if(k===0||k===span-1||depth[i]<3)continue;
      depth[i]+=1+(k<span*.55?1:0);
      if(k>span*.35&&k<span*.72)depth[i+W*2]++;
    }
  }
  return mist={depth,drift};
}

const regions=[[114,99],[124,86],[108,104],[107,85]];
let sight;
function opening(mesh,mask){
  if(sight?.mask===mask&&sight.mesh===mesh)return sight.alpha;
  const {drift}=cloudBanks();
  const alpha=new Uint8Array(N);
  const lines=[];
  for(const [key,path] of Object.entries(mesh.paths)){
    // 02 goes past 1. Visiting just its endpoints doesn't open the market.
    if(key==='02'||!(mask&(1<<key[0]))||!(mask&(1<<key[1])))continue;
    for(let j=1;j<path.length;j++)lines.push([path[j-1],path[j]]);
  }
  const corridor=distances(new Float32Array(N).fill(72),lines,33);
  for(let i=0;i<N;i++){
    const x=i%W,y=floor(i/W);
    let clear=24-corridor[i],closest=10;
    for(let j=0;j<4;j++){
      const u=x-towns[j][0],v=y-towns[j][1]+17;
      if(mask&(1<<j)){
        const dx=u/regions[j][0],dy=v/regions[j][1];
        clear=max(clear,(1-dx*dx-dy*dy)*41);
      }else{
        // Even when all neighbouring roads are known, protect the whole
        // silhouette, including the crane, golden flame and window glows.
        closest=min(closest,(u/52)**2+(v/41)**2);
      }
    }
    // The mist can lap over the verge, never across a surveyed crossing.
    // Keep the unvisited-town mask below as the final hard limit.
    const front=max(19-corridor[i],min(clear,(closest-1.63)*23)+drift[i]);
    alpha[i]=round(255*min(clamp((front+12)/26),clamp((closest-.93)*3.8)));
  }
  sight={mesh,mask,alpha};
  return alpha;
}
function chartMist(data,mask,climate,daylight,twilight){
  const {depth}=cloudBanks(),visibility=opening(roadMap(climate),mask);
  const sky=climate==='沙漠边城'?[0x281c39,0x62405b,0xb37262,0xffd596]:
    climate==='密林'?[0x0b1a31,0x174448,0x387c75,0xcde5ae]:
    climate==='山地'?[0x121831,0x2d406d,0x657eb0,0xd3effa]:
    [0x0a172d,0x1b375a,0x437794,0xb6e1de];
  const hues=[];
  for(let k=0;k<19;k++){
    const u=clamp((k-2+daylight*3)/16)*2.98,j=floor(u);
    let tone=mix(sky[j],sky[j+1],u-j);
    if(twilight)tone=mix(tone,0xc26b76,twilight*k*.009);
    hues.push(tone);
  }
  for(let i=0;i<N;i++){
    if(visibility[i]===255)continue;
    const x=i%W,y=floor(i/W),offset=i*4;
    const fringe=visibility[i]/255;
    const level=depth[i]+round(7*sin(fringe*Math.PI));
    let c=hues[min(18,level)];
    // Engraved eddies run along the advancing lip of the fog.
    if(visibility[i]>96&&visibility[i]<117)c=mix(c,0xdce6cb,.19);
    const v=clamp(((x-192)/222)**2+((y-104)/133)**2-.25);
    c=mix(c,0x090e23,.47*v);
    const strength=1-fringe*fringe*(3-2*fringe);
    data[offset]+=( (c>>16) -data[offset])*strength;
    data[offset+1]+=((c>>8&255)-data[offset+1])*strength;
    data[offset+2]+=((c&255)-data[offset+2])*strength;
  }
}

// A small double-ring compass cut into the unused corner of the chart.
function compass(data){
  const x=352,y=176;
  function mark(a,b,c,t=1){
    const i=((y+b)*W+x+a)*4;
    data[i]+=( (c>>16) -data[i])*t;
    data[i+1]+=((c>>8&255)-data[i+1])*t;
    data[i+2]+=((c&255)-data[i+2])*t;
  }
  const ink=0x192235,gold=0xd0a05f,silk=0xffecac;
  for(let v=-19;v<=19;v++)for(let u=-19;u<=19;u++){
    const radius=sqrt(u*u+v*v);
    if(radius<16)mark(u,v,ink,.70);
    if(abs(radius-15)<.46||abs(radius-12)<.41)mark(u,v,gold,.81);
    if(radius>15&&radius<17&&abs(sin(12*Math.atan2(v,u)))<.25)mark(u,v,silk,.83);
    if(abs(abs(u)-abs(v))<2&&abs(u)<10&&abs(v)<10)mark(u,v,abs(u)>abs(v)?gold:0x805031,.88);
  }
  for(const [a,b] of [[0,-1],[0,1],[-1,0],[1,0]]){
    for(let j=0;j<=19;j++){
      const w=max(0,round((19-j)*.25)-1);
      const border=j>16?0:1;
      for(let k=-w-border;k<=w+border;k++){
        const inked=abs(k)>w?ink:k>0?0x975642:k<0?gold:silk;
        mark(a*j-b*k,b*j+a*k,inked);
      }
    }
  }
  for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++){
    const d=abs(x)+abs(y);
    if(d<=3)mark(x,y,[silk,0x54bdba,ink,gold][d]);
  }
}

let cache;
export function paintAtlas(ctx,world={}){
  const climate=Object.hasOwn(palette,world?.climate)?world.climate:'海港';
  const season=seasonOf(world);
  if(cache?.climate!==climate||cache.season!==season)cache=compose(climate,season);
  const {pix,lamps}=cache;
  const explored=exploredMask(world?.explored);
  const hour=Number.isFinite(world?.minutes)?world.minutes/60:20;
  const daylight=clamp((sin((hour-6)*Math.PI/12)+.27)*1.4);
  const twilight=clamp(1-min(abs(hour-6),abs(hour-18))/2.2);
  const fog=world?.weather==='浓雾',rain=world?.weather==='暴雨';
  const lampPower=1-daylight*.83;
  const frame=ctx.createImageData(W,H),data=frame.data;
  const grade=rain ? .24:fog ? .12:0;
  const dusk=twilight*(rain ? .25:.68);
  const night=1-daylight;
  for(let i=0;i<N;i++){
    const x=i%W,y=floor(i/W);
    let c=pix[i];
    const r=c>>16,g=c>>8&255,b=c&255;
    const lum=(r*3+g*6+b)/10;
    if(dusk)c=mix(c,(min(255,round(r*1.19+19))<<16)|(round(g*.86+6)<<8)|min(255,round(b*.86+23)),dusk);
    if(night){
      const nr=round(5+r*.31+lum*.07),ng=round(12+g*.43+lum*.07),nb=round(28+b*.56+lum*.17);
      c=mix(c,(nr<<16)|(ng<<8)|nb,night*(1-twilight*.39));
    }
    if(grade)c=mix(c,rain?0x172e4e:0x91abb7,grade);
    if(fog){
      const veil=noise(x/63,y/13)*.28+noise(x/17,y/5)*.14;
      c=mix(c,daylight>.5?0xd8efed:0x98bdd0,veil*.8);
    }
    const edge=clamp(((x-192)/213)**2+((y-100)/125)**2-.38);
    c=mix(c,0x08142d,.38*edge);
    data[i*4]=c>>16;data[i*4+1]=(c>>8)&255;data[i*4+2]=c&255;data[i*4+3]=255;
  }
  function light(at,w){
    data[at]+=w*175;data[at+1]+=w*95;data[at+2]+=w*23;
  }
  if(climate!=='沙漠边城'&&(explored&8)){
    for(let x=105;x<=229;x++){
      const dx=229-x,y=21.5+dx*.085,w=2+dx*.098;
      for(let v=floor(y-w);v<=y+w;v++){
        const falloff=1-abs(v-y)/w;
        if(falloff>0)light((v*W+x)*4,(fog ? .78:.6)*lampPower*(1-dx/126)*(.28+.72*falloff));
      }
    }
  }
  for(const [x,y,w,h,r] of lamps){
    const power=w>1&&h>2 ? .94:lampPower*.76;
    for(let v=max(0,y-r);v<=min(H-1,y+h+r);v++)for(let u=x-r;u<x+w+r;u++){
      const d=((u-x+.5-w/2)**2+(v-y+.5-h/2)**2)/(r*r);
      if(d<1)light((v*W+u)*4,power*(1-sqrt(d))**2);
    }
    for(let v=0;v<h;v++)for(let u=0;u<w;u++){
      const i=((v+y)*W+x+u)*4;
      if(pix[i/4]!==0xffdf89)continue;
      data[i]=255;data[i+1]=v?193:231;data[i+2]=v?79:152;
    }
  }
  if(explored!==15)chartMist(data,explored,climate,daylight,twilight);
  compass(data);
  ctx.putImageData(frame,0,0);
}
