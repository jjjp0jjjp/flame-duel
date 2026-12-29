// ===== 借招：同一格互換必殺技 =====
// SLOT 的順序和 40-features.js 的 SPI 一致；ld[k]＝第 k 格的招式來自哪個角色編號，和本尊相同就是原招
const SLOT=['sp','sp2','sp3','asp','ex','sp4'],SLN=['必殺','→+必殺','←+必殺','空中 必殺','↓+必殺','↓+投技'],LDC=new Map();
let ldLine=null; // 選角資訊與說明頁多顯示一行「編招」用的函式，由 49b-hub.js 設定
const ldOk=l=>Array.isArray(l)&&l.length===6&&l.every(v=>Number.isInteger(v)&&v>=0&&v<CH.length);
function buildCh(b,ld){
 if(!ldOk(ld)||ld.every(v=>v===b))return CH[b]; // 沒借招就是原本的角色物件，舊功能不受影響
 const key=b+':'+ld.join();let c=LDC.get(key);
 if(!c){c=Object.assign({},CH[b],{li:b,ld:ld.slice()});SLOT.forEach((s,k)=>{c[s]=CH[ld[k]][s]});c.sp4n=CH[ld[5]].sp4n;LDC.set(key,c)}
 return c}
// 開局套用：G.ldo＝這一場的編招 [P1,P2]（null＝原招），用完就清掉，寫法和 G.sto 一樣
function ldApply(){const L=G.ldo;G.ldo=null;if(!L)return;
 [p1,p2].forEach((f,k)=>{if(ldOk(L[k])){f.ld=L[k].slice();f.ch=buildCh(chi(f.ch),f.ld)}});
 if(REC&&(p1.ld||p2.ld))REC.ld=[p1.ld||null,p2.ld||null]}
// 開打前決定編招：單人用學會的招，雙人用全招開放的那一組；其他模式（街機、生存、爬塔、每日挑戰…）一律原招
const ldSet=m=>{G.ldo=m===1?[myLd(sel[0]),null]:m===2?[myLd(sel[0],1),myLd(sel[1],1)]:null};
