import {districts, locationOf} from './conditions.js';
// Authored discoveries are separate from model-generated leads. A site can be
// documented only once. Even after an overnight rest, the evidence stays filed.
const sites={
  海港:[
    ['干船坞的水线','最低一道水痕下有两排拖曳印，一直延伸到旧仓的门槛。','一束海菜缠在石阶上，叶尖还带着盐花。'],
    ['盐铺的封条','废封条上有同一枚断角印章，日期却隔了整整一季。','摊主留下的干饼还裹着两层油纸。'],
    ['报时人的刻度','拨盘上有一道新锉痕，有人把晚钟向前拨过一格。','墙根的香草已经抽穗，果荚里满是籽。'],
    ['灯室的航迹簿','一页航线被擦掉了，背页仍能辨出向北的折线。','避风窝里长了一小片海豆。'],
  ],
  沙漠边城:[
    ['驿井的辘轳','汲水绳只湿了尖端，轮槽里的泥却还没干。','井台边的刺梨终于熟透了。'],
    ['集市的水筹','两枚面额相同的陶筹露出不同的胎色，其中一枚还沾着窑灰。','风把落枣拢到了毡棚的背面。'],
    ['日晷的投影','晷面下的旧刻线偏离了现在的正午线。底座曾被挪动。','圣泉旁的野薄荷香气很浓。'],
    ['烽台下的车辙','细沙底下压着车轮的纹路，方向恰好背离了官道。','石缝间的沙枣有些干瘪，仍可充饥。'],
  ],
  密林:[
    ['浅滩的筏桩','苔藓上留着新绳圈，旁边有一串还未塌陷的足印。','浅滩边挂着几串野葡萄。'],
    ['林市的树脂','树脂封死的箱盖上，蜡印边缘还夹着一根金线。','一丛林莓藏在朽木后。'],
    ['古木的年轮','同一年轮上有两道焦痕，树皮下还卡着铜片。','松果被风吹落在树根间。'],
    ['树冠的旗绳','叶幕间系着一条褪色的蓝带，结法与你沿路见过的不同。','藤上的果实被日头晒得发甜。'],
  ],
  山地:[
    ['山渡的踏石','碎石下面有一段磨亮的铁轨，从这里伸进山壁。','坡下的野葱还带着露珠。'],
    ['岩市的煤灰','白墙的烟迹中断在空白长方形旁，像刚移走一块告示。','背篓底还有一小把麦粒。'],
    ['钟穴的回声','对面的石壁会把脚步声传回来，只有一处回声发闷。','小径尽头结满了蓬松的栗球。'],
    ['雪脊的测风杆','铜环下的冰层分了两色，杆身最近重新埋过。','岩缝里的山梨被霜冻得透甜。'],
  ],
};
const works={
  survey:['勘记现场',15],forage:['搜集口粮',30],camp:['扎营休整',120],
  potion:['添购药水',5],torch:['添购火把',5],ration:['添购口粮',5],
};
const initial=()=>({rations:1,archives:[],harvest:{},camps:0,trade:{}});
const prices={potion:7,torch:2,ration:3};
const goods={potion:'治疗药水',torch:'普通火把',ration:'口粮'};
const siteFor=w=>(sites[w.climate]??sites.海港)[districts.indexOf(w.district)];

