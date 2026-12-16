// Original chamber scores. Each character is an eighth note. 1–9 and A are
// scale degrees, "-" sustains the previous tone and "." leaves space to breathe.
// The plucked ostinato is relative to each bar's chord, the melody to the key.
const dorian = [0,2,3,5,7,9,10], aeolian = [0,2,3,5,7,8,10];
const major = [0,2,4,5,7,9,11], mixolydian = [0,2,4,5,7,9,10];
const scores = {
  harbor: {
    title:'雾潮归帆', root:62, scale:dorian, bpm:78, lead:'flute', answer:'harp',
    chords:'17413571'+'17463571', picking:'1.53.5', pulse:'......',
    tune:[
      '3--.21','5--4--','6-543-','2--1--','..35-7','6--.54','2-3.2-','1---..',
      '5--.68','7-5.43','6--8-6','5---3-','8-753-','2--.43','2-72--','1-----',
    ],
  },
  street: {
    title:'盐灯下的圆舞', root:67, scale:mixolydian, bpm:94, lead:'lute', answer:'flute',
    chords:'14512651'+'14612571', picking:'1.35.3', pulse:'b...t.',
    tune:[
      '135-3-','6-5432','4-2.32','1---..','2-46-5','3-5-68','9-75-4','3---..',
      '8-5.35','6-8-65','3-216-','5---..','246-86','7-54-2','4-3.2-','1---..',
    ],
  },
  tower: {
    title:'铸钟人的祷词', root:57, scale:aeolian, bpm:62, lead:'choir', answer:'glass',
    chords:'16471531'+'67412571', picking:'1...5..3', pulse:'........',
    tune:[
      '5-----3-','1---..6-','4-----5-','7---2---','3---5-8-','9-----7-','5---3---','1-------',
      '8-----6-','7---.2--','4---6-8-','5-----..','4---2-4-','5---7---','2---.32-','1-------',
    ],
  },
  beacon: {
    title:'孤灯与白鸟', root:62, scale:mixolydian, bpm:84, lead:'horn', answer:'flute',
    chords:'15714151'+'15746171', picking:'1..5.9', pulse:'......',
    tune:[
      '1--5--','9---75','4--2-4','3-----','6--8--','5-3.12','5---2-','1---..',
      '5--8--','9---.7','4--7-5','6-----','8--6--','5-3.53','2---.7','1-----',
    ],
  },
  desert: {
    title:'赤陶巷的月弦', root:62, scale:[0,1,4,5,7,8,10], bpm:86, lead:'oud', answer:'flute',
    chords:'12415121'+'12645421', picking:'1.51.3.5', pulse:'b..t..b.',
    tune:[
      '1-23-5-4','2--.4-32','4-65-4-2','3--21-..','5-7-65.4','3---.123','4--.3-2-','1-----..',
      '5-656-8-','9--86-4-','6-532-12','4---.465','7--.6-5-','4-2.4-32','2---.32-','1-------',
    ],
  },
  forest: {
    title:'苔径微光', root:60, scale:[0,2,4,6,7,9,11], bpm:80, lead:'flute', answer:'harp',
    chords:'12513621'+'25163521', picking:'1.59.5.3..', pulse:'..........',
    tune:[
      '3-45--..8-','6---.4-2--','5-79--5-4-','3-----..1-','3---5-7-9-','8---6---5-','4-2.6--4--','3-----....',
      '6-4.2---6-','7---.9-7--','8-53--5-8-','6-----..5-','7-9A--9---','5--.7-5-4-','2---6-4---','3---------',
    ],
  },
  mountain: {
    title:'越过银脊', root:60, scale:major, bpm:75, lead:'horn', answer:'choir',
    chords:'15416541'+'46125341', picking:'1...5...8.5.', pulse:'b...........',
    tune:[
      '1---5-------','9-----..7---','8---6---4---','5-----------','3---6---8---','7-----5-----','4---.68-6---','5-------....',
      '8-----..4---','6---8---6---','5-------3---','4-----2-----','5---7---9---','A-----7-----','8---6---4---','1-----------',
    ],
  },
  inside: {
    title:'炉边的第二杯茶', root:65, scale:major, bpm:68, lead:'harp', answer:'lute',
    chords:'13642531'+'14613541', picking:'1.3.5.', pulse:'......',
    tune:[
      '35.823','7--.53','6-3.21','4---..','2.46-8','7-5.42','3--.21','1---..',
      '8-5.35','6-4.68','3-6.32','1---..','7-5.32','5-7.54','6-4.32','1-----',
    ],
  },
  battle: {
    title:'七拍急潮', root:57, scale:aeolian, bpm:116, lead:'bow', answer:'horn',
    chords:'11674151'+'16174651', picking:'151.531', pulse:'b..b.t.',
    tune:[
      '1--51-3','5-8--75','6--38-6','7--424-','4-648-6','5--3.13','2-57-54','3---..2',
      '8--58-9','8-6--53','5--38-5','7--949-','8-6.4-6','3--1.36','5-24-32','1------',
    ],
  },
};
const districts = { 沉钟码头:'harbor', 盐灯街:'street', 旧钟楼:'tower', 守雾灯塔:'beacon' };
const climates = { 沙漠边城:'desert', 密林:'forest', 山地:'mountain' };

