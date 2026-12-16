// Only locally registered sprite indices can become CSS. Never interpret
// a model-provided string as a path, a selector or an image URL.
import { animatePortrait, prunePortraits } from './portrait-motion.js';
import { residents } from './prologues.js';
const heroNames=['巡林人','日轮祭司','银发学者','重甲守卫','琴师','森语者','石匠','旅人','星裔'];
const pos=(index,n)=>((index+.5)*1.04-.5)/(1.04*n-1)*100+'%';

// Shared 16-bit palette. Ramps separate warm reflected light on faces and cloth
// from the cooler blue-black outlines, with reserved bright colours for jewels.
const ramps=[
  '0c101d 13162b 20223a 31304b 474562 666584 8e91a9 bfc4ce e2e5dc fff8df',
  '1c1120 301526 472033 613046 88415b ad5570 da7381 e8a0a6 f6c8be',
  '2f1921 442029 602d2c 7b3c32 99503c b86544 d87c4e ef995c ffbf7e ffdea4',
  '833d3f a45346 c96b56 df8362 f09f77 f6b789 f7cd9d ffdfb9',
  '491829 731d32 a32a39 d23e36 f06736 f88a42 f5b042 feda77 fff1ab',
  '342032 593234 805035 a56e3d c88d46 e7b35d f7d98b f6eabe',
  '181e34 1e3146 284965 346287 4884a3 70aac2 a8d1d1 def5ea',
  '1b1540 2b2756 343977 46569b 6477c8 8c99e0 c5cffa',
  '2d1a42 44265c 673974 915598 b67aba d99dd1 e9bed9',
  '0a1a24 0d2d35 134444 1f6261 31837b 53aea3 79dcc1 bef9df',
  '122423 213d2b 34563a 4e7643 73a051 9bc665 d4e88c',
];
const palette=ramps.flatMap(row=>row.split(' ').map(hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))));
const luminance=(r,g,b)=>(r*3+g*6+b)/10;
const inset=.018;
// Pupil centres in each original 418-unit tile. An iris can otherwise vanish
// between two sample columns. The surrounding brow and gaze stay in place.
const gaze=[
  [149,151,215,137,'#efa63d'], [193,122,266,128,'#ba7749'], [219,129,288,138,'#b777df'],
  [235,115,307,129,'#c77843'], [220,126,283,144,'#aa9b50'], [244,112,311,129,'#5abc62'],
  [210,122,287,136,'#6699d7'], [228,143,304,159,'#b46538'], [230,143,301,161,'#55e2dc'],
];
function eyeLight(ctx,index,n){
  const [lx,ly,rx,ry,iris]=gaze[index];
  const pixel=pos=>Math.floor(n*(pos/418-inset)/(1-2*inset));
  for(const [cx,cy,side] of [[lx,ly,-1],[rx,ry,1]]){
    const x=pixel(cx),y=pixel(cy);
    const near=(index===0?side===1:side===-1);
    ctx.fillStyle=index===8?'#0c1028':'#24131c';
    if(n>40)ctx.fillRect(x-1,y-1,near?4:3,1);
    ctx.fillRect(x,y,1,1);
    ctx.fillStyle=iris;
    ctx.fillRect(x+(index===0?1:-1),y,1,1);
    if(n>40){
      ctx.fillStyle=near?'#ffe1b2':'#c48c70';
      ctx.fillRect(x+(index===0?-1:1),y,1,1);
    }
  }
}

// Quantize one display tile. A cross-kernel reinforces the ink line at the
// boundary of two colours. No dithering, so shadow planes stay contiguous.
export function shadePortrait(rgba,n){
  const output=new Uint8ClampedArray(rgba.length);
  const luma=new Float32Array(n*n);
  for(let i=0;i<n*n;i++){
    const p=4*i;
    luma[i]=luminance(rgba[p],rgba[p+1],rgba[p+2]);
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x, p=4*i;
    const mean=(luma[x?i-1:i]+luma[x+1<n?i+1:i]+luma[y?i-n:i]+luma[y+1<n?i+n:i])/4;
    const contrast=Math.max(-21,Math.min(21,(luma[i]-mean)*.56));
    const r=rgba[p]+contrast,g=rgba[p+1]+contrast,b=rgba[p+2]+contrast;
    let best=Infinity, chosen;
    for(const color of palette){
      const d=3*(color[0]-r)**2+5*(color[1]-g)**2+2*(color[2]-b)**2;
      if(d<best){best=d;chosen=color;}
    }
    output[p]=chosen[0];output[p+1]=chosen[1];output[p+2]=chosen[2];output[p+3]=rgba[p+3];
  }
  return output;
}

