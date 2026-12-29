// ===== 原創街機格鬥畫風：斜切血條、底部分段氣槽、回合字樣、衝擊星芒、人群與視差背景 =====
const para=(x0,x1,y,h,s)=>{ctx.beginPath();ctx.moveTo(x0+s,y);ctx.lineTo(x1+s,y);ctx.lineTo(x1,y+h);ctx.lineTo(x0,y+h);ctx.closePath()};
const vgrad=(y,h,cs)=>{const g=ctx.createLinearGradient(0,y,0,y+h);cs.forEach((c,i)=>g.addColorStop(i/(cs.length-1),c));return g};
const GOLD='#d9a640';
// 手機橫放時按鈕疊在畫面下方，超必殺槽改放到血條下面
const PADQ=window.matchMedia?matchMedia('(pointer:coarse) and (orientation:landscape)'):{matches:false};
function artHud(){
 const BW=336,BH=22,Y=30,S=12,XR=W/2-54,XL=XR-BW,fl=!CALM&&G.frame%16<8;
 [p1,p2].forEach((f,k)=>{
  const mh=f.ch.hp*(f.hm||1),r=Math.max(0,f.hp/mh),lr=Math.max(0,f.lag/mh),li=chi(f.ch);
  ctx.save();if(k){ctx.translate(W,0);ctx.scale(-1,1)}
  // 血條外框
  para(XL-4,XR+4,Y-4,BH+8,S);ctx.fillStyle='#07070f';ctx.fill();ctx.strokeStyle=GOLD;ctx.lineWidth=2;ctx.stroke();
  para(XL,XR,Y,BH,S);ctx.fillStyle='#2a0a10';ctx.fill();ctx.save();ctx.clip();
  ctx.fillStyle='#e02a2a';ctx.fillRect(XR-BW*lr,Y,BW*lr+S,BH);
  const low=r<.3;ctx.fillStyle=vgrad(Y,BH,low?(fl?['#ffd0b0','#ff5a3a','#b01a10']:['#ffb090','#e8402a','#901008']):['#fff6a8','#ffd21a','#e08a00']);ctx.fillRect(XR-BW*r,Y,BW*r+S,BH);
  ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(XL,Y+2,BW+S,3);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(XL,Y+BH-5,BW+S,5);
  ctx.restore();
  // 防禦耐久
  {const gw=BW*.5,gr=Math.max(0,f.gd??100)/100;para(XR-gw,XR,Y+BH+6,6,-4);ctx.fillStyle='#000a';ctx.fill();para(XR-gw*gr,XR,Y+BH+6,6,-4);ctx.fillStyle=gr<.35?(fl?'#ff6b6b':'#ff9f9f'):'#7ec8ff';ctx.fill()}
  // 頭像
  {const bx=XL-76,by=Y-14,bw=66,bh=56;para(bx,bx+bw,by,bh,8);ctx.fillStyle=vgrad(by,bh,[f.ch.col+'cc','#0b0b1e']);ctx.fill();ctx.save();ctx.clip();if(HEAD[li])ctx.drawImage(HEAD[li],bx-10,by-8,bw+24,bw+24);ctx.restore();para(bx,bx+bw,by,bh,8);ctx.strokeStyle=GOLD;ctx.lineWidth=2.5;ctx.stroke();
   if(bondRing(f,k)){para(bx-5,bx+bw+5,by-5,bh+10,9);ctx.strokeStyle=f.ch.col2;ctx.lineWidth=2.5;ctx.stroke()}}
  // 勝場徽章
  for(let j=0;j<(G.ft||2);j++){const cx=XR-12-j*22,cy=Y+BH+24;ctx.beginPath();ctx.moveTo(cx,cy-8);ctx.lineTo(cx+8,cy);ctx.lineTo(cx,cy+8);ctx.lineTo(cx-8,cy);ctx.closePath();ctx.fillStyle=j<f.wins?'#ffe14d':'#1a1a2a';ctx.fill();ctx.strokeStyle=j<f.wins?'#fff':'#555';ctx.lineWidth=1.5;ctx.stroke()}
  // 底部超必殺槽（每 50 一格）
  {const lv=Math.floor(f.mt/50),top=PADQ.matches,bx=top?XL-62:26,by=top?Y+BH+42:H-34,sw=top?92:112;
   ctx.font='italic 900 26px '+FONT;ctx.textAlign='center';ctx.save();if(k){ctx.translate(bx+22,0);ctx.scale(-1,1);ctx.translate(-bx-22,0)}ctx.lineWidth=5;ctx.strokeStyle='#000';ctx.strokeText(lv,bx+22,by+20);ctx.fillStyle=vgrad(by,22,lv?['#fff6a8','#ff9d2e']:['#cfe6ff','#4d7bff']);ctx.fillText(lv,bx+22,by+20);ctx.font='bold 9px '+FONT;ctx.fillStyle='#fff';ctx.fillText('LV',bx+22,by-2);ctx.restore();
   for(let j=0;j<2;j++){const x0=bx+46+j*(sw+8),v=Math.max(0,Math.min(1,(f.mt-50*j)/50));para(x0-3,x0+sw+3,by-3,20,6);ctx.fillStyle='#07070f';ctx.fill();ctx.strokeStyle=GOLD;ctx.lineWidth=1.5;ctx.stroke();
    para(x0,x0+sw*v,by,14,5);ctx.fillStyle=v>=1?vgrad(by,14,fl?['#ffffff','#ffe14d','#ff8a2e']:['#fff6a8','#ffb020','#e06a10']):vgrad(by,14,['#bff6ff','#3fb0ff','#1f50c0']);ctx.fill()}}
  ctx.restore();
  // 文字（不鏡像）
  const tx=k?W-(XL+14):XL+14;ctx.save();ctx.textAlign=k?'right':'left';ctx.font='italic 900 19px '+FONT;ctx.lineWidth=5;ctx.strokeStyle='#000';ctx.lineJoin='round';
  // 名字一行，流派／簡易／電腦性格／（你）放第二行小字，避免長名字壓到血條下的圖示
  const nm=(k?(G.mode===1?'CPU ':G.mode===3?'木樁 ':'P2 '):'P1 ')+f.ch.n,tg=[G.mode===4&&k===NET.slot?'你':'',f.sty?STY[chi(f.ch)].n:'',f.sm?'簡易':'',f.ch.ld?'編招':'',k&&G.mode===1&&!RP&&PTN[f.ai.pt]?PTN[f.ai.pt]:''].filter(Boolean).join('・');ctx.strokeText(nm,tx,Y+BH+26);ctx.fillStyle='#fff';ctx.fillText(nm,tx,Y+BH+26);
  {const tt=ttlOf(f);if(tt){const nx=tx+(k?-1:1)*(ctx.measureText(nm).width+7);ctx.font='italic 900 13px '+FONT;ctx.lineWidth=4;ctx.strokeText(tt,nx,Y+BH+28);ctx.fillStyle='#ffd21a';ctx.fillText(tt,nx,Y+BH+28)}} // 奇招稱號
  if(tg&&!PADQ.matches){ctx.font='bold 12px '+FONT;ctx.lineWidth=3;ctx.strokeText(tg,tx,Y+BH+42);ctx.fillStyle='#ffd27a';ctx.fillText(tg,tx,Y+BH+42)}
  {const bx2=k?W-(XR-BW*.5-18):XR-BW*.5-18,by2=Y+BH+9;ctx.beginPath();ctx.arc(bx2,by2,8,0,6.3);ctx.fillStyle=f.bu?'#ff4d6d':'#333a';ctx.fill();ctx.strokeStyle=f.bu?'#ffe14d':'#555';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=f.bu?'#fff':'#777';ctx.font='bold 10px '+FONT;ctx.textAlign='center';ctx.fillText('爆',bx2,by2+4);dashIcon(k?bx2+22:bx2-22,by2,f);finIcon(k?bx2-22:bx2+22,by2,f)}
  // 連段數
  const o=k?p1:p2;if(o.combo>=2&&G.phase!=='over'){const cx=k?W-40:40,el=Math.min(1,(G.frame%1000)),sz=46;ctx.save();ctx.translate(cx,180);ctx.transform(1,0,-.2,1,0,0);ctx.textAlign=k?'right':'left';ctx.font='italic 900 '+sz+'px '+FONT;ctx.lineWidth=8;ctx.strokeStyle='#000';ctx.strokeText(o.combo,0,0);ctx.fillStyle=vgrad(-sz,sz,['#fff6a8','#ffb020','#e04010']);ctx.fillText(o.combo,0,0);
   const w0=ctx.measureText(String(o.combo)).width;ctx.font='italic 900 22px '+FONT;const hx=k?-w0-6:w0+6;ctx.strokeStyle='#000';ctx.lineWidth=5;ctx.strokeText('HITS',hx,0);ctx.fillStyle='#fff';ctx.fillText('HITS',hx,0);ctx.font='bold 14px '+FONT;ctx.strokeText(Math.round(o.cd)+' DMG',0,22);ctx.fillStyle='#ffd27a';ctx.fillText(Math.round(o.cd)+' DMG',0,22);ctx.restore()}
  ctx.restore();
 });
 // 計時器
 {const x0=W/2-44,x1=W/2+44,y0=16,y1=74;ctx.beginPath();ctx.moveTo(x0-6,y0);ctx.lineTo(x1+6,y0);ctx.lineTo(x1-4,y1);ctx.lineTo(x0+4,y1);ctx.closePath();ctx.fillStyle=vgrad(y0,y1-y0,['#1a1a30','#07070f']);ctx.fill();ctx.strokeStyle=GOLD;ctx.lineWidth=2.5;ctx.stroke();
  const t=G.mode===3?'∞':String(Math.max(0,G.time));ctx.textAlign='center';ctx.font='900 46px '+FONT;ctx.lineWidth=6;ctx.strokeStyle='#000';ctx.strokeText(t,W/2,64);ctx.fillStyle=vgrad(26,40,G.time<=10&&G.mode!==3&&(CALM||G.frame%20<10)?['#ffd0d0','#ff4040']:['#ffffff','#ffd27a']);ctx.fillText(t,W/2,64)}
}
// 衝刺冷卻圖示：冷卻中顯示剩餘時間的圓環
function dashIcon(x,y,f){const c=f.dcd>0,r=c?f.dcd/(f.dcm||1):0;ctx.save();ctx.beginPath();ctx.arc(x,y,8,0,6.3);ctx.fillStyle=c?'#333a':'#2a7fffcc';ctx.fill();if(c){ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,8,-Math.PI/2,-Math.PI/2+6.283*r);ctx.closePath();ctx.fillStyle='#0009';ctx.fill()}ctx.strokeStyle=c?'#555':'#7fe3ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,8,0,6.3);ctx.stroke();ctx.fillStyle=c?'#888':'#fff';ctx.font='bold 10px '+FONT;ctx.textAlign='center';ctx.fillText('衝',x,y+4);ctx.restore()}
// 回合字樣：斜體、漸層、粗黑邊，從側邊滑入並帶一條橫幅
function arcMsg(el,al){
 const ov=G.phase==='over',sc=ov?.62:1,slide=Math.max(0,8-el)/8,msg=G.msg;
 ctx.save();ctx.globalAlpha=al;ctx.translate(W/2-slide*W*.6,ov?168:H/2-20);ctx.scale(sc,sc);
 ctx.fillStyle='rgba(0,0,0,.55)';ctx.beginPath();ctx.moveTo(-W,-62);ctx.lineTo(W,-62);ctx.lineTo(W,26);ctx.lineTo(-W,26);ctx.fill();ctx.fillStyle=GOLD;ctx.fillRect(-W,-62,W*2,3);ctx.fillRect(-W,23,W*2,3);
 ctx.transform(1,0,-.22,1,0,0);const big=msg.length<=8,sz=big?92:msg.length>=10?56:64;ctx.font='italic 900 '+sz+'px '+FONT;ctx.textAlign='center';ctx.lineJoin='round';
 ctx.lineWidth=16;ctx.strokeStyle='#120400';ctx.strokeText(msg,0,0);ctx.lineWidth=7;ctx.strokeStyle='#fff3d0';ctx.strokeText(msg,0,0);
 ctx.fillStyle=vgrad(-sz*.8,sz*.85,['#fffbe0','#ffd21a','#ff8a1a','#c0200a']);ctx.fillText(msg,0,0);
 if(el<10){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=al*(1-el/10);ctx.fillStyle='#fff';ctx.fillText(msg,0,0)}
 ctx.restore()}
