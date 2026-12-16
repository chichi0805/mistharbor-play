import {icon} from './icons.js';
import {mapPoint} from './atlas.js';
import {paintAtlas} from './atlas-art.js';

const key='mistharbor.desk.v1';
const sizes=['small','regular','large'];
export function displayOptions(raw){
  let options;
  try{options=JSON.parse(raw);}catch{/* Corrupt preferences never affect the campaign. */}
  return {folded:options?.folded===true,reader:options?.reader===true,
    size:sizes.includes(options?.size)?options.size:'regular'};
}
export function setupDesk(){
  const find=selector=>document.querySelector(selector);
  const header=find('#masthead'),hide=find('#foldNav'),show=find('#unfoldNav');
  const reading=find('#readMode'),story=find('#story'),body=document.body;
  let raw;
  try{raw=localStorage.getItem(key);}catch{/* Session-only preferences. */}
  setupFullscreen();
  const prefs=displayOptions(raw);
  // Preserve a paragraph on rotation, including when the sidebar changes sides.
  // A new reply replaces the nodes and owns its own initial scroll position.
  function bookmark(){
    const top=story.getBoundingClientRect().top;
    const anchor=[...story.querySelectorAll('.voice p, .speech, .dispatch')].find(node=>node.getBoundingClientRect().bottom>top);
    if(!anchor)return null;
    return {anchor,offset:anchor.getBoundingClientRect().top-top,
      atStart:story.scrollTop<2,atEnd:story.scrollHeight-story.clientHeight-story.scrollTop<3};
  }
  function restore(mark){
    if(!mark?.anchor.isConnected)return;
    if(mark.atStart)story.scrollTop=0;
    else if(mark.atEnd)story.scrollTop=story.scrollHeight;
    else story.scrollTop+=mark.anchor.getBoundingClientRect().top-story.getBoundingClientRect().top-mark.offset;
  }
  let width=story.clientWidth,mark=null;
  story.addEventListener('scroll',()=>{
    if(width===story.clientWidth)mark=bookmark();
  },{passive:true});
  new ResizeObserver(()=>{
    if(width!==story.clientWidth){
      restore(mark);
      width=story.clientWidth;
    }
    mark=bookmark();
  }).observe(story);
  function update(change){
    const here=bookmark();
    if(change){
      Object.assign(prefs,change);
      try{localStorage.setItem(key,JSON.stringify(prefs));}catch{/* Still works for the current tab. */}
    }
    body.classList.toggle('noNav',prefs.folded);
    body.classList.toggle('reader',prefs.reader);
    body.dataset.textSize=prefs.size;
    header.hidden=prefs.folded;show.hidden=!prefs.folded;
    reading.setAttribute('aria-pressed',String(prefs.reader));
    reading.title=prefs.reader?'恢复场景高度':'收起场景，展开对话';
    reading.setAttribute('aria-label',reading.title);
    reading.querySelector('span').textContent=prefs.reader?'场景':'阅读';
    for(const b of document.querySelectorAll('[data-font-size]'))
      b.setAttribute('aria-pressed',String(b.dataset.fontSize===prefs.size));
    if(change?.folded!==undefined)document.dispatchEvent(new Event('harbor-nav-change'));
    restore(here);
    mark=bookmark();
    if(change)story.dispatchEvent(new Event('scroll'));
  }
  hide.addEventListener('click',()=>{update({folded:true});show.focus({preventScroll:true});});
  show.addEventListener('click',()=>{update({folded:false});hide.focus({preventScroll:true});});
  reading.addEventListener('click',()=>update({reader:!prefs.reader}));
  document.addEventListener('click',e=>{
    const size=e.target.closest('button[data-font-size]')?.dataset.fontSize;
    if(sizes.includes(size))update({size});
  });
  update();
  return ()=>'<div class="textControls" role="group" aria-label="剧情字号"><span>剧情字号</span>'+
    sizes.map((size,i)=>'<button data-font-size="'+size+'" aria-pressed="'+(prefs.size===size)+'">'+['紧凑','标准','大字'][i]+'</button>').join('')+'</div>';
}

// Render terrain only when its inputs change. One location pin shares the
// coordinate space of the full atlas, including its desert names.
let signature,queued,pendingWorld;
export function overview(world,playing){
  const spot=mapPoint(world);
  const map=document.querySelector('.miniAtlas'),pin=map.querySelector('.locator');
  const caption=spot?.label||'随机出生地';
  map.querySelector('strong').textContent=caption;
  const title=(playing?'当前所在':'开局预览')+' · '+caption+'，打开区域地图';
  map.title=title;map.setAttribute('aria-label',title);
  pin.hidden=!spot;
  if(spot){
    pin.style.left=spot.x/384*100+'%';
    pin.style.top=spot.y/208*100+'%';
  }
  pendingWorld=world;
  if(queued)return;
  queued=true;
  const paint=()=>{
    queued=false;
    const w=pendingWorld;
    const stamp=[w.climate,w.weather,w.minutes].join('/');
    if(stamp===signature)return;
    const canvas=map.querySelector('canvas');
    try{
      paintAtlas(canvas.getContext('2d',{alpha:false}),w);
      signature=stamp;
    }catch{map.classList.add('plainMap');}
  };
  if(!signature&&window.requestIdleCallback)window.requestIdleCallback(paint,{timeout:500});
  else requestAnimationFrame(paint);
}

// The game owns the document element. A panorama can independently put
// its own viewer on top of it. The browser is authoritative on exit.
function setupFullscreen(){
  const root=document.documentElement,body=document.body;
  const control=document.getElementById('gameScreen'),hint=document.getElementById('screenHint');
  const current=()=>document.fullscreenElement||document.webkitFullscreenElement;
  let pending=false,timer;
  function inform(text){
    clearTimeout(timer);
    hint.textContent=text;
    hint.hidden=!text;
    if(text)timer=setTimeout(()=>{hint.hidden=true;},4200);
  }
  function sync(){
    if(current()===root)body.classList.remove('windowFill');
    const fill=body.classList.contains('windowFill'),full=current()===root||fill;
    const title=fill?'退出铺满窗口':full?'退出全屏':'全屏';
    control.title=title;
    control.setAttribute('aria-label',title);
    control.setAttribute('aria-pressed',String(full));
    control.querySelector('span').textContent=title;
    control.querySelector('i').innerHTML=icon(full?'contract':'expand',18);
  }
  control.addEventListener('click',async()=>{
    if(pending)return;
    pending=true;
    inform('');
    const wasFull=!!current();
    try{
      if(body.classList.contains('windowFill'))body.classList.remove('windowFill');
      else if(wasFull)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else{
        const request=root.requestFullscreen||root.webkitRequestFullscreen;
        const allowed=document.fullscreenEnabled??document.webkitFullscreenEnabled;
        if(!request||allowed===false)throw new Error('Fullscreen unavailable');
        await request.call(root);
      }
    }catch{
      if(wasFull)inform('未能退出全屏，请按 Esc 或使用浏览器的退出操作。');
      else if(!current()){
        body.classList.add('windowFill');
        inform('浏览器未允许全屏，已铺满窗口。再点右上角可退出。');
      }
    }finally{
      pending=false;
      sync();
    }
  });
  for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,sync);
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented||event.isComposing||
       !body.classList.contains('windowFill')||document.querySelector('dialog[open]'))return;
    body.classList.remove('windowFill');
    inform('');
    sync();
  });
  sync();
}