const sheetColumns=new Map([['heroes',3],['locals-a',4],['locals-b',4],['strangers',3]]);
const images=new Map(),sprites=new Map(),painted=new WeakMap();
function sheetImage(sheet){
  if(!images.has(sheet)){
    const image=new Image();
    image.src=new URL('./art/'+sheet+'.png',import.meta.url).href;
    images.set(sheet,image.decode().then(()=>image));
  }
  return images.get(sheet);
}
async function sprite(sheet,index,n){
  const image=await sheetImage(sheet);
  const tile=document.createElement('canvas');
  tile.width=tile.height=n;
  const ctx=tile.getContext('2d');
  // Sample at the final pixel grid so the face is legible even in the log.
  const cols=sheetColumns.get(sheet);
  const w=image.naturalWidth/cols,h=image.naturalHeight/3;
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,(index%cols+inset)*w,(Math.floor(index/cols)+inset)*h,
    w*(1-2*inset),h*(1-2*inset),0,0,n,n);
  const pixels=ctx.getImageData(0,0,n,n);
  pixels.data.set(shadePortrait(pixels.data,n));
  ctx.putImageData(pixels,0,0);
  if(sheet==='heroes')eyeLight(ctx,index,n);
  return tile;
}
const selector='.heroIcon,.heroPortraitChip,.face.player,.speakerImage[data-sprite]';
function mountFace(el){
  const speaker=el.classList.contains('speakerImage');
  const sheet=speaker?el.dataset.sprite:'heroes';
  const index=Number(speaker?el.dataset.cell:el.closest('[data-hero-face]')?.dataset.heroFace??0);
  if(!sheetColumns.has(sheet)||!Number.isInteger(index)||index<0||index>=sheetColumns.get(sheet)*3)return;
  const n=el.matches('.portrait>.heroIcon,.heroPortraitChip')?52:el.matches('.face.player,.compactHero .heroIcon')?26:34;
  const key=sheet+'/'+index+'/'+n;
  if(painted.get(el)===key)return;
  painted.set(el,key);
  if(!sprites.has(key))sprites.set(key,sprite(sheet,index,n));
  sprites.get(key).then(tile=>{
    if(!el.isConnected||painted.get(el)!==key)return;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=n;
    canvas.setAttribute('aria-hidden','true');
    canvas.className='portraitPixels';
    canvas.getContext('2d').drawImage(tile,0,0);
    el.replaceChildren(canvas);
    if(!el.matches('.face.player'))animatePortrait(canvas,tile,sheet,index,gaze[index]);
  }).catch(()=>{ /* The existing local CSS atlas stays visible if Canvas is unavailable. */ });
}
function paintFaces(root){
  if(root.matches(selector))mountFace(root);
  for(const el of root.querySelectorAll(selector))mountFace(el);
}
// Story entries and character dialogs are generated after the initial render.
// Observe insertions only. Attribute changes and canvas drawing never retrigger it.
if(typeof document!=='undefined' && document.body && typeof MutationObserver!=='undefined'){
  const watcher=new MutationObserver(entries=>{
    if(entries.some(entry=>entry.removedNodes.length))prunePortraits();
    for(const entry of entries)for(const el of entry.addedNodes){
      if(el.nodeType===1&&el.tagName!=='CANVAS')paintFaces(el);
    }
  });
  watcher.observe(document.body,{childList:true,subtree:true});
}

export function heroIndex(hero){
  if(Number.isInteger(hero?.portrait)&&hero.portrait>=0&&hero.portrait<9)return hero.portrait;
  if(/矮人/.test(hero?.ancestry))return 6;
  if(/牧师|祭司/.test(hero?.role))return 1;
  if(/法师|术士/.test(hero?.role))return 2;
  if(/战士|骑士/.test(hero?.role))return 3;
  if(/吟游|乐师/.test(hero?.role))return 4;
  return 0;
}
export function paintHero(root,id){
  if(!Number.isInteger(id)||id<0||id>=9)id=0;
  root.style.setProperty('--hx',pos(id%3,3));
  root.style.setProperty('--hy',pos(Math.floor(id/3),3));
  if(root.dataset&&root.matches&&root.dataset.heroFace!==String(id)){
    root.dataset.heroFace=String(id);
    paintFaces(root);
  }
}
export function mountPortraits(hero,cue){
  const host=document.querySelector('#guide .g-sign'),root=document.getElementById('guide');
  let id=heroIndex(hero);
  host.querySelector('h3').insertAdjacentHTML('afterend','<div class="headshots" role="group" aria-label="选择角色头像">'+
    heroNames.map((name,i)=>'<button type="button" class="heroIcon" data-portrait="'+i+'" title="'+name+' · 仅改变外观" aria-label="'+name+'"></button>').join('')+'</div>');
  const buttons=[...host.querySelectorAll('[data-portrait]')];
  function select(index){
    id=index;root.dataset.portrait=index;paintHero(root,id);
    for(const [i,button] of buttons.entries())button.setAttribute('aria-pressed',String(i===id));
  }
  buttons.forEach((button,i)=>{
    paintHero(button,i);
    button.addEventListener('click',()=>select(i));
  });
  select(id);
}
function variation(name,count){
  let hash=11;for(const c of name)hash=(Math.imul(hash,31)+c.codePointAt(0))>>>0;
  return hash%count;
}
export function portraitFor(speaker='',contact=''){
  const name=String(speaker||'陌生人').trim();
  const hidden=i=>({sheet:'strangers',index:i,cols:3});
  if(/面具|假面|覆面/.test(name))return hidden(4);
  if(/轻纱|面纱|帷帽|纱巾/.test(name))return hidden(5);
  if(/蒙面|遮面|蒙脸|遮脸|蒙着/.test(name))return hidden(3);
  if(/陌生|无名|不明|未知|不详|看不清|神秘|黑影|兜帽|低语|声音/.test(name))return hidden(variation(name,3));
  if(/幽灵|亡魂|幽魂|潮影|雾灵|影魔/.test(name))return hidden(8);
  const index=residents.findIndex((entry)=>{
    const [who,role]=entry.split(/[（）]/);
    return name.includes(who)||(entry===contact&&name===role);
  });
  if(index!==-1)return {sheet:index<12?'locals-a':'locals-b',index:index%12,cols:4};
  return hidden(/水手|渔民|船员|港工/.test(name)?6:/商贩|行人|路人|伙计/.test(name)?7:[0,1,2,6,7][variation(name,5)]);
}
export function speakerImage(name,contact){
  const {sheet,index,cols}=portraitFor(name,contact);
  return '<span aria-hidden="true" class="speakerImage '+sheet+'" data-sprite="'+sheet+'" data-cell="'+index+'" style="background-position:'+
    pos(index%cols,cols)+' '+pos(Math.floor(index/cols),3)+'"></span>';
}
