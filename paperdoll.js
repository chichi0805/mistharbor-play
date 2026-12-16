import { heroIndex } from './faces.js';

const ink='#0a111e', deep='#362433', gold='#ebb45c', glint='#fff3b9', snow='#edfbff';
const iron=['#1d2436','#354361','#607495','#9bafc6','#dae8e7'];
const colors={
  jade:['#112435','#164040','#286969','#43988b','#86d3b5'],
  ivory:['#512c36','#95563d','#ce8a45','#f7d28b','#fff6db'],
  iris:['#221934','#403065','#6146a2','#9b76d7','#edbeff'],
  red:['#281a2a','#611e35','#a33840','#de5550','#f89d72'],
  wine:['#30172b','#5b1833','#8c2849','#bd4660','#fe8c81'],
  leaf:['#142522','#254132','#417141','#78a955','#c2da77'],
  blue:['#17223b','#203961','#375b91','#6397bd','#aadce3'],
  night:['#171728','#2c2a3b','#474455','#6c6c80','#a0abb1'],
  stars:['#151936','#272c63','#374ca2','#4974d5','#8bb8f8'],
};
const profiles=[
  // Complexion from shadow to light, hair from shadow to light, tunic, iris.
  ['7a3a38 a8553e d97c50 f5aa6c ffda95','281623 52242a 8d3f2b ca622d fda751','jade','#ffc351'],
  ['401c26 602b2b 904631 b2693c e69954','140f20 22192a 3b2630 62302b 94553c','ivory','#ffcf71'],
  ['823850 b65a56 e6977e f9c19e ffe6c3','463355 7e648d b79fbf e3d2e0 fff8f1','iris','#c488ff'],
  ['672e30 93433b c97254 f49867 ffcc8f','321728 632637 9e3c30 db662f ffaa63','red','#ffa663'],
  ['723039 ab4a40 d77555 f9ac72 ffe0a0','481826 862329 cd3b22 fc6929 ffb949','wine','#91d29b'],
  ['6b3539 9e5342 d97b55 f6a874 ffdf9b','523029 935532 bf833d eab454 ffe7a0','leaf','#71efac'],
  ['713335 a94e38 d9794f f59767 ffb771','434058 766477 a499a8 d9d5d2 fff8df','blue','#a7dafa'],
  ['703039 a64e43 dd815b f3ad80 ffd59c','120f20 241728 392336 603341 ad5036','night','#d57242'],
  ['292246 493e74 6663a2 948ac4 cdc5f2','101429 1c2040 25295c 344288 5b71c2','stars','#62fff0'],
];
const slots=['头部','肩背','躯干','腕部','双手','腰部','足部','指环'];
const styles=[
  ['salt-cap','moon-dial','tide-crown'],['gull-cloak','mirror-wrap','dusk-mantle'],
  ['reed-coat','shell-coat','stone-coat'],['echo-band','map-cuff','bell-cuff'],
  ['silk-gloves','cloud-gloves','spark-gloves'],['rope-belt','ember-belt','shell-belt'],
  ['wind-shoes','wake-shoes','star-shoes'],['echo-ring','pact-ring','dawn-ring'],
];
const jewels=['#cbd7da','#77efa3','#70d2ff','#d296ff','#ffd76b'];
const grade=['普通','非普通','珍稀','极珍稀','传说'];
const materials=[
  [colors.jade,iron,colors.blue],[colors.jade,iron,colors.stars],
  [colors.leaf,colors.jade,iron],[iron,colors.ivory,colors.red],
  [colors.iris,iron,colors.leaf],[colors.leaf,colors.red,colors.blue],
  [colors.leaf,colors.jade,colors.iris],[colors.iris,colors.leaf,colors.ivory],
];
const palette=hex=>hex.split(' ').map(c=>'#'+c);
const looks=profiles.map(([skin,hair,cloth,eye],id)=>({
  id,skin:palette(skin),hair:palette(hair),fabric:colors[cloth],eye,
}));

function wornItems(eq){
  const held=Array.isArray(eq?.items)?eq.items:[];
  return slots.map((slot,index)=>{
    const e=held.find(item=>item?.slot===slot && (item.worn ?? eq.worn?.includes?.(item.id)));
    if(!e)return null;
    const bound=e.attuned ?? eq.attuned?.includes?.(e.id);
    const active=e.active!==false && (!e.attune||bound);
    let variant=styles[index].indexOf(e.id);
    if(variant<0){
      let hash=0;
      if(typeof e.id==='string')for(const c of e.id)hash=(hash*31+c.codePointAt(0))>>>0;
      variant=hash%3;
    }
    const gem=jewels[Math.max(0,grade.indexOf(e.rarity))];
    return {variant,active,shine:active&&bound,gem:active?gem:'#67677c',trim:active?gold:'#857076',
      material:materials[index][variant]};
  });
}

// Both the small scene sprite and wardrobe use this read-only interpretation
// of the equipment view. An explicit projected "worn: false" beats old ids.
export function heroLook(hero,eq){
  return {...looks[heroIndex(hero)],parts:wornItems(eq)};
}

// The wardrobe uses a separate, larger grid. The scene still reads heroLook
// above and has its own animation poses. Each path below is first rasterised
// into opaque pixel clusters. Only local colours and coordinates reach SVG.
const W=108,H=168;
const brass=['#4a2533','#8d482e','#cc7b39','#fac569','#fff1b0'];
const boot=['#241a2b','#422536','#72403a','#ac6342','#e8965b'];
const linen=['#36213a','#74414a','#b2765f','#dfb18b','#ffedc8'];
const trouser=['#161524','#292337','#403449','#655061','#92706d'];
const plate=['#141a32','#283252','#4a6081','#829fbb','#d1e4e6'];
const plum=['#230f2a','#4f1634','#86213c','#cf4145','#f98b55'];
const autumn=['#201429','#412131','#74332e','#ad4a2a','#ef8236'];
const sea=['#0c1c2b','#10363b','#175b59','#328879','#81c9a8'];
const sun='#ffbe65',rim='#ffe09a';
const {abs,round,min,max,floor,ceil,sqrt}=Math;

