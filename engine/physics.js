// Pure, minute-scale game simulation. Rates are tuned for play, see docs/physics.md.
const climates = {
  // Daily mean, amplitude and dew point (°C), wind factor, infiltration factor.
  海港: [16, 5, 11, 1, 1],
  沙漠边城: [28, 13, 5, 1.05, 2.4],
  密林: [18, 4, 14, 0.45, 1.5],
  山地: [10, 7, 3, 1.35, 0.8],
};
const basins = {
  // Shallow storage (mm), infiltration (mm/h), drainage (1/h).
  沉钟码头: [3, 0.65, 0.65],
  盐灯街: [2, 0.4, 1.5],
  旧钟楼: [1, 1.4, 2.2],
  守雾灯塔: [0.6, 1.1, 3.2],
};
const districts = Object.keys(basins);
const weather = ['浓雾','暴雨','晴夜','微风'];
const clamp = (x, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, x));
const weatherId = w => weather.indexOf(w.weather === '晴朗' ? '晴夜' : w.weather);
const hour = w => (w.minutes ?? 720) / 60;
const climate = w => climates[w.climate] ?? climates.海港;
const round = x => Math.round(x * 10) / 10;
const saturation = t => 0.6108 * Math.exp(17.27 * t / (t + 237.3));
const deficit = ({temperature, humidity}) => saturation(temperature) * (1 - humidity / 100);

// Called only on a scheduled weather change. Persistence between changes belongs
// to the game clock. Wet / dry regimes still tend to persist across changes.
export function weatherTransition(w, roll) {
  const matrix = [
    [0, 6, 2, 4], [7, 0, 1, 4], [2, 1, 0, 7], [3, 3, 5, 0],
  ];
  const weights = [...(matrix[weatherId(w)] ?? matrix[3])];
  if (w.climate === '沙漠边城') weights[2] *= 4;
  if (w.climate === '密林') { weights[0] *= 2; weights[1] *= 2; }
  if (w.climate === '山地') weights[3] *= 2;
  if (hour(w) < 8 || hour(w) >= 20) weights[0] *= 2;
  if (hour(w) >= 10 && hour(w) < 17) weights[2] *= 2;
  if (Object.values(w.physics?.zones ?? {}).some(depth => depth >= 4)) weights[0] *= 2;
  let pick = roll(weights.reduce((sum,n) => sum + n,0));
  return weather.find((_,i) => (pick -= weights[i]) <= 0);
}

function atmosphere(w, h) {
  const [mean, amplitude, dew, windFactor] = climate(w);
  const rain = w.weather === '暴雨' ? 18 : 0;
  const fog = w.weather === '浓雾';
  const phase = Math.cos((h - 15) * Math.PI / 12);
  const temperature = mean + amplitude * phase * (rain ? 0.55 : fog ? 0.7 : 1) - (rain ? 4 : fog ? 2 : 0);
  const humidity = clamp(100 * saturation(dew) / saturation(temperature), fog ? 98 : rain ? 94 : 10, 100);
  const wind = (rain ? 8 : fog ? 0.8 : w.weather === '微风' ? 3 : 1.5) * windFactor * (1 + 0.12 * phase);
  const sun = rain || fog ? 0 : Math.max(0,Math.sin((h - 6) * Math.PI / 12));
  return {temperature, humidity, wind, rain, sun};
}

function localAir(air, terrain, outdoors, sheltered) {
  if (!outdoors) return {
    temperature:20 + (air.temperature - 20) * 0.22, humidity:50 + (air.humidity - 50) * 0.45,
    wind:0.15, rain:air.rain, sun:0,
  };
  const factor = terrain === '高处' ? 1.35 : terrain === '狭道' ? 0.65 : 1;
  return {...air, wind:air.wind * factor * (sheltered ? 0.18 : 1)};
}

function snapshot(w, p) {
  const a = localAir(atmosphere(w,hour(w)), w.terrain, w.outdoors !== false, p.sheltered);
  Object.assign(p, {temperature:round(a.temperature), humidity:round(a.humidity),
    wind:round(a.wind), rain:a.rain, water:p.zones[w.district] ?? 0});
}