// 衝擊星芒：尖銳多角星＋白色核心＋速度線
// 鏡頭變換（世界座標→畫面），給畫在世界外層的奧義美術用
// 鏡頭（只影響畫面）：縮放 z、水平中心 cx、往上平移 py（世界座標）；超必殺時以畫面中心微微旋轉
function camApply(){const z=G.cam.z,l=Math.max(0,Math.min(W-W/z,G.cam.cx-W/(2*z))),r=camRoll();
 if(r){const k=1+1.9*Math.abs(r);ctx.translate(W/2,H/2);ctx.rotate(r);ctx.scale(k,k);ctx.translate(-W/2,-H/2)} // 旋轉時稍微放大，畫面四角不露出場景外
 ctx.scale(z,z);ctx.translate(-l,-(H-H/z)+(G.cam.py||0))}
// 街機畫風的鏡頭距離：依兩人距離拉近（角色約佔畫面一半），兩人都要在畫面內；
// 跳起來時鏡頭先往上平移，平移到極限（地面不能被下方 HUD 蓋住）才拉遠；頭頂永遠在上方血條底下
const CZMAX=1.6;
function camTarget(dd){if(!ART)return[Math.min(1.3,Math.max(1,640/(dd+260))),0];
 const top=Math.min(p1.y,p2.y);let z=Math.min(CZMAX,Math.max(1,(W-40)/(dd+300)));z=Math.max(1,Math.min(z,408/(GY-(top-190))));return[z,camPan(z,top)]}
