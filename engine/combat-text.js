// Presentation only. Read the settled turn without advancing clocks, consuming
// dice, changing the ledger or introducing facts for a later storyteller.
const districts = {
  沉钟码头:['水声钻过板缝，听来近得就在脚下。','潮头拍过岸脚，系船的缆索一下子绷紧了。','远处的船板吱呀一响，尾音落进了水里。'],
  盐灯街:['街角的灯链轻轻碰响。','沿街的檐口把脚步声送了回来。','盐粒在你鞋底碾出细碎的声响。'],
  旧钟楼:['钟楼深处传来齿轮咬合的闷响。','你的脚步在塔下转了一圈，才渐渐散去。','头顶传来一声低鸣，像有人碰了钟腹。'],
  守雾灯塔:['崖下的涛声陡然高过了你的呼吸。','一阵咸腥气从礁石间涌了上来。','浪花撞碎在远处的崖壁上。'],
  流沙驿站:['驿站檐下的铜铃响了半声。','细沙挤进靴边，脚下窸窣作响。','远处传来驼铃声，很快又听不清了。'],
  赤陶集市:['陶罐相互轻碰，脆响穿过市集。','近处的遮棚轻轻一抖。','砂砾在陶砖上滚过，沙沙作响。'],
  日轮神殿:['殿前的石阶把动静传得很远。','一声回响绕过神殿的立柱。','脚下石坪的余震一直传到鞋底。'],
  烽火台:['台下空旷，连呼吸声都格外分明。','砂砾沿着台阶跳落。','高台那头传来风穿过石隙的声音。'],
};

const foes = {
  潮影:{
    arrival:['潮影在一道水声里聚成形，挡住了去路。','潮影贴着地面涌近，潮声也跟着逼到了脚边。','冰凉的水气扑面而来，潮影已近在咫尺。'],
    impact:['你这一击撞进潮影，水声骤然散开。','你击中了潮影，密实的水声忽然断了一截。','潮影挨了这一下，边缘溅开一圈细小的水珠。'],
    ebb:['潮影的轮廓已经聚不拢了。','那团潮影越来越薄，水声也接续不上了。'],
    end:['潮影终于散了，只剩一阵细密的水响。','最后一股潮声退去，潮影再没能聚起来。'],
  },
  盐灯魅:{
    arrival:['盐灯魅飘近时，一股焦咸味掠过鼻尖。','一串细碎的爆响由远而近，盐灯魅追了上来。','盐灯魅在近处打了个旋，空气里满是盐味。'],
    impact:['你打中了盐灯魅，盐晶簌簌落下。','盐灯魅被你击得一晃，碎盐在地上弹跳。','你这一击落到实处，盐灯魅发出一声尖细的颤鸣。'],
    ebb:['盐灯魅忽高忽低，已经稳不住了。','盐灯魅只剩断断续续的颤鸣。'],
    end:['盐灯魅终于散作一阵盐尘，四下安静了。','最后一声脆响过后，盐灯魅再没能聚形。'],
  },
  铜钟守卫:{
    arrival:['铜钟守卫每近一步，你都能听见一声闷钟。','一阵低沉的共鸣贴地传来，铜钟守卫拦住了你。','铜钟守卫转过身，身上的铜片彼此磕碰。'],
    impact:['你打中了铜钟守卫，嗡鸣震得耳根发麻。','这一击让铜钟守卫晃了晃，铜响迟迟不散。','你击中铜钟守卫，回声里夹着一记钝响。'],
    ebb:['铜钟守卫的步调乱了，每挪一步都拖着沉重的回音。','铜钟守卫勉强维持着平衡，铜片响成一片。'],
    end:['铜钟守卫终于停了下来。余音散尽，再没有新的脚步声。','铜钟守卫失去了支撑，沉重地坐倒在地。'],
  },
  雾中猎手:{
    arrival:['脚步声在很近的地方停住。雾中猎手到了。','布料摩擦的轻响泄露了雾中猎手的来路。','雾中猎手悄无声息地拦在了你面前。'],
    impact:['雾中猎手被你击中，脚步重重一顿。','你这一击追上了雾中猎手，逼出一声闷哼。','雾中猎手没能躲过你这一击，落脚的声响乱了。'],
    ebb:['雾中猎手的呼吸变得短促，脚下不再轻快。','雾中猎手勉强站住，步子已有些虚浮。'],
    end:['雾中猎手支撑不住，跪倒在地。交锋结束了。','雾中猎手终于倒下，追逐你的脚步声停了。'],
  },
};

