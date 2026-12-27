// ===== 開場 VS 畫面（街機畫風）：斜切色塊面板＋網點＋筆刷帶＋放射速度線、角色半身特寫滑入（色塊投影）、
// 大字名稱與稱號、VS 重擊登場（閃光、衝擊波、火花）。經典畫風沿用 12-chars-stages.js 的舊版。
let HTP=null; // 網點貼圖
function halftone(){if(HTP)return HTP;const c=document.createElement('canvas');c.width=c.height=10;const g=c.getContext('2d');g.fillStyle='#fff';g.beginPath();g.arc(5,5,1.6,0,6.3);g.fill();HTP=ctx.createPattern(c,'repeat');return HTP}
const easeOutBack=x=>{const c=1.9;x=Math.min(1,Math.max(0,x));return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const easeOut=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
function vsArt(){
 const vm=G.vm||110,t=vm-G.vs,o=Math.min(1,G.vs/12),cx=W/2,cy=H/2;
 ctx.save();ctx.globalAlpha=o;ctx.fillStyle='#07060d';ctx.fillRect(0,0,W,H);
 const sl=64; // 中間斜線的傾斜量
 [[p1,1,0],[p2,-1,1]].forEach(([f,sd,i])=>{
  const c=colOf(f),c2=f.ch.col2||c,ent=easeOut(t/12),edge=i?W:0;
  ctx.save();
  // 面板：從外側滑進來的斜切色塊
  const off=(1-ent)*(i?W*.6:-W*.6);ctx.translate(off,0);
  ctx.beginPath();if(!i){ctx.moveTo(0,0);ctx.lineTo(cx+sl,0);ctx.lineTo(cx-sl,H);ctx.lineTo(0,H)}else{ctx.moveTo(W,0);ctx.lineTo(cx+sl,0);ctx.lineTo(cx-sl,H);ctx.lineTo(W,H)}ctx.closePath();ctx.clip();
  const g=ctx.createLinearGradient(edge,0,cx,0);g.addColorStop(0,tsh(c,.15));g.addColorStop(.55,c);g.addColorStop(1,tsh(c,-.75));ctx.fillStyle=g;ctx.fillRect(-W,0,W*3,H);
  // 放射速度線（從畫面中心往外，慢慢轉）
  ctx.save();ctx.translate(cx,cy);ctx.rotate(t*.004*(i?-1:1));ctx.fillStyle='rgba(255,255,255,.07)';ctx.beginPath();for(let k=0;k<26;k++){const a=k/26*Math.PI*2,w=.035+(k%3)*.018;ctx.moveTo(0,0);ctx.lineTo(Math.cos(a-w)*900,Math.sin(a-w)*900);ctx.lineTo(Math.cos(a+w)*900,Math.sin(a+w)*900)}ctx.fill();ctx.restore();
  // 網點：外側濃、往中間淡
  ctx.save();ctx.globalAlpha=o*.16;ctx.fillStyle=halftone();ctx.translate(i?-t*.6:t*.6,t*.3);ctx.fillRect(-W,-H,W*3,H*3);ctx.restore();
  // 筆刷帶：角色身後一道斜的亮色粗筆觸，邊緣鋸齒
  {const bx=i?W*.7:W*.3,k=easeOut((t-3)/10);ctx.save();ctx.globalAlpha=o*.9;ctx.translate(bx,cy);ctx.rotate(-.42);ctx.scale(k,1);ctx.fillStyle=tsh(c2,.25);ctx.beginPath();ctx.moveTo(-420,-70);
   for(let x=-420;x<=420;x+=30)ctx.lineTo(x,-70+((x*7+13)%19)-9);for(let x=420;x>=-420;x-=30)ctx.lineTo(x,70+((x*5+7)%23)-11);ctx.closePath();ctx.fill();
   ctx.globalAlpha=o*.5;ctx.fillStyle='#fff';ctx.fillRect(-420,-58,840,5);ctx.fillRect(-420,50,840,3);ctx.restore()}
  // 角色：半身特寫，從外側滑入（帶一點回彈），之後緩慢往中間推；身後一個平塗色塊剪影（普普風投影）
  const ce=easeOutBack((t-3)/16),px=(i?W*.73:W*.27)+(1-ce)*(i?420:-420)+(i?-1:1)*t*.12,py=H+190,sc=4.1;
  ctx.save();ctx.translate(px+(i?16:-16),py+6);ctx.scale(sc,sc);ctx.translate(0,-GY);drawF({x:0,y:GY,dir:sd,ch:f.ch,side:i,st:'idle',pose:'intro',mt:0,flash:0,tr:[],ns:1,kt:0,atk:null,t:0,lt:G.frame,tint:tsh(c,-.55)});ctx.restore();
  portrait(f.ch,'intro',px,py,sc,sd,i);
  ctx.restore();
  // 名字：超大斜體，從外側滑入；稱號放在深色橫條裡
  const ne=easeOut((t-12)/12),nx=(i?W-36:36)+(1-ne)*(i?300:-300);
  ctx.save();ctx.textAlign=i?'right':'left';ctx.lineJoin='round';
  ctx.save();ctx.translate(nx,128);ctx.transform(1,0,-.18,1,0,0);ctx.font='italic 900 104px '+FONT;
  ctx.lineWidth=16;ctx.strokeStyle='#07060d';ctx.strokeText(f.ch.n,0,0);ctx.fillStyle=tsh(c,-.4);ctx.fillText(f.ch.n,i?-6:6,6); // 色塊投影
  ctx.lineWidth=5;ctx.strokeStyle='#07060d';ctx.strokeText(f.ch.n,0,0);const tg=ctx.createLinearGradient(0,-80,0,10);tg.addColorStop(0,'#ffffff');tg.addColorStop(1,tsh(c2,.55));ctx.fillStyle=tg;ctx.fillText(f.ch.n,0,0);ctx.restore();
  ctx.font='bold 20px '+FONT;const ds=vsSub(f),dw=ctx.measureText(ds).width+34,dy=150;ctx.fillStyle='rgba(7,6,13,.82)';ctx.beginPath();if(i){ctx.moveTo(nx+8,dy);ctx.lineTo(nx-dw,dy);ctx.lineTo(nx-dw-12,dy+30);ctx.lineTo(nx-4,dy+30)}else{ctx.moveTo(nx-8,dy);ctx.lineTo(nx+dw,dy);ctx.lineTo(nx+dw+12,dy+30);ctx.lineTo(nx+4,dy+30)}ctx.closePath();ctx.fill();
  ctx.fillStyle=c;ctx.fillRect(i?nx-dw-2:nx-6,dy,6,30);ctx.fillStyle='#fff';ctx.fillText(ds,i?nx-14:nx+14,dy+22);
  {const tag=i?(G.mode===1?'CPU':G.mode===4?'對手':'2P'):'1P';ctx.font='italic 900 17px '+FONT;const tw=ctx.measureText(tag).width+18,tx=i?nx-tw:nx;ctx.fillStyle='#07060d';ctx.fillRect(tx-2,16,tw+4,26);ctx.fillStyle=i?'#4dc3ff':'#ff5a4d';ctx.fillRect(tx,18,tw,22);ctx.fillStyle='#07060d';ctx.textAlign='left';ctx.fillText(tag,tx+8,35)} // 1P／2P／CPU 標籤
  ctx.restore();
 });
 // 中間的接縫：白色亮線＋沿線跳動的電光
 const se=easeOut(t/12);ctx.save();ctx.globalAlpha=o*se;ctx.strokeStyle='#fff';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(cx+sl,0);ctx.lineTo(cx-sl,H);ctx.stroke();
 ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,240,180,.8)';ctx.lineWidth=2;ctx.lineJoin='round';
 for(let k=0;k<2;k++){ctx.beginPath();let y=0;ctx.moveTo(cx+sl,0);while(y<H){y+=18+((t*7+k*31+y)%17);const fx=cx+sl-2*sl*y/H+((t*13+y*3+k*11)%21-10);ctx.lineTo(fx,Math.min(H,y))}ctx.stroke()}
 ctx.restore();
 // VS：第 16 幀重擊登場（從很大縮到定位），閃光＋衝擊波，之後輕微脈動
 const vt=t-16;
 if(vt>=0){const pop=vt<6?1+(1-vt/6)*1.8:1+.03*Math.sin(vt*.25);ctx.save();ctx.globalAlpha=o;ctx.translate(cx,cy+8);
  if(vt<18){const k=vt/18;ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,236,150,'+(1-k)+')';ctx.lineWidth=14*(1-k)+2;ctx.beginPath();ctx.arc(0,0,40+k*300,0,6.3);ctx.stroke();ctx.restore()}
  ctx.scale(pop,pop);ctx.rotate(-.1);ctx.font='italic 900 150px '+FONT;ctx.textAlign='center';ctx.lineJoin='round';
  ctx.lineWidth=22;ctx.strokeStyle='#07060d';ctx.strokeText('VS',0,52);ctx.fillStyle='#b3122a';ctx.fillText('VS',6,58);
  ctx.lineWidth=6;ctx.strokeText('VS',0,52);const vg=ctx.createLinearGradient(0,-60,0,52);vg.addColorStop(0,'#fffbe0');vg.addColorStop(.45,'#ffd23d');vg.addColorStop(1,'#ff5a2a');ctx.fillStyle=vg;ctx.fillText('VS',0,52);
  ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(-120,-30+((vt*9)%120)-40,240,6);ctx.restore();
  if(vt<4&&!CALM){ctx.save();ctx.globalAlpha=(1-vt/4)*.7;ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.restore()}}
 // 下方場景名稱條
 ctx.save();ctx.globalAlpha=o;ctx.fillStyle='rgba(7,6,13,.8)';ctx.fillRect(0,H-46,W,46);ctx.fillStyle='#ffd23d';ctx.fillRect(0,H-46,W,2);
 ctx.textAlign='center';ctx.font='bold 18px '+FONT;ctx.fillStyle='#fff';ctx.fillText('場景：'+STG[G.stage].n+(G.mode!==4?'　　Enter 跳過':''),cx,H-16);ctx.restore();
 ctx.restore()}
