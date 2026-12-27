// ===== 結算畫面、快速再戰、先制、危險演出（只影響畫面與聲音；數據本身記在角色狀態 ms 裡，回滾一致） =====
// 一般對電腦／本機雙人（不在街機、隊伍、生存、爬塔、每日挑戰、頭目戰裡）：比賽結束可以直接再戰
const plainMode=()=>(G.mode===1||G.mode===2)&&!RP&&!ARC&&!TEAM&&!SURV&&!TOWER&&!DAILY&&!BOSSF,plainOver=()=>G.phase==='over'&&plainMode();
function rematch(){snd(500,.1);const T=G.tag&&G.tag.tm;if(T)tagStart(T[0].slice(),T[1].slice(),G.mode);else{ldSet(G.mode);startGame(G.mode)}}
// 先制：這回合第一次打中
function firstFx(src,v){pp({x:v.x,y:v.y-188,vx:0,vy:-.5,l:50,m:50,txt:'先制！',c:'#7fffd0',text:1});sxPlay('first',{x:v.x})}
// ---- 結算面板：比賽結束 1.3 秒後從下方滑入，左右是雙方數據、中間比較條
const RSR=[['總傷害',0],['最大連段',1],['命中次數',2],['防禦次數',3],['必殺技命中',4],['奧義',5],['招架／反擊',6]],RPH=40+RSR.length*19+10;
// 手機等小畫面：畫布顯示得小，面板以底部中央為基準放大（最多 1.6 倍）讓字看得清楚
const resSc=()=>Math.min(1.6,Math.max(1,720/(cv.clientWidth||960))),resBot=()=>H-(G.mode===4?120:resSc()>1.2?60:88),resTop=()=>resBot()-RPH*resSc();
let RSL=0;
const resShown=()=>G.phase==='over'&&p1&&p1.ms&&p2&&p2.ms&&!G.tag&&(G.mode===1||G.mode===2||G.mode===4)&&!ARC&&!TEAM&&!SURV&&!TOWER&&!DAILY&&!BOSSF;
function resultDraw(){
 if(!resShown()){RSL=0;return}
 const now=performance.now();if(!RSL)RSL=now;const e=now-RSL-1300;if(e<0)return;
 const a=Math.min(1,e/260),PW=560,RH=19,PH=RPH,px=W/2-PW/2,sc=resSc(),bt=resBot(),py=bt-PH+(1-a)*(1-a)*40;
 ctx.save();ctx.globalAlpha=a;ctx.textBaseline='alphabetic';ctx.translate(W/2,bt);ctx.scale(sc,sc);ctx.translate(-W/2,-bt);
 para(px,px+PW,py,PH,10);ctx.fillStyle='rgba(8,8,22,.95)';ctx.fill();ctx.strokeStyle=GOLD;ctx.lineWidth=2;ctx.stroke();
 const F=[p1,p2],wn=G.win,cx=W/2+5;
 // 標題列：雙方名字（勝者標 WIN）、中間回合比數
 F.forEach((f,k)=>{const x=k?px+PW-14:px+24,al=k?'right':'left';ctx.textAlign=al;ctx.font='italic 900 17px '+FONT;ctx.fillStyle=f.ch.col;
  const nm=(k?(G.mode===1?'CPU ':'P2 '):'P1 ')+f.ch.n;ctx.fillText(nm,x,py+24);const w=ctx.measureText(nm).width,bx=k?x-w-46:x+w+8;
  if(wn===k){para(bx,bx+38,py+11,17,4);ctx.fillStyle=vgrad(py+11,17,['#fff6a8','#ffb020']);ctx.fill();ctx.fillStyle='#2a1400';ctx.font='italic 900 12px '+FONT;ctx.textAlign='center';ctx.fillText('WIN',bx+21,py+24)}});
 ctx.textAlign='center';ctx.font='italic 900 18px '+FONT;ctx.fillStyle='#fff';ctx.fillText(p1.wins+' － '+p2.wins,cx,py+25);
 if(G.mode===1&&!RP&&wn===0){const s=streak();if(s>=2){ctx.font='italic 900 12px '+FONT;ctx.fillStyle='#ffe14d';ctx.fillText('連勝 ×'+s,cx+92,py+24)}}ctx.font='bold 10px '+FONT;ctx.fillStyle='#9aa3c7';ctx.fillText('結算',cx,py+10);
 ctx.fillStyle=GOLD;ctx.fillRect(px+16,py+33,PW-28,1.5);
 // 數據列：中間是項目名稱，兩側是數值與比較條（較高的一方數值變金色）
 RSR.forEach(([lb,i],j)=>{const y=py+40+j*RH+13,v=[p1.ms[i]||0,p2.ms[i]||0],mx=Math.max(1,v[0],v[1]);
  if(j%2===0){ctx.fillStyle='rgba(255,255,255,.04)';ctx.fillRect(px+16,y-13,PW-28,RH)}
  ctx.textAlign='center';ctx.font='bold 13px '+FONT;ctx.fillStyle='#cfd6ff';ctx.fillText(lb,cx,y);
  for(let k=0;k<2;k++){const s=k?1:-1,bw=150*v[k]/mx*Math.min(1,a*1.4),x0=cx+s*58;ctx.fillStyle=F[k].ch.col;ctx.globalAlpha=a*.75;ctx.fillRect(k?x0:x0-bw,y-9,bw,8);ctx.globalAlpha=a;
   ctx.textAlign=k?'left':'right';ctx.font='900 14px '+FONT;ctx.fillStyle=v[k]>v[1-k]?'#ffe14d':'#ffffff';ctx.fillText(String(Math.round(v[k])),x0+s*(bw+6),y)}});
 ctx.restore()}
