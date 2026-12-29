// 畫風：1＝街機（粗墨線、硬邊陰影、斜切 HUD、人群），0＝經典
let ART=1;try{const v=localStorage.getItem('fd_art');if(v!==null)ART=+v?1:0}catch(e){}
let OLW=ART?1.6:1,OUTX=ART?2.4:0;
// 女性角色（依角色編號）：身形較纖細、有胸線與腰身、睫毛與唇色、臉型較柔
let EYEPT=null;
const FEM=[0,0,0,0,0,1,0,1,0,0,1,0,0,0,0,0,0,1,0,1];
const LOOK=[
 {skin:'#f0c09a',top:'#e8473b',dk:'#9c2219',top2:'#ffffff',ua:'#f0c09a',fa:'#b02a22',hand:'#b02a22',th:'#2b2d42',sn:'#2b2d42',shoe:'#f4f4f4',belt:'#ffd23d',hair:'#ff6a3d',hb:'#ffffff'},
 {skin:'#d9a37a',top:'#3c6fd1',dk:'#223f80',top2:'#9db8e8',ua:'#9db8e8',fa:'#7e8aa3',hand:'#7e8aa3',th:'#1d2a44',sn:'#2a3350',shoe:'#2a3350',belt:'#8892a6',hair:'#2b2b35',hb:'#8892a6'},
 {skin:'#e8c9a8',top:'#5a3aa8',dk:'#341f6b',top2:'#b46bff',ua:'#5a3aa8',fa:'#2b1b4f',hand:'#2b1b4f',th:'#5a3aa8',sn:'#2b1b4f',shoe:'#1b1233',belt:'#b46bff',hair:'#1b1233',hb:'#b46bff'},
 {skin:'#f2c79e',top:'#2a2f4a',dk:'#151829',top2:'#ffd23d',ua:'#2a2f4a',fa:'#ffd23d',hand:'#ffe680',th:'#1c2033',sn:'#1c2033',shoe:'#ffd23d',belt:'#ffd23d',hair:'#f4f6ff',hb:'#8fe8ff'},
 {skin:'#b97a52',top:'#7a4f2a',dk:'#4a2e16',top2:'#e0b070',ua:'#b97a52',fa:'#b97a52',hand:'#efdcb8',th:'#5a4632',sn:'#5a4632',shoe:'#2a1e14',belt:'#e0b070',hair:'#1e1a16',hb:'#c0392b'},
 {skin:'#f3d6c4',top:'#d6f2ff',dk:'#6fa8cc',top2:'#ffffff',ua:'#d6f2ff',fa:'#9fd8f0',hand:'#e8f8ff',th:'#3a5a7a',sn:'#3a5a7a',shoe:'#e8f8ff',belt:'#7fe3ff',hair:'#eaf6ff',hb:'#7fe3ff'},
 {skin:'#e6b58c',top:'#2d6a4f',dk:'#1b4332',top2:'#95d5b2',ua:'#e6b58c',fa:'#2d6a4f',hand:'#d8f3dc',th:'#1b2a22',sn:'#d8f3dc',shoe:'#3a2a1a',belt:'#95d5b2',hair:'#1b4332',hb:'#52b788'},
 {skin:'#e0b48a',top:'#d98c2b',dk:'#8a4f12',top2:'#f6e0a8',ua:'#d98c2b',fa:'#e0b48a',hand:'#f6e0a8',th:'#5a3a1a',sn:'#f6e0a8',shoe:'#3a2412',belt:'#7a1f1f',hair:'#2a1a10',hb:'#f0c674'},
 {skin:'#c98d64',top:'#2b2d42',dk:'#14151f',top2:'#f72585',ua:'#c98d64',fa:'#c98d64',hand:'#f72585',th:'#f72585',sn:'#c98d64',shoe:'#f4f4f4',belt:'#ffffff',hair:'#1a1210',hb:'#f72585'},
 {skin:'#e8c9a8',top:'#2f3b1f',dk:'#161d0e',top2:'#a3e635',ua:'#2f3b1f',fa:'#1c2412',hand:'#1c2412',th:'#2f3b1f',sn:'#1c2412',shoe:'#0f140a',belt:'#a3e635',hair:'#161d0e',hb:'#a3e635'},
 {skin:'#f6d7c3',top:'#ff9ff3',dk:'#c44da8',top2:'#ffe3fb',ua:'#ff9ff3',fa:'#f6d7c3',hand:'#f6d7c3',th:'#5a2a5a',sn:'#5a2a5a',shoe:'#ff9ff3',belt:'#ffd166',hair:'#2a1630',hb:'#ffd166'},
 {skin:'#b8c0cc',top:'#ff9f1c',dk:'#b85c00',top2:'#2b2f3a',ua:'#5a6270',fa:'#ff9f1c',hand:'#3a404c',th:'#3a404c',sn:'#ff9f1c',shoe:'#2b2f3a',belt:'#2b2f3a',hair:'#2b2f3a',hb:'#7fe3ff'},
 {skin:'#f0c8a8',top:'#e9ecef',dk:'#9aa3b0',top2:'#c1121f',ua:'#e9ecef',fa:'#e9ecef',hand:'#f0c8a8',th:'#2b2d42',sn:'#2b2d42',shoe:'#3a2a1a',belt:'#c1121f',hair:'#14141c',hb:'#c1121f'},
 {skin:'#a87a5a',top:'#264653',dk:'#12232a',top2:'#2a9d8f',ua:'#a87a5a',fa:'#264653',hand:'#a87a5a',th:'#264653',sn:'#12232a',shoe:'#12232a',belt:'#e9c46a',hair:'#e9edc9',hb:'#2a9d8f'},
 {skin:'#c08a60',top:'#5c3a21',dk:'#2e1d10',top2:'#c1121f',ua:'#c08a60',fa:'#c08a60',hand:'#3a2412',th:'#3a2a1a',sn:'#c08a60',shoe:'#2e1d10',belt:'#c1121f',hair:'#5c2a12',hb:'#c1121f'},
 {skin:'#f0caa8',top:'#3a5a40',dk:'#1f3324',top2:'#4361ee',ua:'#3a5a40',fa:'#f0caa8',hand:'#c7a27a',th:'#5a4632',sn:'#5a4632',shoe:'#3a2a1a',belt:'#4361ee',hair:'#6b4226',hb:'#4361ee'},
 {skin:'#c68b59',top:'#5d4037',dk:'#3e2723',top2:'#d7ccc8',ua:'#c68b59',fa:'#c68b59',hand:'#8d6e63',th:'#4e342e',sn:'#3e2723',shoe:'#2b1d16',belt:'#bcaaa4',hair:'#3e2723',hb:'#d7ccc8'},
 {skin:'#f2d0b8',top:'#2b2d42',dk:'#14151f',top2:'#e63946',ua:'#2b2d42',fa:'#f2d0b8',hand:'#e63946',th:'#2b2d42',sn:'#14151f',shoe:'#14151f',belt:'#ffd6a5',hair:'#f1faee',hb:'#e63946'},
 {skin:'#f0c8a0',top:'#ffd60a',dk:'#b38f00',top2:'#1d3557',ua:'#f0c8a0',fa:'#1d3557',hand:'#1d3557',th:'#1d3557',sn:'#ffd60a',shoe:'#ffffff',belt:'#1d3557',hair:'#fca311',hb:'#1d3557'},
 {skin:'#f5e6dc',top:'#f1faee',dk:'#a8dadc',top2:'#457b9d',ua:'#f1faee',fa:'#f5e6dc',hand:'#f5e6dc',th:'#457b9d',sn:'#1d3557',shoe:'#1d3557',belt:'#a8dadc',hair:'#1d3557',hb:'#a8dadc'}
];
// 同角色對戰時 P2 的第二套配色（只影響繪圖，不存在遊戲狀態裡）
const LOOKA=[
 {skin:'#f0c09a',top:'#3a6fd8',dk:'#1f3f8a',top2:'#ffffff',ua:'#f0c09a',fa:'#1f4fb0',hand:'#1f4fb0',th:'#e9e9f2',sn:'#e9e9f2',shoe:'#2a2d42',belt:'#1b1b24',hair:'#ffd23d',hb:'#ff4d4d',col:'#3a7dff',col2:'#c4dcff'},
 {skin:'#d9a37a',top:'#c0392b',dk:'#7a1f17',top2:'#f0b8a8',ua:'#f0b8a8',fa:'#8a6a5a',hand:'#8a6a5a',th:'#3a1d1d',sn:'#4a2525',shoe:'#4a2525',belt:'#c8a88a',hair:'#e8e8f0',hb:'#c8a88a',col:'#ff6a3a',col2:'#ffd0b8',acc:'#ffb070',glow:'#ff7a3a'},
 {skin:'#e8c9a8',top:'#a83a4a',dk:'#5a1a28',top2:'#ff6b7a',ua:'#a83a4a',fa:'#3a0f18',hand:'#3a0f18',th:'#a83a4a',sn:'#3a0f18',shoe:'#1f0810',belt:'#ff6b7a',hair:'#1f0810',hb:'#ff6b7a',col:'#ff4d6a',col2:'#ffc4cc',ring:'#d0566a'},
 {skin:'#f2c79e',top:'#e8ecf8',dk:'#9aa4c0',top2:'#4dd2ff',ua:'#e8ecf8',fa:'#4dd2ff',hand:'#bff0ff',th:'#c8cfe4',sn:'#c8cfe4',shoe:'#4dd2ff',belt:'#4dd2ff',hair:'#2a2f4a',hb:'#ff5a8a',col:'#4dd2ff',col2:'#d4f6ff',acc:'#ff5a8a'},
 {skin:'#b97a52',top:'#2f3a4a',dk:'#1a2230',top2:'#9ab0c8',ua:'#b97a52',fa:'#b97a52',hand:'#efdcb8',th:'#2a3340',sn:'#2a3340',shoe:'#15181f',belt:'#c8a050',hair:'#d8d8d8',hb:'#3a8a5a',col:'#7f9ab8',col2:'#d8e4f0'},
 {skin:'#f3d6c4',top:'#e6dcff',dk:'#8a74c8',top2:'#ffffff',ua:'#e6dcff',fa:'#b9a6ff',hand:'#f2eeff',th:'#3a2f5a',sn:'#3a2f5a',shoe:'#f2eeff',belt:'#c8b6ff',hair:'#c8b6ff',hb:'#ff9de0',col:'#c8b6ff',col2:'#f2eeff'},
 {skin:'#e6b58c',top:'#9c3b1f',dk:'#5a1f0f',top2:'#f4a261',ua:'#e6b58c',fa:'#9c3b1f',hand:'#ffe0c2',th:'#2a1a12',sn:'#ffe0c2',shoe:'#2a1a12',belt:'#f4a261',hair:'#e76f51',hb:'#f4a261',col:'#f4a261',col2:'#ffe0c2'},
 {skin:'#e0b48a',top:'#2b3a67',dk:'#141c38',top2:'#c8d2f0',ua:'#2b3a67',fa:'#e0b48a',hand:'#c8d2f0',th:'#1a1a2a',sn:'#c8d2f0',shoe:'#1a1a2a',belt:'#c8d2f0',hair:'#1a1a2a',hb:'#c8d2f0',col:'#9fb2ff',col2:'#e6ebff'},
 {skin:'#c98d64',top:'#1d3557',dk:'#0d1b2a',top2:'#ffd60a',ua:'#c98d64',fa:'#c98d64',hand:'#ffd60a',th:'#ffd60a',sn:'#c98d64',shoe:'#f4f4f4',belt:'#ffffff',hair:'#1a1210',hb:'#ffd60a',col:'#ffd60a',col2:'#fff3b0'},
 {skin:'#e8c9a8',top:'#3a1f4a',dk:'#1a0e22',top2:'#e05ad0',ua:'#3a1f4a',fa:'#1a0e22',hand:'#1a0e22',th:'#3a1f4a',sn:'#1a0e22',shoe:'#0f0812',belt:'#e05ad0',hair:'#1a0e22',hb:'#e05ad0',col:'#e05ad0',col2:'#f8d0f2'},
 {skin:'#f6d7c3',top:'#7ad7f0',dk:'#2a7f9e',top2:'#e8fbff',ua:'#7ad7f0',fa:'#f6d7c3',hand:'#f6d7c3',th:'#1d3a5a',sn:'#1d3a5a',shoe:'#7ad7f0',belt:'#ffffff',hair:'#f0e0a0',hb:'#ff9ff3',col:'#7ad7f0',col2:'#e8fbff'},
 {skin:'#b8c0cc',top:'#e8ecf4',dk:'#8a92a6',top2:'#d62828',ua:'#5a6270',fa:'#e8ecf4',hand:'#3a404c',th:'#3a404c',sn:'#e8ecf4',shoe:'#2b2f3a',belt:'#d62828',hair:'#2b2f3a',hb:'#ff4d4d',col:'#e8ecf4',col2:'#ffd0d0'},
 {skin:'#f0c8a8',top:'#1d1d2b',dk:'#0a0a12',top2:'#ffd166',ua:'#1d1d2b',fa:'#1d1d2b',hand:'#f0c8a8',th:'#5a1a2a',sn:'#5a1a2a',shoe:'#1a0e0a',belt:'#ffd166',hair:'#e9ecef',hb:'#ffd166',col:'#ffd166',col2:'#fff3c0'},
 {skin:'#a87a5a',top:'#5a189a',dk:'#240046',top2:'#c77dff',ua:'#a87a5a',fa:'#5a189a',hand:'#a87a5a',th:'#5a189a',sn:'#240046',shoe:'#240046',belt:'#e9c46a',hair:'#e9edc9',hb:'#c77dff',col:'#c77dff',col2:'#ecd8ff'},
 {skin:'#c08a60',top:'#e9ecef',dk:'#9aa3b0',top2:'#1d3557',ua:'#c08a60',fa:'#c08a60',hand:'#3a2412',th:'#1d3557',sn:'#c08a60',shoe:'#1d1d2b',belt:'#1d3557',hair:'#e9ecef',hb:'#1d3557',col:'#9aa3b0',col2:'#e9ecef'},
 {skin:'#f0caa8',top:'#7a3e1d',dk:'#3e1f0e',top2:'#ffb703',ua:'#7a3e1d',fa:'#f0caa8',hand:'#c7a27a',th:'#2b2d42',sn:'#2b2d42',shoe:'#1a120c',belt:'#ffb703',hair:'#f4e3b2',hb:'#ffb703',col:'#ffb703',col2:'#ffe8a8'},
 {skin:'#c68b59',top:'#455a64',dk:'#263238',top2:'#cfd8dc',ua:'#c68b59',fa:'#c68b59',hand:'#607d8b',th:'#37474f',sn:'#263238',shoe:'#1c262b',belt:'#90a4ae',hair:'#eceff1',hb:'#90a4ae',col:'#78909c',col2:'#eceff1'},
 {skin:'#f2d0b8',top:'#3d405b',dk:'#1f2133',top2:'#f4a261',ua:'#3d405b',fa:'#f2d0b8',hand:'#f4a261',th:'#3d405b',sn:'#1f2133',shoe:'#1f2133',belt:'#e9c46a',hair:'#ff8c42',hb:'#f4a261',col:'#f4a261',col2:'#ffe8d6'},
 {skin:'#f0c8a0',top:'#06d6a0',dk:'#048a66',top2:'#073b4c',ua:'#f0c8a0',fa:'#073b4c',hand:'#073b4c',th:'#073b4c',sn:'#06d6a0',shoe:'#ffffff',belt:'#073b4c',hair:'#118ab2',hb:'#073b4c',col:'#06d6a0',col2:'#c9fff0'},
 {skin:'#f5e6dc',top:'#2b2d42',dk:'#14151f',top2:'#c77dff',ua:'#2b2d42',fa:'#f5e6dc',hand:'#f5e6dc',th:'#5a189a',sn:'#14151f',shoe:'#14151f',belt:'#c77dff',hair:'#e0e1dd',hb:'#c77dff',col:'#c77dff',col2:'#efdcff'}];