function canvas(){
  const pix=Array(W*H).fill(null);
  function dot(c,x,y){
    if(c&&x>=0&&x<W&&y>=0&&y<H)pix[y*W+x]=c;
  }
  function r(c,x,y,w=1,h=1){
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)dot(c,i,j);
  }
  function l(c,...a){
    let [x,y]=a;
    dot(c,x,y);
    for(let i=2;i<a.length;i+=2){
      const u=a[i],v=a[i+1],n=max(abs(x-u),abs(y-v));
      for(let k=1;k<=n;k++)dot(c,round(x+(u-x)*k/n),round(y+(v-y)*k/n));
      x=u;y=v;
    }
  }
  // The integer contour is also painted, keeping thin tapers on hair,
  // embroidery, fingertips and diagonal edges of armour.
  function p(c,...a){
    let top=H,end=0;
    for(let i=1;i<a.length;i+=2){top=min(top,a[i]);end=max(end,a[i]);}
    for(let y=top;y<end;y++){
      const cuts=[];
      for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
        const x1=a[i],y1=a[i+1],x2=a[j],y2=a[j+1];
        if((y1<=y)!==(y2<=y))cuts.push(x1+(x2-x1)*(y-y1)/(y2-y1));
      }
      cuts.sort((u,v)=>u-v);
      for(let k=0;k<cuts.length;k+=2){
        for(let x=ceil(cuts[k]);x<=cuts[k+1];x++)dot(c,x,y);
      }
    }
    l(c,...a,a[0],a[1]);
  }
  function o(c,x,y,rx,ry=rx){
    for(let j=-ry;j<=ry;j++){
      const d=round(rx*sqrt(1-(j/(ry+.25))**2));
      r(c,x-d,y+j,d*2+1);
    }
  }
  function serialize(outlined=true){
    const colors=new Map();
    // One-pixel keyline on the outer contour. Internal edges use each
    // material's own shadow instead of a uniform black mesh.
    const at=i=>pix[i]||(outlined&&(pix[i-W]||pix[i+W]||pix[i-1]||pix[i+1])?ink:null);
    let old=new Map();
    for(let y=0;y<H;y++){
      const next=new Map();
      for(let x=0;x<W;){
        const c=at(y*W+x);
        if(!c){x++;continue;}
        let end=x+1;
        while(end<W&&at(y*W+end)===c)end++;
        const key=x+'-'+end+c;
        let seg=old.get(key);
        if(seg)seg.h++;
        else{
          seg={x,y,w:end-x,h:1};
          if(!colors.has(c))colors.set(c,[]);
          colors.get(c).push(seg);
        }
        next.set(key,seg);
        x=end;
      }
      old=next;
    }
    return [...colors].map(([c,runs])=>'<path fill="'+c+'" d="'+runs.map(
      ({x,y,w,h})=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'z').join('')+'"/>').join('');
  }
  return {p,l,r,o,serialize};
}

function jewel(g,x,y,c,trim=gold,d=2){
  const {p,l,r}=g;
  p(deep,x-d-2,y,x,y-d-2,x+d+2,y,x,y+d+2);
  p(trim,x-d-1,y,x,y-d-1,x+d+1,y,x,y+d+1);
  p('#342441',x-d,y,x,y-d,x+d,y,x,y+d);
  p(c,x-d+1,y,x,y-d,x+d-1,y,x,y+d-1);
  l(glint,x-d-1,y,x-1,y-d);
  r(snow,x,y-1);
}
function speck(g,x,y,c){
  g.r(c,x-1,y,3);g.r(c,x,y-1,1,3);g.r(snow,x,y);
}
function mantle(g,look){
  const {p,l,r}=g,{id,fabric,parts}=look;
  const cloak=parts[1],v=cloak?.variant;
  const a=cloak?.material??(id===7||id===3?plum:fabric);
  const trim=cloak?.trim??(id===0?sea[3]:brass[2]);
  // A curled hem with the outside turned up in the wind. The off-centre
  // silhouette reads even behind the boots and the loose left arm.
  p(a[0],39,39,65,39,72,54,75,77,84,105,93,119,100,124,89,124,80,120,70,125,52,131,31,128,21,133,10,132,4,129,16,118,22,103,27,77,32,50);
  p(a[1],44,48,31,107,20,124,12,128,26,127,46,115,52,57);
  p(a[2],37,49,27,97,22,113,15,122,5,129,14,127,26,119,31,111,29,109,33,102);
  l(a[3],31,85,25,111,19,121,9,128,5,129);
  p(a[1],67,51,74,81,79,103,86,115,94,121,83,118,70,104);
  p(a[2],76,87,86,111,97,123,89,120,80,109);
  p(a[1],51,59,54,123,49,127,59,124,64,121,61,94);
  p(a[2],53,116,55,125,63,121,56,128,49,129);
  l(trim,9,130,19,129,31,124,43,124,52,128,66,122,79,117,90,121,96,122);
  if(!cloak)return;
  l(a[3],11,128,22,125,29,121,41,121);
  if(v===0){
    l(trim,15,126,25,115,30,103);
    for(let i=0;i<3;i++)l(cloak.gem,20+i*3,118-i*5,23+i*3,120-i*5,30+i*3,115-i*5);
  }else if(v===1){
    p(a[2],22,108,19,117,12,122,15,116);
    for(const [x,y] of [[19,122],[26,112],[87,113]])jewel(g,x,y,cloak.gem,trim,1);
  }else{
    l(trim,12,126,25,120,29,104);
    for(const [x,y] of [[14,125],[20,123],[22,117],[27,111],[29,98],[82,109],[89,118],[53,122]])speck(g,x,y,cloak.gem);
    r(cloak.gem,28,105);
  }
}

function stride(g,id){
  const {p,l}=g;
  const t=id===1?linen:trouser;
  // The weight rests on the near leg. The far knee, toe and heel sit
  // higher on the ground plane.
  p(t[0],50,76,67,76,72,92,75,107,80,125,76,138,65,130,60,110,51,98);
  p(t[1],58,85,69,88,74,106,70,110,65,107,65,113,73,110,75,117,69,126,62,110);
  p(t[2],63,98,70,97,74,106,69,104);
  p(t[2],62,107,68,106,71,109,65,108);
  l(t[3],66,109,70,108,72,109);
  l(t[2],70,114,75,112,71,116);
  p(t[0],36,78,57,82,50,101,46,110,46,121,40,138,29,135,29,113,32,98);
  p(t[1],35,89,49,94,44,105,39,108,44,111,39,119,35,126,30,122,30,115,34,103);
  p(t[2],34,94,44,98,36,102,34,107,32,109);
  p(t[2],32,110,41,110,38,114,34,113,31,117);
  l(t[3],33,100,32,105,33,107,38,106);
  l(t[3],31,113,34,110,37,111);
  l(t[0],38,116,43,111,46,111);
  l(t[2],38,118,35,120,32,119,30,121);
}

