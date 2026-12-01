// ===== 極・奧義的專屬全畫面演出（純視覺，不影響判定）=====
// 每位角色一種，畫在角色之上、HUD 之下；k＝進度 0→1，(x,y)＝被打的一方腳下，a＝淡入淡出透明度
const F2A=[
 // 烈：火龍從對手腳下盤旋升天
 (k,x,y,a)=>{ctx.globalCompositeOperation='lighter';const n=26;for(let i=0;i<n;i++){const s=i/n,t=k*1.6-s*.6;if(t<0||t>1)continue;const yy=GY-t*560,xx=x+Math.sin(t*9+i*.2)*70*(1-s*.4),r=(30-s*18);ctx.globalAlpha=a*(1-s*.5);ctx.drawImage(glowSpr(i<3?'#fff2b0':'#ff6a1a'),xx-r*1.6,yy-r*1.6,r*3.2,r*3.2)}},
 // 鋼：巨大鋼拳從天而降，地面龜裂
 (k,x,y,a)=>{const t=Math.min(1,k*3),yy=-220+t*(y-40+220);ctx.globalAlpha=a*.9;ctx.fillStyle='#8aa6d8';ctx.strokeStyle='#0c0c1c';ctx.lineWidth=6;ctx.beginPath();ctx.rect(x-70,yy-170,140,170);ctx.fill();ctx.stroke();ctx.lineWidth=4;for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(x-70+i*35,yy);ctx.lineTo(x-70+i*35,yy-50);ctx.stroke()}
  if(t>=1){ctx.strokeStyle='rgba(255,255,255,'+a+')';ctx.lineWidth=3;for(let i=-4;i<=4;i++){if(!i)continue;ctx.beginPath();ctx.moveTo(x,GY);ctx.lineTo(x+i*36,GY+(i%2?4:-3));ctx.lineTo(x+i*72,GY+(i%2?-2:5));ctx.stroke()}}},
 // 影：紫黑結界裡，十字斬一道道浮現
 (k,x,y,a)=>{ctx.fillStyle='rgba(20,0,40,'+(.45*a)+')';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='lighter';const n=Math.floor(k*12);for(let i=0;i<n;i++){const an=i*1.1+.3,L=240;ctx.strokeStyle=i%2?'#e3ccff':'#b46bff';ctx.lineWidth=4;ctx.globalAlpha=a*Math.max(0,1-(k*12-i)/10);ctx.beginPath();ctx.moveTo(x-Math.cos(an)*L,y-70-Math.sin(an)*L);ctx.lineTo(x+Math.cos(an)*L,y-70+Math.sin(an)*L);ctx.stroke()}},
 // 雷：天空暗下，萬雷齊落
 (k,x,y,a)=>{ctx.fillStyle='rgba(10,10,40,'+(.35*a)+')';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='lighter';const f=Math.floor(k*14);for(let i=0;i<3;i++){let bx=x+((i*97+f*53)%260)-130,by=0;ctx.strokeStyle='#fff6a8';ctx.lineWidth=4-i;ctx.globalAlpha=a;ctx.beginPath();ctx.moveTo(bx,by);while(by<GY){by+=40;bx+=((by*7+f*13+i*31)%60)-30;ctx.lineTo(bx,by)}ctx.stroke();ctx.drawImage(glowSpr('#ffe680'),bx-60,GY-60,120,120)}},
 // 岩：岩柱從地面一根根竄出
 (k,x,y,a)=>{const h=Math.min(1,k*4);ctx.globalAlpha=a;for(let i=-3;i<=3;i++){if(!i)continue;const px=x+i*52,ph=(120+((i*37+80)%70))*h*(1-Math.abs(i)*.12);ctx.fillStyle=i%2?'#a8784a':'#7a5a3a';ctx.strokeStyle='#1a120c';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(px-22,GY);ctx.lineTo(px-13,GY-ph);ctx.lineTo(px,GY-ph-18*h);ctx.lineTo(px+13,GY-ph);ctx.lineTo(px+22,GY);ctx.closePath();ctx.fill();ctx.stroke()}},
 // 霜：四周結霜，冰晶把對手圍成牢籠
 (k,x,y,a)=>{const g=ctx.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.85);g.addColorStop(0,'rgba(190,240,255,0)');g.addColorStop(1,'rgba(190,240,255,'+(.5*a)+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);const h=Math.min(1,k*3);ctx.globalAlpha=a*.85;for(let i=0;i<10;i++){const an=i/10*Math.PI*2,px=x+Math.cos(an)*64,py=y-70+Math.sin(an)*84,s=(26+(i%3)*10)*h;ctx.fillStyle='rgba(220,250,255,.7)';ctx.strokeStyle='#5fb8e0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px,py-s);ctx.lineTo(px+s*.45,py);ctx.lineTo(px,py+s*.6);ctx.lineTo(px-s*.45,py);ctx.closePath();ctx.fill();ctx.stroke()}},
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
 // 機：鎖定準星，飛彈從兩側飛來
 (k,x,y,a)=>{ctx.globalAlpha=a;ctx.strokeStyle='#ff3b3b';ctx.lineWidth=3;const r=60-30*Math.min(1,k*3);ctx.beginPath();ctx.arc(x,y-70,r,0,6.3);ctx.moveTo(x-r-14,y-70);ctx.lineTo(x+r+14,y-70);ctx.moveTo(x,y-70-r-14);ctx.lineTo(x,y-70+r+14);ctx.stroke();
  ctx.globalCompositeOperation='lighter';for(let i=0;i<8;i++){const t=(k*2+i*.13)%1,sx=i%2?-80:W+80,sy=40+i*30,px=sx+(x-sx)*t,py=sy+(y-70-sy)*t;ctx.strokeStyle='rgba(255,180,80,.8)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-(x-sx)*.08,py-(y-70-sy)*.08);ctx.stroke();ctx.drawImage(glowSpr('#ff9f1c'),px-14,py-14,28,28)}},
 // 刃：一道橫斷全畫面的刀光，櫻花飄落
 (k,x,y,a)=>{const yy=y-70,p=Math.min(1,k*4);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;ctx.fillStyle='#ffffff';ctx.fillRect(0,yy-2-6*(1-p),W*p,4+12*(1-p));if(k>.3){ctx.globalAlpha=a*.5;ctx.fillRect(0,yy-1,W,2);ctx.globalAlpha=a;for(let i=0;i<14;i++){const px=(i*83+k*400)%W;ctx.fillStyle='rgba(255,183,197,.9)';ctx.beginPath();ctx.ellipse(px,yy-50+((i*37)%100),5,3,i,0,6.3);ctx.fill()}}},
 // 巫：冥界的魂魄盤旋著被吸進對手體內
 (k,x,y,a)=>{ctx.fillStyle='rgba(0,20,25,'+(.4*a)+')';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;for(let i=0;i<14;i++){const an=i*.9+k*8,r=(1-((k*1.5+i*.07)%1))*240,px=x+Math.cos(an)*r,py=y-70+Math.sin(an)*r*.7;ctx.drawImage(glowSpr(i%2?'#2a9d8f':'#b7f0e8'),px-18,py-18,36,36)}},
 // 獸：巨大爪痕劃過畫面，咆哮震波
 (k,x,y,a)=>{const p=Math.min(1,k*3);ctx.globalAlpha=a;ctx.lineCap='round';for(let s=0;s<2;s++)for(let i=0;i<3;i++){const ox=x-120+s*120+i*28,oy=y-190;ctx.strokeStyle='#c1121f';ctx.lineWidth=14-i*2;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(ox+90*p,oy+200*p);ctx.stroke();ctx.strokeStyle='#ffb3b3';ctx.lineWidth=4;ctx.stroke()}
  ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,120,120,'+(a*.6)+')';ctx.lineWidth=6;ctx.beginPath();ctx.arc(x,y-70,40+k*320,0,6.3);ctx.stroke()},
 // 羽：天穹降下箭雨
 (k,x,y,a)=>{ctx.globalAlpha=a;for(let i=0;i<16;i++){const t=(k*3+i*.11)%1,px=x+((i*61)%260)-130,py=-40+t*(GY+40);arrow(px,py,Math.PI/2-.15,1)}ctx.globalCompositeOperation='lighter';ctx.drawImage(glowSpr('#4361ee'),x-130,GY-80,260,120)},
 // 巨：巨石從天而降，大地震裂
 (k,x,y,a)=>{const t=Math.min(1,k*2.5),by=-170+t*(y-60+170);ctx.globalAlpha=a*.9;ctx.fillStyle='#8d6e63';ctx.strokeStyle='#2b1d16';ctx.lineWidth=5;ctx.beginPath();for(let i=0;i<9;i++){const an=i/9*6.283,r=95+((i*29)%30);ctx.lineTo(x+Math.cos(an)*r,by+Math.sin(an)*r)}ctx.closePath();ctx.fill();ctx.stroke();
  if(t>=1){ctx.strokeStyle='rgba(215,204,200,'+a+')';ctx.lineWidth=3;for(let i=-4;i<=4;i++){if(!i)continue;ctx.beginPath();ctx.moveTo(x,GY);ctx.lineTo(x+i*70,GY+((i*13)%10)-4);ctx.stroke()}}},
 // 燼：畫面一暗，餘燼爆開成一圈
 (k,x,y,a)=>{if(k<.25){ctx.fillStyle='rgba(0,0,0,'+(.75*a)+')';ctx.fillRect(0,0,W,H);return}const p=(k-.25)/.75;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*(1-p);ctx.drawImage(glowSpr('#ff6b35'),x-p*500,y-70-p*500,p*1000,p*1000);ctx.globalAlpha=a;for(let i=0;i<30;i++){const an=i*.21,r=p*(200+(i%5)*40);ctx.drawImage(glowSpr(i%3?'#ff6b35':'#ffd6a5'),x+Math.cos(an)*r-6,y-70+Math.sin(an)*r-6,12,12)}},
 // 隼：四面八方的速度線往對手收束
 (k,x,y,a)=>{ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;for(let i=0;i<28;i++){const an=i*.224+k*2,r0=520-((k*1600+i*40)%420),r1=r0+80;ctx.strokeStyle=i%2?'#ffd60a':'#fff3b0';ctx.lineWidth=2+(i%3);ctx.beginPath();ctx.moveTo(x+Math.cos(an)*r0,y-70+Math.sin(an)*r0);ctx.lineTo(x+Math.cos(an)*r1,y-70+Math.sin(an)*r1);ctx.stroke()}},
 // 鏡：鏡面龜裂後碎片四散
 (k,x,y,a)=>{const p=Math.min(1,k*3);ctx.globalAlpha=a;ctx.strokeStyle='#ffffff';ctx.lineWidth=2;for(let i=0;i<12;i++){const an=i*.5236+.2;ctx.beginPath();ctx.moveTo(x,y-70);for(let s=1;s<=4;s++){const b=an+((s*i)%3-1)*.08;ctx.lineTo(x+Math.cos(b)*s*90*p,y-70+Math.sin(b)*s*90*p)}ctx.stroke()}
  if(k>.4){ctx.globalCompositeOperation='lighter';for(let i=0;i<16;i++){const an=i*.39,r=(k-.4)*600*(.6+(i%4)*.15);ctx.fillStyle=i%2?'rgba(223,246,247,.7)':'rgba(168,218,220,.6)';ctx.beginPath();ctx.moveTo(x+Math.cos(an)*r,y-70+Math.sin(an)*r);ctx.lineTo(x+Math.cos(an+.08)*(r+24),y-70+Math.sin(an+.08)*(r+24));ctx.lineTo(x+Math.cos(an-.08)*(r+18),y-70+Math.sin(an-.08)*(r+18));ctx.closePath();ctx.fill()}}}];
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
function supRushFx(f){gho(f,'#ffe14d');P({ring:1,x:f.x,y:f.y-70,c:'#ffe14d',l:18,rs:9,lw:6});pp({x:f.x,y:f.y-170,vx:0,vy:-.6,l:45,m:45,txt:'超奧義！',c:'#ffe14d',text:1,big:1});flash('#ffe14d',.2,160);snd(300,.3,'sawtooth',.08,1200)}
