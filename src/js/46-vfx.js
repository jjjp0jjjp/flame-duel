// ===== 特效風格化（只影響畫面，不影響判定與連線同步）=====
// ---- 殘影：以前每幀把整個角色重畫一次、疊在本尊身上，攻擊時角色會被染成一團色塊。
// 現在：生成時把剪影畫進離屏小畫布一次，之後每幀只貼圖；畫在兩位角色之前（在身後），
// 同一角色的殘影依移動距離拉開間距（force＝一次性的殘影，例如迅移、換人、超奧義起手，不受間距限制）。
const GHL=new WeakMap(),GHP=[];
function gho(f,tint,force){
 if(NOFX)return;
 const v=GHL.get(f),df=v?G.frame-v.fr:99;
 if(!force&&v&&df>=0&&df<8&&Math.hypot(f.x-v.x,f.y-v.y)<22)return;
 GHL.set(f,{x:f.x,y:f.y,fr:G.frame});
 const c=Object.assign({},f);c.tr=[];c.lt=-9;c.mt=0;c.hit=false;c.flash=0;c.tint=tsh(tint,.22);c.ns=1;
 P({t:'gh',f:c,l:14,g:0,dr:1});
}
// 畫布池：殘影活著時占用一張，死掉（或換回合清掉粒子）就能重用
function ghPool(p){
 for(const c of GHP){const o=c.own;if(!o||o.l<=0||parts.indexOf(o)<0){c.own=p;return c}}
 if(GHP.length>=10)return null;
 const c=document.createElement('canvas');c.own=p;GHP.push(c);return c}
const GRX=200,GRT=310,GRB=30; // 剪影範圍：左右 200、腳底往上 310、往下 30（世界座標）
function ghBake(p){
 const c=ghPool(p);if(!c)return null;
 const f=p.f,s=Math.min(1.5,RS||1)*.75,w=Math.ceil(GRX*2*s),h=Math.ceil((GRT+GRB)*s);
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);
 g.setTransform(s,0,0,s,-(f.x-GRX)*s,-(f.y-GRT)*s);
 const main=ctx;ctx=g;try{drawF(f)}finally{ctx=main}
 p.ox=f.x-GRX;p.oy=f.y-GRT;return c}
