// ===== 3D 角色（試做：烈）=====
// 模型：tools/model/build_lie.py 用 Blender 腳本建模、綁骨、匯出（48b-m3d0.js 是它產生的 base64）。
// drawF 算完 2D 關節（髖高、肩高、前傾、手腳目標）後，開了 3D 就改呼叫 m3Draw：用 3D 兩段 IK 把骨架擺到同樣的手腳位置，
// 在 WebGL 畫布上畫卡通明暗（亮／底／暗／深暗＋背光輪廓光）與背面外擴描邊，再貼回目前的 2D 畫布。
// 投影直接用 ctx 當下的變換矩陣：鏡頭縮放與旋轉、KO 傾倒、擠壓伸展、倒影翻轉都和 2D 一樣。
// 座標：模型 X＝面向前方、Y＝上、Z＝朝鏡頭；模型高度＝遊戲高度＋5（綁定姿勢的骨盆在 57，遊戲裡的髖在 52）。
var M3D=0;try{M3D=+(localStorage.getItem('fd_3d')||0)?1:0}catch(e){} // 用 var：載入途中畫頭像時就會讀到（那時還是 undefined）
const M3S={ok:-1};
// 模型材質 → 2D 調色盤欄位：換色服裝、受擊閃白、殘影染色都跟著 2D 走
const M3PAL={skin:'skin',face:'skin',earm:'skin',bang:'hair',top:'top',pants:'th',wrap:'fa',glove:'hand',white:'hb',shoe:'shoe',belt:'belt',knot:'belt',hair:'hair',lapel:'top2'};
// 朝鏡頭轉的角度（弧度）：骨盆、胸、頭。胸轉 34° 時遠側肩在前、近側肩在後，和 2D 的前手肩 +7、後手肩 −9 一致；
// 頭只轉 24°（接近側臉、看著對手，同 2D 只看得到近側的眼睛；五官是照這個角度投影的，要和 build_lie.py 的 TH 一起改），
// 所以：前手（領先、出拳那隻）＝遠側手臂，後手＝近側；前腳＝近側（2D 也是前腳蓋在身體上）
const M3Y={p:.2,c:.62,h:.42};
const m3T=(A,p)=>[A[0]*p[0]+A[1]*p[1]+A[2]*p[2]+A[3],A[4]*p[0]+A[5]*p[1]+A[6]*p[2]+A[7],A[8]*p[0]+A[9]*p[1]+A[10]*p[2]+A[11]];
const m3Sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
// 3×4 仿射矩陣（列優先）：A∘B＝先 B 再 A
function m3Mul(A,B){const o=new Array(12);for(let i=0;i<3;i++){const a0=A[i*4],a1=A[i*4+1],a2=A[i*4+2];
 o[i*4]=a0*B[0]+a1*B[4]+a2*B[8];o[i*4+1]=a0*B[1]+a1*B[5]+a2*B[9];o[i*4+2]=a0*B[2]+a1*B[6]+a2*B[10];o[i*4+3]=a0*B[3]+a1*B[7]+a2*B[11]+A[i*4+3]}return o}
// 骨頭座標系：原點 o、X 軸沿 x、Z 軸盡量對齊 h（手肘／膝蓋的彎曲方向），X 方向拉長 s 倍
function m3Fr(o,x,h,s){let l=Math.hypot(x[0],x[1],x[2])||1;const X=[x[0]/l,x[1]/l,x[2]/l];
 let k=h[0]*X[0]+h[1]*X[1]+h[2]*X[2],Z=[h[0]-X[0]*k,h[1]-X[1]*k,h[2]-X[2]*k];l=Math.hypot(Z[0],Z[1],Z[2]);
 if(l<1e-5){Z=Math.abs(X[2])<.9?[0,0,1]:[1,0,0];k=Z[0]*X[0]+Z[1]*X[1]+Z[2]*X[2];Z=[Z[0]-X[0]*k,Z[1]-X[1]*k,Z[2]-X[2]*k];l=Math.hypot(Z[0],Z[1],Z[2])}
 Z=[Z[0]/l,Z[1]/l,Z[2]/l];const Y=[Z[1]*X[2]-Z[2]*X[1],Z[2]*X[0]-Z[0]*X[2],Z[0]*X[1]-Z[1]*X[0]];
 return[X[0]*s,Y[0],Z[0],o[0],X[1]*s,Y[1],Z[1],o[1],X[2]*s,Y[2],Z[2],o[2]]}
function m3Inv(F){const o=[F[3],F[7],F[11]],r=[F[0],F[4],F[8],F[1],F[5],F[9],F[2],F[6],F[10]];
 return[r[0],r[1],r[2],-(r[0]*o[0]+r[1]*o[1]+r[2]*o[2]),r[3],r[4],r[5],-(r[3]*o[0]+r[4]*o[1]+r[5]*o[2]),r[6],r[7],r[8],-(r[6]*o[0]+r[7]*o[1]+r[8]*o[2])]}