export function initPhysics(state) {
  const w = state.world;
  w.physics ??= {
    zones:Object.fromEntries(districts.map(key => [key,0])),
    balance:{rain:0, evaporation:0, infiltration:0, runoff:0},
    wetness:0, cold:0, heat:0, fatigue:0, sheltered:false,
  };
  snapshot(w,w.physics);
}

// Rain is uniform over four equal areas. Local cover affects the person only.
// Losses are capped by the available water and charged once, in this order.
function waterStep(p, air, infiltrationFactor, dt) {
  const balance = p.balance;
  const rain = air.rain * dt;
  const demand = Math.min(1.2, 0.1 * deficit(air) * (1 + 0.18 * air.wind)) * dt;
  for (const key of districts) {
    const [retention, permeability, drainage] = basins[key];
    const available = p.zones[key] + rain;
    const evaporation = Math.min(available,demand);
    const infiltration = Math.min(available - evaporation,permeability * infiltrationFactor * dt);
    const remaining = available - evaporation - infiltration;
    const runoff = Math.max(0,remaining - retention) * -Math.expm1(-drainage * dt);
    p.zones[key] = remaining - runoff;
    balance.rain += rain;
    balance.evaporation += evaporation;
    balance.infiltration += infiltration;
    balance.runoff += runoff;
  }
}

function gear(state) {
  const { items = [], owned = [], worn = [] } = state.equipment ?? {};
  const bag = new Set(owned), wearing = new Set(worn);
  let weight = 0, cloak = false;
  for (const item of items) {
    if (!bag.has(item.id)) continue;
    weight += item.weight;
    if (wearing.has(item.id) && item.slot === '肩背') cloak = true;
  }
  const strength = Math.max(1,state.hero?.stats?.str ?? 10);
  return { cloak, load:clamp(weight / (strength * 15),0,1.5) };
}

// Simultaneous soaking and drying, solved as dW/dt = a(100-W) - bW.
function clothing(wetness, soak, dry, dt) {
  const rate = soak + dry;
  const equilibrium = 100 * soak / rate;
  return clamp(wetness + (equilibrium - wetness) * -Math.expm1(-rate * dt));
}

function exposureStep(p, air, interval, dt, fire) {
  const { outdoors, sheltered, wading, drying, resting, effort, cloak, load, ground } = interval;
  const exposed = outdoors && !sheltered;
  const rain = exposed ? air.rain : 0;
  const splash = exposed && ground && effort >= 1 && p.zones[ground] >= 6 ? 0.3 * effort : 0;
  const soak = (wading ? 9 : splash) + rain * (cloak ? 0.065 : 0.14);
  const activeDry = drying && (!exposed || fire) ? (fire ? 4 : 2.4) : 0;
  const dryingRate = 0.08 + 0.36 * deficit(air) * (1 + 0.13 * air.wind) + activeDry;
  p.wetness = clothing(p.wetness,soak,dryingRate,dt);

  const wet = p.wetness / 100;
  const coldStress = (16 - air.temperature + 6 * wet + (0.25 + wet) * air.wind
    - (cloak ? 2 : 0) - (activeDry ? 6 : 0));
  const heatStress = air.temperature - 30 + (exposed ? 2 * air.sun : 0)
    + effort * load * 3 - 0.45 * air.wind - 2 * wet;
  const recovery = resting ? 60 : sheltered || !outdoors ? 45 : 25;
  p.cold = clamp(p.cold + (coldStress > 2 ? 4 * (coldStress - 2) : -recovery) * dt);
  p.heat = clamp(p.heat + (heatStress > 0 ? 5 * heatStress : -recovery) * dt);
  const strain = 1 + 0.006 * (p.heat + p.cold);
  const fatigueRate = resting ? -(exposed ? 45 : 65) / strain : effort * (6 + 36 * load) * strain;
  p.fatigue = clamp(p.fatigue + fatigueRate * dt);
}

function puddles(w, p) {
  return w.outdoors !== false && !p.sheltered && w.terrain !== '高处' && p.water >= 6;
}

