import { heroIndex } from './faces.js';

// The entire silhouette is drawn on a 48 × 72 grid. Only local palettes and
// numeric pixel coordinates go into the SVG, never equipment or character text.
const ink='#0a111e', shadow='#191d31', deep='#362433', leather='#603537', hide='#995340',
  russet='#c47948', gold='#ebb45c', glint='#fff3b9', snow='#edfbff', silver='#a7b9d0';
const iron=['#1d2436','#354361','#607495','#9bafc6','#dae8e7'];
const colors={
  jade:['#112435','#164040','#286969','#43988b','#86d3b5'],
  ivory:['#512c36','#95563d','#ce8a45','#f7d28b','#fff6db'],
  iris:['#221934','#403065','#6146a2','#9b76d7','#edbeff'],
  red:['#281a2a','#611e35','#a33840','#de5550','#f89d72'],
  wine:['#30172b','#5b1833','#8c2849','#bd4660','#fe8c81'],
  leaf:['#142522','#254132','#417141','#78a955','#c2da77'],
  blue:['#17223b','#203961','#375b91','#6397bd','#aadce3'],
  night:['#171728','#2c2a3b','#474455','#6c6c80','#a0abb1'],
  stars:['#151936','#272c63','#374ca2','#4974d5','#8bb8f8'],
};
const profiles=[
  // Complexion from shadow to light, hair from shadow to light, tunic, iris.
  ['7a3a38 a8553e d97c50 f5aa6c ffda95','281623 52242a 8d3f2b ca622d fda751','jade','#ffc351'],
  ['401c26 602b2b 904631 b2693c e69954','140f20 22192a 3b2630 62302b 94553c','ivory','#ffcf71'],
  ['823850 b65a56 e6977e f9c19e ffe6c3','463355 7e648d b79fbf e3d2e0 fff8f1','iris','#c488ff'],
  ['672e30 93433b c97254 f49867 ffcc8f','321728 632637 9e3c30 db662f ffaa63','red','#ffa663'],
  ['723039 ab4a40 d77555 f9ac72 ffe0a0','481826 862329 cd3b22 fc6929 ffb949','wine','#91d29b'],
  ['6b3539 9e5342 d97b55 f6a874 ffdf9b','523029 935532 bf833d eab454 ffe7a0','leaf','#71efac'],
  ['713335 a94e38 d9794f f59767 ffb771','434058 766477 a499a8 d9d5d2 fff8df','blue','#a7dafa'],
  ['703039 a64e43 dd815b f3ad80 ffd59c','120f20 241728 392336 603341 ad5036','night','#d57242'],
  ['292246 493e74 6663a2 948ac4 cdc5f2','101429 1c2040 25295c 344288 5b71c2','stars','#62fff0'],
];
const slots=['头部','肩背','躯干','腕部','双手','腰部','足部','指环'];
const styles=[
  ['salt-cap','moon-dial','tide-crown'],['gull-cloak','mirror-wrap','dusk-mantle'],
  ['reed-coat','shell-coat','stone-coat'],['echo-band','map-cuff','bell-cuff'],
  ['silk-gloves','cloud-gloves','spark-gloves'],['rope-belt','ember-belt','shell-belt'],
  ['wind-shoes','wake-shoes','star-shoes'],['echo-ring','pact-ring','dawn-ring'],
];
const jewels=['#cbd7da','#77efa3','#70d2ff','#d296ff','#ffd76b'];
const grade=['普通','非普通','珍稀','极珍稀','传说'];
const materials=[
  [colors.jade,iron,colors.blue],[colors.jade,iron,colors.stars],
  [colors.leaf,colors.jade,iron],[iron,colors.ivory,colors.red],
  [colors.iris,iron,colors.leaf],[colors.leaf,colors.red,colors.blue],
  [colors.leaf,colors.jade,colors.iris],[colors.iris,colors.leaf,colors.ivory],
];
const palette=hex=>hex.split(' ').map(c=>'#'+c);
const looks=profiles.map(([skin,hair,cloth,eye],id)=>({
  id,skin:palette(skin),hair:palette(hair),fabric:colors[cloth],eye,
}));