// 需要的往上平移量：最高的頭頂（腳下往上 190）要在上方 HUD（畫面 92px）底下；最多平移到地面離畫面底 40px
function camPan(z,fy){const top=fy-190,need=H-(H-92)/z-top,cap=Math.max(0,(H-GY)-40/z);return Math.max(0,Math.min(cap,need))}
// 超必殺發動：鏡頭朝發動者那側傾斜，發動瞬間轉過去、演出結束後慢慢轉回；KO 慢動作時也微微傾斜
function camRoll(){if(!ART||CALM||!p1)return 0;const now=performance.now();let r=0;
 if(G.supEnd&&now<G.supEnd+420){const t=now-(G.supEnd-850),e=t<0?0:t<130?t/130:t<850?1:Math.max(0,1-(t-850)/420),s=G.supSide?1:-1;r=s*.045*e*e*(3-2*e)}
 else if(G.phase==='ko'&&G.pt>60){const l=p1.st==='ko'?p1:p2.st==='ko'?p2:null;if(l)r=(l.x<G.cam.cx?-1:1)*.022}
 return r}
// 奧義期間：場景壓暗、從出招者往外放射角色色光（畫在背景與角色之間，角色保持明亮）
function superBg(){const now=performance.now();let a=0,f=null;
 if(now<G.supEnd&&G.supSide!==undefined){const k=(G.supEnd-now)/850;a=Math.min(1,(1-k)*6,k*4+.5);f=G.supSide?p2:p1}
 for(const A of[G.f2a,G.f3a])if(A&&now>=A.t0-550&&now<A.t0+A.dur){const k=(now-A.t0+550)/(A.dur+550);const b=Math.min(1,k*8,(1-k)*4);if(b>a){a=b;f=A.side?p2:p1}}
 if(!f||a<=0)return;ctx.save();ctx.fillStyle='rgba(6,4,14,'+(.58*a).toFixed(3)+')';ctx.fillRect(-W,-H,W*3,H*3);
 if(!CALM&&!NOFX){ctx.globalCompositeOperation='lighter';ctx.translate(f.x,f.y-70);ctx.rotate(now/1600);const c=colOf(f);ctx.fillStyle=c;for(let j=0;j<18;j++){ctx.rotate(Math.PI/9);ctx.globalAlpha=a*(j%2?.13:.06);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W*1.3,-70);ctx.lineTo(W*1.3,70);ctx.closePath();ctx.fill()}}
 ctx.restore()}
// 命中衝擊格（奧義美術開始、奧義 K.O. 那一下）：先一格負片，再幾格白底黑剪影＋放射線；減少閃光時不畫
function impactFrame(){const now=performance.now(),ia=now-(G.ifAt||-1e9);if(ia<0||ia>=170||CALM||NOFX||!p1)return;
 if(ia<55){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='difference';ctx.fillStyle='#ffffff';ctx.fillRect(0,0,cv.width,cv.height);ctx.restore();return}
 const f=G.ifF||p2;ctx.save();ctx.fillStyle='#fff8ec';ctx.fillRect(-W,-H,W*3,H*3);ctx.translate(f.x,f.y-70);ctx.fillStyle='#120c16';for(let j=0;j<28;j++){const a=j*Math.PI*2/28+(j%2)*.05,r0=60+(j%3)*30;ctx.beginPath();ctx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);ctx.lineTo(Math.cos(a-.035)*W,Math.sin(a-.035)*W);ctx.lineTo(Math.cos(a+.035)*W,Math.sin(a+.035)*W);ctx.closePath();ctx.fill()}ctx.restore();
 for(const g of[p1,p2])drawF(Object.assign({},g,{tint:'#120c16',lo:1,rk:g,ns:1,tr:[],lt:-9,mt:0,flash:0,pz:0,wk:0,sl:0,pw:0}))}
