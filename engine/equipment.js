export const slots = ['头部', '肩背', '躯干', '腕部', '双手', '腰部', '足部', '指环'];
export const rarities = ['普通', '非普通', '珍稀', '极珍稀', '传说'];
const chances = [50, 25, 12, 5, 1];
const attuneLimit = 3;
const stats = ['attack', 'damage', 'ac', 'initiative', 'stunt', 'flee', 'parley', 'check',
  'str', 'dex', 'con', 'int', 'wis', 'cha', 'heal'];
const legacy = ['潮汐护符', '鹰眼指环', '赤铜徽章', '雾行靴', '回声吊坠'];

function item(id, name, slot, rarity, weight, effects, description, extras = {}) {
  return { id, name, slot, rarity, weight, effects, description, attune: false, group: '', armor: 0,
    dexCap: 0, minStr: 0, ...extras };
}

export const equipmentDefaults = {
  items: [
    item('salt-cap', '听盐兜帽', '头部', '普通', 1, { wis: 1 }, '兜帽里缝着一小片能传声的盐晶。'),
    item('moon-dial', '弦月额轮', '头部', '非普通', 1, { initiative: 2 }, '缺口总是指向下一刻升起的月亮。', { group: '先兆' }),
    item('tide-crown', '潮议冠', '头部', '极珍稀', 2, { parley: 2, cha: 1 }, '冠上的七种贝壳各自记得一门港口方言。', { attune: true }),
    item('gull-cloak', '归帆披风', '肩背', '非普通', 1, { flee: 2 }, '披风掠过地面时，脚印会朝反方向延伸。', { attune: true, group: '归帆' }),
    item('mirror-wrap', '镜雾披巾', '肩背', '珍稀', 2, { ac: 1, dex: 1 }, '薄雾裹住身形，在半步之外留下残像。', { attune: true }),
    item('dusk-mantle', '暮色星帷', '肩背', '传说', 3, { ac: 2, check: 2 }, '披帷上每亮起一颗星，便有一位旅人平安到家。', { attune: true }),
    item('reed-coat', '苇羽外衣', '躯干', '普通', 1, {}, '空心芦苇织成的薄衣，保留全部敏捷调整。', { armor: 12, dexCap: 10 }),
    item('shell-coat', '鲛贝鳞衣', '躯干', '非普通', 22, { flee: -1 }, '层层贝片合成一面流动的潮墙。', { armor: 14, dexCap: 2, minStr: 10 }),
    item('stone-coat', '山灵石甲', '躯干', '珍稀', 48, { initiative: -1, con: 1 }, '山灵用岩纹封住身形，护甲不受敏捷影响。', { armor: 18, dexCap: 0, minStr: 15 }),
    item('echo-band', '回澜腕线', '腕部', '非普通', 0, { heal: 1 }, '线上的水珠会沿着脉搏起伏。', { attune: true, group: '回澜' }),
    item('map-cuff', '浮图腕轮', '腕部', '珍稀', 1, { int: 2, stunt: 1 }, '附近的街巷以微光浮现在手腕上。', { attune: true }),
    item('bell-cuff', '未鸣铃环', '腕部', '珍稀', 2, { initiative: 2 }, '铃音总比看得见的动静更早传来。', { group: '先兆' }),
    item('silk-gloves', '织影薄手套', '双手', '非普通', 0, { stunt: 1 }, '手背上有指向最近阴影的银线。', { attune: true }),
    item('cloud-gloves', '挽云手套', '双手', '珍稀', 2, { str: 2, damage: 1 }, '手心凝着一片不会散去的雨云。', { minStr: 11 }),
    item('spark-gloves', '萤群之握', '双手', '极珍稀', 1, { attack: 2, damage: 1 }, '一群萤火在指间描出敌影。', { attune: true }),
    item('rope-belt', '潮结腰带', '腰部', '普通', 1, { con: 1 }, '十二枚绳结各自带着一个月的潮气。'),
    item('ember-belt', '余烬束带', '腰部', '非普通', 3, { damage: 2, ac: -1 }, '每逢激战，束带上的旧炭便会重燃。'),
    item('shell-belt', '白螺环带', '腰部', '珍稀', 4, { heal: 3 }, '环带上的螺壳藏着温暖的泉声。', { attune: true }),
    item('wind-shoes', '风笛短靴', '足部', '普通', 1, { dex: 1 }, '踩在窄处，鞋跟便会吹出一声短笛。'),
    item('wake-shoes', '归帆步履', '足部', '非普通', 2, { flee: 2 }, '每次抬脚，潮水都会把人向岸边托起。', { group: '归帆' }),
    item('star-shoes', '踏星长靴', '足部', '极珍稀', 3, { initiative: 2, stunt: 2 }, '脚下的星点会依次亮出落脚的位置。', { attune: true }),
    item('echo-ring', '回澜尾戒', '指环', '非普通', 0, { heal: 1 }, '戒面藏着一汪浅水，与回澜腕线同源。', { attune: true, group: '回澜' }),
    item('pact-ring', '缄约石戒', '指环', '珍稀', 0, { parley: 1, wis: 1 }, '有人改口时，戒面便浮出一道细纹。'),
    item('dawn-ring', '晨星之约', '指环', '传说', 0, { attack: 2, heal: 2, check: 1 }, '封在琥珀里的晨星从未西沉。', { attune: true }),
  ],
  starting: ['salt-cap', 'gull-cloak', 'reed-coat', 'echo-band', 'silk-gloves', 'rope-belt', 'wind-shoes', 'echo-ring'],
  worn: [], attuned: [],
};