export function advancePhysics(state, action, elapsed, before, events = []) {
  if (!Number.isFinite(elapsed) || elapsed < 0) throw new RangeError('环境推进时间必须是非负分钟数。');
  const w = state.world;
  if (!w.physics) initPhysics(state);
  // A caller may have retained the old world with a shallow copy.
  const prior = w.physics;
  const p = { ...prior, zones:{...prior.zones}, balance:{...prior.balance} };
  const moving = ['stroll','job'].includes(action.dialogue?.mode) || !!action.destination || w.district !== before.district;
  const wading = action.physical === 'wade';
  const drying = action.physical === 'dry';
  const outdoors = moving || w.outdoors !== false;
  p.sheltered = outdoors && !moving && !wading && action.physical !== 'leave'
    && (action.physical === 'shelter' || prior.sheltered);
  const resting = action.kind === 'rest' || !!action.wait || action.sleep === true || drying;
  const combat = ['engage','attack','guard','stunt','flee','terrain'].includes(action.kind);
  const effort = resting ? 0 : wading ? 1.8 : combat ? 2 : moving ? 1.2 : 0.45;
  const ground = before.terrain === '高处' ? null : before.district;
  const interval = { ...gear(state), outdoors, sheltered:p.sheltered, wading, drying, resting, effort, ground };
  const infiltrationFactor = climate(before)[4];
  for (let minute = 0; minute < elapsed; minute++) {
    const step = Math.min(1, elapsed - minute);
    const dt = step / 60;
    // Add integer minutes before converting to hours. The same minute then
    // samples exactly the same air even if a wait was split across turns.
    const air = atmosphere(before,((before.minutes ?? 720) + minute + step/2) % 1440 / 60);
    waterStep(p,air,infiltrationFactor,dt);
    const fire = before.light === '魔法火把' || (before.light === '普通火把'
      && before.lightLeft > minute && !(air.rain && outdoors));
    exposureStep(p,localAir(air,before.terrain,outdoors,p.sheltered),interval,dt,fire);
  }
  snapshot(w,p);
  w.physics = p;
  if (events) physicsEvents(before,w,action,events,prior);
}

// Long actions defer these messages until all weather intervals have elapsed.
export function physicsEvents(before,w,action,events,prior=before.physics) {
  const p = w.physics;
  if (prior.sheltered !== p.sheltered) events.push(p.sheltered ? '遮蔽 · 找到背风处' : '遮蔽 · 离开背风处');
  if (puddles(w,p) !== puddles(before,prior)) events.push(puddles(w,p) ? '路况 · 脚下积水' : '路况 · 不再受积水影响');
  if (action.physical === 'wade' || action.physical === 'dry' || (prior.wetness >= 50) !== (p.wetness >= 50)) {
    events.push('衣物湿度 · ' + Math.round(prior.wetness) + '% → ' + Math.round(p.wetness) + '%');
  }
  for (const [key, threshold, label] of [['cold',35,'湿冷'], ['heat',35,'暑热'], ['fatigue',50,'疲劳'], ['fatigue',80,'精疲力竭']]) {
    if ((prior[key] >= threshold) !== (p[key] >= threshold)) events.push(label + (p[key] >= threshold ? ' · 开始影响行动' : ' · 已缓解'));
  }
}

export function physicsEffects(state) {
  const w = state.world, p = w?.physics;
  if (!p) return [];
  const rows = [];
  const penalize = (source,key) => rows.push({source,key,value:-1});
  if (puddles(w,p)) penalize('地面积水','flee');
  if (p.cold >= 35) penalize('湿冷僵硬','dex');
  if (p.heat >= 35) penalize('暑热难耐','con');
  if (p.fatigue >= 50) penalize('疲劳','stunt');
  if (p.fatigue >= 80) penalize('精疲力竭','initiative');
  return rows;
}

export function physicsSummary(state) {
  const w = state.world, p = w?.physics;
  if (!p) return '';
  const air = !w.outdoors ? '屋里风小' : p.sheltered ? '这里能避风挡雨'
    : p.wind >= 6 ? '风势很急' : p.humidity >= 90 ? '空气潮湿' : p.temperature >= 30 ? '空气灼热' : '风势和缓';
  const conditions = [];
  if (p.wetness >= 60) conditions.push('衣物湿透');
  else if (p.wetness >= 15) conditions.push('衣物还有些潮');
  if (p.cold >= 35) conditions.push('手脚发僵');
  if (p.heat >= 35) conditions.push('暑热难耐');
  if (p.fatigue >= 50) conditions.push(p.fatigue >= 80 ? '步履沉重' : '已有倦意');
  return air + (puddles(w,p) ? '，路上还有积水。' : '。') + (conditions.length ? conditions.join('，') + '。' : '');
}
