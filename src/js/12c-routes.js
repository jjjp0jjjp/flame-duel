// ===== 連段奧義：每位角色一條專屬連段路線，依序打中就自動接出奧義（每回合一次、不耗氣）=====
// ROUTE：招式鍵的順序（同一次連段內，每招都要打中，最後一招命中時觸發）；FIN：奧義本身
let ROUTE=[
 ['lp','jab','lunge'],['lk','jab','lunge'],['lp','push','lunge'],['lp','jab','bhp'],
 ['lk','dlk','jab'],['lp','dlk','lunge'],['lk','push','spin'],['lp','jab','bhp'],
 ['lp','jab','lunge'],['lp','blp','lunge'],['lk','push','spin'],['lp','jab','lunge'],
 ['lp','jab','bhp'],['lp','blp','bhp'],['lp','push','lunge'],['lk','jab','hk']];
const FIN=[
 ['炎龍連舞',{d:6,hits:4,gap:5,ac:20,r:96,h:-90,burn:60,launch:1,anim:'upper',fx:'fire'}],
 ['鋼鐵崩擊',{d:24,ac:5,r:100,h:-80,kb:18,knock:1,gb:1,anim:'hammer',fx:'metal'}],
 ['影縫・千刃',{d:7,hits:3,gap:5,ac:16,r:110,h:-80,sl:100,anim:'slash',fx:'dark'}],
 ['雷神轟',{d:18,ac:5,r:100,h:-84,hs:24,mg:2,anim:'palm',fx:'elec'}],
 ['地裂天崩',{d:22,ac:6,r:110,h:-60,knock:1,kb:14,anim:'hammer',fx:'rock'}],
 ['絕對零度',{d:16,ac:5,r:100,h:-84,hs:32,sl:150,anim:'palm',fx:'ice'}],
 ['颶風亂舞',{d:4,hits:5,gap:4,ac:22,r:100,h:-60,launch:1,anim:'spin',fx:'wind'}],
 ['月輪棍舞',{d:5,hits:4,gap:5,ac:20,r:130,h:-80,kb:10,anim:'swing',fx:'staff'}],
 ['疾風連打',{d:3.5,hits:6,gap:3,ac:20,r:92,h:-86,launch:1,anim:'double',fx:'impact'}],
 ['萬毒穿心',{d:14,ac:5,r:104,h:-84,psn:240,anim:'claw',fx:'poison'}],
 ['蝶舞千華',{d:5,hits:4,gap:5,ac:28,r:104,h:-80,drain:40,anim:'fan',fx:'petal'}],
 ['全彈發射',{d:20,ac:8,r:110,h:-84,vx:8,kb:16,knock:1,anim:'straight',fx:'jet'}],
 ['一閃・斬鐵',{d:26,ac:5,r:130,h:-84,thru:1,chip:3,anim:'slash',fx:'blade'}],
 ['魂魄吞噬',{d:16,ac:5,r:100,h:-84,ls:.8,wk:300,anim:'palm',fx:'soul'}],
 ['狂獸噬咬',{d:6,hits:4,gap:5,ac:20,r:90,h:-74,ls:.3,anim:'bite',fx:'claw'}],
 ['天鷹墜',{d:20,ac:6,r:116,h:-70,knock:1,sl:90,anim:'axe',fx:'feather'}]];
// 多段奧義：非最後一段只輕推（mkb），每段都打得到
FIN.forEach((f,i)=>{const ch=CH[i];if(!ch)return;ch.nm.fin=f[0];ch.mv.fin=Object.assign({rep:1,su:3,rc:24,st:24,kb:8,cn:0,fin:1},f[1].hits?{mkb:1.5}:{},f[1])});
// 極・奧義：奧義打完最後一段、對手還在挨打時按 必殺（任何方向、需滿氣 100）升級。
// 開場會「鎖定」對手（拉回地面、拉到身前），保證接得上；效果是奧義的強化版，最後一定擊倒。
const FIN2=['極・紅蓮龍皇','極・金剛崩天','極・影縫無間','極・萬雷天罰','極・大地震怒','極・永劫冰獄','極・天嵐神威','極・滿月天輪',
 '極・百裂流星','極・千毒地獄','極・百花繚亂','極・終焉砲火','極・無我一閃','極・冥府招魂','極・百獸王咆','極・天穹神射'];
