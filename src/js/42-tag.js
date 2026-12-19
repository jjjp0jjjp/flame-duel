// ===== 2 對 2 換人戰 =====
// 每方 2 位角色：投技＋輕腳 換人（冷卻 3 秒），投技＋重腳 呼叫場外隊友援護（冷卻 7 秒）。
// 場上的人被打倒時，場外隊友自動上場；兩人都倒下才輸掉回合；時間到比兩人的剩餘體力總和。
// 場外隊友存在 G.tag.r，會進快照（連線回滾、重播都一致）；p1／p2 永遠是場上那位。
const sideOf=f=>f&&f.side?1:0;
const ownIdx=f=>f===p1?0:f===p2?1:G.tag&&f===G.tag.r[0]?2:G.tag&&f===G.tag.r[1]?3:sideOf(f);
const ownObj=i=>[p1,p2,G.tag&&G.tag.r[0],G.tag&&G.tag.r[1]][i]||(i%2?p2:p1);
const mhp=f=>f.ch.hp*(f.hm||1);
const sideDown=k=>{const f=k?p2:p1;return f.st==='ko'&&!(G.tag&&G.tag.r[k].hp>0&&G.tag.r[k].st!=='ko')};
const sideHP=k=>(k?p2:p1).hp+(G.tag?Math.max(0,G.tag.r[k].hp):0);
function tagSetup(A,B){
 G.tag={tm:[A.slice(),B.slice()],r:[new F(CH[A[1]],0),new F(CH[B[1]],1)],cd:[0,0],ac:[60,60],pr:[[0,0,0],[0,0,0]]};
 G.tag.r.forEach((r,k)=>{const f=k?p2:p1;r.sm=f.sm;r.ai.pt=typeof aiPers==='function'&&G.mode!==4?aiPers(r):'bal'});
 if(REC)REC.tm=[A.slice(),B.slice()]}
// 每回合開始：各方由第一位角色先上場，兩人都回滿；勝場數兩人同步
function tagRound(){const T=G.tag;[0,1].forEach(k=>{const L=[k?p2:p1,T.r[k]],first=L.find(f=>f.ch===CH[T.tm[k][0]])||L[0],second=L[0]===first?L[1]:L[0],w=Math.max(L[0].wins,L[1].wins);
 first.wins=second.wins=w;if(k)p2=first;else p1=first;T.r[k]=second;second.reset()});T.cd=[0,0];T.ac=[60,60];T.pr=[[0,0,0],[0,0,0]]}
function tagSwap(k,forced){const T=G.tag,o=k?p2:p1,n=T.r[k];
 n.x=o.x;n.y=GY;n.vx=0;n.vy=0;n.dir=o.dir;n.st='idle';n.atk=null;n.stun=0;n.buf=null;n.hit=false;n.t=0;n.wins=o.wins;n.mt=o.mt;n.combo=0;n.kd=0;n.dcd=0;n.pf=0;n.flash=6;
 if(!forced){o.st='idle';o.atk=null;o.vx=0;o.vy=0;o.y=GY}
 if(k)p2=n;else p1=n;T.r[k]=o;T.cd[k]=forced?60:180;
 if(!NOFX){gho(o,colOf(o),1);ring(n.x,n.y-70,colOf(n));emb(n.x,n.y-70,colOf(n),14,5,18,4,1);pp({x:n.x,y:n.y-160,vx:0,vy:-.6,l:45,m:45,txt:forced?'上場！':'換人！',c:colOf(n),text:1,big:1})}snd(520,.12,'triangle',.05,880)}
function tagAssist(k){const T=G.tag,f=k?p2:p1,d=f.dir;T.ac[k]=420;
 projs.push({k:'ast',x:f.x-d*70,y:GY-70,vx:d*10,vy:0,own:f,side:k,ci:CH.indexOf(T.r[k].ch),life:60,big:1,a:{d:9,kb:10,st:22,key:'ast',knock:1}});
 if(!NOFX){const r=T.r[k];pp({x:f.x,y:f.y-170,vx:0,vy:-.6,l:40,m:40,txt:r.ch.n+' 援護！',c:colOf(r),text:1})}snd(660,.1,'triangle',.05,990)}
// 合體奧義：打出連段奧義時，若場外隊友援護已就緒，隊友從對手背後夾擊（消耗援護冷卻），附帶隊友奧義的屬性效果
function tagFin(f){const T=G.tag,k=sideOf(f),r=T.r[k];if(!(r.hp>0&&r.st!=='ko')||T.ac[k]>0)return;
 const o=k?p1:p2,d=o.x>=f.x?1:-1,ci=CH.indexOf(r.ch),fe=FIN[ci]?FIN[ci][1]:{},a={d:12,kb:4,st:34,key:'ast',tj:1};
 for(const q of['burn','psn','sl','wk','drain','gb'])if(fe[q])a[q]=fe[q];
 T.ac[k]=420;projs.push({k:'ast',x:Math.max(16,Math.min(W-16,o.x+d*170)),y:GY-70,vx:-d*11,vy:0,own:f,side:k,ci,life:30,big:1,a});
 if(!NOFX){G.finSub='合體奧義';G.finName=f.ch.nm.fin+' × '+r.ch.n;achEv('tagfin',f)}snd(760,.12,'triangle',.06,1140)}
