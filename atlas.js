import { paintAtlas } from './atlas-art.js';
import { enterMap,engineReady } from './runtime.js';

const hubs=[
  ['沉钟码头','流沙驿站',65,92],['盐灯街','赤陶集市',163,157],
  ['旧钟楼','日轮神殿',302,125],['守雾灯塔','烽火台',234,54]
];
const position=i=>({x:hubs[i][2],y:hubs[i][3]});
const route=(state,i)=>state.expedition.routes.find(r=>r.key==='route'+i);
const origin=state=>hubs.findIndex(h=>h[0]===state.world.district);
const name=(state,i)=>hubs[i][Number(state.world.climate==='沙漠边城')];
const stamp=t=>'第 '+(1+Math.floor(t/1440))+' 天 '+String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0');

// Both the inset and the full chart use the same logical coordinates.
export function mapPoint(world){
  const i=hubs.findIndex(h=>h[0]===world.district);
  if(i===-1)return null;
  return {...position(i),label:hubs[i][Number(world.climate==='沙漠边城')]};
}

// The map is a schematic. Passing a landmark on the way does not visit it.
// The only authoritative duration is the route offered by the referee.
export function journey(state,index){
  const current=origin(state);
  if(current<0||!Number.isInteger(index)||index<0||index>=hubs.length)return null;
  const path=current===index?[current]:current+index===2?[current,1,index]:[current,index];
  const trip=index===current||state.combat||state.defeated?null:route(state,index);
  const minutes=trip?.minutes??0;
  const c=state.calendar,eta=c.now+minutes;
  const events=[];
  if(c.deadline&&c.dueAt<=eta&&c.dueAt>c.now)events.push('途中将到先机期限');
  if(c.meeting?.status==='pending'&&c.meeting.at<=eta)events.push('途中有约定提醒');
  const title=name(state,index);
  return {title,path,minutes,key:trip?.key,eta:stamp(eta),events,here:index===current,
    archived:state.expedition.archives.some(a=>a.location===title),station:c.station.startsWith(title+' · ')};
}

function paintWeather(scene,w,still){
  if(still)return;
  const rain=w.weather==='暴雨',fog=w.weather==='浓雾';
  const color=rain?0xc4e0ed:fog?0xc5dcdc:w.climate==='沙漠边城'?0xf8d999:0xe6b665;
  const count=rain?76:fog?9:18;
  for(let i=0;i<count;i++){
    const x=(i*97)%384,y=(i*31)%208;
    const part=scene.add.rectangle(x,y,fog?92:1,rain?5:fog?7:1,color,rain?.43:fog?.073:.65);
    if(rain)part.setRotation(.33);
    scene.tweens.add({targets:part,x:x+(rain?-80:36),y:rain?216:y+(fog?2:-9),alpha:rain?.28:0,
      duration:rain?660+i%5*48:2550+i%7*430,repeat:-1,yoyo:!rain,
      onRepeat:()=>{if(rain)part.y=-6;}});
  }
}