FIN.forEach((f,i)=>{const ch=CH[i];if(!ch)return;const b=f[1],m=Object.assign({},b,{rep:1,su:8,rc:30,st:30,kb:12,mkb:b.hits?1.5:undefined,cn:0,fin:2,ex:1,cost:100,name:FIN2[i],knock:1,hs:Math.max(b.hs||0,18)});
 delete m.launch;delete m.thru;delete m.vx;
 if(b.hits){m.hits=b.hits+2;m.d=+(b.d*1.15).toFixed(2);m.ac=m.hits*(b.gap||4)+6}else{m.d=Math.round(b.d*1.35);m.ac=Math.max(b.ac,8)}
 for(const k of['burn','psn','sl','wk','drain'])if(b[k])m[k]=Math.round(b[k]*1.5);
 ch.nm.fin2=FIN2[i];ch.mv.fin2=m});
const SPM=m=>m==='sp'||m==='sp2'||m==='sp3'||m==='sp4'||m==='ex'||m==='asp';
// 開場鎖定：把對手拉到身前的地面，維持挨打
function finLock(f,o){f.dir=o.x>=f.x?1:-1;o.x=Math.max(40,Math.min(W-40,f.x+f.dir*70));if(Math.abs(o.x-f.x)<50){f.x=Math.max(40,Math.min(W-40,o.x-f.dir*70))}
 o.y=GY;o.vy=0;o.vx=0;o.kd=0;o.st='hit';o.stun=Math.max(o.stun,40);o.dir=-f.dir}
// 路線進度：路線的招式依序「打中」就前進一格（不必取消，接普通技、重新出招都算），
// 每招之間要在 RPW 幀（1 秒）內打中；被擋、打中別的招或超過時間就重算。f.rp＝已打中幾招、f.rpt＝剩餘時間、f.rps＝進度變化次數（電腦用）
const RPW=60;
function routeHit(f,a,o){const R=ROUTE[chi(f.ch)];if(!R||f.fu||a.fin||(f.hc|0)!==1)return;
 if(o.st!=='hit'){if(o.st==='block'){f.rp=0;f.rpt=0}return}
 const k=a.key,n=f.rp|0;f.rps=(f.rps|0)+1;
 const w=RPW*(f.prw||1);if(n>0&&n<R.length&&f.rpt>0&&R[n]===k){f.rp=n+1;f.rpt=w}else if(R[0]===k){f.rp=1;f.rpt=w}else{f.rp=0;f.rpt=0}}
// 目前路線打中了幾招（畫面提示、電腦用；奧義用過或時間到就是 0）
function routeProg(f){const R=f&&ROUTE[chi(f.ch)];return R&&!f.fu&&f.rpt>0?Math.min(R.length,f.rp|0):0}
function routeDone(f){const R=ROUTE[chi(f.ch)];return!!R&&(f.rp|0)>=R.length}
// 路線的按鍵（電腦與測試用）：f＝朝對手、b＝背對對手
const RKEY={lp:['lp'],hp:['hp'],lk:['lk'],hk:['hk'],jab:['f','lp'],lunge:['f','hp'],push:['f','lk'],spin:['f','hk'],flip:['b','hk'],upper:['d','lp'],dhp:['d','hp'],dlk:['d','lk'],blp:['b','lp'],bhp:['b','hp'],sweep:['d','hk']};
function routeInput(k,f){const i={};for(const x of RKEY[k]||[]){if(x==='f')i[f.dir>0?'r':'l']=1;else if(x==='b')i[f.dir>0?'l':'r']=1;else i[x]=1}return i}
const routeName=k=>({lp:'輕拳',hp:'重拳',lk:'輕腳',hk:'重腳',jab:'→輕拳',lunge:'→重拳',push:'→輕腳',spin:'→重腳',flip:'←重腳',upper:'↓輕拳',dhp:'↓重拳',dlk:'↓輕腳',blp:'←輕拳',bhp:'←重拳',sweep:'↓重腳'})[k]||k;