// 汗滴／水花：沿速度方向拉長的亮白水滴
function dropDraw(p,al){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));ctx.fillStyle='rgba(225,240,255,'+(al*.9).toFixed(2)+')';ctx.beginPath();ctx.ellipse(0,0,p.s*2,p.s*.85,0,0,6.3);ctx.fill();ctx.fillStyle='rgba(255,255,255,'+al.toFixed(2)+')';ctx.beginPath();ctx.arc(p.s*.6,-p.s*.25,p.s*.35,0,6.3);ctx.fill();ctx.restore()}
// 命中火花（依輕／中／重／超必殺分 4 級）：中心白光、往攻擊方向噴的火星、星芒、光痕，中段以上加一圈往前推的衝擊波
function impact(x,y,c,tier,dir){if(NOFX)return;const big=tier>=2;
 if(big)for(let i=0;i<7;i++)P({t:'fn',x:x+dir*6,y:y-10+Math.random()*12,vx:dir*(1.5+Math.random()*5),vy:-1.5-Math.random()*4,g:.32,dr:.97,l:18+Math.random()*12|0,s:1.2+Math.random()*1.8,draw:dropDraw});
 // 潑墨爆裂：純色塊＋粗黑外框（參考 3D 卡通格鬥的平塗特效），先長大、再從中間開洞散開；碎片往攻擊方向飛
 {const n=[7,8,10,12][tier],k=[];for(let i=0;i<n;i++)k.push(.5+Math.random()*.5);P({t:'fn',x:x+dir*8,y,c,c2:tsh(c,.6),dir,l:[9,10,12,14][tier],s:[34,44,62,80][tier],rot:rr_(-.5,.5),k,g:0,dr:1,draw:inkDraw});
  for(let i=0;i<(CALM?2:[3,4,6,9][tier]);i++){const a=(dir>0?0:Math.PI)+rr_(-.95,.95),sp=rr_(4,9)+tier*1.2;P({t:'fn',x:x+dir*10,y:y+rr_(-8,8),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-1.5,g:.28,dr:.9,l:rnd(10,17),s:rr_(4,7)+tier*1.6,rot:a,vr:rr_(-.3,.3),c:i%3?c:'#ffffff',draw:shardDraw})}}
 P({t:'fn',x:x+dir*4,y,l:big?5:4,g:0,dr:1,s:[15,20,30,42][tier],c,draw:coreDraw});
 const m=CALM?3:[5,7,10,14][tier];for(let i=0;i<m;i++){const a=(dir>0?0:Math.PI)+rr_(-.6,.6),sp=rr_(7,12)+tier*2;P({t:'sk',x:x+dir*4,y:y+rr_(-6,6),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:rnd(6,11),c:i%3?'#ffffff':c,g:.1,dr:.84})}
 if(tier)P({t:'fn',x:x+dir*10,y,dir,l:big?12:9,g:0,dr:1,s:tier,c,draw:swDraw});
 for(let i=0;i<(big?4:2);i++)slh(x+dir*rr_(0,20),y+rr_(-14,14),(dir>0?0:Math.PI)+rr_(-.35,.35),rr_(60,110),'#ffffff',7)}
// 潑墨爆裂：不規則尖角星形，往攻擊方向拉長；後半段中間用 evenodd 開洞、洞越來越大直到散掉
function inkDraw(p,al){const pr=1-al,n=p.k.length,gr=Math.min(1,pr*3.2),R=p.s*(.42+.58*(1-Math.pow(1-gr,3)))*(CALM?.7:1),hole=pr<.42?0:Math.min(.98,(pr-.42)/.5);
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.dir,1);ctx.rotate(p.rot);ctx.scale(1.3,1);
 const star=(rs,ri,off)=>{for(let i=0;i<n*2;i++){const a=i/(n*2)*6.283+off,r=i%2?ri:rs*p.k[i>>1],X=Math.cos(a)*r,Y=Math.sin(a)*r;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)}ctx.closePath()};
 ctx.beginPath();star(R,R*.44,0);if(hole>0)star(R*hole*1.02,R*hole*.55,.22);ctx.lineJoin='miter';ctx.miterLimit=4;ctx.lineWidth=3.4;ctx.strokeStyle='#140a16';ctx.fillStyle=p.c;ctx.fill('evenodd');ctx.stroke();
 if(hole<.55){ctx.beginPath();star(R*.62,R*.28,.1);if(hole>0)star(R*hole*.9,R*hole*.5,.3);ctx.fillStyle=p.c2;ctx.fill('evenodd');ctx.beginPath();star(R*.33,R*.15,.2);ctx.fillStyle='#ffffff';ctx.fill()}
 ctx.restore()}
// 碎片：細長三角，純色＋黑框，邊飛邊縮小
function shardDraw(p,al){const s=p.s*(.4+.6*al);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.beginPath();ctx.moveTo(s*1.7,0);ctx.lineTo(-s*.6,-s*.45);ctx.lineTo(-s*.35,s*.5);ctx.closePath();ctx.lineJoin='miter';ctx.lineWidth=1.8;ctx.strokeStyle='#140a16';ctx.fillStyle=p.c;ctx.fill();ctx.stroke();ctx.restore()}
// 中心白光：前 1～2 格最亮，帶角色色的光暈
function coreDraw(p,al){const r=p.s*(1.25-.35*al);glow(p.x,p.y,r*2.4,p.c,al*(CALM?.5:1));ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,al*1.3)*(CALM?.5:1);ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(p.x,p.y,r*.55*al+2,0,6.3);ctx.fill();ctx.restore()}
// 衝擊波：直立的橢圓環沿攻擊方向推出去（重擊兩圈）
function swDraw(p,al){const pr=1-al,s=p.s,w=CALM?.5:1;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 for(let j=0;j<(s>=2?2:1);j++){const q=Math.max(0,pr-j*.18)/(1-j*.18);if(q<=0)continue;const cx=p.x+p.dir*q*(24+s*12),rx=(5+q*12)*(1+s*.25),ry=(18+q*44)*(1+s*.22)*(j?.75:1),a2=(1-q)*w;
  ctx.beginPath();ctx.ellipse(cx,p.y,rx,ry,0,p.dir>0?-1.35:1.79,p.dir>0?1.35:4.49);ctx.strokeStyle=p.c;ctx.globalAlpha=a2*.35;ctx.lineWidth=9+s*2;ctx.stroke();ctx.strokeStyle='#ffffff';ctx.globalAlpha=a2;ctx.lineWidth=2+s*.6;ctx.stroke()}
 ctx.restore()}