// These describe the approach actually used. They never promise a bonus or
// reveal an action the enemy has not yet taken.
const stunts = {
  str:[
    ['你猛然发力，撞乱了对方的节奏，跟上的一击也打中了。','你借着那股冲势压过去，打得对方身形一晃。'],
    ['你一发力，对方就让开了，力气全落在空处。','你竭力想打破僵局，对方却纹丝不动。'],
  ],
  dex:[
    ['你轻巧地错开脚步，出其不意地打中了对方。','你顺势一转，对方还没跟上，便已挨了一记。'],
    ['你试着换个方位，对方却始终跟得上。','你落脚稍迟，原先的空当已经合拢。'],
  ],
  con:[
    ['你熬过那阵不适，沉住气还了一击，正中对方。','你稳住呼吸，撑到对方势头稍缓，终于打中。'],
    ['你想再多撑一会儿，气息却先乱了。','胸口一紧，你没能把这股劲维持到最后。'],
  ],
  int:[
    ['对方果然照你预想的那样动了。你等的正是这片刻，出手便中。','局面顺着你的盘算走，等对方察觉，已经挨了你一击。'],
    ['对方压根没顺着你的思路走，预想中的破绽没有出现。','你算准了距离，却错估了时机，这番布置没能奏效。'],
  ],
  wis:[
    ['你从细微的动静中辨出时机，出手正中对方。','你等到那声轻响再次出现，果然打了个正着。'],
    ['动静太杂，你没能分出哪一下才是机会。','你以为听准了节奏，出手时却差了半拍。'],
  ],
  cha:[
    ['你的虚张声势奏效了。对方稍一迟疑，便挨了你一击。','你引开对方的注意，趁那点空隙打了个正着。'],
    ['你的声势没能唬住对方。','你试着引开对方的注意，却没等到预想中的迟疑。'],
  ],
};

const intentions = {
  试探:['对手试探着逼近','对方忽近忽远'],
  蓄势:['对方攒着一股劲压来','对手先缓了缓才发力'],
  猛攻:['对手来势汹汹','对方骤然发难'],
  收势:['对方放缓了节奏','对手的攻势渐缓'],
  封路:['对手贴着退路逼来','对方抢到了去路上'],
  迟疑:['对方迟疑片刻','对手的动作慢了一拍'],
  迂回:['对手绕了过来','对方从侧旁逼近'],
};

const positions = {
  借柱藏身:'你借柱藏身，把喧响都隔在柱子的另一面。',
  踏水佯动:'你踏水佯动。水声向前荡开，人却已换了位置。',
  藏入雾中:'你藏入雾中，衣摆掠过的雾气缓缓合拢。',
  循声换位:'你在黑暗里循声换位，重新辨清了对方所在的方向。',
  错步让道:'你沿着湿滑的板缝错步让道，桥板在脚下轻轻回弹。',
  占住隘口:'你抢先占住隘口，把狭窄的通道留在身侧。',
  抢占高点:'你抢占高点，底下的动静终于有了清楚的来处。',
  拉开距离:'你借着空旷的地势拉开距离，终于有了转身的余地。',
};

