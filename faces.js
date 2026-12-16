// Only locally registered sprite indices can become CSS. Never interpret
// a model-provided string as a path, a selector or an image URL.
import { residents } from './prologues.js';
const heroNames=['巡林人','日轮祭司','银发学者','重甲守卫','琴师','森语者','石匠','旅人','星裔'];
const pos=(index,n)=>((index+.5)*1.04-.5)/(1.04*n-1)*100+'%';
export function heroIndex(hero){
  if(Number.isInteger(hero?.portrait)&&hero.portrait>=0&&hero.portrait<9)return hero.portrait;
  if(/矮人/.test(hero?.ancestry))return 6;
  if(/牧师|祭司/.test(hero?.role))return 1;
  if(/法师|术士/.test(hero?.role))return 2;
  if(/战士|骑士/.test(hero?.role))return 3;
  if(/吟游|乐师/.test(hero?.role))return 4;
  return 0;
}
export function paintHero(root,id){
  root.style.setProperty('--hx',pos(id%3,3));
  root.style.setProperty('--hy',pos(Math.floor(id/3),3));
}
export function mountPortraits(hero,cue){
  const host=document.querySelector('#guide .g-sign'),root=document.getElementById('guide');
  let id=heroIndex(hero);
  host.querySelector('h3').insertAdjacentHTML('afterend','<div class="headshots" role="group" aria-label="选择角色头像">'+
    heroNames.map((name,i)=>'<button type="button" class="heroIcon" data-portrait="'+i+'" title="'+name+' · 仅改变外观" aria-label="'+name+'"></button>').join('')+'</div>');
  const buttons=[...host.querySelectorAll('[data-portrait]')];
  function select(index){
    id=index;root.dataset.portrait=index;paintHero(root,id);
    for(const [i,button] of buttons.entries())button.setAttribute('aria-pressed',String(i===id));
  }
  buttons.forEach((button,i)=>{
    paintHero(button,i);
    button.addEventListener('click',()=>select(i));
  });
  select(id);
}
function variation(name,count){
  let hash=11;for(const c of name)hash=(Math.imul(hash,31)+c.codePointAt(0))>>>0;
  return hash%count;
}
export function portraitFor(speaker='',contact=''){
  const name=String(speaker||'陌生人').trim();
  const hidden=i=>({sheet:'strangers',index:i,cols:3});
  if(/面具|假面|覆面/.test(name))return hidden(4);
  if(/轻纱|面纱|帷帽|纱巾/.test(name))return hidden(5);
  if(/蒙面|遮面|蒙脸|遮脸|蒙着/.test(name))return hidden(3);
  if(/陌生|无名|不明|未知|不详|看不清|神秘|黑影|兜帽|低语|声音/.test(name))return hidden(variation(name,3));
  if(/幽灵|亡魂|幽魂|潮影|雾灵|影魔/.test(name))return hidden(8);
  const index=residents.findIndex((entry)=>{
    const [who,role]=entry.split(/[（）]/);
    return name.includes(who)||(entry===contact&&name===role);
  });
  if(index!==-1)return {sheet:index<12?'locals-a':'locals-b',index:index%12,cols:4};
  return hidden(/水手|渔民|船员|港工/.test(name)?6:/商贩|行人|路人|伙计/.test(name)?7:[0,1,2,6,7][variation(name,5)]);
}
export function speakerImage(name,contact){
  const {sheet,index,cols}=portraitFor(name,contact);
  return '<span aria-hidden="true" class="speakerImage '+sheet+'" style="background-position:'+
    pos(index%cols,cols)+' '+pos(Math.floor(index/cols),3)+'"></span>';
}