function wornItems(eq){
  const held=Array.isArray(eq?.items)?eq.items:[];
  return slots.map((slot,index)=>{
    const e=held.find(item=>item?.slot===slot && (item.worn ?? eq.worn?.includes?.(item.id)));
    if(!e)return null;
    const bound=e.attuned ?? eq.attuned?.includes?.(e.id);
    const active=e.active!==false && (!e.attune||bound);
    let variant=styles[index].indexOf(e.id);
    if(variant<0){
      let hash=0;
      if(typeof e.id==='string')for(const c of e.id)hash=(hash*31+c.codePointAt(0))>>>0;
      variant=hash%3;
    }
    const gem=jewels[Math.max(0,grade.indexOf(e.rarity))];
    return {variant,active,shine:active&&bound,gem:active?gem:'#67677c',trim:active?gold:'#857076',
      material:materials[index][variant]};
  });
}

// Both the small scene sprite and wardrobe use this read-only interpretation
// of the equipment view. An explicit projected "worn: false" beats old ids.
export function heroLook(hero,eq){
  return {...looks[heroIndex(hero)],parts:wornItems(eq)};
}

function grid(){
  const rows=Array.from({length:72},()=>Array(48));
  function box(x,y,w,h,color){
    for(let b=y;b<y+h;b++)for(let a=x;a<x+w;a++){
      if(a>=0&&b>=0&&a<48&&b<72)rows[b][a]=color;
    }
  }
  function stamp(x,y,pattern,palette,flip=false){
    for(const [j,line] of pattern.trim().split(/\s+/).entries()){
      for(let i=0;i<line.length;i++){
        const color=line[i]==='#'?ink:palette[line[i]];
        if(color)box(x+(flip?line.length-1-i:i),y+j,1,1,color);
      }
    }
  }
  function serialize(){
    // Merge colour runs, then merge consecutive identical rows into rectangles.
    const paths=new Map();
    let previous=new Map();
    rows.forEach((row,y)=>{
      const next=new Map();
      for(let x=0;x<row.length;){
        const color=row[x];
        if(!color){x++;continue;}
        let end=x+1;
        while(row[end]===color)end++;
        const key=x+'-'+end+color;
        let r=previous.get(key);
        if(r)r.h++;
        else{
          r={x,y,w:end-x,h:1};
          if(!paths.has(color))paths.set(color,[]);
          paths.get(color).push(r);
        }
        next.set(key,r);
        x=end;
      }
      previous=next;
    });
    return [...paths].map(([color,runs])=>'<path fill="'+color+'" d="'+runs.map(
      ({x,y,w,h})=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'z').join('')+'"/>').join('');
  }
  return {box,stamp,serialize};
}

const dyes=(r)=>({a:r[0],b:r[1],c:r[2],d:r[3],e:r[4],g:gold,h:glint,t:hide,l:leather,s:shadow});
function inlay(part){
  return {g:part.trim,h:part.active?glint:'#ae9a91',x:part.gem,w:part.shine?snow:part.gem};
}

function cape(g,id,fabric,cloak){
  const {box,stamp}=g;
  if(!cloak && ![1,2,4,5,8].includes(id))return;
  const cm=cloak?.material??fabric;
  const height=id===6?29:cloak?.variant===2?39:33;
  for(let i=0;i<height;i++){
    const left=12-Math.floor(i*.23),right=35+Math.floor(i*.15);
    const y=26+i;
    const edge=i>=height-2;
    box(left-1,y,right-left+3,1,ink);
    box(left,y,right-left+1,1,edge?cm[2]:cm[0]);
    box(left+1,y,3,1,cm[1]);
    box(left,y,1,1,edge?gold:cm[3]);
    box(right-1,y,2,1,cm[1]);
    if(cloak){
      box(left+2,y,1,1,edge?cm[1]:cm[2]);
      if(i>12)box(right-2,y,1,1,cloak.trim);
    }
    if(i===height-1)box(left-1,y,right-left+3,1,ink);
  }
  if(!cloak)return;
  const p={...dyes(cm),...inlay(cloak)};
  if(cloak.variant===0)stamp(5,50,`
    g...g
    .g.g.
    ..x..
    .g.g.
    g...g
  `,p);
  if(cloak.variant===1)stamp(6,48,`
    ..g..
    .gxg.
    gxdxg
    .gxg.
    ..g..
    ..g..
    ..x..
  `,p);
  if(cloak.variant===2){
    for(const [x,y] of [[7,52],[10,48],[8,58],[37,47],[38,55],[34,59],[11,56]]){
      stamp(x-1,y-1,'.x. xwx .x.',p);
    }
  }
}