function ghostDraw(){
 if(NOFX||!parts.length)return;
 for(const p of parts){if(p.t!=='gh'||p.l<=0)continue;
  const k=p.l/p.m,a=.62*Math.pow(k,1.15);if(a<.02)continue;
  if(p.sp===undefined)p.sp=ghBake(p);
  ctx.save();
  if(p.sp&&p.sp.own===p){const dr=()=>ctx.drawImage(p.sp,p.ox,p.oy,GRX*2,GRT+GRB);ctx.globalAlpha=a*.75;dr();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*.4;dr()} // 一層平塗＋一層加亮：暗場景像霓虹拖影，亮場景也看得到
  else{ctx.globalAlpha=a;drawF(p.f)}
  ctx.restore()}
}
// ---- 卡通煙塵：柔焦半透明圓 → 墨線外框＋暗面＋亮面的煙團（2XKO 式手繪特效，和潑墨命中同一套語言）
// 同一批煙團共用外框、黏成一朵雲；不靠透明度淡出（才能批次畫），改成先膨脹、再縮小消失
function toonSmoke(L){
 let any=0;const GS=new Map(),FS=[],lx=LIGHTX[G.stage]!=null?LIGHTX[G.stage]:480;
 for(const p of L){if(p.t!=='sm')continue;any=1;
  const t=1-p.l/p.m,s0=Math.max(2,p.s-(p.grow||0)*(p.m-p.l)),k=t<.22?.5+t/.22*.5:1-Math.pow((t-.22)/.78,1.7)*.95,r=(s0+(p.s-s0)*.55)*k;if(r<.8)continue;
  if(p.fire){FS.push(p.x,p.y,r,p.ta==null?-1.9:p.ta,p.c);continue}
  let g=GS.get(p.c);if(!g){g=[];GS.set(p.c,g)}
  if(p.cb===undefined)p.cb=Math.random()<.5?1:-1; // 每團是三個圓疊成的雲（主團＋左右下方兩個小團），不是一顆球
  g.push(p.x,p.y,r,p.x-p.cb*r*.72,p.y+r*.28,r*.68,p.x+p.cb*r*.62,p.y+r*.36,r*.54)}
 if(!GS.size&&!FS.length)return any;
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.95;ctx.lineJoin='round';
 // 外框：煙團放大一圈的墨色、火團描粗邊；之後被上色蓋掉內側，只剩整朵雲的外緣
 ctx.fillStyle=ctx.strokeStyle='#17111f';
 if(GS.size){ctx.beginPath();for(const g of GS.values())for(let i=0;i<g.length;i+=3){const r=g[i+2]+1.9;ctx.moveTo(g[i]+r,g[i+1]);ctx.arc(g[i],g[i+1],r,0,6.3)}ctx.fill()}
 if(FS.length){ctx.lineWidth=3.6;ctx.beginPath();for(let i=0;i<FS.length;i+=5)tearA(FS[i],FS[i+1],FS[i+2],FS[i+3]);ctx.stroke()}
 for(const [c,g] of GS){
  ctx.fillStyle=tsh(c,-.34);ctx.beginPath();for(let i=0;i<g.length;i+=3){const r=g[i+2];ctx.moveTo(g[i]+r,g[i+1]);ctx.arc(g[i],g[i+1],r,0,6.3)}ctx.fill();
  ctx.fillStyle=tsh(c,.2);ctx.beginPath();for(let i=0;i<g.length;i+=3){const R=g[i+2],r=R*.66,x=g[i]+(lx>g[i]?1:-1)*R*.17,y=g[i+1]-R*.25;ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,6.3)}ctx.fill()}
 // 火團：淚滴形（尖端朝上後方飄），自己發光所以不吃場景色；外層原色、內層黃
 for(let i=0;i<FS.length;i+=5){ctx.fillStyle=FS[i+4];ctx.beginPath();tearA(FS[i],FS[i+1],FS[i+2],FS[i+3]);ctx.fill()}
 ctx.fillStyle='#ffd84a';ctx.beginPath();for(let i=0;i<FS.length;i+=5){const a=FS[i+3],r=FS[i+2];tearA(FS[i]-Math.cos(a)*r*.25,FS[i+1]-Math.sin(a)*r*.25,r*.52,a)}ctx.fill();
 ctx.restore();return any}
// 任意方向的淚滴路徑：圓頭在 (cx,cy)、尖端朝 a 方向拉出 1.6r
function tearA(cx,cy,r,a){const c=Math.cos(a),s=Math.sin(a),L=r*2.6,px=-s,py=c;
 ctx.moveTo(cx+px*r,cy+py*r);ctx.arc(cx,cy,r,a+Math.PI/2,a-Math.PI/2);
 ctx.quadraticCurveTo(cx-px*r*.95+c*r*.55,cy-py*r*.95+s*r*.55,cx+c*L,cy+s*L);ctx.quadraticCurveTo(cx+px*r*.95+c*r*.55,cy+py*r*.95+s*r*.55,cx+px*r,cy+py*r)}
// ---- 卡通火球：柔焦漸層 → 墨線外框＋暗紅／橘／黃／白熱四層的淚滴火焰，尾巴兩道火舌會晃（烈、月與其他用火球的角色）
// 淚滴：前端半圓、往後收成尖尾（在已旋轉到飛行方向的座標系，前方＝+x）
function tearP(cx,cy,r,len,bend){ctx.moveTo(cx,cy-r);ctx.arc(cx,cy,r,-Math.PI/2,Math.PI/2);ctx.quadraticCurveTo(cx-r*.55,cy+r*.95,cx-r-len,cy+bend);ctx.quadraticCurveTo(cx-r*.55,cy-r*.95,cx,cy-r)}
const FIREC=['#c72a12','#ff7a1c','#ffc93a','#fff6d8'];
function toonFire(p,r,C){
 C=C||FIREC;const ang=Math.atan2(p.vy||0,p.vx),t=G.frame*.9+(p.x|0)*.05;
 glow(p.x,p.y,r*2.5,C[1],.38); // 保留一點發光，火球仍然是亮的
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(ang);ctx.lineJoin='round';
 const len=r*2.3*(1+.14*Math.sin(t)),L=[[0,0,r,len,Math.sin(t*1.3)*r*.35],[-r*.55,-r*.55,r*.55,len*.62,-r*.3+Math.sin(t*1.7+1)*r*.3],[-r*.6,r*.5,r*.5,len*.55,r*.3+Math.sin(t*1.5+2)*r*.3]];
 const lay=(k,dx,c)=>{ctx.fillStyle=c;ctx.beginPath();for(const q of L)tearP(q[0]*k+dx,q[1]*k,q[2]*k,q[3]*k,q[4]*k);ctx.fill()};
 ctx.strokeStyle='#1c0a10';ctx.lineWidth=Math.max(2.2,r*.32);ctx.beginPath();for(const q of L)tearP(q[0],q[1],q[2],q[3],q[4]);ctx.stroke();
 lay(1,0,C[0]);lay(.74,r*.2,C[1]);lay(.48,r*.36,C[2]);
 ctx.fillStyle=C[3];ctx.beginPath();ctx.ellipse(r*.38,-r*.08,r*.34,r*.27,0,0,6.3);ctx.fill();
 ctx.restore()}