const plain = value => !!value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
function exact(value, example) {
  return plain(value) && Object.keys(value).length === Object.keys(example).length &&
    Object.keys(example).every(key => Object.hasOwn(value, key));
}
const number = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const text = (s, max) => typeof s === 'string' && s.trim() === s && s.length > 0 && s.length <= max && !s.includes('\0');
export function validateEquipment(config) {
  if (!exact(config, equipmentDefaults) || !Array.isArray(config.items) || !number(config.items.length, 1, 100)) {
    throw new Error('装备目录必须包含 1 到 100 件物品和完整的初始配置。');
  }
  const catalog = new Map();
  for (const entry of config.items) {
    if (!exact(entry, equipmentDefaults.items[0]) || !text(entry.id, 64) || !/^[\p{L}\p{N}_-]+$/u.test(entry.id)) {
      throw new Error('装备字段或标识不正确。');
    }
    if (catalog.has(entry.id)) throw new Error('装备标识重复。');
    if (!text(entry.name, 32) || !text(entry.description, 240) || !(entry.group === '' || text(entry.group, 24))) {
      throw new Error('请检查装备名称、描述和同名效果。');
    }
    if (legacy.includes(entry.name)) throw new Error('该名称已用于独立饰品槽。');
    if (!slots.includes(entry.slot) || !rarities.includes(entry.rarity) || typeof entry.attune !== 'boolean') {
      throw new Error(`${entry.name} 的部位、稀有度或同调设置无效。`);
    }
    if (!number(entry.weight, 0, 200) || !number(entry.minStr, 0, 30) ||
        !number(entry.armor, 0, 30) || !number(entry.dexCap, 0, 10) ||
        (entry.armor > 0 && entry.slot !== '躯干') || (!entry.armor && entry.dexCap)) {
      throw new Error(`${entry.name} 的重量、力量要求或护甲设置无效。只有躯干防具能替换基础护甲。`);
    }
    if (!plain(entry.effects) || Object.entries(entry.effects).some(([key, value]) =>
      !stats.includes(key) || !number(value, -10, 10))) {
      throw new Error(`${entry.name} 的修正项无效，数值须为 -10 到 10 的整数。`);
    }
    catalog.set(entry.id, entry);
  }
  for (const ids of [config.starting, config.worn, config.attuned]) {
    if (!Array.isArray(ids) || new Set(ids).size !== ids.length || ids.some(id => !catalog.has(id))) {
      throw new Error('初始装备标识重复或不存在。');
    }
  }
  if ([...config.worn, ...config.attuned].some(id => !config.starting.includes(id))) {
    throw new Error('穿戴或同调的物品必须在初始背包里。');
  }
  if (new Set(config.worn.map(id => catalog.get(id).slot)).size !== config.worn.length) {
    throw new Error('同一部位不能穿戴多件装备。');
  }
  if (config.attuned.length > attuneLimit || config.attuned.some(id => !catalog.get(id).attune)) {
    throw new Error('只能同调需要同调的物品，最多三件。');
  }
  return config;
}

export function initEquipment(state, config = equipmentDefaults) {
  const { items, starting, worn, attuned } = structuredClone(validateEquipment(config.equipment ?? config));
  state.equipment = { items, owned: starting, worn, attuned };
}

function inventory(state) {
  const { items, owned } = state.equipment;
  const ids = new Set(owned);
  const held = items.filter(entry => ids.has(entry.id));
  const weight = held.reduce((sum, entry) => sum + entry.weight, 0);
  const threshold = state.hero.stats.str * 5;
  const heavyThreshold = threshold * 2, capacity = threshold * 3;
  const tier = Number(weight > threshold) + Number(weight > heavyThreshold) + Number(weight > capacity);
  const burden = ['轻装', '负重', '重负', '超载'][tier];
  const load = { weight, threshold, heavyThreshold, capacity, burden };
  return { held, index: new Map(held.map(entry => [entry.id, entry])), load, tier };
}