function readScene(state) {
  const w = state?.world ?? {}, s = state?.scene ?? {};
  const area = climates[w.climate] ?? districts[w.district ?? s.district] ?? 'harbor';
  const indoors = w.outdoors === false;
  const fighting = !!state?.combat && !state.defeated;
  const time = w.time ?? s.time ?? '入夜';
  const night = Number.isFinite(w.minutes) ? w.minutes < 300 || w.minutes >= 1140 :
    /入夜|深夜|^(0[0-4]|19|2[0-3]):/.test(time);
  const weather = w.weather ?? s.weather;
  const light = state?.derived?.light ?? w.illumination;
  const bright = w.mood === '振奋' || w.resolved || (w.leads >= 3 && w.trust > 0);
  return {
    track:fighting ? 'battle' : indoors ? 'inside' : area, area, night, indoors, fighting,
    lost:!!state?.defeated, bright, dark:light === '黑暗', magic:w.light === '魔法火把',
    fire:w.light === '普通火把', rain:weather === '暴雨', fog:weather === '浓雾',
    tense:!w.resolved && (w.pressure >= 2 || w.mood === '愤怒' || w.mood === '恐惧'),
  };
}

// Relative harmonic strengths. Each sustained voice uses one band-limited oscillator.
const spectrum = {
  bow:[1,.39,.24,.12,.094,.065,.042,.03,.018],
  choir:[1,.26,.11,.085,.023,.009],
  flute:[1,.15,.065,.021,.008],
  horn:[1,.54,.31,.12,.028,.011],
  harp:[1,.39,.13,.18,.038,.023,.012],
  lute:[1,.48,.28,.09,.13,.063,.042,.008,.024],
  oud:[1,.51,.33,.27,.086,.14,.04,.056,.021,.008],
  glass:[1,.095,.15,.019,.057],
};
const hz = midi => 440 * 2 ** ((midi-69)/12);
function note(score, n) {
  const d = n-1;
  return score.root + score.scale[d%7] + Math.floor(d/7)*12;
}
function gainNode(c, to, initial = 1) {
  const node = c.createGain();
  node.gain.value = initial;
  node.connect(to);
  return node;
}
function glide(param, value, t, speed = .08) {
  param.setTargetAtTime(value,t,speed);
}

// The reverb is a short, diffuse stereo impulse generated once per context.
// It has no feedback loop. Water and rain bypass the room so their hiss stays low.
function mixer(c) {
  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -13;
  limiter.knee.value = 9;
  limiter.ratio.value = 5;
  limiter.attack.value = .005;
  limiter.release.value = .24;
  limiter.connect(c.destination);
  const master = gainNode(c,limiter,0);
  const music = gainNode(c,master), ambient = gainNode(c,master), effects = gainNode(c,master);
  const tone = c.createBiquadFilter();
  tone.frequency.value = 3600;
  tone.Q.value = -.5;
  tone.connect(music);
  const ir = c.createBuffer(2,Math.ceil(c.sampleRate*1.6),c.sampleRate);
  for (let side=0; side<2; side++) {
    const channel = ir.getChannelData(side);
    let previous = 0;
    for (let i=Math.floor(c.sampleRate*.026); i<channel.length; i++) {
      previous = previous*.72 + (Math.random()-.5)*.28;
      channel[i] = previous * (1-i/channel.length)**3;
    }
  }
  const room = c.createConvolver();
  room.buffer = ir;
  tone.connect(room).connect(gainNode(c,music,.21));
  const waves = {};
  for (const [name,partials] of Object.entries(spectrum)) {
    waves[name] = c.createPeriodicWave(new Float32Array(partials.length+1),Float32Array.of(0,...partials));
  }
  const noise = c.createBuffer(1,Math.ceil(c.sampleRate*4.7),c.sampleRate);
  const channel = noise.getChannelData(0);
  for (let i=0; i<channel.length; i++) channel[i] = Math.random()*2-1;
  return {c,master,music,ambient,effects,tone,waves,noise};
}

