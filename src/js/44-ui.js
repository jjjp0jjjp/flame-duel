// ===== 選單畫風：VS 對峙展示、模式線條圖示（只影響選單外觀） =====
// ---- VS 對峙：左右兩塊角色色的斜切面板，P1 面向右、P2 面向左，中間 VS 徽章；正在選的一方有金色外框
// 角色先畫在主畫布（選單開著時被蓋住）再複製過來；點左半邊／右半邊切換正在選 P1 或 P2
function vsDraw(){const c=$('vsc');if(!c||!c.offsetWidth||PVF%2)return; // 每兩格畫一次，省電
 const g=c.getContext('2d'),Wc=c.width,Hc=c.height,k=Wc/640,t=performance.now()/1000;
 const hv=selUI.hv>=0?selUI.hv:-1,ids=[PT===0&&hv>=0?hv:sel[0],PT===1&&hv>=0?hv:sel[1]];
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#07070f';g.fillRect(0,0,Wc,Hc);
 const poly=s=>{g.beginPath();if(!s){g.moveTo(0,0);g.lineTo(Wc*.545,0);g.lineTo(Wc*.455,Hc);g.lineTo(0,Hc)}else{g.moveTo(Wc*.555,0);g.lineTo(Wc,0);g.lineTo(Wc,Hc);g.lineTo(Wc*.465,Hc)}g.closePath()};
 ids.forEach((id,s)=>{const ch=CH[id];g.save();poly(s);g.clip();
  const gr=g.createLinearGradient(s?Wc:0,0,Wc*.5,Hc);gr.addColorStop(0,shade(ch.col,.05));gr.addColorStop(.5,shade(ch.col,-.62));gr.addColorStop(1,'#05050c');g.fillStyle=gr;g.fillRect(0,0,Wc,Hc);
  // 背景速度線與網點光
  g.globalAlpha=.13;g.strokeStyle='#ffffff';g.lineWidth=2*k;for(let i=0;i<12;i++){const y=((i*53+t*70*(s?1:-1))%Hc+Hc)%Hc,x0=s?Wc*.5:0;g.beginPath();g.moveTo(x0,y);g.lineTo(x0+Wc*.5,y-Hc*.18);g.stroke()}
  g.globalAlpha=.5;const rg=g.createRadialGradient(s?Wc*.78:Wc*.22,Hc*.42,4,s?Wc*.78:Wc*.22,Hc*.42,Hc*.8);rg.addColorStop(0,ch.col2+'aa');rg.addColorStop(1,ch.col2+'00');g.fillStyle=rg;g.fillRect(0,0,Wc,Hc);g.globalAlpha=1;
  // 角色（上半身放大）
  const sc=2.05*k,pw=Math.round(300*k),ph=Hc,pose=(PVF+s*180)%360<180?'intro':'win';
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,pw,ph);portrait(ch,pose,pw/2,ph+Math.round(88*k),sc,s?-1:1,s);ctx.restore();
  g.drawImage(cv,0,0,pw,ph,s?Wc-pw-Wc*.04:Wc*.04,0,pw,ph);
  // 底部漸暗＋名字
  const bg=g.createLinearGradient(0,Hc*.55,0,Hc);bg.addColorStop(0,'#05050c00');bg.addColorStop(1,'#05050ce6');g.fillStyle=bg;g.fillRect(0,Hc*.55,Wc,Hc*.45);g.restore();
  g.save();g.textAlign=s?'right':'left';const x=s?Wc-16*k:16*k;g.lineJoin='round';
  g.font='italic 900 '+Math.round(40*k)+'px '+FONT;g.lineWidth=7*k;g.strokeStyle='#0a0408';g.strokeText(ch.n,x,Hc-32*k);
  const tg=g.createLinearGradient(0,Hc-70*k,0,Hc-30*k);tg.addColorStop(0,'#ffffff');tg.addColorStop(1,shade(ch.col,.35));g.fillStyle=tg;g.fillText(ch.n,x,Hc-32*k);
  g.font='bold '+Math.round(13*k)+'px '+FONT;g.fillStyle='#e8e6ff';g.fillText(ch.ds,x,Hc-12*k);
  // P1／P2 標籤
  const lb=s?(PT===1||selUI.p2?'P2／CPU':'P2'):'P1',bw=g.measureText(lb).width+16*k,bx=s?Wc-12*k-bw:12*k;g.fillStyle=s?'#3a7dff':'#ff5a4d';g.beginPath();g.moveTo(bx+6*k,10*k);g.lineTo(bx+bw+6*k,10*k);g.lineTo(bx+bw,30*k);g.lineTo(bx,30*k);g.closePath();g.fill();
  g.fillStyle='#fff';g.textAlign='center';g.font='italic 900 '+Math.round(13*k)+'px '+FONT;g.fillText(lb,bx+bw/2+3*k,25*k);g.restore();
  // 正在選的一方：金色外框脈動
  if(PT===s){g.save();poly(s);g.strokeStyle='#ffd21a';g.globalAlpha=.55+.45*Math.sin(t*5);g.lineWidth=4*k;g.stroke();g.restore()}});
 // 中間斜線與 VS 徽章
 g.save();g.strokeStyle='#d9a640';g.lineWidth=3*k;g.beginPath();g.moveTo(Wc*.55,0);g.lineTo(Wc*.46,Hc);g.stroke();
 const cx=Wc*.505,cy=Hc*.5,pu=1+.04*Math.sin(t*3);g.translate(cx,cy);g.scale(pu,pu);g.transform(1,0,-.18,1,0,0);
 const rg=g.createRadialGradient(0,0,4,0,0,70*k);rg.addColorStop(0,'#ffcf5aaa');rg.addColorStop(1,'#ff6a1a00');g.fillStyle=rg;g.fillRect(-80*k,-80*k,160*k,160*k);
 g.font='italic 900 '+Math.round(66*k)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=12*k;g.strokeStyle='#120400';g.strokeText('VS',0,0);g.lineWidth=5*k;g.strokeStyle='#fff3d0';g.strokeText('VS',0,0);
 const vg=g.createLinearGradient(0,-30*k,0,30*k);vg.addColorStop(0,'#fffbe0');vg.addColorStop(.45,'#ffd21a');vg.addColorStop(.75,'#ff8a1a');vg.addColorStop(1,'#c0200a');g.fillStyle=vg;g.fillText('VS',0,0);g.restore()}
