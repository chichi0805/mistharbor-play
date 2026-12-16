// Reading aids, never assertions about the solution. Only use a cue if it
// already occurs in this adventure's public opening or in a revealed clue.
const openings = new Map(Object.entries({
  空船归港:'白鸥号 黄铜名牌盒 绞盘油槽 黄铜屑 铜屑 红绒',
  一夜花潮:'蓝花 白砂 细白砂 花根',
  双份遗嘱:'遗嘱 封蜡 装订线',
  失窃的星座:'七颗星 玻璃珠 焦圈',
  送葬请柬:'请柬 订金袋 鱼骨袖扣',
  搁浅的鲸馆:'巨鲸 登记簿 湿脚印',
  纸船来信:'纸船 求援信 指印',
  琥珀候鸟:'琥珀鸟像 脚环 尾羽 苔泥',
  海王的欠单:'贝壳冠 契约 穿线孔',
  逃走的房子:'木屐 木脚印 圆钉印 钉眼',
  潮沟竞技会:'浮标 断桨 终点彩带 布眼',
  月下拍卖:'空钱匣 软木屑 旧库签',
  逆生的果园:'彩绘石板 凹点 发烫的小孔',
  最后一班渡船:'船票 红门 细孔',
  无声的首演:'空剧场 指挥谱 湿指印',
  灯油封锁:'调令 铜莲花 铜莲',
  银鳞疫信:'驱逐名单 银鳞 封蜡 蓝穗 黄穗',
  棋盘上的围城:'白子 铁门 街名',
  深海孵房:'壳屑 摇篮 贝片',
  第十三席:'表决印 十三票 吸墨纸 印点',
  岩下敲门声:'旧矿图 石粉 敲击声',
  漂浮的集市:'银盒 浅坑 磨痕',
  折翼信差:'黄铜信鸥 信筒 金丝 三色蜡末',
  雪落盐仓:'冰墙 霜线 手印',
}));
const friends = '乌洛 索玛 阿笛 伊戈 葵林 辛姑 蒲恩 杜梨 阿苓 弥文 艾珂 玛丝'.split(' ');
const anonymous = /陌生|无名|不明|未知|不详|看不清|神秘|黑影|兜帽|蒙面|蒙着|遮面|遮脸|蒙脸|低语|声音|匿名|^(?:stranger|unknown|narrator|someone|anonymous|masked)\b/iu;
const generic = /^(?:玩家|角色|主角|旁白|地下城主|守灯人|掌柜|船员|船长|旅人|商人|路人|上次的谈话|最先发现异常的人|委托人|旧识|当地人|有人|对方|大家|这里|那里|附近|现场|街边|屋内|室内|室外|码头|旅馆|酒馆|茶馆|船上|海港|山地|密林|线索|证据|物证|物品|委托|消息|目标|痕迹|调查|金币|火把|药水|口粮|the|you|me|hero|player|npc|merchant|clue|item|tavern)$/iu;
const nameChars = /^[\p{Letter}\p{Number}\p{Mark} ·・'’&_.-]+$/u;
const word = /[\p{Script=Latin}\p{Mark}\p{Number}_]/u;
const entities = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'};
const escape = s => s.replace(/[&<>"']/g, ch=>entities[ch]);
const string = x => typeof x==='string' ? x : '';
const array = x => Array.isArray(x) ? x : [];

// Avoid guessing keywords from unstructured model prose. A named exhibit or
// a short label on a public clue card is stronger evidence than repetition.
function clueTerms(value,turn,add) {
  const clue=string(value).trim().slice(0,250);
  if(!clue)return;
  for(const match of clue.matchAll(/「([^」\n]{2,24})」|《([^》\n]{2,24})》|“([^”\n]{2,24})”|"([^"\n]{2,24})"./gu)){
    add('clue',match[1]||match[2]||match[3]||match[4],turn);
  }
  const label=clue.replace(/^(?:线索|物证|发现)[：:]\s*/u,'').split(/[：:。；;\n]/u,1)[0].trim();
  if(label.length<=20 && !/有人|发现|没有|看到|需要|可以|了|是|在|^(?:a|the|you)\s/iu.test(label) &&
     /(?:钥匙|密信|指印|手印|脚印|封蜡|血迹|碎片|手稿|残页|图纸|账簿|印章|徽记|吊坠|地图|纹章|\b(?:key|seal|map|letter|ledger|sigil))$/iu.test(label)){
    add('clue',label,turn);
  }
}

// Compile once per public snapshot. Walk literal characters, never a pattern
// supplied by the player or model. Turn numbers in the UI start at one.
export function storyHighlighter(state) {
  const history=array(state?.history),now=Math.max(1,history.length);
  const root=new Map();
  function add(kind,raw,turn=1) {
    const term=string(raw).trim();
    if(term.length<2 || term.length>40 || !nameChars.test(term) || !/\p{Letter}/u.test(term) || /^.$/u.test(term) ||
       generic.test(term) || (kind==='person'&&anonymous.test(term)))return;
    let node=root;
    for(const ch of term){
      const key=ch.toLowerCase();
      if(!node.has(key))node.set(key,new Map());
      node=node.get(key);
    }
    // A name can have two roles. The earlier one must remain available
    // when the same string later becomes the title of a collected item.
    const seen=node.get('')??new Map();
    seen.set(kind,Math.min(turn,seen.get(kind)??Infinity));
    node.set('',seen);
  }
  function person(value,turn){
    if(!anonymous.test(string(value)))add('person',string(value).split(/[（(]/u,1)[0],turn);
  }
  const p=state?.prologue,book=state?.preface;
  const prose=array(book?.paragraphs).map(string).join('\n');
  person(state?.hero?.name);
  person(p?.contact);
  for(const friend of friends)if(string(p?.bond).includes(friend)&&prose.includes(friend))person(friend);
  const cues=openings.get(book?.title??p?.event)?.split(' ')??[];
  for(const cue of cues){
    if(prose.includes(cue))add('clue',cue);
    else if(string(p?.clue).includes(cue))add('clue',cue,p?.followup?now:1);
  }
  const revealedAt=row=>Number.isInteger(row?.turn)?Math.max(1,row.turn):now;
  for(const item of array(state?.storyItems))add('item',item?.name,revealedAt(item));
  const expedition=state?.expedition;
  for(const route of array(expedition?.routes)){
    if(/^route[0-3]$/.test(route?.key))add('place',route.title);
  }
  for(const archive of array(expedition?.archives)){
    const turn=revealedAt(archive);
    add('clue',archive?.site,turn);
    add('place',archive?.location,turn);
  }
  add('place',state?.world?.location||state?.world?.district,now);
  add('place',state?.scene?.place,now);
  add('clue',expedition?.site,now);
  clueTerms(p?.clue,p?.followup?now:1,add);
  history.forEach((entry,i)=>{
    const turn=i+1;
    person(entry?.speaker,turn);
    add('place',entry?.place,turn);
    add('place',entry?.district,turn);
    clueTerms(entry?.clue,turn,add);
    if(entry?.source==='intro'){
      const text=string(entry.narration);
      for(const cue of cues)if(text.includes(cue))add('clue',cue,turn);
      // Preserve the two names printed by courier scenes in pre-1.7 saves.
      if(text.includes('封绳'))add('clue','封绳',turn);
      add('clue',text.match(/又望向([^。！？\n]{2,20})的方向/u)?.[1],turn);
    }
  });

  return function highlight(text,through=now){
    const raw=string(text);
    if(!root.size||!raw)return escape(raw);
    const letters=Array.from(raw);
    const limit=Math.min(5,2+Math.floor(letters.length/32));
    const used=new Set();
    let html='',start=0;
    for(let i=0;i<letters.length&&used.size<limit;i++){
      if(word.test(letters[i])&&word.test(letters[i-1]??''))continue;
      let node=root,best;
      for(let j=i;j<letters.length;j++){
        node=node.get(letters[j].toLowerCase());
        if(!node)break;
        const roles=node.get('');
        if(!roles||word.test(letters[j])&&word.test(letters[j+1]??''))continue;
        for(const [kind,at] of roles){
          if(at<=through){best={kind,end:j+1,roles};break;}
        }
      }
      if(!best)continue;
      if(!used.has(best.roles)){
        html+=escape(letters.slice(start,i).join(''));
        html+='<mark class="term term-'+best.kind+'">'+escape(letters.slice(i,best.end).join(''))+'</mark>';
        used.add(best.roles);
        start=best.end;
      }
      i=best.end-1;
    }
    return html+escape(letters.slice(start).join(''));
  };
}