function voices({c,noise,waves}) {
  // A separate stereo position per note permits overlapping, lingering releases.
  function envelope(source,out,t,level,length,attack,sustain,pan) {
    const pos = c.createStereoPanner();
    pos.pan.value = pan;
    pos.connect(out);
    const tap = gainNode(c,pos,0);
    const amp = tap.gain;
    const peak = t + Math.min(length*.32,attack);
    amp.setValueAtTime(0,t);
    amp.linearRampToValueAtTime(level,peak);
    amp.exponentialRampToValueAtTime(level*(sustain ? .73 : .18),
      Math.max(peak,t+length*(sustain ? .67 : .30)));
    amp.exponentialRampToValueAtTime(.00001,t+length);
    source.connect(tap);
  }

  function tone(out,voice,midi,t,length,level,pan=0,bend=0) {
    const osc = c.createOscillator();
    if (waves[voice]) osc.setPeriodicWave(waves[voice]);
    const sustained = ['bow','choir','flute','horn'].includes(voice);
    osc.frequency.setValueAtTime(hz(midi),t);
    if (bend) osc.frequency.exponentialRampToValueAtTime(hz(midi+bend),t+length*.69);
    if (sustained && length>.42) {
      // Slightly flat breath at the onset, then restrained hand vibrato.
      osc.detune.setValueAtTime(-8,t);
      osc.detune.linearRampToValueAtTime(0,t+.09);
      for (let next=t+.23, d=4; next<t+length; next+=.112,d=-d) {
        osc.detune.linearRampToValueAtTime(d,next);
      }
    }
    const attack = voice==='choir' ? .32 : voice==='bow' ? .14 : sustained ? .067 : .007;
    envelope(osc,out,t,level,length,attack,sustained,pan);
    osc.start(t);
    osc.stop(t+length+.01);
  }

  function rustle(out,t,freq,length,level,pan=0) {
    const src = c.createBufferSource(), filter = c.createBiquadFilter();
    src.buffer = noise;
    filter.type='bandpass';
    filter.frequency.value = freq;
    filter.Q.value = .86;
    src.connect(filter);
    envelope(filter,out,t,level,length,.003,false,pan);
    src.start(t,Math.random(),length+.01);
  }

  function bell(out,t,midi,volume,pan=.4) {
    for(const [ratio,strength,length] of [[.5,.47,3.5],[1,1,4.3],[1.49,.27,2.8],[2.03,.28,2.1],[2.71,.13,1.2]]) {
      tone(out,'sine',midi+12*Math.log2(ratio),t,length,volume*strength,pan);
    }
  }
  function drum(out,t,full,volume) {
    tone(out,'sine',full?48:56,t,full ? .35:.17,volume,full?-.11:.22,-11);
    rustle(out,t,full?710:1700,.095,volume*.72);
  }
  return {tone,rustle,bell,drum};
}

// One shared noise sample, four differently filtered swells. All controls run
// on the audio thread, independent of pixel animation and model response time.
function atmosphere({c,noise,ambient,tone}) {
  function stream(freq,q,rate,depth,pan) {
    const src = c.createBufferSource(), filter = c.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const pos = c.createStereoPanner();
    pos.pan.value = pan;
    pos.connect(ambient);
    const mix = gainNode(c,pos,0), swell = gainNode(c,mix);
    const lfo = c.createOscillator();
    lfo.frequency.value = rate;
    lfo.connect(gainNode(c,swell.gain,depth));
    src.connect(filter).connect(swell);
    src.start(0,Math.random()*noise.duration);
    lfo.start();
    return mix.gain;
  }
  const surf = stream(420,.57,.119,.83,-.3);
  const wind = stream(225,1.82,.067,.65,.18);
  const rain = stream(2400,.54,.246,.19,.21);
  const crackle = stream(1050,1.18,3.12,.46,-.16);
  return scene => {
    const {area,night,dark,rain:wet,fog,indoors,fire,fighting,lost} = scene;
    const t = c.currentTime, outside = indoors ? .2 : 1;
    const shore = {harbor:.17,street:.024,tower:.035,beacon:.21}[area] ?? 0;
    const breeze = area==='mountain' ? .21 : area==='desert' ? .16 : .096;
    glide(surf,shore * outside * (wet?1.22:1),t,.64);
    glide(wind,breeze * outside * (wet?1.36:fog ? .58:1),t,.75);
    glide(rain,wet ? .085 * outside : 0,t,.46);
    glide(crackle,fire ? .027 : indoors ? .014 : 0,t,.28);
    glide(tone.frequency,lost?720:fighting?4300:dark?1300:fog?1680:night?2500:4350,t,.65);
  };
}