// ---- 模式圖示：統一的金色線條圖示（取代表情符號）
const MIC={
 b1:'<path d="M7 13v-3a2 2 0 0 1 4 0v-1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v6a7 7 0 0 1-7 7h-1a6 6 0 0 1-6-6v-2a2 2 0 0 1 2-2z"/><path d="M7 13h4"/>',
 b7:'<path d="M8 4h12v5a6 6 0 0 1-12 0z"/><path d="M8 6H5a3 3 0 0 0 3 5M20 6h3a3 3 0 0 1-3 5M14 15v4M10 23h8l-1-4h-6z"/>',
 b8:'<circle cx="7" cy="10" r="2.6"/><circle cx="14" cy="8" r="3"/><circle cx="21" cy="10" r="2.6"/><path d="M2.5 20a4.5 4.5 0 0 1 9 0M8.5 20a5.5 5.5 0 0 1 11 0M16.5 20a4.5 4.5 0 0 1 9 0"/>',
 b9:'<path d="M14 3c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-6 1-10z"/><path d="M14 22a2.5 2.5 0 0 1-2.5-2.5c0-1.5 2.5-3.5 2.5-3.5s2.5 2 2.5 3.5A2.5 2.5 0 0 1 14 22z"/>',
 b10:'<rect x="4" y="6" width="20" height="17" rx="2"/><path d="M4 11h20M9 3v5M19 3v5M14 13.5l1.4 2.8 3 .4-2.2 2.1.5 3-2.7-1.4-2.7 1.4.5-3-2.2-2.1 3-.4z"/>',
 b11:'<path d="M10 24l1-6h6l1 6M11 18l1-5h4l1 5M12 13l2-8 2 8M8 24h12"/>',
 b12:'<path d="M5 6l4 5 5-7 5 7 4-5-2 13H7z"/><path d="M7 22h14"/><circle cx="11" cy="14" r="1.2"/><circle cx="17" cy="14" r="1.2"/>',
 b13:'<path d="M5 10h15l-4-4M23 18H8l4 4"/>',
 b2:'<circle cx="9" cy="9" r="3.2"/><circle cx="19" cy="9" r="3.2"/><path d="M3 22a6 6 0 0 1 12 0M13 22a6 6 0 0 1 12 0"/>',
 b4:'<circle cx="14" cy="14" r="10"/><path d="M4 14h20M14 4c3 3 4 6.5 4 10s-1 7-4 10c-3-3-4-6.5-4-10s1-7 4-10z"/>',
 b14:'<path d="M14 2c1.5 4.5 7 6.5 7 13a7 7 0 0 1-14 0c0-3.5 2.5-4.5 2.5-8C11.5 8 13 9.5 13 12c1.5-2.5 1.5-6 1-10z"/><path d="M10 25h8M14 22v3"/>',
 b3:'<circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="5.5"/><circle cx="14" cy="14" r="1.5"/><path d="M14 1v5M14 22v5M1 14h5M22 14h5"/>',
 b5:'<path d="M4 6c4-1.5 7-1 10 1v16c-3-2-6-2.5-10-1zM24 6c-4-1.5-7-1-10 1v16c3-2 6-2.5 10-1z"/>',
 b6:'<rect x="3" y="6" width="22" height="16" rx="2"/><path d="M12 10.5v7l6-3.5z"/>',
 rnd:'<rect x="5" y="5" width="18" height="18" rx="4"/><circle cx="10" cy="10" r="1.3"/><circle cx="18" cy="18" r="1.3"/><circle cx="14" cy="14" r="1.3"/>',
 bset:'<circle cx="14" cy="14" r="4"/><path d="M14 3v4M14 21v4M3 14h4M21 14h4M6.2 6.2l2.8 2.8M19 19l2.8 2.8M6.2 21.8L9 19M19 9l2.8-2.8"/>',
 bach:'<path d="M8 4h12v5a6 6 0 0 1-12 0z"/><path d="M14 15v4M10 23h8l-1-4h-6z"/>'};