// 軀幹：繞骨頭頭端旋轉（先朝鏡頭轉 yaw，再在畫面平面前傾 lean），頭端移到 P
function m3RT(lean,yaw,P,h){const cz=Math.cos(lean),sz=-Math.sin(lean),cy=Math.cos(yaw),sy=-Math.sin(yaw),
 R=[cz*cy,-sz,cz*sy,sz*cy,cz,sz*sy,-sy,0,cy];
 return[R[0],R[1],R[2],P[0]-(R[0]*h[0]+R[1]*h[1]+R[2]*h[2]),R[3],R[4],R[5],P[1]-(R[3]*h[0]+R[4]*h[1]+R[5]*h[2]),R[6],R[7],R[8],P[2]-(R[6]*h[0]+R[7]*h[1]+R[8]*h[2])]}
// 兩段 IK：肩 S → 目標 T，hint＝手肘／膝蓋要彎向的方向；伸不到時兩段一起拉長（和 2D 一樣）
function m3IK(S,T,l1,l2,hint){const dx=T[0]-S[0],dy=T[1]-S[1],dz=T[2]-S[2],dd=Math.hypot(dx,dy,dz)||1e-4,u=[dx/dd,dy/dd,dz/dd];
 const k=hint[0]*u[0]+hint[1]*u[1]+hint[2]*u[2];let p=[hint[0]-u[0]*k,hint[1]-u[1]*k,hint[2]-u[2]*k],pl=Math.hypot(p[0],p[1],p[2]);
 if(pl<1e-4){p=Math.abs(u[1])<.9?[0,1,0]:[1,0,0];const k2=p[0]*u[0]+p[1]*u[1]+p[2]*u[2];p=[p[0]-u[0]*k2,p[1]-u[1]*k2,p[2]-u[2]*k2];pl=Math.hypot(p[0],p[1],p[2])}
 p=[p[0]/pl,p[1]/pl,p[2]/pl];
 if(dd>=l1+l2-.01){const s=dd/(l1+l2),a=l1*s;return[[S[0]+u[0]*a,S[1]+u[1]*a,S[2]+u[2]*a],s,p]}
 const a=(l1*l1-l2*l2+dd*dd)/(2*dd),h=Math.sqrt(Math.max(0,l1*l1-a*a));
 return[[S[0]+u[0]*a+p[0]*h,S[1]+u[1]*a+p[1]*h,S[2]+u[2]*a+p[2]*h],1,p]}
// 頂點：線性混合蒙皮；材質碼 255＝身體（顏色由片段著色器依部位決定）；骨頭 17＝帶尾（已經是模型座標）
const M3VS='attribute vec3 aP;attribute vec3 aN;attribute float aM;attribute vec4 aJ;attribute vec4 aW;attribute vec4 aD0;attribute vec4 aD1;attribute float aCr;'+
 'uniform mat4 uB[17];uniform mat4 uP;uniform vec4 uC[40];uniform mediump float uOL;'+
 'varying vec3 vN;varying vec3 vC;varying float vF;varying float vK;varying vec4 vD0;varying vec4 vD1;varying float vCr;'+
 'void main(){mat4 S;vK=0.;'+
 'if(aJ.x>16.5)S=mat4(1.);'+
 'else{S=uB[int(aJ.x)]*aW.x+uB[int(aJ.y)]*aW.y+uB[int(aJ.z)]*aW.z+uB[int(aJ.w)]*aW.w;'+
 'vK=(aJ.x>13.5?aW.x:0.)+(aJ.y>13.5?aW.y:0.)+(aJ.z>13.5?aW.z:0.)+(aJ.w>13.5?aW.w:0.);}'+ // vK：遠側那條腿（骨頭 14～16）壓暗，同 2D 的後腳
 'vec4 p=S*vec4(aP*.03125,1.);vec3 n=normalize(mat3(S)*aN);'+
 'vec4 m=aM>254.5?vec4(0.,0.,0.,4.):uC[int(min(aM,39.)+.5)];float ow=1.;if(m.a>9.5){m.a-=10.;ow=.45;}'+ // 旗標 +10：細外框（瀏海、耳朵這種疊在頭上的小零件）
 'if(m.a>8.5){gl_Position=vec4(0.,0.,2.,1.);return;}'+ // 隱藏：目前表情用不到的貼片
 'if(uOL>0.){if(m.a>.5&&m.a<1.5){gl_Position=vec4(0.,0.,2.,1.);return;}p.xyz+=n*uOL*ow;}'+
 'gl_Position=uP*p;if(m.a>4.5&&m.a<5.5)gl_Position.z-=.085*gl_Position.w;'+ // 旗標 5：深度往鏡頭偏 10 個單位（腰帶結、腰帶尾）
 'if(uOL>0.)gl_Position.z+=(ow<1.?.3:m.a>1.5&&m.a<2.5?1.8:1.2)/120.*gl_Position.w;'+ // 外框往後推 1.2（臉 1.8、細外框 0.3）：只在後面隔得夠遠（背景、後方肢體）時才露出來，臉頰、頭髮的小凹折不會冒黑線
 'vN=n;vC=m.rgb;vF=m.a;vD0=aD0;vD1=aD1;vCr=aCr;}';
