import {agendaFor} from '../agenda-library.js';

export const absolute = w => (w.day-1)*1440+w.minutes;
export const clockText = at => '第 '+(1+Math.floor(at/1440))+' 天 '+[Math.floor(at/60)%24,at%60].map(n=>String(n).padStart(2,'0')).join(':');
export const duration = mins => [mins>=60?Math.floor(mins/60)+' 小时':'',mins%60?mins%60+' 分钟':''].filter(Boolean).join(' ')||'0 分钟';
export const detached = state => !!state.dialogue && state.dialogue.mode!=='active';
export const dueAt = (p,w) => p.dueAt??absolute(w)+Math.max(0,p.deadline-w.steps)*60;
const modes={active:'自由行动',deferred:'已暂缓',declined:'已婉拒',free:'已告辞'};
const shifts=[[9*60,12*60],[16*60,19*60]];
const station=w=>w.climate==='沙漠边城'?'驿站信桌':w.climate==='密林'?'树屋信箱':w.climate==='山地'?'山驿信桌':'港务信桌';

// A closed scene leaves a playable alternative. Preserve successful checks
// and the original dossier. Never grant its reward just for waiting.
function lateLead(state){
  const {prologue:p,dialogue:d}=state;
  if(!p||p.phase!=='错失先机'||p.followup)return;
  const {salvage,missed}=d.schedule;
  p.followup=salvage;
  p.stake=missed;
  if(p.attempts.first!=='success'){
    p.first='/检定 感知 '+salvage;
    p.clue='改查记录 · '+salvage;
    delete p.attempts.first;
  }
  const updated=p.event+' · '+(p.attempts.first==='success'?'核对已取得的证据':salvage);
  if(detached(state))d.savedObjective=updated.slice(0,80);
  else if(state.scene)state.scene.objective=updated.slice(0,80);
}
function initial(state){
  return {mode:'active',since:state.history.length,started: absolute(state.world),
    station:state.world.location+' · '+station(state.world),anchor:state.world.district,
    schedule:agendaFor(state.premise),meeting:null,log:[],sideMemory:'',jobDay:0};
}

// The weather stream is independent of checks, loot and the number of turns.
// The counter is copied and rewound atomically along with the campaign.
export function initCalendar(state){
  const p=state.prologue;
  if(p)p.dueAt??=dueAt(p,state.world);
  state.dialogue??=initial(state);
  lateLead(state);
  if(!state.climateDice){
    let key=2166136261;
    for(const ch of String(state.seed??state.revision))key=Math.imul(key^ch.charCodeAt(0),16777619);
    state.climateDice={key:key>>>0,index:0};
  }
}
export function weatherDice({climateDice:stream}){
  return sides=>{
    // Mix each counter with the seed (Mulberry32), rejecting the uneven tail.
    let sample;
    do{
      let n=(stream.key+Math.imul(++stream.index,0x6D2B79F5))|0;
      n=Math.imul(n^(n>>>15),n|1);
      n^=n+Math.imul(n^(n>>>7),n|61);
      sample=(n^(n>>>14))>>>0;
    }while(sample>=Math.floor(4294967296/sides)*sides);
    return 1+sample%sides;
  };
}
export function record(state,at,kind,title,text){
  const a=state.dialogue;
  a.log.push({at,kind,title,text});
  a.log=a.log.slice(-32);
}
export function scheduleView(state){
  const {world:w,prologue:p}=state,d=state.dialogue??initial(state);
  const now=absolute(w),minutes=w.minutes,at=p?dueAt(p,w):null;
  const ready=shifts.some(([a,b])=>minutes>=a&&minutes<b);
  const next=now-minutes+(shifts.find(([a])=>a>minutes)?.[0]??(1440+shifts[0][0]));
  const present=ready&&w.district===d.anchor;
  const office=ready?'正在接洽来访者':minutes<420||minutes>=1200?'歇息中，信桌可以留话':d.schedule.errand;
  const meeting=d.meeting;
  return {now,date:clockText(now),mode:d.mode,label:modes[d.mode],station:d.station,contact:p?.contact??'委托人',
    office,present,ready,nextOpen:clockText(next),atStation:w.district===d.anchor,
    dueAt:at,deadline:p?.phase==='追索中'?clockText(at):null,remaining:p?.phase==='追索中'?duration(Math.max(0,at-now)):null,
    meeting:meeting?{...meeting,date:clockText(meeting.at),in:duration(Math.max(0,meeting.at-now))}:null,
    workAvailable:w.minutes>=420&&w.minutes<=1080&&d.jobDay!==w.day,
    salvage:p?.phase==='错失先机'?d.schedule.salvage:null,
    log:d.log.map(e=>({...e,date:clockText(e.at)}))};
}

// Dispatch the half-open interval (from, to] in chronological order. Endpoints
// that coincide with an action respect the referee's final phase at that time.
export function advanceAgenda(state,start,oldPhase){
  const {world:w,dialogue:d,prologue:p}=state;
  const from=absolute(start),to=absolute(w),s=d.schedule;
  const events=[];
  function queue(at,kind,title,text){
    if(at>from&&at<=to)events.push({at,kind,title,text});
  }
  if(p){
    lateLead(state);
    if(oldPhase==='追索中'){
      queue(p.dueAt-60,'warning','事态有变',s.warning);
      if(to>p.dueAt||p.phase==='错失先机')queue(p.dueAt,'missed','先机已过',s.missed);
    }
    if(p.phase==='抢得先机'&&p.phase!==oldPhase)queue(to,'secured','来信 · 抢得先机',s.secured);
    if(p.phase==='挽回局势'&&p.phase!==oldPhase)queue(to,'recovered','来信 · 有了转机',s.secured);
    if(oldPhase==='错失先机'||p.phase==='错失先机')queue(p.dueAt+1440,'aftermath','一日后的消息',s.aftermath);
    if(p.phase==='已结案'&&oldPhase!==p.phase)d.meeting=null;
  }
  const m=d.meeting;
  if(m&&m.status==='pending'&&m.at<=to){
    m.status='due';
    queue(m.at,'reminder','到了提醒时间',m.who+' · '+m.place+'。你记下的时刻到了。是否联系，仍由你决定。');
  }
  events.sort((a,b)=>a.at-b.at);
  for(const e of events)record(state,e.at,e.kind,e.title,e.text);
  return events;
}