// 材質（只影響明暗）：metal＝鏡面反光、leather＝光澤；以角色編號、配色欄位查，鞋子深色時預設皮革
const MATS={0:{fa:'leather',hand:'leather'},1:{ua:'metal',fa:'metal',hand:'metal'},3:{top:'leather',fa:'leather',hand:'leather'},8:{hand:'leather'},11:{top:'metal',ua:'metal',fa:'metal',hand:'metal',th:'metal',sn:'metal',shoe:'metal',skin:'metal'},14:{top:'leather',hand:'leather'},15:{hand:'leather'},16:{top:'leather',hand:'leather'}};
const altOf=f=>!!f&&f.side===1&&!!p1&&!!p2&&p1.ch===p2.ch;
const colOf=f=>altOf(f)?LOOKA[chi(f.ch)].col:f.ch.col;
// 細節配色：褲子寬鬆度、護腕、鞋底、鞋帶／分趾鞋
const LOOK2=[{bag:1.25,wrap:'#f4f4f4',sole:'#b9bccb',lace:1},{bag:1.05,wrap:'#c8d2e6',sole:'#151a2a'},{bag:1,wrap:'#5a3aa8',sole:'#0c0818',tabi:1},{bag:1,wrap:'#2a2f4a',sole:'#11131f'},{bag:1.3,wrap:'#efdcb8',sole:'#1a120c'},{bag:1.15,wrap:'#ffffff',sole:'#9fc8e0'},{bag:1,wrap:'#95d5b2',sole:'#1a120c',tabi:1},{bag:1.3,wrap:'#f6e0a8',sole:'#1a120c'},{bag:1,wrap:'#ffffff',sole:'#d0d0d8',lace:1,gl:1.45},{bag:1,wrap:'#a3e635',sole:'#0a0e06',tabi:1},{bag:1.2,wrap:'#ffd166',sole:'#c44da8'},{bag:1.1,wrap:'#2b2f3a',sole:'#111318',gl:1.2},{bag:1.35,wrap:'#ffffff',sole:'#1a120c',tabi:1},{bag:1.2,wrap:'#e9c46a',sole:'#0a1418'},{bag:1.15,wrap:'#e0d0b0',sole:'#1a120c',gl:1.15},{bag:1.05,wrap:'#c7a27a',sole:'#1a120c'},{bag:1.45,wrap:'#d7ccc8',sole:'#2b1d16',gl:1.3},{bag:1.05,wrap:'#ffd6a5',sole:'#14151f',tabi:1},{bag:.9,wrap:'#1d3557',sole:'#ffffff',lace:1},{bag:1.1,wrap:'#a8dadc',sole:'#1d3557'}];
// 顏色變亮（k>0）或變暗（k<0），結果快取
const SHC=new Map();
function shade(c,k){const key=c+k;let v=SHC.get(key);if(v)return v;const n=parseInt(c.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;if(k<0){r*=1+k;g*=1+k;b*=1+k}else{r+=(255-r)*k;g+=(255-g)*k;b+=(255-b)*k}v='rgb('+(r|0)+','+(g|0)+','+(b|0)+')';SHC.set(key,v);return v}
// 賽璐璐配色：陰影＝原色乘上場景天色（暗部帶場景色調）、高光偏暖白、輪廓光＝場景燈光色、內線＝很深的同色系；結果快取
const TSH=new Map();
const rgbOf=c=>{if(c[0]==='#'){if(c.length===4)c='#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];const n=parseInt(c.slice(1,7),16);return[n>>16,n>>8&255,n&255]}const m=c.match(/[\d.]+/g)||[128,128,128];return[+m[0],+m[1],+m[2]]};
function tsh(c,k){const st=G.stage|0,key=c+k+'/'+st;let v=TSH.get(key);if(v)return v;const q=rgbOf(c);let o;
 if(k<0){const t=rgbOf((STG[st]||STG[0]).s[1]),a=-k;o=q.map((x,i)=>x*Math.min(1,1-a+a*t[i]/255*1.25))}
 else o=[q[0]+(255-q[0])*k,q[1]+(246-q[1])*k,q[2]+(228-q[2])*k];
 v='rgb('+(o[0]|0)+','+(o[1]|0)+','+(o[2]|0)+')';TSH.set(key,v);return v}
const tln=c=>{const key=c+'L';let v=TSH.get(key);if(!v){const q=rgbOf(c);v='rgb('+(q[0]*.26+8|0)+','+(q[1]*.2+5|0)+','+(q[2]*.26+12|0)+')';TSH.set(key,v)}return v};
function trim(c){const st=G.stage|0,key=c+'R'+st;let v=TSH.get(key);if(v)return v;const q=rgbOf(c),t=rgbOf((STG[st]||STG[0]).l);v='rgb('+q.map((x,i)=>Math.min(255,x*.55+t[i]*.5+12)|0).join(',')+')';TSH.set(key,v);return v}
// ===== 布料／髮束物理（只影響畫面）：一串節點，錨點跟著角色，其餘受重力、慣性、往後飄的力；
// 停頓（hitstop）時 G.frame 不前進，布料跟著定格。倒影用 rk 讀本尊的狀態；殘影、頭像沒有狀態，回傳 null 改用擺動公式。
const RIBS=new WeakMap();
function ribbon(f,id,A,n,L,g,b,fx,fy){
 const live=f===p1||f===p2,src=live?f:f.rk;if(!src||f.st==='ko'||f.st==='down')return null;
 const sx=(f.sc||1)*(ART?1.02:1),sy=(f.sc||1)*(ART?1.05:1),ax=f.x+A[0]*sx,ay=f.y+A[1]*sy;
 let S=RIBS.get(src);if(!S){if(!live)return null;S={};RIBS.set(src,S)}
 let r=S[id];
 if(live){
  if(!r||Math.hypot(r.p[0][0]-ax,r.p[0][1]-ay)>60||G.frame-r.fr>4||G.frame<r.fr){r={fr:G.frame,p:[],q:[]};for(let i=0;i<=n;i++){const P=[ax+f.dir*fx*i*L*(1-i*.04),ay+fy*i*L+Math.max(0,1-Math.abs(fy))*i*i*L*.09];r.p.push(P);r.q.push(P.slice())}S[id]=r}
  else if(r.fr!==G.frame){r.fr=G.frame;const p=r.p,q=r.q;p[0]=[ax,ay];q[0]=[ax,ay];
   for(let i=1;i<=n;i++){const P=p[i],Q=q[i],vx=(P[0]-Q[0])*.9,vy=(P[1]-Q[1])*.9;Q[0]=P[0];Q[1]=P[1];const ph=G.frame*.27+i*1.6+id.length*2.3;P[0]+=vx-f.dir*b*(1+.6*Math.sin(ph));P[1]+=vy+g+Math.sin(ph*1.3+1)*b*.9}
   for(let it=0;it<3;it++)for(let i=1;i<=n;i++){const a=p[i-1],c=p[i],dx=c[0]-a[0],dy=c[1]-a[1],dl=Math.hypot(dx,dy)||1,e=(dl-L)/dl;if(i===1){c[0]-=dx*e;c[1]-=dy*e}else{a[0]+=dx*e*.5;a[1]+=dy*e*.5;c[0]-=dx*e*.5;c[1]-=dy*e*.5}}
   for(let i=1;i<=n;i++)if(p[i][1]>GY-1)p[i][1]=GY-1}
 }else if(!r)return null;
 return r.p.map(P=>[(P[0]-f.x)/sx,(P[1]-f.y)/sy])}
// 受擊姿勢：剛被打中那一下記住是不是下段／中段攻擊（之後對手換招也不會改）
const HITK=new WeakMap();
function hitLow(f){const k=f.rk||f;let v=HITK.get(k);if(!v){v={st:'',lo:0};HITK.set(k,v)}
 if(!f.rk&&(f===p1||f===p2)){if(f.st==='hit'&&v.st!=='hit'){const o=f===p1?p2:p1,a=o&&o.atk;v.lo=a&&(a.low||a.key==='sweep'||a.key==='dlk'||(a.h!=null&&a.h>-48))?1:0}v.st=f.st}
 return v.lo}
const IK=(A,B,l1,l2,s)=>{const dx=B[0]-A[0],dy=B[1]-A[1],dd=Math.hypot(dx,dy)||1;if(dd>=l1+l2-.5)return[A[0]+dx*l1/(l1+l2),A[1]+dy*l1/(l1+l2)];const a=(l1*l1-l2*l2+dd*dd)/(2*dd),h=Math.sqrt(Math.max(0,l1*l1-a*a));return[A[0]+dx*a/dd-dy/dd*h*s,A[1]+dy*a/dd+dx/dd*h*s]};
function drawF(f){
 const d=f.dir,ch=f.ch,w=ch.w,li=chi(ch),AL=altOf(f),L=AL?LOOKA[li]:LOOK[li],CC=AL?L.col:ch.col,CC2=AL?L.col2:ch.col2,GA=ctx.globalAlpha,fl=!!f.tint||hitWhite(f),C=c=>f.tint||(fl?tsh(c,.7):c),OUT='#0c0c1c';
 if(!f.ns){ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(f.x,GY+3,Math.max(10,30-(GY-f.y)*.08),7,0,0,6.3);ctx.fill()}
 ctx.save();ctx.translate(f.x+(f.st==='hit'&&G.hitstop>0?(G.si&1?1:-1)*Math.min(5,1.2+G.hitstop*.4):0),f.y); // 停頓中被打的一方左右交替抖動，停頓越長抖越大
 if(f.st==='ko'){const k=Math.min(1.5,f.kt*.1);ctx.translate(0,-7*k);ctx.rotate(-d*k)}
 if(f.st==='down'){const k=1.5*Math.min(1,f.dt/16);ctx.translate(0,-7*k);ctx.rotate(-d*k)}
 if(f.sc)ctx.scale(f.sc,f.sc);
 if(ART){ctx.scale(1.02,1.05);const q=squash(f);if(q)ctx.scale(q[0],q[1])}
 ctx.lineCap='round';ctx.lineJoin='round';
 let hip=-52,sh=-98+Math.sin(G.frame*.12)*1.5,ln=0,ff=[18,0],bf=[-18,0],fh=FEM[li]===1?[38,-95]:[38,-103],bh=FEM[li]===1?[16,-78]:[24,-99],kl=0,trk=null; // 女性角色：前手前伸、後手放低的開放架式
 const a=f.atk;
 if(f.st==='walk'){const s=Math.sin(f.walk)*16,c=Math.cos(f.walk);ff=[14+s,-Math.max(0,c)*8];bf=[-14-s,-Math.max(0,-c)*8];sh+=Math.abs(Math.sin(f.walk))*-1.5}
 if(f.y<GY-2){ff=[24,-28];bf=[-4,-14]}
 if(f.st==='block'){if(f.bc){hip=-42;sh=-84;ff=[26,0];bf=[-22,0];fh=[24,-104];bh=[14,-92]}else{ff=[22,0];bf=[-20,0];fh=[20,-110];bh=[12,-98]}}
 if(f.st==='hit'){if(hitLow(f)){ln=10;hip=-47;sh=-86;fh=[20,-66];bh=[12,-60];ff=[16,0];bf=[-22,0]}else{ln=-16;fh=[2,-76];bh=[-28,-86];ff=[12,0];bf=[-22,0]}} // 下段／中段：彎腰抱肚；上段：頭往後仰、手甩開
 if(f.st==='ko'||f.st==='down'){const k=f.st==='ko'?Math.min(1,f.kt/15):Math.min(1,f.dt/16),M=(a,b)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];fh=M([-4,-80],[-6,-146]);bh=M([-24,-72],[-16,-128]);ff=M([12,0],[8,-10]);bf=M([-20,0],[-12,-2]);ln=-4*k} // 躺平：手攤到頭上、一腳膝蓋微彎
 if(f.st==='dash'){ln=f.dd===d?10:-10;ff=[26,0];bf=[-26,0]}
 if(f.st==='atk'&&a){
  const tot=a.su+a.ac,e=f.t<=a.su?(ART?antic(f.t/Math.max(1,a.su)):f.t/a.su*.7):f.t<=tot?(ART&&f.t===a.su+1?1.08:1):Math.max(0,1-(f.t-tot)/a.rc),k=a.key;
  if(a.anim&&ANIM[a.anim]){const q=ANIM[a.anim](a,e,f.t<=a.su?0:Math.min(1,(f.t-a.su)/Math.max(1,a.ac)),f,hip,sh);if(q.hip!=null)hip=q.hip;if(q.sh!=null)sh=q.sh;if(q.ff)ff=q.ff;if(q.bf)bf=q.bf;if(q.fh)fh=q.fh;if(q.bh)bh=q.bh;if(q.ln!=null)ln=q.ln;kl=q.kl?1:0}
  else if(k==='lp'||k==='hp'||k==='ap'||k==='ahp'||k==='blp'||k==='bhp'||k==='lunge'||k==='jab'){ln=(k==='hp'?10:k==='lunge'?20:6)*e;fh=[34+(a.r-34)*e,k==='lunge'?-92:-86]}
  else if(k==='lk'||k==='hk'||k==='spin'||k==='push'||k==='flip'){kl=1;ln=-8*e;ff=[16+(a.r-16)*e,(k==='spin'?-70:a.h)*e]}
  else if(k==='ak'||a.dive){kl=1;ln=-6*e;ff=[20+(a.r-20)*e,-28-6*e];bf=[-6,-12]}
  else if(k==='upper'||(k==='sp3'&&a.lift)){ln=8*e;fh=[22+8*e,-98-48*e]}
  else if(k==='dlk'){kl=1;hip=-34;sh=-76;ff=[16+(a.r-16)*e,-8];bf=[-20,0];fh=[26,-70];bh=[12,-60]}
  else if(k==='dhp'){hip=-40;sh=-80+(-10*e);ln=6*e;fh=[24+8*e,-84-36*e];bh=[14,-64];ff=[24,0];bf=[-22,0]}
  else if(k==='sweep'){kl=1;hip=-26;sh=-62;ff=[16+(a.r-16)*e,-4];bf=[-20,0];fh=[26,-58];bh=[10,-48]}
  else if(a.counter){hip=-46;sh=-92;fh=[30,-100];bh=[26,-82];ff=[28,0];bf=[-26,0]}
  else if(a.around){ln=0;fh=[40,-96-10*e];bh=[-34,-96-10*e]}
  else if(a.type==='strike'){ln=-4*e;fh=[8,-104-40*e];bh=[-4,-92-30*e]}
  else if(k==='th'||k==='th2'||(k==='sp3'&&a.throw)||(a.throw&&!a.vx)){ln=12*e;fh=[40+14*e,-90];bh=[34+14*e,-80]}
  else if(a.type==='proj'){ln=10*e;fh=[30+40*e,-80];bh=[24+40*e,-84]}
  else{ln=22*e;hip=-48;fh=[30+(a.r-30)*e,-90];bh=[10,-70];ff=[22,0];bf=[-22,0]}
  if(a.type!=='proj'&&a.type!=='strike'&&!a.counter&&f.t>=a.su-1&&f.t<=tot+3){const E=kl?ff:fh;trk=[f.x+E[0]*d,f.y+E[1]]}
 }
 let stR=0;if(ch.staff&&f.st==='atk'&&a&&!kl&&!a.counter&&!a.throw&&!a.dive&&a.key!=='upper'&&a.key!=='sp3'&&a.type!=='proj'){const tt=a.su+a.ac,e2=f.t<=a.su?f.t/a.su*.7:f.t<=tt?1:Math.max(0,1-(f.t-tt)/a.rc),rch=24+(a.r-24)*e2,yy=Math.max(-104,Math.min(-24,a.h||-80));fh=[Math.min(rch,60),yy];bh=[fh[0]-24,yy+4];stR=Math.max(0,rch-60)}
 if(f.st==='idle'){const b=Math.sin(G.frame*.11+(f.side?1.3:0))*1.8;hip+=b*.9;sh+=b;fh=[fh[0],fh[1]+b];bh=[bh[0],bh[1]+b]}
 {const pz=f.pose||(f.st==='win'?'win':(G.phase==='intro'&&f.st==='idle'&&G.pt>20?'intro':null));if(pz){const q=POSE(li,pz,f);hip=q[0];sh=q[1];ff=q[2];bf=q[3];fh=q[4];bh=q[5];ln=q[6]}}
 if(f.st==='atk'&&f.hit&&a&&a.cn&&f.t>a.su){ctx.save();ctx.strokeStyle='#7fe3ff';ctx.globalAlpha=.4+.3*Math.sin(G.frame*.9);ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(0,-1,34,8,0,0,6.3);ctx.stroke();ctx.restore()} // 可取消：腳下的光圈
 // 氣槽光環
 // 氣槽光環：腳下的光圈＋沿身體往上竄的火焰（滿氣時更多更亮）
 if(f.mt>=50&&f.st!=='ko'){const hi=f.mt>=100,n=hi?9:5,t=G.frame,cs=hi?CC2:CC;ctx.save();ctx.globalCompositeOperation='lighter';
  const g=ctx.createRadialGradient(0,-2,2,0,-2,hi?54:40);g.addColorStop(0,rgba(hex6(CC),hi?.5:.3));g.addColorStop(1,rgba(hex6(CC),0));ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,-2,hi?54:40,10,0,0,6.3);ctx.fill();
  for(let k=0;k<n;k++){const ph=(t*.035+k/n)%1,x=Math.sin(k*2.39+t*.07)*(16+k%3*6)*(1-ph*.5),y=-4-ph*(hi?132:100),z=(1-ph)*(hi?13:9)+2;ctx.globalAlpha=Math.sin(ph*Math.PI)*(hi?.55:.32);ctx.fillStyle=k%3?CC:cs;ctx.beginPath();ctx.moveTo(x,y-z*2.4);ctx.quadraticCurveTo(x+z,y-z*.3,x,y+z);ctx.quadraticCurveTo(x-z,y-z*.3,x,y-z*2.4);ctx.fill()}
  ctx.restore()}
 const R=p=>[p[0]*d,p[1]];
 const MT=k=>{const t=MATS[li];if(t&&t[k])return t[k];if(k==='shoe'){const q=rgbOf(L.shoe);return q[0]+q[1]+q[2]<240?'leather':null}return null};
 const K=LOOK2[li],dt=!fl&&!f.lo&&!(QM===3||(QM===0&&QA>=2)); // 省電畫質、地面倒影不畫明暗細節
 // ===== 光影：主光在角色前上方（跟著面向翻轉，和手繪點陣格鬥角色一樣），身後有場景色的輪廓光 =====
 const LD=[d*.5,-.866],RD=[-d*.94,-.34],OLW=.8,OUTX=1.2,SIL='#0e0912',OW=1.75,IW=1;
 let PS=0,BK=0,lx=LD[0],ly=LD[1],rx=RD[0],ry=RD[1];
 // 進入旋轉／縮放過的座標系（拳頭、鞋子）時，把光線方向換算成區域座標
 const setL=(th,sx,sy)=>{const c=Math.cos(th),s=Math.sin(th),tr=(x,y)=>{const X=(x*c+y*s)/sx,Y=(-x*s+y*c)/sy,l=Math.hypot(X,Y)||1;return[X/l,Y/l]};[lx,ly]=tr(LD[0],LD[1]);[rx,ry]=tr(RD[0],RD[1])},resetL=()=>{lx=LD[0];ly=LD[1];rx=RD[0];ry=RD[1]};
 // 一塊身體：第 0 輪只描剪影外框；第 1 輪上色：深陰影→陰影→底色（往光源位移的同一形狀）→受光側高光→背後輪廓光→細內線
 const part=(p,c0,s,m)=>{
  if(!PS){ctx.strokeStyle=SIL;ctx.lineWidth=OW*2;ctx.stroke(p);return}
  const c=BK?tsh(c0,-.26):c0,cc=C(c);ctx.fillStyle=cc;
  if(!dt){ctx.fill(p);if(!f.tint&&!f.lo){ctx.strokeStyle=tln(c);ctx.lineWidth=IW;ctx.stroke(p)}return}
  const a=s*.13,b=s*.3,h=Math.max(.7,s*.1),r=Math.max(.5,s*.045);
  ctx.save();ctx.clip(p);
  if(s<8){ctx.fillStyle=tsh(c,-.4);ctx.fill(p);ctx.translate(lx*(a+b),ly*(a+b));ctx.fillStyle=cc;ctx.fill(p);ctx.restore()} // 小塊（拳、耳、帶結）只分兩階
  else{ctx.fillStyle=tsh(c,-.6);ctx.fill(p);
  ctx.translate(lx*a,ly*a);ctx.fillStyle=tsh(c,-.34);ctx.fill(p);
  ctx.translate(lx*b,ly*b);ctx.fillStyle=cc;ctx.fill(p);
  ctx.clip(p);ctx.fillStyle=tsh(c,.3);ctx.fill(p);
  ctx.translate(-lx*(a+b+h),-ly*(a+b+h));ctx.fillStyle=cc;ctx.fill(p);ctx.restore();
  if(!BK&&s>=10){ctx.save();ctx.clip(p);ctx.translate(-rx*r,-ry*r);ctx.globalAlpha*=.8;ctx.strokeStyle=trim(c);ctx.lineWidth=r*2;ctx.stroke(p);ctx.restore()}}
  if(m){ctx.save();ctx.clip(p);const k=s*(m==='metal'?.16:.12);
   if(m==='metal'){ctx.save();ctx.translate(-lx*s*.38,-ly*s*.38);ctx.strokeStyle='rgba(10,12,24,.32)';ctx.lineWidth=Math.max(1,s*.1);ctx.stroke(p);ctx.restore()}
   ctx.translate(-lx*k,-ly*k);ctx.strokeStyle=m==='metal'?'rgba(255,255,255,.9)':tsh(c,.55);ctx.globalAlpha*=m==='metal'?1:.65;ctx.lineWidth=m==='metal'?1.2:.9;ctx.stroke(p);ctx.restore()}
  ctx.strokeStyle=tln(c);ctx.lineWidth=IW;ctx.stroke(p)};
 // 細線（衣褶、肌肉分界）：只在上色輪、有明暗細節時畫
 const crease=(c,wd,pts)=>{if(!PS||!dt)return;ctx.strokeStyle=c;ctx.lineWidth=wd;ctx.beginPath();for(const q of pts){ctx.moveTo(q[0],q[1]);if(q.length===4)ctx.lineTo(q[2],q[3]);else ctx.quadraticCurveTo(q[2],q[3],q[4],q[5])}ctx.stroke()};
 // 線段（腰帶、頭帶、髮束）：身體用時第 0 輪描剪影；裝飾用時（DECO）自己帶外框
 let DECO=0;
 const seg=(p,q,wd,c)=>{ctx.lineCap='round';if(!PS||DECO){ctx.strokeStyle=PS?OUT:SIL;ctx.lineWidth=wd*w+(PS?2.4:OW*2);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();if(!PS)return}
  const cc=C(BK?tsh(c,-.26):c);ctx.strokeStyle=cc;ctx.lineWidth=wd*w;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();
  if(dt){const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,o=wd*w*.28,nx=(q[1]-p[1])/l*o,ny=-(q[0]-p[0])/l*o,sg=nx*LD[0]+ny*LD[1]>0?1:-1;ctx.strokeStyle=tsh(c,-.4);ctx.lineWidth=wd*w*.36;ctx.beginPath();ctx.moveTo(p[0]-nx*sg,p[1]-ny*sg);ctx.lineTo(q[0]-nx*sg,q[1]-ny*sg);ctx.stroke();ctx.strokeStyle=tsh(c,.32);ctx.lineWidth=Math.max(.6,wd*w*.16);ctx.beginPath();ctx.moveTo(p[0]+nx*sg*1.2,p[1]+ny*sg*1.2);ctx.lineTo(q[0]+nx*sg*1.2,q[1]+ny*sg*1.2);ctx.stroke()}};
 // 有肌肉線條的肢段：P→Q，兩端半徑 a、b；o1／o2＝左右兩側曲線的控制點 [沿肢段位置, 離中線距離, 位置, 距離]
 const mpath=(P,Q,a,b,o1,o2)=>{const dx=Q[0]-P[0],dy=Q[1]-P[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,an=Math.atan2(ny,nx),p=new Path2D(),q=(t,s)=>[P[0]+dx*t+nx*s,P[1]+dy*t+ny*s];
  let A=q(0,a),B=q(o1[0],o1[1]),E=q(o1[2],o1[3]),Z=q(1,b);p.moveTo(A[0],A[1]);p.bezierCurveTo(B[0],B[1],E[0],E[1],Z[0],Z[1]);p.arc(Q[0],Q[1],b,an,an-Math.PI,true);
  B=q(o2[2],-o2[3]);E=q(o2[0],-o2[1]);Z=q(0,-a);p.bezierCurveTo(B[0],B[1],E[0],E[1],Z[0],Z[1]);p.arc(P[0],P[1],a,an+Math.PI,an,true);p.closePath();return p};
 const limb=(P,Q,a,b,m,c)=>{const s1=[.3,a+(b-a)*.3+m*1.4,.7,a+(b-a)*.7+m*1.4];part(mpath(P,Q,a,b,s1,s1),c,(a+b)*.8)};
 // 彎曲內側（前臂／小腿折向的那一側）：+1＝肢段左法線那側
 const side=(P,Q,T,df)=>{const dx=Q[0]-P[0],dy=Q[1]-P[1],l=Math.hypot(dx,dy)||1,v=(-dy*(T[0]-Q[0])+dx*(T[1]-Q[1]))/l;return Math.abs(v)>2?(v>0?1:-1):((-dy*df[0]+dx*df[1])>=0?1:-1)};
 const lerp=(P,Q,t)=>[P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t];
 // 拳頭／張開的手掌（放氣功、推掌）：沿前臂方向，指節、拇指
 const fist=(H,E,open)=>{const ux=H[0]-E[0],uy=H[1]-E[1],th=Math.atan2(uy,ux),gs=(K.gl||1)*(soft?.94:1.02),sy=ux*d>=0?1:-1;ctx.save();ctx.translate(H[0],H[1]);ctx.rotate(th);ctx.scale(w*gs,w*gs*sy);setL(th,w*gs,w*gs*sy);
  const p=new Path2D();
  if(open){p.moveTo(-3,6);p.lineTo(-3.4,-3);p.quadraticCurveTo(-3.6,-15,-.6,-16.6);p.quadraticCurveTo(3.4,-17.4,4.6,-13.5);p.lineTo(4.8,-5);p.quadraticCurveTo(8.6,-9.4,10.4,-7.4);p.quadraticCurveTo(10.6,-5.4,6.6,-.4);p.quadraticCurveTo(6,6.4,1,7);p.closePath()}
  else{p.moveTo(-3,-5.4);p.lineTo(4.4,-6.6);p.quadraticCurveTo(11,-7,11.4,-2);p.lineTo(11.4,3);p.quadraticCurveTo(11,7.2,5.2,7.2);p.lineTo(-3,5.8);p.closePath()}
  part(p,L.hand,11,MT('hand'));
  if(PS&&dt&&!open){ctx.strokeStyle=tsh(BK?tsh(L.hand,-.26):L.hand,.38);ctx.lineWidth=.8;ctx.beginPath();for(const y of[-4.8,-1.6,1.6,4.6]){ctx.moveTo(10,y-1.2);ctx.quadraticCurveTo(11.3,y,10.2,y+1.2)}ctx.stroke()}
  if(PS&&!fl){ctx.strokeStyle=tln(BK?tsh(L.hand,-.26):L.hand);ctx.lineWidth=.8;ctx.beginPath();
   if(open){for(const x of[.4,2.4])ctx.moveTo(x,-14.5),ctx.lineTo(x,-6)}else{for(const y of[-3.2,.2,3.6]){ctx.moveTo(8,y);ctx.quadraticCurveTo(10,y-.3,11.2,y+.2)}ctx.moveTo(4,-6.4);ctx.quadraticCurveTo(5.2,-3,4.6,6.8)}ctx.stroke();
   if(!open){const t=new Path2D();t.moveTo(-.5,-6.4);t.quadraticCurveTo(5,-6.2,8.4,-2.4);t.quadraticCurveTo(8.6,-.4,6.6,-.6);t.quadraticCurveTo(3,-3,-1,-2.6);t.closePath();part(t,L.hand,4)}}
  ctx.restore();resetL()};
 // 護腕
 const cuff=(E,H,c)=>{if(!c)return;const A=lerp(E,H,.6),B=lerp(E,H,.92);limb(A,B,4.9*w,4.5*w,.2*w,c);if(PS&&dt){const M=lerp(A,B,.5),ux=B[0]-A[0],uy=B[1]-A[1],l=Math.hypot(ux,uy)||1,nx=-uy/l*4.6*w,ny=ux/l*4.6*w;ctx.strokeStyle=tsh(c,-.45);ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(M[0]+nx,M[1]+ny);ctx.lineTo(M[0]-nx,M[1]-ny);ctx.stroke()}};
 const joint=(P,r)=>{ctx.fillStyle=C('#2a2e38');ctx.strokeStyle=OUT;ctx.lineWidth=1;ctx.beginPath();ctx.arc(P[0],P[1],r,0,6.3);ctx.fill();ctx.stroke();if(dt){ctx.strokeStyle='#8a92a6';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(P[0],P[1],r*.62,Math.PI*1.1,Math.PI*1.9);ctx.stroke();ctx.fillStyle=L.hb||'#7fe3ff';ctx.beginPath();ctx.arc(P[0],P[1],r*.28,0,6.3);ctx.fill()}};
 const openHand=a&&f.st==='atk'&&(a.type==='proj'||a.anim==='palm'||a.anim==='apalm');
 // 手臂：上臂外側是三角肌→三頭肌，內側是二頭肌；前臂靠手肘粗、手腕細
 const arm=(sx,hnd,front)=>{const A=[ln+sx*(soft?.82:1),sh+3],E=IK(A,hnd,24,24,1),Sl=R(A),El=R(E),H=R(hnd),SL=soft?.78:YNG?.93:1,ra=7.6*w*SL,rb=5.3*w*SL,fa=5.8*w*SL,fb=3.9*w*SL;
  const UO=[.06,ra*1.36,.55,rb*1.4],UI=[.38,ra*.92,.7,rb*1.52],iu=side(Sl,El,H,[0,1]);
  // 先畫前臂、再畫上臂：手肘由上臂的末端蓋住，看起來是手肘而不是一顆球形關節
  const FO=[.2,fa*1.38,.55,fb*1.5],FI=[.16,fa*1.12,.6,fb*1.2],ifr=side(El,H,[H[0]+(H[0]-El[0]),H[1]+(H[1]-El[1])],[0,-1]);
  part(ifr>0?mpath(El,H,fa,fb,FO,FI):mpath(El,H,fa,fb,FI,FO),L.fa,(fa+fb)*.8,MT('fa'));
  part(iu>0?mpath(Sl,El,ra,rb,UI,UO):mpath(Sl,El,ra,rb,UO,UI),L.ua,(ra+rb)*.8,MT('ua'));
  if(L.ua===L.skin&&!soft){const ux=El[0]-Sl[0],uy=El[1]-Sl[1],l=Math.hypot(ux,uy)||1,nx=-uy/l*iu,ny=ux/l*iu,q=(t,s)=>[Sl[0]+ux*t+nx*s,Sl[1]+uy*t+ny*s],a1=q(.32,ra*.15),a2=q(.62,rb*.3),a3=q(.85,rb*.2),b1=q(.1,-ra*.55),b2=q(.3,-ra*.2),b3=q(.42,-ra*.62);crease(tsh(L.skin,-.42),.8,[[a1[0],a1[1],a2[0],a2[1],a3[0],a3[1]],[b1[0],b1[1],b2[0],b2[1],b3[0],b3[1]]])}
  if(PS&&dt){const ux=(El[0]-Sl[0])/24,uy=(El[1]-Sl[1])/24,vx=(H[0]-El[0]),vy=(H[1]-El[1]),vl=Math.hypot(vx,vy)||1,nx=-uy*iu,ny=ux*iu,bend=1-(ux*vx+uy*vy)/vl;
   if(bend>.15){const c=tsh(BK?tsh(L.fa,-.26):L.fa,-.45),a1=[El[0]-ux*4+nx*fa*.8,El[1]-uy*4+ny*fa*.8],a2=[El[0]+nx*fa*.25,El[1]+ny*fa*.25],a3=[El[0]+vx/vl*4+nx*fa*.8,El[1]+vy/vl*4+ny*fa*.8];crease(c,.9,[[a1[0],a1[1],a2[0],a2[1],a3[0],a3[1]]]);
    if(!BK){ctx.fillStyle=tsh(L.fa,.35);ctx.globalAlpha*=.7;ctx.beginPath();ctx.ellipse(El[0]-nx*fa*.55,El[1]-ny*fa*.55,1.6,1.1,0,0,6.3);ctx.fill();ctx.globalAlpha/=.7}}
   if(L.fa===L.skin){const q=t=>[El[0]+vx*t,El[1]+vy*t],b1=q(.12),b2=q(.42),b3=q(.7),o=-ifr*fa*.45,ox=-vy/vl*o,oy=vx/vl*o;crease(tsh(L.skin,-.4),.75,[[b1[0]+ox,b1[1]+oy,b2[0]+ox*1.3,b2[1]+oy*1.3,b3[0]+ox*.6,b3[1]+oy*.6]])}}
  if(PS&&!fl&&!f.lo){const ux=(H[0]-El[0])/24,uy=(H[1]-El[1])/24,nx=-uy,ny=ux,ix=c=>BK?tsh(c,-.26):c;
   if(li===2||li===9||li===17){const c=li===17?'#e8e0d0':tsh(L.fa,-.42);if(li===17){const bp=mpath(lerp(El,H,.25),lerp(El,H,.62),fa*.96,fb*1.18,[.5,fa*1.08,.5,fb*1.25],[.5,fa*1.08,.5,fb*1.25]);part(bp,ix(c),5)}
    ctx.strokeStyle=li===17?tsh('#e8e0d0',-.35):c;ctx.lineWidth=.8;ctx.beginPath();for(let t=li===17?.28:.2;t<(li===17?.6:.85);t+=.09){const q=lerp(El,H,t),r0=fa+(fb-fa)*t;ctx.moveTo(q[0]+nx*r0-ux*1.5,q[1]+ny*r0-uy*1.5);ctx.lineTo(q[0]-nx*r0+ux*1.5,q[1]-ny*r0+uy*1.5)}ctx.stroke()}
   if(li===15){const A=lerp(El,H,.3),B=lerp(El,H,.82),bp=mpath(A,B,fa*1.02,fb*1.22,[.4,fa*1.1,.7,fb*1.3],[.4,fa*1.1,.7,fb*1.3]);part(bp,ix('#6b4226'),6,'leather');if(dt){ctx.strokeStyle='#e8dcc0';ctx.lineWidth=.7;ctx.beginPath();for(let t=.38;t<.8;t+=.1){const q=lerp(El,H,t);ctx.moveTo(q[0]+nx*2,q[1]+ny*2);ctx.lineTo(q[0]-nx*2+ux*2.5,q[1]-ny*2+uy*2.5)}ctx.stroke()}}
   if(li===13&&dt){const sx=(El[0]-Sl[0])/24,sy=(El[1]-Sl[1])/24;ctx.strokeStyle=ix('#2a9d8f');ctx.lineWidth=1.6;ctx.beginPath();for(const t of[.42,.56]){const q=lerp(Sl,El,t),r0=ra+(rb-ra)*t;ctx.moveTo(q[0]-sy*r0*.95,q[1]+sx*r0*.95);ctx.lineTo(q[0]+sy*r0*.95,q[1]-sx*r0*.95)}ctx.stroke();ctx.fillStyle=ix('#2a9d8f');const q=lerp(Sl,El,.49);ctx.beginPath();ctx.moveTo(q[0]-sx*2.6,q[1]-sy*2.6);ctx.lineTo(q[0]+sy*2.2,q[1]-sx*2.2);ctx.lineTo(q[0]+sx*2.6,q[1]+sy*2.6);ctx.lineTo(q[0]-sy*2.2,q[1]+sx*2.2);ctx.fill()}}
  if(PS&&!fl&&li===11){joint(El,4*w);const m=lerp(El,H,.5),ux=(H[0]-El[0])/24,uy=(H[1]-El[1])/24;crease(tsh(L.fa,-.5),1,[[m[0]-uy*fa,m[1]+ux*fa,m[0]+uy*fa,m[1]-ux*fa]])}
  if(PS&&dt&&li===1&&!BK){ctx.fillStyle='#eef4ff';for(const t of[.35,.6]){const q=lerp(El,H,t);ctx.beginPath();ctx.arc(q[0]+d*.5,q[1]-1.5,1.1,0,6.3);ctx.fill()}}
  cuff(El,H,K.wrap);fist(H,El,openHand&&(front||a.type==='proj'))};
 // 鞋子：跟著小腿角度轉，有鞋底
 const shoe=(F,Kn)=>{let sx=F[0]-Kn[0],sy=F[1]-Kn[1];const l=Math.hypot(sx,sy)||1;sx/=l;sy/=l;let fx=(d>0?sy:-sy)*.55+d*.45,fy=(d>0?-sx:sx)*.55;
  const th=Math.atan2(fy,fx),ys=d*(fx*d>=0?1:-1);ctx.save();ctx.translate(F[0],F[1]);ctx.rotate(th);ctx.scale(w,w*ys);setL(th,w,w*ys);
  const p=new Path2D();p.moveTo(-6.5,-5.5);p.quadraticCurveTo(2,-8.6,7.5,-5.4);p.quadraticCurveTo(16,-3.4,17,1);p.quadraticCurveTo(17,4.8,12.5,4.8);p.lineTo(-6.5,4.8);p.quadraticCurveTo(-8.6,0,-6.5,-5.5);p.closePath();
  part(p,L.shoe,9,MT('shoe'));
  if(PS&&!fl){ctx.save();ctx.clip(p);ctx.fillStyle=BK?tsh(K.sole,-.26):K.sole;ctx.fillRect(-10,2,29,4);ctx.restore();
   if(dt){ctx.strokeStyle=tsh(L.shoe,-.5);ctx.lineWidth=.9;ctx.beginPath();if(K.tabi){ctx.moveTo(11.5,-2.5);ctx.lineTo(11.5,3)}else if(K.lace){for(const x of[1,4,7]){ctx.moveTo(x,-6);ctx.lineTo(x+2.2,-3.2)}}else{ctx.moveTo(-2,-6.4);ctx.quadraticCurveTo(4,-4,9,-4.6)}ctx.stroke()}
   if(dt&&!K.tabi){ctx.fillStyle=tsh(BK?tsh(L.shoe,-.26):L.shoe,-.62);ctx.beginPath();ctx.ellipse(-2.4,-5.4,4.2,1.3,-.08,0,6.3);ctx.fill();ctx.strokeStyle=tsh(L.shoe,-.35);ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(8.6,-4.9);ctx.quadraticCurveTo(12.4,-1.6,11.4,3.6);ctx.stroke()}
   ctx.strokeStyle=tln(L.shoe);ctx.lineWidth=IW;ctx.stroke(p)}
  ctx.restore();resetL()};
 // 腿：大腿前側股四頭肌、後側膕旁肌；小腿肚在後；寬褲在褲管、膝蓋處有褶
 const leg=(foot,back)=>{const Hh=[back?-3:3,hip],Kk=IK(Hh,foot,28,28,-1),Hl=R(Hh),Kl=R(Kk),F=R(foot),bg=K.bag,SL=soft?.9:YNG?.96:1,ra=8.6*w*Math.pow(bg,.7)*SL,rb=5.9*w*Math.min(bg,1.12)*SL,ka=6.2*w*Math.min(bg,1.08)*SL,kb=(bg>1.1?5.6:4.1)*w*SL;
  const ih=side(Hl,Kl,F,[-d,0]),TQ=[.25,ra*1.1,.62,rb*1.42],TH=[.3,ra*.96,.72,rb*1.12];
  // 先畫小腿、再畫大腿：膝蓋由大腿末端蓋住（不再有球形關節圈），短褲褲管也正確蓋在腿上
  const ic=side(Kl,F,[Kl[0]+(Kl[0]-Hl[0]),Kl[1]+(Kl[1]-Hl[1])],[-d,0]),CA=bg>1.1?[.3,ka*1.25,.75,kb*1.35]:[.2,ka*1.48,.55,kb*1.42],SH=bg>1.1?[.3,ka*1.12,.75,kb*1.3]:[.3,ka*1.02,.7,kb*1.05];
  part(ic>0?mpath(Kl,F,ka,kb,SH,CA):mpath(Kl,F,ka,kb,CA,SH),L.sn,(ka+kb)*.8,MT('sn'));
  part(ih>0?mpath(Hl,Kl,ra*.8,rb,TH,TQ):mpath(Hl,Kl,ra*.8,rb,TQ,TH),L.th,(ra+rb)*.8,MT('th'));
  if(PS&&dt){const ux=(Kl[0]-Hl[0])/28,uy=(Kl[1]-Hl[1])/28,nx=-uy*ih,ny=ux*ih,sc=BK?tsh(L.sn,-.26):L.sn;
   if(!BK){ctx.fillStyle=tsh(sc,.3);ctx.globalAlpha*=.75;ctx.beginPath();ctx.ellipse(Kl[0]-nx*ka*.62,Kl[1]-ny*ka*.62,2.4,1.6,Math.atan2(uy,ux),0,6.3);ctx.fill();ctx.globalAlpha/=.75}
   const k1=[Kl[0]+nx*ka*.85-ux*3,Kl[1]+ny*ka*.85-uy*3],k2=[Kl[0]+nx*ka*.35,Kl[1]+ny*ka*.35],k3=[Kl[0]+nx*ka*.85+(F[0]-Kl[0])*.12,Kl[1]+ny*ka*.85+(F[1]-Kl[1])*.12];crease(tsh(sc,-.45),.9,[[k1[0],k1[1],k2[0],k2[1],k3[0],k3[1]]]);
   if(L.sn===L.skin){const s1=lerp(Kl,F,.2),s2=lerp(Kl,F,.75);crease(tsh(L.skin,-.35),.7,[[s1[0]-nx*ka*.4,s1[1]-ny*ka*.4,s2[0]-nx*kb*.5,s2[1]-ny*kb*.5]])}}
  if(PS&&dt&&L.th!==L.skin){const sc=tsh(BK?tsh(L.th,-.26):L.th,-.34),o=-ih,ux=(Kl[0]-Hl[0])/28,uy=(Kl[1]-Hl[1])/28,nx=-uy*o,ny=ux*o,a=[Hl[0]+nx*ra*.45+ux*4,Hl[1]+ny*ra*.45+uy*4],b=[Kl[0]+nx*rb*.6,Kl[1]+ny*rb*.6];ctx.setLineDash([2.2,1.6]);crease(sc,.7,[[a[0],a[1],b[0],b[1]]]);ctx.setLineDash([]);
   if(L.sn===L.th&&bg>1.1){const c=lerp(Kl,F,.88),vx=(F[0]-Kl[0])/28,vy=(F[1]-Kl[1])/28,mx=-vy*kb*1.05,my=vx*kb*1.05;crease(tsh(L.sn,-.5),1.4,[[c[0]+mx,c[1]+my,c[0]-mx,c[1]-my]]);crease(tsh(L.sn,.22),.7,[[c[0]+mx-vx*1.6,c[1]+my-vy*1.6,c[0]-mx-vx*1.6,c[1]-my-vy*1.6]])}}
  if(PS&&dt){const fc=tsh(BK?tsh(L.th,-.26):L.th,-.46),M=lerp(Hl,Kl,.82),N=lerp(Kl,F,.18),ux=Kl[0]-Hl[0],uy=Kl[1]-Hl[1],l=Math.hypot(ux,uy)||1,nx=-uy/l,ny=ux/l;
   if(bg>1.1)crease(fc,.9,[[M[0]+nx*ra*.6,M[1]+ny*ra*.6,M[0]+ux*.08,M[1]+uy*.08,Kl[0]-nx*rb*.5,Kl[1]-ny*rb*.5],[lerp(Hl,Kl,.35)[0]-nx*ra*.5,lerp(Hl,Kl,.35)[1]-ny*ra*.5,lerp(Hl,Kl,.5)[0],lerp(Hl,Kl,.5)[1],lerp(Hl,Kl,.62)[0]+nx*ra*.3,lerp(Hl,Kl,.62)[1]+ny*ra*.3]]);
   else crease(fc,.8,[[M[0]+nx*rb*.7,M[1]+ny*rb*.7,M[0],M[1],M[0]-nx*rb*.5,M[1]-ny*rb*.5]]);
   if(bg>1.1){const sc2=tsh(BK?tsh(L.sn,-.26):L.sn,-.46),A2=lerp(Kl,F,.6),B2=lerp(Kl,F,.82);crease(sc2,.85,[[A2[0]-4*d,A2[1]-2,A2[0],A2[1]+2,A2[0]+4*d,A2[1]],[B2[0]-5*d,B2[1],B2[0],B2[1]+1.5,B2[0]+4*d,B2[1]-1]])}
   void N}
  if(PS&&!fl&&li===11){joint(Kl,4.8*w);const m=lerp(Kl,F,.55),ux=(F[0]-Kl[0])/28,uy=(F[1]-Kl[1])/28;crease(tsh(L.sn,-.5),1,[[m[0]-uy*kb*1.3,m[1]+ux*kb*1.3,m[0]+uy*kb*1.3,m[1]-ux*kb*1.3]])}
  if(PS&&dt&&!f.lo){const vx=(F[0]-Kl[0])/28,vy=(F[1]-Kl[1])/28,nx=-vy,ny=vx;
   if(li===2){ctx.strokeStyle=tsh(BK?tsh(L.sn,-.26):L.sn,-.45);ctx.lineWidth=.8;ctx.beginPath();for(let t=.25;t<.9;t+=.11){const q=lerp(Kl,F,t),r0=ka+(kb-ka)*t;ctx.moveTo(q[0]+nx*r0,q[1]+ny*r0-1.5);ctx.lineTo(q[0]-nx*r0,q[1]-ny*r0+1.5)}ctx.stroke()}
   if(li===18){const o=-ic,ux=(Kl[0]-Hl[0])/28,uy=(Kl[1]-Hl[1])/28;ctx.lineCap='round';ctx.strokeStyle=BK?tsh(L.top2,-.26):L.top2;ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(Hl[0]-uy*o*ra*.55+ux*5,Hl[1]+ux*o*ra*.55+uy*5);ctx.lineTo(Kl[0]-uy*o*rb*.75,Kl[1]+ux*o*rb*.75);ctx.lineTo(F[0]-vy*o*kb*.75-vx*4,F[1]+vx*o*kb*.75-vy*4);ctx.stroke()}}
  // 刃、月：袴／僧褲的直褶
  if(PS&&dt&&(li===12||li===7)){const c=tsh(BK?tsh(L.th,-.26):L.th,-.42),c2=tsh(L.th,.2),ux=(Kl[0]-Hl[0])/28,uy=(Kl[1]-Hl[1])/28,vx=(F[0]-Kl[0])/28,vy=(F[1]-Kl[1])/28;
   for(const j of[-.5,0,.5]){const a=[Hl[0]-uy*ra*j+ux*5,Hl[1]+ux*ra*j+uy*5],b=[Kl[0]-uy*rb*j,Kl[1]+ux*rb*j],e=[F[0]-vy*kb*j*1.1-vx*3,F[1]+vx*kb*j*1.1-vy*3];crease(c,.8,[[a[0],a[1],b[0],b[1]],[b[0],b[1],e[0],e[1]]]);if(!BK)crease(c2,.6,[[a[0]+1.2,a[1],b[0]+1.2,b[1]]])}}
  shoe(F,Kl)};
 const HPl=[0,hip],SHl=[ln*d,sh];let vx=SHl[0]-HPl[0],vy=SHl[1]-HPl[1];const tl=Math.hypot(vx,vy)||1;vx/=tl;vy/=tl;
 const nx=-vy,ny=vx,hw=10.5*w,sw=14*w;
 const soft=FEM[li]===1,YNG=!(li===4||li===13||li===16||ch.boss),MY=YNG&&!soft, // MY：年輕男性（稜角下顎、劍眉、喉結等男性特徵）
 hr=li===1?15:li===2?13:li===4?16:14,HSZ=YNG?1.22:1.12,FK=YNG?HSZ/1.1:HSZ,HR=(li===1?11.4:li===4||li===16?11.8:li===2?10.4:soft?10.2:10.8)*HSZ,hk=HR/hr; // HSZ：頭的大小（配合寬肩大拳的身形，頭不要顯得太小）；FK：五官跟著頭放大 // soft＝女性角色（霜、月、蝶、燼、鏡） // YNG：年輕角色（頭稍大、臉較短）；岩、巫、巨、頭目維持成熟臉
 const hx=ln*d*1.2+d,hy=sh-17;
 // 髮型等多邊形（原本以舊頭身設計，畫在縮放後的頭部座標系裡）
 const poly=(pts,fill,ox,oy)=>{if(fill===L.hair&&dt&&!fl&&!poly.in){poly.in=1;let cx=0,cy=0;for(const q of pts){cx+=q[0];cy+=q[1]}cx/=pts.length;cy/=pts.length;poly(pts.map(q=>[cx+(q[0]-cx)*1.07-1.6,cy+(q[1]-cy)*1.05+1.4]),tsh(fill,-.38),ox,oy);poly.in=0} // 髮量底層
  const p=new Path2D();pts.forEach((q,i)=>{const X=ox+q[0]*d,Y=oy+q[1];i?p.lineTo(X,Y):p.moveTo(X,Y)});p.closePath();ctx.lineJoin='round';ctx.strokeStyle=SIL;ctx.lineWidth=OW*2.2;ctx.stroke(p);part(p,fill,16);
  // 髮絲：從髮根往每個尖端拉幾條暗線；上方一道光澤高光
  if(dt&&!fl){let cx=0,cy=0,mr=0;for(const q of pts){cx+=q[0];cy+=q[1]}cx/=pts.length;cy/=pts.length;for(const q of pts)mr=Math.max(mr,Math.hypot(q[0]-cx,q[1]-cy));
   ctx.save();ctx.clip(p);ctx.strokeStyle=tsh(fill,-.45);ctx.lineWidth=.9;ctx.beginPath();for(const q of pts){const r=Math.hypot(q[0]-cx,q[1]-cy);if(r<mr*.62)continue;const a0=[cx+(q[0]-cx)*.3,cy+(q[1]-cy)*.3],a1=[cx+(q[0]-cx)*.88,cy+(q[1]-cy)*.88];ctx.moveTo(ox+a0[0]*d,oy+a0[1]);ctx.quadraticCurveTo(ox+((a0[0]+a1[0])/2+1.5)*d,oy+(a0[1]+a1[1])/2-1,ox+a1[0]*d,oy+a1[1])}ctx.stroke();
   ctx.strokeStyle=tsh(fill,.55);ctx.globalAlpha*=.7;ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(ox+(cx+2)*d,oy+cy-2,mr*.5,mr*.32,0,d>0?3.6:-.5-Math.PI*.0,d>0?4.9:.8);ctx.stroke();ctx.restore()}};
 // 布料帶子：一串點 → 從錨點往尾端漸細的帶狀，用 part 上色
 const strip=(pts,w0,w1,c,s)=>{const n=pts.length,Lf=[],Rt=[];for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ww=(w0+(w1-w0)*i/(n-1))/2;Lf.push([pts[i][0]-dy/l*ww,pts[i][1]+dx/l*ww]);Rt.push([pts[i][0]+dy/l*ww,pts[i][1]-dx/l*ww])}
  const p=new Path2D(),side=(A,rev)=>{const q=rev?A.slice().reverse():A;for(let i=1;i<q.length-1;i++){const m=[(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2];p.quadraticCurveTo(q[i][0],q[i][1],m[0],m[1])}p.lineTo(q[q.length-1][0],q[q.length-1][1])};
  p.moveTo(Lf[0][0],Lf[0][1]);side(Lf,0);p.lineTo(Rt[n-1][0],Rt[n-1][1]);side(Rt,1);p.closePath();part(p,c,s)};
 // 物理帶子；沒有狀態時（殘影、頭像）用擺動公式：朝 (fx,fy) 方向垂下並左右擺
 const RB=(id,A,n,L,g,b,fx,fy)=>ribbon(f,id,A,n,L,g,b,fx,fy)||Array.from({length:n+1},(_,i)=>{const wv=Math.sin(G.frame*.25+i*.9)*i*.5,c=Math.max(0,1-Math.abs(fy))*i*i*L*.09;return[A[0]+d*fx*L*i*(1-i*.04),A[1]+fy*L*i+c+wv]});
 // 頭部舊座標（已含面向）→ drawF 座標
 const HS=(u,v)=>[hx+u*hk,hy-1+v*hk];
 // 頭在新頭身下縮小：把舊座標的頭部裝飾畫在 (hx,hy) 為原點、縮放 hk 的座標系裡
 const headSpace=fn=>{ctx.save();ctx.translate(hx,hy-1);ctx.scale(hk,hk);DECO=1;fn();DECO=0;ctx.restore()};
 const fs=d*nx>=0?1:-1,sp=(t,s)=>[HPl[0]+(SHl[0]-HPl[0])*t+nx*s,HPl[1]+(SHl[1]-HPl[1])*t+ny*s];
 const tp=[sp(0,fs*hw),sp(1,fs*sw),sp(1,-fs*sw),sp(0,-fs*hw)];
 // 軀幹：胸大肌往前鼓、背闊肌往後鼓、腰收窄、斜方肌接到脖子
 const TPS=soft?[[0,13.8],[.22,10.2],[.44,8.8],[.58,10.8],[.68,15.8],[.78,17.4],[.9,14.6],[1.01,12.6],[1.1,8.4],[1.15,4.6],[1.15,-5],[1.1,-9.4],[1.02,-13.6],[.84,-13.4],[.56,-10.2],[.3,-10.6],[.1,-14.4],[0,-14.2]]:[[0,11.6],[.24,11.2],[.5,15.2],[.74,18.6],[.92,18.8],[1.02,16.8],[1.1,10.4],[1.15,5.4],[1.15,-5.8],[1.1,-11.4],[1.03,-18],[.88,-19.2],[.58,-16.2],[.28,-11.6],[0,-12.4]];
 const TP=TPS.map(q=>sp(q[0],fs*q[1]*w));
 const tpath=new Path2D();{const n=TP.length,m=i=>{const a=TP[i%n],b=TP[(i+1)%n];return[(a[0]+b[0])/2,(a[1]+b[1])/2]};const s0=m(n-1);tpath.moveTo(s0[0],s0[1]);for(let i=0;i<n;i++){const e=m(i);tpath.quadraticCurveTo(TP[i][0],TP[i][1],e[0],e[1])}tpath.closePath()}
 const cx=(HPl[0]+SHl[0])/2,cy=(hip+sh)/2;
 const ko=f.st==='ko'||f.st==='down',hit=f.st==='hit',hc=li===2?L.hair:L.skin;
 // 頭：額頭→眉骨→鼻→唇→下巴→下顎角→後腦，一條外框（3/4 側臉）
 const hpath=new Path2D();
 {const FP=YNG?(soft?[[.8,-.62],[.92,-.32],[.9,-.1],[.94,.12],[1.07,.35],[.96,.42],[.9,.45],[.93,.54],[.88,.6],[.91,.66],[.85,.74],[.87,.84],[.76,.95],[.52,.98],[.06,.78],[-.22,.56]]:[[.8,-.62],[.93,-.32],[.94,-.12],[.98,.1],[1.15,.37],[1.01,.44],[.92,.47],[.95,.56],[.9,.63],[.93,.7],[.87,.77],[.92,.86],[.92,.97],[.84,1.04],[.56,1.06],[.2,.98],[-.02,.86],[-.08,.76],[-.26,.56]]):soft?[[.8,-.6],[.93,-.26],[.9,-.06],[1.08,.36],[.98,.48],[.92,.54],[.94,.64],[.88,.74],[.9,.84],[.78,.96],[.74,1.06],[.52,1.16],[.14,1.02],[-.2,.8],[-.42,.52]]:[[.8,-.6],[.95,-.26],[.92,-.06],[1.16,.36],[1.04,.48],[.94,.52],[.97,.64],[.91,.73],[.94,.83],[.84,.94],[.86,1.06],[.62,1.2],[.18,1.06],[-.2,.8],[-.42,.52]]; // 年輕臉：臉短、鼻小、下巴圓 // 年輕臉輪廓（動漫側臉比例）：額頭→小而尖的鼻子→上唇→嘴角凹→下唇→下巴尖→斜的下顎線回到耳下
  const pts=FP.map(q=>[hx+d*q[0]*HR,hy+q[1]*HR]);const CX=YNG?.06:-.04,RX=YNG?.86:.99,A0=YNG?150:122,AS=YNG?16.8:19.6;for(let k=0;k<=10;k++){const an=(A0+k*AS)*Math.PI/180;pts.push([hx+d*(CX+Math.cos(an)*RX)*HR,hy+(-.06+Math.sin(an)*.99)*HR])} // 後腦：年輕角色前後較窄（直立橢圓）
  const n=pts.length,m=i=>{const a=pts[i%n],b=pts[(i+1)%n];return[(a[0]+b[0])/2,(a[1]+b[1])/2]},s0=m(n-1);hpath.moveTo(s0[0],s0[1]);for(let i=0;i<n;i++){const e=m(i);hpath.quadraticCurveTo(pts[i][0],pts[i][1],e[0],e[1])}hpath.closePath()}
 const hpt=(u,v)=>[hx+d*u*HR,hy+v*HR];
 // 敞開上衣露出的胸腹：[開口上端離中線距離, 下端距離, 露到哪裡(脊椎比例)]
 function bare(o){const[a0,a1,t0]=o,p=new Path2D(),A=sp(1.16,fs*a0*w),B=sp(t0,fs*a1*w),Z=sp(1.16,fs*30*w),Y=sp(t0,fs*30*w),M=sp((1.16+t0)/2,fs*(a0+a1)/2*w-fs*1.5*w);
  p.moveTo(A[0],A[1]);p.quadraticCurveTo(M[0],M[1],B[0],B[1]);p.lineTo(Y[0],Y[1]);p.lineTo(Z[0],Z[1]);p.closePath();part(p,L.skin,22);
  if(dt){const sc=tsh(L.skin,-.4),cr=(pts,wd,c)=>crease(c||sc,wd,pts),P=(t,q)=>sp(t,fs*q*w);
   // 胸肌：下緣深色月牙＋上緣高光
   const pec=(x0,x1,xm)=>{const a=P(.9,x0),b=P(.6,xm),c=P(.72,x1),b2=P(.55,xm+.5),pp=new Path2D();pp.moveTo(a[0],a[1]);pp.quadraticCurveTo(b[0],b[1],c[0],c[1]);pp.quadraticCurveTo(b2[0],b2[1],a[0],a[1]-1.5);ctx.fillStyle=sc;ctx.globalAlpha*=.8;ctx.fill(pp);ctx.globalAlpha/=.8;
    const h1=P(.95,x0+1),h2=P(.88,(x0+x1)/2),h3=P(.86,x1-2);cr([[h1[0],h1[1],h2[0],h2[1],h3[0],h3[1]]],1.2,tsh(L.skin,.3))};
   if(a0<4)pec(Math.max(a0+1,-5),8,1.5);pec(10,18.4,13.5);
   {const m1=P(1.02,8.6),m2=P(.62,8.8);cr([[m1[0],m1[1],m2[0],m2[1]]],.9);const k0=P(1.07,7.6),kn=P(1.05,-10),kf=P(1.03,16),kc=P(1.11,0),kd=P(1.09,12);cr([[k0[0],k0[1],kc[0],kc[1],kn[0],kn[1]],[k0[0],k0[1],kd[0],kd[1],kf[0],kf[1]]],1,tsh(L.skin,-.3))}
   // 腹肌（露到腰的才畫）：中線＋三排橫紋
   if(t0<.2){const ab=Math.max(a1+2,4.5),m1=P(.56,8.8),m2=P(.08,8.4);cr([[m1[0],m1[1],m2[0],m2[1]]],.9);for(const t of[.48,.34,.2]){const q1=P(t,ab),q2=P(t+.02,8.7),q3=P(t,13.2),q4=P(t+.015,14.6);cr([[q1[0],q1[1],q2[0],q2[1]],[q2[0],q2[1],q3[0],q3[1]]],.9);cr([[q3[0],q3[1]+1,q4[0],q4[1]+1]],.7,tsh(L.skin,.25))}
    const o1=P(.46,14.5),o2=P(.3,12),o3=P(.1,11);cr([[o1[0],o1[1],o2[0],o2[1],o3[0],o3[1]]],1)}
   // 前鋸肌：胸側幾道斜紋
   for(const t of[.62,.54]){const q1=P(t,13.5),q2=P(t-.05,15.8);cr([[q1[0],q1[1],q2[0],q2[1]]],.8)}}
  // 上衣開口的布邊（有厚度）
  ctx.lineCap='round';ctx.strokeStyle=tln(L.top);ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.quadraticCurveTo(M[0],M[1],B[0],B[1]);ctx.stroke();ctx.strokeStyle=tsh(L.top,.25);ctx.lineWidth=1;ctx.stroke()}
 function body(){
 // 後側手腳（顏色壓暗，做出前後層次）
 BK=1;leg(bf,1);BK=0;
 // 骨盆（褲頭），讓兩腿接得自然
 {const pp=new Path2D();pp.ellipse(HPl[0],hip+3,12*w*Math.pow(K.bag,.6)*(soft?1.1:1),10,Math.atan2(vy,vx)+Math.PI/2,0,6.3);part(pp,L.th,14)}
 part(tpath,L.top,26,MT('top'));
 if(PS&&!fl){
  ctx.save();ctx.clip(tpath);
  if(dt&&soft){ // 女性：胸線下緣陰影、上緣高光、腰側
   const P=(t,q)=>sp(t,fs*q*w),b0=P(.7,5),b1=P(.6,11.5),b2=P(.7,16.2),h0=P(.82,7.5),h1=P(.8,12),h2=P(.76,15.4),w0=P(.5,9.8),w1=P(.4,9),w2=P(.28,10.2);
   ctx.fillStyle=tsh(L.top,-.34);ctx.globalAlpha*=.75;ctx.beginPath();ctx.moveTo(b0[0],b0[1]);ctx.quadraticCurveTo(b1[0],b1[1],b2[0],b2[1]);const b3=P(.64,13);ctx.quadraticCurveTo(b3[0],b3[1],b0[0],b0[1]-1);ctx.fill();ctx.globalAlpha/=.75;
   crease(tsh(L.top,-.36),1,[[b0[0],b0[1],b1[0],b1[1],b2[0],b2[1]]]);crease(tsh(L.top,.28),1.2,[[h0[0],h0[1],h1[0],h1[1],h2[0],h2[1]]]);crease(tsh(L.top,-.22),.8,[[w0[0],w0[1],w1[0],w1[1],w2[0],w2[1]]])}
  else if(dt&&li!==1&&li!==11&&li!==4&&li!==6&&li!==8){ // 衣服底下的胸肌下緣、側腹
   const P=(t,q)=>sp(t,fs*q*w),n1=P(.92,-5),n2=P(.62,1),n3=P(.68,8.4),f1=P(.86,10),f2=P(.64,13.5),f3=P(.72,18.4),m1=P(.96,8.6),m2=P(.6,8.8),s1=P(.56,16.4),s2=P(.44,13),s3=P(.28,13.2);
   crease(tsh(L.top,-.3),1,[[n1[0],n1[1],n2[0],n2[1],n3[0],n3[1]],[f1[0],f1[1],f2[0],f2[1],f3[0],f3[1]],[s1[0],s1[1],s2[0],s2[1],s3[0],s3[1]]]);crease(tsh(L.top,-.22),.8,[[m1[0],m1[1],m2[0],m2[1]]])}
  if(dt){ // 前手臂擋住胸口的陰影（腋下）
   const q=R([ln+8,sh+16]),g=ctx.createRadialGradient(q[0],q[1],2,q[0],q[1],16*w);g.addColorStop(0,'rgba(10,5,20,.38)');g.addColorStop(1,'rgba(10,5,20,0)');ctx.fillStyle=g;ctx.fillRect(q[0]-18*w,q[1]-18*w,36*w,36*w)}
  if(dt&&L.ua===L.skin&&L.top!==L.skin&&li!==4){const q=R([ln+7,sh+5]),r0=9.4*w,a0=d>0?-1.9:Math.PI+1.9-2.9,a1=a0+2.9;ctx.lineCap='round';ctx.strokeStyle=tln(L.top);ctx.lineWidth=2.6;ctx.beginPath();ctx.arc(q[0],q[1],r0,a0,a1);ctx.stroke();ctx.strokeStyle=tsh(L.top,.28);ctx.lineWidth=1;ctx.beginPath();ctx.arc(q[0],q[1],r0+1.3,a0,a1);ctx.stroke()} // 無袖上衣的袖口
  if(li===4||li===6||li===8)bare(li===4?[-3,-1,-.05]:li===6?[3,2,.02]:[5,4.5,.34]);
  if(dt&&li!==1&&li!==11){ // 衣褶：從腰帶往胸口斜拉的幾道皺摺
   const fc=tsh(L.top,-.42),q1=sp(.08,fs*6*w),q2=sp(.32,fs*9*w),q3=sp(.52,fs*12*w),r1=sp(.06,-fs*4*w),r2=sp(.3,-fs*6*w),r3=sp(.46,-fs*10*w),u1=sp(.86,fs*11*w),u2=sp(.8,fs*4*w),u3=sp(.88,-fs*3*w);
   crease(fc,.9,[[q1[0],q1[1],q2[0],q2[1],q3[0],q3[1]],[r1[0],r1[1],r2[0],r2[1],r3[0],r3[1]],[u1[0],u1[1],u2[0],u2[1],u3[0],u3[1]]])}
  if(li===0){ // 道服交領
   ctx.strokeStyle=L.top2;ctx.lineWidth=3.2;ctx.beginPath();const c1=sp(1,fs*9*w),c2=sp(1,-fs*4*w),v=sp(.42,fs*3*w);ctx.moveTo(c1[0],c1[1]);ctx.lineTo(v[0],v[1]);ctx.moveTo(c2[0],c2[1]);ctx.lineTo(sp(.55,fs*6*w)[0],sp(.55,fs*6*w)[1]);ctx.stroke();
   ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=1.2;ctx.beginPath();for(const t of[.3,.55]){const a=sp(t,-fs*8*w),b=sp(t+.12,-fs*2*w);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}ctx.stroke();
   ctx.fillStyle=L.acc||'#ffd23d';ctx.beginPath();ctx.moveTo(cx+d*2,cy-8);ctx.lineTo(cx+d*8,cy+4);ctx.lineTo(cx-d*4,cy+4);ctx.closePath();ctx.fill()}
  else if(li===1){ // 護甲板與鉚釘
   ctx.strokeStyle=L.top2;ctx.lineWidth=2;ctx.beginPath();for(const t of[.32,.62]){const a=sp(t,-16*w),b=sp(t+.04,0),c2=sp(t,16*w);ctx.moveTo(a[0],a[1]);ctx.quadraticCurveTo(b[0],b[1],c2[0],c2[1])}ctx.stroke();
   ctx.fillStyle='#dfe8f8';for(const t of[.32,.62])for(const s2 of[-1,1]){const q=sp(t+.02,s2*9*w);ctx.beginPath();ctx.arc(q[0],q[1],1.4,0,6.3);ctx.fill()}
   glow(cx+d*2,cy-2,15,L.glow||'#7fd6ff',.8);ctx.save();ctx.fillStyle=L.acc||'#bff0ff';ctx.beginPath();ctx.arc(cx+d*2,cy-2,4.5,0,6.3);ctx.fill();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(cx+d*1,cy-3,1.6,0,6.3);ctx.fill();ctx.restore()}
  else if(li===2){ // 交叉綁帶與纏布
   ctx.strokeStyle=L.top2;ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(tp[1][0],tp[1][1]+4);ctx.lineTo(tp[3][0],tp[3][1]-6);ctx.moveTo(tp[2][0],tp[2][1]+4);ctx.lineTo(tp[0][0],tp[0][1]-6);ctx.stroke();
   ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=1;ctx.beginPath();for(let t=.12;t<.9;t+=.13){const a=sp(t,-14*w),b=sp(t+.05,14*w);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}ctx.stroke()}
  else if(li===3){ // 夾克：立領、拉鍊、閃電
   ctx.strokeStyle=L.top2;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(tp[1][0],tp[1][1]);ctx.lineTo(tp[2][0],tp[2][1]);ctx.stroke();
   ctx.strokeStyle='#cfd3e6';ctx.lineWidth=1.3;ctx.setLineDash([2,2]);ctx.beginPath();const z1=sp(.98,fs*3*w),z2=sp(.05,fs*3*w);ctx.moveTo(z1[0],z1[1]);ctx.lineTo(z2[0],z2[1]);ctx.stroke();ctx.setLineDash([]);
   glow(cx,cy,17,L.acc||'#ffd23d',.55);ctx.save();ctx.strokeStyle=L.acc||'#ffd23d';ctx.lineWidth=3;ctx.lineJoin='miter';ctx.beginPath();ctx.moveTo(cx+d*4,cy-13);ctx.lineTo(cx-d*3,cy-1);ctx.lineTo(cx+d*3,cy-1);ctx.lineTo(cx-d*4,cy+12);ctx.stroke();ctx.restore()}
  else if(li===4){ // 敞開的背心，露出胸肌、腹肌
   }
  else if(li===5){ // 霜：斜披白紗、毛領、雪花紋
   ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=5*w;ctx.beginPath();const s1=sp(1,fs*10*w),s2=sp(.08,-fs*8*w);ctx.moveTo(s1[0],s1[1]);ctx.lineTo(s2[0],s2[1]);ctx.stroke();
   ctx.fillStyle='#ffffff';for(let i=-2;i<=2;i++){const q=sp(1.02,i*5*w);ctx.beginPath();ctx.arc(q[0],q[1],3.4*w,0,6.3);ctx.fill()}
   const c0=sp(.68,fs*4*w);ctx.strokeStyle='#5fb8e0';ctx.lineWidth=1.4;ctx.beginPath();for(let k=0;k<3;k++){const an=k*Math.PI/3;ctx.moveTo(c0[0]-Math.cos(an)*5,c0[1]-Math.sin(an)*5);ctx.lineTo(c0[0]+Math.cos(an)*5,c0[1]+Math.sin(an)*5)}ctx.stroke()}
  else if(li===6){ // 嵐：敞開的短背心、斜綁腰帶
   ctx.strokeStyle=L.top2;ctx.lineWidth=4*w;ctx.beginPath();const q1=sp(.95,-fs*12*w),q2=sp(.2,fs*10*w);ctx.moveTo(q1[0],q1[1]);ctx.lineTo(q2[0],q2[1]);ctx.stroke()}
  else if(li===8){ // 拳：運動背心、腹肌
   ctx.strokeStyle=L.top2;ctx.lineWidth=2.2;ctx.beginPath();const z1=sp(.9,-fs*12*w),z2=sp(.1,-fs*9*w);ctx.moveTo(z1[0],z1[1]);ctx.lineTo(z2[0],z2[1]);ctx.stroke()}
  else if(li===9){ // 蠍：交叉皮帶、蠍子紋
   ctx.strokeStyle='#3a2a10';ctx.lineWidth=3*w;ctx.beginPath();ctx.moveTo(tp[1][0],tp[1][1]+4);ctx.lineTo(tp[3][0],tp[3][1]-6);ctx.stroke();
   const c0=sp(.66,fs*2*w);ctx.strokeStyle=L.top2;ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(c0[0]-6,c0[1]+6);ctx.quadraticCurveTo(c0[0],c0[1]-10,c0[0]+7,c0[1]-4);ctx.moveTo(c0[0]-5,c0[1]+2);ctx.lineTo(c0[0]+3,c0[1]+2);ctx.moveTo(c0[0]-5,c0[1]-2);ctx.lineTo(c0[0]+3,c0[1]-2);ctx.stroke()}
  else if(li===10){ // 蝶：交領舞衣、花紋
   ctx.strokeStyle=L.top2;ctx.lineWidth=3;ctx.beginPath();const c1=sp(1,fs*9*w),v=sp(.45,fs*2*w),c2=sp(1,-fs*5*w);ctx.moveTo(c1[0],c1[1]);ctx.lineTo(v[0],v[1]);ctx.moveTo(c2[0],c2[1]);ctx.lineTo(sp(.6,fs*5*w)[0],sp(.6,fs*5*w)[1]);ctx.stroke();
   const f0=sp(.3,-fs*4*w);ctx.fillStyle='#ffd166';for(let k=0;k<5;k++){const an=k*1.257;ctx.beginPath();ctx.arc(f0[0]+Math.cos(an)*3.2,f0[1]+Math.sin(an)*3.2,2,0,6.3);ctx.fill()}}
  else if(li===11){ // 機：胸甲板、能源核心
   ctx.fillStyle=L.top2;ctx.strokeStyle=OUT;ctx.lineWidth=1.5*OLW;const q=[sp(.9,-10*w),sp(.9,10*w),sp(.55,8*w),sp(.55,-8*w)];ctx.beginPath();q.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill();ctx.stroke();
   const c0=sp(.72,0);glow(c0[0],c0[1],12,L.hb,.8);ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(c0[0],c0[1],2.6,0,6.3);ctx.fill();
   ctx.fillStyle='#dfe4ee';for(const t of[.3,.15])for(const s2 of[-1,1]){const r0=sp(t,s2*8*w);ctx.beginPath();ctx.arc(r0[0],r0[1],1.3,0,6.3);ctx.fill()}}
  else if(li===12){ // 刃：劍道服交領、紅腰繩
   ctx.strokeStyle=L.dk;ctx.lineWidth=3;ctx.beginPath();const c1=sp(1,fs*9*w),v=sp(.42,fs*2*w),c2=sp(1,-fs*5*w);ctx.moveTo(c1[0],c1[1]);ctx.lineTo(v[0],v[1]);ctx.moveTo(c2[0],c2[1]);ctx.lineTo(sp(.55,fs*6*w)[0],sp(.55,fs*6*w)[1]);ctx.stroke();
   ctx.strokeStyle='rgba(0,0,0,.18)';ctx.lineWidth=1.2;ctx.beginPath();for(const t of[.3,.6]){const a1=sp(t,-fs*9*w),b1=sp(t+.1,-fs*2*w);ctx.moveTo(a1[0],a1[1]);ctx.lineTo(b1[0],b1[1])}ctx.stroke()}
  else if(li===13){ // 巫：骨飾項鍊、咒紋
   ctx.fillStyle='#f4f1de';ctx.strokeStyle=OUT;ctx.lineWidth=1*OLW;for(let i=-3;i<=3;i++){const q=sp(.9-Math.abs(i)*.04,i*3.4*w);ctx.beginPath();ctx.ellipse(q[0],q[1]+3,1.8,3.4,0,0,6.3);ctx.fill();ctx.stroke()}
   const c0=sp(.5,fs*2*w);ctx.strokeStyle=L.top2;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(c0[0],c0[1],5,0,6.3);ctx.moveTo(c0[0],c0[1]-8);ctx.lineTo(c0[0],c0[1]+8);ctx.stroke()}
  else if(li===14){ // 獸：獸皮披肩、爪痕（披肩下緣有毛束）
   if(dt){const a=sp(1.02,-fs*14*w),b=sp(.7,fs*14*w),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx2=-dy/l,ny2=dx/l,sg=ny2>0?1:-1;ctx.fillStyle='#5a341a';for(let k=0;k<=9;k++){const q=[a[0]+dx*k/9+nx2*sg*6*w,a[1]+dy*k/9+ny2*sg*6*w];ctx.beginPath();ctx.moveTo(q[0]-dx/l*2.6,q[1]-dy/l*2.6);ctx.lineTo(q[0]+nx2*sg*(4+k%3*1.5),q[1]+ny2*sg*(4+k%3*1.5));ctx.lineTo(q[0]+dx/l*2.6,q[1]+dy/l*2.6);ctx.fill()}}
   const a1=sp(1.02,-fs*14*w),b1=sp(.7,fs*14*w);ctx.lineCap='round';ctx.strokeStyle=OUT;ctx.lineWidth=13*w+OUTX;ctx.beginPath();ctx.moveTo(a1[0],a1[1]);ctx.lineTo(b1[0],b1[1]);ctx.stroke();ctx.strokeStyle='#7a4a24';ctx.lineWidth=10*w;ctx.stroke();ctx.strokeStyle='#a0673a';ctx.lineWidth=2;ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);
   ctx.strokeStyle='rgba(120,20,20,.7)';ctx.lineWidth=1.5;ctx.beginPath();for(let k=0;k<3;k++){const q1=sp(.5-k*.06,fs*(2+k*3)*w),q2=sp(.3-k*.06,fs*(6+k*3)*w);ctx.moveTo(q1[0],q1[1]);ctx.lineTo(q2[0],q2[1])}ctx.stroke()}
  else if(li===15){ // 羽：皮背帶、羽毛徽章
   ctx.strokeStyle='#6b4226';ctx.lineWidth=3*w;ctx.beginPath();ctx.moveTo(tp[1][0],tp[1][1]+4);ctx.lineTo(tp[3][0],tp[3][1]-6);ctx.stroke();
   const c0=sp(.66,fs*4*w);ctx.fillStyle=L.top2;ctx.beginPath();ctx.ellipse(c0[0],c0[1],2.6,7,.5*d,0,6.3);ctx.fill()}
  else if(li===7){ // 月：僧袍交領、佛珠
   ctx.strokeStyle=L.top2;ctx.lineWidth=3.2;ctx.beginPath();const c1=sp(1,fs*9*w),c2=sp(1,-fs*4*w),v=sp(.42,fs*3*w);ctx.moveTo(c1[0],c1[1]);ctx.lineTo(v[0],v[1]);ctx.moveTo(c2[0],c2[1]);ctx.lineTo(sp(.55,fs*6*w)[0],sp(.55,fs*6*w)[1]);ctx.stroke();
   ctx.fillStyle='#5a2a1a';ctx.strokeStyle=OUT;ctx.lineWidth=1*OLW;for(let i=0;i<7;i++){const q=sp(.98-i*.1,-fs*(10-i*3.2)*w);ctx.beginPath();ctx.arc(q[0],q[1],2.6,0,6.3);ctx.fill();ctx.stroke()}}
  ctx.restore();
 }
 // 前側腿
 if(PS&&dt){ctx.fillStyle='rgba(8,4,16,.3)';ctx.beginPath();ctx.ellipse(HPl[0]-d*2,hip+10,6*w,5,0,0,6.3);ctx.fill()} // 跨下陰影
 // 前腿上端不畫進腰部以上的軀幹範圍：大腿頂端的圓弧不會在腰帶上方露出一圈（像球形關節）
 if(PS){const cut=.12,hb=TPS.findIndex(q=>q[1]<0),FR=TPS.slice(0,hb),BKs=TPS.slice(hb),at=(A,t)=>{for(let i=0;i<A.length-1;i++){const a=A[i],b=A[i+1];if((a[0]-t)*(b[0]-t)<=0){const u=(t-a[0])/((b[0]-a[0])||1);return a[1]+(b[1]-a[1])*u}}return A[0][1]};
  const pts=[[cut,at(FR,cut)],...FR.filter(q=>q[0]>cut),...BKs.filter(q=>q[0]>cut),[cut,at(BKs,cut)]].map(q=>sp(q[0],fs*q[1]*w*1.03)),cp=new Path2D();cp.rect(-400,-500,800,800);pts.forEach((q,i)=>i?cp.lineTo(q[0],q[1]):cp.moveTo(q[0],q[1]));cp.closePath();
  ctx.save();ctx.clip(cp,'evenodd');leg(ff,0);ctx.restore()}else leg(ff,0);
 // 腰帶＋結＋飄動的帶尾
 const b0=sp(.04,hw*1.12),b1=sp(.04,-hw*1.12);
 if(PS&&dt){ctx.strokeStyle='rgba(8,4,16,.35)';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(b0[0],b0[1]+4);ctx.lineTo(b1[0],b1[1]+4);ctx.stroke()}
 seg(b0,b1,li===4?9:6,L.belt);
 if(PS&&li===4&&!fl){ctx.strokeStyle='rgba(90,60,20,.7)';ctx.lineWidth=1.3;for(let q=.15;q<1;q+=.2){const bx=b0[0]+(b1[0]-b0[0])*q,by=b0[1]+(b1[1]-b0[1])*q;ctx.beginPath();ctx.moveTo(bx-3,by-4);ctx.lineTo(bx+3,by+4);ctx.stroke()}}
 if(li!==1){const bw=Math.sin(G.frame*.3)*3,mv=Math.max(-6,Math.min(6,(f.vx||0)*1.4*d)),k0=sp(.04,fs*2*w),t1=[k0[0]-d*(9+bw+mv),k0[1]+13+bw-Math.abs(mv)*.6],t2=[k0[0]+d*(2-bw*.5-mv*.6),k0[1]+15];
  void t1;void t2;strip(RB('bt1',[k0[0]+d*1,k0[1]+2],4,4.8,.4,.08,-.55,.83),5.2,3.6,L.belt,5);strip(RB('bt2',[k0[0]+d*3,k0[1]+2],4,4.4,.45,.04,-.2,.95),5.2,3.8,L.belt,5);
  const kp=new Path2D();kp.ellipse(k0[0]+d*2,k0[1],4,3.3,0,0,6.3);part(kp,L.belt,6)}
 // 前手舉過頭（勝利姿勢、上勾拳）時手臂畫在頭後面，不遮住臉
 // 後手（靠鏡頭那側）畫在軀幹前面；舉過肩膀時畫在頭後面，不遮住臉
 const bUp=bh[1]<sh-24;if(bUp)arm(-9,bh,0);
 const armUp=fh[1]<sh-24&&fh[0]<40&&!ch.staff&&!ch.blade;if(armUp)arm(7,fh,1);
 // 脖子（粗短）＋下巴的影子
 {const nb=sp(.94,-fs*1.5*w),nt=hpt(-.1,YNG?.64:.7);limb(nb,nt,(soft?4.6:YNG?5.5:5.6)*w,(soft?3.9:YNG?4.7:4.7)*w,.2*w,L.skin);
  if(MY&&PS&&dt&&!fl&&li!==2&&li!==9&&li!==11){const ux=nt[0]-nb[0],uy=nt[1]-nb[1],l=Math.hypot(ux,uy)||1,nx=-uy/l,ny=ux/l,sg=nx*d>0?1:-1,q=lerp(nb,nt,.5),r=4.9*w,a0=[q[0]+nx*sg*r*.82-ux/l*2.2,q[1]+ny*sg*r*.82-uy/l*2.2],a1=[q[0]+nx*sg*r*1.12,q[1]+ny*sg*r*1.12],a2=[q[0]+nx*sg*r*.82+ux/l*2.2,q[1]+ny*sg*r*.82+uy/l*2.2];crease(tsh(L.skin,-.4),.9,[[a0[0],a0[1],a1[0],a1[1],a2[0],a2[1]]])} /* 喉結 */if(!YNG){const m1=lerp(nb,nt,.15),m2=hpt(.3,.95);crease(tsh(L.skin,-.45),.8,[[m1[0]+d*3,m1[1],m1[0]+d*5,(m1[1]+m2[1])/2,m2[0],m2[1]]])}}
 // 不再畫下巴投在脖子上的深色影子（看起來像下巴有陰影）
 // 頭後面的頭帶尾、帽兜尾、長髮（物理）
 if(li===0||li===8||li===12){const k=li===0?1.1:1;strip(RB('hb',HS(-d*14,-6),5,5.4*k,.13,.2,-.95,.3),3.8*hk*k,2.2*hk,L.hb,4)}
 if(li===2)strip(RB('hd',HS(-d*11,-7),4,6,.28,.15,-.9,.4),5*hk,3*hk,L.hair,5);
 if(li===17){const q=RB('hr',HS(-d*12,-4),5,6.2,.5,.07,-.45,.9);strip(q,6*hk,3.4*hk,L.hair,6);if(PS&&!fl){const e=q[q.length-1];glow(e[0],e[1]+2,10,'#ff6b35',.7)}}
 // 頭
 part(hpath,hc,HR*1.5,MT('skin'));
 // 臉不用分層硬陰影（會在下巴、耳後留下斜邊與橫邊）：整顆頭先鋪膚色，後腦用往前漸淡的柔和陰影、額頭一點高光，再描回外框
 if(PS&&dt&&!fl&&li!==2&&li!==11){const base=C(BK?tsh(hc,-.26):hc),b0=hpt(-.95,0),b1=hpt(.15,0),gr=ctx.createLinearGradient(b0[0],b0[1],b1[0],b1[1]);{const sc=rgbOf(tsh(hc,-.3)),rg=a=>'rgba('+sc[0]+','+sc[1]+','+sc[2]+','+a+')';gr.addColorStop(0,rg(1));gr.addColorStop(1,rg(0))}
  ctx.save();ctx.clip(hpath);ctx.fillStyle=base;ctx.fill(hpath);ctx.fillStyle=gr;ctx.globalAlpha*=.7;ctx.fill(hpath);ctx.globalAlpha/=.7; // 後腦往前漸淡的柔和陰影
  const hl=hpt(.72,-.42);ctx.fillStyle=tsh(hc,.28);ctx.globalAlpha*=.45;ctx.beginPath();ctx.ellipse(hl[0],hl[1],HR*.32,HR*.16,-.3*d,0,6.3);ctx.fill();ctx.globalAlpha/=.45; // 額頭高光
  ctx.restore();ctx.strokeStyle=tln(hc);ctx.lineWidth=IW;ctx.stroke(hpath)}
 if(PS&&!fl&&li!==2&&li!==11){ // 耳朵
  const E=YNG?hpt(-.24,.2):hpt(-.12,.16),ek=YNG?.86*FK:FK,ep=new Path2D();ep.ellipse(E[0],E[1],2.3*ek,3.5*ek,.15*d,0,6.3);part(ep,L.skin,3);if(dt){ctx.strokeStyle=tsh(L.skin,YNG?-.38:-.5);ctx.lineWidth=YNG?.6:.8;ctx.beginPath();ctx.arc(E[0]+d*.3*ek,E[1],1.3*ek,d>0?-1.4:Math.PI-1.4,d>0?1.4:Math.PI+1.4);ctx.stroke()}} // 年輕角色耳朵小一點、往後，不搶臉
 if(PS&&dt&&!fl&&!YNG&&li!==2&&li!==11&&li!==9){ // 顴骨、法令紋（只有成熟角色有；年輕角色不畫，免得看起來老）
  const a1=hpt(.38,.3),a2=hpt(.5,.4),a3=hpt(.66,.42),b1=hpt(.82,.5),b2=hpt(.74,.62),b3=hpt(.78,.72);crease(tsh(L.skin,-.42),.75,[[a1[0],a1[1],a2[0],a2[1],a3[0],a3[1]],[b1[0],b1[1],b2[0],b2[1],b3[0],b3[1]]])}
 // 鬍子：沿下顎長的落腮鬍＋八字鬍（岩、巨）
 if(PS&&(li===4||li===16)&&!ko){const big=li===16,bc=big?L.hair:'#2a2018',F=q=>{const p=new Path2D();q.forEach((u,i)=>{const P=hpt(u[0],u[1]);i?p.lineTo(P[0],P[1]):p.moveTo(P[0],P[1])});p.closePath();return p};
  part(F(big?[[-.34,.08],[-.28,.8],[-.04,1.42],[.38,1.94],[.92,1.76],[1.08,1.26],[.98,.9],[.78,.92],[.6,.8],[.4,.56],[.12,.4],[-.12,.26]]:[[-.28,.16],[-.18,.7],[.1,1.08],[.48,1.32],[.84,1.22],[.96,1],[.9,.86],[.74,.88],[.62,.8],[.48,.62],[.28,.5],[0,.4]]),bc,8);
  part(F([[.6,.66],[.8,.56],[1.02,.6],[1.02,.7],[.82,.68],[.66,.76]]),bc,3);
  if(dt){ctx.strokeStyle=tsh(bc,.35);ctx.lineWidth=.6;ctx.beginPath();for(let k=0;k<6;k++){const a1=hpt(.1+k*.13,.75+k*.06),a2=hpt(.14+k*.13,1+k*.07);ctx.moveTo(a1[0],a1[1]);ctx.lineTo(a2[0],a2[1])}ctx.stroke()}}
 if(PS)headSpace(()=>{const hx=0,hy=0;
 if(li===0){
  poly([[-13,3],[-25,-5],[-15,-8],[-27,-19],[-10,-15],[-14,-30],[0,-19],[6,-31],[10,-15],[20,-19],[15,-6],[14,-8],[8,-12],[-8,-10]],L.hair,hx,hy);
  seg([hx-d*14,hy-6],[hx+d*14,hy-6],4,L.hb);
 }else if(li===1){
  poly([[-15,0],[-15,-12],[-8,-19],[9,-19],[15,-11],[15,-3],[10,-8],[-10,-8]],L.hair,hx,hy);
  seg([hx-d*14,hy-6],[hx+d*15,hy-6],4.5,L.hb);
  if(!fl){ctx.strokeStyle='#8a4b3a';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(hx+d*5,hy+1);ctx.lineTo(hx+d*9,hy+9);ctx.stroke()}
 }else if(li===3){
  poly([[-13,2],[-22,-8],[-14,-10],[-24,-24],[-8,-17],[-6,-34],[3,-19],[14,-30],[12,-14],[22,-12],[15,-4],[8,-12],[-8,-10]],L.hair,hx,hy);
  if(!fl){ctx.strokeStyle='#ffd23d';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(hx-d*2,hy-30);ctx.lineTo(hx+d*4,hy-21);ctx.lineTo(hx-d*1,hy-17);ctx.lineTo(hx+d*5,hy-9);ctx.stroke()}
  seg([hx-d*13,hy-9],[hx+d*13,hy-9],4.5,L.hb);ctx.fillStyle=C('#d8fbff');ctx.strokeStyle=OUT;ctx.lineWidth=1.6*OLW;ctx.beginPath();ctx.arc(hx+d*7,hy-10,4.2,0,6.3);ctx.fill();ctx.stroke()
 }else if(li===4){
  ctx.fillStyle=C(L.hair);ctx.strokeStyle=OUT;ctx.lineWidth=1.8*OLW;ctx.beginPath();ctx.arc(hx-d*4,hy-hr-4,6.5,0,6.3);ctx.fill();ctx.stroke();
  poly([[-16,-2],[-15,-12],[-6,-18],[8,-18],[16,-10],[16,-4],[9,-9],[-9,-9]],L.hair,hx,hy);
  seg([hx-d*15,hy-7],[hx+d*15,hy-7],4,L.hb)
 }else if(li===2){

  seg([hx-d*13,hy-6],[hx+d*13,hy-6],4,L.hb);
  ctx.strokeStyle=C(L.skin);ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(hx+d*2,hy-1);ctx.lineTo(hx+d*12,hy-1);ctx.stroke()
 }else if(li===5){ // 霜：齊瀏海、冰晶頭冠
  poly([[-15,4],[-16,-10],[-8,-18],[6,-19],[15,-11],[14,-3],[7,-9],[0,-8],[-7,-5],[-10,6]],L.hair,hx,hy);
  if(!fl)glow(hx,hy-20,12,'#9fe8ff',.6);
  for(const[o,h]of[[-6,9],[0,13],[6,9]]){ctx.fillStyle=C('#e8fbff');ctx.strokeStyle=OUT;ctx.lineWidth=1.3*OLW;ctx.beginPath();ctx.moveTo(hx+d*(o-3),hy-16);ctx.lineTo(hx+d*o,hy-16-h);ctx.lineTo(hx+d*(o+3),hy-16);ctx.closePath();ctx.fill();ctx.stroke()}
 }else if(li===6){ // 嵐：後梳尖髮、頭帶
  poly([[-14,2],[-30,-6],[-16,-10],[-32,-18],[-12,-17],[-22,-30],[-2,-20],[8,-24],[12,-14],[16,-8],[8,-10],[-8,-8]],L.hair,hx,hy);
  seg([hx-d*14,hy-7],[hx+d*14,hy-7],4,L.hb)
  }else if(li===8){ // 拳：短髮、頭帶
  poly([[-14,-2],[-15,-11],[-6,-17],[8,-17],[15,-9],[14,-4],[7,-10],[-8,-10]],L.hair,hx,hy);
  seg([hx-d*14,hy-6],[hx+d*14,hy-6],4,L.hb);
 }else if(li===9){ // 蠍：頭巾、面罩
  poly([[-15,4],[-16,-10],[-8,-18],[8,-18],[15,-10],[15,-4],[-12,-4]],L.hair,hx,hy);
  ctx.fillStyle=C(L.top);ctx.strokeStyle=OUT;ctx.lineWidth=1.5*OLW;ctx.beginPath();ctx.moveTo(hx-d*12,hy+3);ctx.lineTo(hx+d*(hr+1),hy+2);ctx.lineTo(hx+d*hr*.6,hy+hr);ctx.lineTo(hx-d*6,hy+hr*.9);ctx.closePath();ctx.fill();ctx.stroke();
  seg([hx-d*15,hy-6],[hx+d*14,hy-6],3,L.hb)
 }else if(li===10){ // 蝶：髮髻、髮簪
  ctx.fillStyle=C(L.hair);ctx.strokeStyle=OUT;ctx.lineWidth=1.8*OLW;ctx.beginPath();ctx.arc(hx-d*6,hy-hr-5,8,0,6.3);ctx.fill();ctx.stroke();
  poly([[-15,6],[-16,-8],[-9,-17],[6,-18],[15,-10],[14,-2],[6,-9],[-4,-9],[-10,-3],[-12,8]],L.hair,hx,hy);
  seg([hx-d*2,hy-hr-10],[hx-d*16,hy-hr+2],2.5,L.hb);ctx.fillStyle=C(L.belt);ctx.beginPath();ctx.arc(hx-d*2,hy-hr-10,3,0,6.3);ctx.fill()
 }else if(li===11){ // 機：頭盔、發光護目鏡、天線
  poly([[-16,6],[-17,-10],[-9,-19],[8,-19],[16,-10],[16,-2],[-14,-2]],L.top,hx,hy);
  ctx.fillStyle=C('#14161c');ctx.strokeStyle=OUT;ctx.lineWidth=1.5*OLW;ctx.beginPath();ctx.rect(hx+d*(d>0?-2:-15),hy-7,15,6);ctx.fill();ctx.stroke();
  if(!fl){glow(hx+d*6,hy-4,10,L.hb,.8);ctx.fillStyle=L.hb;ctx.fillRect(hx+d*(d>0?0:-13),hy-6,13,3)}
  seg([hx-d*8,hy-18],[hx-d*12,hy-30],2,L.top2);ctx.fillStyle=C(L.hb);ctx.beginPath();ctx.arc(hx-d*12,hy-31,2.5,0,6.3);ctx.fill()
  }else if(li===12){ // 刃：武士髮髻、紅頭帶
  poly([[-14,2],[-15,-10],[-7,-17],[8,-17],[15,-9],[14,-3],[7,-9],[-8,-9]],L.hair,hx,hy);
  ctx.fillStyle=C(L.hair);ctx.strokeStyle=OUT;ctx.lineWidth=1.6*OLW;ctx.beginPath();ctx.ellipse(hx-d*8,hy-hr-2,7,4,-.3*d,0,6.3);ctx.fill();ctx.stroke();
  seg([hx-d*14,hy-6],[hx+d*14,hy-6],3.5,L.hb);
 }else if(li===13){ // 巫：羽毛面具、白髮
  poly([[-15,8],[-17,-6],[-10,-16],[6,-17],[14,-10],[14,-2],[6,-8],[-8,-6],[-12,10]],L.hair,hx,hy);
  for(const[o,h,c]of[[-8,22,'#2a9d8f'],[-2,26,'#e9c46a'],[4,22,'#e76f51']]){ctx.fillStyle=C(c);ctx.strokeStyle=OUT;ctx.lineWidth=1.3*OLW;ctx.beginPath();ctx.ellipse(hx+d*o,hy-16-h/2,3,h/2,o*.04*d,0,6.3);ctx.fill();ctx.stroke()}
  ctx.fillStyle=C('#f4f1de');ctx.strokeStyle=OUT;ctx.lineWidth=1.5*OLW;ctx.beginPath();ctx.moveTo(hx-d*4,hy-11);ctx.lineTo(hx+d*(hr+2),hy-11);ctx.lineTo(hx+d*(hr-1),hy+1);ctx.lineTo(hx+d*2,hy+2);ctx.closePath();ctx.fill();ctx.stroke()
 }else if(li===14){ // 獸：蓬亂鬃毛
  poly([[-12,10],[-28,4],[-18,-2],[-32,-12],[-14,-12],[-24,-26],[-4,-20],[2,-30],[8,-18],[18,-22],[15,-10],[18,-4],[8,-9],[-8,-8]],L.hair,hx,hy);
  seg([hx-d*14,hy-7],[hx+d*13,hy-7],3,L.hb)
 }else if(li===15){ // 羽：兜帽、羽毛
  poly([[-17,10],[-18,-8],[-10,-19],[6,-20],[16,-11],[16,-1],[9,-8],[-6,-8],[-12,12]],L.top,hx,hy);
  ctx.fillStyle=C(L.hb);ctx.strokeStyle=OUT;ctx.lineWidth=1.3*OLW;ctx.beginPath();ctx.ellipse(hx-d*14,hy-20,3,11,-.6*d,0,6.3);ctx.fill();ctx.stroke()
 }else if(li===7){ // 月：長髮高馬尾（馬尾在身後另畫）、額前細金冠與月紋
  poly([[-15,6],[-16,-9],[-9,-17],[6,-18],[15,-10],[14,-3],[7,-9],[-5,-8],[-11,8]],L.hair,hx,hy);
  ctx.fillStyle=C(L.hb);ctx.strokeStyle=OUT;ctx.lineWidth=1.5*OLW;ctx.beginPath();ctx.arc(hx-d*9,hy-15,3.2,0,6.3);ctx.fill();ctx.stroke(); // 馬尾髮圈
  seg([hx-d*13,hy-7],[hx+d*14,hy-6],2.4,L.hb);
  if(!fl){ctx.strokeStyle='#fff4d6';ctx.lineWidth=2;ctx.beginPath();ctx.arc(hx+d*5,hy-6,3,-1.2*d+(d<0?Math.PI:0),1.2*d+(d<0?Math.PI:0),d<0);ctx.stroke()}
 }else if(li===16){ // 巨：光頭、濃眉、大鬍子
  // 鬍子改在新頭型座標裡畫（見 beard）

  if(!fl){ctx.strokeStyle='rgba(255,255,255,.4)';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(hx-d*2,hy-6,8,3.7,4.5);ctx.stroke()}
 }else if(li===17){ // 燼：灰白長髮、額前紅繩、臉上傷疤
  const wv=Math.sin(G.frame*.2);poly([[-14,4],[-16,-10],[-8,-18],[8,-18],[15,-10],[14,-2],[6,-9],[-6,-8],[-12,8]],L.hair,hx,hy);
  seg([hx-d*14,hy-7],[hx+d*14,hy-7],2.6,L.hb);
  if(!fl){ctx.strokeStyle='#c1121f';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(hx+d*3,hy-6);ctx.lineTo(hx+d*11,hy+6);ctx.stroke()}
 }else if(li===18){ // 隼：往後飛的尖髮、護目鏡
  poly([[-14,2],[-34,-2],[-18,-8],[-36,-16],[-14,-15],[-26,-28],[-2,-20],[10,-24],[13,-14],[16,-7],[8,-10],[-8,-8]],L.hair,hx,hy);
  seg([hx-d*15,hy-7],[hx+d*14,hy-7],3.4,L.hb);
  ctx.fillStyle=C('#1d3557');ctx.strokeStyle=OUT;ctx.lineWidth=1.4*OLW;ctx.beginPath();ctx.ellipse(hx+d*7,hy-6,5,4,0,0,6.3);ctx.fill();ctx.stroke();
  if(!fl){ctx.fillStyle='rgba(255,214,10,.85)';ctx.beginPath();ctx.ellipse(hx+d*8,hy-7,2.2,1.6,0,0,6.3);ctx.fill()}
 }else if(li===19){ // 鏡：中分直髮、鏡面半罩
  poly([[-15,10],[-16,-8],[-8,-18],[0,-19],[8,-18],[15,-10],[15,4],[10,-6],[0,-14],[-8,-8],[-11,12]],L.hair,hx,hy);
  ctx.fillStyle=C('#dff6f7');ctx.strokeStyle=OUT;ctx.lineWidth=1.5*OLW;ctx.beginPath();ctx.moveTo(hx-d*3,hy-11);ctx.lineTo(hx+d*(hr+2),hy-11);ctx.lineTo(hx+d*(hr+1),hy-1);ctx.lineTo(hx+d*1,hy);ctx.closePath();ctx.fill();ctx.stroke();
  if(!fl){ctx.strokeStyle='rgba(255,255,255,.95)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(hx+d*4,hy-9);ctx.lineTo(hx+d*8,hy-3);ctx.stroke();glow(hx+d*8,hy-6,8,L.hb,.5)}
 }
 
 // 女性：耳前垂下的鬢髮，框住臉型（霜較短、蝶是髮髻不加）
 if(soft&&li!==10){const ln2=li===5?9:li===19?15:14;const p=new Path2D(),X=v=>hx+(v-2.6)*d;p.moveTo(X(-2),-9);p.quadraticCurveTo(X(5),-6,X(4.4),2);p.quadraticCurveTo(X(4.2),ln2-3,X(2.2),ln2+2);p.quadraticCurveTo(X(.6),ln2-4,X(.2),2);p.quadraticCurveTo(X(-.6),-3,X(-2),-9);
  ctx.strokeStyle=OUT;ctx.lineWidth=2*OLW/hk;ctx.lineJoin='round';ctx.stroke(p);part(p,L.hair,5);if(dt&&!fl){ctx.strokeStyle=tsh(L.hair,-.45);ctx.lineWidth=.7/hk;ctx.beginPath();ctx.moveTo(X(1.8),-5);ctx.quadraticCurveTo(X(3),3,X(2.3),ln2-1);ctx.stroke()}}
 // 瀏海：一撮一撮彎的髮束，根部藏進頭髮裡（不描根部的邊），尖端垂過頭帶到眉上，不遮眼睛
 {const BG=li===0||li===3||li===6||li===18?[[-2,4,.5,1],[3,8.5,5.5,-3.5],[7.5,12.5,10,-4.2],[11,14.5,14,-2.5]]:li===14?[[-3,3,-.5,2.5],[2,7.5,4.5,-2.5],[6.5,11.5,9.5,-3.8],[10.5,15,14.5,-1.5]]:li===7?[[0,7,3,-2],[7.5,14.5,12.8,-4.5]]:li===8||li===1?[[0,5,2,-2.5],[4.5,9.5,7,-5],[9,14,12,-4.5]]:li===12||li===17?[[-2,9,3,.8],[6,14.5,13.5,-3.5]]:li===15?[[3,8,5,-3],[7,12,10,-4.5]]:null;
  if(BG)for(const[x0,x1,tx,ty]of BG){const ry=-12,p=new Path2D(),X=v=>hx+v*d;p.moveTo(X(x0),ry);p.quadraticCurveTo(X((x0+tx)/2-.9),(ry+ty)/2+1.2,X(tx),ty);p.quadraticCurveTo(X((x1+tx)/2+.7),(ry+ty)/2,X(x1),ry);
   ctx.strokeStyle=OUT;ctx.lineWidth=2*OLW/hk;ctx.lineJoin='round';ctx.stroke(p);part(p,L.hair,5);if(dt&&!fl){ctx.strokeStyle=tsh(L.hair,-.45);ctx.lineWidth=.7/hk;ctx.beginPath();ctx.moveTo(X((x0+x1)/2),ry+2);ctx.quadraticCurveTo(X((x0+x1+2*tx)/4-.4),(ry+ty)/2+.5,X(tx*.85+(x0+x1)/2*.15),ty-1.2);ctx.stroke()}}}
});
 if(PS&&!fl&&!f.lo)face();
 // 肩甲(鋼)
 if(PS)if(li===1){const px=SHl[0],py=sh+3;let fs2=C(L.top2);if(!fl){fs2=ctx.createRadialGradient(px-4,py-5,1,px,py,12);fs2.addColorStop(0,shade(L.top2,.45));fs2.addColorStop(.6,L.top2);fs2.addColorStop(1,shade(L.top2,-.3))}ctx.fillStyle=fs2;ctx.strokeStyle=OUT;ctx.lineWidth=2*OLW;ctx.beginPath();ctx.arc(px,py,11,0,6.3);ctx.fill();ctx.stroke();if(!fl){ctx.strokeStyle=shade(L.top2,-.4);ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(px,py,7.5,Math.PI*.9,Math.PI*2.1);ctx.stroke();ctx.fillStyle='#eef4ff';for(const q of[-1,1]){ctx.beginPath();ctx.arc(px+q*6,py+4,1.3,0,6.3);ctx.fill()}}}
 // 前側手（武器在手臂下面）
 if(PS){
 if(ch.blade&&!f.tint){const B=R(fh),E0=R([ln+3,sh+3]);let ux=B[0]-E0[0],uy=B[1]-E0[1];const l=Math.hypot(ux,uy)||1;ux/=l;uy/=l;const tip=[B[0]+ux*50+d*4,B[1]+uy*50-22];
  // 刀：微彎的刀身（刀背厚、刃口一道白光、刃文）、刀鐔、菱形纏繩的握柄
  let vx=tip[0]-B[0],vy=tip[1]-B[1];const bl=Math.hypot(vx,vy)||1;vx/=bl;vy/=bl;const nx=-vy,ny=vx,sg=(nx*LD[0]+ny*LD[1])>0?1:-1,Q=(t,o)=>{const c=Math.sin(t*Math.PI)*2.4*sg;return[B[0]+vx*(5+t*(bl-5))+nx*(o+c),B[1]+vy*(5+t*(bl-5))+ny*(o+c)]};
  const bp=new Path2D();for(let i=0;i<=8;i++){const t=i/8,q=Q(t,2.2*(1-t*.8)*sg);i?bp.lineTo(q[0],q[1]):bp.moveTo(q[0],q[1])}for(let i=8;i>=0;i--){const t=i/8,q=Q(t,-1.2*(1-t*.85)*sg);bp.lineTo(q[0],q[1])}bp.closePath();
  ctx.lineJoin='round';ctx.strokeStyle=OUT;ctx.lineWidth=2.4;ctx.stroke(bp);ctx.fillStyle=C('#d4dce8');ctx.fill(bp);
  if(dt){ctx.save();ctx.clip(bp);ctx.fillStyle='#9aa6ba';ctx.translate(nx*sg*1.4,ny*sg*1.4);ctx.fill(bp);ctx.restore();ctx.strokeStyle='#ffffff';ctx.lineWidth=.9;ctx.beginPath();for(let i=0;i<=8;i++){const q=Q(i/8,-.7*sg*(1-i/10));i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])}ctx.stroke();
   ctx.strokeStyle='rgba(240,246,255,.75)';ctx.lineWidth=.6;ctx.beginPath();for(let i=0;i<=14;i++){const q=Q(i/14*.9,(.2+Math.sin(i*2.1)*.35)*sg);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])}ctx.stroke()}
  {const g0=[B[0]+vx*4.5,B[1]+vy*4.5];ctx.save();ctx.translate(g0[0],g0[1]);ctx.rotate(Math.atan2(vy,vx));ctx.fillStyle=C('#2a2420');ctx.strokeStyle=OUT;ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(0,0,1.9,5.4,0,0,6.3);ctx.fill();ctx.stroke();ctx.strokeStyle=C('#ffd166');ctx.lineWidth=.8;ctx.beginPath();ctx.ellipse(0,0,1.2,4.5,0,0,6.3);ctx.stroke();ctx.restore()}
  {const h0=[B[0]-vx*11,B[1]-vy*11],h1=[B[0]+vx*4,B[1]+vy*4];ctx.lineCap='round';ctx.strokeStyle=OUT;ctx.lineWidth=6.6;ctx.beginPath();ctx.moveTo(h0[0],h0[1]);ctx.lineTo(h1[0],h1[1]);ctx.stroke();ctx.strokeStyle=C('#3a2a20');ctx.lineWidth=4.4;ctx.stroke();
   if(dt){ctx.strokeStyle='#e8dcc0';ctx.lineWidth=.8;ctx.beginPath();for(let k=0;k<4;k++){const a0=lerp(h0,h1,k/4),a1=lerp(h0,h1,(k+.5)/4),a2=lerp(h0,h1,(k+1)/4);ctx.moveTo(a0[0]+nx*1.9,a0[1]+ny*1.9);ctx.lineTo(a1[0]-nx*1.9,a1[1]-ny*1.9);ctx.lineTo(a2[0]+nx*1.9,a2[1]+ny*1.9)}ctx.stroke()}}}
 if(ch.staff){const A=R(bh),B=R(fh);let ux=B[0]-A[0],uy=B[1]-A[1];const l=Math.hypot(ux,uy);if(l<6){ux=d;uy=0}else{ux/=l;uy/=l}
  // 棍：木色＋背光側暗線、受光側亮線、木紋，兩端金屬箍
  const tip=[B[0]+ux*(52+stR),B[1]+uy*(52+stR)],but=[A[0]-ux*30,A[1]-uy*30],nx=-uy,ny=ux,sg=(nx*LD[0]+ny*LD[1])>0?1:-1;ctx.lineCap='round';
  const off=(o,c,wd,dash)=>{ctx.strokeStyle=c;ctx.lineWidth=wd;if(dash)ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(but[0]+nx*o,but[1]+ny*o);ctx.lineTo(tip[0]+nx*o,tip[1]+ny*o);ctx.stroke();if(dash)ctx.setLineDash([])};
  off(0,OUT,7.6);off(0,C('#8a5a2a'),5);if(dt){off(-sg*1.5,'#5a3414',1.7);off(sg*1.2,'#d0a060',1.1);off(-sg*.2,'rgba(60,30,10,.45)',.6,[6,10])}
  for(const[q,s2]of[[tip,-1],[but,1]]){const a0=[q[0]+ux*s2*.5,q[1]+uy*s2*.5],a1=[q[0]+ux*s2*9,q[1]+uy*s2*9];ctx.strokeStyle=OUT;ctx.lineWidth=8.6;ctx.beginPath();ctx.moveTo(a0[0],a0[1]);ctx.lineTo(a1[0],a1[1]);ctx.stroke();ctx.strokeStyle=C(L.hb);ctx.lineWidth=6.2;ctx.stroke();
   if(dt){ctx.strokeStyle=tsh(L.hb,-.4);ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(a0[0]-nx*sg*2,a0[1]-ny*sg*2);ctx.lineTo(a1[0]-nx*sg*2,a1[1]-ny*sg*2);ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a0[0]+nx*sg*1.5,a0[1]+ny*sg*1.5);ctx.lineTo(a1[0]+nx*sg*1.5,a1[1]+ny*sg*1.5);ctx.stroke()}}}
 }
 if(!bUp)arm(-9,bh,0);
 if(!armUp)arm(7,fh,1);
 if(PS&&li===10&&!f.tint){const H=R(fh);fan(H[0]+d*4,H[1]-4,15,d>0?-.2:Math.PI+.2,C(L.top),C(L.top2))} // 蝶拿著扇子
 }
 // 臉：眼（上眼瞼粗、眼白、虹膜、反光）、眉、鼻孔、嘴；受擊閉眼張嘴，KO 翻白眼
 function face(){
  // 年輕角色：眼睛大而亮、位置略低、眉毛細而上揚；五官都在較短的臉上（MV：嘴、鼻往上移）
  const atk=f.st==='atk'&&a&&f.t>a.su,dk='#1a1012',E=hpt(li===2?.6:YNG?.55:.52,YNG?.1:.04),ex=E[0],ey=E[1],D=d,ES=(YNG?(MY?1.1:1.16):1)*FK,EH=YNG?(MY?1.24:1.38):1,X=(u,v)=>[ex+D*u*ES,ey+v*ES],XE=(u,v)=>[ex+D*u*ES,ey+v*ES*EH],MV=YNG?(soft?-.13:-.09):0;
  {const m=ctx.getTransform();EYEPT=[m.a*ex+m.c*ey+m.e,m.b*ex+m.d*ey+m.f]} // 眼睛的畫面座標（超必殺特寫的眼神閃光對準這裡）
  if(li===2){glow(ex,ey,8,'#e3ccff',.7);ctx.fillStyle='#f3e8ff';ctx.beginPath();ctx.ellipse(ex,ey,2.8,1.5,0,0,6.3);ctx.fill();return}
  const noEye=li===11||li===19||li===18,noMouth=li===2||li===9||li===11||li===13||li===16;
  if(!noEye){
   const brC=tsh(li===16?L.hair:L.hair==='#f4f6ff'||L.hair==='#eaf6ff'||L.hair==='#e9edc9'||L.hair==='#f1faee'||L.hair==='#e0e1dd'?'#8a8aa0':L.hair,-.2),ang=hit||atk?1:0;
   if(hit||(ko&&f.st!=='ko')){ctx.strokeStyle=dk;ctx.lineWidth=1.5;ctx.beginPath();const p=X(-2.2,-1),q=X(1.8,.4),r=X(-2,1.6);ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.lineTo(r[0],r[1]);ctx.stroke()}
   else{
    const ep=new Path2D(),p0=YNG?XE(-2.4,-.4):XE(-2.3,.3),p1_=XE(YNG?-.4:-.2,YNG?-2.1:-1.9),p2_=YNG?XE(2.2,.05):XE(2.3,-.5),p3=XE(YNG?0:.2,YNG?1.45:1.5); /* 年輕：外眼角上揚、內眼角略低 */ep.moveTo(p0[0],p0[1]);ep.quadraticCurveTo(p1_[0],p1_[1],p2_[0],p2_[1]);ep.quadraticCurveTo(p3[0],p3[1],p0[0],p0[1]);ep.closePath();
    ctx.fillStyle=YNG?'#fbf8f2':'#f4ede2';ctx.fill(ep);
    if(!ko){ctx.save();ctx.clip(ep);const ic=YNG?X(.55,MY?-.12:.1):X(.75,-.05),ir=MY?1.5:YNG?1.6:1.35;ctx.fillStyle=L.eye||'#3a2418';ctx.beginPath();ctx.arc(ic[0],ic[1],ir*ES,0,6.3);ctx.fill();
     if(YNG){ctx.fillStyle='rgba(255,255,255,.28)';ctx.beginPath();ctx.arc(ic[0]-D*.2,ic[1]+.9,ir*.75,0,6.3);ctx.fill()} // 虹膜下半較亮
     ctx.fillStyle='#0a0606';ctx.beginPath();ctx.arc(ic[0]+D*.15,ic[1],.6*ES,0,6.3);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(ic[0]+D*.35*ES,ic[1]-.6*ES,(YNG?.55:.38)*ES,0,6.3);ctx.fill();if(YNG){ctx.beginPath();ctx.arc(ic[0]-D*.55,ic[1]+.8,.32,0,6.3);ctx.fill()}ctx.restore()}
    ctx.strokeStyle=dk;ctx.lineWidth=MY?1.75:YNG?1.5:1.45;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.quadraticCurveTo(p1_[0],p1_[1],p2_[0],p2_[1]);ctx.stroke();
    if(YNG){const t0=XE(-3.2,-1.05);ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(t0[0],t0[1]);ctx.stroke()} // 外眼角往上的小勾
    if(soft){const Q=t=>[(1-t)*(1-t)*p0[0]+2*t*(1-t)*p1_[0]+t*t*p2_[0],(1-t)*(1-t)*p0[1]+2*t*(1-t)*p1_[1]+t*t*p2_[1]];ctx.lineWidth=.9;ctx.beginPath();for(const[t,dx,dy]of[[.1,-1.5,-1],[.24,-1.1,-1.45]]){const q=Q(t);ctx.moveTo(q[0],q[1]);ctx.lineTo(q[0]+D*dx*ES*.8,q[1]+dy*ES*.8)}ctx.stroke()} // 睫毛：從上眼線靠外眼角處往外上方翹
    if(!YNG){ctx.lineWidth=.6;ctx.beginPath();const q0=X(-1.6,.9),q1=X(.4,1.6),q2=X(2,.2);ctx.moveTo(q0[0],q0[1]);ctx.quadraticCurveTo(q1[0],q1[1],q2[0],q2[1]);ctx.stroke()}}
   // 眼窩陰影（眉骨下）、顴骨高光
   if(dt&&YNG&&!MY){const ck=hpt(.56,.34);ctx.fillStyle=soft?'#ff8a8a':'#e8907a';ctx.globalAlpha*=soft?.26:.07;ctx.beginPath();ctx.ellipse(ck[0],ck[1],3*FK,1.5*FK,-.15*d,0,6.3);ctx.fill();ctx.globalAlpha/=soft?.26:.07} // 年輕：臉頰淡淡紅暈
   if(dt&&!YNG){const g0=X(-2.8,-1.9),g1=X(.2,-2.9),g2=X(2.9,-1.3);ctx.strokeStyle=tsh(L.skin,-.32);ctx.lineWidth=1.3;ctx.globalAlpha*=.8;ctx.beginPath();ctx.moveTo(g0[0],g0[1]);ctx.quadraticCurveTo(g1[0],g1[1],g2[0],g2[1]);ctx.stroke();ctx.globalAlpha/=.8;
    const ck=hpt(.62,.3);ctx.fillStyle=tsh(L.skin,.32);ctx.globalAlpha*=.55;ctx.beginPath();ctx.ellipse(ck[0],ck[1],2.2,1.2,-.3*d,0,6.3);ctx.fill();ctx.globalAlpha/=.55}
   // 眉毛：粗、往鼻樑壓低（攻擊、受擊時更低）
   const bp=new Path2D();
   if(MY){const o=X(-3.4,-3.25-ang*.2),at=X(-.4,-4.4+ang*.3),it=X(3.15,-3.45+ang*.9),ib=X(3.05,-2.05+ang*.9),ab=X(-.4,-3+ang*.3);bp.moveTo(o[0],o[1]);bp.quadraticCurveTo(at[0],at[1],it[0],it[1]);bp.lineTo(ib[0],ib[1]);bp.quadraticCurveTo(ab[0],ab[1],o[0],o[1])} // 男性：粗而直、貼近眼睛、眉頭往鼻樑壓的劍眉
   else if(YNG){const BY=-1,o=X(-3.1,-2.45+BY-ang*.2),at=X(-.3,-4.15+BY+ang*.4),it=X(2.9,-3.05+BY+ang*.9),ib=X(2.75,-2.1+BY+ang*.9),ab=X(-.3,-3.3+BY+ang*.4);bp.moveTo(o[0],o[1]);bp.quadraticCurveTo(at[0],at[1],it[0],it[1]);bp.lineTo(ib[0],ib[1]);bp.quadraticCurveTo(ab[0],ab[1],o[0],o[1])} // 年輕：眉頭粗、眉尾收細的自然弧度
   else{const c0=X(-2.9,-2.9-ang*.2),c1=X(.2,-3.9+ang*.4),c2=X(3,-2.2+ang*.9),c3=X(2.8,-1.2+ang*.9),c4=X(0,-2.6+ang*.4),c5=X(-2.8,-2.1-ang*.2);bp.moveTo(c0[0],c0[1]);bp.quadraticCurveTo(c1[0],c1[1],c2[0],c2[1]);bp.lineTo(c3[0],c3[1]);bp.quadraticCurveTo(c4[0],c4[1],c5[0],c5[1])}bp.closePath();ctx.fillStyle=brC;ctx.fill(bp);ctx.strokeStyle=dk;ctx.lineWidth=.6;ctx.stroke(bp)}
  // 鼻孔
  if(YNG){const n0=hpt(soft?.9:.93,soft?.4:.42),n1=hpt(soft?.95:.99,soft?.41:.43);ctx.strokeStyle=tln(L.skin);ctx.lineWidth=.8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(n0[0],n0[1]);ctx.lineTo(n1[0],n1[1]);ctx.stroke();
   if(MY&&dt){const b0=hpt(.9,.06),b1=hpt(.93,.24),b2=hpt(.98,.33),w0=hpt(.86,.36),w1=hpt(.84,.42),w2=hpt(.89,.45);ctx.strokeStyle=tsh(L.skin,-.3);ctx.lineWidth=.75;ctx.beginPath();ctx.moveTo(b0[0],b0[1]);ctx.quadraticCurveTo(b1[0],b1[1],b2[0],b2[1]);ctx.stroke();ctx.strokeStyle=tln(L.skin);ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(w0[0],w0[1]);ctx.quadraticCurveTo(w1[0],w1[1],w2[0],w2[1]);ctx.stroke()}} /* 男性：鼻樑側線＋鼻翼 */else{const n0=hpt(.9,.44),n1=hpt(.98,.5),n2=hpt(1.03,.46);ctx.strokeStyle=tln(L.skin);ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(n0[0],n0[1]);ctx.quadraticCurveTo(n1[0],n1[1],n2[0],n2[1]);ctx.stroke()}
  if(!noMouth){
   if(hit||ko||atk){const m=new Path2D(),a1=hpt(.66,.66+MV),a2=hpt(.93,.62+MV),a3=hpt(.91,(hit||ko?.9:.8)+MV*1.2),a4=hpt(.7,(hit||ko?.86:.78)+MV*1.2);m.moveTo(a1[0],a1[1]);m.lineTo(a2[0],a2[1]);m.lineTo(a3[0],a3[1]);m.lineTo(a4[0],a4[1]);m.closePath();ctx.fillStyle='#4a1414';ctx.fill(m);
    ctx.save();ctx.clip(m);ctx.fillStyle='#f4ede2';ctx.fillRect(Math.min(a1[0],a2[0])-1,a1[1]-3,Math.abs(a2[0]-a1[0])+2,3.6);ctx.restore();ctx.strokeStyle=dk;ctx.lineWidth=.8;ctx.stroke(m)}
   else{const m0=hpt(.66,.75+MV),m1=hpt(.8,.73+MV+(YNG?.03:0)),m2=hpt(.91,.71+MV);if(soft){const lp=hpt(.8,.78+MV);ctx.fillStyle='#d4646e';ctx.globalAlpha*=.85;ctx.beginPath();ctx.ellipse(lp[0],lp[1],1.6,.85,0,0,6.3);ctx.fill();ctx.globalAlpha/=.85}ctx.strokeStyle=tln(L.skin);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(m0[0],m0[1]);ctx.quadraticCurveTo(m1[0],m1[1],m2[0],m2[1]);ctx.stroke();
    if(dt&&!YNG){const l0=hpt(.72,.84),l1=hpt(.86,.83);ctx.strokeStyle=tsh(L.skin,-.3);ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(l0[0],l0[1]);ctx.lineTo(l1[0],l1[1]);ctx.stroke()}}}
 }
 // 第 0 輪：整個身體的剪影外框（殘影等染色時不畫）；第 1 輪：身後的裝飾 → 身體上色
 ctx.lineCap='round';ctx.lineJoin='round';
 // 3D 角色（試做：烈，設定裡開啟）：同一組 2D 關節驅動 3D 骨架，畫好就跳過 2D 身體；頭像（沒有 hp）維持 2D
 if(!(li===0&&f.hp!==undefined&&M3D&&m3Draw(f,hip,sh,ln,ff,bf,fh,bh,d,fl,L,K,RB))){
 if(!f.tint&&!f.lo){PS=0;body()}
 PS=1;
 {
 if(li===2)strip(RB('sc',[SHl[0],sh+2],6,7.6,.12,.26,-.92,.25),7.4,4.4,L.belt,7);
 if(li===5)strip(RB('lh',HS(-d*hr*.55,-2),5,6.4,.55,.03,-.25,.97),7*hk,2.4*hk,L.hair,7);
 if(li===7)strip(RB('pt',HS(-d*10,-15),6,6.6,.42,.07,-.72,.68),7.4*hk,2*hk,L.hair,7); // 月：高馬尾
 if(li===19)strip(RB('mh',HS(-d*hr*.5,0),5,6,.55,.03,-.2,.98),8*hk,3.4*hk,L.hair,7); // 鏡：背後長直髮
 if(li===6)strip(RB('t6',HS(-d*12,-7),7,5.8,.1,.24,-.97,.1),4.6*hk,2.6*hk,L.hb,4);
 if(ch.boss&&!fl)headSpace(()=>bossDeco(0,0,d));
 if(li===15){const q=[SHl[0]-d*12,sh+4];ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(-.45*d);ctx.fillStyle=C('#6b4226');ctx.strokeStyle=OUT;ctx.lineWidth=1.8*OLW;ctx.fillRect(-6,-6,12,40);ctx.strokeRect(-6,-6,12,40);ctx.strokeStyle=C('#e9ecef');ctx.lineWidth=1.5;for(const o of[-3,0,3]){ctx.beginPath();ctx.moveTo(o,-6);ctx.lineTo(o,-16);ctx.stroke()}ctx.fillStyle=C(L.hb);for(const o of[-3,0,3]){ctx.beginPath();ctx.moveTo(o-2,-16);ctx.lineTo(o,-22);ctx.lineTo(o+2,-16);ctx.fill()}ctx.restore()}
 }
 body();
 }
 ctx.restore();
 // 中毒：冒綠色泡泡；強化：火焰光環
 if(f.pz>0&&!f.tint){ctx.save();for(let k=0;k<3;k++){const yy=f.y-70-((G.frame*1.4+k*24)%70),xx=f.x+Math.sin(G.frame*.1+k*2)*14;ctx.globalAlpha=.75;ctx.fillStyle=f.pzc?'#ff8a3a':'#a3e635';ctx.strokeStyle='#2f3b1f';ctx.lineWidth=1;ctx.beginPath();ctx.arc(xx,yy,3+k,0,6.3);ctx.fill();ctx.stroke()}ctx.restore()}
 if(f.wk>0&&!f.tint){ctx.save();ctx.strokeStyle='rgba(199,125,255,.8)';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.lineDashOffset=G.frame;ctx.beginPath();ctx.ellipse(f.x,f.y-2,30,8,0,0,6.3);ctx.stroke();ctx.restore()}
 if(f.sl>0&&!f.tint){ctx.save();ctx.strokeStyle='rgba(67,97,238,.85)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(f.x,f.y-4,24,6,0,0,6.3);ctx.stroke();ctx.restore()}
 if(ch.rg&&f.hp<ch.hp*(f.hm||1)*.35&&f.st!=='ko'&&!f.tint)glow(f.x,f.y-60,74+Math.sin(G.frame*.5)*8,'#c1121f',.35); // 狂暴
 if(f.pw>0&&!f.tint)glow(f.x,f.y-60,80+Math.sin(G.frame*.4)*8,colOf(f),.35);
 // 攻擊揮動軌跡
 const T=f.tr||(f.tr=[]);
 if(G.phase==='intro')T.length=0;
 if(f.lt!==G.frame){f.lt=G.frame;if(trk)T.push(trk);else if(T.length)T.shift();if(T.length>7)T.shift()}
 if(ART&&trk&&a&&f.t>a.su&&f.t<=a.su+2&&!f.tint)smear(f,trk,kl?hip:sh,CC);
 if(T.length>1){ctx.save();ctx.lineCap='round';for(let i=1;i<T.length;i++){const al=i/T.length;ctx.beginPath();ctx.moveTo(T[i-1][0],T[i-1][1]);ctx.lineTo(T[i][0],T[i][1]);ctx.globalCompositeOperation='lighter';ctx.strokeStyle=CC;ctx.globalAlpha=al*.3;ctx.lineWidth=(2+i*1.6)*2.6;ctx.stroke();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=al*.75;ctx.strokeStyle=CC2;ctx.lineWidth=2+i*1.6;ctx.stroke()}ctx.restore()}
 if(f.st==='dash'&&!f.tint){ctx.save();ctx.fillStyle=CC2;for(let i=0;i<4;i++){ctx.globalAlpha=.32-i*.07;ctx.fillRect(f.x-f.dd*(22+i*16)-(f.dd>0?36:0),f.y-100+i*24,36,3)}ctx.restore()}
}
function hud(){
 if(ART)return artHud();
 [p1,p2].forEach((f,k)=>{
  const w=380,x=k?W-40-w:40,y=34,h=24,mh=f.ch.hp*(f.hm||1),r=f.hp/mh,lr=f.lag/mh;
  const bw=v=>w*Math.max(0,v),bx=v=>k?x+w-bw(v):x;
  ctx.fillStyle='#000a';ctx.fillRect(x-3,y-3,w+6,h+6);
  ctx.fillStyle='#fff';ctx.fillRect(bx(lr),y,bw(lr),h);
  ctx.fillStyle=r>.5?'#3ddc6a':r>.25?'#ffd23d':'#ff4040';ctx.fillRect(bx(r),y,bw(r),h);
  const mw=w*.6,mx=k?x+w-mw:x,my=y+h+10,fl=!CALM&&G.frame%16<8;
  ctx.fillStyle='#000a';ctx.fillRect(mx-2,my-2,mw+4,14);
  ctx.fillStyle=f.mt>=100?(fl?'#fff27a':'#ff9d2e'):f.mt>=50?(fl?'#ffb347':'#ff8a2e'):'#4dd2ff';const mbw=mw*f.mt/100;ctx.fillRect(k?mx+mw-mbw:mx,my,mbw,10);
  ctx.fillStyle='#fff8';ctx.fillRect(mx+mw/2-1,my,2,10);
  // 防禦耐久條（血條下方）與爆氣（氣槽旁）
  {const gw=w*.45,gx=k?x+w-gw:x,gy=y+h+2,gr=Math.max(0,f.gd??100)/100;ctx.fillStyle='#000a';ctx.fillRect(gx,gy,gw,5);ctx.fillStyle=gr<.35?(fl?'#ff6b6b':'#ff9f9f'):'#7ec8ff';ctx.fillRect(k?gx+gw-gw*gr:gx,gy,gw*gr,5)}
  {const bx2=k?mx-16:mx+mw+16,by2=my+5;ctx.beginPath();ctx.arc(bx2,by2,9,0,6.3);ctx.fillStyle=f.bu?'#ff4d6d':'#333a';ctx.fill();ctx.strokeStyle=f.bu?'#ffe14d':'#555';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=f.bu?'#fff':'#777';ctx.font='bold 11px '+FONT;ctx.textAlign='center';ctx.fillText('爆',bx2,by2+4);ctx.textAlign=k?'right':'left';dashIcon(k?bx2-22:bx2+22,by2,f);finIcon(k?bx2-44:bx2+44,by2,f);ctx.textAlign=k?'right':'left'}
  ctx.font='bold 18px '+FONT;ctx.textAlign=k?'right':'left';ctx.fillStyle='#fff';
  ctx.fillText((k?(G.mode===1?'電腦 ':G.mode===3?'木樁 ':'P2 '):'P1 ')+f.ch.n+(ttlOf(f)?'「'+ttlOf(f)+'」':'')+(f.sty?'・'+STY[chi(f.ch)].n:'')+(f.ch.ld?'・編招':'')+(G.mode===4&&k===NET.slot?'（你）':'')+(f.sm?'　簡易':'')+(k&&G.mode===1&&!RP&&PTN[f.ai.pt]?'　'+PTN[f.ai.pt]:''),k?x+w:x,24);
  for(let j=0;j<2;j++){ctx.fillStyle=j<f.wins?'#ffe14d':'#fff3';ctx.beginPath();ctx.arc(k?x+w-8-j*20:x+8+j*20,my+30,7,0,6.3);ctx.fill()}
  const o=k?p1:p2;
  if(o.combo>=2&&G.phase!=='over'){ctx.font='900 34px '+FONT;ctx.fillStyle='#ffe14d';ctx.strokeStyle='#000';ctx.lineWidth=5;const t=o.combo+' HIT! '+Math.round(o.cd);ctx.strokeText(t,k?x+w:x,150);ctx.fillText(t,k?x+w:x,150)}
 });
 ctx.textAlign='center';ctx.font='900 44px '+FONT;ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=6;
 const t=G.mode===3?'∞':String(Math.max(0,G.time));ctx.strokeText(t,W/2,64);ctx.fillText(t,W/2,64);
}
function amb(){const t=performance.now(),s=G.stage;ctx.save();for(let i=0;i<46;i++){const k=1+i%3;let x,y;
 if(s===0){x=(i*131+t*.03*k)%W;y=(t*.45*k+i*47)%GY;ctx.fillStyle='rgba(180,200,255,.3)';ctx.fillRect(x,y,1,8+k*4)}
 else if(s===1){x=(i*131+Math.sin(t*.001+i)*30+W)%W;y=GY-((t*.03*k+i*47)%GY);ctx.fillStyle='rgba(255,'+(140+i*2)+',80,.7)';ctx.fillRect(x,y,k,k)}
 else if(s===2){x=(i*131+Math.sin(t*.0012+i)*40+W)%W;y=(t*.04*k+i*47)%GY;ctx.fillStyle='rgba(255,255,255,.75)';ctx.fillRect(x,y,k,k)}
 else if(s===3){x=(i*131+Math.sin(t*.002+i)*24+W)%W;y=GY-((t*.06*k+i*53)%GY);ctx.fillStyle=i%3?'rgba(255,140,40,.8)':'rgba(255,220,120,.9)';ctx.fillRect(x,y,k+.5,k+.5)}
 else if(s===5){x=(i*97+t*.02*k)%W;y=100+((i*61+t*.01*k)%(GY-110));ctx.fillStyle='rgba(200,210,230,.25)';ctx.fillRect(x,y,k*.8,k*.8)}
 else if(s===6){x=(i*131+t*.02*k+W)%W;y=(i*47+Math.sin(t*.001+i)*20)%GY;ctx.fillStyle=i%3?'rgba(255,250,220,.7)':'rgba(255,230,150,.85)';ctx.beginPath();ctx.arc(x,y,k*.9,0,6.3);ctx.fill()}
 else{x=(i*131+Math.sin(t*.0015+i)*60+W)%W;y=(t*.035*k+i*47)%GY;ctx.save();ctx.translate(x,y);ctx.rotate(t*.002*k+i);ctx.fillStyle=i%2?'rgba(140,200,110,.75)':'rgba(200,230,140,.7)';ctx.beginPath();ctx.ellipse(0,0,5+k,1.8,0,0,6.3);ctx.fill();ctx.restore()}}ctx.restore()}