// 片段：卡通明暗（深暗／暗／底／亮）＋背光輪廓光；臉只有柔和兩階；頭髮、拳套、鞋加一塊光澤。
// 身體：8 個部位的距離逐像素取最近者決定顏色（皮膚／纏布／上衣／褲子），兩個最近部位距離相等處就是交界：
// 材質不同＝衣服邊緣（很深的同色系線，同 2D 的 tln），材質相同＝肌肉分界（陰影色細線，只在凹折處）
const M3FS=der=>(der?'#extension GL_OES_standard_derivatives : enable\n#define DER 1\n':'')+
 'precision mediump float;\n#define RG(v,k) if(v<m1){m2=m1;q2=q1;m1=v;q1=k;}else if(v<m2){m2=v;q2=k;}\n'+
 'varying vec3 vN;varying vec3 vC;varying float vF;varying float vK;varying vec4 vD0;varying vec4 vD1;varying float vCr;'+
 'uniform vec3 uL;uniform vec3 uRm;uniform vec3 uTs;uniform vec3 uTl;uniform vec3 uOC;uniform vec4 uTn;uniform mediump float uOL;uniform vec3 uRC[4];uniform vec3 uLW;'+
 'vec3 dk(vec3 c,float a){return c*min(vec3(1.),vec3(1.-a)+a*uTs*1.25);}'+ // 同 tsh(c,-a)：往場景陰影色偏
 'vec3 lt(vec3 c,float k){return c+(vec3(1.,.965,.894)-c)*k;}'+ // 同 tsh(c,k)：往暖白
 'void main(){if(uOL>0.){gl_FragColor=vec4(uOC,1.);return;}if(uTn.a>1.5){gl_FragColor=vec4(uTn.rgb,1.);return;}'+
 'vec3 c=vC;float la=0.,cr=0.;'+
 'if(vF>3.5&&vF<4.5){float m1=9.,m2=9.,q1=0.,q2=0.;'+
 'RG(vD0.x,0.)RG(vD0.y,0.)RG(vD0.z,0.)RG(vD0.w,1.)RG(vD1.x,2.)RG(vD1.y,2.)RG(vD1.z,3.)RG(vD1.w,3.)'+
 'c=q1<.5?uRC[0]:q1<1.5?uRC[1]:q1<2.5?uRC[2]:uRC[3];float e=m2-m1;'+
 '\n#ifdef DER\nfloat px=e/max(fwidth(e),1e-4);\n#else\nfloat px=e*7.2*uLW.z;\n#endif\n'+ // px：離交界幾個像素
 'if(abs(q1-q2)>.5)la=1.-smoothstep(uLW.x-.7,uLW.x+.7,px);else{la=(1.-smoothstep(uLW.y-.7,uLW.y+.7,px))*vCr;cr=1.;}}'+
 'if(vK>.01)c=dk(c,.26*vK);if(uTn.a>.5){gl_FragColor=vec4(lt(c,.7),1.);return;}if(vF>.5&&vF<1.5){gl_FragColor=vec4(c,1.);return;}'+
 'vec3 n=normalize(vN);float s=dot(n,uL);vec3 o;'+
 'if(vF>1.5&&vF<2.5)o=mix(dk(c,.3),c,smoothstep(-.44,-.3,s));'+ // 臉：只有柔和的兩階（2D 臉上也不做硬陰影）
 'else{float hh=vF>5.5&&vF<6.5?1.:0.;'+ // 旗標 6＝頭髮：暗面多一點、亮面與光澤小一點（同 2D 頭髮以飽和的底色為主）
 'o=mix(dk(c,.6),dk(c,.34),smoothstep(-.58,-.53,s));o=mix(o,c,smoothstep(-.15+.25*hh,-.1+.25*hh,s));o=mix(o,lt(c,.3),smoothstep(.7+.18*hh,.75+.18*hh,s));'+ // 交界略帶柔邊
 'if((vF>2.5&&vF<3.5)||hh>.5)o=mix(o,lt(c,.66),smoothstep(.9+.04*hh,.935+.04*hh,dot(n,normalize(uL+vec3(0.,0.,1.)))));}'+ // 光澤
 'float r=dot(n,uRm);if(r>.6+.22*(vF>5.5&&vF<6.5?1.:0.)&&n.z<.6)o=min(vec3(1.),c*.55+uTl*.5+.047);'+ // 背後的場景色輪廓光，同 trim()
 'if(la>.01)o=mix(o,cr>.5?dk(c,.66):c*vec3(.26,.2,.26)+vec3(.031,.02,.047),la*(cr>.5?.8:1.));'+
 'gl_FragColor=vec4(o,1.);}';