// 擋住：藍白火星往攻擊方彈回、中心小白光
function guardFx(f,a){const x=f.x+f.dir*26,y=f.y-82,h=a.d>12||a.ex;P({t:'fn',x,y,l:3,g:0,dr:1,s:h?18:12,c:'#7ec8ff',draw:coreDraw});
 for(let i=0;i<(CALM?2:h?8:5);i++){const an=(f.dir>0?0:Math.PI)+rr_(-.9,.9),sp=rr_(5,10);P({t:'sk',x,y:y+rr_(-10,10),vx:Math.cos(an)*sp,vy:Math.sin(an)*sp-1,l:rnd(6,10),c:i%2?'#ffffff':'#7ec8ff',g:.2,dr:.85})}
 kick(-f.dir*(h?2.2:1.2),0)}
// 倒地：身體砸地揚起兩側塵土＋畫面往下頓一下
function downFx(f){for(const s of[-1,1])for(let i=0;i<(CALM?2:4);i++)P({t:'sm',x:f.x+s*rr_(6,36),y:GY-6-rr_(0,8),vx:s*rr_(.8,2.6),vy:-rr_(.1,.7),l:rnd(22,34),s:rr_(7,13),c:'#a89a8a',g:-.01,dr:.93,grow:.55});kick(0,3.5)}
// 鏡頭頓挫：命中時畫面往攻擊方向推一下再彈回（只影響畫面；減少閃光模式下幅度降低）
const CKICK={x:0,y:0,t:-1e9};
function kick(x,y){if(NOFX)return;const now=performance.now(),q=now-CKICK.t<120?.5:0;CKICK.x=x+CKICK.x*q;CKICK.y=y+CKICK.y*q;CKICK.t=now}
function camKick(){const e=performance.now()-CKICK.t;if(e<0||e>=170)return;const u=e/170,k=(1-u)*(1-u)*Math.cos(u*Math.PI*1.6)*(CALM?.3:1);ctx.translate(CKICK.x*k,CKICK.y*k)}
function drawStar(p,al){const pr=1-al,R=p.s*(.5+.6*Math.min(1,pr*2.2))*(CALM?.6:1),n=p.k.length;if(CALM)al*=.5;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.globalCompositeOperation='lighter';
 const star=(rs,ri)=>{ctx.beginPath();for(let i=0;i<n*2;i++){const a=i/(n*2)*6.283,r=i%2?ri:rs*p.k[i>>1];i?ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r):ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath()};
 ctx.globalAlpha=al;star(R,R*.3);ctx.fillStyle=p.c;ctx.fill();ctx.globalAlpha=Math.min(1,al*1.4);star(R*.62,R*.2);ctx.fillStyle='#ffffff';ctx.fill();ctx.restore()}
// 視差背景：天空與遠景比地面移動得慢
function bgDraw(l){ctx.imageSmoothingQuality='low';bgDraw0(l);ctx.imageSmoothingQuality='high'}
function bgDraw0(l){
 if(!ART||!l){ctx.drawImage(bg,0,0,W,H);bgAnim(0);midDraw(0);return}
 const rs=bg.width/W,gy=GY-4;ctx.drawImage(bg,0,0,bg.width,gy*rs,l*.35,0,W,gy);ctx.drawImage(bg,0,gy*rs,bg.width,bg.height-gy*rs,0,gy,W,H-gy);
 bgAnim(l);midDraw(l)}
