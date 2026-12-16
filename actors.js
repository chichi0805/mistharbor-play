// Integer-pixel sprites. Each row is packed once into horizontal runs. Anchors for
// cloth, boots, hair, hands and faces stay independent so motion never stretches a pixel.
const sprite = rows => rows.trim().split('\n').map(row =>
  [...row.trim().matchAll(/([a-z#])\1*/g)].map(m => [m.index, m[0].length, m[1]]));
const { sin, cos, round, PI } = Math;
function px(c, color, x, y, w = 1, h = 1) {
  c.fillStyle = color;
  c.fillRect(round(x), round(y), w, h);
}
function stamp(c, art, colors, x, y, sway) {
  for (let i = 0; i < art.length; i++) {
    const left = x + (sway ? round(sway(i)) : 0);
    for (const [dx, width, ink] of art[i]) px(c, colors[ink], left + dx, y + i, width);
  }
}
function oval(c, color, x, y, rx, ry) {
  for (let i = -ry; i <= ry; i++) {
    const w = round(rx * Math.sqrt(1 - i * i / (ry * ry)));
    px(c, color, x - w, y + i, 2 * w + 1);
  }
}
function star(c, x, y, color, r) {
  px(c, color, x - r, y, 2 * r + 1);
  px(c, color, x, y - r, 1, 2 * r + 1);
  px(c, '#ffffef', x, y);
}
function halo(c, x, y, tint, size) {
  oval(c, tint + '12', x, y, size, size);
  oval(c, tint + '25', x, y, round(size * .63), round(size * .63));
  oval(c, tint + '48', x, y, round(size * .31), round(size * .31));
}
const ranger = {
  '#':'#10131e', a:'#122332', b:'#17434c', c:'#206f73', d:'#42a79f', e:'#93e3c8',
  j:'#31202a', l:'#5e3634', m:'#996044', n:'#d39359', g:'#ac6b37', y:'#ecb956',
  w:'#fff1ad', s:'#ad5842', f:'#e79258', p:'#ffd498', h:'#38212a', i:'#743b30',
  r:'#b7653b', u:'#263446', v:'#3e5661', z:'#859da0',
};
const priest = {
  ...ranger, a:'#431d33', b:'#832939', c:'#c63a35', d:'#f06d39', e:'#ffb458',
  h:'#82614e', i:'#deae72', r:'#fff2bc', u:'#766477', v:'#c0a69a', z:'#fff3d4',
};

const cape = sprite(`
  ..........######
  .........#cdecba#
  ........#cdccccc#
  .......#ccbcbbba#
  .......#dbcbacba#
  ......#cbbcbacba#
  ......#cbcbaabba#
  .....#dbcbbaaba#
  ....#dbccbaabba#
  ....#cbcbbaaba#
  ...#cbccbbaba#
  ..#dcccbbaaa#
  .#dcbbbaaa##
  #ccbbaygg#..
  #bgayy###...
  #gy###......
  ###.........
`);
const boot = sprite(`
  #auv#
  #auv#
  #ajv#
  #lgm#
  #gyy#
  #jll#
  #jlm#
  #jlmm##
  #jllmng#
  ########
`);
const bentKnee = sprite(`
  .......####..
  ...####jlug#.
  ..#ylllzuuv#.
  .#gmljujlll#.
  #nlijlljjj#..
  ##########...
`);
const coat = sprite(`
  ...########..
  ..#dcdeeccc#.
  .#cdeccbaacy#
  #cdbbcceyywd#
  #dcacbayyggc#
  #cbab#yvzvyg#
  .#ba#ygvzvv#.
  .#gg#uvzvvu#.
  .#jl#mllgyl#.
  .#sm#jgmywj#.
  ..##buzvzyu#.
  ...#buvzvyzv#
  ..#cbavvuyyg#
  ..##########.
`);
const gown = sprite(`
  ...#bvzvzyv#..
  ..#cavzvzyzu#.
  ..#cvvzvzyzv#.
  .#cbuzvzvyzv#.
  .#bvvzvzvyzzv#
  #cbuzvvzzgyzv#
  #cyygzvvzzgyz#
  #bygyyyyyyyyg#
  .############.
`);
const head = sprite(`
  .....######....
  ...##ihirii##..
  ..#ihrirrrirh#.
  ..#hrhihiihirr#
  .#hihihhhiihh#.
  ..#ihhhsfhipp#.
  ##hiihsfppshp#.
  #ffshhfppp#fp#.
  .#sffhfspp#fpp#
  ..#gyhfsfpppp#.
  ..#h#hhsffslp#.
  ...###hsffpp#..
  .....######....
`);
const circlet = sprite(`
  .........y....
  ...g....ywy.g.
  ...yyg..yrygy.
  ....gyyyyyyg..
`);
const torch = sprite(`
  #gyyyg#
  .#ggg#.
  ..#y#..
  ..#m#..
  ..#g#..
  ..#m#..
  ..#n#..
  ..#m#..
  ..#l#..
  ..###..
`);
const flame = sprite(`
  ...a...
  ..ab...
  ..ab..a
  .abb.ab
  .abc.bb
  abccbbb
  abcdccb
  .bcddc.
  ..bcb..
`);
const fire = { a:'#ea4521', b:'#ff832a', c:'#ffd750', d:'#fffcca' };
const magic = { a:'#6860ff', b:'#388fff', c:'#54f1ff', d:'#f1ffff' };

function drawTorch(c, x, y, t, enchanted) {
  const f = enchanted ? magic : fire;
  const glow = enchanted ? '#56caff' : '#ff9c2b';
  const flicker = sin(t * 15) + .6 * sin(t * 24);
  halo(c, x, y - 9, glow, 10 + round(flicker));
  stamp(c, torch, ranger, x - 3, y - 6);
  stamp(c, flame, f, x - 3, y - 14, i => (1 - i / 8) * (sin(t * 12 + i * .63) + flicker));
  for (let i = 0; i < 4; i++) {
    const p = (t * .85 + i / 4) % 1;
    const sx = x + (i % 2 ? 1 : -1) * (1 + 2 * sin(PI * p)) - p * 3;
    px(c, p < .5 ? f.c : f.b, sx, y - 11 - 12 * p);
  }
}

function drawHero(c, t, hero, world, equipment, pose) {
  const solar = /太阳神牧师|日神牧师|太阳祭司/.test(hero?.role);
  const p = solar ? priest : ranger;
  const item = (typeof equipment === 'string' ? equipment : equipment?.name || equipment?.gear) || world?.gear;
  const { dash, brace, down, busy } = pose;
  const wave = sin(t * 3.6);
  const step = busy && (t * 1.3) % 1 < .24 ? 1 : 0;
  const rise = round((wave > .46 ? -1 : 0) + 2 * brace + 7 * down);
  const lean = round(2 * dash - brace + 2 * down);
  const lift = down ? 0 : round(2 * dash + step);
  const flutter = i => (i / 16) * (sin(t * 4.5 - i * .46) * 1.6 - 2 * dash);
  const light = world?.light;
  const lit = light === '普通火把' || light === '魔法火把';
  const hand = (lit ? 11 : 9) + lean + round(2 * dash);
  const wrist = rise - (lit || dash > .1 || brace > .1 ? 17 : 13);

  oval(c,'#080d18a0',0,0,11,2);
  stamp(c, cape, p, lean - 12, -21 + round(rise * .55), flutter);
  stamp(c, boot, p, lift + round(3 * down), -10 - lift);
  if (down > .55) stamp(c, bentKnee, p, -9, -6);
  else stamp(c, boot, p, -6 - round(dash * 2), -10);
  if (item === '雾行靴') {
    px(c, '#87efe9', -6 - round(dash * 2), -6, 4);
    px(c, '#87efe9', lift + 1, -6 - lift, 3);
    px(c, '#69cde3', -7, -5, 2);
  }
  if (solar) stamp(c, gown, p, lean - 7, -13 + round(rise * .4));
  const shoulder = lean + 3;
  for (let i = 0; i <= hand - shoulder; i++) {
    const y = round(rise - 17 + (wrist - rise + 17) * i / (hand - shoulder));
    px(c, p['#'], shoulder + i, y - 2, 1, 5);
    px(c, p.v, shoulder + i, y - 1, 1, 3);
    px(c, p.z, shoulder + i, y - 1);
  }
  if (lit) drawTorch(c, hand + 1, wrist, t, light === '魔法火把');
  px(c, p['#'], hand - 1, wrist - 1, 4, 4);
  px(c, p.f, hand, wrist, 2, 2);
  px(c, item === '鹰眼指环' ? p.w : p.p, hand, wrist, 2);
  if (item === '鹰眼指环') px(c, '#91ffdf', hand - 1, wrist, 1, 2);
  stamp(c, coat, p, lean - 6, -22 + rise);
  const jewel = ({ 潮汐护符:'#60f9ef', 赤铜徽章:'#ff7547', 回声吊坠:'#e09eff' })[item] || p.y;
  px(c, p.g, lean + 1, rise - 18, 3, 3);
  px(c, jewel, lean + 1, rise - 17, 3);
  px(c, jewel, lean + 2, rise - 18, 1, 3);
  px(c, '#fff5d8', lean + 2, rise - 18);

  const hx = lean - 6, hy = -34 + rise + round(down);
  for (let i = 0; i < 7; i++) {
    const y = hy + 7 + i * .5 + sin(t * 4.4 - i * .72) * i * .23;
    px(c, p['#'], hx + 3 - i, y, 1, 4);
    px(c, i < 5 ? p.i : p.h, hx + 3 - i, y + 1, 1, 2);
  }
  stamp(c, head, p, hx, hy);
  if (t % 4.1 < .14 || down) {
    px(c, p.s, hx + 10, hy + 7, 1, 2);
    px(c, p.h, hx + 10, hy + 8, 2);
  } else px(c, solar ? '#ffd26a' : '#71f9db', hx + 10, hy + 7);
  if (solar) stamp(c, circlet, p, hx, hy - 1);
  if (lit) {
    const edge = light === '魔法火把' ? '#92eaff' : '#ffe499';
    px(c, edge, hx + 12, hy + 5, 1, 2);
    px(c, edge, hx + 13, hy + 8);
    px(c, edge, lean + 6, rise - 19);
  }
}

// The ferryman keeps a lantern. The desert guide wears a red wrap with a gold clasp.
const guide = sprite(`
  ......#####.....
  ....##cdecc##...
  ...#ddccccccb#..
  ..#ccbbbccbbb#..
  ..#gyyyyyyygb#..
  .#bbbbbbbbcba#..
  ..#ffsfppfshh#..
  ..#p#fsffshih#..
  .#ffpfssshih#...
  ..#sfshiiih#....
  ...#hhiiihbbb#..
  ...#bhhhbcccba#.
  ..#cbbbbbbccba#.
  ..#bcbggbbaabba#
  .#bcbyyybacbbba#
  .#abbgggblmcbba#
  .#ajbbab#jmbaba#
  ..#aabbb#sm#aba#
  ..#bgmmggggbaba#
  ..#cbabbbbcbaaa#
  .#ccbaabbbccbaa#
  .#cbababbbcbbaa#
  .#bbabaabbcbba#
  #bggaaaaagggba#
  .#############.
  ..#lm#...#jl#..
  .#jll#..#jll#..
  .#####..#####..
`);
const keeper = { ...ranger, a:'#372436', b:'#614038', c:'#9f5036', d:'#d08246', e:'#f5bc6a', h:'#596476', i:'#a8aba0' };
function drawGuide(c,t,desert) {
  const p = desert ? { ...priest, h:'#362235', i:'#78402f' } : keeper;
  const bob = sin(t * 2.5) > .73 ? -1 : 0;
  oval(c,'#080e1788',0,0,9,1);
  stamp(c, guide, p, -7, -28 + bob);
  if (bob) {
    px(c, p['#'], -6, -1, 5);
    px(c, p['#'], 1, -1, 5);
  }
  if (!desert) {
    const x = -8 + sin(t * 2.1);
    halo(c, x, -8 + bob, '#ffb543', 6);
    px(c, p['#'], x - 2, -12 + bob, 5, 7);
    px(c, p.g, x - 1, -11 + bob, 3, 5);
    px(c, '#ffae48', x - 1, -10 + bob, 3, 3);
    px(c, p.w, x, -10 + bob, 1, 3);
    px(c, p.f, -7, -13 + bob, 2, 2);
  } else {
    px(c, p.y, -4, -25 + bob, 1, 3);
    px(c, p.w, -5, -24 + bob, 3);
  }
}

const spirit = sprite(`
  ..............#......#.
  .............#e#....#d#
  ............#ed#...#dc#
  ......######dc#..##dcb#
  ....##deeeedcb###eccbb#
  ...#deccbccbbcccddcba#.
  ..#dccbbaaabbcccbbbaa#.
  .#cdbaaaaaaaabbcbbaa#..
  .#ca###aa###aabccba#...
  #ba#ww#e#www#aaccba#...
  #aa####d####aaabdcba#..
  .#aa##abbaa#aaaabdcba#.
  ..#a#abcca##abbbbcddcb#
  ...###aba##abccbbbaaa##
  .....#####abcdeccbb##..
  ....#dcbbbcdddcbbccba#.
  ...#cbccceddcbaabbcddb#
  ..#dbbbcdccbaa##abccba#
  ..#cbaaacbaaa#..#abccb#
  .#cb#aabbbba#....#acdd#
  .#ba#abcbba#......#abb#
  #db##acbba#........###.
  #c#..#bccba#...........
  ##....#bcdcb#..........
  .......#bbcdcc#........
  ........##bcdcb###.....
  .........##bcbbbbb#....
  ...........###...##....
`);
const giant = sprite(`
  ............#####...........
  .........###zyymn###........
  ........#zyyygnmmmll#.......
  .......#ygngmmmngmml#.......
  .......#nggjjjlllllm#.......
  .......#gl#wwwee##lj#.......
  .......#ml######jllj#.......
  .......#lgnmlglggll#........
  ........#mgnmlmllj#.........
  ....######lllljjj######.....
  ...#yyngg######j#zyyyyng#...
  ..#ynggmmnnyggl#zygggnnml#..
  .#ngg#gyyyngnm#yggggnngml#..
  .#mml#mgnnymml#ggn#lmngml#..
  .#lj#lmmmegglm#gnmlmlmll#...
  ..##.#lmewejml#llmjlllj#....
  .....#llmejjmlj########.....
  .....#mlljllljl#............
  ......#gyyggmml#............
  .......#mmljjl#.............
  ........######..............
`);
const boulder = sprite(`
  ..####...
  .#ygnn##.
  #ygnmnml#
  #nmllmml#
  #glmmljl#
  #lljjll#.
  .######..
`);
const stone = { ...ranger, j:'#341d2c', l:'#643537', m:'#995040', n:'#bc6944', g:'#d98b50', y:'#ffc165', z:'#ffe09a', e:'#ff6437', w:'#fff395' };
const bronze = { ...stone, j:'#142036', l:'#203c45', m:'#345d61', n:'#548982', g:'#b0804f', y:'#eab765', z:'#ffeea9', e:'#58dff2', w:'#cbffff' };
const tide = { '#':'#0b1426', a:'#142137', b:'#1b4157', c:'#256d80', d:'#3fbdbd', e:'#97fbea', w:'#f1ffea' };
const spectral = [
  { ...tide, a:'#221a39', b:'#41295d', c:'#704aa3', d:'#bb81e9', e:'#f5bcfc' },
  { ...tide, a:'#312036', b:'#692944', c:'#b64560', d:'#eb785c', e:'#ffcb82' },
  { ...tide, a:'#152b29', b:'#225047', c:'#48946e', d:'#87d479', e:'#d8f982' },
];

function drawEnemy(c, t, name, desert, recoil) {
  const rocks = desert || /铜钟|石|岩|沙|守卫|魔像/.test(name);
  const hash = [...name].reduce((n, ch) => n + ch.codePointAt(0), 0);
  const familiar = /潮|雾|水|浪/.test(name);
  const p = rocks ? (desert || /沙|岩/.test(name) ? stone : bronze)
    : familiar ? tide : spectral[hash % spectral.length];
  const hover = sin(t * 3 + .3);
  const height = round(-33 + hover * 2 + recoil * 2);
  oval(c, '#090b1d7a', 1, 0, 11 - round(hover), 2);
  halo(c, -1, height + 13, p.e, 15);
  if (rocks) {
    for (let i = 0; i < 4; i++) {
      const hand = i < 2;
      const side = i % 2 ? 1 : -1;
      const lift = round(sin(t * 4 + i * 2));
      stamp(c, boulder, p, side * (hand ? 12 : 5) - 4,
        height + (hand ? 17 : 22) + lift);
    }
    stamp(c, giant, p, -14, height);
    halo(c, -2, height + 5, p.e, 4);
    if (sin(t * 6) > .48) star(c, -5, height + 15, p.e, 1);
  } else {
    // Separate trailing ribbons turn under the body at different speeds.
    for (let strand = 0; strand < 3; strand++) {
      const y = height + 17 + strand * 4;
      for (let i = 0; i < 16 - strand * 2; i++) {
        const h = y + sin(i * .44 - t * 4 + strand) * (1 + i * .11);
        px(c, p.a, i, h, 2, i < 10 ? 3 : 1);
        if (i < 13) px(c, i < 6 ? p.c : p.d, i, h);
      }
    }
    stamp(c, spirit, p, -11, height, i => i < 14 ? 0 : sin(t * 5 + i * .48) * (i - 13) / 7);
    halo(c, -5, height + 9, p.e, 5);
  }
  // Suspended chips or motes fall back into the visual footprint of the creature.
  for (let i = 0; i < 11; i++) {
    const phase = (t * .59 + i * .233) % 1;
    const dx = sin(i * 17 + t * 1.5) * 15;
    const y = -3 - 35 * phase;
    if (Math.abs(dx) < 11 && phase > .2) continue;
    px(c, phase > .7 ? (rocks ? p.m : p.c) : p.e, dx, y, rocks ? 2 : 1, i % 2 + 1);
  }
}

function burst(c, x, y, age, color) {
  if (age < 0 || age > 1) return;
  const r = 3 + 14 * (1 - (1 - age) ** 2);
  if (age < .42) {
    halo(c, x, y, color, 12);
    star(c, x, y, color, round(6 * (1 - age)));
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 2 * PI / 14;
    const reach = r * (i % 2 ? 1 : .65);
    const dx = x + reach * cos(a), dy = y + reach * sin(a) + age * age * 6;
    px(c, age < .5 && i % 3 ? '#fffee6' : color, dx, dy, age > .6 ? 1 : 2);
  }
}

function feedback(c, age, outcome, fighting, solar) {
  const color = solar ? '#ffbe57' : '#71f9ee';
  const guard = outcome === 'guarded' || outcome === 'defeat';
  const struck = /^(hit|victory|miss)$/.test(outcome) || (fighting && outcome === 'success');
  if (struck || guard) {
    // A short parabolic trail. Impact and recoil peak on the same frame.
    for (let i = 0; i < 8; i++) {
      const p = (age - .08 - .017 * i) * 2.7;
      if (p < 0 || p >= 1) continue;
      const x = guard ? 63 - p * 50 : 14 + p * 46;
      const y = -18 - sin(p * PI) * 6 - (outcome === 'miss' ? p * 22 : 0);
      const hue = guard ? '#ffa777' : color;
      if (!i) star(c, x, y, hue, 2);
      else px(c, i < 3 ? '#fff7d1' : hue, x, y, 2, 1);
    }
    if (outcome !== 'miss') burst(c, guard ? 14 : 63, -19, (age - .44) * 1.65, guard ? '#ffbd78' : color);
    if (outcome === 'guarded' && age < .8) {
      for (let y = -10; y <= 10; y++) {
        const x = 14 - round(y * y * .044);
        px(c, '#9efffa', x, -18 + y, 2);
        px(c, '#53cbf850', x - 3, -18 + y, 3);
      }
    }
  } else if (outcome === 'success' || outcome === 'healed' || outcome === 'rested' || outcome === 'truce') {
    for (let i = 0; i < 4; i++) {
      const p = (age - i * .11) * 1.25;
      if (p >= 0 && p < 1) star(c, (i % 2 ? 1 : -1) * (8 + sin(p * PI) * 4),
        -5 - p * 32, outcome === 'healed' ? '#76ffab' : '#ffdf79', p < .72 ? 2 : 1);
    }
  }
}

// x and ground are the hero's foot anchor, time and engagedAt are in seconds.
// The renderer consumes a snapshot and never writes back to game state.
export function drawActors(ctx, { time = 0, x = 0, ground = 0, combat, hero, world, equipment, outcome, engagedAt }) {
  const age = time - engagedAt;
  const active = age >= 0 && age < 1.2;
  const t = Math.floor(time * 18) / 18;
  const desert = world?.climate === '沙漠边城';
  const down = outcome === 'defeat' || hero?.hp === 0;
  const solar = /太阳神牧师|日神牧师|太阳祭司/.test(hero?.role);
  const ghost = active && (outcome === 'victory' || outcome === 'defeat');
  const pulse = (start, end) => age > start && age < end ? sin(PI * (age - start) / (end - start)) : 0;
  const rushing = (combat || ghost) && /^(hit|miss|success|victory)$/.test(outcome);
  const dash = rushing ? pulse(0, .71) : 0;
  const brace = outcome === 'guarded' ? pulse(.1, .85) : 0;
  const recoil = outcome === 'miss' ? pulse(.18, .88) : rushing ? pulse(.33, .83) : 0;
  const slump = down ? (active ? Math.min(1, Math.max(0, (age - .4) * 3)) : 1) : 0;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(round(x), round(ground));
  ctx.save();
  if (combat || ghost) {
    ctx.translate(72 + round(recoil * 5 - brace * 6), 0);
    if (ghost && outcome === 'victory') ctx.globalAlpha *= Math.min(1, Math.max(0, (1 - age) * 2));
    drawEnemy(ctx, t, combat?.enemy?.name || '潮影', desert, recoil);
  } else if (!down) {
    ctx.translate(64, 0);
    drawGuide(ctx, t, desert);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(round(7 * dash - brace * 2), 0);
  drawHero(ctx, t, hero, world, equipment, { dash, brace, down:slump, busy:!!combat });
  ctx.restore();
  if (active) feedback(ctx, age, outcome, !!combat, solar);
  ctx.restore();
}
