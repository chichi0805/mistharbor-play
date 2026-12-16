// Local, single-action intent routing. No roll, target or modifier ever comes from player text.
const attributes = new Map([
  ['力量', 'str'], ['敏捷', 'dex'], ['体质', 'con'],
  ['智力', 'int'], ['感知', 'wis'], ['魅力', 'cha'],
]);
const methods = [
  ['cha', /说服|游说|劝说|交涉|谈判|威吓|恐吓|威慑|欺骗|哄骗|诈降|佯装|假装|装作|伪装|模仿|挑衅|激怒|虚张声势|表演|套话/],
  ['con', /屏(?:住)?呼吸|屏息|憋气|闭气|忍耐|忍受|强忍|耐力|抵御严寒|抵抗毒性/],
  ['str', /扯动|拉扯|猛拉|拉动|拽|掀翻|推倒|推翻|推开重|举起重|搬动|搬开|扛起|拖动|撞开|撞倒|撬开|挣脱|攀爬|攀登|游泳/],
  ['int', /倒影|反光|折射|机关|杠杆|设计|计算|推理|推断|分析|调查|研究|鉴定|破解|解读|回忆|推演|辨识|奥秘/],
  ['dex', /潜行|潜入|潜伏|悄悄|蹑手蹑脚|躲藏|隐匿|开锁|攀绳|荡过|荡到|翻越|跳跃|跃过|滑过|翻滚|绕后|绊倒|闪身|平衡|杂技/],
  ['wis', /观察|聆听|倾听|细听|侧耳|听听|查看|察看|检查|侦察|侦查|探查|搜寻|搜索|辨认|追踪|洞察|感知|预判|时机|风向|潮汐|看清|找线索|寻找线索|寻找弱点/],
];

function attribute(text, fallback) {
  const named = text.trim().match(/^(力量|敏捷|体质|智力|感知|魅力|str|dex|con|int|wis|cha)/)?.[1];
  if (named) return attributes.get(named) ?? named;
  return methods.find(([, pattern]) => pattern.test(text))?.[0] ?? fallback;
}

// Explicit commands disambiguate a turn. Unavailable commands never turn into another action.
const commands = {
  攻击: ['engage', 'attack'], 迎战: ['engage', 'attack'], 药水: ['potion', 'potion'],
  借势: [null, 'terrain'], 防御: [null, 'guard'], 撤离: [null, 'flee'], 交涉: [null, 'parley'],
  战技: [null, 'stunt'], 观察: [null, 'observe'], 检定: ['check', null],
  短休: ['rest', null], 对话: ['narrate', null],
};
function command(text, combat) {
  const key = Object.keys(commands).find(word => text.startsWith('/' + word));
  if (!key) return;
  const kind = commands[key][combat ? 1 : 0];
  if (kind === 'stunt' || kind === 'check') {
    return { kind, stat: attribute(text.slice(key.length + 1), combat ? 'dex' : 'wis') };
  }
  if (kind) return { kind };
}