// 每幀處理換人與援護：按鍵組合 4 幀內都算；若先按到的投技或輕腳／重腳已經起手，取消它
function tagStep(i1,i2){const T=G.tag,out=[i1,i2];
 for(const k of[0,1]){const f=k?p2:p1,r=T.r[k],pr=T.pr[k];let i=out[k];
  if(T.cd[k]>0)T.cd[k]--;if(T.ac[k]>0)T.ac[k]--;
  if(r.st!=='ko'&&r.hp>0&&r.hp<mhp(r))r.hp=Math.min(mhp(r),r.hp+.03);
  if(f.st==='ko'&&r.hp>0&&r.st!=='ko'&&f.kt>=40){tagSwap(k,1);continue}
  ['th','lk','hk'].forEach((b,j)=>{if(i[b])pr[j]=4;else if(pr[j]>0)pr[j]--});
  const want=pr[0]>0&&pr[1]>0?'tag':pr[0]>0&&pr[2]>0?'ast':null;if(!want)continue;
  i=out[k]=Object.assign({},i,{th:0,lk:0,hk:0});pr[0]=pr[1]=pr[2]=0;
  if(f.st==='atk'&&f.atk&&f.t<=4&&(f.atk.throw||f.atk.key==='lk'||f.atk.key==='hk')){f.st='idle';f.atk=null;f.buf=null}
  const free=f.y>=GY&&(f.st==='idle'||f.st==='walk'),ok=r.hp>0&&r.st!=='ko';
  if(want==='tag'&&free&&ok&&T.cd[k]<=0)tagSwap(k,0);
  else if(want==='ast'&&ok&&T.ac[k]<=0&&(free||f.st==='atk'))tagAssist(k)}
 return out}
// 援護的畫面：複製一份場外隊友，畫成衝刺姿勢
function drawAssist(p){const T=G.tag;if(!T)return;const src=[T.r[p.side],p.side?p2:p1].find(f=>f&&CH.indexOf(f.ch)===p.ci);if(!src)return;
 const c=Object.assign({},src,{x:p.x,y:GY,st:'dash',dir:p.vx>0?1:-1,dd:p.vx>0?1:-1,atk:null,tr:[],lt:-9,tint:null,flash:0,sc:0});
 ctx.save();ctx.globalAlpha=Math.min(1,p.life/10);drawF(c);ctx.restore()}
// 場外隊友的小血條、換人與援護的冷卻
function tagHud(){const T=G.tag;tagPad(!!T&&G.phase!=='menu');if(!T||G.phase==='menu'||!p1)return;ctx.save();
 [0,1].forEach(k=>{const r=T.r[k],x=k?W-180:20,y=ART?96:88,ci=CH.indexOf(r.ch),dead=r.st==='ko'||r.hp<=0;
  ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(x,y,160,34);if(HEAD[ci]){ctx.globalAlpha=dead?.35:1;ctx.drawImage(HEAD[ci],k?x+126:x+2,y+2,30,30);ctx.globalAlpha=1}
  const bx=k?x+6:x+36,bw=116,rr=Math.max(0,r.hp/mhp(r));ctx.fillStyle='#2a0a10';ctx.fillRect(bx,y+6,bw,7);ctx.fillStyle=dead?'#555':'#7ec8ff';ctx.fillRect(k?bx+bw*(1-rr):bx,y+6,bw*rr,7);
  ctx.font='bold 11px '+FONT;ctx.textAlign=k?'right':'left';ctx.fillStyle='#fff';ctx.fillText(dead?r.ch.n+'（倒下）':r.ch.n,k?bx+bw:bx,y+28);
  const ic=(cx,t,cd,mx)=>{const on=cd<=0&&!dead;ctx.beginPath();ctx.arc(cx,y+23,7,0,6.3);ctx.fillStyle=on?'#ffb020':'#333a';ctx.fill();if(!on&&cd>0){ctx.beginPath();ctx.moveTo(cx,y+23);ctx.arc(cx,y+23,7,-Math.PI/2,-Math.PI/2+6.283*cd/mx);ctx.closePath();ctx.fillStyle='#0008';ctx.fill()}ctx.fillStyle=on?'#000':'#888';ctx.font='bold 9px '+FONT;ctx.textAlign='center';ctx.fillText(t,cx,y+26)};
  ic(k?bx+10:bx+bw-26,'換',T.cd[k],180);ic(k?bx+28:bx+bw-8,'援',T.ac[k],420)});
 ctx.restore()}
let TAGPAD=null;function tagPad(on){if(on===TAGPAD)return;TAGPAD=on;for(const id of['ptag','pass'])if($(id))$(id).style.display=on?'':'none'}
function tagStart(A,B,mode){sel[0]=A[0];sel[1]=B[0];startGame(mode);tagSetup(A,B)}
$('b13').onclick=()=>{snd(500,.1);teamPicker(2,'2 對 2 換人戰：各選 2 位（第一位先上場）　投技＋輕腳 換人、投技＋重腳 援護',(A,B,mode)=>tagStart(A,B,mode))};