function m3Init(){
 M3S.ok=0;
 try{
  const bin=atob(M3B0),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
  const hl=new DataView(u8.buffer).getUint32(0,true),hd=JSON.parse(new TextDecoder().decode(u8.subarray(4,4+hl)));
  let o=4+hl;while(o%4)o++;const nv=hd.nv,nt=hd.nt,B=u8.buffer;
  const pos=new Int16Array(B,o,nv*3);o+=nv*6;const nrm=new Int8Array(B,o,nv*3);o+=nv*3;const mat=new Uint8Array(B,o,nv);o+=nv;
  const jn=new Uint8Array(B,o,nv*4);o+=nv*4;const wt=new Uint8Array(B,o,nv*4);o+=nv*4;
  // 部位距離（8）＋折痕權重（1）：只有前 nb 個身體頂點有，展開成每頂點 12 位元組（其他零件距離填最大）
  const nb=hd.nb|0,dz=new Uint8Array(nv*12);for(let i=0;i<nv;i++)dz.fill(255,i*12,i*12+8);
  for(let i=0;i<nb;i++){for(let k=0;k<9;k++)dz[i*12+k]=u8[o+i*9+k]}o+=nb*9;
  while(o%2)o++;const idx=new Uint16Array(B,o,nt*3);
  const cv=document.createElement('canvas');cv.width=256;cv.height=256;
  const gl=cv.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,preserveDrawingBuffer:false,stencil:false});
  if(!gl)return;
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x};
  const der=!!gl.getExtension('OES_standard_derivatives'); // 有的話內線寬度以像素計（縮放時粗細穩定）
  const pg=gl.createProgram();gl.attachShader(pg,sh(gl.VERTEX_SHADER,M3VS));gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,M3FS(der)));gl.bindAttribLocation(pg,0,'aP');gl.linkProgram(pg);
  if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pg));
  gl.useProgram(pg);
  const AT={};for(const n of['aP','aN','aM','aJ','aW','aD0','aD1','aCr'])AT[n]=gl.getAttribLocation(pg,n);
  const buf=(data,t)=>{const b=gl.createBuffer();gl.bindBuffer(t||gl.ARRAY_BUFFER,b);gl.bufferData(t||gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b};
  const ptr=(n,b,size,type,norm,stride,off)=>{const l=AT[n];if(l<0)return;gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,type,norm,stride,off)};
  const cst=(n,a,b,c,e)=>{const l=AT[n];if(l<0)return;gl.disableVertexAttribArray(l);gl.vertexAttrib4f(l,a,b,c,e)};
  const bP=buf(pos),bN=buf(nrm),bM=buf(mat),bJ=buf(jn),bW=buf(wt),bD=buf(dz),ib=buf(idx,gl.ELEMENT_ARRAY_BUFFER);
  // 模型本體的屬性
  const bindS=()=>{ptr('aP',bP,3,gl.SHORT,false,0,0);ptr('aN',bN,3,gl.BYTE,true,0,0);ptr('aM',bM,1,gl.UNSIGNED_BYTE,false,0,0);ptr('aJ',bJ,4,gl.UNSIGNED_BYTE,false,0,0);ptr('aW',bW,4,gl.UNSIGNED_BYTE,true,0,0);
   ptr('aD0',bD,4,gl.UNSIGNED_BYTE,true,12,0);ptr('aD1',bD,4,gl.UNSIGNED_BYTE,true,12,4);ptr('aCr',bD,1,gl.UNSIGNED_BYTE,true,12,8);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib)};
  // 帶尾（每幀重建）：交錯的 [x,y,z（×32）, 法線, 材質]，骨頭 17＝不蒙皮
  const rvb=gl.createBuffer(),rib=gl.createBuffer();
  const bindR=(V,I)=>{gl.bindBuffer(gl.ARRAY_BUFFER,rvb);gl.bufferData(gl.ARRAY_BUFFER,V,gl.DYNAMIC_DRAW);ptr('aP',rvb,3,gl.FLOAT,false,28,0);ptr('aN',rvb,3,gl.FLOAT,false,28,12);ptr('aM',rvb,1,gl.FLOAT,false,28,24);
   cst('aJ',17,0,0,0);cst('aW',1,0,0,0);cst('aD0',1,1,1,1);cst('aD1',1,1,1,1);cst('aCr',0,0,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,rib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.DYNAMIC_DRAW)};
  const U={};for(const n of['uB','uP','uC','uOL','uL','uRm','uTs','uTl','uOC','uTn','uRC','uLW'])U[n]=gl.getUniformLocation(pg,n);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE);gl.enable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();M3S.ok=0});
  // 綁定姿勢的骨頭座標系
  const bi={};hd.bones.forEach((b,i)=>bi[b[0]]=i);const bh=n=>hd.bones[bi[n]][1],bt=n=>hd.bones[bi[n]][2];
  const lim={};
  for(const s of['R','L']){const S=bh('uarm'+s),E=bh('farm'+s),W=bh('hand'+s),H=bh('thigh'+s),K=bh('shin'+s),A=bh('foot'+s);
   lim[s]={S,E,W,H,K,A,l1:Math.hypot(...m3Sub(E,S)),l2:Math.hypot(...m3Sub(W,E)),t1:Math.hypot(...m3Sub(K,H)),t2:Math.hypot(...m3Sub(A,K)),
    ub:m3Inv(m3Fr(S,m3Sub(E,S),[-1,0,0],1)),fb:m3Inv(m3Fr(E,m3Sub(W,E),[-1,0,0],1)),hb:m3Inv(m3Fr(W,m3Sub(W,E),[-1,0,0],1)),
    tb:m3Inv(m3Fr(H,m3Sub(K,H),[1,0,0],1)),sb:m3Inv(m3Fr(K,m3Sub(A,K),[1,0,0],1)),pb:m3Inv(m3Fr(A,[1,0,0],[0,0,1],1))}}
  const mi={};hd.mats.forEach((m,i)=>mi[m[0]]=i);
  Object.assign(M3S,{gl,cv,pg,U,hd,bi,bh,bt,lim,nt,mi,bindS,bindR,der,sk:new Float32Array(17*16),cu:new Float32Array(40*4),cc:new WeakMap(),ok:1});
 }catch(e){M3S.ok=0;if(typeof console!=='undefined')console.warn('3D 角色無法啟用：',e&&e.message)}
}
// 由 2D 關節擺出 3D 姿勢：寫入 M3S.sk（每根骨頭的蒙皮矩陣），回傳畫面範圍用的點與眼睛位置
function m3Pose(hip,sh,ln,ff,bf,fh,bh){
 const S=M3S,bi=S.bi,W=new Array(17),Y=M3Y,lim=S.lim,pts=[];
 const phi=Math.atan2(ln,Math.max(8,hip-sh));
 const P0=[0,5-hip,0],h=n=>S.bh(n);
 W[bi.pelvis]=m3RT(phi*.45,Y.p,P0,h('pelvis'));
 W[bi.spine]=m3RT(phi*.8,(Y.p+Y.c)/2,m3T(W[bi.pelvis],h('spine')),h('spine'));
 W[bi.chest]=m3RT(phi,Y.c,m3T(W[bi.spine],h('chest')),h('chest'));
 const ph=Math.atan2(.2*ln+1,17)-.06,P3=m3T(W[bi.chest],h('neck'));
 W[bi.neck]=m3RT(ph,Y.h,P3,h('neck'));W[bi.head]=W[bi.neck];
 pts.push(P0,P3);
 const cl=(x,a,b)=>x<a?a:x>b?b:x;
 // 手臂：前手 fh＝遠側（L）、後手 bh＝近側（R）
 for(const[s,hd2,lead]of[['R',bh,0],['L',fh,1]]){const q=lim[s],Sh=m3T(W[bi.chest],q.S),reach=cl((hd2[0]-30)/40,0,1),up=cl((sh-20-hd2[1])/10,0,1)*cl((44-hd2[0])/8,0,1),
   T=[hd2[0],5-hd2[1],(lead?-8+5*reach:9-5*reach)*(1-up)-12*up]; // 手舉過頭（勝利、上勾拳、KO 攤手）時移到頭後面，不遮住臉（同 2D）
  // 手肘彎向：沿用 2D IK 的手肘在弦的哪一側（畫面平面），再往外側（近側往鏡頭、遠側往後）帶一點
  const A2=[ln+(lead?7:-9),sh+3],E2=IK(A2,hd2,24,24,1),ox=E2[0]-(A2[0]+hd2[0])/2,oy=-(E2[1]-(A2[1]+hd2[1])/2),om=Math.hypot(ox,oy);
  const[E,st,p]=m3IK(Sh,T,q.l1,q.l2,[ox*(1-up*.8),oy-2,(lead?-1:1)*(3+om*.4)*(1-up)-16*up]); // 舉過頭：手肘往後彎（不從臉前面經過）
  W[bi['uarm'+s]]=m3Mul(m3Fr(Sh,m3Sub(E,Sh),p,st),q.ub);
  W[bi['farm'+s]]=m3Mul(m3Fr(E,m3Sub(T,E),p,st),q.fb);
  W[bi['hand'+s]]=m3Mul(m3Fr(T,m3Sub(T,E),p,1),q.hb);
  pts.push(Sh,E,T)}
 // 腿：前腳 ff＝近側（R）、後腳 bf＝遠側（L）；腳踝目標比 2D 腳點高 1.4（鞋底對齊 2D 鞋底）
 for(const[s,ft,lead]of[['R',ff,1],['L',bf,0]]){const q=lim[s],Hp=m3T(W[bi.pelvis],q.H),T=[ft[0],6.4-ft[1],lead?7.6:-7.6];
  const H2=[lead?3:-3,hip],K2=IK(H2,ft,28,28,-1),ox=K2[0]-(H2[0]+ft[0])/2,oy=-(K2[1]-(H2[1]+ft[1])/2);
  const[K,st,p]=m3IK(Hp,T,q.t1,q.t2,[ox+1,oy,lead?2:-2]);
  W[bi['thigh'+s]]=m3Mul(m3Fr(Hp,m3Sub(K,Hp),p,st),q.tb);
  W[bi['shin'+s]]=m3Mul(m3Fr(K,m3Sub(T,K),p,st),q.sb);
  // 腳掌：著地時放平，離地越高越接近 2D 鞋子的角度（沿小腿的垂直方向翹起）；著地時腳尖略朝鏡頭
  let sx=ft[0]-K2[0],sy=ft[1]-K2[1];const sl=Math.hypot(sx,sy)||1;sx/=sl;sy/=sl;
  const g=cl((-ft[1]-2)/14,0,1),ta=(lead?.2:.48)*(1-g);let F=[1+(sy*.55+.45-1)*g,sx*.55*g,0];const fl=Math.hypot(F[0],F[1])||1;F=[F[0]/fl*Math.cos(ta),F[1]/fl,F[0]/fl*Math.sin(ta)];
  W[bi['foot'+s]]=m3Mul(m3Fr(T,F,[-F[2],0,F[0]],1),q.pb);
  pts.push(Hp,K,T,[T[0]+F[0]*14,T[1]+F[1]*14-5,T[2]])}
 // 蒙皮矩陣（WebGL 欄優先 mat4）
 const sk=S.sk;for(let i=0;i<17;i++){const A=W[i],o=i*16;sk[o]=A[0];sk[o+1]=A[4];sk[o+2]=A[8];sk[o+3]=0;sk[o+4]=A[1];sk[o+5]=A[5];sk[o+6]=A[9];sk[o+7]=0;sk[o+8]=A[2];sk[o+9]=A[6];sk[o+10]=A[10];sk[o+11]=0;sk[o+12]=A[3];sk[o+13]=A[7];sk[o+14]=A[11];sk[o+15]=1}
 const Hd=W[bi.head],an=S.hd.anch||{};for(const p of an.hbx||[[0,158,0],[-32,118,0],[17,118,0]])pts.push(m3T(Hd,p)); // 頭部零件的極端點（頭髮尖、頭帶結…）
 return{pts,W,eye:m3T(Hd,an.eye||[12.4,118.8,5.7])}}