function footwear(g,boots,gear,far){
  // Both feet have separate shins and a turned-out toe. Work in a local
  // frame extending outwards from each ankle.
  const origin=far?74:35,base=far?152:157;
  const project=a=>a.map((v,i)=>i%2?base+v:origin+(far?v:-v));
  const p=(c,...a)=>g.p(c,...project(a)),l=(c,...a)=>g.l(c,...project(a));
  const [a,b,c,d,e]=boots?.material??boot,trim=boots?.trim??brass[2];
  const v=boots?.variant,toe=far?18:13;
  p(a,-11,-39,-3,-38,6,-40,7,-32,6,-23,5,-12,8,-9,toe-2,-7,toe,-5,toe,-1,toe-3,0,5,0,0,-1,-1,0,-7,0,-8,-4,-6,-12,-9,-24);
  p(b,-9,-35,4,-36,4,-25,2,-15,6,-10,-2,-9,-5,-17);
  p(c,-5,-34,4,-36,2,-24,0,-18,3,-15,-1,-15,-3,-23);
  p(d,1,-32,4,-34,2,-26,0,-23);
  p(a,-6,-21,1,-23,5,-27,3,-22,-1,-20);
  p(b,-10,-39,6,-41,7,-35,0,-32,-10,-33);
  l(c,-10,-37,-1,-36,6,-39);
  l(d,-9,-39,-1,-38,5,-40);
  l(e,2,-39,5,-40);
  p(c,-5,-12,4,-14,6,-11,2,-10);
  l(a,-5,-11,3,-11,6,-12);
  p(b,-6,-8,4,-10,toe-2,-6,toe-1,-3,5,-3,0,-5,-6,-4);
  p(c,1,-9,6,-9,toe-2,-6,toe-3,-4,5,-5);
  l(d,5,-8,9,-7,toe-3,-6);
  l(e,7,-8,9,-7);
  l(c,-6,-2,-1,-3,5,-2,toe-2,-2);
  l(trim,-6,-18,-1,-18,4,-19);
  l(trim,-7,-31,-1,-30,5,-32);
  if(!boots){
    l(a,-9,-27,-4,-25,5,-24,6,-22,-1,-22);
    l(c,-9,-26,-3,-24,4,-23);
    l(gold,1,-25,3,-25,3,-22,1,-22,1,-25);
  }else{
    if(v===0){
      p(c,-10,-35,0,-32,8,-39,6,-30,1,-27);
      l(trim,-9,-34,0,-29,7,-35);
      l(e,2,-32,5,-33,8,-37);
    }else if(v===1){
      p(c,-11,-32,-7,-42,-1,-38,6,-45,5,-34,1,-30);
      l(trim,-11,-33,-6,-40,-2,-34,5,-41);
      l(e,-4,-36,0,-32,3,-37);
      l(trim,-4,-20,3,-16,6,-17);
    }else{
      p(a,-12,-36,-5,-48,1,-43,5,-46,7,-33,-2,-28);
      p(c,-10,-36,-5,-46,-3,-40,5,-43,2,-37,-1,-31);
      l(trim,-11,-35,-6,-46,-2,-39,5,-44,4,-37);
      l(trim,-5,-30,-2,-21,2,-27,6,-29);
      speck(g,...project([-1,-14]),boots.gem);
    }
    jewel(g,...project([0,-34]),boots.gem,trim,2);
    l(trim,-5,-8,-2,-10,2,-10,6,-6,11,-4);
    l(e,7,-5,10,-5);
  }
  if(gear==='雾行靴'){
    l('#5aaabd',-5,-16,1,-17,5,-20,10,-21,13,-24);
    l('#a9feea',-4,-15,3,-16,9,-19,12,-19);
    speck(g,...project([8,-20]),'#96e5f9');
  }
}

function coatTails(g,look){
  const {p,l}=g,{id,fabric,parts}=look;
  const jacket=parts[2];
  const a=jacket?.material??fabric,b=jacket?.trim??brass[2];
  const long=id===1||id===2;
  p(a[0],36,71,63,71,70,81,75,97,80,103,72,103,59,96,58,88,55,99,41,107,25,103,31,91);
  p(a[1],60,77,68,82,72,95,76,100,68,97,64,91);
  p(a[1],37,75,49,80,44,90,48,97,37,103,27,102,33,93);
  p(a[2],37,79,43,79,39,94,32,101,29,101,35,92);
  p(a[3],36,83,39,81,37,90,34,96);
  p(a[2],51,83,55,82,52,98,46,102,50,92);
  l(b,29,100,37,102,52,95,57,82);
  l(b,62,87,69,97,76,100);
  if(long){
    const c=fabric;
    // Split overskirt. The front panels move apart over the lead knee.
    p(c[0],37,78,48,86,42,102,33,112,20,119,26,109,32,96);
    p(c[1],37,83,46,87,39,103,25,115,31,103);
    p(c[2],37,86,41,89,35,103,26,113,32,101);
    p(c[3],36,91,38,90,34,101,29,108);
    l(c[4],32,99,29,106,24,113);
    l(gold,25,116,39,106,45,94);
    p(c[0],64,77,69,81,74,98,84,114,75,111,63,94);
    p(c[2],69,86,72,99,80,111,73,106,69,94);
    l(gold,68,98,75,109,81,112);
    p(c[0],44,78,65,78,65,93,61,109,57,133,46,124,49,98);
    p(c[1],47,80,62,79,61,98,56,130,48,123,52,93);
    p(c[2],51,80,58,79,55,93,55,117,53,125,51,122);
    p(c[3],52,83,54,89,51,111,50,119);
    l(gold,46,83,51,98,48,122,56,130,61,102,63,82);
    l(brass[3],50,118,56,123,60,116);
    if(id===1){
      p(linen[4],51,88,54,90,53,110,50,117);
      l(glint,57,95,56,104,57,109);
      l(glint,60,91,58,102);
    }
    jewel(g,55,114,id===1?glint:'#d798fc',gold);
  }
  if(jacket){
    const v=jacket.variant;
    for(let j=0;j<3;j++){
      const x=33+j*6,y=86-j;
      if(v===0){
        l(jacket.trim,x+3,y,x,y+10);
        l(a[4],x+1,y+4,x+3,y+1);
      }else if(v===1){
        p(a[1],x,y,x+6,y-1,x+5,y+5,x-1,y+8);
        l(a[3],x,y+1,x-1,y+7,x+3,y+4);
      }else{
        p(a[0],x,y-3,x+6,y-4,x+5,y+7,x,y+11,x-3,y+10);
        p(a[2],x+1,y-2,x+5,y-3,x+4,y+6,x,y+9,x-2,y+8);
        l(a[4],x+1,y-2,x-2,y+8,x+2,y+5);
      }
    }
  }
}

function torso(g,look){
  const {p,l,r}=g,{id,fabric,skin:s,parts}=look;
  const coat=parts[2],a=coat?.material??fabric;
  const fine=[2,5,7].includes(id),w=fine?3:id===3||id===6?-2:0;
  // A sloping shoulder line, front plane and shadow side seam.
  p(a[0],33,45,46,38,60,36,69,40,72,47,71,57,66,67,67,79,50,83,35,78,38+w,65);
  p(a[1],36,45,52,39,68,44,70,53,63-w,67,64,77,46,80,38+w,74,41+w,67);
  p(a[2],39,44,54,44,65,57,57,62,45,58);
  p(a[3],41,46,51,47,58,55,46,53);
  p(a[2],61,47,68,47,69,55,63,57);
  p(a[2],42+w,59,50,64,61-w,65,52,69,44+w,67);
  p(a[2],45,72,54,70,61,67,58,72,48,75);
  l(a[3],46,63,49,65,54,66);
  l(a[0],59,56,62,63,61,70);
  l(a[0],43,57,47,61,57,63);
  if(coat){
    const v=coat.variant;
    if(v<2){
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        const x=45+j*5+(i%2)*2,y=50+i*5-(j===3?1:0);
        if(v===0){
          p(a[1],x,y,x+4,y+1,x+1,y+6);
          l(a[3],x,y,x+1,y+5,x+3,y+1);
          r(a[4],x,y+1);
        }else{
          p(a[0],x-1,y,x+4,y,x+3,y+4,x+1,y+6,x-1,y+4);
          p(a[2],x,y,x+3,y,x+2,y+4,x+1,y+4);
          l(a[4],x,y+1,x+1,y+3,x+3,y+2);
        }
      }
      l(coat.trim,59,51,61,59,59,70);
    }else{
      p(a[0],38,47,51,48,60,53,66,48,69,48,71,55,67,62,59,70,46,65,39,60);
      p(a[2],40,49,54,51,60,55,58,66,43,60);
      p(a[3],43,51,51,52,57,55,47,56,44,55);
      p(a[4],45,52,50,53,46,54);
      p(a[1],65,51,68,50,70,55,67,60,60,65);
      l(a[3],65,54,67,52,68,55);
      l(coat.trim,42,57,54,62,60,66,67,58);
      l(coat.trim,46,63,59,69,66,64);
      l(a[3],47,67,59,71,66,67);
    }
    jewel(g,60,57,coat.gem,coat.trim);
  }else if(id===1||id===2||id===4||id===7){
    p(id===4?linen[3]:a[0],46,40,56,46,66,41,61,70,57,67);
    l(brass[2],45,43,53,56,59,69,64,57,67,44);
    l(gold,42,44,52,55,57,66,58,71);
    l(a[3],46,52,52,60,55,68);
    for(let y=54;y<70;y+=5)r(glint,58,y,2);
    if(id===1)jewel(g,59,57,sun,gold,4);
    if(id===7){
      p(trouser[0],48,51,55,61,65,51,66,55,60,65,54,67);
      l(plum[3],49,57,55,64,66,53);
    }
  }else{
    const m=id===3?plate:boot;
    p(m[0],38,52,54,55,61,58,70,55,63,70,60,74,43,71);
    p(m[1],40,54,58,59,59,71,45,68);
    p(m[2],44,56,54,59,56,64,48,63);
    l(m[3],45,57,53,60,55,61);
    l(m[2],46,65,57,68,61,67);
    l(m[3],66,60,63,63);
    p(boot[0],64,42,69,44,48,73,41,72);
    l(boot[2],64,44,45,71);
    l(boot[1],66,44,47,71);
    l(boot[3],65,43,46,70);
    l(brass[3],50,62,55,65,59,60,54,57,50,62);
    l(glint,50,62,54,57,56,58);
  }
  // Neck descends behind the turned-up collar.
  p(s[0],47,26,62,28,61,36,64,40,56,48,47,38);
  p(s[1],49,28,59,32,60,39,57,44,50,38);
  p(s[2],49,31,55,36,59,38,55,40,50,36);
  l(s[3],48,32,49,36,53,39);
}

