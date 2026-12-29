// ===== 極・奧義的專屬全畫面演出（純視覺，不影響判定）=====
// 每位角色一種，畫在角色之上、HUD 之下；k＝進度 0→1，(x,y)＝被打的一方腳下，a＝淡入淡出透明度
// 多面體（岩石、冰）：從中心到每條邊切成三角面，面向左上光源的較亮
function facets(cx,cy,pts,lite,dark,line){const P=()=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath()};P();ctx.fillStyle=dark;ctx.fill();
 for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length],mx=(p[0]+q[0])/2-cx,my=(p[1]+q[1])/2-cy,l=Math.hypot(mx,my)||1,t=Math.max(0,Math.min(1,.5+(-mx*.55-my*.83)/l*.62));ctx.fillStyle=saMix(dark,lite,t);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.closePath();ctx.fill()}
 P();ctx.strokeStyle=line;ctx.lineWidth=3;ctx.lineJoin='round';ctx.stroke()}
const F2A=[
 // 烈：火龍從對手腳下盤旋升天
 (k,x,y,a)=>{ctx.globalCompositeOperation='lighter';const n=26;for(let i=0;i<n;i++){const s=i/n,t=k*1.6-s*.6;if(t<0||t>1)continue;const yy=GY-t*560,xx=x+Math.sin(t*9+i*.2)*70*(1-s*.4),r=(30-s*18);ctx.globalAlpha=a*(1-s*.5);ctx.drawImage(glowSpr(i<3?'#fff2b0':'#ff6a1a'),xx-r*1.6,yy-r*1.6,r*3.2,r*3.2)}},
 // 鋼：巨大鋼拳（護腕、鉚釘、指節朝下、金屬高光）從天而降，落地衝擊波與龜裂
 (k,x,y,a)=>{const t=Math.min(1,k*3),e=t*t,yy=-260+e*(y-30+260),s=1.2;ctx.globalAlpha=a;
  if(t<1){ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(200,220,255,.55)';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<9;i++){const lx=x-72+i*18;ctx.moveTo(lx,yy-270*s-(i%3)*40);ctx.lineTo(lx,yy-150*s-(i%2)*30)}ctx.stroke();ctx.restore()}
  ctx.save();ctx.translate(x,yy);ctx.scale(s,s);ctx.lineJoin='round';ctx.strokeStyle='#0c0c1c';
  const ag=ctx.createLinearGradient(-62,0,62,0);ag.addColorStop(0,'#dfe8f8');ag.addColorStop(.35,'#8aa6d8');ag.addColorStop(1,'#33415e');ctx.fillStyle=ag;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-56,-215);ctx.lineTo(56,-215);ctx.lineTo(62,-96);ctx.lineTo(-62,-96);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#2a3450';ctx.fillRect(-66,-110,132,15);ctx.strokeRect(-66,-110,132,15);ctx.fillStyle='#eef4ff';for(const rx of[-48,-16,16,48]){ctx.beginPath();ctx.arc(rx,-102.5,3.2,0,6.3);ctx.fill()}
  ctx.lineWidth=2;ctx.strokeStyle='rgba(12,12,28,.55)';ctx.beginPath();ctx.moveTo(-20,-215);ctx.lineTo(-22,-112);ctx.moveTo(22,-215);ctx.lineTo(24,-112);ctx.stroke();
  const fg=ctx.createLinearGradient(-80,0,80,0);fg.addColorStop(0,'#eef4ff');fg.addColorStop(.4,'#9db8e8');fg.addColorStop(1,'#46567a');const P=new Path2D();P.moveTo(-76,-95);P.lineTo(76,-95);P.lineTo(78,10);for(let i=3;i>=0;i--)P.arc(-57+i*38,14,19,0,Math.PI);P.lineTo(-78,10);P.closePath();
  ctx.fillStyle=fg;ctx.lineWidth=5;ctx.strokeStyle='#0c0c1c';ctx.fill(P);ctx.stroke(P);ctx.lineWidth=3;ctx.beginPath();for(const fx of[-38,0,38]){ctx.moveTo(fx,-38);ctx.lineTo(fx,24)}ctx.stroke();
  const th=new Path2D();th.moveTo(-77,-72);th.quadraticCurveTo(-20,-64,12,-42);th.quadraticCurveTo(18,-26,0,-24);th.quadraticCurveTo(-40,-34,-79,-30);th.closePath();ctx.fillStyle='#b8cbef';ctx.fill(th);ctx.stroke(th);
  ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(255,255,255,.5)';ctx.fillRect(-54,-205,7,92);ctx.fillRect(-62,-88,8,92);for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(-62+i*38,22,4,0,6.3);ctx.fill()}
  ctx.restore();
  if(t>=1){const p=Math.min(1,(k-1/3)*2.5);ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(220,235,255,'+(a*(1-p)).toFixed(3)+')';ctx.lineWidth=9*(1-p)+1;ctx.beginPath();ctx.ellipse(x,GY,40+p*300,10+p*44,0,0,6.3);ctx.stroke();ctx.restore();
   ctx.strokeStyle='rgba(255,255,255,'+a+')';ctx.lineWidth=3;for(let i=-4;i<=4;i++){if(!i)continue;ctx.beginPath();ctx.moveTo(x,GY);ctx.lineTo(x+i*36,GY+(i%2?4:-3));ctx.lineTo(x+i*72,GY+(i%2?-2:5));ctx.stroke()}}},
 // 影：紫黑結界裡，十字斬一道道浮現
 (k,x,y,a)=>{ctx.fillStyle='rgba(20,0,40,'+(.45*a)+')';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='lighter';const n=Math.floor(k*12);for(let i=0;i<n;i++){const an=i*1.1+.3,L=240;ctx.strokeStyle=i%2?'#e3ccff':'#b46bff';ctx.lineWidth=4;ctx.globalAlpha=a*Math.max(0,1-(k*12-i)/10);ctx.beginPath();ctx.moveTo(x-Math.cos(an)*L,y-70-Math.sin(an)*L);ctx.lineTo(x+Math.cos(an)*L,y-70+Math.sin(an)*L);ctx.stroke()}},
 // 雷：天空暗下，萬雷齊落
 (k,x,y,a)=>{ctx.fillStyle='rgba(10,10,40,'+(.35*a)+')';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='lighter';const f=Math.floor(k*14);for(let i=0;i<3;i++){let bx=x+((i*97+f*53)%260)-130,by=0;ctx.strokeStyle='#fff6a8';ctx.lineWidth=4-i;ctx.globalAlpha=a;ctx.beginPath();ctx.moveTo(bx,by);while(by<GY){by+=40;bx+=((by*7+f*13+i*31)%60)-30;ctx.lineTo(bx,by)}ctx.stroke();ctx.drawImage(glowSpr('#ffe680'),bx-60,GY-60,120,120)}},
 // 岩：多面的岩柱從地面一根根竄出（受光面亮、背光面暗、裂紋），揚起塵土
 (k,x,y,a)=>{const h=Math.min(1,k*4);ctx.globalAlpha=a;for(let i=-3;i<=3;i++){if(!i)continue;const px=x+i*52,ph=(120+((i*37+80)%70))*h*(1-Math.abs(i)*.12),w=24;if(ph<2)continue;
   facets(px,GY-ph*.5,[[px-w,GY],[px-w*.92,GY-ph*.68],[px-w*.5,GY-ph],[px+w*.1,GY-ph-16*h],[px+w*.62,GY-ph*.95],[px+w,GY-ph*.58],[px+w*1.02,GY]],'#e0b890','#4e3420','#1a120c');
   ctx.strokeStyle='rgba(30,18,8,.6)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(px-5,GY-ph*.18);ctx.lineTo(px+3,GY-ph*.42);ctx.lineTo(px-4,GY-ph*.66);ctx.moveTo(px+3,GY-ph*.42);ctx.lineTo(px+12,GY-ph*.5);ctx.stroke()}
  ctx.globalAlpha=a*.45*(1-k);ctx.fillStyle='#b9967a';for(let i=0;i<10;i++){ctx.beginPath();ctx.arc(x-170+i*38,GY-6-((i*13)%10),14+(i%3)*6+k*34,0,6.3);ctx.fill()}},
 // 霜：四周結霜，冰晶柱（兩面受光、透明、閃光）從地面長出把對手封住
 (k,x,y,a)=>{const g=ctx.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.85);g.addColorStop(0,'rgba(190,240,255,0)');g.addColorStop(1,'rgba(190,240,255,'+(.5*a)+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);const h=Math.min(1,k*3);
  for(let i=0;i<9;i++){const px=x+(i-4)*25,hh=(64+((i*53)%60)+(4-Math.abs(i-4))*16)*h,w=11+(i%3)*3;if(hh<3)continue;ctx.save();ctx.translate(px,GY);ctx.rotate((i-4)*.07);ctx.globalAlpha=a*.9;
   ctx.fillStyle='rgba(235,252,255,.85)';ctx.beginPath();ctx.moveTo(-w,0);ctx.lineTo(-w,-hh*.78);ctx.lineTo(0,-hh);ctx.lineTo(0,0);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(110,190,230,.8)';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-hh);ctx.lineTo(w,-hh*.78);ctx.lineTo(w,0);ctx.closePath();ctx.fill();
   ctx.strokeStyle='#2f7fb0';ctx.lineWidth=2;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(-w,0);ctx.lineTo(-w,-hh*.78);ctx.lineTo(0,-hh);ctx.lineTo(w,-hh*.78);ctx.lineTo(w,0);ctx.stroke();
   ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-w*.55,-4);ctx.lineTo(-w*.55,-hh*.7);ctx.stroke();ctx.restore()}
  ctx.globalCompositeOperation='lighter';for(let i=0;i<12;i++){const tw=Math.max(0,Math.sin(k*20+i*1.7)),sx=x+((i*61)%220)-110,sy=GY-20-((i*47)%150)*h;ctx.globalAlpha=a*tw;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.moveTo(sx-7*tw,sy);ctx.lineTo(sx,sy-1.4);ctx.lineTo(sx+7*tw,sy);ctx.lineTo(sx,sy+1.4);ctx.closePath();ctx.moveTo(sx,sy-7*tw);ctx.lineTo(sx+1.4,sy);ctx.lineTo(sx,sy+7*tw);ctx.lineTo(sx-1.4,sy);ctx.closePath();ctx.fill()}},
 // 嵐：龍捲風把對手捲起
 (k,x,y,a)=>{ctx.globalAlpha=a*.8;ctx.lineWidth=3;for(let j=0;j<5;j++){ctx.strokeStyle=j%2?'#d6ffe9':'#5ee0a0';ctx.beginPath();for(let s=0;s<=40;s++){const t=s/40,yy=GY-t*380,r=20+t*120,an=t*12+k*30+j*1.26,xx=x+Math.cos(an)*r;s?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.stroke()}},
 // 月：背後升起滿月，棍影畫出光環
 (k,x,y,a)=>{ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*.7;ctx.drawImage(glowSpr('#fff4d6'),x-180,y-260,360,360);ctx.globalAlpha=a*.35;ctx.fillStyle='#fff4d6';ctx.beginPath();ctx.arc(x,y-80,95,0,6.3);ctx.fill();ctx.globalAlpha=a;ctx.strokeStyle='#f0c674';ctx.lineWidth=5;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(x,y-80,112+i*16,k*12+i*2,k*12+i*2+2.2);ctx.stroke()}},
 // 拳：拳印星芒連續爆開
 (k,x,y,a)=>{ctx.globalCompositeOperation='lighter';const n=Math.floor(k*26);for(let i=Math.max(0,n-8);i<n;i++){const px=x+((i*71)%150)-75,py=y-40-((i*53)%110),r=26+(i%3)*8;ctx.globalAlpha=a*Math.max(0,1-(n-i)/9);ctx.fillStyle=i%2?'#ffe14d':'#ff7a3d';ctx.beginPath();for(let j=0;j<10;j++){const an=j*Math.PI/5,rr=j%2?r*.45:r;ctx.lineTo(px+Math.cos(an)*rr,py+Math.sin(an)*rr)}ctx.closePath();ctx.fill()}},
 // 蠍：毒霧瀰漫、毒泡上湧
 (k,x,y,a)=>{ctx.fillStyle='rgba(60,90,10,'+(.3*a)+')';ctx.fillRect(0,0,W,H);ctx.globalAlpha=a;ctx.lineWidth=1.5;for(let i=0;i<24;i++){const px=x+((i*83)%340)-170,py=GY-((k*500+i*47)%380),r=6+(i%4)*4;ctx.fillStyle='rgba(163,230,53,.5)';ctx.strokeStyle='rgba(220,255,160,.8)';ctx.beginPath();ctx.arc(px,py,r,0,6.3);ctx.fill();ctx.stroke()}},
 // 蝶：花瓣風暴繞著對手旋轉
 (k,x,y,a)=>{ctx.globalAlpha=a;for(let i=0;i<40;i++){const an=i*.7+k*10,r=60+((i*37)%190),px=x+Math.cos(an)*r,py=y-80+Math.sin(an)*r*.6;ctx.fillStyle=i%3?'#ff9ff3':'#ffe3fb';ctx.save();ctx.translate(px,py);ctx.rotate(an*2);ctx.beginPath();ctx.ellipse(0,0,9,4,0,0,6.3);ctx.fill();ctx.restore()}},
 // 機：旋轉鎖定準星，飛彈（彈體、紅色彈頭、尾翼、尾焰與煙）從兩側飛來
 (k,x,y,a)=>{ctx.save();ctx.translate(x,y-70);ctx.globalAlpha=a;const r=66-30*Math.min(1,k*3);ctx.strokeStyle='#ff3b3b';ctx.lineWidth=3;ctx.save();ctx.rotate(k*5);for(let j=0;j<4;j++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.arc(0,0,r,-.55,.55);ctx.stroke();ctx.beginPath();ctx.moveTo(r+5,0);ctx.lineTo(r+18,0);ctx.stroke()}ctx.restore();
  ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,4,0,6.3);ctx.stroke();if((k*12|0)%2){ctx.font='bold 13px '+FONT;ctx.fillStyle='#ff3b3b';ctx.textAlign='left';ctx.fillText('LOCK',r+8,-r*.6)}ctx.restore();
  for(let i=0;i<8;i++){const t=(k*2+i*.13)%1,sx=i%2?-80:W+80,sy=40+i*30,tx=x,ty=y-70,px=sx+(tx-sx)*t,py=sy+(ty-sy)*t,an=Math.atan2(ty-sy,tx-sx);
   ctx.save();ctx.globalAlpha=a*.5;ctx.fillStyle='#9aa0b0';for(let s2=1;s2<6;s2++){const q=Math.max(0,t-s2*.035);ctx.globalAlpha=a*(.45-s2*.07);ctx.beginPath();ctx.arc(sx+(tx-sx)*q,sy+(ty-sy)*q,4+s2*2.2,0,6.3);ctx.fill()}ctx.restore();
   ctx.save();ctx.translate(px,py);ctx.rotate(an);ctx.globalAlpha=a;ctx.globalCompositeOperation='lighter';ctx.drawImage(glowSpr('#ffb050'),-30,-9,22,18);ctx.globalCompositeOperation='source-over';
   ctx.fillStyle='#d8dce6';ctx.strokeStyle='#14161c';ctx.lineWidth=1.5;ctx.beginPath();ctx.rect(-14,-4.5,24,9);ctx.fill();ctx.stroke();ctx.fillStyle='#ff3b3b';ctx.beginPath();ctx.moveTo(10,-4.5);ctx.lineTo(19,0);ctx.lineTo(10,4.5);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#5a6270';ctx.beginPath();ctx.moveTo(-14,-4.5);ctx.lineTo(-19,-10);ctx.lineTo(-8,-4.5);ctx.moveTo(-14,4.5);ctx.lineTo(-19,10);ctx.lineTo(-8,4.5);ctx.fill();ctx.fillStyle='rgba(255,255,255,.7)';ctx.fillRect(-12,-3,20,1.6);ctx.restore();
   if(t>.9){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*(t-.9)*10;ctx.drawImage(glowSpr('#ffd27a'),tx-36,ty-36,72,72);ctx.restore()}}},
 // 刃：一道橫斷全畫面的刀光，櫻花飄落
 (k,x,y,a)=>{const yy=y-70,p=Math.min(1,k*4);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;ctx.fillStyle='#ffffff';ctx.fillRect(0,yy-2-6*(1-p),W*p,4+12*(1-p));if(k>.3){ctx.globalAlpha=a*.5;ctx.fillRect(0,yy-1,W,2);ctx.globalAlpha=a;for(let i=0;i<14;i++){const px=(i*83+k*400)%W;ctx.fillStyle='rgba(255,183,197,.9)';ctx.beginPath();ctx.ellipse(px,yy-50+((i*37)%100),5,3,i,0,6.3);ctx.fill()}}},
 // 巫：冥界的魂魄盤旋著被吸進對手體內
 (k,x,y,a)=>{ctx.fillStyle='rgba(0,20,25,'+(.4*a)+')';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;for(let i=0;i<14;i++){const an=i*.9+k*8,r=(1-((k*1.5+i*.07)%1))*240,px=x+Math.cos(an)*r,py=y-70+Math.sin(an)*r*.7;ctx.drawImage(glowSpr(i%2?'#2a9d8f':'#b7f0e8'),px-18,py-18,36,36)}},
 // 獸：巨大爪痕劃過畫面，咆哮震波
 (k,x,y,a)=>{const p=Math.min(1,k*3);ctx.globalAlpha=a;ctx.lineCap='round';for(let s=0;s<2;s++)for(let i=0;i<3;i++){const ox=x-120+s*120+i*28,oy=y-190;ctx.strokeStyle='#c1121f';ctx.lineWidth=14-i*2;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(ox+90*p,oy+200*p);ctx.stroke();ctx.strokeStyle='#ffb3b3';ctx.lineWidth=4;ctx.stroke()}
  ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,120,120,'+(a*.6)+')';ctx.lineWidth=6;ctx.beginPath();ctx.arc(x,y-70,40+k*320,0,6.3);ctx.stroke()},
 // 羽：天穹降下箭雨
 (k,x,y,a)=>{ctx.globalAlpha=a;for(let i=0;i<16;i++){const t=(k*3+i*.11)%1,px=x+((i*61)%260)-130,py=-40+t*(GY+40);arrow(px,py,Math.PI/2-.15,1)}ctx.globalCompositeOperation='lighter';ctx.drawImage(glowSpr('#4361ee'),x-130,GY-80,260,120)},
 // 巨：多面巨石（裂紋、受光面）從天而降，落地塵土與龜裂
 (k,x,y,a)=>{const t=Math.min(1,k*2.5),e=t*t,by=-190+e*(y-60+190);ctx.globalAlpha=a;
  if(t<1){ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,230,200,.4)';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<8;i++){const lx=x-80+i*23;ctx.moveTo(lx,by-120-(i%3)*40);ctx.lineTo(lx,by-60)}ctx.stroke();ctx.restore()}
  const pts=[];for(let i=0;i<10;i++){const an=i/10*6.283+.2,r=96+((i*29)%34);pts.push([x+Math.cos(an)*r,by+Math.sin(an)*r*.92])}facets(x-12,by-14,pts,'#d0ac94','#3e2a22','#1e1410');
  ctx.strokeStyle='rgba(30,18,12,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-40,by-50);ctx.lineTo(x-10,by-10);ctx.lineTo(x-24,by+30);ctx.moveTo(x-10,by-10);ctx.lineTo(x+30,by);ctx.lineTo(x+46,by+36);ctx.stroke();
  if(t>=1){const p=Math.min(1,(k-.4)*2.2);ctx.globalAlpha=a*.5*(1-p);ctx.fillStyle='#c8b4a0';for(let i=0;i<12;i++){ctx.beginPath();ctx.arc(x-200+i*36,GY-10-((i*17)%14),18+(i%3)*8+p*40,0,6.3);ctx.fill()}
   ctx.globalAlpha=a;ctx.strokeStyle='rgba(215,204,200,'+a+')';ctx.lineWidth=3;for(let i=-4;i<=4;i++){if(!i)continue;ctx.beginPath();ctx.moveTo(x,GY);ctx.lineTo(x+i*70,GY+((i*13)%10)-4);ctx.stroke()}}},
 // 燼：畫面一暗，餘燼爆開成一圈
 (k,x,y,a)=>{if(k<.25){ctx.fillStyle='rgba(0,0,0,'+(.75*a)+')';ctx.fillRect(0,0,W,H);return}const p=(k-.25)/.75;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*(1-p);ctx.drawImage(glowSpr('#ff6b35'),x-p*500,y-70-p*500,p*1000,p*1000);ctx.globalAlpha=a;for(let i=0;i<30;i++){const an=i*.21,r=p*(200+(i%5)*40);ctx.drawImage(glowSpr(i%3?'#ff6b35':'#ffd6a5'),x+Math.cos(an)*r-6,y-70+Math.sin(an)*r-6,12,12)}},
 // 隼：四面八方的速度線往對手收束
 (k,x,y,a)=>{ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;for(let i=0;i<28;i++){const an=i*.224+k*2,r0=520-((k*1600+i*40)%420),r1=r0+80;ctx.strokeStyle=i%2?'#ffd60a':'#fff3b0';ctx.lineWidth=2+(i%3);ctx.beginPath();ctx.moveTo(x+Math.cos(an)*r0,y-70+Math.sin(an)*r0);ctx.lineTo(x+Math.cos(an)*r1,y-70+Math.sin(an)*r1);ctx.stroke()}},
 // 鏡：鏡面龜裂後碎片四散
 (k,x,y,a)=>{const p=Math.min(1,k*3);ctx.globalAlpha=a;ctx.strokeStyle='#ffffff';ctx.lineWidth=2;for(let i=0;i<12;i++){const an=i*.5236+.2;ctx.beginPath();ctx.moveTo(x,y-70);for(let s=1;s<=4;s++){const b=an+((s*i)%3-1)*.08;ctx.lineTo(x+Math.cos(b)*s*90*p,y-70+Math.sin(b)*s*90*p)}ctx.stroke()}
  if(k>.4){ctx.globalCompositeOperation='lighter';for(let i=0;i<16;i++){const an=i*.39,r=(k-.4)*600*(.6+(i%4)*.15);ctx.fillStyle=i%2?'rgba(223,246,247,.7)':'rgba(168,218,220,.6)';ctx.beginPath();ctx.moveTo(x+Math.cos(an)*r,y-70+Math.sin(an)*r);ctx.lineTo(x+Math.cos(an+.08)*(r+24),y-70+Math.sin(an+.08)*(r+24));ctx.lineTo(x+Math.cos(an-.08)*(r+18),y-70+Math.sin(an-.08)*(r+18));ctx.closePath();ctx.fill()}}}
];
// 開始：超必殺過場（約 0.85 秒）快結束時接上，持續 1.6 秒
function fin2Art(f){G.f2a={ci:chi(f.ch),side:sideOf(f),t0:performance.now()+550,dur:1600};G.ifAt=G.f2a.t0+300;G.ifF=f===p1?p2:p1}
function fin2ArtDraw(){const A=G.f2a;if(!A||!p1||!p2)return;const now=performance.now();if(now<A.t0)return;const k=(now-A.t0)/A.dur;if(k>=1){G.f2a=null;return}
 const fn=F2A[A.ci];if(!fn)return;const o=A.side?p1:p2,a=Math.min(1,k*6,(1-k)*3)*(CALM?.45:1);ctx.save();try{camApply();fn(k,o.x,o.y,a)}finally{ctx.restore()}}