// 五官的顏色同 2D 的 face()：眉毛＝髮色加深（白髮改灰）、鼻孔與嘴＝膚色的描線色、鼻樑側線與耳內線＝膚色陰影、虹膜＝眼睛色；
// tsh 的陰影色跟著場景走，所以快取要記場景
function m3Cols(L,K){const st=G.stage|0;let v=M3S.cc.get(L);if(v&&v.st===st)return v;const ms=M3S.hd.mats,c=new Float32Array(40*4),r=new Float32Array(12);
 const hc=L.hair,brC=tsh(hc==='#f4f6ff'||hc==='#eaf6ff'||hc==='#e9edc9'||hc==='#f1faee'||hc==='#e0e1dd'?'#8a8aa0':hc,-.2),eye=L.eye||'#3a2418';
 ms.forEach((mt,i)=>{const n=mt[0],k=M3PAL[n];let q=rgbOf(n==='sole'?K.sole:n==='cuff'?K.wrap:n==='brow'||n==='browA'?brC:n==='nosel'||n==='mouth'?tln(L.skin):n==='noseb'?tsh(L.skin,-.3):n==='earl'?tsh(L.skin,-.38):n==='iris'||n==='irisl'?eye:(k&&L[k])||mt[1]);
  if(n==='irisl')q=q.map(x=>x+(255-x)*.28); // 虹膜下半較亮（2D：疊一層 28% 白）
  c[i*4]=q[0]/255;c[i*4+1]=q[1]/255;c[i*4+2]=q[2]/255;c[i*4+3]=mt[3]});
 const mi=M3S.mi;['skin','wrap','top','pants'].forEach((n,j)=>{const i=mi[n];r[j*3]=c[i*4];r[j*3+1]=c[i*4+1];r[j*3+2]=c[i*4+2]});
 v={c,r,st};M3S.cc.set(L,v);return v}
