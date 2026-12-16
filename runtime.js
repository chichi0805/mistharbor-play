// Phaser owns the visible stage and scene lifecycles. The referee never
// reads a frame count, a tween, pointer coordinates or Phaser's random stream.
const integrity='sha384-AvQiDMZAVLda3VtAoU5MCfBz8pzXhteb2CiUJeKBmPlWzpXj1uJ96Km11+YuFNu/';
let game,harbor,chart,source,home,onFrame,requestMap,closeOnFailure;
const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export const engineReady=()=>!!game&&!!harbor?.sys?.isActive()&&!!game.canvas;
function wake(){
  if(!game?.loop)return;
  if(game.loop.started&&!game.loop.running)game.loop.wake();
}
function standby(){
  if(!motion()||!game)return;
  game.events.once('postrender',()=>{if(motion()&&game)game.loop.sleep();});
}
function release(){
  const old=game,restore=closeOnFailure;
  game=harbor=chart=closeOnFailure=requestMap=null;
  if(source)source.hidden=false;
  document.body.dataset.renderer='canvas';
  try{old?.destroy(true);}catch{/* The independent painter remains usable. */}
  document.dispatchEvent(new Event('harbor-render-fallback'));
  restore?.();
}
export function resizeStage(){
  if(!engineReady()||requestMap)return;
  try{
    const {width,height}=source;
    if(game.canvas.width!==width||game.canvas.height!==height)game.scale.resize(width,height);
    if(harbor.paint.width!==width||harbor.paint.height!==height){
      harbor.paint.setSize(width,height);
      harbor.back.setTexture('painted-world');
    }
    wake();standby();
  }catch{release();}
}
// A scaled canvas loses its drawing buffer immediately. Seed the visible
// buffer from the freshly painted frame, including when the loop is asleep.
export function primeFrame(){
  if(!engineReady()||requestMap)return;
  game.canvas.getContext('2d').drawImage(source,0,0);
}
function mount(parent,width,height,atlas){
  parent.prepend(game.canvas);
  game.canvas.className=atlas?'routeCanvas':'worldCanvas';
  game.canvas.setAttribute('aria-hidden','true');
  game.scale.resize(width,height);
  game.scale.refresh();
  wake();
}
export function leaveMap(){
  if(!requestMap)return;
  requestMap=closeOnFailure=null;
  try{
    // Phaser stops map tweens, input zones and FX on scene shutdown.
    game.scene.stop('atlas');
    mount(home,source.width,source.height,false);
    game.scene.wake('harbor');
    source.hidden=true;
    resizeStage();primeFrame();
  }catch{release();}
}
export function enterMap(parent,setup,fallback){
  if(!engineReady())return false;
  try{
    source.hidden=false;
    requestMap=setup;closeOnFailure=fallback;
    game.scene.sleep('harbor');
    mount(parent,384,208,true);
    game.scene.start('atlas');
    standby();
    return true;
  }catch{release();return false;}
}
export function startEngine(canvas,frame){
  if(source)return;
  source=canvas;home=source.parentElement;onFrame=frame;
  document.body.dataset.renderer='canvas';
  const lib=document.createElement('script');
  lib.src=new URL('./phaser.min.js',import.meta.url).href;
  lib.integrity=integrity;
  lib.async=true;
  lib.onload=()=>{
    const P=globalThis.Phaser;
    if(P?.VERSION!=='3.90.0'||!source.isConnected)return;
    class Landscape extends P.Scene{
      constructor(){super('harbor');}
      create(){
        try{
          harbor=this;
          this.paint=this.textures.addCanvas('painted-world',source);
          this.back=this.add.image(0,0,'painted-world').setOrigin(0);
          mount(home,source.width,source.height,false);
          primeFrame();source.hidden=true;
          document.body.dataset.renderer='phaser';
          standby();
        }catch{release();}
      }
      update(time){
        if(!motion()&&!document.hidden)onFrame(time);
      }
    }
    class RegionAtlas extends P.Scene{
      constructor(){super('atlas');}
      create(){
        chart=this;
        try{requestMap?.(chart,motion(),()=>{wake();standby();});}
        catch{release();}
      }
    }
    try{
      game=new P.Game({type:P.CANVAS,parent:home,width:source.width,height:source.height,
        banner:false,autoFocus:false,pixelArt:true,roundPixels:true,backgroundColor:'#13232b',
        scale:{mode:P.Scale.NONE,autoRound:true},audio:{noAudio:true},
        input:{keyboard:false,gamepad:false,windowEvents:false,mouse:{preventDefaultWheel:false},touch:{capture:false}},
        disableContextMenu:false,fps:{target:30,limit:30,smoothStep:false},
        scene:[Landscape,RegionAtlas]});
      matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{wake();standby();});
      document.addEventListener('visibilitychange',()=>{if(!document.hidden&&game){wake();standby();}});
    }catch{release();}
  };
  // Failure to fetch or validate the local binary leaves the first frame,
  // independent Canvas animation and accessible chart available.
  document.head.append(lib);
}