function evaluate(state, bag, worn) {
  const { hero, equipment } = state;
  const rows = [], reasons = new Map();
  const names = new Set([state.world?.gear]), groups = new Set();
  function add(source, key, value) {
    if (value) rows.push({ source, key, value });
  }
  for (const id of worn) {
    const entry = bag.index.get(id);
    if (!entry) continue;
    if (entry.minStr > hero.stats.str) reasons.set(id, `需要力量 ${entry.minStr}`);
    else if (entry.attune && !equipment.attuned.includes(id)) reasons.set(id, '尚未同调');
    else if (names.has(entry.name) || (entry.group && groups.has(entry.group))) reasons.set(id, '同名效果不叠加');
    else {
      names.add(entry.name);
      if (entry.group) groups.add(entry.group);
      if (entry.armor) {
        const dex = Math.floor((hero.stats.dex - 10) / 2);
        const bonus = entry.dexCap ? Math.min(dex, entry.dexCap) : 0;
        add(entry.name, 'ac', entry.armor + bonus - hero.ac);
      }
      for (const [key, value] of Object.entries(entry.effects)) add(entry.name, key, value);
    }
  }
  const { tier, load } = bag;
  if (tier) {
    add(load.burden, 'flee', -2 * tier);
    add(load.burden, 'dex', -tier);
    if (tier >= 2) add(load.burden, 'initiative', -tier);
    if (tier === 3) add(load.burden, 'stunt', -3);
  }
  return { rows, reasons };
}

export function equipmentEffects(state) {
  return state.equipment ? evaluate(state, inventory(state), state.equipment.worn).rows : [];
}

function toggle(worn, entry, bag) {
  return worn.includes(entry.id) ? worn.filter(id => id !== entry.id)
    : [...worn.filter(id => bag.index.get(id)?.slot !== entry.slot), entry.id];
}

function difference(before, after) {
  const delta = {};
  for (const { key, value } of before) delta[key] = (delta[key] ?? 0) - value;
  for (const { key, value } of after) delta[key] = (delta[key] ?? 0) + value;
  return Object.fromEntries(Object.entries(delta).filter(([, value]) => value !== 0));
}

export function equipmentView(state) {
  if (!state.equipment) return null;
  const gear = state.equipment;
  const bag = inventory(state);
  const { rows, reasons } = evaluate(state, bag, gear.worn);
  const items = bag.held.map(entry => {
    const worn = gear.worn.includes(entry.id), attuned = gear.attuned.includes(entry.id);
    const preview = evaluate(state, bag, toggle(gear.worn, entry, bag));
    const reason = (worn ? reasons : preview.reasons).get(entry.id) ?? '';
    const delta = !worn && state.hero.stats.str < entry.minStr ? null : difference(rows, preview.rows);
    return { ...entry, worn, attuned, active: worn && !reason, reason, delta };
  });
  return structuredClone({ items, slots, owned: gear.owned, worn: gear.worn, attuned: gear.attuned,
    ...bag.load, attuneLimit, breakdown: rows });
}

export function changeEquipment(state, id, op) {
  if (state.combat || state.defeated || state.hero.hp <= 0) throw new Error('请在战斗外且未倒地时调整装备。');
  const gear = state.equipment;
  const bag = inventory(state);
  const entry = bag.index.get(id);
  if (!entry) throw new Error('背包里没有这件装备。');
  const worn = gear.worn.includes(id), attuned = gear.attuned.includes(id);
  if (op === 'wear' || op === 'remove') {
    if (op === 'wear' && entry.minStr > state.hero.stats.str) throw new Error(`穿戴需要至少 ${entry.minStr} 点力量。`);
    if ((op === 'wear') === worn) throw new Error(worn ? '该物品已穿戴。' : '尚未穿戴该物品。');
    gear.worn = toggle(gear.worn, entry, bag);
  } else if (op === 'attune' || op === 'release') {
    if (!entry.attune) throw new Error('该物品无需同调。');
    if ((op === 'attune') === attuned) throw new Error(attuned ? '该物品已同调。' : '该物品未同调。');
    if (op === 'attune' && gear.attuned.length >= attuneLimit) throw new Error('同调上限为三件，请先解除一件。');
    gear.attuned = attuned ? gear.attuned.filter(other => other !== id) : [...gear.attuned, id];
  } else throw new Error('未知装备操作。');
  return `${({ wear: '穿戴', remove: '卸下', attune: '同调', release: '解除同调' })[op]} · ${entry.name}`;
}

export function dropEquipment(state, roll) {
  if (!state.equipment) return '';
  const { index, load } = inventory(state);
  const pool = state.equipment.items.filter(entry => !index.has(entry.id) && load.weight + entry.weight <= load.capacity);
  if (!pool.length) return '';
  const chance = entry => chances[rarities.indexOf(entry.rarity)];
  const total = pool.reduce((sum, entry) => sum + chance(entry), 0);
  let ticket = roll(total);
  if (!number(ticket, 1, total)) throw new Error('战利品骰点无效。');
  const entry = pool.find(candidate => (ticket -= chance(candidate)) <= 0);
  state.equipment.owned.push(entry.id);
  return `战利品 · ${entry.name}（${entry.rarity}）已放入背包`;
}