// 提示：奧義打出來、氣夠的時候，在路線提示的位置顯示「必殺 → 極・奧義」
function fin2Hint(){if(G.phase!=='fight'||!p1||!p2)return;[p1,p2].forEach((f,k)=>{const a=f.atk;if(!a||a.fin!==1||f.f2q||f.mt<(f.pf2c||100))return;
 const x=k?W-40:40,y=ART?226:178,pul=CALM?1:.7+.3*Math.sin(G.frame*.5);ctx.save();ctx.textAlign=k?'right':'left';ctx.font='italic 900 17px '+FONT;ctx.lineWidth=5;ctx.strokeStyle='#000';ctx.lineJoin='round';
 const s='必殺 → 極・奧義！';ctx.strokeText(s,x,y);ctx.globalAlpha=pul;ctx.fillStyle='#ffe14d';ctx.fillText(s,x,y);ctx.restore()})}
// ===== 超奧義的演出：角色的極・奧義全畫面演出放大、加上金色放射光與「超」字 =====
function fin3Fx(f){const c=colOf(f);flash('#fff6a8',.5,360);G.shake=Math.max(G.shake,22);
 for(let j=0;j<3;j++)P({ring:1,x:f.x,y:f.y-70,c:j?c:'#ffe14d',l:34+j*8,rs:12+j*3,lw:10-j*2});emb(f.x,f.y-70,'#ffe14d',40,9,30,6,2);emb(f.x,f.y-70,c,26,7,26,5,1);
 pp({x:f.x,y:f.y-200,vx:0,vy:-.4,l:80,m:80,txt:'超',c:'#ffe14d',text:1,big:1});snd(80,1,'sawtooth',.14,1400);fin2Tune(f)}