function atmosphere(w) {
  if (w.outdoors === false) return ['屋里回音很近，几乎贴着耳朵。','屋外的声响隔着墙，听来很远。','你的呼吸在墙间来回激荡。'];
  const lines = [];
  if (w.physics?.sheltered) lines.push('背风处还留着一小片安静。');
  else if (w.weather === '暴雨') lines.push('雨点敲得四下轰响。','雨水顺着你的下巴往下淌。','雨声几乎吞没了脚步声。');
  else if (w.weather === '浓雾') lines.push('雾气沉沉压着四周。','冷雾贴上脸颊，远处的动静也像隔了层布。');
  else if (w.physics?.wind >= 5) lines.push('急风掀动你的衣摆。');
  if (w.illumination === '黑暗') lines.push('黑暗里，细微的响动也格外分明。','眼前漆黑，你只能凭声音辨认远近。');
  else if (w.illumination === '昏暗') lines.push('微光里，远近的轮廓混在了一起。');
  if (w.terrain === '狭道') lines.push('狭道里，脚步声叠在了一起。');
  if (w.terrain === '湿滑栈桥') lines.push('脚下湿滑的桥板轻轻一颤。');
  if (w.terrain === '高处') lines.push('高处的回音迟了片刻才传上来。');
  if (w.terrain === '开阔地') lines.push('四下空旷，声音传得很远。');
  if (w.physics?.water >= 6 && w.terrain !== '高处' && !w.physics.sheltered) lines.push('鞋底溅起细碎的水花。');
  if (w.physics?.cold >= 35) lines.push('寒意顺着指节爬上来。');
  if (w.physics?.heat >= 35) lines.push('热气一阵阵地往脸上扑。');
  if (w.physics?.fatigue >= 50) lines.push('你的脚步渐渐沉了。');
  if (w.climate === '密林') lines.push('枝叶沙沙作响。');
  if (w.climate === '山地') lines.push('山间的回声慢慢沉下去。');
  const location = w.location ?? w.district;
  if (Object.hasOwn(districts,location)) lines.push(...districts[location]);
  return lines;
}

// Each selection starts at a stable offset. Prefer fragments absent from the
// last few turns, then reuse the least recent one if the whole bank was used.
function phrases(state, round) {
  const recent = (state.history ?? []).slice(-6).map(row => row.narration ?? '');
  let offset = round + recent.length;
  return lines => {
    if (!lines?.length) return '';
    const start = offset++ % lines.length;
    let best = '', oldest = Infinity;
    for (let n=0;n<lines.length;n++) {
      const line = lines[(start + n) % lines.length];
      const last = recent.findLastIndex(text => text.includes(line));
      if (last < 0) return line;
      if (last < oldest) { best = line; oldest = last; }
    }
    return best;
  };
}

// The final outcome may mask an earlier hit (e.g. both sides connected but
// the hero fell). Read actual strike records, never guess from the initiative.
function strikes(events,kind) {
  const attacks = [];
  for (const event of events) {
    const match = /^第 \d+ 回合 · (.+?)攻击 · .*? · (未命中|重击|命中)(?: · |$)/u.exec(event);
    if (match) attacks.push({ actor:match[1], outcome:match[2] });
  }
  const hero = kind === 'attack' && attacks[0]?.actor === '你' ? attacks.shift().outcome : '';
  return { hero, enemy:attacks[0]?.outcome };
}

function incoming(hit, intent, name, pick) {
  const lead = Object.hasOwn(intentions,intent) ? pick(intentions[intent]) : name + pick(['逼了上来','紧跟着出手','来得很快']);
  if (hit === '未命中') return lead + pick([
    '，这一击从你身旁掠过。','，却扑了个空。','，擦着你的衣角过去了。','，没能碰到你。','，这一击终究落空了。',
  ]);
  if (hit === '重击') return lead + pick([
    '，沉重的一击震得你双耳嗡鸣。','，你结结实实挨了记重击，眼前一白。','，一记重击让你连气都喘不上来。',
  ]);
  if (hit === '命中') return lead + pick([
    '，你挨了一下，痛意随即传开。','，这一击打得你脚下一晃。','，你没能全身避开，身上一阵钝痛。','，你来不及避让，硬吃了这一击。','，这一击打中了你，气息顿时一滞。',
  ]);
  return '';
}

function aftermath(state,outcome) {
  if (state.combat || state.defeated || outcome === 'defeat') return [];
  const first = {
    truce:'询问对方为何拦路', escaped:'聆听身后的动静', victory:'调查交手处留下的痕迹',
  }[outcome] ?? '调查现场';
  return [first,'与附近的人交谈','观察四周'];
}