function arrange(v,lane,scene,bar,t) {
  const score = scores[scene.track];
  const {fighting,night,lost,bright,tense} = scene;
  const {chords,tune,picking,pulse} = score;
  const index = bar % tune.length;
  const unit = 30 / score.bpm * (fighting ? 1 : lost ? 1.33 : night ? 1.07 : 1);
  const length = picking.length * unit, root = Number(chords[index]);
  const bass = note(score,root) - (note(score,root)>68 ? 36 : 24);
  const answer = !!(Math.floor(bar/8)%2) !== !!(Math.floor(bar/32)%2);
  const volume = lost ? .52 : 1;
  const pluck = scene.area==='desert' ? 'oud' : fighting || scene.track==='street' ? 'lute' : 'harp';
  const lead = answer ? score.answer : score.lead;
  const voice = (type,midi,when,len,gain,pan) => v.tone(lane,type,midi,when,len,gain*volume,pan);

  // Lower fifth and third are spread between the stereo edges and left to decay.
  voice('choir',bass,t,length*1.23,.081,-.16);
  const fifth = note(score,root+4) - note(score,root);
  voice('bow',bass+fifth,t+.043,length*1.19,.041,.24);
  if (!lost && (!tense || bright)) {
    voice('choir',bass+12+note(score,root+2)-note(score,root),t+.13,length*1.15,.028,.32);
  }
  for (let i=0; i<picking.length; i++) {
    const when = t + i*unit;
    const degree = Number(picking[i]);
    if (degree && (!lost || i===0)) {
      const pitch = note(score,degree+root-1)-(root>4?24:12);
      const weight = i===0 ? .052 : night ? .026 : .034;
      voice(pluck,pitch,when+Math.random()*.019,unit*(fighting?2.6:4.4),weight,-.36);
    }
    if (pulse[i]!=='.' && !lost) {
      v.drum(lane,when,pulse[i]==='b',fighting ? .096 : night ? .032 : .045);
    } else if (tense && i===0 && !lost) v.drum(lane,when,true,.061);
  }

  // Every other full statement thins out for two bars, keeping a reading pause.
  const gap = Math.floor(bar/16)%2 && (index===6 || index===7);
  if (!gap && (!lost || index%2===0)) {
    const phrase = tune[index];
    for (let i=0; i<phrase.length; i++) {
      const d = parseInt(phrase[i],11);
      if (!d) continue;
      let count = 1;
      while (phrase[i+count]==='-') count++;
      const at = t + i*unit + .017;
      const len = unit * count;
      const pitch = note(score,d) - (lost ? 12 : 0);
      const plucked = ['lute','harp','oud','glass'].includes(lead);
      const accent = (i===0 ? 1.1 : .96)*(night && !fighting ? .84 : 1);
      voice(lead,pitch,at,plucked ? Math.min(2.4,len+1.18) : len*1.04+.06,
        accent*(plucked ? .084 : .059),answer ? -.1 : .105);
      if (!lost && (bright || (bar%4===3 && answer)) && count>=3) {
        voice('harp',pitch+12,at+unit*.53,1.55,.018,.43);
      }
    }
  }
  return length;
}