function fin3Art(f){G.f3a={ci:chi(f.ch),side:sideOf(f),t0:performance.now()+550,dur:2200};G.ifAt=G.f3a.t0+300;G.ifF=f===p1?p2:p1}
function fin3ArtDraw(){const A=G.f3a;if(!A||!p1||!p2)return;const now=performance.now();if(now<A.t0)return;const k=(now-A.t0)/A.dur;if(k>=1){G.f3a=null;return}
 const o=A.side?p1:p2,a=Math.min(1,k*6,(1-k)*3)*(CALM?.45:1),fn=F2A[A.ci];ctx.save();
 try{camApply();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*.35;ctx.translate(o.x,o.y-70);ctx.rotate(now/700);for(let j=0;j<12;j++){ctx.rotate(Math.PI/6);ctx.fillStyle=j%2?'#ffe14d':'#fff6a8';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(W,-50);ctx.lineTo(W,50);ctx.lineTo(0,8);ctx.closePath();ctx.fill()}}finally{ctx.restore()}
 if(fn){ctx.save();try{camApply();fn(Math.min(1,k*1.25),o.x,o.y,a)}finally{ctx.restore()}}
 ctx.save();ctx.globalAlpha=a*Math.min(1,(1-k)*2);ctx.textAlign='center';ctx.font='900 '+(120+40*(1-Math.min(1,k*4)))+'px '+FONT;ctx.lineWidth=12;ctx.strokeStyle='#2a1000';ctx.lineJoin='round';ctx.strokeText('超',W/2,H*.42);ctx.fillStyle=vgrad(H*.42-110,130,['#fffbe0','#ffd21a','#ff8a1a']);ctx.fillText('超',W/2,H*.42);ctx.restore()}
