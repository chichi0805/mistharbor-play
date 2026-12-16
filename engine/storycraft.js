import { cards } from './scene-cards.js';
import { detached } from './calendar.js';

// Match the player's present intent, never keywords in a model's hidden notes.
// Only vetted prose crosses this boundary. A beat has no rules authority.
function select(state,input,action,opening,outcome){
  const w=state.world,beat=state.direction?.recent?.at(-1);
  const question=/[?？]|[问说聊谈]|谁|哪儿|怎么|什么|为何|为什么/.test(input);
  if(detached(state))return question?'free.talk':'free.activity';
  if(opening)return w.climate!=='海港'||!w.outdoors||w.district!=='沉钟码头'?'first.distant':'first.onsite';
  if(beat==='closure')return 'close';
  if(outcome==='failure')return 'check.failure';
  if(beat==='encounter'||action?.destination)return 'travel';
  if(/撒谎|哄骗|假扮|谎称|佯装|诈称/.test(input))return 'npc.lie';
  if(/讨价|还价|出价|开价|金币换|交易|交换|成交|便宜点/.test(input))return 'npc.bargain';
  if(question||/^\/对话/.test(input))return 'npc.question';
  if(/奥术|法术|施法|魔力|魔法|咒文|符文|神术|祈祷/.test(input))return 'magic';
  if(action?.physical||action?.present||/绳|撬|垫|点燃|塞住|试探|浸湿|用.{1,8}把/.test(input))return 'use';
  if(action?.stat==='cha'||beat==='witness')return 'npc.conversation';
  if(action?.kind==='check')return outcome==='success'?'check.success':'check.open';
  if(action?.wait||action?.kind==='rest'||beat==='pause')return 'quiet';
  if(beat==='turn'||beat==='urgent')return 'urgent';
  if(beat==='echo')return 'past';
  return 'default';
}

function training(role){
  if(/牧师|祭司|圣武士/.test(role))return '留意仪式里的禁忌或信徒怎样称呼神明。神是否回应，不能由叙述许诺。';
  if(/法师|术士|学者/.test(role))return '留意材料、刻线或施术留下的痕迹。辨认魔法仍需要相应依据。';
  if(/游侠|巡林|德鲁伊/.test(role))return '留意足迹、风向或小兽的反常举动。';
  if(/游荡|盗贼|斥候/.test(role))return '留意人群里谁能看见谁，或经常开合留下的磨痕。';
  if(/吟游|乐师/.test(role))return '留意地方口音、曲调或一个突然被人改掉的称呼。';
  return '从角色做过的行当里挑一个他熟悉的细节。';
}
export function sceneNotes(state,input,action,opening,outcome){
  const key=select(state,input,action,opening,outcome);
  const [note,...rest]=cards[key];
  return {
    演出:note,
    ...(rest.length?{笔法参考:rest.join(' '),边界:'示例只示范说话的节奏。禁用示例中的人、事、道具和原句，不能当作团档。'}:{}),
    落笔:'用第二人称，像在桌边主持剑与魔法的冒险。先接玩家的原话和做法。写清方位、动作及可感知的后果。NPC有自己的打算，可以说不知道。停在下一次决定前。成败、代价和获得的情报以结算及团档为准。',
    ...(detached(state)?{}:{职业视角:training(state.hero.role)}),
    选项:'只给现场能试的不同做法，写出对象与手段。别先宣布成功，别把同一句话换三个动词，也别在正文列菜单。',
  };
}