function waist(g,belt){
  const {p,l,r}=g;
  const a=belt?.material??boot,b=belt?.trim??brass[2];
  p(ink,38,69,53,73,65,71,67,78,54,82,35,78);
  p(a[1],39,70,53,74,65,72,66,77,54,81,36,77);
  l(a[3],38,72,53,75,65,73);
  l(b,37,76,52,80,65,77);
  if(belt){
    l(b,39,70,53,74,65,72);
    const v=belt.variant;
    if(v===0){
      for(let i=0;i<5;i++)l(brass[3],39+i*3,73+floor(i/2),40+i*3,75+floor(i/2),42+i*3,74+floor(i/2));
    }else if(v===1){
      p(a[2],45,74,48,78,45,95,42,101,39,99,42,89);
      l(a[3],46,76,45,91,41,98);
      l(b,41,97,45,93);
      l(b,51,72,57,70,63,73,61,79,56,83,52,80,51,72);
    }else{
      for(let n=0;n<4;n++){
        g.o(b,40+n*4,74+n,2);r(snow,40+n*4,73+n);
      }
      l(glint,42,76,47,83,55,85,61,78);
    }
    jewel(g,57,77,belt.gem,b,3);
  }else{
    l(gold,53,74,60,73,61,78,54,80,53,74);
    l(rim,54,74,59,73);l(brass[2],58,76,61,76);
  }
  // A small gusseted satchel, turned with the hip.
  p(boot[0],35,74,44,76,43,85,39,87,32,84);
  p(boot[2],36,75,43,77,40,80,35,80,33,79);
  l(boot[3],34,76,38,76,41,77);
  l(boot[1],34,81,38,82,42,81);
  r(gold,37,80,2,2);r(glint,37,80);
  l(boot[2],33,82,39,85,41,84);
}

function sleeves(g,look){
  const {p,l,r}=g,{fabric:f,parts,id}=look;
  const m=parts[2]?.variant===2||id===3?plate:id===1||id===4?linen:f;
  const [a,b,c,d,e]=m;
  // Opposite elbow pushed out, palm resting on the belt.
  p(a,65,40,72,41,78,47,82,55,88,63,88,68,80,76,73,70,78,64,71,59,67,53);
  p(b,70,44,76,48,80,58,85,64,83,68,78,70,80,63,75,59);
  p(c,72,45,76,48,79,57,74,54);
  p(c,75,57,81,61,79,61);
  l(d,73,47,77,50,78,54);
  l(a,76,54,78,60,83,62);
  l(c,82,62,85,64,83,67);
  // Lower near shoulder, elbow crease and folded sleeve.
  p(a,31,43,39,41,44,50,41,59,36,66,34,72,33,77,30,87,20,86,19,77,21,68,23,64,24,53);
  p(b,29,46,39,46,41,53,34,62,36,59,31,69,28,73,33,72,29,83,22,82,21,74,26,63,24,61);
  p(c,28,48,36,49,35,54,30,59,33,58,27,64,24,62);
  p(d,29,49,33,50,28,57,26,58);
  p(c,23,65,32,63,25,68,29,68,23,73,21,72);
  l(d,26,64,24,66,29,65);
  l(e,25,58,24,62,26,60);
  l(c,29,60,36,55,30,62);
  l(a,22,69,26,69,33,65);
  l(c,28,71,34,69);
  if(id===1||id===4){
    p(e,27,54,32,50,34,51,27,61,29,55);
    l(d,35,54,31,60,27,63);
    l(e,25,63,29,60);
    l(e,74,48,78,55,76,53);
    l(brass[2],24,60,30,57,36,57);
  }
  if(id===3||id===6||parts[2]?.variant===2){
    for(let j=0;j<2;j++){
      const y=46+j*6,x=26-j*2;
      p(plate[0],x,y+2,x+7,y-2,x+14,y,x+18,y+7,x+13,y+5,x+5,y+6,x-3,y+10);
      p(plate[2],x,y+2,x+8,y-1,x+12,y+1,x+15,y+4,x+6,y+4,x-2,y+8);
      l(plate[4],x,y+4,x+6,y,x+10,y);
      l(gold,x-1,y+8,x+7,y+5,x+13,y+5);
      r(snow,x+2,y+3,2);
    }
  }
}