// 火龍（烈的超必殺飛行道具）：身體一節一節的火團共用外框，再一層層往內上色
function toonDragon(p){
 const d=p.vx>=0?1:-1,t=G.frame,S=[];
 for(let k=15;k>=0;k--){const bx=p.x-d*k*15,by=p.y+Math.sin(t*.35-k*.55)*(6+k*.9)*Math.min(1,k/2),r=(28-k*1.4)*(k===0?1.15:1);S.push([bx,by,r])}
 glow(p.x-d*60,p.y,150,'#ff7a1c',.35);
 ctx.save();ctx.lineJoin='round';
 const pass=(k,c,dy)=>{ctx.fillStyle=c;ctx.beginPath();for(const q of S){const r=q[2]*k;ctx.moveTo(q[0]+d*q[2]*(1-k)*.4+r,q[1]+dy*q[2]);ctx.arc(q[0]+d*q[2]*(1-k)*.4,q[1]+dy*q[2],r,0,6.3)}ctx.fill()};
 ctx.fillStyle='#1c0a10';ctx.beginPath();for(const q of S){const r=q[2]+3;ctx.moveTo(q[0]+r,q[1]);ctx.arc(q[0],q[1],r,0,6.3)}ctx.fill();
 pass(1,'#c72a12',0);pass(.74,'#ff7a1c',-.06);pass(.46,'#ffc93a',-.1);{const q=S[S.length-1];ctx.fillStyle='#fff6d8';ctx.beginPath();ctx.ellipse(q[0]-d*q[2]*.15,q[1]-q[2]*.18,q[2]*.42,q[2]*.3,0,0,6.3);ctx.fill()} // 白熱只在頭部
 // 背鰭火舌：沿身體往後上方甩的尖角
 ctx.fillStyle='#ff7a1c';ctx.strokeStyle='#1c0a10';ctx.lineWidth=2.2;
 for(let i=2;i<S.length-1;i+=3){const q=S[S.length-1-i],h=q[2]*.9;ctx.beginPath();ctx.moveTo(q[0]+d*q[2]*.5,q[1]-q[2]*.8);ctx.quadraticCurveTo(q[0]-d*q[2]*.2,q[1]-q[2]-h*.8,q[0]-d*(q[2]+h*.9),q[1]-q[2]-h*(1+.25*Math.sin(t*.5+i)));ctx.quadraticCurveTo(q[0]-d*q[2]*.1,q[1]-q[2]*.6,q[0]-d*q[2]*.4,q[1]-q[2]*.75);ctx.closePath();ctx.fill();ctx.stroke()}
 ctx.restore()}
// ---- 受擊閃白：以前整個停頓加 5 幀都是一片白（看不出被打的人在幹嘛）。
// 街機畫風：剛打中的 3 步全白（最強烈的那一下），之後恢復原本的明暗、只疊一層很快退掉的白光（45-gfx.js）
const HFL=new WeakMap();
function hitAge(f){ // 被打中後經過幾個模擬步（停頓也算）；不是場上角色回傳 99
 if(f!==p1&&f!==p2)return 99;
 let v=HFL.get(f);if(!v){v={cb:0,s0:-99};HFL.set(f,v)}
 if(f.combo!==v.cb){if(f.combo>v.cb||f.combo===1)v.s0=G.si|0;v.cb=f.combo}
 return (G.si|0)-v.s0}
function hitWhite(f){return f.flash>0&&(!ART||hitAge(f)<=2)} // 函式宣告：載入時畫頭像就會用到（const 還沒初始化）