function midDraw(l){const m=bg.mid;if(!m)return;const[y0,y1]=bg.midY,rs=m.width/W;if(y1>y0)ctx.drawImage(m,0,y0*rs,m.width,(y1-y0)*rs,l*.15,y0,W,y1-y0)}
// 觀眾：有衣服、膚色、髮色的人群（混入場景暗色做出景深）＋舞台色邊光，連段或重擊時歡呼、舉手
let CROWD=null;const CRC=new Map();
const CR_SHIRT=['#c0392b','#2a6fd1','#e0a030','#3a8a5a','#8a3ab0','#d8d8e0','#2a2a3a','#d06a2a','#1d9a9a','#e05a8a'],CR_SKIN=['#f0c09a','#d9a37a','#b97a52','#8a5a3a','#f3d6c4'],CR_HAIR=['#1a1210','#3a2418','#6b4226','#d8b060','#2a2a3a','#a03020'];
function crCol(c,st){const k=c+st;let v=CRC.get(k);if(!v){const S=STG[st];v=[saMix(c,S.b[1],.5),saMix(c,S.b[1],.68)];CRC.set(k,v)}return v}
function crowdDraw(l){
 if(!ART||!p1||G.stage===3||G.stage===6||QM===3)return;
 if(!CROWD){CROWD=[];for(let i=0;i<44;i++)CROWD.push({x:-40+i*24+Math.random()*12,h:34+Math.random()*18,w:.85+Math.random()*.35,ph:Math.random()*6.3,c:Math.random(),sh:CR_SHIRT[Math.random()*CR_SHIRT.length|0],sk:CR_SKIN[Math.random()*CR_SKIN.length|0],hr:CR_HAIR[Math.random()*CR_HAIR.length|0],cap:Math.random()<.2})}
 const st=G.stage,S=STG[st],hype=Math.min(1,G.shake/8+(Math.max(p1.combo,p2.combo)>=3?.6:0)+(G.phase==='ko'||G.phase==='over'?.8:0)),t=G.frame*.2,base=GY-1;
 ctx.save();ctx.translate(l*.12,0);
 // 後排（較暗、較小）先畫，前排後畫
 for(let pass=0;pass<2;pass++)for(let i=pass;i<CROWD.length;i+=2){const m=CROWD[i],b=Math.abs(Math.sin(t*(1+hype)+m.ph))*(1.5+hype*7),x=m.x,s=m.w*(pass?1:.9),hh=m.h*(pass?1:.92),y=base-hh-b-(pass?0:6);
  const cs=crCol(m.sh,st)[pass?0:1],ck=crCol(m.sk,st)[pass?0:1],ch=crCol(m.hr,st)[pass?0:1];
  if(hype>.3&&m.c<.6){const up=Math.sin(t*2+m.ph)*3;ctx.fillStyle=cs;ctx.fillRect(x-12*s,y-10+up,4,16);ctx.fillRect(x+8*s,y-12-up,4,16);ctx.fillStyle=ck;ctx.beginPath();ctx.arc(x-10*s,y-11+up,2.8,0,6.3);ctx.arc(x+10*s,y-13-up,2.8,0,6.3);ctx.fill()}
  ctx.fillStyle=cs;ctx.beginPath();ctx.ellipse(x,y+hh*.55,13*s,hh*.5,0,Math.PI,0);ctx.rect(x-13*s,y+hh*.55,26*s,hh*.45+b+2);ctx.fill();
  ctx.fillStyle=ck;ctx.beginPath();ctx.arc(x,y,6.6*s,0,6.3);ctx.fill();
  ctx.fillStyle=m.cap?cs:ch;ctx.beginPath();ctx.arc(x,y-.8,6.9*s,Math.PI*1.02,Math.PI*1.98);ctx.fill();if(m.cap){ctx.fillRect(x-1,y-3.5,8*s,2.2)}
  ctx.globalAlpha=.6;ctx.strokeStyle=S.l;ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(x,y,6.6*s,Math.PI*1.15,Math.PI*1.85);ctx.moveTo(x-11*s,y+hh*.2);ctx.quadraticCurveTo(x,y+hh*.05,x+11*s,y+hh*.2);ctx.stroke();ctx.globalAlpha=1}
 const g=ctx.createLinearGradient(0,base-40,0,base);g.addColorStop(0,saA(S.b[1],0));g.addColorStop(1,saA(S.b[1],.75));ctx.fillStyle=g;ctx.fillRect(-60,base-40,W+120,41);
 if(hype>.4&&!NOFX){ctx.globalCompositeOperation='lighter';for(let i=0;i<3;i++){if(Math.random()<.5){const m=CROWD[Math.random()*CROWD.length|0];ctx.globalAlpha=.8;ctx.drawImage(glowSpr('#ffffff'),m.x-10,base-m.h-30,20,20)}}}
 ctx.restore()}
function calmLabel(){$('calmbtn').textContent='閃光：'+(CALM?'減少':'正常')}
$('calmbtn').onclick=()=>{CALM=CALM?0:1;try{localStorage.setItem('fd_calm',CALM)}catch(e){}calmLabel();snd(600,.06)};calmLabel();
function artLabel(){$('artbtn').textContent='畫風：'+(ART?'街機':'經典');document.body.classList.toggle('art',!!ART)}
$('artbtn').onclick=()=>{ART=ART?0:1;OLW=ART?1.6:1;OUTX=ART?2.4:0;try{localStorage.setItem('fd_art',ART)}catch(e){}artLabel();if(typeof makeHeads==='function'&&G.phase==='menu'){makeHeads();if(typeof selUI==='function')selUI()}snd(600,.06)};artLabel();
// ---- 動作手感（只影響畫面）：預備動作、揮擊弧光、受擊擠壓、落地壓縮、鏡頭推近
// 起手前段先往後收、再甩出去；p＝起手進度 0～1，回傳伸展量（負數＝往後收）
const antic=p=>p<.4?-.22*Math.sin(p/.4*Math.PI/2):-.22+.92*Math.pow((p-.4)/.6,1.4);
// 動畫暫存放在 WeakMap，不掛在角色身上：快照會複製角色的所有欄位，掛上去會讓連線雙方的雜湊不同
const VIS=new WeakMap();
function squash(f){
 if(f.tint)return null;let v=VIS.get(f);if(!v){v={air:false,land:0,fr:-1};VIS.set(f,v)}
 if(v.fr!==G.frame){v.fr=G.frame;const air=f.y<GY-2;if(v.air&&!air)v.land=6;else if(v.land>0)v.land--;v.air=air}
 if(f.st==='hit'&&G.hitstop>0)return[1.08,.93];
 if(f.st==='atk'&&f.hit&&G.hitstop>0)return[1.04,.97];
 if(v.land>0){const k=v.land/6;return[1+.1*k,1-.12*k]}
 if(f.y<GY-2&&f.vy<-4)return[.95,1.06];
 return null}
// 揮擊弧光：從肩（或腰）到拳腳尖端的一道實心月牙
function smear(f,P,py,c){
 const sx=f.x,sy=f.y+py,dx=P[0]-sx,dy=P[1]-sy,r=Math.hypot(dx,dy);if(!(r>=30)||!isFinite(sx+sy+r))return;
 const a1=Math.atan2(dy,dx),sw=.9*(f.dir>0?-1:1),a0=a1+sw*(dy<0?-1:1);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=CALM?.25:.5;
 const g=ctx.createRadialGradient(sx,sy,r*.55,sx,sy,r*1.05);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.7,c);g.addColorStop(1,'#ffffff');ctx.fillStyle=g;
 ctx.beginPath();ctx.arc(sx,sy,r*1.04,Math.min(a0,a1),Math.max(a0,a1));ctx.arc(sx,sy,r*.62,Math.max(a0,a1),Math.min(a0,a1),true);ctx.closePath();ctx.fill();ctx.restore()}
function camFocus(){
 const now=performance.now();
 if(now<G.supEnd&&G.supSide!==undefined){const f=G.supSide?p2:p1;return{z:1.88,x:f.x+(G.supSide?-1:1)*30}} // 推近到發動者（略偏向出招方向）
 if(G.phase==='ko'&&G.pt>60){const l=p1.st==='ko'?p1:p2.st==='ko'?p2:null;if(l)return{z:1.7,x:l.x}}
 return null}