// 帶子：一串點（模型座標）→ 扁橢圓截面的管子（寬 w0→w1、厚 th），沿途繞中心線扭轉一點讓明暗有變化；兩端封口
function m3Rib(V,I,pts,w0,w1,th,mt,tw,ph){const n=pts.length-1,K=8,b0=V.length/7,ht=th/2,T=[];
 for(let i=0;i<=n;i++){const a=pts[Math.max(0,i-1)],c=pts[Math.min(n,i+1)];let tx=c[0]-a[0],ty=c[1]-a[1];const tl=Math.hypot(tx,ty)||1;tx/=tl;ty/=tl;T.push([tx,ty]);
  // 寬度方向 W＝T×Z（畫面內垂直於帶子）、面法線 N＝Z（朝鏡頭），再繞 T 轉 a
  const a2=tw+.42*Math.sin(G.frame*.21+i*.9+ph)*i/n,cs=Math.cos(a2),sn=Math.sin(a2),Wv=[ty*cs,-tx*cs,sn],Nv=[-ty*sn,tx*sn,cs],hw=(w0+(w1-w0)*i/n)/2,P=pts[i];
  for(let k=0;k<K;k++){const f=k/K*6.2832,co=Math.cos(f),si=Math.sin(f);let nx=co/hw*Wv[0]+si/ht*Nv[0],ny=co/hw*Wv[1]+si/ht*Nv[1],nz=co/hw*Wv[2]+si/ht*Nv[2];const nl=Math.hypot(nx,ny,nz)||1;
   V.push((P[0]+co*hw*Wv[0]+si*ht*Nv[0])*32,(P[1]+co*hw*Wv[1]+si*ht*Nv[1])*32,(P[2]+co*hw*Wv[2]+si*ht*Nv[2])*32,nx/nl,ny/nl,nz/nl,mt)}}
 for(let i=0;i<n;i++)for(let k=0;k<K;k++){const a=b0+i*K+k,b=b0+i*K+(k+1)%K,c=a+K,e=b+K;I.push(a,c,e,a,e,b)}
 const cap=(i,s)=>{const P=pts[i],t=T[i],c=V.length/7;V.push((P[0]+t[0]*ht*s)*32,(P[1]+t[1]*ht*s)*32,P[2]*32,t[0]*s,t[1]*s,0,mt);for(let k=0;k<K;k++){const a=b0+i*K+k,b=b0+i*K+(k+1)%K;s>0?I.push(a,c,b):I.push(a,b,c)}};
 cap(n,1);cap(0,-1)}
