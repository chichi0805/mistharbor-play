// Coordinates measured on the 34-pixel resident tiles after quantisation.
// Eyelids have independent slopes. A masked figure has no face landmarks.
const residents=[
  [16,11,23,11],[17,10,23,11],[16,10,22,11],[16,10,21,11],
  [16,10,23,10],[17,9,23,10],[17,8,22,9],[18,8,24,9],
  [18,8,24,9],[17,8,23,8],[16,6,21,7],[15,8,21,8],
  [17,11,24,11],[18,10,23,11],[16,9,23,9],[18,9,24,10],
  [17,9,23,10],[14,8,21,8],[16,10,22,10],[13,10,19,10],
  [16,8,22,8],[18,11,24,12],[13,10,19,10],[18,9,23,10],
];
const dusk='#261726';
export function portraitEyes(sheet,index,n,gaze){
  if(sheet==='heroes'){
    const pixel=v=>Math.floor(n*(v/418-.018)/.964);
    const [l,y,r,b,iris]=gaze;
    return {points:[[pixel(l),pixel(y)],[pixel(r),pixel(b)]],iris,sign:index===0?-1:1};
  }
  if(sheet!=='locals-a'&&sheet!=='locals-b')return null;
  const [l,y,r,b]=residents[index+(sheet==='locals-a'?0:12)];
  return {points:[[l,y],[r,b]],sign:1};
}

// 10 drawings per second, with irregular spacing and occasional double blinks.
export function portraitPose(ms,seed){
  const frame=(Math.floor(ms/100)+seed*23)%137;
  const lid=[13,61,115,118].some(f=>f===frame)?2:[12,14,60,62,114,116,119].includes(frame)?1:0;
  return {lid,glance:frame>=38&&frame<52||frame>=88&&frame<98,breath:frame%46>=22&&frame%46<=37,
    mote:Math.floor(frame/3)%15};
}

export function paintPose(ctx,tile,eyes,pose,seed){
  const n=tile.width;
  ctx.drawImage(tile,0,0);
  const block=(color,x,y,w=1,h=1)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  if(eyes){
    // A raised collar meets the lower jaw during inhalation. Leave the head
    // and background registered to the card throughout the animation.
    if(pose.breath){
      const y=Math.floor(.78*n),x=Math.floor(.13*n),w=n-2*x;
      ctx.drawImage(tile,x,y,w,n-y,x,y-1,w,n-y);
    }
    if(pose.lid||pose.glance)for(const [x,y] of eyes.points){
      const skin=ctx.getImageData(x,y+2,1,1).data;
      const tone='rgb('+skin[0]+','+skin[1]+','+skin[2]+')';
      const wide=n>=48;
      const edge=x-(wide?2:1),length=wide?5:3;
      if(pose.lid){
        block(tone,edge,y-1,length,2);
        block('#632f2aaa',edge,y-1,length);
        block(dusk,edge,y+pose.lid-1,length);
        if(pose.lid===2)block(dusk,edge+length-1,y);
      }else{
        block('#ffdbac',x-eyes.sign,y);
        block(eyes.iris??'#935038',x,y);
        block(dusk,x+eyes.sign,y);
        if(wide)block(dusk,x-1,y-1,4);
      }
    }
  }
  // A firefly glides across the edge of the card. Silhouettes retain their
  // opaque veil, including in the frame immediately after a full blink.
  const step=pose.mote;
  if(step<12){
    const x=(seed%2?1:0)*(n-1)+(seed%2?-1:1)*(Math.floor(n*.13)+Math.round(Math.sin(step*.6)*2));
    const y=Math.floor(n*.76-step*n*.047);
    block('#ffb84748',x-1,y,3);block('#ffcd773a',x,y-1,1,3);
    block(step>2&&step<9?'#fff4bb':'#f9c672aa',x,y);
    if(step===5){block('#ffe6a4',x,y-1);block('#ffe6a4',x,y+1);}
  }
}

// One visibility-driven clock, shared by all connected portraits.
const frames=new Map();
let observer,reduced,timer;
function paint(){
  for(const [canvas,record] of frames){
    if(!record.visible)continue;
    const {ctx,tile,eyes,seed}=record;
    paintPose(ctx,tile,eyes,portraitPose(performance.now(),seed),seed);
  }
}
function sync(){
  const stop=document.hidden||reduced.matches||![...frames.values()].some(f=>f.visible);
  if(stop){
    clearInterval(timer);timer=undefined;
    if(reduced.matches)for(const {ctx,tile} of frames.values())ctx.drawImage(tile,0,0);
  }else if(timer===undefined){paint();timer=setInterval(paint,100);}
}
export function prunePortraits(){
  if(!frames.size)return;
  for(const canvas of frames.keys())if(!canvas.isConnected){
    observer.unobserve(canvas);
    frames.delete(canvas);
  }
  sync();
}
export function animatePortrait(canvas,tile,sheet,index,gaze){
  if(typeof IntersectionObserver!=='function'||typeof matchMedia!=='function')return;
  if(!observer){
    reduced=matchMedia('(prefers-reduced-motion: reduce)');
    reduced.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    observer=new IntersectionObserver(entries=>{
      for(const e of entries){
        const record=frames.get(e.target);
        if(record)record.visible=e.isIntersecting;
      }
      sync();
    });
  }
  frames.set(canvas,{ctx:canvas.getContext('2d'),tile,eyes:portraitEyes(sheet,index,tile.width,gaze),
    visible:false,seed:index+(sheet==='heroes'?0:sheet==='locals-a'?11:25)});
  observer.observe(canvas);
}