// All preconditions are recalculated on the authoritative snapshot. Clients
// select a named action only. Money, elapsed time, stock and rewards stay here.
function fieldRoutes(state){
  const w=state.world,p=w.physics,steps=state.simulation?.actionMinutes??5;
  const rows=[];
  function option(key,title,minutes,action,text){
    rows.push({key,title,minutes,action:{kind:'narrate',...action},text});
  }
  if(w.outdoors){
    if(p?.sheltered)option('leave','离开背风处',1,{physical:'leave'},'你走出背风处，重新踏上路面。');
    else option('shelter','找背风处',5,{physical:'shelter'},'你找到一处挡风的角落，暂时避开了风雨。');
  }else option('out','走到室外',steps,{outdoors:true},'你推开门，回到外面。');
  if(p?.wetness>=1&&(!w.outdoors||p.sheltered||w.light!=='无'))option('dry','烘干衣物',30,{physical:'dry'},'你花了半个钟头打理湿衣，试了试袖口的潮气。');
  if(w.magicTorch&&w.light!=='魔法火把')option('magic','魔法火把',1,{kind:'light',light:'魔法火把'},'柔亮的火光浮起来，四周的轮廓渐渐清晰。');
  if(w.light!=='普通火把'&&w.torches)option('plain','普通火把',1,{kind:'light',light:'普通火把'},'火星从引火绒里冒了出来。');
  if(w.light!=='无')option('snuff','熄灭火把',1,{kind:'light',light:'无'},'你收起光源，让眼睛重新适应周遭。');
  option('wait','等候一小时',60,{wait:true},'你留在原处听了一阵远处的声响。一个钟头过去了。');
  for(const [i,district] of districts.entries())if(w.district!==district){
    const name=locationOf({...w,district});
    option('route'+i,name,3*steps,{destination:district},'你沿熟悉的路标来到'+name+'。'+siteFor({...w,district})[0]+'值得留意。');
  }
  return rows;
}
export function expeditionView(state){
  const {world:w,hero:h}=state,pack=state.expedition??initial();
  const [site]=siteFor(w);
  const busy=state.combat||state.defeated;
  const shop=w.minutes>=420&&w.minutes<1140;
  const surcharge=w.weather==='暴雨'?1:0;
  const discount=w.trust>=2?1:0;
  const price=key=>Math.max(1,prices[key]+surcharge-discount);
  const stock=key=>pack.trade[w.district+'/'+key]?.day===w.day?pack.trade[w.district+'/'+key].count:0;
  const offers=Object.entries(works).map(([key,[title,minutes]])=>{
    let reason='',cost=0,detail;
    if(key==='survey'){
      detail=site+' · 感知检定，成功可记下一件物证。';
      if(pack.archives.some(a=>a.site===site))reason='此处的物证已经记下';
      else if(w.illumination==='黑暗')reason='先照亮现场';
      else if(!w.outdoors)reason='到室外才能勘记';
    }else if(key==='forage'){
      detail='每区每天一次，感知成功带回口粮。';
      if(!w.outdoors)reason='须在室外寻找';
      else if(pack.rations>=6)reason='行囊已满';
      else if(w.illumination==='黑暗')reason='先照亮周围';
      else if(pack.harvest[w.district]===w.day)reason='明天再来搜集';
    }else if(key==='camp'){
      detail='耗一份口粮，恢复生命、短休机会并缓解疲劳。';
      if(!pack.rations)reason='需要一份口粮';
      else if(w.outdoors&&!w.physics?.sheltered)reason='先进屋或找背风处';
      else if(h.hp>=h.maxHp&&!h.rested&&!(w.physics?.fatigue>=5)&&w.mood==='沉着')reason='目前精力充沛';
    }else{
      cost=price(key);
      detail=cost+' 金币 · 余 '+(2-stock(key))+' 件';
      if(!shop)reason='商贩只在 07–19 时营业';
      else if(stock(key)>=2)reason='本区今日已售罄';
      else if(h.gold<cost)reason='金币不足';
      else if(key==='potion'?h.potions>=99:key==='torch'?w.torches>=99:pack.rations>=6)reason='行囊已满';
    }
    return {key,title,detail,minutes,cost,reason:busy?'当前无法整备':reason};
  });
  return {rations:pack.rations,camps:pack.camps,archives:pack.archives,site,offers,routes:busy?[]:fieldRoutes(state).map(({key,title,minutes})=>({key,title,minutes}))};
}
export function planExpedition(state,key,dc){
  if(state.combat||state.defeated)return {error:'当前无法整备'};
  const route=fieldRoutes(state).find(x=>x.key===key);
  if(route)return {input:route.action.destination?'赶往'+route.title:route.title,decision:{
    ...route.action,field:key,minutes:route.minutes,localText:route.text}};
  const option=expeditionView(state).offers.find(x=>x.key===key);
  if(!option||option.reason)return {error:option?.reason||'未知的行旅行动'};
  const check=key==='survey'||key==='forage';
  return {input:option.title,decision:{...(check?{kind:'check',stat:'wis',dc}:{kind:'narrate'}),
    field:key,minutes:option.minutes,cost:option.cost,wait:key==='camp'}};
}
// One payoff for a changed circumstance. Never reconstruct the action from
// untrusted prose or turn a rumour into an extra clue.
function aftermath(state,start,action,result,phase) {
  const w=state.world,p=state.prologue,changed=p&&phase!==p.phase;
  const condition=action.field;
  if(action.detached&&['survey','wait','camp'].includes(condition))return '';
  if(changed&&!action.detached&&p.phase==='错失先机')return '等你再腾出手，原先的时限已经过去。'+p.stake+(p.secured?'你手里还留着凭据。':p.followup?'还能换个办法，'+p.followup+'。':'');
  if(changed&&p.phase==='抢得先机')return '现在，愿意听你说明原委的人和能摆在桌上的凭据都有了。趁消息还没传开，几处说法可以分头核对。';
  if(changed&&p.phase==='挽回局势')return '最初的时机已经错过，好在这回终于有了能让人重新坐下谈的凭据。';
  if(!start.resolved&&start.stage!==w.stage&&w.stage==='可提交证据')return '你把相互印证的几条记录排在一起。把它们交给委托人之前，还有最后一次核对的机会。';
  if(condition==='survey'&&result.outcome==='success'&&!w.resolved&&!action.detached){
    const older=state.expedition.archives.at(-2);
    if(older)return '把这页和'+older.location+'的「'+older.site+'」并排放好，两处的证人就能各自指认自己看过的那一页。';
    const task=state.storyItems?.find(i=>i.id==='commission');
    if(task)return '新写的那页单独夹在「'+task.name+'」旁，免得日后把亲眼看见的和听来的混在一起。';
  }
  if(start.outdoors&&w.outdoors&&start.weather!==w.weather){
    if(w.weather==='暴雨')return '雨点连成了一片。隔着这道雨帘，再近的人也得提高嗓门。';
    if(start.weather==='暴雨')return '雨声渐渐退了下去，檐角的水还在一滴一滴地响。';
    if(w.weather==='浓雾')return '雾先遮去了远处的路，只剩近前几步还看得分明。';
    if(start.weather==='浓雾')return '雾的边缘一点点散开，原先只听得到声音的方向又有了轮廓。';
  }
  if(start.time!==w.time)return ({清晨:'天色发白，早起赶路的人已有了动静。',白天:'天已经大亮，街上的脚步声渐渐密了起来。',黄昏:'天色开始发暗，远处有人催着同伴收工。',入夜:'最后一抹暮色也隐去了。方才还有人说话的地方，只剩匆促的脚步。',深夜:'夜已经深了。周围静下来，连一声轻咳都能传得很远。'})[w.time];
  if(['potion','ration','torch'].includes(condition)){
    if(start.weather==='暴雨')return '行商把包裹又裹了一层油纸，朝雨声传来的方向抬抬下巴，说今天送货的脚钱也涨了。';
    if(start.trust>=2)return '他认出了你，找回的零钱里悄悄多添了一枚。';
  }
  if(action.destination){
    const known=state.expedition.archives.find(row=>row.location===w.location);
    if(known)return '你认出了勘记上的地方。上次留下的那页还在，要核实细节，得另找见过这里的人。';
    return '来时的路通往'+start.location+'。记住这个岔口，若要回去找人印证，就不用再绕路。';
  }
  return '';
}
export function resolveExpedition(state,action,result,start){
  const {world:w,hero:h}=state;
  const pack=state.expedition??=initial(),key=action.field;
  const [site,proof,harvest]=siteFor(start);
  let text,clue='';
  if(action.localText){
    text=action.localText;
    if(result.events.some(e=>e.startsWith('光源失效')))text+=' 雨势渐大，普通火把冒着浓烟熄灭了。';
    else if(result.events.some(e=>e.startsWith('光源耗尽')))text+=' 火把的最后一丝光也暗了下去。';
    if(action.destination)text+=' 这里的地势是'+w.terrain+'。';
  }else if(key==='survey'){
    if(result.outcome==='success'){
      pack.archives.push({site,location:start.location,day:start.day,turn:state.history.length+1,proof});
      clue=site+' · '+proof;
      text='你在手记里画下'+site+'。'+proof+(action.detached||w.resolved?' 这张速写夹进了行旅手记。':' 这处痕迹和委托究竟有没有关系，还得向人求证。');
      result.events.push('勘记 · '+site+' 已归档');
    }else text='你在'+site+'附近反复查看，仍然没能分清新旧痕迹。可以换个时间再来。';
  }else if(key==='forage'){
    pack.harvest[start.district]=start.day;
    const amount=result.outcome==='success'?Math.min(6-pack.rations,start.weather==='暴雨'?1:2):0;
    pack.rations+=amount;
    text=amount?harvest+' 你仔细收好今天的口粮。':'你把附近能落脚的地方找了个遍，空手而归。今天不必再来。';
    result.events.push('搜集 · 口粮 +'+amount);
  }else if(key==='camp'){
    pack.rations--;pack.camps++;
    const hp=Math.min(h.maxHp-h.hp,Math.max(1,Math.floor(h.maxHp/3)));
    h.hp+=hp;h.rested=false;
    result.events.push('扎营 · 口粮 −1 · 恢复 '+hp+' HP · 恢复短休机会');
    text='你放下行囊，慢慢吃完一份口粮。两个钟头后，肩背终于松快了些。';
  }else{
    const id=start.district+'/'+key,old=pack.trade[id];
    pack.trade[id]={day:start.day,count:old?.day===start.day?old.count+1:1};
    h.gold-=action.cost;
    if(key==='potion')h.potions++;
    else if(key==='torch')w.torches++;
    else pack.rations++;
    text='你向当地的行商买下'+goods[key]+'，把剩下的零钱收回袋底。';
    result.events.push('交易 · '+goods[key]+' +1 · 金币 −'+action.cost);
  }
  const bridge=aftermath(state,start,action,result,start.openingPhase);
  if(bridge)text+='\n\n'+bridge;
  return {place:action.destination?w.location:state.scene.place,objective:state.scene.objective,memory:state.memory,clue,
    narration:text,speaker:'',speech:'',ledgerDelta:[],choices:!action.destination&&state.choices.length?state.choices:['观察四周','与附近的人交谈','迎战']};
}

