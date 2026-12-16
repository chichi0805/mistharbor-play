import {icon} from './icons.js';
import {mapPoint,mapWorld} from './atlas.js';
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
  const inform=setupFullscreen();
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
    hide.setAttribute('aria-expanded',String(!prefs.folded));
    hide.parentElement.hidden=prefs.folded;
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
  // Only the artwork and the explicit eye accept the gesture. Never intercept
  // text selection, a second combat click, or input/IME events.
  const scene=find('.scene');
  function toggleTools(){
    update({folded:!prefs.folded});
    inform(prefs.folded?'双击场景或按 F2，可唤回顶栏和工具。':'');
  }
  function target(event){
    const control=event.target.closest('button,a,input,textarea,[contenteditable]');
    return !control||control===hide;
  }
  let tap,down,lastTouch=-Infinity;
  scene.addEventListener('dblclick',event=>{
    if(event.button===0&&target(event)&&performance.now()-lastTouch>700)toggleTools();
  });
  scene.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse')return;
    down=event.isPrimary&&target(event)?event:null;
    if(!down)tap=null;
  });
  scene.addEventListener('pointercancel',()=>{tap=down=null;});
  scene.addEventListener('pointerup',event=>{
    if(event.pointerType==='mouse')return;
    const start=down,now=performance.now();
    down=null;
    const distance=a=>Math.hypot(a.clientX-event.clientX,a.clientY-event.clientY);
    if(!start||start.pointerId!==event.pointerId||!target(event)||distance(start)>14||
        event.timeStamp-start.timeStamp>430){tap=null;return;}
    lastTouch=now;
    if(tap&&now-tap.time<410&&distance(tap)<30){
      event.preventDefault();
      tap=null;
      toggleTools();
    }else tap={time:now,clientX:event.clientX,clientY:event.clientY};
  });
  hide.addEventListener('click',event=>{
    if(event.detail===0)toggleTools();
    else if(event.detail===1)inform('双击这里或场景画面，可收起顶栏和工具。');
  });
  show.addEventListener('click',()=>{toggleTools();hide.focus({preventScroll:true});});
  document.addEventListener('keydown',event=>{
    if(event.key!=='F2'||event.repeat||event.isComposing||event.defaultPrevented||
       event.altKey||event.metaKey||event.ctrlKey||document.querySelector('dialog[open]'))return;
    event.preventDefault();
    toggleTools();
  });
  reading.addEventListener('click',()=>update({reader:!prefs.reader}));
  document.addEventListener('click',e=>{
    const size=e.target.closest('button[data-font-size]')?.dataset.fontSize;
    if(sizes.includes(size))update({size});
  });
  update();
  if(prefs.folded)inform('双击场景或按 F2，可唤回顶栏和工具。');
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
  pendingWorld=mapWorld(world);
  if(queued)return;
  queued=true;
  const paint=()=>{
    queued=false;
    const w=pendingWorld;
    const stamp=[w.climate,w.weather,w.minutes,w.day,w.season,w.district,w.explored?.join(',')].join('/');
    if(stamp===signature)return;
    const canvas=map.querySelector('canvas');
    try{
      paintAtlas(canvas.getContext('2d',{alpha:false}),w);
      signature=stamp;
      map.classList.remove('plainMap');
    }catch{canvas.width=canvas.width;signature=undefined;map.classList.add('plainMap');}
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
  return inform;
}