function legs(g,id,fabric,boots,gear){
  const {box,stamp}=g;
  for(const side of [0,1]){
    const x=side?26:14;
    stamp(x,42,`
      .########
      #ddccbaaa#
      #cccbbbaa#
      #ccbbbbaa#
      #dcbbbaa#
      #cbbbaaa#
      #abbaaa#
      #cbbbaaa#
      .#dcbaaa#
      .#ccbaaa#
      .#bbbaaa#
      .#bbbaaa#
      .#cbbbaa#
      .#bbbaaa#
      .#baaaaa#
      ..#aaaa#
    `,dyes(colors.night),!side);
    const mats=boots?.material??[deep,leather,hide,russet,'#ebad6d'];
    const p={...dyes(mats),...(boots?inlay(boots):{g:hide,h:russet})};
    stamp(x-1,55,`
      .#########
      .#gbbbbca#
      .#dcccbaa#
      .#cbbbaaa#
      .#bbbaaa#
      .#ccbaaa#
      .#bbbbaa#
      .#bbccbaa#
      .#bccddddc#
      .#aaabbbbba#
      .#cccbaaaab#
      .###########
    `,p,!side);
    if(boots){
      stamp(x-1,53,[
        '########## #dheddddc# #gbbxbbba# .##gcaaa# .#cccaaa#',
        '.##....##. #hx####dg# #dgxxxxgc# .#bccgba# .#gddgca# .#ccgba##',
        '..#....#.. .#g####g#. #dcghxgdc# #gcxwwxcg# .#cghxgc# .##cggc## ..#bccb#',
      ][boots.variant],p,!side);
      box(x+1,62,6,1,boots.trim);
      box(x+4,63,2,1,boots.gem);
    }
    if(gear==='雾行靴')stamp(x,58,'...zzzz. ..zwzzz. .zz...z. z....z..',{z:'#74cde6',w:snow},!side);
  }
  if(id===1||id===2){
    const p=dyes(fabric);
    stamp(18,43,`
      #edddccbbba#
      #edcdccbbba#
      #edcdccbbba#
      #ddcdccbbaa#
      #dccddcbbaa#
      #dccdccbbba#
      #dcbccbbcca#
      #dcbdcbbcba#
      #dcbdcbbcba#
      #dcbccabcba#
      #dcbbcabcba#
      #gcbccabcga#
      .#gbccabga#
      ..#gbcbga#
      ...#gbga#
      ....#ga#
      .....##
    `,p);
  }
}