const micSvg=k=>'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+MIC[k]+'</svg>';
function uiArt(){
 for(const k in MIC){const b=$(k);if(!b)continue;const i=b.querySelector('i');if(i)i.innerHTML=micSvg(k);else if(!b.querySelector('svg')){b.innerHTML=micSvg(k)+'<span>'+b.textContent.replace(/^[^一-鿿A-Za-z0-9]+/,'').trim()+'</span>';b.classList.add('ib')}}
 const c=$('vsc');if(c)c.onclick=e=>{const r=c.getBoundingClientRect();PT=(e.clientX-r.left)/r.width<.5?0:1;selUI.p2=1;snd(600,.05,'triangle',.04);lab()};
 // 背景：漂浮火星（一次產生幾十顆，CSS 動畫往上飄；減少閃光或系統設定減少動態時不動）
 const fx=$('mfx');if(fx&&!fx.children.length)for(let i=0;i<34;i++){const s=document.createElement('i');const z=Math.random();s.style.cssText='left:'+(Math.random()*100).toFixed(1)+'%;animation-delay:-'+(Math.random()*14).toFixed(1)+'s;animation-duration:'+(9+Math.random()*9).toFixed(1)+'s;width:'+(2+z*4).toFixed(1)+'px;height:'+(2+z*4).toFixed(1)+'px;opacity:'+(.35+z*.5).toFixed(2);fx.appendChild(s)}}
uiArt();