function hands(g,look,gear){
  const {p,l,r}=g,{skin,parts}=look;
  const cuff=parts[3],gloves=parts[4],ring=parts[7];
  const [a,b,c,d,e]=gloves?.material??skin;
  p(a,21,80,29,82,30,88,33,93,31,95,29,93,29,100,26,102,20,98,19,91);
  p(b,22,83,28,85,29,89,32,93,31,93,27,91,27,99,24,100,21,96,20,91);
  p(c,22,84,27,85,27,89,29,92,25,91,25,96,26,100,23,98,20,93);
  p(d,21,87,25,86,24,91,21,93,20,90);
  l(e,20,90,21,94,23,96);
  l(a,23,94,24,98);l(a,26,94,27,98);l(c,29,90,31,92);
  p(a,79,73,74,79,66,82,61,81,61,79,63,77,67,74,64,74,65,72,71,70,76,69);
  p(b,74,71,76,75,70,79,63,81,64,78,68,74,66,73,71,71);
  p(c,74,71,71,76,63,79,67,75,72,73,65,73,70,71);
  l(d,65,73,69,71,74,71);
  l(d,69,74,64,77);
  l(a,70,76,64,79);
  l(c,69,78,65,80);
  if(gloves){
    const t=gloves.trim;
    l(t,20,88,25,90,29,87);l(t,69,71,72,75,74,76);
    if(gloves.variant===1){
      l(e,20,91,25,93,28,91);l(e,68,72,70,76,72,77);
    }else if(gloves.variant===2){
      speck(g,17,97,gloves.gem);speck(g,31,100,gloves.gem);
    }
    jewel(g,24,89,gloves.gem,t,2);
    r(gloves.gem,71,73,2,2);
  }
  const m=cuff?.material??boot,t=cuff?.trim??brass[2];
  p(m[0],20,70,25,73,34,73,30,86,25,87,19,85);
  p(m[1],21,72,31,75,29,84,25,85,20,83);
  p(m[2],21,74,27,75,24,84,20,82);
  l(m[3],22,75,21,81);
  l(t,20,71,26,74,33,74);l(t,19,83,25,86,30,85);
  p(m[0],72,69,80,62,87,70,78,78,74,75);
  p(m[1],74,69,80,64,85,69,78,76);
  p(m[2],74,69,80,65,82,67,76,72);
  l(t,74,68,78,76);l(t,80,63,85,69);
  if(cuff){
    const v=cuff.variant;
    if(v===0){
      for(let i=0;i<2;i++)l(cuff.gem,20,76+4*i,24,79+4*i,31,78+4*i);
    }else if(v===1){
      l(t,20,80,25,74,29,81,31,76);
      l(glint,23,85,27,76,29,77);
    }else{
      l(t,21,74,22,80,20,85);g.o(brass[2],18,85,3);l(glint,17,83,16,85,19,86);
    }
    jewel(g,25,79,cuff.gem,t,2);
    jewel(g,79,69,cuff.gem,t,2);
  }else{
    l(boot[3],21,77,27,81,31,80);
    l(boot[0],21,79,27,83,31,82);
    l(boot[3],77,67,80,72,83,71);
  }
  if(ring){
    const x=ring.variant===0?22:ring.variant===1?25:27;
    l(ring.trim,21,95,25,97,28,96);
    jewel(g,x,96,ring.gem,ring.trim,ring.variant===2?3:2);
  }
  if(gear==='鹰眼指环')jewel(g,66,78,'#70fbf3',gold,1);
}

function collar(g,look,gear){
  const {p,l,r}=g,{parts,id,fabric}=look;
  const cloak=parts[1],a=cloak?.material??(id===3||id===7?plum:fabric);
  const edge=cloak?.trim??(id===0?a[3]:brass[2]);
  p(a[0],60,37,64,34,69,35,69,39,76,41,80,49,71,46,63,46,57,51);
  p(a[2],61,39,65,35,67,36,66,40,73,41,77,46,69,43,64,43,60,47);
  l(edge,65,35,68,35,67,40,73,41,78,46);
  p(a[0],57,45,47,37,45,32,36,34,30,37,33,40,26,44,22,53,33,49,41,51,53,54,60,49);
  p(a[1],57,46,47,40,45,34,35,35,32,37,36,41,28,44,24,51,34,47,46,49,53,52);
  p(a[2],33,37,39,34,44,34,48,41,54,45,43,40,39,40);
  p(a[3],34,37,39,35,43,35,45,38,41,37,37,38);
  p(a[2],25,49,30,44,38,42,52,47,41,46,35,45);
  l(a[3],26,48,30,44,36,43,40,44);
  l(a[4],30,44,33,43);
  l(edge,23,51,33,48,43,49,54,53,59,49);
  l(a[4],33,36,39,34,41,34);
  if(id===5||id===2||id===1||id===4||cloak){
    l(edge,30,39,35,39,44,42,53,46);
    for(let i=0;i<3;i++){
      const x=32+i*4,y=45+i;
      l(edge,x-1,y+1,x+1,y,x+4,y);
      if(i===0)r(glint,x,y);
    }
  }
  if(!cloak&&id===1){
    p(linen[4],24,46,29,41,38,39,49,44,55,50,42,45,33,43);
    p(linen[3],41,39,51,43,56,49,49,44);
    l(brass[3],23,49,31,45,38,45,49,49);
    l(brass[1],24,50,35,46,43,48);
    l(glint,33,36,39,34,46,36);
    p(linen[4],66,39,72,40,77,44,71,42,66,42);
  }
  if(!cloak&&id===4){
    p(plum[0],35,36,35,28,43,30,48,35,52,44);
    p(plum[2],36,35,36,30,44,32,48,40);
    l(brass[3],34,29,43,30,49,37);
    l(brass[2],28,44,35,42,41,44,43,47);
    l(glint,33,43,35,42,37,43);
  }
  if(cloak){
    if(cloak.variant===1){
      for(const x of [28,34,40,46])jewel(g,x,47,cloak.gem,edge,1);
    }else if(cloak.variant===2){
      for(const [x,y] of [[32,45],[39,38],[44,46],[68,42]])speck(g,x,y,cloak.gem);
    }
    jewel(g,52,48,cloak.gem,edge,3);
  }else if(id!==3&&id!==7){
    g.o(brass[0],53,48,3);g.o(brass[2],53,48,2);l(glint,51,48,53,46,55,47);r(a[1],53,48,2,2);
  }else{
    p(plum[2],42,44,53,47,62,43,66,40,64,47,55,52,49,49);
    l(plum[3],44,45,55,49,63,45);
  }
  if(gear==='潮汐护符'||gear==='回声吊坠'){
    const x=id===6?38:56,y=id===6?52:55;
    const ocean=gear==='潮汐护符';
    l(gold,x-7,y-6,x,y,x+7,y-8);
    jewel(g,x,y,ocean?'#39dec2':'#df8bf7',gold,ocean?3:2);
    if(!ocean)r(glint,x,y+3,1,2);
  }
  if(gear==='赤铜徽章'){
    g.o(brass[0],40,49,4);g.o(brass[2],40,49,3);g.o(plum[2],40,49,2);speck(g,40,49,sun);
  }
}

function longHair(g,look){
  const {id,hair:h}=look,{p,l}=g;
  if(id===2||id===5||id===6){
    p(h[0],46,12,68,9,73,16,73,24,76,31,74,36,79,44,76,49,71,40,67,37,64,29,45,36,39,44,29,44,25,51,26,43,33,38,32,34,39,25);
    p(h[1],65,14,70,13,72,20,70,28,74,34,73,37,77,43,72,40,68,35);
    p(h[3],71,20,72,24,71,29,75,33,74,36,77,41,72,37,73,34,70,30);
    p(h[1],44,14,43,27,37,35,42,31,40,37,34,40,29,44,36,42,28,46,25,51,26,43,35,35,33,33,40,26);
    l(h[3],43,19,39,28,35,32,35,36,28,41,25,47);
    l(h[4],39,25,34,31,33,35,27,41);
    if(id===5){
      for(let i=0;i<7;i++){
        const x=40-2*i,y=23+3*i;
        p(h[1],x,y,x+3,y+2,x,y+4,x-4,y+4);
        l(h[3],x,y,x-1,y+2,x-3,y+3);
        l(h[4],x-1,y+1,x-2,y+2);
      }
    }
  }
  if(id===3||id===7){
    p(h[0],48,10,40,7,36,11,37,19,31,26,33,34,27,40,26,49,22,53,31,49,32,43,38,38,36,34,44,24);
    p(h[1],41,10,39,18,33,26,35,34,28,41,28,47,33,39,38,34,39,26,44,19);
    p(h[2],40,12,38,23,35,27,36,32,38,27,42,23);
    l(h[3],37,18,32,27,33,32,26,41,25,48);
    l(sun,35,21,32,26,32,31);
    if(id===3)l(h[3],33,29,30,28,29,31,30,35,25,40,23,45);
  }
}