const quotation = /“[^”]*(?:”|$)|「[^」]*(?:」|$)|『[^』]*(?:』|$)|‘[^’]*(?:’|$)|"[^"]*(?:"|$)|'[^']*(?:'|$)/g;
const conditional = /如果|倘若|假如|假设|万一|要是|除非|一旦|否则|若是|^若/;
const reported = /转述|引用|否认|声称|提到|问道|询问|打听|聊起|告诉|命令|喊道|说道|说[:，,]|(?:我|他|她|你)问/;
const negation = /不|没|无意|拒绝|别|禁止|避免|停止|放弃|取消|打消|绝非|并非|不要|暂缓|阻止|劝阻/;
const question = /能否|是否|可否|能不能|可以吗|该不该|为什么|为何|如何|怎么|会怎样|会发生|想知道|吗$|呢$|还是/;
const preface = /^(?:我(?:们)?|咱们?|现在|马上|立刻|直接|主动|继续|先|就|想要|想|要|打算|决定|准备|选择|尝试|试着|试图|开始|进行|然后|接着|再|赶紧|迅速|小心地|仔细地|仔细|认真|悄悄地|毫不犹豫地)+/;
const attack = /^(?:(?:对|向|朝|和|跟|与|瞄准|锁定|冲向)[^的问说谈查]{1,12}?)?(?:冲上去|冲过去|上前|扑上去|主动)?(?:发动|发起|展开|进行|开始|全力)?(?:一(?:次|轮)|普通|近身|正面)?(?:攻击|进攻|迎战|接战|开战|交战|战斗|还击|出击|动手|开打|反击|迎击|突袭|袭击|出手攻击|挑战|打他|打它|打怪|揍他|打倒)/;
const observe = /^(?:观察|聆听|倾听|细听|侧耳|听听|侦察|侦查|探查|查看|察看|检查|分析|寻找弱点|辨认|盯住|寻找破绽|看清|洞察)/;
const stunt = /利用|借助|借着|借力|借势|借浪|借潮|借风|借.*(?:绳|栏|墙|掩护)|顺势|顺着|诱导|引诱|倒影|反光|扯动|拉扯|掀翻|撞倒|推倒|绊倒|翻滚|跃过|绕后|声东击西|诈降|假装|装作|佯装|挑衅|激怒|屏息|憋气|屏住呼吸/;

function action(clause, combat) {
  const verb = clause.replace(preface, '');
  if (!verb) return;
  if (observe.test(verb)) return combat ? { kind: 'observe' } : { kind: 'check', stat: attribute(verb, 'wis') };
  if (negation.test(verb) || question.test(verb)) return;
  if (/^(?:喝药|服药|(?:喝|饮|服|用|使用|消耗)(?:下|掉|用)?(?:一瓶|一口|一份)?(?:治疗|生命|恢复)?(?:药水|药剂))/.test(verb)) {
    return { kind: 'potion' };
  }
  if (combat) {
    if (/^(?:借势|借用地势|利用地形$)/.test(verb)) return { kind:'terrain' };
    if (/^(?:逃跑|逃离|逃走|逃脱|撤离|撤退|撤出|脱离战斗|离开战场|转身就跑|开溜|跑路)/.test(verb)) return { kind: 'flee' };
    if (/^(?:防守|防御|格挡|抵挡|挡住|招架|架盾|举盾|举起盾|闪避|躲避|保护自己|摆出防御)/.test(verb)) return { kind: 'guard' };
    if (stunt.test(verb)) return { kind: 'stunt', stat: attribute(verb, 'dex') };
    if (/交涉|谈判|求和|议和|讲和|说服|劝说|劝降|劝和|停战|和谈|请求休战|劝退|劝他住手/.test(verb)) return { kind: 'parley' };
  } else {
    if (/^(?:短休|短暂休息|休息一下|休息片刻|休整片刻)/.test(verb)) return { kind: 'rest' };
  }
  if (attack.test(verb) && !/攻击(?:我|力|性|者|过|的|时)|进攻(?:我|的|时)|防止|被|让|请/.test(verb)) {
    return { kind: combat ? 'attack' : 'engage' };
  }
  if (!combat) {
    const stat = methods.find(([, pattern]) => pattern.test(clause))?.[0];
    if (stat) return { kind: 'check', stat };
  }
}

export function parseIntent(text, inCombat = false) {
  const fallback = { kind: inCombat ? 'unknown' : 'narrate' };
  if (typeof text !== 'string') return fallback;
  const input = text.normalize('NFKC').trim().toLowerCase();
  if (input.startsWith('/')) return command(input, inCombat) ?? fallback;
  const plain = input.replace(quotation, '').replace(/[^\S\n]+/g, '');
  for (const sentence of plain.split(/(?<=[。.!?\n])/)) {
    if (sentence.endsWith('?') || conditional.test(sentence) || reported.test(sentence)) continue;
    for (const part of sentence.split(/[。.,!;、\n]|而是|改为|转而|但是/)) {
      const intent = action(part, inCombat);
      if (intent) return intent;
    }
  }
  return fallback;
}
