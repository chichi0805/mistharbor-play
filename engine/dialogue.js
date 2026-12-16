import { parseDialogue } from './dialogue-intent.js';
import { absolute, clockText, duration, detached, record, scheduleView } from './calendar.js';
import { physicsSummary } from './physics.js';

const closing=new Set(['defer','end','decline','cancel','resume']);
const activity=[
  ['tea',20,/^(?:喝(?:一)?杯茶|去茶馆(?:喝茶|坐坐)?|找个茶馆(?:喝茶|坐坐)?)$/],
  ['tavern',30,/^(?:去|到)?(?:附近的?)?酒馆(?:喝(?:一)?杯(?:酒)?|喝酒|坐坐)$/],
  ['desk',5,/^(?:去|到|在)?信桌(?:问问|询问|看看|看留言|查看留言|打听消息)$/],
  ['job',60,/^(?:打(?:一小时|个)?零工|(?:去|找|做)(?:一份|份|个)?(?:短工|零工)|帮忙卸货)$/],
  ['stroll',20,/^(?:逛逛(?:街|集市)?|逛街|四处走走|出去走走|随便走走|在附近走走|在街上逛逛)$/],
  ['shelter',5,/^(?:进屋避雨|到屋里躲雨|找个地方避雨|找个屋檐避雨)$/],
];
const market={
  海港:['鱼市有人把蚌壳串成风铃，一串比一串短。摊主听了两声，把最贵的那串又拆了。','你替人把装满海盐的木箱搬上货架。老板把工钱一枚枚排在箱盖上。'],
  密林:['树根之间铺了一排野果，摊主用叶子的大小来标价。一只松鼠趁人不备叼走了最小那片。','你把散落的药草按叶脉分了几篮。采药人抽出一把称过，把工钱交给你。'],
  山地:['路旁新挂起几条织带。风从山口钻过来，织带一齐指向下坡的小路。','你在驿舍帮忙给驮包换绳，最后一头骡子走出院门时，管事把工钱结清了。'],
  沙漠边城:['窄巷尽头，一位修鞋匠把沙从鞋里倒进小陶罐。罐子快满了，他笑着比了比今天走过的路。','你帮商队把空水囊翻过来晾好。领队捏了捏最后一个接缝，把工钱递给你。'],
};