// 前景：畫面最下方兩側的剪影，移動得比地面快，增加景深（螢幕座標）
function fgDraw(){
 if(!ART||!p1||QM===3)return;const S=STG[G.stage],o=-(G.cam.cx-W/2)*.35,dk='#05040a';ctx.save();ctx.fillStyle=dk;ctx.strokeStyle=S.l;ctx.globalAlpha=.95;
 const st=G.stage;
 for(const k of[0,1]){const sx=(k?W-1:1),s=k?-1:1;ctx.save();ctx.translate(sx+o,H);ctx.scale(s,1);ctx.beginPath();
  if(st===0){ctx.rect(0,-46,150,46);ctx.rect(20,-70,10,24);ctx.rect(120,-70,10,24);ctx.rect(14,-74,122,6)}
  else if(st===1){ctx.rect(0,-34,170,34);ctx.moveTo(40,-34);ctx.arc(40,-46,14,Math.PI,0);ctx.rect(26,-46,28,12);ctx.moveTo(120,-34);ctx.arc(120,-44,11,Math.PI,0);ctx.rect(109,-44,22,10)}
  else if(st===2){ctx.moveTo(0,0);ctx.lineTo(0,-40);ctx.quadraticCurveTo(40,-62,80,-38);ctx.quadraticCurveTo(120,-50,160,-20);ctx.lineTo(170,0);ctx.closePath()}
  else if(st===3){ctx.moveTo(0,0);ctx.lineTo(0,-54);ctx.lineTo(36,-70);ctx.lineTo(70,-40);ctx.lineTo(110,-48);ctx.lineTo(150,-16);ctx.lineTo(160,0);ctx.closePath()}
  else if(st===5){ctx.rect(0,-40,160,40);ctx.rect(14,-62,8,22);ctx.rect(110,-62,8,22);ctx.rect(10,-66,120,6)}
  else if(st===6){for(let i=0;i<4;i++){ctx.moveTo(i*44,0);ctx.ellipse(i*44+20,-14-(i%2)*8,40,20,0,Math.PI,0)}}
  else{for(let i=0;i<9;i++){const x=i*18,h=30+((i*37)%28);ctx.moveTo(x,0);ctx.quadraticCurveTo(x+4,-h*.6,x+10+(i%2?6:-6),-h);ctx.quadraticCurveTo(x+8,-h*.5,x+14,0)}}
  ctx.fill();ctx.globalAlpha=.5;ctx.lineWidth=2;ctx.stroke();
  if(st===3){ctx.globalAlpha=.6+.3*Math.sin(G.frame*.1);ctx.strokeStyle='#ff6a2a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(20,-40);ctx.lineTo(44,-30);ctx.lineTo(60,-36);ctx.stroke()}
  ctx.restore()}
 ctx.restore()}
// ---- 連段奧義的演出：停格、閃光、名稱橫幅
function finFx(f){const c=colOf(f);G.finEnd=performance.now()+1000;G.finName=f.ch.nm.fin;G.finSub='';G.finCol=c;G.finSide=sideOf(f);flash(c,.35,220);G.shake=Math.max(G.shake,12);
 P({ring:1,x:f.x,y:f.y-70,c:'#ffffff',l:22,rs:10,lw:7});P({ring:1,x:f.x,y:f.y-70,c,l:28,rs:7,lw:5});emb(f.x,f.y-70,c,24,7,22,5,2);snd(220,.5,'sawtooth',.1,880);snd(880,.4,'triangle',.06,1320)}
function finBanner(k){const al=Math.min(1,k*4,(1-k)*8),sd=G.finSide?-1:1,sl=Math.min(1,(1-k)*6);ctx.save();ctx.globalAlpha=al;
 ctx.translate(W/2+(1-sl)*sd*-W*.5,H*.3);ctx.transform(1,0,-.25,1,0,0);
 const bw=280,gb=ctx.createLinearGradient(-bw,0,bw,0);gb.addColorStop(0,'rgba(0,0,0,0)');gb.addColorStop(.18,'rgba(0,0,0,.72)');gb.addColorStop(.82,'rgba(0,0,0,.72)');gb.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gb;ctx.fillRect(-bw,-34,bw*2,62);
 ctx.globalAlpha=al*.9;ctx.fillStyle=G.finCol||'#ffd21a';ctx.fillRect(-bw*.8,-34,bw*1.6,4);ctx.fillRect(-bw*.8,24,bw*1.6,4);ctx.globalAlpha=al;
 ctx.font='bold 14px '+FONT;ctx.textAlign='center';ctx.fillStyle='#ffd27a';ctx.fillText(G.finSub||'連段奧義',0,-14);
 ctx.font='italic 900 34px '+FONT;ctx.lineWidth=7;ctx.strokeStyle='#120400';ctx.lineJoin='round';ctx.strokeText(G.finName||'',0,18);ctx.fillStyle=vgrad(-10,30,['#fffbe0','#ffd21a','#ff8a1a']);ctx.fillText(G.finName||'',0,18);ctx.restore()}
// 極・奧義：金色閃光、大圓環與「極」字（超必殺過場由 supCine 負責，副標題是「極・奧義」）
function fin2Fx(f){const c=colOf(f);flash('#ffe14d',.4,260);fin2Tune(f);G.shake=Math.max(G.shake,16);G.finEnd=0;
 P({ring:1,x:f.x,y:f.y-70,c:'#fff6a8',l:30,rs:12,lw:9});P({ring:1,x:f.x,y:f.y-70,c,l:36,rs:8,lw:6});emb(f.x,f.y-70,'#ffe14d',30,8,26,6,2);emb(f.x,f.y-70,c,20,6,22,5,1);
 pp({x:f.x,y:f.y-190,vx:0,vy:-.4,l:70,m:70,txt:'極',c:'#ffe14d',text:1,big:1});snd(140,.7,'sawtooth',.12,1100);snd(1320,.5,'triangle',.06,1760)}
// 奧義狀態圖示：還沒用過是金色「奧」，這回合用過就變暗（頭目沒有奧義就不畫）
function finIcon(x,y,f){if(!ROUTE[chi(f.ch)])return;const on=!f.fu;ctx.save();ctx.beginPath();ctx.arc(x,y,8,0,6.3);ctx.fillStyle=on?'#ffb020':'#333a';ctx.fill();ctx.strokeStyle=on?'#fff6a8':'#555';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle=on?'#2a1000':'#777';ctx.font='bold 10px '+FONT;ctx.textAlign='center';ctx.fillText('奧',x,y+4);ctx.restore()}
// 路線進度：連段數下方顯示「奧義 ◆◆◇」，雙方都看得到（被打的一方可以趁最後一招前爆氣）；訓練模式另外提示下一招
function routeHud(){if(G.phase!=='fight'||!p1||!p2)return;[p1,p2].forEach((f,k)=>{const n=routeProg(f),R=ROUTE[chi(f.ch)];if(!n||!R||n>=R.length)return;const x=k?W-40:40,y=ART?226:178,pul=CALM?1:.75+.25*Math.sin(G.frame*.4);ctx.save();ctx.textAlign=k?'right':'left';ctx.font='italic 900 15px '+FONT;ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.lineJoin='round';
  const t='奧義 ';ctx.strokeText(t,x,y);ctx.fillStyle='#ffd27a';ctx.fillText(t,x,y);const tw=ctx.measureText(t).width;
  for(let j=0;j<R.length;j++){const cx=k?x-tw-8-(R.length-1-j)*16:x+tw+8+j*16,cy=y-5,on=j<n;ctx.beginPath();ctx.moveTo(cx,cy-6);ctx.lineTo(cx+6,cy);ctx.lineTo(cx,cy+6);ctx.lineTo(cx-6,cy);ctx.closePath();
   ctx.globalAlpha=on?1:.9;ctx.fillStyle=on?(j===n-1?'rgba(255,225,77,'+pul+')':'#ffb020'):'#1a1a2a';ctx.fill();ctx.strokeStyle=on?'#fff':'#777';ctx.lineWidth=1.5;ctx.stroke()}
  {const bw=R.length*16-4,bx=k?x-tw-8-(R.length-1)*16-6:x+tw+2,r=Math.max(0,f.rpt/(RPW*(f.prw||1)));ctx.globalAlpha=1;ctx.fillStyle='#000a';ctx.fillRect(bx,y+5,bw,4);ctx.fillStyle=r<.3?'#ff6b6b':'#ffd27a';ctx.fillRect(k?bx+bw*(1-r):bx,y+5,bw*r,4)}
  ctx.globalAlpha=1;if(isHuman(k)){ctx.font='bold 13px '+FONT;const s='下一招：'+routeName(R[n]);ctx.strokeText(s,x,y+24);ctx.fillStyle='#fff';ctx.fillText(s,x,y+24)}
  ctx.restore()})}
// 奧義 K.O.：全畫面閃光、角色色的大圓環與放射線、慢慢落下的花火
function finKoFx(w){const c=colOf(w),o=w===p1?p2:p1;flash(c,.3,300);G.ifAt=performance.now();G.ifF=o;G.shake=Math.max(G.shake,22);G.fkoEnd=performance.now()+1400;G.fkoCol=c;
 for(let j=0;j<3;j++)P({ring:1,x:o.x,y:o.y-70,c:j?c:'#ffffff',l:30+j*10,rs:9+j*3,lw:8-j*2});emb(o.x,o.y-70,c,40,9,34,6,2);emb(o.x,o.y-70,'#ffe14d',24,7,30,5,1);
 snd(90,.9,'sawtooth',.14,600);snd(1500,.6,'triangle',.06,2200)}
// 畫在最上層：放射狀光線（奧義 K.O. 期間）
function finKoDraw(){const now=performance.now();if(!(now<G.fkoEnd)||CALM)return;const k=(G.fkoEnd-now)/1400,o=G.win===0?p2:p1;if(!o)return;ctx.save();camApply();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,k*2)*.14;ctx.translate(o.x,o.y-70);ctx.rotate(now/900);
 for(let j=0;j<16;j++){ctx.rotate(Math.PI/8);ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(W,-40);ctx.lineTo(W,40);ctx.lineTo(0,6);ctx.closePath();if(j%2){ctx.fillStyle=G.fkoCol||'#ffd21a';ctx.fill()}}ctx.restore()}