// 回傳 true＝已用 3D 畫好（drawF 跳過 2D 身體）；RB＝drawF 的布料物理（帶尾用）
function m3Draw(f,hip,sh,ln,ff,bf,fh,bh,d,fl,L,K,RB){
 if(M3S.ok<0)m3Init();if(M3S.ok!==1)return false;
 const S=M3S,gl=S.gl,m=ctx.getTransform(),det=m.a*m.d-m.b*m.c;if(!(Math.abs(det)>1e-6))return true;
 const R=m3Pose(hip,sh,ln,ff,bf,fh,bh),W=R.W,an=S.hd.anch,mi=S.mi;
 // 帶尾：結的位置投影到 drawF 座標交給 2D 的布料物理（同一組 id，切換 2D／3D 不會跳），算出的點再轉回模型座標。
 // 頭帶尾從結的後面出來、一節比一節往後（在頭髮與肩膀後面）；腰帶尾往前（蓋在近側大腿上，同 2D）
 const rb=[];
 if(RB&&an){const to2=p=>[p[0]*d,5-p[1]],to3=(q,z)=>[q[0]*d,5-q[1],z];
  const A=m3T(W[S.bi.head],an.hb);rb.push([RB('hb',to2(A),5,5.94,.13,.2,-.95,.3).map((q,i)=>to3(q,A[2]-4-1.8*i)),4.8,2.6,1.1,mi.white,.25,0]); // 帶尾在頭髮後面（同 2D：先畫帶尾再畫頭）
  const P=W[S.bi.pelvis];
  for(const[id,o,n,sl,g,b,fx,fy,w0,w1,tw,ph]of[['bt1',[-.9,0,.8],4,4.8,.4,.08,-.55,.83,5,3.4,.3,1],['bt2',[1.1,0,-.9],4,4.4,.45,.04,-.2,.95,5,3.6,-.25,2.6]]){
   const B2=m3T(P,[an.bt[0]+o[0],an.bt[1]+o[1],an.bt[2]+o[2]]);
   rb.push([RB(id,to2(B2),n,sl,g,b,fx,fy).map((q,i)=>to3(q,B2[2]+Math.min(1,i)*6)),w0,w1,1.3,mi.knot,tw,ph])}
  for(const r of rb)for(const p of r[0])R.pts.push(p)}
 // 畫面範圍：關節投影到裝置像素，外擴 14 個模型單位
 const pa=m.a*d,pb=m.b*d,pc=m.c,pd=m.d,pe=5*m.c+m.e,pf=5*m.d+m.f,sc=Math.sqrt(Math.abs(det)),mg=14*sc+3;
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of R.pts){const X=pa*p[0]-pc*p[1]+pe,Yy=pb*p[0]-pd*p[1]+pf;if(X<x0)x0=X;if(X>x1)x1=X;if(Yy<y0)y0=Yy;if(Yy>y1)y1=Yy}
 const cw=ctx.canvas.width,ch=ctx.canvas.height;x0=Math.max(0,Math.floor(x0-mg));y0=Math.max(0,Math.floor(y0-mg));x1=Math.min(cw,Math.ceil(x1+mg));y1=Math.min(ch,Math.ceil(y1+mg));
 const bw=Math.min(4096,x1-x0),bh2=Math.min(4096,y1-y0);if(bw<2||bh2<2)return true;
 const cv=S.cv;if(cv.width<bw||cv.height<bh2){cv.width=Math.max(cv.width,Math.ceil(bw/128)*128);cv.height=Math.max(cv.height,Math.ceil(bh2/128)*128)}
 {const e=R.eye,ex=e[0]*d,ey=5-e[1];EYEPT=[m.a*ex+m.c*ey+m.e,m.b*ex+m.d*ey+m.f]} // 超必殺特寫的眼神閃光對準這裡
 gl.viewport(0,cv.height-bh2,bw,bh2);gl.scissor(0,cv.height-bh2,bw,bh2);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 // 表情：同 2D 的 face()——受擊、倒地閉眼（「>」），KO 翻白眼；受擊、攻擊中眉頭下壓；受擊、KO、攻擊中張嘴露牙
 const st=f.st,hit=st==='hit',atk=st==='atk'&&f.atk&&f.t>f.atk.su,cc=m3Cols(L,K),cu=S.cu;cu.set(cc.c);
 const hide=n=>{const i=mi[n];if(i!=null)cu[i*4+3]=9};
 if(hit||st==='down')['eyew','iris','irisl','pupil','shine','lid'].forEach(hide);else{hide('lidc');if(st==='ko')['iris','irisl','pupil','shine'].forEach(hide)}
 if(hit||atk){hide('brow');hide('browO')}else{hide('browA');hide('browAO')}
 if(hit||atk||st==='ko'||st==='down')hide('mouth');else['mouthO','mouthL','teeth'].forEach(hide)
 const U=S.U,kz=1/120;
 gl.uniformMatrix4fv(U.uP,false,new Float32Array([2*pa/bw,-2*pb/bh2,0,0,-2*pc/bw,2*pd/bh2,0,0,0,0,-kz,0,2*(pe-x0)/bw-1,1-2*(pf-y0)/bh2,0,1]));
 gl.uniformMatrix4fv(U.uB,false,S.sk);gl.uniform4fv(U.uC,cu);gl.uniform3fv(U.uRC,cc.r);gl.uniform3f(U.uLW,.56*sc,.3*sc,sc); // 內線半寬（像素）：衣服邊緣 1.1、肌肉分界 0.6 個模型單位
 gl.frontFace(d*det>0?gl.CCW:gl.CW);
 const stg=STG[G.stage|0]||STG[0],ts=rgbOf(stg.s[1]),tl=rgbOf(stg.l);
 gl.uniform3f(U.uTs,ts[0]/255,ts[1]/255,ts[2]/255);gl.uniform3f(U.uTl,tl[0]/255,tl[1]/255,tl[2]/255);
 gl.uniform3f(U.uL,.49,.82,.31);gl.uniform3f(U.uRm,-.94,.34,0);gl.uniform3f(U.uOC,14/255,9/255,18/255);
 if(f.tint){const q=rgbOf(f.tint);gl.uniform4f(U.uTn,q[0]/255,q[1]/255,q[2]/255,2)}else gl.uniform4f(U.uTn,0,0,0,fl?1:0);
 const ol=!f.tint&&!f.lo,pass=n=>{gl.cullFace(gl.BACK);gl.uniform1f(U.uOL,0);gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,0);
  if(ol){gl.cullFace(gl.FRONT);gl.uniform1f(U.uOL,2.05);gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,0)}}; // 外框：背面往外推
 S.bindS();pass(S.nt*3);
 if(rb.length){const V=[],I=[];for(const r of rb)m3Rib(V,I,r[0],r[1],r[2],r[3],r[4],r[5],r[6]);S.bindR(new Float32Array(V),new Uint16Array(I));pass(I.length)}
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(cv,0,0,bw,bh2,x0,y0,bw,bh2);ctx.restore();
 return true}
function m3Label(){const b=document.getElementById('m3btn');if(b)b.textContent='3D 角色：'+(M3D?'開（試做：烈）':'關')}
{const b=document.getElementById('m3btn');if(b){b.onclick=()=>{M3D=M3D?0:1;try{localStorage.setItem('fd_3d',M3D)}catch(e){}m3Label();snd(600,.06)};m3Label()}}