function features(g,look){
  const {id,skin:s,hair:h,eye}=look,{p,l,r}=g;
  const fine=[2,5,7].includes(id),elf=id===0||id===5||id===8;
  const jaw=fine?2:0;
  const lash=id===8?'#090e28':'#271422',rose=id===8?'#473369':'#81333a';
  // Three-quarter view. The far temple is foreshortened, the lower
  // eyelid and cheekbone catch the bounce from the lit side.
  p(ink,44,14,52,8,64,10,70,14,70,24,68,31,64,36,60,36,51+jaw,32,46,28);
  p(s[0],45,15,55,10,66,13,69,18,69,24,67,31,64,35,60,35,50+jaw,31,46,26);
  p(s[1],47,15,58,10,67,13,68,21,67,24,68,26,65,32,63,34,60,34,52+jaw,30,48,26);
  p(s[2],48,15,58,10,66,13,66,17,62,21,65,26,62,28,65,30,63,33,60,33,53+jaw,29,50,27,49,23);
  p(s[3],51,15,59,11,64,13,64,16,60,18,58,19,53,17);
  p(s[3],51,23,58,23,61,26,58,28,59,30,55,29,51,26);
  p(s[4],52,24,56,24,57,25,53,25);
  l(s[3],60,32,63,32);
  // Ear and ear cartilage. The long helix stays visible outside the hood.
  if(elf){
    p(deep,33,17,41,19,48,20,49,26,45,28,41,25);
    p(s[2],35,18,45,21,48,21,47,26,44,26);
    p(s[0],39,21,47,22,46,25,44,23);
    l(s[4],34,17,40,19,47,21);
    l(s[3],41,22,44,25,46,26);
  }else{
    p(s[0],43,20,46,19,49,22,48,27,45,27,42,23);
    l(s[3],43,24,43,21,45,20,47,21);
    l(s[1],45,23,47,22,46,25);
    l(s[2],45,25,46,26);
  }
  l(brass[2],45,26,45,28,47,29,48,27);r(glint,45,27);
  if(id===2||id===8)jewel(g,46,31,id===2?'#994ada':'#61e4ee',gold,1);
  // Recess both eyes into the sockets. Keep a single pixel of reflected
  // light in each pupil. Each character has a different brow gesture.
  p(s[1],50,20,53,18,59,19,60,21,57,23,52,22);
  p(s[1],63,21,65,19,68,19,69,22,65,23);
  const brow=id===6?h[3]:id===5?h[0]:lash;
  const lift=id===4?2:fine?1:0;
  l(brow,50,19-lift,53,17-lift,56,18-lift,59,19);
  l(brow,51,19-lift,53,18-lift,56,19-lift,59,20-lift);
  l(brow,63,20,66,18-lift,68,18-lift);
  if(!fine)l(brow,64,20,67,19,68,19);
  const white=id===8?'#87b8d8':'#ffe0ba';
  l(lash,51,20,53,20,55,20,59,21);
  r(lash,53,21,6);r(white,53,22,6);
  r(lash,55,21,3,2);r(eye,56,22,2);r('#fff5d6',55,21);
  l(s[1],54,23,58,23);r(lash,56,23);
  l(lash,63,21,66,20,69,20);r(lash,64,21,5);
  r(white,64,22,4);r(lash,65,21,2,2);r(eye,66,22);
  if(fine){r(lash,51,21,2);r(lash,58,21);r(lash,68,22);}
  if(id===8){l(eye,55,22,57,22);r(eye,65,22,2);}
  // Bridge, tip, nostrils and a small asymmetric smile.
  l(s[3],61,21,61,24,63,26);
  l(s[4],61,24,62,25);
  l(s[1],63,23,65,26,63,27);
  l(s[0],60,27,61,26,62,27,64,27);
  r(s[3],62,26,2);
  if(id===4){
    p(rose,56,28,61,29,66,28,63,31,60,31);
    l(glint,58,29,60,30,64,29);
    l(h[1],55,31,59,34,63,34,65,33);
  }else if(fine||id===3){
    l(rose,58,30,60,29,63,29,65,30);
    l(lash,59,30,64,30);
    l(id===2?'#eb827c':'#ba5a50',60,31,63,31);
    r(s[4],61,31);
  }else{
    l(s[0],57,29,59,30,64,30,65,29);
    l(lash,58,29,60,30,64,30);r(s[3],60,31,4);
  }
  if(id===0||id===3||id===8){
    const scar=id===8?'#e1dcff':s[1];
    if(id===3)l(scar,57,12,55,16,55,18);
    l(scar,54,23,id===0?51:53,26,52,29);
    r(s[4],54,25);
  }
  if(id===1){
    p(h[0],48,23,52,28,55,29,59,32,62,31,66,32,68,27,67,33,64,36,60,37,52,33,48,29);
    p(h[1],51,29,58,32,62,34,66,33,64,35,60,36,55,33);
    l(h[2],51,29,53,31,56,32,57,34);
    l(h[0],55,30,58,28,64,28,66,30);r(h[0],60,31,2);
    r(s[2],59,30,5);
  }
}