function draw(scene,state,still,refresh,select,selected){
  // Recreate only this scene's texture. The shared game's main landscape
  // survives the trip, and the engine releases map resources on close.
  const key='district-atlas';
  if(scene.textures.exists(key))scene.textures.remove(key);
  const tex=scene.textures.createCanvas(key,384,208);
  paintAtlas(tex.context,state.world);
  tex.refresh();
  scene.add.image(0,0,key).setOrigin(0);
  paintWeather(scene,state.world,still);
  const path=scene.add.graphics();
  const start=position(origin(state));
  const glow=scene.add.ellipse(start.x,start.y,23,9,0x80f6ec,.24);
  scene.add.ellipse(start.x,start.y,15,6,0x142c35,.58).setStrokeStyle(1,0x82ffdf);
  if(!still)scene.tweens.add({targets:glow,alpha:.08,scale:1.28,duration:1100,repeat:-1,yoyo:true});
  const traveler=scene.add.container(start.x,start.y-2);
  const blocks=[[0,0,11,3,0x121821],[0,-5,7,7,0x183243],[-2,-5,3,7,0x53b19a],[1,-7,5,2,0xeec574],
    [0,-10,9,7,0x162635],[1,-10,5,4,0xffd5a0],[0,-13,7,3,0x64cdb1],[-2,-15,3,1,0x97fbd4],[2,-10,1,1,0x221916]];
  for(const [x,y,width,height,c] of blocks)traveler.add(scene.add.rectangle(x,y,width,height,c));
  hubs.forEach(([, ,x,y],i)=>scene.add.zone(x,y-15,54,44).setInteractive({useHandCursor:true})
    .on('pointerdown',()=>select(i)));
  let token;
  function preview(index){
    const plan=journey(state,index);
    token?.stop();token=null;
    path.clear();
    if(plan.path.length===1){refresh();return;}
    const points=plan.path.map(position);
    const arc=new Phaser.Curves.Path(points[0].x,points[0].y);
    for(const point of points.slice(1))arc.lineTo(point.x,point.y);
    const end=points.at(-1);
    path.lineStyle(3,0x30232a,.75);arc.draw(path);
    path.lineStyle(1,0xffd780,1);arc.draw(path);
    path.fillStyle(0xffefac,1);
    const n=Math.floor(arc.getLength()/7);
    for(let i=1;i<n;i++){const p=arc.getPoint(i/n);path.fillRect(Math.round(p.x)-1,Math.round(p.y)-1,2,2);}
    path.lineStyle(1,0xffda80);path.strokeEllipse(end.x,end.y,24,9);
    if(!still){
      const guide={progress:0};
      token=scene.tweens.add({targets:guide,progress:1,duration:1800,repeat:-1,repeatDelay:400,
        onUpdate:()=>{
          const p=arc.getPoint(guide.progress);
          if(!p)return;
          path.clear();
          path.lineStyle(3,0x30232a,.75);arc.draw(path);
          path.lineStyle(1,0xffd780,1);arc.draw(path);
          path.strokeEllipse(end.x,end.y,24,9);
          path.fillStyle(0xfff7ba,1);path.fillCircle(Math.round(p.x),Math.round(p.y),2);
        }});
    }
    refresh();
  }
  scene.events.once('shutdown',()=>{if(scene.textures.exists(key))scene.textures.remove(key);});
  preview(selected);
  return preview;
}

export function openAtlas(state,{show,travel,compose,fallback}){
  if(!state||origin(state)<0||!engineReady())return fallback();
  let index=origin(state),preview;
  const keys=hubs.map((h,i)=>'<button data-atlas-stop="'+i+'" class="stop'+(i===index?' homeStop':'')+
    '" style="left:'+h[2]/384*100+'%;top:'+h[3]/208*100+'%">'+(i===index?'◆ ':'')+name(state,i)+'</button>').join('');
  show(state.world.climate+' · 区域地图',
    '<div class="mapKey"><span>◆ 当前位置</span><span id="routeTime"></span></div>'+
    '<div id="atlas">'+keys+'</div><div class="routeCard"><div aria-live="polite"><h3 id="routeTitle"></h3>'+
    '<p id="routeDetail"></p></div><div class="routeButtons"><button id="atlasCompose" class="plain">写入对话</button>'+
    '<button id="atlasGo" class="primary">确认出发</button></div></div><p class="mapNote" id="routeNote"></p>','wide atlasPanel');
  const get=id=>document.getElementById(id),map=get('atlas');
  get('routeTime').textContent=state.world.weather+' · '+state.calendar.date;
  const go=get('atlasGo'),type=get('atlasCompose');
  function select(i){
    const plan=journey(state,i);
    if(!plan)return;
    index=i;
    for(const b of map.querySelectorAll('button'))b.setAttribute('aria-pressed',String(Number(b.dataset.atlasStop)===i));
    get('routeTitle').textContent=plan.title+(plan.here?' · 你在这里':'')+(plan.station?' · 信桌':'')+(plan.archived?' · 已勘记':'');
    get('routeDetail').textContent=plan.key?'步行 '+plan.minutes+' 分钟　抵达 '+plan.eta:
      state.combat||state.defeated?'当前仅可查看地图。':'点选地标，预览行程。';
    go.disabled=type.disabled=!plan.key;
    const note=get('routeNote');
    note.classList.toggle('warning',!!plan.events.length);
    note.textContent=plan.events.length?plan.events.join(' · '):'预览不消耗时间。确认出发直接赶路，写入对话可补充意图。';
    preview?.(i);
  }
  for(const b of map.querySelectorAll('button'))b.onclick=()=>select(Number(b.dataset.atlasStop));
  go.onclick=()=>{const p=journey(state,index);if(p?.key){go.disabled=true;travel(p);}};
  type.onclick=()=>{const p=journey(state,index);if(p?.key)compose(p);};
  select(index);
  if(!enterMap(map,(scene,still,refresh)=>{preview=draw(scene,state,still,refresh,select,index);},
       ()=>{if(map.isConnected)fallback();})&&map.isConnected)fallback();
}