function body(g,id,fabric,skin,gear,parts){
  const [,cloak,coat,cuff,gloves,belt,,ring]=parts;
  const {box,stamp}=g;
  const broad=id===3||id===6;
  const tunic=dyes(fabric);
  const sleeves=dyes(broad?iron:fabric);
  const cloth=coat?.material??fabric;
  const p={...dyes(cloth),...(coat?inlay(coat):{})};
  // The two sleeves have independent highlights and overlap the travelling coat.
  stamp(13,22,`
    ....##############....
    ..##edcccssssccddd##..
    .#edddccbbaabbbbcccba#
    #eddddcccbbaaaabbccba#
    #dddccddccbbaaaabbbaa#
    #dcccddcccbbaaaaabbaa#
    #bccdccccbbbaaaabbcba#
    .#cdccccccbbbbbbbcba#.
    .#cdcccccbbbbbbbbbaa#.
    .#ccccccbbcbbaaaabaa#.
    .#dccbbbbbcbbaaaabaa#.
    .#ccbbbcbcbbbaaabcca#.
    ..#cbbcdccbbbaabcca#..
    ..#ccddccbbbaabbcba#..
    ..#dcbbbbbbaaaabbca#..
    ..#cbbbbccbbaaaabba#..
    ..#bbbccddcbbaaaaba#..
    ..#bccddcccbbbaaaaa#..
    .#cdcbbbbbbaaaabbbaa#.
    .#ddccccbbaaabbbbbaa#.
    .#ddccccbbaaabbbbbaa#.
    #cdcbbcbbaaabbbbccbaa#
    #gdcbbccbaaabbbbccbaa#
    #cggbbcbbaaabbbcccgaa#
    .##cggcbbaaaabccgga##.
    ...###gcbbaaabgg###...
    ......##########......
  `,p);
  if(!coat){
    for(let i=0;i<12;i++){
      const x=29-i;
      box(x,26+i,3,2,deep); box(x,26+i,2,1,hide);
    }
    stamp(22,31,'gggg ghsg gssg gggg',p);
  }else if(coat.variant===0){
    for(let i=0;i<4;i++){
      for(let j=0;j<3;j++)stamp(17+j*5,28+i*2,'edcb. .dba.',p);
    }
    box(17,36,14,1,p.g);
  }else if(coat.variant===1){
    for(let row=0;row<4;row++){
      for(let i=0;i<4-(row%2);i++)stamp(16+i*4+row%2*2,27+row*3,'ddcc .eca .ab.',p);
    }
    stamp(21,29,'..gg.. .gxxg. gxwwxg .gxxg. ..gg..',p);
  }else{
    for(const side of [0,1])stamp(side?24:15,27,`
      edddddccb
      dcccccbbg
      ccddddcgx
      abcccbggc
      bcabggccb
      cbggabbca
      ggbbaaaab
      bcddddccb
      aabbbbbba
      bbdddddba
    `,p,!!side);
  }
  for(const side of [0,1]){
    const x=side?32:8;
    const arm=side?x+1:x;
    stamp(x,25,`
      ..#####..
      .#eccca#.
      #ddcbbba#
      #dccaaba#
      #ccbbaaa#
      #dcccbaa#
      #cbbbaaa#
      ##dcccba#
      #ccbbba#
      #dcbbba#
      #ccbcba#
      #bbbaaa#
      #dcccba#
      #ccbbba#
      #cbbaa#
      .#bbaa#
      .#####
    `,sleeves,!!side);
    if(broad||coat?.variant===2){
      stamp(x-1,24,`
        ...#######.
        ..#geeddcc#
        .#eddddccba#
        #dddcccbaaa#
        #cgddddcccg#
        #baagggggaa#
        .#cdccbbbb#
        ..########
      `,dyes(iron),!!side);
    }
    const hand=gloves?.material??skin;
    const handInk={...dyes(hand),...(gloves?inlay(gloves):{})};
    stamp(arm,39,`
      .#####.
      #dcccb#
      #edccba#
      #dcbbca#
      #cbabca#
      #cbaab##
      .#bba#
      ..###
    `,handInk,!!side);
    if(gloves){
      stamp(arm,38,[
        '.#####. #edddcg# #dgxxgb# #cgggb#',
        '.######. #geddcg# #edccda# #dcxebg# #ccbbba# #agggga#',
        '.#....#. #g####g# #gdxxdg# #gxwwxg# #cdxxdc# .#gggg#',
      ][gloves.variant],handInk,!!side);
    }
    if(cuff){
      const band={...dyes(cuff.material),...inlay(cuff)};
      stamp(arm-1,34,[
        '..####### .#gddxxg# .#agxxea# ..#xwaa#',
        '.######## #gddddccg# #bbxwwxbb# #bbxxaxba# .#gddccg# ..######',
        '.######## #ghggggcg# #cgddccgc# .#gggxgg# ....#hg# .....##',
      ][cuff.variant],band,!!side);
    }else{
      box(arm+1,36,6,2,leather);
      box(arm+1,36,4,1,russet);
    }
    if(!side&&ring){
      stamp(arm+1,42,[
        '.gg. gxwg .gg.',
        '.ggg. ghxxg .ggg.',
        '..g.. .gxg. gxwxg .gxg.',
      ][ring.variant],inlay(ring));
    }
    if(side&&gear==='鹰眼指环')stamp(arm+1,42,'.gg. gxxg .gg.',{g:gold,x:'#77fff4'});
  }
  const trim=belt?inlay(belt):{g:russet,h:gold};
  box(15,38,18,4,deep);box(15,39,18,2,leather);box(15,39,10,1,hide);
  if(belt){
    box(15,38,18,1,trim.g);
    box(15,41,18,1,trim.g);
    stamp(20,37,[
      '...gg... ..ghhg.. .gxxxxg. gxbcbbxg .gxxxxg. ..gggg..',
      '.gg..gg. ghgggggg ghgxxggg ggxwwxgg .ggxxgg. ..gggg..',
      '...gg... .gghhgg. ghhxxhhg ghxwwxhg .gghhgg. ...gg...',
    ][belt.variant],{...tunic,...trim});
    stamp(15,40,'#gggg# #cttc# #cxbc# #dccc# .####.',{...tunic,...trim});
  }else stamp(22,38,'gggg ghbg gbbg gggg',{...tunic,...trim});
  // Shoulder pieces change the visible collar as well as the trailing fabric.
  const mantle=cloak?.material??fabric;
  const collar={...dyes(mantle),...(cloak?inlay(cloak):{})};
  if(cloak){
    for(const side of [0,1])stamp(side?24:8,22,`
      ........########
      .....###ddccccba
      ...##edddccbaaaa
      .##edddccbbbbaaa
      #eddeeedcccbbbba
      #ggddcccddccbbbb
      .##ggddcccddcbbb
      ...##gggdcccddcb
      ......##ggggdcba
      .........###gggb
    `,collar,!!side);
  }else{
    for(let i=0;i<5;i++){
      box(15+i*2,23+i,4,2,mantle[3]);
      box(30-i*2,23+i,4,2,mantle[1]);
    }
    // Signature collars remain part of the travel clothes. A cloak covers them.
    const facing=id===3||id===7?colors.red:fabric;
    for(const side of [0,1])stamp(side?24:11,22,`
      ......#######
      ...###edddccc
      .#eddddcccbba
      #edccbbbbaacc
      .#gcbbacdcbbc
      ...#ggdddcccb
      .....##gddccc
      .......##ggcb
      .........##gg
    `,dyes(facing),!!side);
    if(id===1){
      for(let j=0;j<6;j++)for(const x of [16+j,31-j]){
        box(x,29+j,2,1,glint);box(x,30+j,1,1,gold);
      }
    }
    if(id===2||id===5||id===8)for(const side of [0,1])stamp(side?31:11,25,
      '...g. ..g.. .g.hg hhgg. .g...',dyes(facing),!!side);
  }
  box(21,21,7,4,skin[1]);box(23,23,4,2,skin[2]);
}