function hairdo(g,look,hood){
  const {p,l,o,r}=g,{id,hair:h,skin:s}=look;
  const [a,b,c,d,e]=id===0?autumn:h;
  if((id===3||id===7)&&!hood){
    o(a,43,10,8,7);o(b,42,9,7,6);
    p(c,35,10,36,6,41,3,46,4,39,6);
    l(d,36,7,39,4,44,3);l(sun,37,5,40,3,43,3);
    l(a,39,12,41,8,48,5);l(c,38,11,41,7,45,6);
    if(id===7){
      l(brass[2],29,7,48,11);l(plum[3],30,7,38,9);r(glint,31,7,2);
      l(brass[3],32,17,46,9);r(plum[2],31,17,4,2);
    }
  }
  p(a,41,19,40,14,44,9,50,6,57,5,64,6,69,9,73,15,72,21,69,18,67,14,61,11,54,13,51,19,48,24,47,20);
  p(b,42,18,42,13,46,9,51,7,59,6,64,7,69,10,71,15,66,12,59,10,52,12,48,18);
  p(c,42,16,44,12,50,8,56,7,51,10,47,15);
  l(d,43,12,48,8,54,6,58,6);l(rim,44,10,48,7,52,6);
  if(id===0||id===4||id===8){
    // Broken, swept locks and a loose curl against the forehead.
    p(a,39,18,36,16,40,15,39,11,44,12,49,8,45,6,52,7,55,4,60,5,63,3,68,5,66,7,73,10,76,15,73,16,75,21,72,24,70,21,70,16,66,10,61,9,56,14,48,18,47,22,43,18);
    p(b,38,16,46,14,52,9,57,6,62,6,58,8,55,12,46,16,42,15);
    p(c,41,13,48,11,52,7,58,6,51,10,47,14);
    p(c,54,6,56,4,60,6,65,4,67,5,62,7);
    p(b,60,10,65,7,71,10,74,14,70,12,67,10,66,13,69,16,70,20,66,17,64,12);
    l(c,65,8,69,9,72,12,73,14);l(d,55,5,57,5,59,6);l(sun,50,7,46,8,44,6);
    l(a,46,9,41,9,38,12,36,11);l(d,45,8,40,9,38,11);
    p(b,55,10,60,8,58,12,54,15,50,16,49,21,47,19,48,16);
    p(c,55,11,58,10,55,13,52,14);
    l(d,44,15,47,14,52,10);
    l(a,57,11,59,14,58,17,56,18);
    l(a,70,14,74,17,77,15);
    p(a,44,26,49,23,50,28,47,32,46,29,42,32);
    l(c,44,27,46,28,43,31);
    if(id===0){
      p(a,45,13,39,10,34,12,31,11,33,14,39,14,42,16);
      l(c,34,12,38,11,43,13,46,12);
      l(a,43,9,40,7,37,8,36,10);
      l(d,40,8,37,9);
      p(b,58,7,63,8,68,6,72,8,71,11,68,9,64,10);
      l(c,64,7,69,6,72,8);
      l(sun,71,8,72,10);
      l(a,69,11,76,12,78,16,76,17);
      l(d,72,12,75,13,77,16);
      l(c,66,12,69,16,71,18);
      l(a,69,14,68,17,67,18);
      l(a,52,11,54,14,53,16);
      l(c,52,10,53,13);
      l(a,45,29,40,30,39,28);
      l(d,36,16,40,16,42,18);
      l(s[0],56,29,57,28,60,29,64,29);
      l(s[3],59,31,62,31);
    }
    if(id===4){
      l(c,44,18,42,16,44,13,48,14,48,17,46,17);
      l(d,47,12,53,11,54,15,51,16);
      l(c,66,13,69,16,72,15,72,13);
      if(!hood){
        p(plum[0],34,20,39,10,49,5,62,2,70,6,72,11,62,9,49,13,38,21);
        p(plum[2],36,18,43,10,52,6,62,3,67,5,58,5,51,9,46,11);
        l(plum[3],42,11,55,5,62,4);
        l(brass[2],38,19,48,12,62,8,68,9);
        p(brass[2],44,12,36,5,28,4,23,8,20,16,26,11,24,15,34,9);
        l(glint,21,13,25,7,31,5,38,7);
        l(gold,25,11,31,7,37,7);
        l(sun,26,14,32,9,37,9);
        jewel(g,43,12,sun,gold,2);
      }
    }
  }
  if(id===1){
    for(const [x,y] of [[42,15],[44,10],[48,8],[53,6],[58,7],[63,7],[67,9],[70,12]]){
      o(a,x,y,4,3);o(b,x,y,3,2);
      l(c,x-3,y,x-1,y-2,x+1,y-2);
      l(d,x-2,y-2,x,y-2);
    }
    l(sun,40,14,42,9,48,6,53,4);
    l(gold,42,16,53,12,60,11,68,12,71,14);
    for(const [dx,dy] of [[-5,-4],[-6,0],[-4,4],[0,6],[4,4],[5,-3],[0,-6]])l(gold,60,11,60+dx,11+dy);
    o(brass[1],60,11,4);o(gold,60,11,3);o(rim,59,10,2);r(glint,58,9,2);
  }
  if(id===2||id===5){
    p(a,40,20,35,24,38,15,44,11,45,8,55,5,62,7,59,11,54,15,51,21,49,25,44,30,43,37,49,42,45,41,39,36,42,29,47,25,48,20);
    p(c,37,20,40,15,46,11,48,8,55,6,61,8,56,11,52,16,50,20,46,26,42,31,42,36,45,40,40,36,42,29,48,23,50,16,44,18);
    p(d,38,18,44,13,50,8,56,7,58,8,50,13,46,16);
    p(e,41,15,48,9,54,7,50,10);
    l(d,60,8,54,12,50,19,49,24,44,29,42,32,43,37,46,40);
    l(e,51,17,49,22,45,27);
    l(e,39,17,36,20,35,24);
    p(c,61,9,65,7,70,12,72,18,71,23,70,16,66,11);
    l(d,62,8,66,8,70,13,72,19,71,25,73,31,71,35);
    if(id===2){
      l(brass[2],52,13,60,15,67,13);jewel(g,60,15,'#b147cf',gold,1);
      l(d,50,23,49,29,45,33,46,38,51,41,52,44,50,45);
      if(!hood){
        // Loose ringlets over the shoulder, separated by two curls of air.
        p(a,40,21,36,25,36,30,32,33,26,35,23,40,25,45,24,48,20,51,22,55,25,54,23,52,29,46,27,40,32,37,38,35,41,31,39,27,43,23);
        p(c,38,24,37,29,38,32,33,35,27,37,25,40,26,45,24,49,26,47,28,45,27,41,30,38,37,35,40,33,39,29,41,25);
        l(e,40,21,36,26,36,30,32,33,26,35,23,39,24,43);
        l(d,36,32,30,35,26,37,25,40);
        l(d,26,45,24,49,21,52,23,54);
        l(e,26,44,26,46,23,49);
        l(a,71,19,75,26,74,31,78,34,78,39,75,42);
        l(d,70,17,74,25,73,30,77,35,77,38,75,40);
      }
    }else{
      for(let j=0;j<4;j++){
        const x=50-j*3,y=9+j*2;
        l(a,x,y+1,x-2,y+4,x+1,y+3);
        l(e,x-2,y+1,x,y,x+1,y+1);
      }
      p(s[2],34,18,47,21,45,26,42,24);
      l(s[0],39,21,45,22,46,24);
      l(s[4],34,18,45,21);
      if(!hood){
        for(let i=0;i<6;i++){
          const x=38-2*i,y=28+3*i;
          p(a,x,y,x+3,y+1,x+1,y+5,x-4,y+6,x-4,y+2);
          p(c,x,y,x+2,y+1,x,y+4,x-3,y+5,x-3,y+2);
          l(e,x-3,y+3,x,y,x+1,y+1);
          l(b,x-1,y+3,x+1,y+2);
        }
        p(c,25,47,29,47,25,53,22,55);
        l(e,26,49,23,53);
        l(brass[3],24,46,28,48);
      }
    }
  }
  if(id===3||id===7){
    p(b,47,17,46,13,51,9,56,7,62,8,52,11,48,15);
    l(d,44,15,50,10,56,8);
    l(d,54,10,57,8,61,8);
    if(id===3){
      p(a,64,8,70,10,76,18,76,23,72,29,73,22,69,15);
      l(c,67,10,73,15,75,20,73,24);
      p('#6f3a3d',43,17,51,14,49,20,47,23,46,19);
      for(const [x,y] of [[45,17],[47,18],[49,16],[48,20],[50,15]])r(a,x,y);
    }else{
      p(a,50,11,55,10,50,18,49,27,53,32,48,28,47,20);
      l(c,51,13,48,20,49,27);
      p(a,59,8,63,7,65,12,62,18,62,12);
      l(a,69,12,74,19,73,25,70,31);
      l(c,69,11,75,18,76,22);
    }
  }
  if(id===6){
    l(gold,43,16,54,12,66,12,71,15);jewel(g,60,12,gold,brass[3]);
    p(c,49,21,51,17,55,17,60,20,54,19);l(e,50,19,53,17,58,19);
    p(c,63,20,66,17,70,17,71,20,67,19);l(e,64,19,69,17);
    p(a,44,24,51,27,57,29,69,25,72,31,76,36,72,41,70,36,65,47,57,55,53,48,48,42,45,44,39,37);
    p(c,45,25,52,28,56,32,65,30,69,27,72,32,72,36,68,33,66,42,57,52,53,45,48,39,45,42,41,36);
    p(d,44,28,49,30,46,34,46,38,43,35);
    p(d,52,34,58,32,63,34,64,39,58,46);
    l(b,49,36,53,40,58,46,56,48);l(e,50,34,55,38,57,41);
    l(e,57,34,59,35,61,39);
    p(b,49,35,54,28,61,27,67,27,71,33,64,30,59,31,55,30);
    l(e,50,33,54,29,58,28);l(e,63,28,67,29,69,31);
    o(s[0],61,26,5,3);o(s[2],61,25,4,3);l(s[3],58,25,60,23,63,24);
    for(const [x,y] of [[46,39],[57,47],[68,37]]){
      p(c,x-1,y+1,x+2,y+1,x+2,y+4,x,y+7,x-2,y+4);
      l(a,x-2,y,x+2,y+1);r(brass[2],x-2,y,5,2);r(glint,x-1,y,2);
    }
  }
  if(id===8){
    for(const side of [-1,1]){
      const x=57+side*12;
      p(ink,x-side*2,16,x+side*5,12,x+side*7,6,x+side*5,2,x+side*3,8,x-side*4,11);
      p(plate[1],x-side*2,15,x+side*4,12,x+side*6,6,x+side*3,9,x-side*3,11);
      l(plate[3],x-side*3,12,x+side*3,9,x+side*5,4);
      l(plate[2],x,11,x+side*2,13);
    }
  }
}