export function combatText({state,before,action,result,conditionsAtRoll}) {
  const { events = [], outcome } = result;
  const { scene, world, hero, combat } = state;
  const w = conditionsAtRoll ?? world;
  const kind = action.kind;
  const enemy = before?.enemy ?? combat?.enemy;
  const raw = enemy?.name ?? action.enemy;
  const name = /^[\p{L}· -]{1,24}$/u.test(raw ?? '') ? raw : '对手';
  const foe = Object.hasOwn(foes,name) ? foes[name] : {};
  const round = before?.round ?? combat?.round ?? 1;
  const pick = phrases(state,round);
  const hits = strikes(events,kind);
  const parts = [];
  const say = lines => parts.push(pick(lines));
  const ended = ['defeat','victory','truce','escaped'].includes(outcome);
  const fatal = outcome === 'defeat' || state.defeated;
  const lostLight = events.some(event=>event.startsWith('光源失效 ·'));
  const fizzled = kind === 'light' && action.light === '普通火把' && w.light === '无' && lostLight;
  const active = combat?.enemy;
  const hurt = active && enemy && active.hp < enemy.hp;

  if (kind === 'engage' || kind === 'observe' || (round % 3 === 0 && !['light','terrain'].includes(kind))) say(atmosphere(w));
  switch (kind) {
    case 'engage':
      say(foe.arrival ?? [name+'挡住了你的去路。','你和'+name+'迎面撞上。',name+'已逼到近前。']);
      if (!hits.enemy && !combat?.enemyFirst && !fatal) {
        say(['你先一步站稳，接下来由你出手。','对方还没来得及动，你已抢得先机。','你先察觉了动静，主动权在你手里。']);
      } else if (!hits.enemy) parts.push(name+'先动了。');
      break;
    case 'attack':
      if (hits.hero === '重击') say([
        '你的重击落在'+name+'身上，连回声都透着沉劲。','你打出一记重击，'+name+'的架势顿时散了。','一记重击震得'+name+'连连后退。',
      ]);
      else if (hits.hero === '未命中' || outcome === 'miss') say([
        '你出手时，'+name+'已让开了半步。','你这一击落了空，只听见衣袖带起的风声。','你晚了半拍，没能碰到'+name+'。','你抢上前去，出手却落在空处。','你扑了个空，身前只余一阵凉意。',
      ]);
      else if (hits.hero === '命中' || hurt || outcome === 'hit' || outcome === 'victory') say(foe.impact ?? [
        '你这一击结结实实打中了'+name+'。','你追上'+name+'，打得对方一晃。','你击中'+name+'，对方的节奏乱了一瞬。',
      ]);
      else parts.push('你向'+name+'发起攻势。');
      break;
    case 'guard':
      say(['你稳住身形，等对方先动。','你收住攻势，守在原处。','你守得很沉，任凭对方逼近。','你压下抢先出手的念头，凝神应对。']);
      break;
    case 'stunt': {
      const success = outcome === 'success' || outcome === 'victory' || hurt ||
        events.some(event=>event.includes('临机应变 · 伤害') || /临机应变.+检定.+ · 成功/.test(event));
      const bank = Object.hasOwn(stunts,action.stat) ? stunts[action.stat] : stunts.dex;
      say(bank[success ? 0 : 1]);
      break;
    }
    case 'potion':
      if (events.some(event=>/恢复 0 HP/.test(event))) parts.push('药水咽了下去，伤痛却没能缓解。');
      else say(['你咽下药水，身上的疼痛缓了些。','药水滑过喉咙，紧绷的身体松了几分。','你匆匆喝下药水，气息稍稍稳了。']);
      break;
    case 'observe':
      say(['你按住出手的冲动，记下了'+name+'动作间的停顿。','你仔细分辨'+name+'的节奏，终于听出了其中的变化。','你留心着接连几次细小的动静，渐渐摸清了对手的路数。']);
      break;
    case 'terrain': {
      const label = before?.tactics?.opportunity?.label ?? '';
      if (Object.hasOwn(positions,label)) parts.push(positions[label]);
      else if (/^[\p{L}]{2,14}$/u.test(label)) parts.push('你顺势'+label+'，占住了有利的位置。');
      else say(['你借着周围的地势，稳住了自己的位置。','你抓住眼前的机会，借地利重新站稳。']);
      break;
    }
    case 'light':
      if (fizzled) parts.push('火苗刚冒头，便被暴雨浇灭了。');
      else if (action.light === '无') parts.push('你收起火把，身边那圈火光随之消失。');
      else if (action.light === '魔法火把') parts.push('魔法火把亮了起来，照清了近处的动静。');
      else parts.push('普通火把燃了起来，暖光在你身边摇晃。');
      break;
    case 'parley':
      if (outcome === 'truce') say([
        '你提出停战。片刻的沉默之后，'+name+'也停了手。','你的话终于让'+name+'停下。双方都收住了攻势。','你把休战的意思说清，'+name+'也不再进逼。交锋就此止住。',
      ]);
      else say(['你提出停战，'+name+'却没停下。','你的劝说没能换来停战。','你开口争取和谈，对方却毫无收手的意思。']);
      break;
    case 'flee':
      if (outcome === 'escaped') say([
        '你终于甩开了'+name+'，直到身后的动静远去，才敢放慢脚步。','你找到了脱身的空隙，'+name+'没有追上来。','你撤出了这场交锋。身后渐渐安静，心却还跳得很快。',
      ]);
      else say(['你刚想脱身，去路又被'+name+'截住。','你试着退走，却没能甩开'+name+'。','你朝退路挪去，对方仍紧跟不放。']);
      break;
    default: parts.push('你和'+name+'仍在周旋。');
  }

  if (hits.enemy && !['truce','escaped'].includes(outcome)) {
    parts.push(incoming(hits.enemy,before?.tactics?.intent,name,pick));
  }
  if (kind === 'guard' && events.some(line=>line.includes('防御反击 · 伤害'))) {
    if (combat?.tactics?.prepared === '化解猛攻') parts.push('你化解了这阵猛攻，趁势反击，夺回了主动。');
    else say(['你抓住这瞬间反击得手。','你趁势反击，打了对方一个措手不及。','你立刻还了一击，正中对方。']);
  }
  if (fatal) {
    say(['你再也撑不住，膝头一软，倒在了地上。','眼前的景物渐渐暗去。你失去支撑，倒了下去。','你试着站稳，身体却不听使唤地倒了下去。']);
  } else if (outcome === 'victory') {
    say(foe.end ?? [name+'终于倒下，这场战斗结束了。',name+'已无力继续交锋。你赢了。']);
    if (events.some(line=>line.startsWith('战利品 · ') && line.endsWith('已放入背包'))) {
      parts.push('你收好了这场交锋的战利品。');
    }
  } else if (!ended && hero.hp * 4 <= hero.maxHp && hits.enemy && hits.enemy !== '未命中') {
    say(['你勉强稳住，连呼吸都带着痛。','你还站着，只是双腿已经发颤。','你勉力撑住，眼前一阵阵发黑。']);
  } else if (!ended && hurt && active.hp * 4 <= active.maxHp) {
    say(foe.ebb ?? [name+'已经摇摇欲坠。',name+'勉强站稳，动作迟滞下来。']);
  }
  if (events.some(event=>event.startsWith('光源耗尽 ·'))) parts.push('普通火把烧尽了，最后一点火星悄然熄灭。');
  else if (lostLight && !fizzled) parts.push('雨水浇灭了普通火把。');

  return {
    place:scene?.place || world.location || world.district || '交锋处',
    objective:scene?.objective || '查清眼前的异样',
    narration:parts.filter(Boolean).join(''),
    speaker:'', speech:'', clue:'', ledgerDelta:[],
    memory:state.memory?.trim() ? state.memory : '冒险者在此遭遇了'+name+'。',
    choices:aftermath(state,outcome),
  };
}