function draw(){
 if(XM){XM.draw();return}
 ctx.setTransform(RS,0,0,RS,0,0);ctx.imageSmoothingQuality='high';
 ctx.save();
 if(G.shake>.5){const sk=G.shake*(CALM?.2:1);ctx.translate((Math.random()-.5)*sk,(Math.random()-.5)*sk)}
 camKick();
 const z=G.cam.z,l=Math.max(0,Math.min(W-W/z,G.cam.cx-W/(2*z)));
 camApply(); // 縮放、平移、超必殺傾斜（37-arcade.js）
 bgDraw(l);amb();crowdDraw(l);hzDraw();if(p1)superBg();
 if(p1&&qHigh()){reflect();if(ART)castShadow()}
 if(p1){
  ghostDraw(); // 殘影畫在角色後方（46-vfx.js）
  [p1,p2].sort((a,b)=>(b.st==='ko'||b.st==='down')-(a.st==='ko'||a.st==='down')).forEach(f=>drawFX(f)); // 高畫質：筆觸紋理＋輪廓光（45-gfx.js）
  const TSm=ART&&!fxLo()&&toonSmoke(parts); // 卡通煙團、火團在飛行道具後面（46-vfx.js）
  for(const p of projs)drawProj(p);
  drawParts(parts,TSm);
  ctx.globalAlpha=1;
  if(G.hb)drawBoxes();
  if(G.win>=0&&(G.phase==='over'||(G.phase==='ko'&&G.pt<100))){const wf=G.win?p2:p1;if(wf.st==='win')quote(wf)}
  impactFrame();
 }
 ctx.restore();
 fgDraw();wxFog();
 if(!CALM&&now0()<G.rcF){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(90,200,255,'+((G.rcF-now0())/180*.22)+')';ctx.fillRect(0,0,W,H);ctx.restore()}
 if(p1&&qHigh())postFx();
 if(p1)dangerDraw();
 if(p1){fin2ArtDraw();fin3ArtDraw();finKoDraw();hud();routeHud();fin2Hint();supHud()}
 if(p1&&G.mode===3&&G.phase!=='menu'){if(TUT)tutHud();else trainHud()}
 overlayDraw();
 const now=performance.now();
 if(G.vs>0&&G.phase!=='menu'){vsScreen();vsDialog()}
 if(G.mt>0&&G.phase!=='menu'&&!(G.vs>0)){
  const el=G.mm-G.mt,pop=1+Math.max(0,12-el)/12*.6,al=Math.min(1,G.mt/12);
  if(ART)arcMsg(el,al);else{ctx.save();ctx.globalAlpha=al;ctx.translate(W/2,G.phase==='over'?168:H/2-20);ctx.scale(pop*(G.phase==='over'?.6:1),pop*(G.phase==='over'?.6:1));ctx.font='900 76px '+FONT;ctx.textAlign='center';ctx.lineWidth=9;ctx.strokeStyle='#000';ctx.lineJoin='round';ctx.strokeText(G.msg,0,0);ctx.fillStyle='#ffe14d';ctx.fillText(G.msg,0,0);ctx.restore();}
 }
 if(now<G.supEnd)supCine((G.supEnd-now)/850);
 if(now<G.finEnd)finBanner((G.finEnd-now)/1000);
 if(G.mode===4&&NET.watch&&G.phase!=='menu'){ctx.save();ctx.textAlign='right';ctx.font='bold 13px '+FONT;ctx.fillStyle='#ff6b6b';ctx.fillText('● 觀戰中　Esc 離開',W-14,H-10);ctx.restore()}
 if(G.mode===4&&NET.on&&G.phase!=='menu'){
  ctx.save();ctx.textAlign='right';ctx.font='12px '+FONT;ctx.fillStyle=NET.desync?'#ff6b6b':'#ffffffaa';ctx.fillText('延遲 '+Math.round(NET.rtt)+'ms・輸入延遲 '+(NET.DL|0)+' 幀'+(NET.via==='relay'?'・經由中繼':'')+(NET.desync?'　⚠ 狀態不同步，重新同步中…':performance.now()-NET.rsT<2500?'　✔ 已重新同步':''),W-12,H-10);
  ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='#000';ctx.fillStyle='#fff';ctx.font='bold 28px '+FONT;
  const st=NET.stallT?performance.now()-NET.stallT:0,tx=NET.gone?'對手已離開':NET.rc?'連線中斷，重新連線中…（'+Math.max(0,Math.ceil(20-(performance.now()-NET.rc.t)/1000))+' 秒）':st>8000?'連線中斷，按 Esc 離開':st>500?'等待對手…':'';
  if(tx){ctx.strokeText(tx,W/2,H/2+90);ctx.fillText(tx,W/2,H/2+90)}ctx.restore()}
 if(G.phase==='over'){ctx.textAlign='center';ctx.font='bold 24px '+FONT;ctx.fillStyle='#fff';ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,H-58,W,40);ctx.fillStyle='#fff';ctx.fillText(G.mode===4&&NET.watch?'觀戰中：等待雙方再戰…　Esc 離開':G.mode===4?(NET.reL?(NET.reR?'準備開始…':'已送出再戰邀請，等待對手…'):(NET.reR?'對手想再戰一局！按 Enter 接受　Esc 離開':'按 Enter 再戰一局　Esc 離開')):chainTip(),W/2,H-30);
  if(G.mode===4&&NET.on&&!NET.watch){const pc=CH[NET.pk]||CH[0];ctx.font='bold 18px '+FONT;ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(W/2-230,H-92,460,30);ctx.fillStyle=pc.col;ctx.fillText((NET.reL?'下一場：':'◀ 下一場：')+pc.n+'・'+pc.ds+(NET.reL?'（已鎖定）':' ▶')+(NET.reR?'　對手：'+(CH[NET.rpk]||CH[0]).n:''),W/2,H-71)}}
 if(p1)resultDraw();
 if(G.pause)pauseScreen();
}