function hat(g,cap){
  if(!cap)return;
  const {p,l}=g,a=cap.material,t=cap.trim;
  if(cap.variant===0){
    p(a[0],43,38,36,36,39,29,38,21,36,16,39,11,46,6,49,3,59,2,68,4,75,11,77,21,73,33,76,40,68,38,66,33,70,28,71,17,63,10,54,11,46,18,48,26,46,31);
    p(a[1],40,32,41,24,37,16,41,11,51,4,60,3,67,5,73,12,75,22,72,32,73,38,69,35,73,20,69,13,62,8,54,9,44,17,45,28);
    p(a[2],39,18,41,12,51,4,60,3,65,5,56,6,44,13);
    p(a[3],41,13,47,7,53,4,58,4,51,6);
    l(a[3],39,16,42,23,41,30,38,36);
    l(a[2],68,6,74,12,75,19);
    l(t,42,32,44,26,42,16,53,8,62,7,70,13,73,18);
    jewel(g,45,14,cap.gem,t,2);
  }else if(cap.variant===1){
    l(plate[2],42,16,55,12,65,12,71,15);
    l(t,43,15,54,11,66,11,71,14);
    g.o(t,60,11,5);g.o(a[0],62,9,4);
    l(glint,56,11,57,8,60,6);speck(g,62,10,cap.gem);
    g.r(cap.gem,60,14,2,2);
  }else{
    p(a[0],43,15,41,6,48,10,50,3,56,8,60,1,65,8,69,4,69,13,59,16,52,13);
    p(a[2],44,13,43,8,49,11,51,6,56,10,60,3,64,10,68,6,68,12,60,15,52,11);
    l(t,43,15,51,11,60,14,68,12);
    l(t,42,6,48,10,50,4,56,8,60,1,65,8,69,4,69,13);
    for(const [x,y] of [[46,11],[52,9],[66,10]])jewel(g,x,y,cap.gem,t,1);
    jewel(g,60,10,cap.gem,t,3);
  }
}

function dais(){
  const g=canvas();
  g.o('#111522',54,154,46,9);
  g.o('#654537',54,153,45,9);
  g.o('#1d2934',54,153,44,8);
  g.o('#121925',54,153,38,6);
  g.o('#09111e',55,154,31,4);
  for(const side of [-1,1]){
    g.l(brass[2],54+side*35,158,54+side*24,160,54+side*8,161);
    g.r(brass[2],54+side*42,153,3);
    for(const n of [10,19,28])g.r(gold,54+side*n,162-floor(n/12));
  }
  jewel(g,54,162,'#6dcebf',gold,1);
  return g.serialize(false);
}
const stage=dais();
const sparks=[[45,14],[51,48],[60,57],[25,79],[24,89],[57,77],[35,123],[25,96]];
function sparkle(x,y,c,seconds,animated){
  return '<g transform="translate('+x+' '+y+')">'+
    (animated?'<animate attributeName="opacity" values=".22;1;.22" dur="'+seconds+'s" repeatCount="indefinite"/>':'')+
    '<path fill="'+c+'" d="M-3 0h7v1h-7zM0 -3h1v7h-1z"/>'+
    '<path fill="'+snow+'" d="M-1 0h3v1h-3zM0 -1h1v3h-1z"/></g>';
}

export function paperdoll(hero,eq,gear){
  const look=heroLook(hero,eq),{id,parts,skin}=look;
  const animated=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const lower=canvas(),upper=canvas();
  mantle(lower,look);
  stride(lower,id);
  footwear(lower,parts[6],gear,true);
  footwear(lower,parts[6],gear,false);
  longHair(upper,look);
  coatTails(upper,look);
  torso(upper,look);
  waist(upper,parts[5]);
  sleeves(upper,look);
  hands(upper,look,gear);
  collar(upper,look,gear);
  // Keep the dwarf's brow, eyes and beard full height over the stockier
  // torso. The local pivot is the collar, not the feet.
  const head=id===6?canvas():upper;
  features(head,look);
  hairdo(head,look,parts[0]);
  hat(head,parts[0]);
  const shine=i=>{
    const piece=parts[i];
    if(!piece?.shine)return '';
    let [x,y]=sparks[i];
    if(i===0&&piece.variant!==0){x=60;y=11;}
    return sparkle(x,y,piece.gem,1.7+i*.17,animated);
  };
  const blink=animated?'<g opacity="0"><animate attributeName="opacity" calcMode="discrete" values="0;1;0;0" keyTimes="0;.81;.84;1" dur="4.6s" repeatCount="indefinite"/>'+
    '<path fill="'+skin[2]+'" d="M52 20h8v4h-8zM63 20h6v4h-6z"/><path fill="'+ink+'" d="M52 21h2v1h-2zM54 22h5v1h-5zM64 22h4v1h-4zM68 21h1v1h-1z"/></g>':'';
  const motion=animated?'<animateTransform attributeName="transform" type="translate" calcMode="discrete" values="0 0;0 -1;0 0;0 0" keyTimes="0;.32;.69;1" dur="3.6s" repeatCount="indefinite"/>':'';
  const width=[-1,1.03,.93,1.06,.97,.95,1.09,.95,1][id];
  const height=id===6?.77:1;
  const portrait=id===6?'<g transform="translate(0 38) scale(1 1.3) translate(0 -38)">'+head.serialize()+blink+shine(0)+'</g>':blink+shine(0);
  return '<svg xmlns="http://www.w3.org/2000/svg" class="paperdoll" width="162" height="252" viewBox="0 0 108 168" shape-rendering="crispEdges" role="img" aria-label="角色全身穿戴外观">'+
    stage+'<g transform="translate(54 157) scale('+width+' '+height+') translate(-54 -157)">'+
    lower.serialize()+shine(6)+'<g>'+motion+upper.serialize()+portrait+parts.map((_,i)=>i===6||i===0?'':shine(i)).join('')+'</g></g></svg>';
}
