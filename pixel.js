import { drawActors } from './actors.js';

// Pixel coordinates are independent of display density. Architecture is cached;
// particles, waves, firelight and characters use the same elapsed time.
const canvas=document.createElement('canvas');
canvas.setAttribute('aria-hidden','true');
canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none;z-index:-2';
const ctx=canvas.getContext('2d',{alpha:false});
const base=document.createElement('canvas'), c=base.getContext('2d');
const round=Math.round;
let t=0,W,H,G,shore,heroX,seed,day,dusk,desert,indoor,rain,sea,forest,mountain,place,world,subject;
let lamps=[],flags=[],glint=[],panorama,lastFrame=-1,engagedAt=-10,previous;
const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296);};
const fill=(x,y,w,h,color,g=c)=>{g.fillStyle=color;g.fillRect(round(x),round(y),round(w),round(h));};
function circle(x,y,r,color,g=c){
  for(let i=-r;i<=r;i++){
    const side=Math.round(Math.sqrt(r*r-i*i));
    fill(x-side,y+i,side*2+1,1,color,g);
  }
}
function glow(x,y,r,color,g=c){
  const fade=g.createRadialGradient(x,y,0,x,y,r);
  fade.addColorStop(0,color);fade.addColorStop(1,color.slice(0,7)+'00');
  fill(x-r,y-r,r*2,r*2,fade,g);
}
function stroke(x,y,x2,y2,color,g=c){
  const n=Math.max(1,Math.abs(x-x2),Math.abs(y-y2));
  for(let j=0;j<=n;j++)fill(x+(x2-x)*j/n,y+(y2-y)*j/n,1,1,color,g);
}
function roof(x,y,w,h,color,edge){
  for(let i=0;i<h;i++){
    const k=round(w*(i+1)/h/2);
    fill(x-k,y-h+i,2*k+1,1,color);
    fill(x-k,y-h+i,Math.min(k,2),1,edge);
    if(i%4===1)fill(x-k+1,y-h+i,k,1,'#ffffff15');
  }
}
function sky(){
  const colors=rain?['#19283e','#405972','#8ba2ab']:dusk?['#293453','#b76b62','#ffd58b']:
    day?(desert?['#4985ae','#91c4de','#ffdb9a']:['#3874a3','#8ac6da','#f5dba7']):['#0a1632','#164369','#5595a8'];
  for(let y=0;y<H;y+=3){
    const ratio=Math.min(.999,y/(H*.66))*2, a=Math.floor(ratio), b=ratio-a;
    const values=[1,3,5].map(p=>round(parseInt(colors[a].slice(p,p+2),16)*(1-b)+parseInt(colors[a+1].slice(p,p+2),16)*b));
    fill(0,y,W,3,'rgb('+values.join(',')+')');
  }
  if(!day&&!rain&&!dusk)for(let i=0;i<W/3;i++){
    const x=random(W),y=random(H*.48);
    fill(x,y,1,1,i%3?'#8cbccf':'#daf0fb');
    if(i%16===0){fill(x-1,y,3,1,'#a0d8ec');fill(x,y-1,1,3,'#a0d8ec');}
  }
  const sunX=round(W*(desert?.42:.82)),sunY=round(H*(dusk?.31:.2));
  if(!rain){
    glow(sunX,sunY,44,day||dusk?'#fff4aa':'#81dffc99');
    circle(sunX,sunY,day?13:10,day||dusk?'#fff9d4':'#daffff');
    if(!day&&!dusk){
      circle(sunX-4,sunY+4,2,'#bce6ec');circle(sunX+2,sunY-4,2,'#bce6ec');
      circle(sunX+6,sunY+1,1,'#bce6ec');
    }
  }
  for(let i=0;i<W/6;i++){
    const x=random(W),y=random(H*.47),w=6+random(38);
    fill(x,y,w,1+random(3),rain?'#101b3444':'#b2e8fb1f');
    fill(x+6,y-2,w/2,2,'#afcce41c');
  }
}
function pine(x,y,size,shade){
  fill(x-1,y-size,2,size,shade);
  for(let i=0;i<4;i++)roof(x,y-size*.44+i*size*.14,size*(.25+.09*i),size*.49,shade,shade);
}
function ridges(){
  for(let i=0;i<3;i++){
    const color=desert&&day?['#e1ae7c','#c28257','#93553f'][i]:day?['#79aab7','#508398','#3d6576'][i]:['#295372','#203c56','#122f44'][i];
    for(let x=0;x<W;x++){
      const phase=x/W*9+i*4;
      const y=H*(.42+i*.063+.062*Math.sin(phase)+.037*Math.sin(phase*2.2)+.013*Math.cos(phase*10)
        -(mountain?.22:0))+random(3);
      fill(x,y,1,H-y,color);
      if(i===0&&mountain&&y<H*.19)fill(x,y,1,Math.abs(H*.19-y),'#dbecf2');
      if((forest||!desert&&i===2)&&x%5===0)pine(x,y+9,random(forest?26:9)+5,color);
    }
  }
}
function windowAt(x,y,w,h,lit=true){
  fill(x-1,y-1,w+2,h+2,'#161d2b');
  if (!lit)return;
  fill(x,y,w,h,'#ec8843');fill(x,y,w,h-1,'#ffd285');
  if(w>=4)fill(x+1,y,1,h,'#623533');
  if(h>=6)fill(x,y+2,w,1,'#623533');
  if(random(3)===0)glint.push([round(x),round(y)]);
}
function home(x,y,w,h,far=false){
  const body=desert&&day?['#b26138','#df9758','#ac5e40']:day?['#694640','#b98b66','#966b54']:['#19273a','#354357','#273143'];
  const bright=desert&&day?'#ffdd8a':day?'#d3b084':'#527188';
  fill(x,y-h,w,h,body[1]);fill(x+w*.52,y-h,w*.48,h,body[0]);
  for(let r=0;r<h;r+=5)fill(x+random(w-3),y-h+r,2,1,body[2]);
  fill(x,y-h,1,h,bright);
  if(desert){
    fill(x-1,y-h-2,w+2,3,body[2]);fill(x-1,y-h-2,w+2,1,bright);
    for(let r=0;r<w;r+=5)fill(x+r,y-h-5,3,3,body[1]);
    if(w>16&&random(6)===1){ fill(x+4,y-h-13,1,11,body[0]); flags.push([x+4,y-h-13]); }
  }else{
    const rh=round(w*(.45+random(30)/100));
    fill(x+w-5,y-h-rh+4,3,rh,body[0]);
    roof(x+w/2,y-h+1,w+4,rh,day?'#713d35':'#101c2e',day?'#d7824f':'#385675');
    fill(x-2,y-h+1,w+4,2,body[0]);
  }
  const step=far?5:8;
  for(let wy=y-6;wy>y-h+2;wy-=step+2){
    for(let wx=x+2;wx<x+w-3;wx+=step){
      windowAt(wx,wy,far?1:3,far?2:4,random(day?6:4)!==0&&!day||day&&random(6)===0);
    }
    if(!far)fill(x,wy-2,w,1,body[0]);
  }
}
function tower(x,y,lighthouse=false){
  const h=Math.min(y-27,round(H*.55)),top=y-h;
  const pale=day?'#ffd193':'#749aaa',dark=day?'#593530':'#142237',mid=day?'#ca8251':'#365267';
  for(let i=0;i<h;i++){
    const r=8+Math.floor(i/15);
    fill(x-r,top+i,2*r+1,1,mid);fill(x-r,top+i,3,1,pale);
    fill(x+3,top+i,r-2,1,dark);
    if(i%4===0)fill(x-r+3,top+i,2*r-4,1,'#1016286b');
    else fill(x-r+random(2*r),top+i,2,1,'#ffffff25');
  }
  for(let j=0;j<3;j++)fill(x-13,top+12+j*13,27,2,dark);
  for(const offset of [-10,8]){
    fill(x+offset,top,3,h,dark);
    fill(x+offset,top,1,h,pale);
  }
  fill(x-11,top-2,23,3,dark);
  if(lighthouse){
    fill(x-8,top-10,17,9,'#ffec99');
    for(let j=-8;j<10;j+=4)fill(x+j,top-11,1,10,dark);
    roof(x,top-10,24,9,dark,pale);
    lamps.push([x,top-5,20]);
  }else{
    roof(x,top,24,20,dark,pale);
    fill(x,top-25,1,8,pale);
    for(const u of [-11,10]){
      fill(x+u-1,top-5,3,11,dark);roof(x+u,top-5,5,8,dark,pale);
    }
    for(const u of [-5,1])windowAt(x+u,top+3,4,8);
    circle(x,top+20,5,dark);circle(x,top+20,4,'#f8c271');
    stroke(x,top+20,x-2,top+17,dark);stroke(x,top+20,x+3,top+19,dark);
    lamps.push([x,top+5,18]);
  }
  for(let j=31;j<h-5;j+=12)windowAt(x-2,top+j,3,6);
  return top;
}
function temple(x,y){
  const lit=day?'#ffe4a1':'#9394a1',wall=day?'#d9964c':'#525065',shade=day?'#8f492e':'#312f4b';
  for(let r=0;r<6;r++){
    fill(x-53+r*6,y-r*5-5,106-12*r,6,shade);fill(x-53+r*6,y-r*5-5,106-12*r,2,lit);
    fill(x-52+r*6,y-r*5-3,75-9*r,2,wall);
    fill(x-9,y-r*5-5,18,5,'#a15a3b');
  }
  for(let r=0;r<13;r++)fill(x-9,y-r*2-1,18,1,lit);
  fill(x-20,y-52,40,23,shade);fill(x-5,y-47,10,18,'#391f28');
  for(let j=-18;j<=18;j+=9)if(j){
    fill(x+j-2,y-52,5,23,wall);fill(x+j-2,y-52,2,23,lit);
    fill(x+j-3,y-51,7,2,lit);fill(x+j-3,y-32,7,3,wall);
  }
  fill(x-24,y-56,48,5,wall);fill(x-24,y-56,48,1,lit);
  roof(x,y-55,50,12,shade,lit);
  circle(x,y-60,10,'#6a3925');circle(x,y-60,9,'#fec15f');circle(x,y-60,7,'#b3662c');
  circle(x,y-60,5,'#ffe187');glow(x,y-60,17,'#ffd43d87');
  for(const side of [-1,1]){
    fill(x+side*34,y-53,2,43,shade);flags.push([x+side*34,y-53]);
  }
}
function lantern(x,y){
  fill(x-1,y,3,G-y,'#221e29');fill(x-1,y,1,G-y,'#845535');
  fill(x-3,y-5,7,9,'#412629');fill(x-2,y-4,5,7,'#ed772b');fill(x-1,y-3,3,5,'#fff49d');
  roof(x,y-5,9,4,'#171e2c','#614438');lamps.push([x,y-1,21]);
}
function vault(){
  for(let x=-10;x<W+80;x+=71){
    fill(x-6,-5,15,G+5,'#161826');fill(x-6,0,3,G,'#44303a');
    for(let row=0;row<34;row++){
      const margin=Math.max(0,round(28-Math.sqrt(28*28-(Math.min(28,34-row))**2)));
      fill(x+8,row,margin,1,'#161826');fill(x+64-margin,row,margin,1,'#161826');
      fill(x+8+margin,row,1,1,'#725445');
    }
    for(let y=37;y<G-5;y+=14)fill(x-6,y,15,2,'#302538');
    fill(x-11,32,25,5,'#50343b');fill(x-11,32,25,1,'#a46443');
    fill(x-11,G-9,25,9,'#31242b');
    if(x<heroX-20||x>heroX+100)lantern(x+8,G-28);
  }
}
function bell(x,y){
  fill(x-2,0,5,y,'#432d27');fill(x,0,1,y,'#eea458');
  circle(x,y+8,16,'#693c30');
  for(let i=0;i<24;i++){
    const r=16+Math.floor(i*i/68);
    fill(x-r,y+7+i,r*2,1,'#703d2e');
    fill(x-r+1,y+7+i,5,1,'#dc8d44');fill(x-r+5,y+7+i,2,1,'#f7c56b');
    fill(x+6,y+7+i,r-6,1,'#422a2c');
    if([4,14,18,21].includes(i))fill(x-r,y+7+i,2*r,1,'#d99c50');
  }
  fill(x-25,y+30,50,3,'#f8b657');fill(x-23,y+33,46,2,'#43232b');
  circle(x,y+35,4,'#a3572d');fill(x,y+39,1,G-y-39,'#714139');
}
function pier(){
  const timber=!desert&&place!=='盐灯街';
  const upper=desert&&day?'#e5a858':day?'#906456':'#4d4244';
  const shade=desert&&day?'#864334':day?'#483136':'#1a1c2b';
  fill(0,G-2,W,H-G+4,shade);
  for(let y=G-2;y<H;y+=timber?5:6){
    for(let x=-random(30);x<W;){
      const w=timber?38+random(52):12+random(20);
      fill(x,y,w-1,4,upper);fill(x,y,w-1,1,day?'#f1c781':'#a87752');
      fill(x+random(w/2),y+2,random(w/2),1,shade);x+=w;
    }
  }
  for(const x of [round(W*.08),round(W*.14),W-16]){
    const y=G-12;
    fill(x-1,y-1,15,14,shade);fill(x,y,13,12,upper);
    for(let i=1;i<12;i+=4)fill(x+i,y,1,12,shade);
    fill(x,y+2,13,2,shade);fill(x,y+9,13,2,shade);
  }
  if(!indoor){
    lantern(round(W*.33),G-24);
    if(W>344)lantern(W-30,G-23);
  }
}
// Read the simulation snapshot once. Preview and older saves retain their original weather.
let air, drops=[], pools=[];
function atmosphere(p){
  if(!p)return null;
  const value=(key,max=100,min=0)=>Number.isFinite(p[key])?Math.max(min,Math.min(max,p[key])):0;
  return {
    wind:value('wind',22), rain:value('rain',50), depth:value('water',32), humid:value('humidity')/100,
    cold:value('cold')/100, wet:value('wetness')/100, heat:value('heat')/100, fatigue:value('fatigue')/100,
    temp:Number.isFinite(p.temperature)?value('temperature',55,-40):18,
    shelter:!indoor&&!!p.sheltered,
  };
}
function covered(x,y){
  return air.shelter&&x>=heroX-26&&x<=heroX+28&&y>=G-51;
}
function awning(){
  // A local windbreak. The open district behind it keeps its own rain and water.
  const left=heroX-26, top=G-51;
  for(const x of [left+4,left+47]){
    fill(x,top+1,3,48,'#241f2a');fill(x+1,top+1,1,48,'#86533a');
    stroke(x+1,top+11,x>heroX?x-7:x+9,top+3,'#332433');
    fill(x-1,G-4,5,4,'#271f2a');
  }
  fill(left+4,top+2,46,48,'#130f2a37');
  fill(left+2,top+1,50,3,'#251e2b');
  for(let i=0;i<9;i++){
    const x=left+i*6;
    fill(x,top,6,4,i%2?'#864237':'#b47847');
    fill(x,top,6,1,i%2?'#d07044':'#ecc376');
    fill(x+1,top+4,4,1,i%2?'#783329':'#bd8250');
  }
  for(let i=0;i<3;i++)fill(left+3+i*3,top-1-i,48-i*6,1,i===2?'#e6a456':'#503037');
}
function puddles(f){
  if(!air.depth||indoor)return;
  const depth=1-Math.exp(-air.depth/5);
  const reach=world.terrain==='高处' ? .22:1;
  const size=depth*reach;
  const lamp=round(W*.33);
  const shine=rain?'#8fabb4':day?'#aeecf4':'#77bad7';
  // Stable shallow basins. More water widens each pool around its original centre.
  ctx.save();
  ctx.globalAlpha=.32+.64*size;
  for(const [x,y,i] of pools){
    if(covered(x,y))continue;
    const r=round((8+i%8)*size)+1;
    const hot=Math.abs(x-lamp)<14||W>344&&Math.abs(x-(W-30))<13;
    f(x-r,y,r*2,1,'#112b43dc');
    f(x-r*.76,y+1,r*1.5,1,day?'#538598af':'#32546fce');
    if(r>5){
      f(x-r*.55,y-1,r,1,'#325570bd');
      f(x-r*.88,y+2,r*1.15,1,'#0b1d32a3');
    }
    const ripple=Math.sin(t*(1+air.wind*.14)+i);
    f(x+round(ripple*r*.34)-r*.4,y,r*.84,1,hot?'#ffbe58':shine);
    if(r>7)f(x-r*.2,y+1,r*.45,1,hot?'#ffeead':'#caebefaa');
  }
  ctx.restore();
}
function rainfall(f){
  const wind=air.wind;
  const density=Math.min(1,Math.sqrt(air.rain/24));
  const lean=round(Math.min(9,wind*.62));
  const len=4+round(density*4);
  for(let i=0;i<W*density*(indoor ? .43:.75);i++){
    const [dx,dy]=drops[i];
    const x=round(((dx-t*(wind*14+1))%W+W)%W);
    const y=round((dy+t*(124+77*density+(i%4)*22))%(H+15)-10);
    if(indoor){
      // Only the view through the vaulted openings carries rain into this layer.
      const offset=(x+10)%71;
      if(offset<10+lean||offset>60||y<28||y+len>=shore)continue;
      if(place==='旧钟楼'&&!desert&&Math.abs(x-W*.686)<28)continue;
    }
    if(covered(x,y+len+2))continue;
    stroke(x,y,x-lean,y+len,indoor?'#b0d9ed38':i%3?'#bedef452':'#d3f1ff75',ctx);
    if(y>=G&&y<G+5)f(x-lean-1,y,3,1,'#e0f2ff88');
  }
  if(indoor)return;
  for(let i=0;i<W*density*.066;i++){
    const x=round((i*67.2)%W), y=G+2+round((i*37.7)%(H-G-3));
    if(covered(x,y))continue;
    const phase=(t*2.55+i*.324)%1;
    if(phase<.25)f(x,y-1,1,1,'#ddfaffaa');
    const r=1+round(phase*(air.depth>=6?4:2));
    f(x-r,y,2,1,'#bde1ec79');f(x+r,y,1,1,'#d9fbf899');
  }
}
function exposure(f){
  if(subject.hero?.hp===0||subject.defeated||t-engagedAt<1.2&&subject.combat)return;
  // Character feet anchor the effects. Never repaint a sprite or the UI.
  if(air.wet>.32){
    const drop=(t*(.32+.53*air.wet)+.47)%1;
    if(drop<.36)f(heroX-10,G-9+drop*24,1,2,'#9fe2f2c2');
    else if(drop<.48)f(heroX-11,G,3,1,'#aae1ec9d');
  }
  const chill=Math.min(1,Math.max(0,(12-air.temp)/11)+air.cold*.54);
  if(!indoor&&air.temp<14&&chill>.12){
    const phase=(t*(.31+air.fatigue*.22)+.09)%1;
    if(phase>.52)return;
    ctx.save();
    for(let i=0;i<5;i++){
      const k=(phase-i*.032)*2.8;
      if(k<0||k>1)continue;
      ctx.globalAlpha=chill*(.45+air.humid*.38)*(1-k);
      const x=heroX+8+Math.sin(k*2)*8-air.wind*k*.25;
      const y=G-24-k*7+i%3;
      f(x,y,1+k*6,1+k*2,'#e5f8ff');
    }
    ctx.restore();
  }
}
let beam;
function rebuild(){
  const w=subject.world||{},d=subject.scene;
  world=w;place=w.district||d.district;
  const hour=(w.minutes??1200)/60;
  day=hour>=7&&hour<17;dusk=hour>=5&&hour<7||hour>=17&&hour<19;
  desert=w.climate==='沙漠边城';forest=w.climate==='密林';mountain=w.climate==='山地';
  indoor=w.outdoors===false;
  air=atmosphere(w.physics);
  rain=Number.isFinite(w.physics?.rain)?air.rain>0:w.weather==='暴雨';
  seed=4071+place.length;flags=[];glint=[];lamps=[];beam=null;
  G=round(H*.84);shore=round(H*.62);
  heroX=Math.min(round(W*.54),W-110);
  sea=!desert&&!forest&&!mountain;
  sky();ridges();
  if(!forest&&!mountain){
    for(let i=0;i<2;i++){
      for(let x=-5;x<W;x+=10+random(9)){
        if(sea&&place==='守雾灯塔' && x>W*.23 && x<W*.58)continue;
        const bay=sea&&place==='沉钟码头'&&x>W*.32&&x<W*.47;
        if(bay&&i===1)continue;
        const h=bay?4+random(6):7+random(12)+round(5*Math.sin(x*.043))+(random(7)===0?9:0);
        home(x,shore-9+i*9,9+random(14),h,true);
      }
    }
  }
  if(desert)temple(round(W*.715),shore+3);
  else if(place==='守雾灯塔'){
    const x=round(W*.67),top=tower(x,shore,true);
    beam=[x,top-6];
  }else if(!indoor && place!=='旧钟楼'){
    tower(round(W*.68),shore);
  }
  if(sea){
    for(let y=shore;y<=G;y++)fill(0,y,W,1,day?'#347890':y<shore+5?'#214b60':'#12334e');
    for(let i=0;i<W*.7;i++)fill(random(W),shore+random(G-shore),1+random(6),1,'#0a1a344d');
  }else{
    fill(0,shore+1,W,G-shore,desert?(day?'#d98848':'#554052'):day?'#355344':'#1b2934');
    for(let i=0;i<W;i++)fill(random(W),shore+random(G-shore),random(8),1,'#060b2244');
  }
  if(place==='盐灯街'&&!indoor){
    for(const x of [0,round(W*.14),round(W*.85)]) {
      home(x,G-2,round(W*.15),round(H*.48));
      for(let i=0;i<W*.15;i+=7)fill(x+i,G-35,7,5,i%2?'#ab402e':'#e6a854');
      for(let j=1;j<5;j++){
        const k=x+j*9;fill(k,G-32,1,9,'#7f4232');circle(k,G-23,3,'#ffb445');lamps.push([k,G-23,13]);
      }
      fill(x,G-13,W*.15,12,'#51242a');
    }
  }
  if(indoor||place==='旧钟楼'&&!desert){
    vault();if(place==='旧钟楼'&&!desert)bell(round(W*.686),round(H*.17));
    sea=false;
  }
  if(!indoor&&sea&&place==='沉钟码头'){
    home(-17,G,56,63);home(34,G,37,39);
    fill(0,G-19,round(W*.25),2,'#241f2c');
    for(let i=0;i<W*.25;i+=21)fill(i,G-24,3,24,'#2a242b');
  }
  if(forest||mountain)for(let i=0;i<9;i++)pine(i%2?random(W*.3):W-random(W*.18),G,25+random(H*.55),'#12252d');
  pier();
  if(air?.shelter)awning();
  if(air){
    seed=6031+place.length;
    drops=Array.from({length:Math.ceil(W*.75)},()=>[random(W),random(H+15)]);
    pools=Array.from({length:Math.ceil(W/16)},(_,i)=>[
      i===0?round(W*.33):i===1?round(W*.82):random(W),G+3+random(H-G-5),i,
    ]);
  }
  if(w.illumination==='黑暗')fill(0,0,W,H,'#06072265');
}
function animate(){
  ctx.drawImage(base,0,0);
  const f=(x,y,w,h,color)=>fill(x,y,w,h,color,ctx);
  const breeze=air?Math.min(2.25,air.wind/4):1;
  for(const [x,y] of glint)if(Math.sin(x*y+t*3)>.5)f(x,y,1,2,'#fff7c9');
  if(sea){
    for(let i=0;i<W*.68;i++){
      const x=round((i*211.43+Math.sin(t*(.55+.45*breeze)+i)*(1+3*breeze))%W),y=shore+2+(i*73%Math.max(1,G-shore-5));
      const reflect=Math.abs(x-W*.82)<10+Math.sin(i)*7;
      f(x,y,1+(i%5),1,reflect?'#c4ecedbb':(x%61<5?'#f4ae6288':'#60a5bb66'));
    }
    if(place==='沉钟码头'||place==='守雾灯塔'){
      const bx=round(W*.405+Math.cos(t)*(1+breeze)),by=shore+7+round(Math.sin(t*(1.2+.7*breeze))*(.6+.4*breeze));
      for(let i=0;i<5;i++)f(bx-14+i,by+i,29-i*2,1,i===0?'#af7449':'#151d2b');
      f(bx-1,by-20,1,20,'#292735');
      for(let i=0;i<15;i++)f(bx+1,by-17+i,Math.floor(i*.6),1,'#988877');
      f(bx-6,by-2,2,2,'#ffdd84');
    }
  }
  if(beam){
    const [x,y]=beam;
    const dx=round(W*Math.cos(t*.58));
    for(let i=1;i<Math.abs(dx);i++){
      const radius=1+Math.floor(i/10);
      f(x+Math.sign(dx)*i,y-radius,1,radius*2,'rgba(255,213,120,'+(.37*(1-i/Math.abs(dx)))+')');
    }
  }
  for(const [x,y] of flags){
    const reach=air?11+round(Math.min(1,breeze)*8):19;
    for(let i=0;i<reach;i++){
      const wave=Math.sin(t*(1.5+2.5*breeze)-i*.42)*(.5+1.5*breeze);
      f(x+i,y+wave+Math.max(0,1-breeze)*i*.4,1,7-i%3,i%3?'#b33126':'#ce5129');
    }
  }
  if(world.weather==='浓雾'||rain||air?.humid>.96&&!indoor){
    for(let i=0;i<12;i++){
      const x=((t*(i%4+1)*(air?-1-2*breeze:3)+i*153)%(W+167)+W+167)%(W+167)-167,y=shore-14+i%6*6;
      f(x,y,127,4,'#8fbbc325');f(x+31,y-2,102,2,'#a4c8d025');
    }
  }
  if(air&&!indoor&&day&&air.temp>=30&&!rain){
    for(let i=0;i<12;i++){
      const x=i*97.51%W+Math.sin(t*1.6+i)*4;
      const y=shore+4+i*13%(G-shore-6)+Math.sin(t*2+i)*1.5;
      if(!covered(x,y))f(x,y,5+i%6+air.heat*4,1,'#ffedb34a');
    }
  }
  for(const [x,y,r] of lamps){
    glow(x,y,r+Math.ceil(2*Math.sin(9*t+x)),'#ff8c21ad',ctx);
    f(x,y,1,2,'#fff2b0');
  }
  if(air){
    puddles(f);
    if(rain)rainfall(f);
  }
  drawActors(ctx,{time:t,x:heroX,ground:G,combat:subject.combat,hero:subject.hero,world,
    equipment:subject.equipment,outcome:subject.history?.at(-1)?.outcome,engagedAt});
  if(air)exposure(f);
  if(rain&&!indoor&&!air){
    for(let i=0;i<W*.62;i++){
      const x=round((W*20+i*47.123-t*53%(W*2))%W), y=round((i*103+t*(189+(i%4)*27))%(H+20)-10);
      stroke(x,y,x-2,y+7,'#badef067',ctx);
      if(y>=G&&y<G+5)f(x,y,4,1,'#e0f2ff88');
    }
  }else if(!indoor&&!rain){
    for(let i=0;i<28;i++){
      const x=((i*147+t*(air?-8*breeze:8))%W+W)%W,y=G-(t*10+i*13)%H;
      if(air&&covered(x,y))continue;
      f(x+Math.sin(t+i)*4,y,1,1,desert?'#ffe693aa':'#ffc76288');
    }
  }
}
function resize(){
  const bounds=canvas.parentElement.getBoundingClientRect();
  if(!bounds.height)return;
  const ratio=bounds.width/bounds.height;
  H=Math.max(110,Math.min(166,Math.round(520/ratio)));W=Math.max(240,round(H*ratio));
  canvas.width=base.width=W;canvas.height=base.height=H;
  ctx.imageSmoothingEnabled=c.imageSmoothingEnabled=false;
  rebuild();animate();
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function frame(ms){
  requestAnimationFrame(frame);
  if(document.hidden||ms-lastFrame<50)return;
  t=ms/1000;lastFrame=ms;
  if(!reduced.matches)animate();
  if(panorama?.isConnected)panorama.getContext('2d').drawImage(canvas,0,0,panorama.width,panorama.height);
  else panorama=null;
}
export function paintScene(state){
  const first=!subject;
  subject=state;
  if(!first&&previous!==state.revision)engagedAt=t;
  previous=state.revision;
  if(first){
    const parent=document.querySelector('.scene');
    parent.prepend(canvas);
    new ResizeObserver(resize).observe(parent);
    requestAnimationFrame(frame);
  }
  resize();
}
export function mountPanorama(node){
  panorama=document.createElement('canvas');
  panorama.width=W;panorama.height=H;
  panorama.style.cssText='width:100%;height:100%;image-rendering:pixelated;display:block';
  node.replaceChildren(panorama);
}