// Only the original patrons have a follow-up. Edited events use an unnamed
// source, so the courier cannot accidentally reveal a different case.
const replies = new Map([
  ['莉娅（守灯人）', '我回去还得打那块跳板前头过。你想跟谁说句话？我替你叫住他。'],
  ['夏梨（卖水人）', '要是托我去敲门，先敲哪一家？夏梨认得的那三家，都在纸背上。'],
  ['纳尔（公证人）', '纳尔问，验那两份遗嘱的时候，您想留谁在屋里？'],
  ['伊妲（观星学徒）', '摊主要是一颗颗地卖，转眼就散了。要托我去求他等一等吗？'],
  ['桃乐（街角花匠）', '桃乐还在等回话。要我拐去花铺一趟，还是去泊位边上找人？'],
  ['曼茜（鲸馆侍者）', '要查房，我去借那串门钥匙。要先接人，我就去找个胳膊有劲的。您看呢？'],
  ['欧克（守闸人）', '我认得去闸口的路。要是回信，纸上头一句，您想怎么写？'],
  ['斐林（饲鸟人）', '我能替斐林在摊前站一会儿。您想让我留意谁？'],
  ['温妲（议会译员）', '议会的人问，您要悄悄看一眼原件，还是有话当面问那群戴冠的？'],
  ['茴香（铺面店主）', '我穿小巷比它快。要是您打算接人，咱们约在哪个街口碰头？'],
  ['库里（检艇裁判）', '那截桨，得留给谁看？库里说了，只要有人肯过问，他就再争取一会儿。'],
  ['梅闻（拍卖师）', '我替您占个位子倒是行。可铜管那头要问价，您有故事肯讲吗？'],
  ['榛婆（果园主人）', '榛婆托我问一句。她手里那张纸，先留整张，还是折几道？'],
  ['洛安（渡口管事）', '我又不在渡口当差，兴许还借得到票。您想看哪两家的？'],
  ['萝丝（合唱团领唱）', '有话带给萝丝吗？一句两句我记得住，再多就劳您写下来了。'],
  ['亚辛（灯油押运员）', '税官守着油车不肯走。我要捎话，是捎给他，还是捎给灯塔那边？'],
  ['芙棠（街坊医师）', '我可以去递个口信。想单独见那位信差的话，您挑个清静地方？'],
  ['莫吉（酒馆侍应）', '我要是去送回话，路上又多出一道铁门呢？您看图上哪条巷子还走得通？'],
  ['纳珂（抱摇篮的潜水客）', '要听清箱子里的动静，得找个耳朵好使的人。您心里有合适的人选吗？'],
  ['佩伊（议会记录员）', '异议条上，见证人那一栏还空着。您想先请谁来认认这些印子？'],
  ['霍砾（修路石匠）', '要不要我去跟工班说一声，让他们挪石头的时候轻着点？'],
  ['莘婆（旧物摊主）', '您想先听哪家讲？我去请另一家站远些。两家人耳朵都尖。'],
  ['笛安（信鸥修复师）', '要是三家管事又都挤到柜台前，您想让我先拦下哪一个问话？'],
  ['塔妮（盐仓工头）', '塔妮腾不出手来。要不要我喊几个搬袋的过去，先在门口候着？'],
]);