// 超奧義連招進度（超必殺槽上方 5 格）；進行中對真人顯示下一招
function supHud(){if(!p1||!p2||G.phase==='menu')return;[p1,p2].forEach((f,k)=>{const R=SROUTE[chi(f.ch)];if(!R)return;const n=f.sr|0,used=f.s3,x0=k?W-40:40,y0=ART?(PADQ.matches?150:H-58):98,sd=k?-1:1;ctx.save();
  ctx.font='italic 900 13px '+FONT;ctx.textAlign=k?'right':'left';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.lineJoin='round';ctx.strokeText('超',x0,y0+5);ctx.fillStyle=used?'#777':'#ffe14d';ctx.fillText('超',x0,y0+5);
  for(let j=0;j<R.length;j++){const cx=x0+sd*(22+j*13),on=!used&&j<n;ctx.beginPath();ctx.moveTo(cx,y0-6);ctx.lineTo(cx+5,y0);ctx.lineTo(cx,y0+6);ctx.lineTo(cx-5,y0);ctx.closePath();ctx.fillStyle=on?(n>=R.length-1?'#fff6a8':'#ffb020'):'#1a1a2a';ctx.fill();ctx.strokeStyle=on?'#fff':'#666';ctx.lineWidth=1.2;ctx.stroke()}
  if(!used&&n>0&&G.phase==='fight'&&isHuman(k)){const s='超奧義：下一招 '+(R[n]==='sp'?'必殺（發動突進）':routeName(R[n])),yy=ART?272:224,pul=CALM?1:.75+.25*Math.sin(G.frame*.4);ctx.font='italic 900 15px '+FONT;ctx.strokeText(s,x0,yy);ctx.globalAlpha=n>=R.length-1?pul:1;ctx.fillStyle=n>=R.length-1?'#fff6a8':'#ffd27a';ctx.fillText(s,x0,yy)}
  ctx.restore()})}
// 超奧義突進起手：金色殘影、「超奧義！」
function supRushFx(f){gho(f,'#ffe14d',1);P({ring:1,x:f.x,y:f.y-70,c:'#ffe14d',l:18,rs:9,lw:6});pp({x:f.x,y:f.y-170,vx:0,vy:-.6,l:45,m:45,txt:'超奧義！',c:'#ffe14d',text:1,big:1});flash('#ffe14d',.2,160);snd(300,.3,'sawtooth',.08,1200)}