// 結算時台詞泡泡往上移到面板上方（泡泡在鏡頭座標裡，依目前縮放換算成畫面位置）；yb＝泡泡底部的世界座標
function quoteUp(yb){if(!resShown()||!RSL||performance.now()-RSL<1300)return 0;const m=ctx.getTransform(),k=m.d/RS,sy=(m.d*yb+m.f)/RS,top=resTop()-8;return sy>top?(sy-top)/k:0}
// ---- 危險：血量低於 20% 時那一側畫面邊緣紅色脈動，真人玩家聽到心跳（減少閃光模式下只留很淡的邊框）
let HBT=0;
function dangerDraw(){if(G.phase!=='fight'||G.mode===3||NOFX)return;const now=performance.now();
 [p1,p2].forEach((f,k)=>{const r=f.hp/(f.ch.hp*(f.hm||1));if(r>=.2||f.hp<=0)return;const sp=r<.1?380:520,pu=.5+.5*Math.sin(now/sp*Math.PI),al=(CALM?.08:.16+.14*pu)*(1-r/.2*.4);
  const g=ctx.createLinearGradient(k?W:0,0,k?W-170:170,0);g.addColorStop(0,'rgba(255,30,30,'+al.toFixed(3)+')');g.addColorStop(1,'rgba(255,30,30,0)');ctx.fillStyle=g;ctx.fillRect(k?W-170:0,0,170,H);
  if(isHuman(k)&&!(G.mode===4&&NET.slot!==k)&&now-HBT>(r<.1?700:950)){HBT=now;sxPlay('hb',{x:f.x})}})}
// 單人連勝（rec() 存在 fd_rec.s）
function streak(){try{return JSON.parse(localStorage.getItem('fd_rec')||'{}').s|0}catch(e){return 0}}
// ---- 記住上次的選角、場景、難度（下次開啟遊戲沿用）
function pickSave(){try{localStorage.setItem('fd_pick',JSON.stringify({s:sel.slice(0,2),g:G.stage,d:G.diff}))}catch(e){}}
// 開啟時在第一次 lab() 之前呼叫（40-features.js），避免預設值先蓋掉存檔
function pickLoad(){try{const o=JSON.parse(localStorage.getItem('fd_pick')||'null');if(!o)return;const ok=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
 if(Array.isArray(o.s)&&ok(o.s[0],CH.length)&&ok(o.s[1],CH.length)){sel[0]=o.s[0];sel[1]=o.s[1]}if(ok(o.g,STG.length))G.stage=o.g;if(ok(o.d,3))G.diff=o.d}catch(e){}}
