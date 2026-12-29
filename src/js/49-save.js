// ===== 薪火之路：存檔、快轉模擬 =====
// 欄位：mv 學會的招（來源角色編號→6 個位元，第 k 個位元＝SLOT[k]）、bond 羈絆點數、pd 待領取的招、
//       ld 單人編招、pv 雙人與連線編招、on 自訂編招開關（預設關閉）
const SAVE_KEY='fd_save',SAVE0=()=>({v:1,mv:{14:1,5:2,19:1},bond:{},pd:[],ld:{},pv:{},on:0}); // 一開始就會：獸・飛撲、霜・冰牆、鏡・明鏡
let SV=SAVE0();
// 逐欄檢查：型別或範圍不對的欄位換成預設值（讀檔、匯入存檔碼共用）；不是存檔就回傳 null。
// 之後的階段新增欄位時，SAVE0 補預設值、這裡補檢查；keep＝保留不認識的欄位（讀自己的檔時用，避免舊版網頁洗掉新版的進度）
const svInt=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,svObj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
function svFix(o,keep){if(!svObj(o)||o.v!==1||!svObj(o.mv))return null;
 const s=Object.assign({},keep?o:null,SAVE0()),by=(x,ok)=>{const r={};if(svObj(x))for(const k in x)if(/^\d+$/.test(k)&&+k<CH.length&&ok(x[k]))r[+k]=x[k];return r};
 s.mv=by(o.mv,v=>svInt(v,1,63));s.bond=by(o.bond,v=>svInt(v,1,99999));s.ld=by(o.ld,ldOk);s.pv=by(o.pv,ldOk);s.on=o.on?1:0;
 s.pd=(Array.isArray(o.pd)?o.pd:[]).filter(p=>svObj(p)&&svInt(p.c,0,CH.length-1)&&Array.isArray(p.k)&&p.k.length<=3&&p.k.every(k=>svInt(k,0,5))).slice(0,60);return s}
function svLoad(){let s=null;try{const t=localStorage.getItem(SAVE_KEY);if(t){try{s=svFix(JSON.parse(t),1)}catch(e){}if(!s)localStorage.setItem(SAVE_KEY+'_bad',t)}}catch(e){}SV=s||SAVE0()}
function svPut(){if(SIM)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(SV))}catch(e){toast('存檔失敗：瀏覽器空間不足，或不允許網頁存資料')}}
// 存檔碼：匯出是一串文字；匯入前先把目前的存檔備份起來，svUndo() 可以換回來
const svExport=()=>codeEnc(SV);
async function svImport(t){let o=null;try{o=svFix(await codeDec(String(t).trim()))}catch(e){}if(!o)return false;
 try{localStorage.setItem(SAVE_KEY+'_bak',JSON.stringify(SV))}catch(e){}SV=o;svPut();return true}
function svUndo(){let o=null;try{o=svFix(JSON.parse(localStorage.getItem(SAVE_KEY+'_bak')),1)}catch(e){}if(!o)return false;SV=o;svPut();return true}
svLoad();
// 編招兩組：ld＝單人（只能放學會的招）、pv＝雙人與連線（全招開放）；SV.on 關閉時一律用原招
const myLd=(c,pvp)=>{const L=(pvp?SV.pv:SV.ld)[c];return SV.on&&ldOk(L)?L:null};
// 快轉一場電腦對電腦，回傳勝負與可以觀看的重播；結束後把所有全域狀態還原
// A、B：{c 角色, ld 編招, sty 流派, lv 難度 0～2 可帶小數, pt 性格, hm 體力倍率, dm 傷害倍率}；o：{g 場景, ft 先贏幾回合, seed}
function simMatch(A,B,o={}){
 const sv={NOFX,mute,REC,RP,XM,p1,p2,projs,parts,FD,TUT,sel:sel.slice(),G:Object.assign({},G),v:[Object.assign({},pv1),Object.assign({},pv2)],tr:Object.assign({},TR),rnd:Math.random};
 SIM=1;try{NOFX=1;mute=true;RP=null;REC=null;XM=null;if(o.seed!=null)Math.random=seedRng(String(o.seed));
  sel[0]=A.c;sel[1]=B.c;G.stage=o.g|0;G.muo=0;G.hzo=0;G.smo=[0,0];G.sto=[A.sty?1:0,B.sty?1:0];G.ldo=[A.ld||null,B.ld||null];startGame(1);G.vs=0;G.ft=o.ft||1;
  [p1,p2].forEach((f,k)=>{const d=k?B:A;f.hm=(f.hm||1)*(d.hm||1);f.sdm=(f.sdm||1)*(d.dm||1);f.ai.lv=d.lv==null?2:d.lv;f.ai.pt=d.pt||'bal';f.reset()});
  REC.h=[p1.hm,p2.hm];REC.dm=[p1.sdm,p2.sdm];REC.ini={ft:G.ft,hp:[p1.hp,p2.hp]};
  let n=0,fin='';while(G.phase!=='over'&&n<30000){step();n++;if(G.phase==='ko'&&G.pt===140){const f=G.win?p2:p1;fin=G.win>=0&&f.atk?mvName(f,f.atk.key):''}}
  const w=p1.wins>p2.wins?0:p2.wins>p1.wins?1:-1;return{w,n,fin,wins:[p1.wins,p2.wins],hp:[p1.hp,p2.hp],ms:[p1.ms.slice(),p2.ms.slice()],rp:rpPack()}
 }finally{SIM=0;Math.random=sv.rnd;NOFX=sv.NOFX;mute=sv.mute;REC=sv.REC;RP=sv.RP;XM=sv.XM;p1=sv.p1;p2=sv.p2;projs=sv.projs;parts=sv.parts;FD=sv.FD;TUT=sv.TUT;sel[0]=sv.sel[0];sel[1]=sv.sel[1];
  for(const k in G)if(!(k in sv.G))delete G[k];Object.assign(G,sv.G);[pv1,pv2].forEach((p,i)=>{for(const k in p)delete p[k];Object.assign(p,sv.v[i])});Object.assign(TR,sv.tr);tbar()}}
