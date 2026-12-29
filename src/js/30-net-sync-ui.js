function netHello(){
 const R=NET.room;if(!R||NET.started&&NET.slot===1)return;
 R.emit('hello',{s:NET.slot,c:sel[0],c2:netMate(),g:G.stage,sm:SIMPLE[0],st:SST[0],ld:myLd(sel[0],1)}).catch(emitErr);
 if(NET.slot===0&&NET.remote&&!NET.started){
  if(NET.pings.length<5){R.emit('png',{t:performance.now()}).catch(emitErr);return}
  if(!NET.sid){const a=[...NET.pings].sort((x,y)=>x-y),med=a[a.length>>1];NET.Dsel=med<=60?1:med<=120?2:med<=200?3:4;NET.sid=Math.random().toString(36).slice(2,8)}
  R.emit('start',{sid:NET.sid,c0:sel[0],c1:NET.remote.c,g:G.stage,D:NET.Dsel,m:1,s:[SIMPLE[0],NET.remote.sm],hz:HZ,mu:NET.mup!=null?NET.mup:(NET.mup=muPick()),st:[SST[0],NET.remote.st],tm:netTm(),ld:[myLd(sel[0],1),NET.remote.ld]}).catch(emitErr);
 }
}
// 2 對 2：房主勾選才啟用；每方第一位是自己選的角色、第二位是「隊友」選單
function netMate(){const s=typeof document!=='undefined'&&document.getElementById('nmate');let m=s?+s.value:-1;if(!(m>=0&&m<CH.length)||m===sel[0])m=(sel[0]+1)%CH.length;return m}
function netTagOn(){const c=typeof document!=='undefined'&&document.getElementById('ntag');return!!(c&&c.checked)}
function netTm(){return netTagOn()&&NET.remote?[[sel[0],netMate()],[NET.remote.c,NET.remote.c2]]:null}
function valTm(t){const ok=v=>Number.isInteger(v)&&v>=0&&v<CH.length;return Array.isArray(t)&&t.length===2&&t.every(x=>Array.isArray(x)&&x.length===2&&ok(x[0])&&ok(x[1])&&x[0]!==x[1])?t.map(x=>x.slice()):null}
function onPog(d){if(NET.slot===0&&!NET.started&&d&&typeof d.t==='number'){const r=performance.now()-d.t;if(r>0&&r<5000&&NET.pings.length<5)NET.pings.push(r)}}
function onHello(d){
 if(!d||typeof d.s!=='number')return;
 if(d.s===NET.slot){setNs('這個房間已經有人佔了同樣的位置，請換一個房間代碼。');return}
 {const c=Math.max(0,Math.min(CH.length-1,d.c|0));let c2=Math.max(0,Math.min(CH.length-1,d.c2|0));if(c2===c)c2=(c+1)%CH.length;NET.remote={c,c2,sm:d.sm?1:0,st:d.st?1:0,ld:ldOk(d.ld)?d.ld:null}}
 if(NET.slot===0&&!NET.started)setNs('對手已加入，測量連線品質中…');
}
function onStart(d){
 if(NET.slot!==1||!d||typeof d.sid!=='string')return;
 const c0=Math.max(0,Math.min(CH.length-1,d.c0|0)),c1=Math.max(0,Math.min(CH.length-1,d.c1|0)),g=Math.max(0,Math.min(STG.length-1,d.g|0));
 if(!NET.started){NET.sid=d.sid;beginNet(c0,c1,g,d.D,1,d.s,d.hz,d.mu,d.st,d.tm,d.ld)}
 if(d.sid===NET.sid&&NET.room)NET.room.emit('ready',{sid:d.sid}).catch(emitErr);
}
function onReady(d){
 if(NET.slot!==0||NET.started||!d||d.sid!==NET.sid||!NET.remote)return;
 beginNet(sel[0],NET.remote.c,G.stage,NET.Dsel,1,[SIMPLE[0],NET.remote.sm],HZ,NET.mup!=null?NET.mup:muPick(),[SST[0],NET.remote.st],netTm(),[myLd(sel[0],1),NET.remote.ld]);
}
// ================= 連線對戰(回滾式同步) =================
const RB_MAX=8;
function rbFnv(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function canon(v){if(Array.isArray(v))return'['+v.map(canon).join(',')+']';if(v&&typeof v==='object')return'{'+Object.keys(v).sort().map(k=>k+':'+canon(v[k])).join(',')+'}';return JSON.stringify(v)}
function snapF(f){const o={};for(const k in f){if(k==='tr'||k==='lt'||k==='ph')continue;o[k]=k==='ch'?chi(f[k]):f[k]}return o}
function restF(f,o){const tr=f.tr,lt=f.lt;for(const k of Object.keys(f))delete f[k];Object.assign(f,o);f.ch=o.ch===BOSS.li?BOSS:buildCh(o.ch,o.ld);f.tr=tr||[];f.lt=lt;f.ph=null}
function snapAll(){return JSON.stringify({g:[G.frame,G.hitstop,G.phase,G.round,G.time,G.tf,G.pt,G.msg,G.mt,G.mm,G.vs|0,G.win,G.si|0,G.wbk|0],a:snapF(p1),b:snapF(p2),pr:projs.map(p=>{const o=Object.assign({},p);o.own=ownIdx(p.own);return o}),v1:pv1,v2:pv2,t:G.tag?{r:[snapF(G.tag.r[0]),snapF(G.tag.r[1])],cd:G.tag.cd.slice(),ac:G.tag.ac.slice(),pr:G.tag.pr.map(a=>a.slice())}:null})}
function loadAll(s){const o=JSON.parse(s),g=o.g;G.frame=g[0];G.hitstop=g[1];G.phase=g[2];G.round=g[3];G.time=g[4];G.tf=g[5];G.pt=g[6];G.msg=g[7];G.mt=g[8];G.mm=g[9];G.vs=g[10];G.win=g[11];G.si=g[12]|0;G.wbk=g[13]|0;
 restF(p1,o.a);restF(p2,o.b);if(o.t&&G.tag){restF(G.tag.r[0],o.t.r[0]);restF(G.tag.r[1],o.t.r[1]);G.tag.cd=o.t.cd.slice();G.tag.ac=o.t.ac.slice();G.tag.pr=o.t.pr.map(a=>a.slice())}projs=o.pr.map(p=>{p.own=ownObj(p.own);return p});
 for(const k in pv1)delete pv1[k];Object.assign(pv1,o.v1);for(const k in pv2)delete pv2[k];Object.assign(pv2,o.v2)}
function beginNet(c0,c1,g,D,m,sm,hz,mu,st,tm,ld){
 clearInterval(NET.hb);NET.tm=valTm(tm);if(NET.tm){c0=NET.tm[0][0];c1=NET.tm[1][0]}
 const sv=[sel[0],sel[1],G.stage];
 NET.DL=Math.max(1,Math.min(4,D|0))||2;NET.m=m||1;NET.c=[c0,c1];NET.g=g;NET.pk=NET.slot?c1:c0;NET.rpk=NET.slot?c0:c1;NET.sm=Array.isArray(sm)?[sm[0]?1:0,sm[1]?1:0]:[0,0];NET.hz=hz?1:0;NET.mu=(mu|0)&255;NET.mup=null;NET.st=Array.isArray(st)?[st[0]?1:0,st[1]?1:0]:[0,0];
 NET.started=true;NET.on=true;NET.tick=0;NET.loc={};NET.rem={};NET.used={};NET.snaps={};NET.rbFrom=null;NET.rbCount=0;NET.rbMax=0;
 NET.sendT={};NET.hash={};NET.rh={};NET.hl=null;NET.nextHash=29;NET.desync=false;NET.syncF=0;NET.dsAt=0;NET.resyncs=0;NET.rsT=0;NET.lastSrq=0;NET.stallT=0;NET.rtt=NET.rtt||0;NET.gone=false;
 NET.remHigh=NET.DL-1;NET.remAck=NET.DL-1;NET.remAd=0;NET.skip=0;NET.inp=[0,0];NET.reL=0;NET.reR=0;NET.gotM=0;NET.lastRe=0;NET.rst=null;
 for(let i=0;i<NET.DL;i++){NET.loc[i]=0;NET.rem[i]=0}
 sel[0]=c0;sel[1]=c1;G.stage=g;
 $('net').style.display='none';
 G.smo=NET.sm;G.hzo=NET.hz;G.muo=NET.mu;G.sto=NET.st;NET.ld=[0,1].map(k=>Array.isArray(ld)&&ldOk(ld[k])?ld[k].slice():null);NET.rld=NET.slot?NET.ld[0]:NET.ld[1];G.ldo=NET.tm?null:NET.ld;startGame(4);if(NET.tm)tagSetup(NET.tm[0],NET.tm[1]);
 sel[0]=sv[0];sel[1]=sv[1];
}
function netSend(){
 const now=performance.now();
 if(!NET.on||!NET.room||now-NET.lastSend<(NET.sendIv||30))return;NET.lastSend=now;
 const f=NET.remAck+1,t=Math.min(NET.tick-1+NET.DL,f+59),b=[];
 for(let k=f;k<=t;k++){b.push(NET.loc[k]|0);if(NET.sendT[k]===undefined)NET.sendT[k]=now}
 NET.room.emit('inp',{f,b,a:NET.remHigh,ad:NET.tick-1-NET.remHigh,h:NET.hl,m:NET.m}).catch(()=>{});
 if(G.phase==='over'&&NET.reL&&now-NET.lastRe>400){NET.lastRe=now;NET.room.emit('rem',{m:NET.m,c:NET.pk,ld:myLd(NET.pk,1)}).catch(()=>{})}
 if(NET.desync&&NET.slot===1&&now-NET.lastSrq>500){NET.lastSrq=now;NET.room.emit('srq',{m:NET.m}).catch(()=>{})}
 if(NET.slot===0&&NET.rst&&!NET.gotM&&now-NET.lastRe>300){NET.lastRe=now;NET.room.emit('rst',NET.rst).catch(()=>{})}
}
function onInp(d){
 if(!NET.on||!d||!Array.isArray(d.b)||typeof d.f!=='number'||(d.m!==undefined&&d.m!==NET.m))return;
 NET.gotM=1;
 for(let k=0;k<d.b.length&&k<64;k++){const t=d.f+k;if(t>NET.remHigh&&NET.rem[t]===undefined){const v=d.b[k]&1023;NET.rem[t]=v;if(t<NET.tick&&NET.used[t]!==v&&(NET.rbFrom===null||t<NET.rbFrom))NET.rbFrom=t}}
 while(NET.rem[NET.remHigh+1]!==undefined)NET.remHigh++;
 if(typeof d.ad==='number')NET.remAd=d.ad;
 if(typeof d.a==='number'&&d.a>NET.remAck){
  const now=performance.now();
  for(let t=NET.remAck+1;t<=d.a;t++)if(NET.sendT[t]!==undefined){const r=now-NET.sendT[t];NET.rtt=NET.rtt?NET.rtt*.9+r*.1:r;delete NET.sendT[t]}
  NET.remAck=d.a;
 }
 if(Array.isArray(d.h)&&d.h.length===2&&d.h[0]>=NET.syncF){NET.rh[d.h[0]]=d.h[1];if(NET.hash[d.h[0]]!==undefined)hashCmp(d.h[0],NET.hash[d.h[0]],d.h[1])}
}
function simF(n,re){const r=NET.rem[n]!==undefined?NET.rem[n]:(NET.rem[NET.remHigh]|0),l=NET.loc[n]|0;NET.used[n]=r;NET.inp=NET.slot===0?[l,r]:[r,l];if(re)NOFX++;try{step()}finally{if(re)NOFX--}}
function netTick(){
 if(NET.rbFrom!==null&&NET.rbFrom<NET.tick&&NET.snaps[NET.rbFrom]){
  const f=NET.rbFrom;loadAll(NET.snaps[f]);
  for(let k=f;k<NET.tick;k++){if(k>f)NET.snaps[k]=snapAll();simF(k,1)}
  NET.rbCount++;NET.rbMax=Math.max(NET.rbMax,NET.tick-f);
 }
 NET.rbFrom=null;
 const n=NET.tick;
 if(n-NET.remHigh>RB_MAX+NET.DL){if(!NET.stallT)NET.stallT=performance.now();return 0}
 NET.stallT=0;
 if(NET.skip>0){NET.skip--;return 2}
 if(n%20===0){const adv=((n-1-NET.remHigh)-NET.remAd)/2;if(adv>=1)NET.skip=Math.min(3,Math.floor(adv))}
 NET.loc[n+NET.DL]=cap(K1);
 NET.snaps[n]=snapAll();
 simF(n,0);
 NET.tick=n+1;
 const C=Math.min(NET.remHigh,NET.tick-1);
 while(NET.nextHash<=C){const c=NET.nextHash,s=c+1<NET.tick?NET.snaps[c+1]:snapAll();if(s){const hv=rbFnv(canon(JSON.parse(s)));NET.hash[c]=hv;NET.hl=[c,hv];if(NET.rh[c]!==undefined)hashCmp(c,hv,NET.rh[c])}NET.nextHash+=30}
 if(n%30===0){const lo=n-60;for(const k in NET.snaps)if(+k<lo)delete NET.snaps[k];for(const k in NET.used)if(+k<lo)delete NET.used[k];
  for(const k in NET.rem)if(+k<Math.min(lo,NET.remHigh-2))delete NET.rem[k];const lo2=Math.min(lo,NET.remAck-2);for(const k in NET.loc)if(+k<lo2)delete NET.loc[k]}
 return 1;
}
// ===== 不同步時重新同步：房客請求，房主送出「輸入都已確認」那一幀的完整狀態，房客從那裡回滾重算 =====
// 比對檢查點：不一致就標記；之後更晚的檢查點一致就解除（避免重新同步前送出的舊檢查點讓警告卡住）
function hashCmp(c,a,b){if(a!==b){NET.desync=true;NET.dsAt=Math.max(NET.dsAt|0,c)}else if(c>(NET.dsAt|0))NET.desync=false}
function onSrq(d){
 if(NET.slot!==0||!NET.on||!d||d.m!==NET.m||NET.rbFrom!==null)return;
 const T=Math.min(NET.remHigh+1,NET.tick-1);if(!NET.snaps[T])return;
 NET.syncF=T;NET.rh={};NET.desync=false;NET.rsT=performance.now();NET.resyncs++;
 NET.room.emit('snp',{m:NET.m,f:T,s:NET.snaps[T]}).catch(()=>{});
}
function onSnp(d){
 if(NET.slot!==1||!NET.on||!NET.desync||!d||d.m!==NET.m||typeof d.f!=='number'||typeof d.s!=='string')return;
 const T=d.f;if(T>=NET.tick||T<NET.tick-55)return;
 try{const o=JSON.parse(d.s);if(!o||!Array.isArray(o.g)||!o.a||!o.b)return}catch(e){return}
 NET.snaps[T]=d.s;if(NET.rbFrom===null||T<NET.rbFrom)NET.rbFrom=T;
 NET.hash={};NET.rh={};NET.syncF=T;NET.nextHash=T+((29-T%30)+30)%30;NET.desync=false;NET.rsT=performance.now();NET.resyncs++;
}
function netRematch(){if(!NET.on||G.phase!=='over'||NET.reL)return;NET.reL=1;NET.lastRe=0;netCheckRe()}
function onRem(d){if(!NET.on||!d||d.m!==NET.m||G.phase!=='over')return;if(typeof d.c==='number')NET.rpk=Math.max(0,Math.min(CH.length-1,d.c|0));NET.rld=ldOk(d.ld)?d.ld:null;NET.reR=1;netCheckRe()}
// 再戰前換角：結算畫面按 ←／→（手機點畫面左右兩側）挑下一場的角色，送出再戰邀請後就鎖定
function netPick(s){if(G.mode!==4||!NET.on||G.phase!=='over'||NET.reL)return false;NET.pk=(NET.pk+s+CH.length)%CH.length;snd(500+NET.pk*20,.05);return true}
function netCheckRe(){if(NET.slot!==0||!NET.reL||!NET.reR)return;const m=NET.m+1,T=NET.tm,mf=(x,f,p)=>x===f?p:x,msg={m,c0:NET.pk,c1:NET.rpk,g:NET.g,D:NET.DL,s:NET.sm,hz:NET.hz,mu:MU.r?muRand():NET.mu,st:NET.st,tm:T?[[NET.pk,mf(T[0][1],NET.pk,T[0][0])],[NET.rpk,mf(T[1][1],NET.rpk,T[1][0])]]:null,ld:[myLd(NET.pk,1),NET.rld||null]};beginNet(msg.c0,msg.c1,msg.g,msg.D,m,msg.s,msg.hz,msg.mu,msg.st,msg.tm,msg.ld);NET.rst=msg;NET.gotM=0;NET.lastRe=0}
function onRst(d){if(NET.slot!==1||!d||typeof d.m!=='number'||d.m<=(NET.m||0))return;beginNet(Math.max(0,Math.min(CH.length-1,d.c0|0)),Math.max(0,Math.min(CH.length-1,d.c1|0)),Math.max(0,Math.min(STG.length-1,d.g|0)),d.D,d.m,d.s,d.hz,d.mu,d.st,d.tm,d.ld)}
function netLeave(say){
 NET.on=false;clearInterval(NET.hb);
 NET.unsub.forEach(u=>{try{u()}catch(e){}});NET.unsub=[];
 const R=NET.room;NET.room=null;NET.started=false;
 if(R){if(say)R.emit('bye',{}).catch(()=>{});setTimeout(()=>{R.leave().catch(()=>{})},300)}
}
function netQuit(say){if(typeof specClear==='function'){specClear();if(NET.wopen){NET.wopen=0;wsClose()}}netLeave(say);G.pause=false;toMenu()}
function onBye(){
 NET.gone=true;
 if(!NET.on){setNs('對手已離開房間。');return}
 setTimeout(()=>{if(NET.gone&&NET.room)netQuit(0)},2500);
}

let last=performance.now(),acc=0;
let padOK=true;
function pads(){if(!padOK)return;let gp=[];try{gp=navigator.getGamepads?navigator.getGamepads():[]}catch(e){padOK=false;return}let n=0;for(const p of gp){if(!p||n>1)continue;const q='P'+n++,ax=p.axes,b=i=>!!(p.buttons[i]&&p.buttons[i].pressed);keys[q+'l']=ax[0]<-.5||b(14);keys[q+'r']=ax[0]>.5||b(15);keys[q+'u']=ax[1]<-.6||b(12);keys[q+'d']=ax[1]>.6||b(13);keys[q+'a']=b(2);keys[q+'b']=b(3);keys[q+'x']=b(0);keys[q+'y']=b(1);keys[q+'s']=b(5)||b(7);keys[q+'t']=b(4)||b(6)}}
function loop(ts){requestAnimationFrame(loop);pads();let dt=Math.min(100,ts-last);last=ts;if(Math.abs(dt-16.667)<1.5)dt=16.667;acc+=dt; // 60Hz 時間戳抖動：接近一步就當成整一步，避免 0 步／2 步交錯造成頓挫
 if(NET.on){while(acc>=16.667){if(!netTick()){acc=Math.min(acc,33);break}acc-=16.667}netSend();if(typeof specPump==='function')specPump()}
 else if(NET.watch&&typeof watchTick==='function')acc=watchTick(acc);
 else while(acc>=16.667){step();acc-=16.667}
 uiTick();menuTick();draw();qPerf();padHint()}
requestAnimationFrame(loop);

addEventListener('keydown',e=>{if(KCAP){e.preventDefault();kcapDone(e.code);return}
 if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
 if(e.code==='F2'){e.preventDefault();G.hb=!G.hb;tbar();return}
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
 keys[e.code]=1;pend[e.code]=1;
 if(G.mode===4&&NET.watch&&e.code==='Escape'){watchQuit();return}
 if(G.mode===4&&NET.on&&e.code==='Escape')netQuit(1);else if(((e.code==='KeyP'&&!bound(e.code))||e.code==='Escape')&&G.mode!==4&&G.phase!=='menu'&&G.phase!=='over')G.pause=!G.pause;
 if(G.vs>0&&G.mode!==4&&(e.code==='Enter'||e.code==='Space'))G.vs=1;
 if(e.code==='Enter'&&RP&&RP.end){toMenu();return}
 if(e.code==='KeyR'&&G.phase==='over'&&REC&&!bound(e.code))rpCopy();
 if(e.code==='KeyT'&&!bound(e.code)&&lrnOn()){lrnNow();return} // 學一招（49b-hub.js）
 if(e.code==='Escape'&&G.phase==='over'&&(ARC||TEAM||SURV||TOWER||DAILY||BOSSF||plainOver())){toMenu();return}
 if(G.phase==='over'&&(e.code==='ArrowLeft'||e.code==='KeyA'||e.code==='ArrowRight'||e.code==='KeyD')&&netPick(e.code==='ArrowLeft'||e.code==='KeyA'?-1:1))return;
 if(e.code==='Enter'&&G.phase==='over'&&!NET.watch){if(G.mode===4&&NET.on)netRematch();else if(plainOver())rematch();else chainNext()}
 if(e.code==='KeyQ'&&G.pause&&!bound(e.code)){G.pause=false;toMenu()}
 if(e.code==='KeyR'&&G.pause&&!bound(e.code)&&plainMode()&&G.mode!==4){G.pause=false;rematch()}
 if(e.code==='KeyM'&&!bound(e.code))mute=!mute;
});
addEventListener('keyup',e=>{keys[e.code]=0});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;if(G.phase==='fight'&&G.mode!==4)G.pause=true});
cv.addEventListener('pointerdown',e=>{if(G.phase==='over'&&!NET.watch){if(G.mode===4&&NET.on){const r=cv.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width;if(fx<.22&&netPick(-1))return;if(fx>.78&&netPick(1))return;netRematch()}else if(plainOver()){const r=cv.getBoundingClientRect();(e.clientX-r.left)/r.width<.5?rematch():toMenu()}else chainNext()}});
document.querySelectorAll('#pad button').forEach(b=>{
 const ks=b.dataset.k.split(','),on=e=>{e.preventDefault();ks.forEach(k=>{keys[k]=1;pend[k]=1})},off=()=>{ks.forEach(k=>keys[k]=0)};
 b.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,off));
 b.addEventListener('contextmenu',e=>e.preventDefault());
});
const $=id=>document.getElementById(id),DF=['簡單','普通','困難'];
function rec(win){if(SIM)return;try{const r=JSON.parse(localStorage.getItem('fd_rec')||'{}');win?r.w=(r.w||0)+1:r.l=(r.l||0)+1;r.s=win?(r.s||0)+1:0;r.b=Math.max(r.b||0,r.s);localStorage.setItem('fd_rec',JSON.stringify(r))}catch(e){}} // s＝目前連勝、b＝最佳連勝
function lab(){try{const r=JSON.parse(localStorage.getItem('fd_rec')||'{}');$('rec').textContent='單人戰績：'+(r.w||0)+' 勝 '+(r.l||0)+' 敗'+(r.b?'（最佳連勝 '+r.b+'）':'')+arcInfo()+survInfo()}catch(e){}if(THUMB.length)selUI();if(G.phase==='menu')pickSave()}
$('b1').onclick=()=>{snd(500,.1);ldSet(1);startGame(1)};$('b2').onclick=()=>{snd(500,.1);ldSet(2);startGame(2)};$('b3').onclick=()=>{snd(500,.1);startGame(3)};
$('b4').onclick=()=>{snd(500,.1);$('net').style.display='block';$('net').scrollIntoView&&$('net').scrollIntoView({block:'nearest'})};
// 觸感回饋：手把震動（Chrome 等支援 vibrationActuator 的瀏覽器）與手機震動（觸控按鈕顯示時）。
// 只對本機真人：打中對手輕震、被打中較強；強度 k＝0.5 一般、1 重擊。不影響遊戲狀態。
let RUMT=0;
function rumble(src,dst,k){if(NOFX||RP||typeof performance==='undefined')return;const now=performance.now();if(now-RUMT<60)return;
 for(const[f,hitBy]of[[src,0],[dst,1]]){const s=f===p1?0:f===p2?1:-1;if(s<0||!isHuman(s)||(G.mode===4&&NET.slot!==s))continue;const amp=Math.min(1,k*(hitBy?.9:.55));
  try{const gp=navigator.getGamepads?navigator.getGamepads():[];let n=0;for(const p of gp){if(!p)continue;if(n++===(G.mode===2?s:0)&&p.vibrationActuator&&p.vibrationActuator.playEffect){p.vibrationActuator.playEffect('dual-rumble',{duration:hitBy?110:70,strongMagnitude:amp,weakMagnitude:amp*.6});RUMT=now}}}catch(e){}
  try{const pad=document.getElementById('pad');if(pad&&pad.style.display!=='none'&&getComputedStyle(pad).display!=='none'&&navigator.vibrate&&s===0){navigator.vibrate(hitBy?Math.round(25+20*k):Math.round(12+10*k));RUMT=now}}catch(e){}}}
