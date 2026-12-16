import {legacyPrefix} from './engine/harness.js';
import {createEngine} from './engine.js';
import {frameArt} from './frames.js';

const host='http://127.0.0.1:4318';
const releases='https://github.com/chichi0805/mistharbor-play/releases/latest/download/';
let legacy=false,popup,port,pending,dialog,ack,remaining=0,label='',seq=0;
const ready=()=>port&&!popup?.closed&&remaining>0;
const fail=message=>Object.assign(new Error(message),{status:502});
function stop(reason){
  if(pending)pending.reject(fail(reason));
  port?.close();port=null;remaining=0;
}
function receive({data}){
  if(data.kind==='approved'){
    legacy=data.storyVersion!==17;
    remaining=data.remaining;label=data.label;
    if(remaining>0&&dialog?.open)dialog.close();
  }
  if(data.kind==='off')stop('本机助手已断开或授权次数已用完。');
  if(pending&&data.kind==='result'&&data.id===pending.id){
    if(data.error)pending.reject(fail(data.error));else pending.resolve(data.scene);
  }
}
function model({prompt,signal}){
  if(!ready())throw Object.assign(fail('自由剧情需要连接助手。战斗和行旅可继续。'),{status:401});
  if(pending)throw fail('上一回合仍在推演。');
  signal?.throwIfAborted();
  const id=++seq;
  const cancel=()=>{
    port?.postMessage({kind:'cancel',id});
    if(pending?.id===id)pending.reject(fail('已取消本次推演。'));
  };
  const timer=setTimeout(cancel,128000);
  signal?.addEventListener('abort',cancel,{once:true});
  return new Promise((resolve,reject)=>{
    pending={resolve,reject,id};
    const wire=legacy?legacyPrefix+prompt.slice(prompt.lastIndexOf('\n')+1):prompt;
    port.postMessage({kind:'story',id,prompt:wire});
  }).finally(()=>{
    if(pending?.id===id)pending=null;
    signal?.removeEventListener('abort',cancel);
    clearTimeout(timer);
  });
}
const engine=createEngine({model});
export async function api(path,data,signal,report){
  if(path==='table')return engine.table();
  if(path==='project')return engine.project();
  if(path==='turn'){
    if([data.text,data.name,data.background].some(value=>typeof value==='string'&&
      /(?:\b(?:sk-|xai-|gsk_|AIza|ghp_|github_pat_)[a-zA-Z0-9_-]{16,}|Bearer\s+[a-zA-Z0-9_.-]{20,})/i.test(value)))
      throw fail('输入中疑似包含密钥。请先移除，密钥只填在本机助手中。');
    return engine.turn(data,{signal,report});
  }
  if(path==='auth')return ready()?{ready:true,message:'已连接 '+label+' · 剩余 '+remaining+' 次'}:
    {ready:false,message:'战斗与行旅在本地结算。生成自由剧情请连接本机助手。'};
  throw fail('网页版未提供该操作。');
}
window.addEventListener('message',event=>{
  if(window!==window.top||event.origin!==host||event.source!==popup||!popup||port||event.data?.kind!=='harbor-local-v1')return;
  const channel=new MessageChannel();
  port=channel.port1;port.onmessage=receive;
  const path=new URL('./',location.href).pathname;
  popup.postMessage({kind:'harbor-bind-v1',path},host,[channel.port2]);
  clearTimeout(ack);
  if(dialog?.open)dialog.querySelector('output').textContent='请在本机窗口选择服务商并确认授权。';
});
setInterval(()=>{if(popup?.closed&&port)stop('助手窗口已关闭，进度未变。');},1200);
window.addEventListener('pagehide',()=>{popup?.close();stop('游戏已关闭。');});
export function connect(){
  if(dialog?.open)return;
  dialog=document.createElement('dialog');dialog.className='bridge';
  dialog.innerHTML='<div class="bridgeBody"><small>雾港回声　/　本机连接</small><h2>模型接入</h2>'+
   '<p>剧情由你的模型生成。密钥只在本机助手填写。请勿把密钥写进游戏对话。角色、近期剧情和行动会发送给你选择的服务商。</p>'+
   '<ol><li>下载并解压 <a href="'+releases+'Harbor-Helper-Windows-x64.zip">Windows 助手 1.7</a>，双击 Start.cmd。<br>'+
   '若要选 Google Cloud 的 Gemini 4 Argon，请用 1.7 助手并在本机填入项目 ID 和项目绑定的 API 密钥。已有 Node.js 22.15+ 可用 <a href="'+releases+'Harbor-Helper.zip">跨平台版</a>，运行 <code>node mistharbor.mjs</code>。</li>'+
   '<li>确认终端已就绪，再打开本机授权窗口。使用自己的 API 或已运行的本地 Ollama。服务商可能按用量收费。</li></ol>'+
   '<output></output><div class="buttonRow"><button class="gold" id="pairLocal">打开本机助手</button><button class="plain" id="bridgeClose">返回游戏</button></div></div>';
  dialog.insertAdjacentHTML('beforeend',frameArt(document.body.dataset.frame,false));
  const note=dialog.querySelector('output'), open=dialog.querySelector('#pairLocal');
  if(ready()){note.textContent=label+' · 本次剩余 '+remaining+' 次，关闭助手窗口即可撤销授权。';open.textContent='查看已连接的助手';}
  else note.textContent='只在自己电脑的 127.0.0.1:4318 窗口填写凭据。';
  if(location.protocol!=='https:'||window!==window.top){open.disabled=true;note.textContent='请在独立标签页中访问官方 HTTPS 游戏页。';}
  open.onclick=()=>{
    if(port&&!popup.closed&&remaining>0){popup.focus();return;}
    if(popup&&!popup.closed)popup.close();
    stop('已重新连接。');clearTimeout(ack);
    popup=window.open(host+'/','_blank','popup,width=560,height=780');
    if(!popup){note.textContent='浏览器阻止了本机窗口，请允许此页面弹窗。';return;}
    note.textContent='等待本机程序。如果页面打不开，请先确认助手已启动。';
    ack=setTimeout(()=>{note.textContent='没有收到本机助手响应。请核对终端和端口后重新打开。';},6000);
  };
  dialog.querySelector('#bridgeClose').onclick=()=>dialog.close();
  document.body.append(dialog);dialog.showModal();
  return new Promise(resolve=>{dialog.addEventListener('close',()=>{clearTimeout(ack);dialog.remove();resolve();},{once:true});});
}