// 這一邊是不是真人操作（只對真人顯示「下一招」提示）
const isHuman=k=>G.mode===2||G.mode===4||(!k&&(G.mode===1||G.mode===3));
// 極・奧義的旋律：依角色屬性挑音階與音色（頭目用火）
const F2T={fire:[[392,523,659,784,1047],'sawtooth'],metal:[[196,262,330,392,523],'square'],dark:[[220,262,311,370,440],'triangle'],elec:[[523,659,784,1047,1319],'square'],rock:[[131,165,196,262,330],'sawtooth'],ice:[[659,784,988,1175,1568],'sine'],wind:[[440,554,659,880,1109],'triangle'],
 staff:[[294,370,440,587,740],'triangle'],impact:[[262,330,392,523,659],'square'],poison:[[233,277,311,370,415],'sawtooth'],petal:[[587,740,880,1175,1480],'sine'],jet:[[330,415,494,659,831],'square'],blade:[[494,587,740,988,1175],'triangle'],soul:[[208,247,311,370,415],'sine'],claw:[[175,220,262,349,440],'sawtooth'],feather:[[523,659,784,988,1319],'sine']};
function fin2Tune(f){if(NOFX||typeof ELEM==='undefined')return;const e=f.ch.boss?'fire':ELEM[chi(f.ch)]||'fire',[ns,ty]=F2T[e]||F2T.fire;ns.forEach((n,i)=>setTimeout(()=>snd(n,.18+(i===ns.length-1?.25:0),ty,.05,n*(i===ns.length-1?1.5:1.02)),620+i*85))}