export function localOpening(state){
  const {world:w,prologue:p}=state;
  const air=!w.outdoors?'门一关，外头说话的声音就听不清了。':w.weather==='暴雨'?'雨把油纸敲得噼啪响，信角洇开一小块。':w.weather==='浓雾'?'雾里有人清了清嗓子，听着近得很。':
    ({海港:'风里有一股松焦油味，跟信封上的一样。',沙漠边城:'风一吹，信纸的折缝里又滚出几粒沙。',密林:'头顶的叶子沙沙地响，近处一根枯枝轻轻折断了。',山地:'山风掀起信角，几粒碎石顺着坡道一路滚了下去。'})[w.climate];
  const speech=replies.get(p.contact) ?? '回去要是有人问起，我该怎么说？您要再想想，我也能等。';
  return {place:w.location,objective:p.event+' · 查清眼前的异状',
    narration:w.time+'，'+w.location+'。'+air+'一个陌生人伸出手，掌心躺着半截封绳，跟信上拆下来的那截一个颜色。对方望了望你，又望向'+siteFor(w)[0]+'的方向。',
    memory:'本地序幕。'+p.event+'，'+p.stake+' 攥着同色封绳的陌生人问你：“'+speech+'”',speaker:'陌生人',speech,clue:'',ledgerDelta:[],
    choices:['迎战','调查现场','与附近的人交谈']};
}