function details(v,lane,scene,bar,t) {
  const {area,rain,night,indoors,magic,fire} = scene;
  const score = scores[scene.track];
  const root = score.root;
  if (magic && bar%3===0) v.bell(lane,t+.24,root+12,.008,-.26);
  if (fire || indoors) {
    for (let i=0; i<3; i++) v.rustle(lane,t+.05+i*.39+Math.random()*.21,950+1300*Math.random(),.052,.049,-.25);
  }
  if (indoors) return;
  if (rain) {
    for (let i=0; i<5; i++) v.rustle(lane,t+i*.28+Math.random()*.2,900+2400*Math.random(),.104,.051,Math.random()*1.5-.75);
  }
  if (area==='tower' && bar%4===0) v.bell(lane,t+.085,root-5,.032);
  if (area==='beacon' && bar%8===4) v.tone(lane,'horn',root-17,t+.32,2.54,.037,-.45);
  if (area==='harbor' && bar%8===3) v.bell(lane,t+.54,root,.015,-.52);
  if (rain) return;
  if (area==='forest' && bar%3===1) {
    if (night) {
      v.tone(lane,'flute',root+7,t+.05,.58,.015,.64,-.6);
      v.tone(lane,'flute',root+2,t+.83,.8,.011,.58,-1);
    } else {
      for (let i=0; i<3; i++) v.tone(lane,'sine',root+25+i*2,t+.2+i*.18,.18,.013,.55,4-i*4);
    }
  }
  if (area==='street' && bar%3===0) {
    // Stall bells and uneven wooden clops suggest an off-screen cart.
    v.bell(lane,t+.18,root+7,night ? .006:.013,.42);
    if (!night) for (const offset of [.37,.48,1.02,1.14]) v.drum(lane,t+offset,false,.033);
  }
  if (area==='desert' && bar%4===1) {
    for (const offset of [.31,.48,.79]) v.rustle(lane,t+offset,3900,.171,.028,.38);
  }
  if (area==='mountain' && bar%4===2) v.tone(lane,'flute',root+7,t+.55,2.75,.018,.48,-.56);
}

const cues = {
  success:[1,3,5], fail:[3,2,1], settle:[5,8], victory:[1,5,8,10], defeat:[5,3,2,1],
  start:[1,5,9,8], travel:[2,5], heal:[3,5,8], combat:[1,5,1], equip:[5,8],
};
function effect(bank,v,scene,name) {
  const {c,effects:out} = bank;
  const t = c.currentTime+.009, score = scores[scene.track];
  if (name==='click') {
    v.rustle(out,t,1300,.047,.089);
    v.tone(out,'harp',score.root+7,t,.095,.027);
  } else if (name==='roll') {
    [.0,.042,.098,.172,.273,.402].forEach((delay,i) => {
      v.rustle(out,t+delay,1380+850*Math.random(),.062,.13-i*.012,i*.115-.42);
      v.tone(out,'lute',56+Math.random()*9,t+delay,.077,.06-i*.005,i*.115-.42,-3);
    });
  } else if (name==='hit' || name==='miss') {
    v.rustle(out,t,900,.28,.155);
    if (name==='hit') v.drum(out,t+.052,true,.19);
  } else if (Object.hasOwn(cues,name)) {
    const low = ['defeat','fail','combat'].includes(name);
    const short = ['equip','settle'].includes(name);
    const speed = short ? .062 : name==='defeat' ? .25 : .12;
    cues[name].forEach((degree,i) => {
      v.tone(out,low?'oud':'harp',note(score,degree)-(low?12:0),
        t+i*speed,short ? .39:1.03,short ? .055:.081);
    });
  }
}

export const defaultLevels = Object.freeze({music:.46,ambient:.18,effects:.60});
const audioPrefs = 'harbor-mix-1';

// Keep the previous positive setting per channel, including across reloads.
// The master switch stays session-only so opening a page never starts playback.
export function createMixer(sound, storage = ()=>globalThis.localStorage) {
  const levels = {...defaultLevels}, restore = {...defaultLevels};
  const normalize = value=>Math.round(Math.max(0,Math.min(1,value))*100)/100;
  try {
    const prefs = JSON.parse(storage().getItem(audioPrefs) || '{}');
    for (const key of Object.keys(levels)) {
      if (Number.isFinite(prefs?.[key])) levels[key] = normalize(prefs[key]);
      const previous = prefs?.restore?.[key];
      if (Number.isFinite(previous) && normalize(previous)>0) restore[key]=normalize(previous);
      if (levels[key]) restore[key]=levels[key];
    }
  } catch { /* Storage is optional, including in private browsing. */ }
  sound.setLevels({...levels});
  function set(key,value) {
    if (!Object.hasOwn(levels,key) || !Number.isFinite(value)) return;
    levels[key]=normalize(value);
    if (levels[key]) restore[key]=levels[key];
    sound.setLevels({[key]:levels[key]});
    try { storage().setItem(audioPrefs,JSON.stringify({...levels,restore})); } catch {}
  }
  function toggle(key) {
    if (Object.hasOwn(levels,key)) set(key,levels[key] ? 0 : restore[key]);
  }
  return {levels:()=>({...levels}),set,toggle};
}