// Speech and its follow-up share one transaction. Only the follow-up may
// perform a physical action. No external "mode" or duration is trusted.
export function dialogueIntent(text,world){
  const move=parseDialogue(text,world);
  if(move)return move;
  const plain=text.trim().replace(/^(?:我|现在|想|要|先|准备|打算)+/,'').replace(/[。！!吧]+$/,'');
  for(const [mode,minutes,pattern] of activity)if(pattern.test(plain))return {mode,minutes};
  return null;
}
function disengage(state,move){
  const d=state.dialogue,w=state.world,now=absolute(w);
  const last=state.history.at(-1);
  const who=last?.speaker||d.meeting?.who||'上次的谈话';
  if(move.mode==='resume'){
    const was=d.mode;
    d.mode='active';d.meeting=null;
    if(d.savedObjective)state.scene.objective=d.savedObjective;
    d.savedObjective='';
    if(was!=='active')record(state,now,'resume','主动重提',state.scene.objective);
    return;
  }
  if(move.mode==='cancel'){
    if(!d.meeting)return '目前没有约定或提醒。';
    record(state,now,'cancel','取消留话',d.meeting.place+' · '+clockText(d.meeting.at));
    d.meeting=null;
    if(d.mode==='deferred')d.mode='free';
    return;
  }
  if(d.mode==='active'){
    d.savedObjective=state.scene.objective;
    d.since=state.history.length;
    d.sideMemory='';
  }
  d.mode=({decline:'declined',defer:'deferred',end:'free'})[move.mode];
  if(move.mode==='defer'&&move.at!=null)d.meeting={at:move.at,who,place:w.location,status:'pending'};
  record(state,now,move.mode,move.mode==='decline'?'婉拒委托':move.mode==='defer'?'暂缓谈话':'结束交谈',
    w.location+' · '+who+(d.meeting?' · 留话时间 '+clockText(d.meeting.at):''));
}
export function planDialogue(state,decision,input,interpret){
  const {world:w,dialogue:d}=state;
  const speech=decision.dialogue;
  const boundary=closing.has(speech?.mode);
  if(boundary){
    if(speech.mode==='resume'&&/赴约|如约前往|按约定见面/.test(input)){
      if(!d.meeting)return {error:'记事页上没有约定。想重提原话题可以说“继续交谈”。'};
      if(d.meeting.at>absolute(w))return {error:'还没到'+clockText(d.meeting.at)+'。可以先做别的事，或说“等到约定时间”。'};
      if(w.location!==d.meeting.place)return {error:'先前留话的地方在'+d.meeting.place+'。请先回到那里。'};
    }
    const error=disengage(state,speech);
    if(error)return {error};
    if(speech.tail){
      const tail=interpret(state,speech.tail);
      if(closing.has(tail.dialogue?.mode)||tail.kind==='engage')return {error:'一次只处理一个谈话决定。若要迎战，请另行确认。'};
      decision=tail;
    }
  }
  const move=decision.dialogue;
  if(move?.mode==='invalid')return {error:move.error};
  if(move?.mode==='untilMeeting'){
    if(d.meeting?.status!=='pending'||d.meeting.at<=absolute(w))return {error:'没有尚未到时的提醒。可以直接说“等到明早九点”。'};
    move.minutes=d.meeting.at-absolute(w);
  }
  if(move?.mode==='job'){
    if(d.jobDay===w.day)return {error:'今天的短工已经结清，明天再来。'};
    if(w.minutes<420||w.minutes>1080)return {error:'短工在 07:00 至 18:00 之间招人，一小时结清。'};
    if(state.hero.gold>99997)return {error:'钱袋已满。'};
  }
  if(move?.mode==='desk'&&w.district!==d.anchor)return {error:'请先前往'+d.station+'所在的街区。'};
  if(['tea','tavern'].includes(move?.mode)&&state.hero.gold<1)return {error:'点一杯饮品需要 1 金币。'};
  if(move&&move.minutes!==undefined&&(!Number.isSafeInteger(move.minutes)||move.minutes<1||move.minutes>2880))
    return {error:'请指定未来 48 小时内的时刻。'};
  if(move){
    decision.elapsed=move.minutes??(move.mode==='inquire'?0:1);
    if(['wait','untilMeeting','sleep'].includes(move.mode))decision.wait=true;
    if(move.mode==='sleep')decision.sleep=true;
    if(move.mode==='desk')decision.outdoors=false;
    if(['tea','tavern'].includes(move.mode)){decision.outdoors=false;decision.mood='沉着';}
    if(['job','stroll'].includes(move.mode))decision.outdoors=true;
    if(move.mode==='shelter')decision.outdoors=false;
  }
  if(!boundary&&detached(state)&&(decision.present||decision.resolve||[state.prologue?.first,state.prologue?.approach].includes(input))){
    disengage(state,{mode:'resume'});
  }
  if(detached(state))decision.detached=true;
  if(boundary&&speech.tail)decision.farewell=speech.mode;
  if(decision.kind==='narrate'&&!decision.field&&!decision.wait&&!decision.physical&&!decision.destination&&
     !decision.mood&&decision.outdoors===undefined&&!move)decision.elapsed=1;
  // The board can handle a change of place or an ordinary wait without a narrator.
  if(move||decision.detached&&(decision.destination||decision.outdoors!==undefined||decision.physical||decision.mood||decision.kind==='light'))decision.local=true;
  return {decision};
}
function placeNoise(w){
  if(!w.outdoors)return '屋里的座位换了几拨人，门轴时不时轻轻响一下。';
  if(w.weather==='暴雨')return '雨水从衣角往下滴，视线尽头只剩下晃动的暗影。';
  if(w.weather==='浓雾')return '雾里隔一会儿便传来脚步声，有的走得急，有的在近处停了停。';
  if(w.time==='深夜'||w.time==='入夜')return '几处窗子还亮着，偶尔有人挑着一小点灯光从远处走过。';
  return ({海港:'潮水推着碎木在岸边打转，远处响起缆绳绷紧的吱呀声。',密林:'林梢的鸟叫换了个方向，几片叶子打着旋落下来。',山地:'风带着碎石滑过脚边，山口传来断断续续的铃声。',沙漠边城:'两阵风过去，脚边并排的足迹只剩了浅浅的坑。'})[w.climate];
}
function aside(state,mode){
  const {dialogue:d,world:w}=state;
  const notes={
    defer:'话就说到这儿。'+(d.meeting?'你记下'+clockText(d.meeting.at)+' 再联系。眼下的时间仍由你安排。':'你没定日子，也没许下承诺。'),
    decline:'你把话说得很清楚，这份差事你不接。此后，该找谁帮忙由委托人自己决定。',
    end:'你收住话头，给彼此留了个道别的空当。'+placeNoise(w),
    cancel:'你划掉了原先记着的时刻，没有另定日期。',
  };
  return notes[mode]??'';
}
export function localScene(state,action,result,start){
  const {dialogue:d,world:w,hero:h}=state;
  const view=scheduleView(state),mode=action.dialogue?.mode;
  let text=aside(state,mode),place=action.destination||action.outdoors===true?w.location:state.scene.place;
  const day=market[w.climate]??market.海港;
  if(mode==='inquire'){
    text=view.date+'，'+w.location+'。'+(view.meeting?'记事页上留着'+view.meeting.date+'的约定。':'记事页上没有约定。')+
      (detached(state)?'':view.contact+'，'+view.office+'。');
  }else if(mode==='resume'){
    const last=d.log.findLast(e=>['missed','aftermath','recovered','secured','warning'].includes(e.kind));
    text='你重新翻开先前的记录。'+(last?last.text:'上次谈到的是「'+state.scene.objective+'」。')+
      (w.resolved?'这件事已经了结，余下的可以慢慢谈。':view.present?'到了接洽时段，可以当面再问。':'接洽处在'+view.station+'。'+view.contact+'，'+view.office+'。可以先留一封信。')+
      (view.salvage?'\n\n另一条可走的路是'+view.salvage+'。':'');
  }else if(mode==='desk'){
    place=view.station;
    text=w.resolved?'信桌上已经贴出了结案告示。':view.present?
      view.contact+'正在接洽来访者。桌边写着一则便笺。“'+d.schedule.meeting+'”':
      view.contact+'，'+view.office+'。门边的告示写着，下次接洽从'+view.nextOpen+'开始。';
  }else if(mode==='tavern'){
    h.gold--;place='街角酒馆';
    text='你在炉边找了个空位。邻桌几个人正为一句歌该怎么唱争得面红耳赤，酒保没吭声，给他们哼了个完全不同的调子。';
    result.events.push('生计 · 酒钱，金币 −1');
  }else if(mode==='job'){
    h.gold+=2;d.jobDay=start.day;
    text=day[1];result.events.push('生计 · 短工结清，金币 +2');
  }else if(mode==='tea'){
    h.gold--;place='街边茶馆';
    text='茶馆里有张靠墙的小桌。茶汤刚入口有点涩，第二口才尝出甜来。隔壁桌的人为了谁先摸牌争了半天，最后笑着把牌又洗了一遍。';
    result.events.push('生计 · 茶钱，金币 −1');
  }else if(mode==='stroll'||mode==='idle'){
    text=mode==='stroll'&&w.minutes>=420&&w.minutes<1140?day[0]:placeNoise(w);
  }else if(mode==='sleep'||action.wait){
    text=(mode==='sleep'?'你在原处睡了 '+duration(w.lastMinutes)+'。醒来时，':'过去了 '+duration(w.lastMinutes)+'。')+
      '现在是'+view.date+'，'+w.location+'。'+placeNoise(w)+' '+physicsSummary(state);
  }else if(action.destination)text='你沿路标到了'+w.location+'。'+placeNoise(w);
  else if(action.outdoors!==undefined||action.physical||action.kind==='light'||action.mood){
    if(action.outdoors!==undefined)place=w.location+(w.outdoors?' · 街边':' · 屋内');
    text=({shelter:'你在背风处站定。',leave:'你离开了背风处。',dry:'你把湿衣打理了一遍。',wade:'你从浅水中走过。'})[action.physical]||
      (action.kind==='light'?(w.light==='无'?'手里的光熄了。':'你点亮了'+w.light+'。'):action.mood?'心绪有了变化。':w.outdoors?'你走到街上。':'你进屋避了避。');
    text+=physicsSummary(state);
  }
  if(result.events.some(e=>e.startsWith('光源失效')))text+=' 火把冒起浓烟，火苗灭了。';
  else if(result.events.some(e=>e.startsWith('光源耗尽')))text+=' 普通火把已经燃尽。';
  return {place,objective:state.scene.objective,memory:state.memory,narration:text,clue:'',speaker:'',speech:'',ledgerDelta:[],
    choices:mode==='resume'?['打听最近的消息','和附近的人聊聊','四处走走']:freeChoices(state)};
}
export function freeChoices(state){
  const w=state.world;
  return [w.outdoors&&w.weather==='暴雨'?'进屋避雨':'四处走走',state.hero.gold?'喝杯茶':'静坐一会儿',
    w.minutes>=420&&w.minutes<=1080&&state.dialogue.jobDay!==w.day?'找份零工':'睡到明早'];
}
export function applyBoundary(state,response,action,source){
  const d=state.dialogue;
  if(action?.farewell)response={...response,narration:aside(state,action.farewell)+'\n\n'+response.narration};
  if(!detached(state)||state.combat||state.defeated)return response;
  const title=state.prologue?.event;
  const pressure=/必须|不得不|非得|立即.*(?:交证|调查|上船)|提交证据|继续调查|接下委托|赶紧.*(?:委托|调查)|你(?:答应了|接下了|决定接下)|不能离开/;
  const drift=s=>typeof s==='string'&&(pressure.test(s)||title&&s.includes(title));
  if(source==='story'&&[response.narration,response.speech,response.memory,response.clue].some(drift)){
    // The mechanical turn is still accounted for. Keep the prior side memory
    // intact rather than storing a coerced promise.
    response={...response,place:state.scene.place,narration:placeNoise(state.world)+' 先前的话题就此搁下。',speaker:'',speech:'',ledgerDelta:[],clue:'',
      memory:d.sideMemory||'谈话已经结束。',choices:[]};
  }
  const choices=source==='story'&&Array.isArray(response.choices)?response.choices.filter(c=>!drift(c)&&
    !/委托|旧识|查证|证据|迎战|调查现场|继续交谈|重提|交付|查案|追查|检定/.test(c)):[];
  return {...response,ledgerDelta:[],clue:'',objective:'自由行动 · '+state.world.location,
    choices:[...new Set([...choices.slice(0,2),...freeChoices(state)])].slice(0,3)};
}