function necklace(g,id,gear){
  const {box,stamp}=g;
  // On the shorter figure the beard covers the chest, so fasten the
  // pendant to the shoulder instead of painting through the beard.
  const cx=id===6?32:24;
  if(gear==='潮汐护符'||gear==='回声吊坠'){
    const ocean=gear==='潮汐护符';
    for(let i=id===6?2:0;i<4;i++){
      box(cx-4+i,25+i,1,1,gold);box(cx+4-i,25+i,1,1,gold);
    }
    stamp(cx-2,28,ocean?'.ggg. ghxxg gxwxg .gxg. ..g..':'..g.. .gxg. .xwx. .gxx. ..x..',
      {g:gold,h:glint,w:snow,x:ocean?'#55f9e2':'#eca3fe'});
  }
  if(gear==='赤铜徽章')stamp(id===6?30:28,26,'.ggg. gtthg gtxtg gtttg .ggg.',{g:russet,t:'#be432b',h:gold,x:'#ffce68'});
}

function head(g,id,hair,skin,eye,cap){
  const {box,stamp}=g;
  const h=dyes(hair),s=dyes(skin);
  const face={...s,r:hair[0],f:hair[1],x:eye,w:snow};
  // The plane under the brow turns away from the light. One iris is a pixel
  // narrower than the other. Keep both eyes on the same line for the blink.
  stamp(13,6,`
    ......##########....
    ....##rrrffffffr##..
    ...#ffbbbccbbbbbar#.
    ..#ffbbccddccccbbar#
    ..#rfbccdddddcccbba#
    ..#rbcdddeeeeddccba#
    ..#rbcddeeeeddddccb#
    ..#rbcdddeeddddcccb#
    ###rbccddddddedcccb#
    #ccbbcccccddddeccba#
    #debccddddddddddcba#
    .#babcddddeeddcccba#
    ..#aabccdddddddcba#
    ...##bccdddddcccca#
    ....#abcdddcccbbba#
    .....#abccdddccba#.
    ......#abcdeedcba#.
    .......#abcddccb#..
    ........##aaaba#...
  `,face);
  const fine=id===2||id===5||id===7;
  const brow=skin[0];
  stamp(19,13,fine?`
    ..fff.....ff.
    .rrbcb..bcrr.
    .arrra..brrr.
    .ew#x..d.w#x.
    ..brc.cec.rfb
  `:`
    .rrr.......rr
    rrbbba..bcbrr
    .brrrr...rrr.
    .ew#x..d.w#x.
    .cbrb.cec.rbb
  `,{...face,r:id===6?hair[2]:hair[0]});
  stamp(24,17,`
    ..ed.
    .cded
    ..bab
  `,s);
  const mouth=id===4?'....aab. .rrrwww. ..cdcb..':
    fine?'..baaa. .afffb. ..ddc..':'.aaaab. ..dcd..';
  stamp(22,id===4?19:20,mouth,{...face,r:brow,f:'#b0494a',w:'#ffe1b7'});
  if(!fine&&id!==6){
    box(18,18,1,2,skin[1]);box(19,20,1,2,skin[0]);
    box(20,22,2,1,skin[0]);
  }
  if(id===0||id===5||id===8){
    stamp(9,12,`
      #........
      .###.....
      .#dc###..
      ..#edcc##
      ...#cbac#
      ....#bac#
      .....#a#.
      ......#..
    `,s);
    box(14,19,1,2,gold);box(14,21,1,1,glint);
  }
  if(id===0||id===3)for(let i=0;i<3;i++)box(20+i,18+Math.floor(i*.7),1,1,skin[1]);
  // Hairline and crown. The silhouette changes as well as the palette.
  stamp(12,3,`
    .........#####........
    ......###bbbdc###.....
    ....##dccdecccbcc#....
    ...#eeccedccbaaccb##..
    ..#dedddccbaaacdedcb#.
    .#dcdcccbbaabdcbbaacb#
    #edbccbaabbccba....ab#
    #dcbbbbccddba.......a#
    #cbacdcbbaa.........a#
    #bbadcca............a.
    .#bcdca...............
    .#dcca................
    ..#bba................
    ..#ba.................
  `,h);
  if(id===0||id===8){
    stamp(10,4,`
      ..........#...##..
      ....##...#c###db#.
      ...#cb###dccbcba#.
      ....#dcbbcbbaaaa..
      .###deccbadcba....
      #dccdcbabdcba.....
      .##dccbcbbba......
      ..#ccbabbaa.......
      .#dcaba.a.........
      #dba..a...........
      .#a...............
    `,h);
    stamp(12,3,'..##.... .#ed###. #edcccb# .aabbcdd ....#bad ...#decc .#edccba #ccbbba.',h);
    stamp(27,5,'.ddcccb. #ccbadcc ab...adc .....bac ......ba ......aa',h);
    stamp(14,15,'..ccba ..bba. ...cba ...cb. ....a. ...aa.',h);
  }
  if(id===1){
    stamp(14,5,'..gg.........gg... .ghgggggggggghg.. #dgbbbbgxhgbbbgd# ...ggggghggggg...',h);
    stamp(21,3,'...g... .gghgg. .ghhhg. ghhehhg .ghhhg. .gghgg. ...g...',dyes(colors.ivory));
    stamp(17,18,`
      a..............a
      ab......aaa...ab
      abb....cbbba.aba
      .abbcba....abba.
      ..aabbcccccbba..
      ...abccbccbba...
      ....aabbbbba....
      ......aaaa......
    `,h);
  }
  if(id===2||id===5){
    stamp(13,7,`
      ..dddb.
      ..ecbaa
      .edbaa.
      .dbaa..
      edba...
      edba...
      dcca...
      .dcca..
      .edba..
      ..dba..
      ..dba..
      ..edba.
      ..edcb.
      .edcba.
      .dcba..
      .cba...
      .ca....
    `,h);
    stamp(31,8,'cb# dba# cba# cba# abba# .dba# .dba# .cba# .baa# .baa#',h);
    if(id===2)stamp(21,10,'g.....g .g...g. ..gxg.. ...g...',{g:gold,x:'#d28aff'});
    if(id===5)stamp(12,19,'bdc. .edb .bcd edb. cbda .deb .cb. .gg. .cb. ..a.',h);
  }
  if(id===3||id===7){
    stamp(10,1,'...#####. .##edccb# #edccbbba #dcbbbaaa #dcbaabaa .#bbaaaa. ..###a...',h);
    stamp(12,6,'...gtttgg.. ...ghgtttg. ..........g',h);
    if(id===3){
      stamp(13,10,'###aa. #cbaaa #abaab .#baba ..bbba ...aba',h);
      box(13,17,2,1,gold);
    }else{
      box(9,6,10,1,russet);box(9,5,2,2,'#fd5548');
      stamp(26,8,'acb. .bba ..ca ..ba ..aa ...a',h);
    }
  }
  if(id===4){
    stamp(10,2,`
      ........##########....
      .....###cdddddcccc##..
      ...##ccccddccbbccbba##
      ..#ddcccccbbbbbbaaaaa#
      .#eccbbbaaaaagggggggg#
      .#cbaagggggggtbbbbbba#
      #aagggbbbbbbbbbaaaaa#.
      #ggbbbbbaaaaaaa.......
      .#baaaa...............
    `,dyes(colors.wine));
    stamp(6,1,'.....gggggh. ...ggheeeg.. .ggeedgge... .geddghe.... gddgged..... gdgcg....... gg.......',dyes(colors.ivory));
    box(14,7,3,3,gold);box(15,8,1,1,glint);
  }
  if(id===6){
    stamp(14,9,'gbbgggggggggggggggg. .gggddggghgddggggg.. .......ggggg........',h);
    stamp(14,19,`
      ccc..ccddeedccc..cc
      dcbccedcbbaabcdddcc
      eddeedcbbbbbbccdddb
      edccddddeedcccccbbb
      .ecbcdddccbbbcddcb.
      .ddbccdeccccbddccb.
      cdcabedbbdcbbcdccba
      cdbaedbccdbabbdcbba
      .cbaedbdcbaabccbaa.
      ..gbdcbdbaaabbdgg..
      ..ggdcbdbaabbcagg..
      ..cc.bccddbbba.bc..
      ...d.acccccba..d...
      ......abbbaa.......
      .......baa.........
    `,h);
    stamp(18,13,'deeeeec...deee .aaabbc...acca',h);
    stamp(23,17,'..dcc. .deedc cdddcb .acca.',s);
  }
  if(id===8){
    for(const side of [0,1])stamp(side?31:9,1,`
      .##.....
      #c#.....
      #db#....
      #dcba#..
      .#dccb#.
      ..#ddcb#
      ...#cbaa
      ....#aa.
    `,dyes(iron),!!side);
  }
  if(!cap)return;
  const metal={...dyes(iron),...inlay(cap)};
  if(cap.variant===0){
    const hood={...dyes(colors.jade),...inlay(cap)};
    stamp(10,2,`
      .........#########........
      .......##ddddeedcd##......
      .....##ecbbccddccbba##....
      ....#edbccbbbbcccbbbaa#...
      ...#dcccbaaaaabbccdbbba#..
      ..#dccbaaaaaaaaabccbbbaa#.
      .#dcbba##########abcbbba#.
      .#ccba#..........#acbbba#.
      #dcba#............#acbbba#
      #cba#..............#abba#
      #cba#...............#aba#
      #cba#...............#aba#
      #cba#...............#aba#
      #cba#...............#aba#
      #cba#................#aa#
      #cba#................#aa#
      #cbba#...............#aa#
      .#cba#..............#aba#
      .#cba#.............#abba#
      .#dcba#............#abba#
      ..#ccba#..........#cbba#.
      ...#cbba#........#ccba#..
      ....#cbba#......#ccba#...
    `,hood);
    stamp(15,4,'gg...gg .gxggg. ..gg..',hood);
  }else if(cap.variant===1){
    box(15,10,17,1,metal.g);box(17,11,14,1,iron[2]);
    stamp(21,6,'.g...g. gh....g gh..x.. gh..w.. .gg..g. ..ghg.. ...g...',metal);
  }else{
    stamp(13,2,`
      ...........g..........
      ..g...g...ghg...g...g.
      .ghg.ghg.ghxgg.ghg.ghg
      .gxxgxxggxxwxxggxxgxxg
      .ggdxddggddxddggddxdgg
      ..ghggggggghggggggghg.
      ..ggcbbbbbgxgbbbbbcgg.
      ...ggggggggggggggggg..
    `,metal);
  }
}