export function createSoundscape() {
  let scene = readScene(), bank, v, layer, weather, tick, retire;
  let wanted = false, nextBar = 0, bar = 0, lastCue = -1;
  const levels = {...defaultLevels};
  let skippedMusic = false;
  function setLevels(update = {}) {
    for (const id of Object.keys(levels)) {
      if (!Number.isFinite(update?.[id])) continue;
      levels[id] = Math.max(0,Math.min(1,update[id]));
      if (bank) glide(bank[id].gain,levels[id],bank.c.currentTime,.028);
    }
    if (bank && wanted && levels.music && skippedMusic) {
      // Resume a skipped bar immediately without duplicating the ambient cues.
      skippedMusic=false;
      const start=bank.c.currentTime+.025;
      nextBar=start+arrange(v,layer.music,scene,bar-1,start);
    }
  }
  function schedule() {
    if (!wanted || !bank || document.hidden || bank.c.state!=='running') return;
    const now = bank.c.currentTime;
    if (nextBar>now+.52) return;
    // Skip a missed deadline rather than playing a burst of overdue notes.
    const t = Math.max(nextBar,now+.028);
    if (levels.ambient) details(v,layer.ambient,scene,bar,t);
    const score = scores[scene.track];
    skippedMusic = !levels.music;
    nextBar = t + (levels.music ? arrange(v,layer.music,scene,bar,t) : score.picking.length*30/score.bpm);
    bar++;
  }
  function changeTrack() {
    const {c,tone,ambient} = bank, t = c.currentTime;
    if (layer) {
      // All sources in a phrase have a scheduled stop. Once faded, the old
      // layer can finish its release and be collected without another timer.
      for (const lane of Object.values(layer)) glide(lane.gain,0,t,scene.fighting ? .13:.34);
    }
    layer = {music:gainNode(c,tone,0),ambient:gainNode(c,ambient,0)};
    for (const lane of Object.values(layer)) glide(lane.gain,1,t,scene.fighting ? .13:.38);
    bar = 0;
    skippedMusic = false;
    nextBar = t + .065;
    schedule();
  }
  function setScene(state) {
    const previous = scene;
    scene = readScene(state);
    if (!bank || !wanted) return;
    weather(scene);
    if (scene.track!==previous.track || scene.lost!==previous.lost) changeTrack();
  }
  function pause() {
    clearInterval(tick);
    tick = undefined;
  }
  async function sync() {
    if (!bank || !wanted) return;
    const {c} = bank;
    pause();
    if (document.hidden) {
      await c.suspend();
      return;
    }
    await c.resume();
    if (!wanted || bank?.c!==c || document.hidden || tick!==undefined) return;
    schedule();
    tick = setInterval(schedule,260);
  }
  function onVisibility() {
    sync().catch(()=>{ /* A subsequent user gesture can resume blocked audio. */ });
  }
  function disable() {
    if (!bank || !wanted) return;
    wanted = false;
    skippedMusic = false;
    pause();
    document.removeEventListener('visibilitychange',onVisibility);
    const {c,master} = bank;
    glide(master.gain,0,c.currentTime,.026);
    retire = setTimeout(()=>{
      if (wanted || bank?.c!==c) return;
      c.close().catch(()=>{});
      bank = layer = weather = v = undefined;
    },c.state==='running'?170:0);
  }
  async function enable() {
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) throw new Error('当前浏览器不支持 Web Audio，无法播放游戏声音。');
    clearTimeout(retire);
    if (wanted) return sync().then(()=>true);
    wanted = true;
    let c;
    try {
      c = bank?.c ?? new Context({latencyHint:'interactive'});
      if (!bank) {
        bank = mixer(c);
        v = voices(bank);
        weather = atmosphere(bank);
      }
      lastCue = -1;
      setLevels(levels);
      weather(scene);
      changeTrack();
      glide(bank.master.gain,.9,c.currentTime,.12);
      document.addEventListener('visibilitychange',onVisibility);
      await sync();
      return wanted;
    } catch {
      if (bank) disable();
      else {
        wanted = false;
        c?.close().catch(()=>{});
      }
      throw new Error('游戏声音无法启动，请允许此页面播放声音后再试。');
    }
  }
  function cue(name) {
    if (!wanted || !bank || !levels.effects || document.hidden || bank.c.state!=='running') return;
    const now = bank.c.currentTime;
    if (name==='click' && now-lastCue<.057) return;
    if (name==='click') lastCue = now;
    effect(bank,v,scene,name);
  }
  return {enable,disable,setScene,setLevels,cue,getTrack:()=>scores[scene.track].title};
}
