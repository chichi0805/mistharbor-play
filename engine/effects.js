// Declarative situational rules. Tuning changes weights, never executes code from a project.
export const traits = [
  ['dark','黑暗','attack',-3],['dark','黑暗','wis',-3],['dark','黑暗','flee',-2],['dark','黑暗','stunt',-2],
  ['dim','昏暗','attack',-1],['dim','昏暗','wis',-1],['dim','昏暗','dex',-1],
  ['drySun','沙漠烈日','con',-2],['drySun','沙漠烈日','flee',-1],
  ['glare','沙地强反光','wis',-1],['wet','雨中湿滑','dex',-2],['wet','雨中湿滑','stunt',-1],
  ['forest','密林遮蔽','ac',1],['forest','密林遮蔽','flee',1],
  ['mountain','山路难行','con',-1],['mountain','山路难行','flee',-1],
  ['cover','室内掩护','ac',1],['cover','室内掩护','flee',-1],
  ['sunPriest','太阳神牧师 · 日照','attack',2],['sunPriest','太阳神牧师 · 日照','heal',2],
  ['sunPriest','太阳神牧师 · 日照','wis',2],['shrine','边城日神信仰','parley',2],
  ['shrine','边城日神信仰','cha',1],['eclipse','太阳神牧师 · 失光','damage',-1],
  ['ranger','游侠 · 野外追踪','wis',2],['ranger','游侠 · 野外追踪','initiative',1],
  ['bard','吟游诗人 · 巧言','parley',2],['bard','吟游诗人 · 巧言','cha',1],
  ['fighter','战士 · 阵地','ac',1],['mage','法师 · 学识','int',2],
  ['anger','愤怒','damage',2],['anger','愤怒','ac',-1],['anger','愤怒','parley',-2],['anger','愤怒','cha',-1],['anger','愤怒','str',1],
  ['fear','恐惧','attack',-2],['fear','恐惧','flee',2],['fear','恐惧','check',-1],
  ['hope','振奋','initiative',1],['hope','振奋','check',1],['hope','振奋','parley',1],
  ['trusted','取得信任','parley',2],['trusted','取得信任','cha',1],['distrusted','失信','parley',-2],['distrusted','失信','cha',-1],
  ['evidence','证据链','int',2],['evidence','证据链','parley',1],['evidence','证据链','stunt',1],
  ['stressed','危机逼近','check',-1],['stressed','危机逼近','parley',-1],
  ['wounded','重伤','str',-2],['wounded','重伤','stunt',-1],
  ['stormBridge','雨中栈桥','ac',-1],['brightMagic','魔法火光 · 破雾','wis',1],
].map(([when, source, key, value])=>({id:when+'_'+key,when,source,key,value}));

export const simulation = {
  climate:'海港',hour:20,shelter:'室外',mood:'沉着',light:'普通火把',torches:3,magicTorch:'有',
  trust:0,leads:0,torchMinutes:60,actionMinutes:5,
  weights:Object.fromEntries(traits.map(t=>[t.id,t.value])),
};
export function timeOfDay(minutes) {
  const h=Math.floor(minutes/60);
  return h<5?'深夜':h<7?'清晨':h<17?'白天':h<19?'黄昏':h<23?'入夜':'深夜';
}
export function illumination(w) {
  if (w.light==='魔法火把' || (w.light==='普通火把' && w.lightLeft>0 && !(w.outdoors && w.weather==='暴雨'))) return '明亮';
  if (w.outdoors && w.time==='白天') return ['浓雾','暴雨'].includes(w.weather)||w.climate==='密林'?'昏暗':'明亮';
  if (w.outdoors && (['清晨','黄昏'].includes(w.time)||w.weather==='晴夜'||w.weather==='晴朗')) return '昏暗';
  return '黑暗';
}
export function effects({world:w, hero, simulation:settings,dialogue}) {
  if(!w?.climate) return [];
  const light=illumination(w);
  const sun=w.outdoors && w.time==='白天' && !['浓雾','暴雨'].includes(w.weather);
  const drySun=sun && w.climate==='沙漠边城';
  const priest=/太阳神牧师|日神牧师|太阳祭司/.test(hero.role);
  const wet=w.outdoors && w.weather==='暴雨';
  const active={
    dark:light==='黑暗',dim:light==='昏暗',drySun,glare:drySun&&w.terrain==='开阔地',
    wet,stormBridge:wet&&w.terrain==='湿滑栈桥',cover:w.outdoors===false,
    brightMagic:w.light==='魔法火把'&&w.weather==='浓雾'&&w.outdoors,
    forest:w.outdoors&&w.climate==='密林',mountain:w.outdoors&&w.climate==='山地',
    sunPriest:sun&&priest,shrine:priest&&w.climate==='沙漠边城'&&w.time==='白天',
    eclipse:priest&&light==='黑暗',ranger:/游侠/.test(hero.role)&&w.outdoors&&['密林','山地'].includes(w.climate),
    bard:/吟游诗人/.test(hero.role),fighter:/战士/.test(hero.role)&&w.terrain==='狭道',mage:/法师/.test(hero.role),
    anger:w.mood==='愤怒',fear:w.mood==='恐惧',hope:w.mood==='振奋',trusted:w.trust>=2,distrusted:w.trust<=-2,
    evidence:(!dialogue||dialogue.mode==='active')&&w.leads>=2,stressed:(!dialogue||dialogue.mode==='active')&&w.pressure===2&&w.leads<2,wounded:hero.hp*4<=hero.maxHp,
  };
  return traits.filter(t=>active[t.when]).map(t=>({source:t.source,key:t.key,value:settings?.weights?.[t.id]??t.value})).filter(t=>t.value);
}