function platform(){
  const {box,serialize}=grid();
  for(let y=-3;y<=3;y++){
    const r=Math.round(20*Math.sqrt(1-(y/3.2)**2));
    box(24-r,66+y,2*r+1,1,'#604a35');
    box(25-r,66+y,2*r-1,1,'#15222b');
    if(Math.abs(y)<3)box(27-r,66+y,2*r-5,1,'#101821');
  }
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)box(24+side*(15-i*4),68+i%2,2,1,'#967047');
    box(24+side*19,66,1,1,gold);
  }
  box(22,69,5,1,'#ad7b44');box(24,69,1,2,gold);
  return serialize();
}
const stage=platform();

function glimmer(x,y,c,seconds,animated){
  return '<g transform="translate('+x+' '+y+')">'+
    (animated?'<animate attributeName="opacity" values=".22;1;.22" dur="'+seconds+'s" repeatCount="indefinite"/>':'')+
    '<path fill="'+c+'" d="M-1 0h3v1h-3zM0 -1h1v3h-1z"/>'+
    '<path fill="'+snow+'" d="M0 0h1v1h-1z"/></g>';
}

export function paperdoll(hero,eq,gear){
  const {id,skin,hair,eye,fabric,parts}=heroLook(hero,eq);
  const animated=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const lower=grid(),upper=grid(),back=grid();
  const offset=id===6?5:0;
  cape(back,id,fabric,parts[1]);
  if(id===2||id===5||id===7){
    const p=dyes(hair);
    for(const side of [0,1])back.stamp(side?29:11,10,`
      ...####
      ..#cbaa#
      .#ddcaa#
      .#dcbaa#
      #ddcbaa#
      #dcbaaa#
      #edbcaa#
      #edccba#
      #ddcbaa#
      .#cdbaa#
      .#ccbaa#
      .#dcbaa#
      #dccbba#
      #dcbaaa#
      #ccbaaa#
      .#cbaa#
      .#cbaa#
      ..#ba#
      ..#aa#
      ...##
    `,p,!!side);
  }
  legs(lower,id,fabric,parts[6],gear);
  body(upper,id,fabric,skin,gear,parts);
  head(upper,id,hair,skin,eye,parts[0]);
  necklace(upper,id,gear);
  const stars=[[15,7],[10,27],[28,32],[8,36],[38,41],[24,39],[17,60],[10,44]];
  const magic=parts.map((p,i)=>p?.shine?glimmer(stars[i][0],stars[i][1]-(i===6?offset:0),p.gem,1.7+i*.17,animated):'').join('');
  const blink=animated?'<g opacity="0"><animate attributeName="opacity" calcMode="discrete" values="0;1;0;0" keyTimes="0;.81;.84;1" dur="4.6s" repeatCount="indefinite"/>'+
    '<path fill="'+skin[2]+'" d="M20 16h5v2h-5zM28 16h3v2h-3z"/><path fill="'+ink+'" d="M20 17h5v1h-5zM28 17h3v1h-3z"/></g>':'';
  const motion=animated?'<animateTransform attributeName="transform" type="translate" calcMode="discrete" values="0 0;0 -1;0 0;0 0" keyTimes="0;.32;.69;1" dur="3.6s" repeatCount="indefinite"/>':'';
  return '<svg xmlns="http://www.w3.org/2000/svg" class="paperdoll" width="144" height="216" viewBox="0 0 48 72" shape-rendering="crispEdges" role="img" aria-label="角色全身穿戴外观">'+
    stage+'<g transform="translate(0 '+offset+')">'+back.serialize()+'</g>'+lower.serialize()+
    '<g transform="translate(0 '+offset+')"><g>'+motion+upper.serialize()+blink+magic+'</g></g></svg>';
}
