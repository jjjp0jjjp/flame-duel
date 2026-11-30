// ===== 場景美術：遠景（天空到地平線，視差慢）＋中景（透明圖層，視差中等）＋地面（跟著鏡頭） =====
// makeBg() 在其他檔案載入前就會被呼叫，這裡全部用 function 宣告（會提升），不碰後面檔案的 const。
// 只影響繪圖；隨機數用 makeBg 傳進來的固定種子，每次產生的圖都一樣。
function saRGB(c){if(c[0]==='#'){if(c.length===4)c='#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];const n=parseInt(c.slice(1,7),16);return[n>>16,n>>8&255,n&255]}const m=c.match(/[\d.]+/g)||[0,0,0];return[+m[0],+m[1],+m[2]]}
function saMix(a,c,t){const A=saRGB(a),B=saRGB(c);return'rgb('+(A[0]+(B[0]-A[0])*t|0)+','+(A[1]+(B[1]-A[1])*t|0)+','+(A[2]+(B[2]-A[2])*t|0)+')'}
function saA(c,a){return'rgba('+saRGB(c).join(',')+','+a+')'}
function saGrad(b,x0,y0,x1,y1,st){const g=b.createLinearGradient(x0,y0,x1,y1);for(const s of st)g.addColorStop(s[0],s[1]);return g}
function saGlow(b,x,y,r,c,a){b.save();b.globalCompositeOperation='lighter';const g=b.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,saA(c,a));g.addColorStop(.45,saA(c,a*.35));g.addColorStop(1,saA(c,0));b.fillStyle=g;b.fillRect(x-r,y-r,r*2,r*2);b.restore()}
function saStars(b,r,n,my){for(let i=0;i<n;i++){const z=r()<.07?2:1;b.fillStyle='rgba(255,255,255,'+(.15+r()*.65).toFixed(2)+')';b.fillRect(r()*W,r()*my,z,z)}}
// 一團雲：幾個橢圓疊成一個形狀，上面顏色 top、下面 bot（被下方的光照亮）
function saCloud(b,r,x,y,w,h,top,bot,a){b.save();b.globalAlpha=a;b.fillStyle=saGrad(b,0,y-h,0,y+h*.7,[[0,top],[1,bot]]);b.beginPath();for(let i=0;i<8;i++){const cx=x+(r()-.5)*w,cy=y+(r()-.5)*h*.45,rw=w*(.16+r()*.2),rh=h*(.3+r()*.35);b.moveTo(cx+rw,cy);b.ellipse(cx,cy,rw,rh,0,0,6.3)}b.fill();b.restore()}
// 一排大樓：退縮樓頂、受光側邊緣、每層樓各自的亮燈機率、屋頂水塔與天線
function saCity(b,r,o){let x=-30;while(x<W+30){const w=o.w0+r()*(o.w1-o.w0),h=o.h0+r()*(o.h1-o.h0),top=o.y-h,sb=r()<.4?Math.min(h*.3,24+r()*40):0,sw=w*(.5+r()*.3),sx=x+(w-sw)/2;
  b.fillStyle=o.col;b.fillRect(x,top+sb,w,h-sb+80);if(sb)b.fillRect(sx,top,sw,sb+1);
  b.fillStyle=o.edge;b.fillRect(x+w-2.5,top+sb,2.5,h-sb+80);if(sb)b.fillRect(sx+sw-2.5,top,2.5,sb);b.fillRect(x,top+sb,w,1.5);
  if(o.dark){b.fillStyle=o.dark;b.fillRect(x,top+sb,w*.22,h-sb+80)}
  for(let wy=top+sb+o.ws+2;wy<o.y-o.wh;wy+=o.wh+o.ws){const p=r()<.25?o.wp*.15:o.wp*(.6+r()*.8);for(let wx=x+o.ws;wx<=x+w-o.ws-o.ww;wx+=o.ww+o.ws)if(r()<p){const c=o.win[r()*o.win.length|0];b.fillStyle=c;b.fillRect(wx,wy,o.ww,o.wh);if(o.ww>5){b.fillStyle='rgba(0,0,0,.25)';b.fillRect(wx,wy+o.wh*.55,o.ww,o.wh*.45)}}}
  if(o.roof){const rt=top;if(r()<.35){const tx=sx+sw*(.2+r()*.5);b.fillStyle=o.col;b.fillRect(tx-1,rt-16,2,16);b.fillRect(tx-8,rt-14,1.5,14);b.fillRect(tx+6,rt-14,1.5,14);b.beginPath();b.ellipse(tx,rt-22,10,8,0,0,6.3);b.fill();b.fillStyle=o.edge;b.fillRect(tx+7,rt-26,2,8)}
   if(r()<.4){const ax=sx+sw*(.3+r()*.4),ah=20+r()*40;b.fillStyle=o.col;b.fillRect(ax,rt-ah,2,ah);b.fillStyle='#ff3a4a';b.fillRect(ax-1,rt-ah-2,4,3);saGlow(b,ax+1,rt-ah,8,'#ff3a4a',.6)}}
  x+=w+r()*o.gap}}
// 招牌：發光霓虹字（外光暈＋白色字芯）
function saNeon(b,t,x,y,sz,c,vert){b.save();b.font='bold '+sz+'px sans-serif';b.textAlign='center';b.textBaseline='middle';const ch=vert?t.split(''):[t];
 for(const pass of[0,1,2]){b.shadowColor=c;b.shadowBlur=pass===0?18:pass===1?6:0;b.fillStyle=pass===2?saMix(c,'#ffffff',.65):c;ch.forEach((s,i)=>b.fillText(s,x,y+(vert?i*sz*1.05:0)))}b.restore()}
// 地面的倒影漸層用：地面那一段複製一份，越往下越不透明（倒影越遠越淡、被地面蓋掉）
function saGroundFade(c){const f=document.createElement('canvas');f.width=c.width;f.height=c.height;const g=f.getContext('2d'),rs=c.width/W;g.drawImage(c,0,0);g.globalCompositeOperation='destination-in';g.setTransform(rs,0,0,rs,0,0);g.fillStyle=saGrad(g,0,GY,0,GY+110,[[0,'rgba(0,0,0,0)'],[.15,'rgba(0,0,0,.15)'],[1,'rgba(0,0,0,.92)']]);g.fillRect(0,0,W,H);g.fillStyle='#000';g.fillRect(0,GY+110,W,H);g.clearRect(0,0,W,GY);return f}
// 中景圖層實際有畫東西的列範圍（世界座標），每幀只畫這一段
function saRows(c){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;let t=h,bt=0;for(let y=0;y<h;y++)for(let x=3;x<w;x+=8)if(d[(y*w+x)*4+3]){if(y<t)t=y;bt=y;break}const rs=w/W;return[Math.max(0,Math.floor(t/rs)-2),Math.min(H,Math.ceil(bt/rs)+2)]}
// 細雜訊（質感）：鋪在地面上
function saNoise(b,r,y0,y1,a,n){for(let i=0;i<n;i++){const v=r()<.5?0:255;b.fillStyle='rgba('+v+','+v+','+v+','+(a*r()).toFixed(3)+')';b.fillRect(r()*W,y0+r()*(y1-y0),1+r()*2,1)}}

// ---- 0 夜城：雨夜鬧區。遠方高樓群、霓虹商店街、濕柏油路倒影
function saNight(b,m,S,r){
 b.fillStyle=saGrad(b,0,0,0,GY,[[0,'#05051a'],[.4,'#1f103a'],[.76,'#56205a'],[1,'#b4467c']]);b.fillRect(0,0,W,GY);saStars(b,r,110,220);
 saGlow(b,740,118,190,'#ff9ec8',.18);b.fillStyle='#ffeede';b.beginPath();b.arc(740,118,38,0,6.3);b.fill();b.fillStyle='rgba(205,160,180,.35)';for(const q of[[728,108,8],[752,128,6],[744,104,4],[730,130,5]]){b.beginPath();b.arc(q[0],q[1],q[2],0,6.3);b.fill()}
 for(let i=0;i<7;i++)saCloud(b,r,r()*W,140+r()*120,180+r()*180,22+r()*22,'#1a0e30','#86306c',.75);
 saCity(b,r,{y:GY-50,h0:120,h1:270,w0:26,w1:64,gap:4,col:'#3a1c54',edge:'rgba(255,160,210,.28)',win:['rgba(255,215,170,.55)','rgba(200,225,255,.45)'],wp:.22,ws:4,ww:3,wh:4});
 b.fillStyle=saGrad(b,0,GY-230,0,GY,[[0,'rgba(180,70,124,0)'],[1,'rgba(200,80,130,.5)']]);b.fillRect(0,GY-230,W,230);
 saCity(b,r,{y:GY-30,h0:90,h1:240,w0:60,w1:120,gap:14,col:'#150a24',edge:'rgba(255,120,180,.55)',dark:'rgba(0,0,0,.25)',win:['#ffd27a','#ffe7b0','#bfe0ff','#7fd0ff','#ffb070'],wp:.36,ws:7,ww:7,wh:9,roof:1});
 // 大樓上的看板
 for(const[x,y,t,c]of[[150,236,'烈焰','#ff4d8d'],[610,214,'電玩','#4dd2ff'],[880,250,'拉麵','#ffd23d']]){b.fillStyle='#0b0614';b.fillRect(x-46,y-22,92,44);b.strokeStyle=saA(c,.8);b.lineWidth=2;b.strokeRect(x-44,y-20,88,40);saNeon(b,t,x,y+1,26,c)}
 // 地面：人行道＋濕柏油路
 b.fillStyle=saGrad(b,0,GY,0,H,[[0,'#2c2238'],[.25,'#1a1426'],[1,'#07060c']]);b.fillRect(0,GY,W,H-GY);
 b.fillStyle='#3e3050';b.fillRect(0,GY,W,9);b.fillStyle='rgba(255,140,190,.55)';b.fillRect(0,GY,W,1.5);b.fillStyle='rgba(0,0,0,.4)';b.fillRect(0,GY+9,W,3);
 b.fillStyle='rgba(255,220,140,.22)';for(let x=-20;x<W;x+=110)b.fillRect(x,GY+52,60,3);
 for(let i=0;i<9;i++){const x=r()*W,y=GY+20+r()*70,w=40+r()*90;b.fillStyle=saGrad(b,0,y-6,0,y+6,[[0,'rgba(120,60,140,.35)'],[1,'rgba(255,140,190,.18)']]);b.beginPath();b.ellipse(x,y,w,4+r()*4,0,0,6.3);b.fill()}
 saNoise(b,r,GY+10,H,.12,900);
 // 中景：霓虹商店街＋路燈（倒影一起畫在下方）
 const shops=[['居酒屋','#ff6a3a'],['藥局','#3ddc6a'],['咖啡','#ffd23d'],['電玩','#4dd2ff'],['書店','#c77dff'],['拉麵','#ff4d8d'],['24H','#7fe3ff']];let x=-40,k=0;
 while(x<W+40){const w=150+r()*60,sh=shops[k++%shops.length],top=GY-126-r()*20;
  m.fillStyle=saGrad(m,0,top,0,GY,[[0,'#24152e'],[1,'#120a1a']]);m.fillRect(x,top,w,GY-top);m.fillStyle='rgba(255,120,180,.35)';m.fillRect(x+w-2,top,2,GY-top);
  const wx=x+12,wy=GY-82,ww=w-24,wh=62;m.fillStyle=saGrad(m,0,wy,0,wy+wh,[[0,'#ffd9a0'],[1,'#ff9a50']]);m.fillRect(wx,wy,ww,wh);
  m.fillStyle='rgba(90,40,30,.55)';for(let s=0;s<3;s++)m.fillRect(wx+4,wy+12+s*17,ww-8,3);for(let p=0;p<2;p++){const px=wx+20+r()*(ww-40);m.fillStyle='rgba(60,25,30,.7)';m.beginPath();m.arc(px,wy+24,6,0,6.3);m.fill();m.fillRect(px-8,wy+30,16,32)}
  m.fillStyle='#0c0612';m.fillRect(wx-3,wy-3,ww+6,3);m.fillRect(wx+ww/2-1.5,wy,3,wh);saGlow(m,wx+ww/2,wy+wh/2,ww*.7,'#ffb070',.18);
  m.fillStyle=sh[1];m.beginPath();m.moveTo(wx-6,wy-8);m.lineTo(wx+ww+6,wy-8);m.lineTo(wx+ww+14,wy+8);m.lineTo(wx-14,wy+8);m.closePath();m.fill();m.fillStyle='rgba(255,255,255,.75)';for(let s=0;s<ww+20;s+=20){m.beginPath();m.moveTo(wx-6+s,wy-8);m.lineTo(wx+4+s,wy-8);m.lineTo(wx+10+s,wy+8);m.lineTo(wx+s,wy+8);m.closePath();m.fill()}m.fillStyle='rgba(0,0,0,.35)';m.fillRect(wx-14,wy+8,ww+28,3);
  m.fillStyle='#0b0614';m.fillRect(x+16,top+8,w-32,30);saNeon(m,sh[0],x+w/2,top+24,22,sh[1]);
  m.save();m.globalCompositeOperation='lighter';m.fillStyle=saGrad(m,0,GY,0,GY+70,[[0,saA(sh[1],.3)],[1,saA(sh[1],0)]]);m.fillRect(x+w*.3,GY+2,w*.4,70);m.fillStyle=saGrad(m,0,GY,0,GY+60,[[0,'rgba(255,190,120,.22)'],[1,'rgba(255,190,120,0)']]);m.fillRect(wx,GY+2,ww,60);m.restore();
  if(r()<.5){const vx=x+w-30;m.fillStyle='#0b0614';m.fillRect(vx-5,top-70,26,72);saNeon(m,sh[0].length<3?'營業中':'營業',vx+8,top-56,13,sh[1],1)}
  x+=w+8}
 for(let lx=90;lx<W+60;lx+=250){m.fillStyle='#0a0610';m.fillRect(lx-2,GY-190,4,190);m.fillRect(lx-2,GY-190,26,3);m.fillStyle='#fff3d0';m.fillRect(lx+14,GY-188,14,4);saGlow(m,lx+21,GY-184,46,'#ffe0a0',.55);
  m.save();m.globalCompositeOperation='lighter';m.fillStyle=saGrad(m,0,GY-184,0,GY,[[0,'rgba(255,230,170,.16)'],[1,'rgba(255,230,170,0)']]);m.beginPath();m.moveTo(lx+16,GY-184);m.lineTo(lx+26,GY-184);m.lineTo(lx+70,GY);m.lineTo(lx-28,GY);m.closePath();m.fill();m.restore()}
}
// ---- 1 黃昏港：夕陽海面、遠方島嶼與船、貨櫃與起重機、碼頭水泥地
function saHarbor(b,m,S,r){
 const hz=318;b.fillStyle=saGrad(b,0,0,0,hz,[[0,'#160c32'],[.32,'#4a2266'],[.6,'#c2486a'],[.84,'#ff8e56'],[1,'#ffcf86']]);b.fillRect(0,0,W,hz);saStars(b,r,40,110);
 saGlow(b,700,296,240,'#ffb070',.35);b.fillStyle='#fff0c0';b.beginPath();b.arc(700,296,44,0,6.3);b.fill();saGlow(b,700,296,70,'#ffffff',.4);
 for(let i=0;i<9;i++){const y=90+r()*190;saCloud(b,r,r()*W,y,220+r()*260,8+r()*10,y<200?'#3a1a4a':'#7a2a5a',y<200?'#d0507a':'#ffb070',.8)}
 b.fillStyle=saMix('#c2486a','#2a1236',.55);b.beginPath();b.moveTo(0,hz);b.lineTo(0,hz-30);b.quadraticCurveTo(60,hz-58,130,hz-34);b.quadraticCurveTo(190,hz-48,250,hz-20);b.lineTo(290,hz);b.closePath();b.fill();
 b.fillStyle=saMix('#ff8e56','#3a1a40',.6);b.beginPath();b.moveTo(820,hz);b.quadraticCurveTo(880,hz-26,960,hz-22);b.lineTo(960,hz);b.closePath();b.fill();
 b.fillStyle=saGrad(b,0,hz,0,GY,[[0,'#ff9a64'],[.18,'#b44a62'],[.6,'#4a2250'],[1,'#1c0f2c']]);b.fillRect(0,hz,W,GY-hz);
 b.save();b.globalCompositeOperation='lighter';for(let i=0;i<70;i++){const y=hz+2+Math.pow(r(),1.6)*(GY-hz-10),k=(y-hz)/(GY-hz),w=(30+r()*90)*(.4+k);b.fillStyle='rgba(255,'+(170+r()*60|0)+',110,'+(.5*(1-k)+.1).toFixed(2)+')';b.fillRect(700-w/2+(r()-.5)*(30+k*120),y,w,1.5+k*2)}
 for(let i=0;i<120;i++){const y=hz+r()*(GY-hz),k=(y-hz)/(GY-hz);b.fillStyle='rgba(255,170,140,'+(.18*(1-k)).toFixed(3)+')';b.fillRect(r()*W,y,8+r()*30,1)}b.restore();
 for(const[x,s]of[[380,1],[540,.6],[160,.5]]){b.fillStyle='#2a1230';b.beginPath();b.moveTo(x-40*s,hz-2);b.lineTo(x+46*s,hz-2);b.lineTo(x+38*s,hz+5*s);b.lineTo(x-34*s,hz+5*s);b.closePath();b.fill();b.fillRect(x-14*s,hz-12*s,20*s,10*s);b.fillRect(x-4*s,hz-22*s,3*s,10*s);b.fillStyle='#ffd080';b.fillRect(x-10*s,hz-9*s,2,2);b.fillRect(x-4*s,hz-9*s,2,2)}
 // 地面：碼頭水泥地＋黃色安全線＋伸縮縫
 b.fillStyle=saGrad(b,0,GY,0,H,[[0,'#5a3a4a'],[.3,'#3a2434'],[1,'#140a14']]);b.fillRect(0,GY,W,H-GY);
 b.fillStyle='#6e4a5a';b.fillRect(0,GY,W,6);b.fillStyle='rgba(255,180,120,.5)';b.fillRect(0,GY,W,1.5);
 b.fillStyle='#e0a83a';for(let x=0;x<W;x+=48){b.beginPath();b.moveTo(x,GY+16);b.lineTo(x+30,GY+16);b.lineTo(x+26,GY+22);b.lineTo(x-4,GY+22);b.closePath();b.fill()}
 b.strokeStyle='rgba(0,0,0,.3)';b.lineWidth=1.5;for(let i=-8;i<=8;i++){b.beginPath();b.moveTo(W/2+i*70,GY+24);b.lineTo(W/2+i*150,H);b.stroke()}b.beginPath();b.moveTo(0,GY+60);b.lineTo(W,GY+60);b.stroke();
 b.save();b.globalCompositeOperation='lighter';b.fillStyle=saGrad(b,0,GY,0,GY+60,[[0,'rgba(255,160,100,.22)'],[1,'rgba(255,160,100,0)']]);b.fillRect(560,GY,280,60);b.restore();
 saNoise(b,r,GY+6,H,.14,1100);
 // 中景：起重機、貨櫃堆、欄杆
 const crane=(x,h,s)=>{const c='#1e0f2a',e='rgba(255,150,90,.6)';m.fillStyle=c;m.fillRect(x,GY-h,7*s,h);m.fillRect(x+44*s,GY-h,7*s,h);m.strokeStyle=c;m.lineWidth=2*s;m.beginPath();for(let y=GY-h;y<GY-10;y+=26*s){m.moveTo(x+3*s,y);m.lineTo(x+48*s,y+26*s);m.moveTo(x+48*s,y);m.lineTo(x+3*s,y+26*s)}m.stroke();
  m.fillRect(x-70*s,GY-h-10*s,200*s,12*s);m.fillRect(x+10*s,GY-h-40*s,30*s,30*s);m.beginPath();m.moveTo(x-70*s,GY-h-10*s);m.lineTo(x+25*s,GY-h-70*s);m.lineTo(x+130*s,GY-h-10*s);m.lineWidth=2*s;m.stroke();m.fillStyle=e;m.fillRect(x+44*s+5*s,GY-h,2*s,h);m.fillRect(x-70*s,GY-h-10*s,200*s,2);
  m.strokeStyle='#120818';m.lineWidth=1.5;m.beginPath();m.moveTo(x-50*s,GY-h);m.lineTo(x-50*s,GY-h+80*s);m.stroke();m.fillStyle='#ff4040';m.fillRect(x+24*s,GY-h-72*s,3,3);saGlow(m,x+25*s,GY-h-71*s,9,'#ff4040',.7)};
 crane(70,190,1);crane(790,170,.9);
 const CC=['#a8483a','#3a6a8a','#c88a3a','#4a7a4a','#8a3a5a','#5a5a7a'];
 for(const[x0,n,lv]of[[200,5,3],[560,4,2],[700,3,3]])for(let L=0;L<lv;L++)for(let i=0;i<n-(L?1:0);i++){const cw=58,ch=30,x=x0+i*cw+(L?cw/2:0),y=GY-24-(L+1)*ch,c=CC[(i*3+L*5+x0)%CC.length],cc=saMix(c,'#3a1a40',.35);
  m.fillStyle=cc;m.fillRect(x,y,cw-2,ch-2);m.fillStyle=saMix(cc,'#000',.3);for(let s=4;s<cw-4;s+=5)m.fillRect(x+s,y+3,1.5,ch-8);m.fillStyle=saMix(c,'#ffc090',.45);m.fillRect(x,y,cw-2,2.5);m.fillRect(x+cw-5,y,3,ch-2);m.fillStyle='rgba(0,0,0,.35)';m.fillRect(x,y+ch-6,cw-2,4)}
 m.fillStyle='#1a0c20';m.fillRect(0,GY-26,W,3);for(let x=8;x<W;x+=32)m.fillRect(x,GY-26,3,26);m.fillRect(0,GY-14,W,2);m.fillStyle='rgba(255,160,100,.5)';m.fillRect(0,GY-26,W,1);
}
// ---- 2 極光雪原：極光、三層雪山、雪松、山屋燈火、冰面
function saSnow(b,m,S,r){
 b.fillStyle=saGrad(b,0,0,0,GY,[[0,'#020716'],[.45,'#071f3c'],[.8,'#0f4a6a'],[1,'#3a8a9a']]);b.fillRect(0,0,W,GY);saStars(b,r,220,300);
 b.save();b.globalCompositeOperation='lighter';
 for(const[y0,amp,ph,c1,c2,hh]of[[150,40,0,'#3dffa8','#8a5aff',120],[110,30,2.1,'#2affd0','#3d8aff',90],[190,22,4,'#7aff6a','#ff6ad0',70]]){for(let x=-10;x<W+10;x+=2){const y=y0+Math.sin(x*.008+ph)*amp+Math.sin(x*.023+ph*2)*amp*.3,h=hh*(.6+.4*Math.sin(x*.03+ph)),a=.07+.06*Math.sin(x*.05+ph*3);b.fillStyle=saGrad(b,0,y-h,0,y+8,[[0,saA(c2,0)],[.6,saA(c1,a)],[1,saA(c1,0)]]);b.fillRect(x,y-h,2.2,h+8)}}
 b.restore();
 b.fillStyle='#e8f6ff';b.beginPath();b.arc(220,90,18,0,6.3);b.fill();saGlow(b,220,90,70,'#bfe8ff',.25);
 const mtn=(base,hmax,n,col,lit,cap,seed)=>{const pk=[];let x=-60;while(x<W+60){pk.push([x,base-hmax*(.45+r()*.55)]);x+=90+r()*120}
  for(const[px,py]of pk){const wl=110+r()*60,wr=110+r()*70;b.fillStyle=col;b.beginPath();b.moveTo(px-wl,base);b.lineTo(px,py);b.lineTo(px+wr,base);b.closePath();b.fill();
   b.fillStyle=lit;b.beginPath();b.moveTo(px,py);b.lineTo(px-wl*.55,base-(base-py)*.45);b.lineTo(px-wl*.2,base-(base-py)*.5);b.lineTo(px-wl,base);b.lineTo(px-wl*1.02,base);b.closePath();b.globalAlpha=.6;b.fill();b.globalAlpha=1;
   b.fillStyle=cap;b.beginPath();const sh=(base-py)*.32;b.moveTo(px,py);b.lineTo(px+wr*.32,py+sh);b.lineTo(px+wr*.16,py+sh*.8);b.lineTo(px+2,py+sh*1.1);b.lineTo(px-wl*.12,py+sh*.75);b.lineTo(px-wl*.3,py+sh*.95);b.closePath();b.fill()}};
 mtn(GY-40,210,6,'#2a5a7a','#5a9ab8','#dff4ff');b.fillStyle='rgba(58,138,154,.35)';b.fillRect(0,GY-120,W,80);
 mtn(GY-20,150,7,'#174560','#3a7a98','#eefaff');b.fillStyle=saGrad(b,0,GY-90,0,GY,[[0,'rgba(140,200,220,0)'],[1,'rgba(160,215,235,.45)']]);b.fillRect(0,GY-90,W,90);
 // 地面：雪地（越近越藍的陰影）＋冰面
 b.fillStyle=saGrad(b,0,GY,0,H,[[0,'#dff2fb'],[.35,'#a9cde4'],[1,'#5a84a8']]);b.fillRect(0,GY,W,H-GY);
 for(let i=0;i<40;i++){const x=r()*W,y=GY+8+r()*80,w=30+r()*80;b.fillStyle=r()<.5?'rgba(255,255,255,.35)':'rgba(70,110,160,.18)';b.beginPath();b.ellipse(x,y,w,3+r()*4,0,0,6.3);b.fill()}
 b.fillStyle=saGrad(b,0,GY+14,0,GY+70,[[0,'rgba(120,210,235,.5)'],[1,'rgba(60,130,180,.35)']]);b.beginPath();b.ellipse(480,GY+40,260,22,0,0,6.3);b.fill();b.strokeStyle='rgba(255,255,255,.55)';b.lineWidth=1;b.beginPath();for(let i=0;i<8;i++){const x=300+r()*360,y=GY+30+r()*20;b.moveTo(x,y);b.lineTo(x+20+r()*30,y+(r()-.5)*6)}b.stroke();
 b.fillStyle='#ffffff';for(let i=0;i<60;i++){b.globalAlpha=r();b.fillRect(r()*W,GY+4+r()*90,1.5,1.5)}b.globalAlpha=1;
 b.fillStyle='rgba(255,255,255,.8)';b.fillRect(0,GY,W,2);
 // 中景：雪松與山屋
 const pine=(x,h,c)=>{const w=h*.42;for(let t=0;t<4;t++){const y=GY-h+t*h*.2,ww=w*(.35+t*.22);m.fillStyle=c;m.beginPath();m.moveTo(x,y-h*.08);m.lineTo(x+ww,y+h*.24);m.lineTo(x-ww,y+h*.24);m.closePath();m.fill();m.fillStyle='rgba(240,250,255,.92)';m.beginPath();m.moveTo(x,y-h*.08);m.lineTo(x+ww*.55,y+h*.1);m.quadraticCurveTo(x,y+h*.04,x-ww*.75,y+h*.16);m.closePath();m.fill();m.beginPath();m.ellipse(x+ww*.5,y+h*.22,ww*.32,2.5,0,0,6.3);m.fill()}m.fillStyle='#1a1410';m.fillRect(x-2.5,GY-h*.2,5,h*.2)};
 for(let i=0;i<16;i++){const x=r()*W,h=70+r()*90;pine(x,h,saMix('#0e2a36','#3a8a9a',.25))}
 m.fillStyle='#2a1c18';m.fillRect(640,GY-62,96,62);m.fillStyle='#eef8ff';m.beginPath();m.moveTo(628,GY-60);m.lineTo(688,GY-98);m.lineTo(748,GY-60);m.closePath();m.fill();m.fillStyle='#3a2a24';m.beginPath();m.moveTo(634,GY-60);m.lineTo(688,GY-92);m.lineTo(742,GY-60);m.closePath();m.globalAlpha=.4;m.fill();m.globalAlpha=1;
 m.fillStyle='#ffc870';m.fillRect(656,GY-46,20,18);m.fillRect(700,GY-46,20,18);m.fillStyle='#2a1c18';m.fillRect(665,GY-46,2,18);m.fillRect(709,GY-46,2,18);saGlow(m,688,GY-36,70,'#ffb060',.35);
 m.fillStyle='rgba(255,190,110,.25)';m.beginPath();m.ellipse(688,GY+10,70,8,0,0,6.3);m.fill();
 for(let i=0;i<10;i++){const x=r()*W,h=60+r()*60;pine(x,h,'#0a2230')}
}
// ---- 3 火山口：火山、熔岩河、煙雲、玄武岩柱、發光裂縫地面
function saVolcano(b,m,S,r){
 b.fillStyle=saGrad(b,0,0,0,GY,[[0,'#0c0204'],[.45,'#2e0808'],[.8,'#6a160c'],[1,'#b03a14']]);b.fillRect(0,0,W,GY);
 for(let i=0;i<10;i++){const x=480+(r()-.5)*700,y=60+r()*150;saCloud(b,r,x,y,240+r()*200,40+r()*30,'#1a0a0a','#a03a14',.8)}
 saGlow(b,640,170,320,'#ff5a1a',.45);
 b.fillStyle='#3a0e0c';b.beginPath();b.moveTo(0,GY);for(let x=0;x<=W;x+=40)b.lineTo(x,GY-110-Math.sin(x*.01)*40-r()*50);b.lineTo(W,GY);b.closePath();b.fill();
 b.fillStyle=saGrad(b,380,170,900,GY,[[0,'#4a1610'],[1,'#1a0606']]);b.beginPath();b.moveTo(370,GY);b.quadraticCurveTo(540,240,596,172);b.lineTo(684,172);b.quadraticCurveTo(740,240,910,GY);b.closePath();b.fill();
 b.fillStyle='rgba(255,120,60,.35)';b.beginPath();b.moveTo(596,172);b.quadraticCurveTo(560,230,470,320);b.lineTo(520,320);b.quadraticCurveTo(580,240,610,176);b.closePath();b.fill();
 saGlow(b,640,168,110,'#ffd070',.7);b.fillStyle='#ffe0a0';b.beginPath();b.ellipse(640,172,46,6,0,0,6.3);b.fill();
 b.lineCap='round';b.lineJoin='round';for(let i=0;i<4;i++){const x0=606+i*22,s=(i-1.5)*.8;b.beginPath();b.moveTo(x0,176);b.bezierCurveTo(x0+s*40,250,x0+s*90+(r()-.5)*30,330,x0+s*150,GY-30);
  b.globalCompositeOperation='lighter';b.strokeStyle='rgba(255,90,20,.25)';b.lineWidth=22;b.stroke();b.globalCompositeOperation='source-over';b.strokeStyle='#c8380e';b.lineWidth=8;b.stroke();b.strokeStyle='#ff9a2a';b.lineWidth=4;b.stroke();b.strokeStyle='#ffe58a';b.lineWidth=1.5;b.stroke()}
 for(let i=0;i<40;i++){const a=-Math.PI/2+(r()-.5)*1.4,d=20+r()*90;b.fillStyle=r()<.5?'#ffb347':'#ff6a2a';b.fillRect(640+Math.cos(a)*d,170+Math.sin(a)*d,2+r()*2,2+r()*2)}
 b.fillStyle=saGrad(b,0,GY-120,0,GY,[[0,'rgba(255,80,20,0)'],[1,'rgba(255,90,30,.35)']]);b.fillRect(0,GY-120,W,120);
 // 地面：玄武岩＋發光裂縫
 b.fillStyle=saGrad(b,0,GY,0,H,[[0,'#3a1612'],[.3,'#22100c'],[1,'#0a0404']]);b.fillRect(0,GY,W,H-GY);b.fillStyle='rgba(255,130,60,.5)';b.fillRect(0,GY,W,1.5);
 for(let i=0;i<30;i++){const x=r()*W,y=GY+6+r()*85,w=14+r()*40;b.fillStyle=r()<.5?'rgba(0,0,0,.35)':'rgba(120,50,30,.3)';b.beginPath();b.moveTo(x,y);b.lineTo(x+w*.4,y-4-r()*4);b.lineTo(x+w,y);b.lineTo(x+w*.6,y+3);b.closePath();b.fill()}
 const crack=(x,y,n)=>{const pts=[[x,y]];for(let i=0;i<n;i++){const p=pts[pts.length-1];pts.push([p[0]+(r()-.3)*40,p[1]+(r()-.5)*12])}b.beginPath();pts.forEach((p,i)=>i?b.lineTo(p[0],Math.max(GY+6,Math.min(H-4,p[1]))):b.moveTo(p[0],p[1]));
  b.globalCompositeOperation='lighter';b.strokeStyle='rgba(255,80,20,.35)';b.lineWidth=7;b.stroke();b.globalCompositeOperation='source-over';b.strokeStyle='#ff6a1a';b.lineWidth=2.4;b.stroke();b.strokeStyle='#ffd27a';b.lineWidth=.9;b.stroke()};
 for(let i=0;i<7;i++)crack(r()*W,GY+15+r()*70,5+r()*6|0);
 saNoise(b,r,GY+4,H,.18,1000);
 // 中景：玄武岩柱，面向熔岩的一側被照紅
 for(let i=0;i<9;i++){const x=r()*W,h=60+r()*110,w=20+r()*26;m.fillStyle='#1a0808';m.beginPath();m.moveTo(x,GY);m.lineTo(x+w*.15,GY-h);m.lineTo(x+w*.5,GY-h-8);m.lineTo(x+w*.85,GY-h+4);m.lineTo(x+w,GY);m.closePath();m.fill();
  m.fillStyle='rgba(255,100,40,.45)';m.beginPath();const s=x<640?1:0;m.moveTo(x+(s?w*.85:w*.15),GY-h+(s?4:0));m.lineTo(x+(s?w:0),GY);m.lineTo(x+(s?w*.82:w*.18),GY);m.closePath();m.fill();
  m.strokeStyle='rgba(0,0,0,.4)';m.lineWidth=1;m.beginPath();m.moveTo(x+w*.5,GY-h);m.lineTo(x+w*.5,GY);m.stroke()}
 m.save();m.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const x=r()*W;m.fillStyle=saGrad(m,0,GY-6,0,GY+4,[[0,'rgba(255,120,30,0)'],[1,'rgba(255,140,40,.6)']]);m.beginPath();m.ellipse(x,GY,50+r()*40,6,0,0,6.3);m.fill()}m.restore();
}
// ---- 4 竹林道場：晨霧、光束、三層竹林、竹籬與石燈籠、木地板
function saBamboo(b,m,S,r){
 b.fillStyle=saGrad(b,0,0,0,GY,[[0,'#0a1a12'],[.5,'#1f4a32'],[1,'#a8d48a']]);b.fillRect(0,0,W,GY);
 const stalk=(c,x,w,lit,y0)=>{c.fillStyle=lit[0];c.fillRect(x,y0,w,GY-y0+2);c.fillStyle=lit[1];c.fillRect(x,y0,w*.3,GY-y0+2);c.fillStyle=lit[2];c.fillRect(x+w*.78,y0,w*.22,GY-y0+2);
  for(let y=y0+20+r()*30;y<GY;y+=40+r()*24){c.fillStyle=lit[2];c.fillRect(x-1,y,w+2,2.5);c.fillStyle=lit[1];c.fillRect(x-1,y+2.5,w+2,1)}};
 const leaves=(c,x,y,col,n)=>{c.fillStyle=col;for(let i=0;i<n;i++){const a=(r()-.5)*2.4+(r()<.5?0:Math.PI),l=14+r()*14;c.save();c.translate(x,y+(r()-.5)*20);c.rotate(a);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.5,-3.5,l,0);c.quadraticCurveTo(l*.5,2,0,0);c.fill();c.restore()}};
 for(let i=0;i<34;i++){const x=r()*W;stalk(b,x,6+r()*4,['#3a6a4a','#5a8a62','#2a5038'],-10)}
 b.fillStyle='rgba(168,212,138,.35)';b.fillRect(0,0,W,GY);
 for(let i=0;i<20;i++){const x=r()*W;stalk(b,x,10+r()*6,['#2a5a36','#4a8a50','#1a3a24'],-10);for(let k=0;k<3;k++)leaves(b,x+6,40+r()*(GY-160),'#2f6b3a',6)}
 b.save();b.globalCompositeOperation='lighter';for(let i=0;i<6;i++){const x=100+r()*760,w=30+r()*60;b.fillStyle=saGrad(b,0,0,0,GY,[[0,'rgba(240,255,200,.16)'],[1,'rgba(240,255,200,0)']]);b.beginPath();b.moveTo(x,0);b.lineTo(x+w,0);b.lineTo(x+w+160,GY);b.lineTo(x+160,GY);b.closePath();b.fill()}b.restore();
 b.fillStyle=saGrad(b,0,GY-160,0,GY,[[0,'rgba(220,255,200,0)'],[1,'rgba(220,255,200,.35)']]);b.fillRect(0,GY-160,W,160);
 // 地面：木地板（透視木紋）
 b.fillStyle=saGrad(b,0,GY,0,H,[[0,'#8a6038'],[.4,'#5a3a20'],[1,'#24160a']]);b.fillRect(0,GY,W,H-GY);
 b.strokeStyle='rgba(30,15,5,.45)';b.lineWidth=1.2;for(let y=GY+8,k=8;y<H;y+=k,k*=1.25){b.beginPath();b.moveTo(0,y);b.lineTo(W,y);b.stroke()}
 for(let y=GY+8,k=8,row=0;y<H;y+=k,k*=1.25,row++)for(let x=(row*37)%90;x<W;x+=90+row*20){b.beginPath();b.moveTo(x,y);b.lineTo(x,y+k*1.25);b.stroke()}
 b.fillStyle='rgba(255,240,200,.08)';for(let i=0;i<20;i++)b.fillRect(r()*W,GY+r()*90,40+r()*80,1);
 b.save();b.globalCompositeOperation='lighter';b.fillStyle=saGrad(b,0,GY,0,GY+40,[[0,'rgba(255,240,180,.18)'],[1,'rgba(255,240,180,0)']]);b.fillRect(0,GY,W,40);b.restore();
 b.fillStyle='#3a2414';b.fillRect(0,GY,W,4);
 // 中景：近處竹子、竹籬、石燈籠
 for(let i=0;i<7;i++){const x=r()*W;stalk(m,x,16+r()*8,['#1d4a2a','#3d7a46','#123020'],-10);for(let k=0;k<4;k++)leaves(m,x+8,30+r()*(GY-180),'#24502c',7)}
 m.fillStyle='#4a321e';m.fillRect(0,GY-52,W,7);m.fillRect(0,GY-26,W,5);for(let x=6;x<W;x+=46){m.fillStyle='#3a2414';m.fillRect(x,GY-60,9,60);m.fillStyle='#6a4a2c';m.fillRect(x,GY-60,3,60);m.fillStyle='#2a1a0c';m.fillRect(x-1,GY-62,11,3)}m.fillStyle='#7a5a3a';m.fillRect(0,GY-52,W,2);
 for(const lx of[180,770]){m.fillStyle='#6a6a62';m.fillRect(lx-6,GY-74,12,74);m.fillRect(lx-18,GY-12,36,12);m.fillStyle='#8a8a80';m.fillRect(lx-16,GY-96,32,22);m.fillStyle='#ffd58a';m.fillRect(lx-9,GY-92,18,14);saGlow(m,lx,GY-85,50,'#ffd070',.45);m.fillStyle='#5a5a52';m.beginPath();m.moveTo(lx-26,GY-96);m.lineTo(lx,GY-114);m.lineTo(lx+26,GY-96);m.closePath();m.fill();m.fillStyle='#9a9a90';m.fillRect(lx-3,GY-120,6,6)}
}
// ---- 5 地下鐵月台：日光燈、磁磚牆、海報、列車（車窗裡有乘客）、月台地磚與導盲磚
function saSubway(b,m,S,r){
 b.fillStyle='#0a0c14';b.fillRect(0,0,W,GY);b.fillStyle=saGrad(b,0,0,0,96,[[0,'#06070c'],[1,'#1a1e2c']]);b.fillRect(0,0,W,96);
 for(let x=-20;x<W;x+=60){b.fillStyle='#22283a';b.fillRect(x,0,6,96)}
 b.fillStyle='#2e3650';b.fillRect(0,96,W,GY-96);
 b.strokeStyle='rgba(0,0,0,.28)';b.lineWidth=1;for(let y=104;y<GY;y+=14){b.beginPath();b.moveTo(0,y);b.lineTo(W,y);b.stroke()}for(let y=104,o=0;y<GY;y+=14,o^=1)for(let x=o*12;x<W;x+=24){b.beginPath();b.moveTo(x,y);b.lineTo(x,y+14);b.stroke()}
 b.fillStyle='rgba(255,255,255,.05)';for(let y=104;y<GY;y+=14)b.fillRect(0,y+1,W,2);
 b.fillStyle=saGrad(b,0,GY-120,0,GY,[[0,'rgba(0,0,0,0)'],[1,'rgba(10,8,4,.45)']]);b.fillRect(0,GY-120,W,120);
 for(const[x,c1,c2]of[[60,'#e63946','#ffd166'],[380,'#4361ee','#f1faee'],[820,'#2a9d8f','#e9c46a']]){b.fillStyle='#1a1e2c';b.fillRect(x-3,118,86,116);b.fillStyle=c1;b.fillRect(x,121,80,110);b.fillStyle=c2;b.beginPath();b.arc(x+40,160,22,0,6.3);b.fill();b.fillStyle='rgba(255,255,255,.8)';b.fillRect(x+10,198,60,5);b.fillRect(x+10,208,40,4);b.fillStyle='rgba(255,255,255,.12)';b.beginPath();b.moveTo(x,121);b.lineTo(x+30,121);b.lineTo(x,170);b.closePath();b.fill()}
 for(let x=40;x<W;x+=160){b.fillStyle='#fff8e0';b.fillRect(x,86,80,6);saGlow(b,x+40,92,90,'#fff4d0',.35);b.save();b.globalCompositeOperation='lighter';b.fillStyle=saGrad(b,0,92,0,300,[[0,'rgba(255,245,215,.18)'],[1,'rgba(255,245,215,0)']]);b.beginPath();b.moveTo(x,92);b.lineTo(x+80,92);b.lineTo(x+140,300);b.lineTo(x-60,300);b.closePath();b.fill();b.restore()}
 b.fillStyle='#e8ecf4';b.fillRect(W/2-96,112,192,36);b.fillStyle='#c1121f';b.fillRect(W/2-96,142,192,6);b.fillStyle='#1a2a4a';b.font='bold 20px sans-serif';b.textAlign='center';b.fillText('烈焰町　3番線',W/2,137);b.textAlign='left';
 // 地面：月台地磚＋導盲磚＋反光
 b.fillStyle=saGrad(b,0,GY,0,H,[[0,'#5a5e6a'],[.35,'#3a3d46'],[1,'#15161a']]);b.fillRect(0,GY,W,H-GY);
 b.fillStyle='#e0b020';b.fillRect(0,GY,W,10);b.fillStyle='rgba(0,0,0,.3)';for(let x=0;x<W;x+=6)b.fillRect(x,GY+1,2,8);b.fillStyle='rgba(255,255,255,.5)';b.fillRect(0,GY,W,1.2);
 b.strokeStyle='rgba(0,0,0,.35)';b.lineWidth=1;for(let i=-10;i<=10;i++){b.beginPath();b.moveTo(W/2+i*60,GY+10);b.lineTo(W/2+i*130,H);b.stroke()}for(let y=GY+26,k=16;y<H;y+=k,k*=1.3){b.beginPath();b.moveTo(0,y);b.lineTo(W,y);b.stroke()}
 b.save();b.globalCompositeOperation='lighter';for(let x=40;x<W;x+=160){b.fillStyle=saGrad(b,0,GY+10,0,GY+80,[[0,'rgba(255,245,215,.16)'],[1,'rgba(255,245,215,0)']]);b.fillRect(x+10,GY+10,60,70)}b.restore();
 saNoise(b,r,GY+10,H,.1,700);
 // 中景：停靠的列車、柱子、長椅
 const ty=GY-178;m.fillStyle=saGrad(m,0,ty,0,ty+150,[[0,'#7a8aa8'],[.12,'#4a5a7a'],[.85,'#38465e'],[1,'#222a3a']]);m.fillRect(0,ty,W,150);m.fillStyle='rgba(255,255,255,.35)';m.fillRect(0,ty+3,W,2);
 m.fillStyle='#ffd23d';m.fillRect(0,ty+104,W,9);m.fillStyle='#c1121f';m.fillRect(0,ty+113,W,4);m.fillStyle='#1e2636';m.fillRect(0,ty+120,W,30);
 for(let x=14;x<W;x+=132){const lit=r()<.8;m.fillStyle=lit?saGrad(m,0,ty+22,0,ty+72,[[0,'#fff6d8'],[1,'#e8d8a8']]):'#3a4a6a';m.fillRect(x,ty+22,84,50);
  if(lit)for(let p=0;p<1+r()*3;p++){const px=x+10+r()*64;m.fillStyle='rgba(40,40,60,.6)';m.beginPath();m.arc(px,ty+42,6,0,6.3);m.fill();m.fillRect(px-8,ty+48,16,24)}
  m.fillStyle='rgba(255,255,255,.3)';m.beginPath();m.moveTo(x,ty+22);m.lineTo(x+24,ty+22);m.lineTo(x,ty+50);m.closePath();m.fill();m.strokeStyle='#141a28';m.lineWidth=3;m.strokeRect(x,ty+22,84,50)}
 for(let x=104;x<W;x+=264){m.fillStyle='#2a3450';m.fillRect(x,ty+12,30,130);m.strokeStyle='#ffd23d';m.lineWidth=2;m.strokeRect(x,ty+12,30,130);m.fillStyle='rgba(255,246,216,.6)';m.fillRect(x+4,ty+24,9,40);m.fillRect(x+17,ty+24,9,40)}
 for(const px of[250,720]){m.fillStyle=saGrad(m,px-14,0,px+14,0,[[0,'#4a5268'],[.4,'#8a92a8'],[1,'#3a4058']]);m.fillRect(px-14,90,28,GY-90);m.fillStyle='#ffd23d';m.fillRect(px-14,GY-60,28,6);m.fillStyle='#1a1e2c';m.fillRect(px-18,90,36,10);m.fillRect(px-18,GY-8,36,8)}
 for(const bx of[110,560]){m.fillStyle='#8a3a2a';m.fillRect(bx,GY-30,90,8);m.fillStyle='#5a2418';m.fillRect(bx,GY-22,90,3);m.fillStyle='#2a2e3a';m.fillRect(bx+8,GY-22,5,22);m.fillRect(bx+77,GY-22,5,22)}
}
// ---- 6 天空神殿：體積雲、漂浮島、大理石柱廊、大理石地面
function saSky(b,m,S,r){
 b.fillStyle=saGrad(b,0,0,0,GY,[[0,'#1a3a78'],[.45,'#4a86c8'],[.85,'#a8d4f4'],[1,'#e8f4ff']]);b.fillRect(0,0,W,GY);
 saGlow(b,760,90,260,'#fff6d0',.45);b.fillStyle='#fffbe8';b.beginPath();b.arc(760,90,34,0,6.3);b.fill();
 b.save();b.globalCompositeOperation='lighter';for(let i=0;i<7;i++){const a=.35+i*.18;b.fillStyle='rgba(255,250,220,.05)';b.beginPath();b.moveTo(760,90);b.lineTo(760+Math.cos(a)*900,90+Math.sin(a)*900);b.lineTo(760+Math.cos(a+.06)*900,90+Math.sin(a+.06)*900);b.closePath();b.fill()}b.restore();
 const vcloud=(x,y,w,h,k)=>{for(let i=0;i<9;i++){const cx=x+(r()-.5)*w*.9,cy=y+(r()-.4)*h*.4,rr=h*(.35+r()*.4);const g=b.createRadialGradient(cx-rr*.3,cy-rr*.45,rr*.1,cx,cy,rr);g.addColorStop(0,'#ffffff');g.addColorStop(.6,saMix('#eef4ff','#a8c0e0',k));g.addColorStop(1,saMix('#c8d8f0','#7a98c8',k));b.fillStyle=g;b.beginPath();b.arc(cx,cy,rr,0,6.3);b.fill()}};
 for(let i=0;i<5;i++)vcloud(r()*W,150+r()*90,200+r()*160,50+r()*30,.6);
 b.fillStyle='rgba(232,244,255,.35)';b.fillRect(0,0,W,GY);
 for(let i=0;i<3;i++){const x=120+i*320+r()*60,y=190+r()*60,w=110+r()*60;b.fillStyle=saGrad(b,0,y,0,y+80,[[0,'#8a7a6a'],[1,'#4a4058']]);b.beginPath();b.moveTo(x-w/2,y);b.lineTo(x+w/2,y);b.lineTo(x+w*.2,y+70);b.lineTo(x,y+86);b.lineTo(x-w*.25,y+56);b.closePath();b.fill();
  b.fillStyle='#6aa84a';b.fillRect(x-w/2-2,y-4,w+4,8);b.fillStyle='#8ac86a';b.fillRect(x-w/2,y-4,w,3);
  b.fillStyle='rgba(220,240,255,.8)';b.fillRect(x+w*.3,y+4,3,60);b.fillStyle='rgba(220,240,255,.3)';b.fillRect(x+w*.3-2,y+4,7,70);
  for(let k=0;k<3;k++){const cx=x-w/2+14+k*(w-36)/2;b.fillStyle='#f4f6fb';b.fillRect(cx,y-46,8,42);b.fillStyle='#c8d0e0';b.fillRect(cx+5,y-46,3,42)}b.fillStyle='#e8eef8';b.fillRect(x-w/2+8,y-54,w-16,8)}
 for(let i=0;i<6;i++)vcloud(r()*W,GY-50+r()*30,260+r()*160,50,.35);
 // 地面：大理石地磚（紋路與倒影光）
 b.fillStyle=saGrad(b,0,GY,0,H,[[0,'#f0e8dc'],[.3,'#d8ccb8'],[1,'#8a7a64']]);b.fillRect(0,GY,W,H-GY);
 b.strokeStyle='rgba(120,100,80,.35)';b.lineWidth=1;for(let i=-12;i<=12;i++){b.beginPath();b.moveTo(W/2+i*55,GY);b.lineTo(W/2+i*150,H);b.stroke()}for(let y=GY+14,k=14;y<H;y+=k,k*=1.3){b.beginPath();b.moveTo(0,y);b.lineTo(W,y);b.stroke()}
 b.strokeStyle='rgba(150,140,130,.35)';b.lineWidth=.8;for(let i=0;i<24;i++){let x=r()*W,y=GY+r()*90;b.beginPath();b.moveTo(x,y);for(let k=0;k<4;k++){x+=10+r()*20;y+=(r()-.5)*6;b.lineTo(x,y)}b.stroke()}
 b.save();b.globalCompositeOperation='lighter';b.fillStyle=saGrad(b,0,GY,0,GY+70,[[0,'rgba(255,255,255,.3)'],[1,'rgba(255,255,255,0)']]);b.fillRect(0,GY,W,70);b.restore();
 b.fillStyle='#c8b8a0';b.fillRect(0,GY,W,4);b.fillStyle='#fffaf0';b.fillRect(0,GY,W,1.5);
 // 中景：大理石柱廊（有凹槽、柱頭、柱座、明暗）
 m.fillStyle=saGrad(m,0,GY-196,0,GY-176,[[0,'#f8f4ec'],[1,'#c8c0b4']]);m.fillRect(0,GY-196,W,20);m.fillStyle='rgba(120,110,100,.4)';m.fillRect(0,GY-178,W,3);
 for(let x=40;x<W;x+=150){m.fillStyle=saGrad(m,x,0,x+30,0,[[0,'#d8d4cc'],[.35,'#fbfaf6'],[.7,'#e4e0d8'],[1,'#a8a49c']]);m.fillRect(x,GY-176,30,166);m.fillStyle='rgba(120,110,100,.25)';for(let s=4;s<30;s+=6)m.fillRect(x+s,GY-176,1.5,166);
  m.fillStyle='#ece8e0';m.fillRect(x-8,GY-180,46,8);m.fillRect(x-6,GY-14,42,14);m.fillStyle='rgba(120,110,100,.45)';m.fillRect(x-8,GY-173,46,2);m.fillRect(x-6,GY-14,42,2)}
}
function saPaint(k,b,m,S,r){[saNight,saHarbor,saSnow,saVolcano,saBamboo,saSubway,saSky][k](b,m,S,r)}
// ===== 場景動態（每幀畫，只影響畫面；用 G.frame 計時）：雨滴漣漪、海面閃光與海鷗、極光流動、火山口脈動與煙、竹林光束、日光燈閃爍、飄雲 =====
// 畫在遠景之上、中景之下；遠景的東西跟著遠景視差（偏移 l*.35）
function saSprite(w,h,fn){const c=document.createElement('canvas'),rs=RS||1;c.width=Math.ceil(w*rs);c.height=Math.ceil(h*rs);const b=c.getContext('2d');b.scale(rs,rs);fn(b);return c}
function bgAnim(l){
 if(!ART||QM===3||!bg)return;const s=G.stage,t=G.frame,o=l*.35;ctx.save();
 if(s===0){ctx.strokeStyle='rgba(255,170,210,.3)';ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<12;i++){const c=Math.floor((t+i*11)/36),ph=((t+i*11)%36)/36,x=(i*211+c*97)%W,y=GY+12+((i*37+c*31)%84),r=2+ph*(10+y*.0)*1.4;ctx.moveTo(x+r,y);ctx.ellipse(x,y,r,r*.24,0,0,6.3)}ctx.stroke()}
 else if(s===1){ctx.translate(o,0);ctx.globalCompositeOperation='lighter';for(let i=0;i<40;i++){const x=(i*137+t*(.15+i%3*.12))%W,y=322+((i*47)%118),a=.2+.2*Math.sin(t*.11+i*1.7);ctx.fillStyle='rgba(255,'+(170+i%4*20)+',120,'+a.toFixed(2)+')';ctx.fillRect(x,y,5+i%4*4*(y-300)/100,1.2)}
  ctx.globalCompositeOperation='source-over';ctx.strokeStyle='#2a1230';ctx.lineWidth=1.6;ctx.lineCap='round';ctx.beginPath();for(let i=0;i<3;i++){const x=(t*.45+i*330)%(W+120)-60,y=110+i*34+Math.sin(t*.04+i)*8,f=Math.sin(t*.22+i*2)*4;ctx.moveTo(x-8,y-f);ctx.quadraticCurveTo(x-4,y-3-f*.3,x,y);ctx.quadraticCurveTo(x+4,y-3-f*.3,x+8,y-f)}ctx.stroke()}
 else if(s===2){if(!bg.aur)bg.aur=saSprite(W,180,b=>{b.globalCompositeOperation='lighter';for(let x=0;x<W;x+=3){const y=110+Math.sin(x*.011)*34+Math.sin(x*.031)*10,h=70+30*Math.sin(x*.04);b.fillStyle=saGrad(b,0,y-h,0,y+6,[[0,'rgba(140,90,255,0)'],[.65,'rgba(80,255,190,.12)'],[1,'rgba(80,255,190,0)']]);b.fillRect(x,y-h,3,h+6)}});
  ctx.translate(o,0);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55+.45*Math.sin(t*.025);ctx.drawImage(bg.aur,Math.sin(t*.008)*30-15,40,W+30,180)}
 else if(s===3){ctx.translate(o,0);ctx.globalCompositeOperation='lighter';const a=.22+.14*Math.sin(t*.07)+.06*Math.sin(t*.23),g=ctx.createRadialGradient(640,172,4,640,172,150);g.addColorStop(0,'rgba(255,190,90,'+a.toFixed(3)+')');g.addColorStop(1,'rgba(255,90,20,0)');ctx.fillStyle=g;ctx.fillRect(490,22,300,300);
  ctx.globalCompositeOperation='source-over';for(let i=0;i<6;i++){const k=((t*.35+i*37)%220)/220,x=640+Math.sin(i*2.1+t*.01)*14+k*60*(i%2?1:-.6),y=164-k*170,r=10+k*36;ctx.fillStyle='rgba(40,16,14,'+(.42*(1-k)).toFixed(3)+')';ctx.beginPath();ctx.arc(x,y,r,0,6.3);ctx.fill()}}
 else if(s===4){ctx.translate(o,0);ctx.globalCompositeOperation='lighter';for(let i=0;i<2;i++){const x=260+i*380,a=.05+.04*Math.sin(t*.03+i*2);ctx.fillStyle='rgba(240,255,200,'+a.toFixed(3)+')';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+50,0);ctx.lineTo(x+210,GY);ctx.lineTo(x+160,GY);ctx.closePath();ctx.fill()}}
 else if(s===5){const off=(t%173<5)||((t>>2)%61===0);if(off){ctx.translate(o,0);ctx.fillStyle='rgba(8,10,18,.85)';ctx.fillRect(360,86,80,6);ctx.fillStyle='rgba(8,10,18,.25)';ctx.beginPath();ctx.moveTo(360,92);ctx.lineTo(440,92);ctx.lineTo(500,300);ctx.lineTo(300,300);ctx.closePath();ctx.fill()}}
 else if(s===6){if(!bg.cl)bg.cl=saSprite(260,90,b=>{for(let i=0;i<9;i++){const cx=40+i*22+Math.sin(i*3)*10,cy=52+Math.cos(i*2)*10,rr=22+(i%3)*9,g=b.createRadialGradient(cx-rr*.3,cy-rr*.45,rr*.1,cx,cy,rr);g.addColorStop(0,'#ffffff');g.addColorStop(.6,'#eef4ff');g.addColorStop(1,'rgba(200,216,240,0)');b.fillStyle=g;b.beginPath();b.arc(cx,cy,rr,0,6.3);b.fill()}});
  ctx.translate(o,0);ctx.globalAlpha=.8;for(let i=0;i<3;i++){const x=(t*(.12+i*.05)+i*420)%(W+300)-260,y=110+i*55;ctx.drawImage(bg.cl,x,y,260*(1-i*.15),90*(1-i*.15))}}
 ctx.restore()}
