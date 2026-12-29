// ===== 角色高畫質合成（只影響畫面）：手繪筆觸紋理＋場景光源的彩色輪廓光 =====
// 參考 3D 卡通渲染的打光：角色先畫到離屏畫布，只在角色身上疊一層斜向筆觸（像手繪上色的質感），
// 再用「剪影減去往背光方向位移的剪影」做出靠光源那側的一道彩色輪廓光（顏色＝場景燈光色），最後合成回主畫面。
// 只在高畫質＋街機畫風時啟用；殘影、倒影、投影等染色的繪製不經過這裡。
let CL=null;
const LIGHTX=[740,700,220,640,480,480,760]; // 各場景主光源的水平位置（與地面投影一致）
// a：角色層（原解析度）；b：輪廓光層（半解析度，光帶本來就柔和，省四分之三的像素運算）
function clLayer(){const w=cv.width,h=cv.height;if(!CL||CL.a.width!==w||CL.a.height!==h){const mk=(cw,ch)=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;return c};CL={a:mk(w,h),b:mk(Math.ceil(w/2),Math.ceil(h/2)),tex:null};CL.ax=CL.a.getContext('2d');CL.bx=CL.b.getContext('2d')}return CL}
// 筆觸紋理：亮暗交錯的短斜線，四邊無縫可平鋪
function brushTex(){const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;g.lineCap='round';
 for(let i=0;i<340;i++){const x=r()*192,y=r()*192,l=6+r()*18,lw=.8+r()*2.2,lt=r()<.45;g.strokeStyle=lt?'rgba(255,248,235,'+(.04+r()*.06).toFixed(3)+')':'rgba(20,8,30,'+(.04+r()*.07).toFixed(3)+')';g.lineWidth=lw;g.beginPath();
  for(const ox of[-192,0,192])for(const oy of[-192,0,192]){g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+l*.45,y+oy-l*.5,x+ox+l*.9,y+oy-l*.55)}g.stroke()}
 return c}
// GFXA：自動畫質判斷畫面太忙時先關掉這一層（不必馬上降解析度）；CALM_GFX：測試用開關
let CALM_GFX=0,GFXA=1;
const gfxOn=()=>ART&&qHigh()&&!NOFX&&!CALM_GFX&&(GFXA||QM===1);
function drawFX(f){
 if(!gfxOn()||f.tint){drawF(f);return}
 const L=clLayer(),M=ctx.getTransform(),big=f.st==='atk'||f.st==='ko'||f.st==='down'||f.st==='win'||ch2(f),RX=big?200:140,RT=big?310:265,P=[[f.x-RX,f.y-RT],[f.x+RX,f.y-RT],[f.x-RX,f.y+24],[f.x+RX,f.y+24]].map(([x,y])=>[M.a*x+M.c*y+M.e,M.b*x+M.d*y+M.f]),xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);
 const x0=Math.max(0,Math.floor(Math.min(...xs))),y0=Math.max(0,Math.floor(Math.min(...ys))),x1=Math.min(cv.width,Math.ceil(Math.max(...xs))),y1=Math.min(cv.height,Math.ceil(Math.max(...ys))),w=x1-x0,h=y1-y0;
 if(w<=0||h<=0){drawF(f);return}
 const A=L.ax,B=L.bx;A.setTransform(1,0,0,1,0,0);A.globalAlpha=1;A.globalCompositeOperation='source-over';A.clearRect(x0,y0,w,h);A.setTransform(M);
 const main=ctx;ctx=A;try{drawF(f)}finally{ctx=main}
 A.setTransform(1,0,0,1,0,0);A.globalAlpha=1;A.globalCompositeOperation='source-atop';
 if(f.flash>0){const ag=hitAge(f);if(ag>2&&ag<10){A.fillStyle='rgba(255,248,236,'+(.55*(1-(ag-3)/7)).toFixed(3)+')';A.fillRect(x0,y0,w,h)}} // 閃白退場（46-vfx.js）
 // 筆觸紋理（跟著鏡頭縮放，角色移動時紋理不會在身上滑動太明顯：以角色位置為原點）
 if(!L.tex)L.tex=A.createPattern(brushTex(),'repeat');const sc=Math.hypot(M.a,M.b);
 A.save();A.translate(M.a*f.x+M.e,M.d*f.y+M.f);A.scale(sc*.55,sc*.55);A.fillStyle=L.tex;A.fillRect((x0-(M.a*f.x+M.e))/(sc*.55),(y0-(M.d*f.y+M.f))/(sc*.55),w/(sc*.55),h/(sc*.55));A.restore();
 A.globalCompositeOperation='source-over';
 // 輪廓光：方向＝從角色指向場景光源（偏上方），剪影減去往反方向位移的剪影
 const S=STG[G.stage]||STG[0],lx=LIGHTX[G.stage]!=null?LIGHTX[G.stage]:480;let vx=lx-f.x,vy=-320;const vl=Math.hypot(vx,vy);vx/=vl;vy/=vl;
 // 光帶在黑色外框內側：剪影往背光方向移 a 減去移 b，再只留在原剪影內
 const a1=2.3*sc/2,b1=5.6*sc/2,hx=x0/2,hy=y0/2,hw=Math.ceil(w/2)+1,hh=Math.ceil(h/2)+1;
 B.setTransform(1,0,0,1,0,0);B.globalAlpha=1;B.globalCompositeOperation='source-over';B.clearRect(hx-1,hy-1,hw+2,hh+2);B.drawImage(L.a,x0,y0,w,h,hx-vx*a1,hy-vy*a1,w/2,h/2);
 B.globalCompositeOperation='destination-out';B.drawImage(L.a,x0,y0,w,h,hx-vx*b1,hy-vy*b1,w/2,h/2);
 B.globalCompositeOperation='destination-in';B.drawImage(L.a,x0,y0,w,h,hx,hy,w/2,h/2);
 B.globalCompositeOperation='source-in';B.fillStyle=S.l;B.fillRect(hx-1,hy-1,hw+2,hh+2);B.globalCompositeOperation='source-over';
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(L.a,x0,y0,w,h,x0,y0,w,h);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.75;ctx.drawImage(L.b,hx,hy,w/2,h/2,x0,y0,w,h);ctx.restore()}
// 有大型武器或長髮擺動的角色，範圍要大一點
const ch2=f=>{const li=chi(f.ch);return li===7||li===12||li===15||li===17||f.ch.boss}
