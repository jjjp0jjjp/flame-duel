// ===== 連段奧義：每位角色一條專屬連段路線，依序打中就自動接出奧義（每回合一次、不耗氣）=====
// ROUTE：攻擊鍵的順序（只用攻擊鍵、不需要方向鍵；按的時候帶方向也算同一顆鍵）；FIN：奧義本身
let ROUTE=CH.map((c,i)=>i===1||i===4?['lp','hp','lk','lp','hp']:[6,10,15,18].includes(i)?['lp','lk','hk','lk','hk']:['lp','lk','hp','lk','hp']);
// 5 招、兩段：大多數角色 輕拳 → 輕腳 → 重拳 → 輕腳 → 重拳；腳技角色（嵐、蝶、羽、隼）把重拳換成重腳；鋼、岩（動作慢）輕拳 → 重拳 → 輕腳 → 輕拳 → 重拳。
// 每條路線都刻意少用一顆攻擊鍵，打那顆鍵不會影響進度
// 招式對應的攻擊鍵（不分方向）：同一顆鍵的各方向版本都算；空中的腳（ak／dive）輕腳、重腳都算；路線裡的必殺任何方向都算
const BTN={lp:'lp',upper:'lp',jab:'lp',blp:'lp',ap:'lp',hp:'hp',dhp:'hp',lunge:'hp',bhp:'hp',ahp:'hp',lk:'lk',dlk:'lk',push:'lk',hk:'hk',sweep:'hk',spin:'hk',flip:'hk'};
const rkMatch=(s,k)=>s===k||BTN[k]===s||((k==='ak'||k==='dive')&&(s==='lk'||s==='hk'))||(s==='sp'&&(k==='sp2'||k==='sp3'));
// d＝奧義每段傷害：依附加效果的價值校準，直接傷害約為對手體力的 15%（燒傷、中毒、吸血、吸氣、弱化等效果強的角色較低）
const FIN=[
 ['炎龍連舞',{d:4.5,d2:6.1,k3:0.708,hits:4,gap:5,ac:20,r:96,h:-90,burn:60,launch:1,anim:'upper',fx:'fire'}],
 ['鋼鐵崩擊',{d:18.5,d2:24.2,k3:0.841,ac:5,r:100,h:-80,kb:18,knock:1,gb:1,anim:'hammer',fx:'metal'}],
 ['影縫・千刃',{d:6.7,d2:8.2,k3:0.741,hits:3,gap:5,ac:16,r:110,h:-80,sl:100,anim:'slash',fx:'dark'}],
 ['雷神轟',{d:17.9,d2:23.5,k3:0.839,ac:5,r:100,h:-84,hs:24,mg:2,anim:'palm',fx:'elec'}],
 ['地裂天崩',{d:18.5,d2:24.2,k3:0.843,ac:6,r:110,h:-60,knock:1,kb:14,anim:'hammer',fx:'rock'}],
 ['絕對零度',{d:17.3,d2:22.8,k3:0.836,ac:5,r:100,h:-84,hs:32,sl:150,anim:'palm',fx:'ice'}],
 ['颶風亂舞',{d:5.1,d2:6.6,k3:0.743,hits:5,gap:4,ac:22,r:100,h:-60,launch:1,anim:'spin',fx:'wind'}],
 ['月輪棍舞',{d:5.8,d2:7.7,k3:0.726,hits:4,gap:5,ac:20,r:130,h:-80,kb:10,anim:'swing',fx:'staff'}],
 ['疾風連打',{d:4.5,d2:4.6,k3:0.764,hits:6,gap:3,ac:20,r:92,h:-86,launch:1,anim:'double',fx:'impact'}],
 ['萬毒穿心',{d:10.7,d2:15.2,k3:0.777,ac:5,r:104,h:-84,psn:100,anim:'claw',fx:'poison'}],
 ['蝶舞千華',{d:5.25,d2:7,k3:0.722,hits:4,gap:5,ac:28,r:104,h:-80,drain:40,anim:'fan',fx:'petal'}],
 ['全彈發射',{d:18.5,d2:24.2,k3:0.843,ac:8,r:110,h:-84,vx:8,kb:16,knock:1,anim:'straight',fx:'jet'}],
 ['一閃・斬鐵',{d:18.5,d2:24.2,k3:0.841,ac:5,r:130,h:-84,thru:1,chip:3,anim:'slash',fx:'blade'}],
 ['魂魄吞噬',{d:15.5,d2:20.7,k3:0.829,ac:5,r:100,h:-84,ls:.5,wk:300,anim:'palm',fx:'soul'}],
 ['狂獸噬咬',{d:5.25,d2:7,k3:0.72,hits:4,gap:5,ac:20,r:90,h:-74,ls:.3,anim:'bite',fx:'claw'}],
 ['天鷹墜',{d:17.9,d2:23.5,k3:0.839,ac:6,r:116,h:-70,knock:1,sl:90,anim:'axe',fx:'feather'}],
 ['巨神崩',{d:19,d2:24.9,k3:0.844,ac:6,r:116,h:-70,knock:1,kb:16,anim:'hammer',fx:'rock'}],
 ['燼滅',{d:20.2,d2:26.3,k3:0.844,ac:5,r:100,h:-84,burn:60,anim:'straight',fx:'fire'}],
 ['千鳥',{d:3.45,d2:4.33,k3:0.785,hits:8,gap:3,ac:28,r:96,h:-76,launch:1,anim:'double',fx:'wind'}],
 ['鏡花水月',{d:16.7,d2:22.1,k3:0.833,ac:5,r:100,h:-84,sl:120,anim:'palm',fx:'ice'}]];
// 多段奧義：非最後一段只輕推（mkb），每段都打得到
FIN.forEach((f,i)=>{const ch=CH[i];if(!ch)return;ch.nm.fin=f[0];ch.mv.fin=Object.assign({rep:1,su:3,rc:24,st:24,kb:8,cn:0,fin:1},f[1].hits?{mkb:1.5}:{},f[1]);delete ch.mv.fin.d2;delete ch.mv.fin.k3});
// 極・奧義：奧義打完最後一段、對手還在挨打時按 必殺（任何方向、需滿氣 100）升級。
// 開場會「鎖定」對手（拉回地面、拉到身前），保證接得上；效果是奧義的強化版，最後一定擊倒。
const FIN2=['極・紅蓮龍皇','極・金剛崩天','極・影縫無間','極・萬雷天罰','極・大地震怒','極・永劫冰獄','極・天嵐神威','極・滿月天輪',
 '極・百裂流星','極・千毒地獄','極・百花繚亂','極・終焉砲火','極・無我一閃','極・冥府招魂','極・百獸王咆','極・天穹神射','極・巨神天崩','極・燼滅玉碎','極・千鳥疾風','極・鏡花無影'];
// 極・奧義和奧義不同的地方（每位角色一種）：瞬移到背後、更強的屬性、強化自己、偷氣、吸血等
const FIN2X=[
 {burn:150},                 // 烈：燒得更久
 {anim:'stomp',sl:90,kb:20}, // 鋼：踏碎大地，對手暈眩緩速
 {tele:1,sl:150},            // 影：瞬移到背後連斬
 {drain:30,mg:3},            // 雷：偷走對手 30 氣，自己集氣三倍
 {anim:'stomp',kb:18},       // 岩：震地
 {sl:300},                   // 霜：長時間凍結緩速
 {kb:18,sl:60},              // 嵐：龍捲把人捲飛
 {r:150},                    // 月：棍長延伸
 {buff:300},                 // 拳：打完進入燃魂（5 秒傷害 +25%）
 {psn:360,wk:180},           // 蠍：劇毒加弱化
 {drain:60},                 // 蝶：吸走 60 氣
 {kb:22,drain:40},           // 機：轟到牆邊，電磁脈衝吸走 40 氣
 {tele:1},                   // 刃：一閃穿到背後
 {ls:.6,wk:480},             // 巫：大量吸血、長時間弱化
 {ls:.4,drain:30},           // 獸：吸血、咆哮吸氣
 {sl:180},                   // 羽：釘住對手
 {kb:24,wk:240},             // 巨：砸飛到牆邊，對手 4 秒內傷害降低
 {burn:180},                 // 燼：餘燼長時間燃燒
 {tele:1},                   // 隼：瞬移到背後連擊
 {sl:180,mg:2}];             // 鏡：映出破綻（緩速、集氣兩倍）
FIN.forEach((f,i)=>{const ch=CH[i];if(!ch)return;const b=f[1],m=Object.assign({},b,{rep:1,su:8,rc:30,st:30,kb:12,mkb:b.hits?1.5:undefined,cn:0,fin:2,ex:1,cost:100,name:FIN2[i],knock:1,hs:Math.max(b.hs||0,18)});
 delete m.launch;delete m.thru;delete m.vx;delete m.d2;delete m.k3;
 // d2＝極・奧義每段傷害（tools 校準：直接傷害約為對手體力的「奧義 +2%」）
 if(b.hits){m.hits=b.hits+2;m.ac=m.hits*(b.gap||4)+6}else m.ac=Math.max(b.ac,8);m.d=b.d2||b.d*1.3;
 for(const k of['burn','psn','sl','wk','drain'])if(b[k])m[k]=Math.round(b[k]*1.25);
 Object.assign(m,FIN2X[i]||{});ch.nm.fin2=FIN2[i];ch.mv.fin2=m});
// ===== 超奧義：依序打出「超奧義連招」（奧義路線 → 三招攻擊鍵 → 必殺，共 7 招，全部不需要方向鍵），每招不必打中、空放也算 =====
// 三招攻擊鍵依序取 重腳、重拳、輕腳、輕拳（跳過和前一招相同的鍵）
// 每招之間 SRW 幀（1.5 秒）內；按錯招、自己被打中或超過時間就重算。最後按必殺時改成「超奧義突進」（起手無敵的高速突進），
// 衝中對手才接出超奧義（每回合一次）；被擋或沒衝中就落空，可以重打連招再試。f.sr＝連招進度、f.srt＝剩餘時間、f.s3＝本回合用過
const SRW=90;
const SROUTE=ROUTE.map(R=>{const x=[];let pv=R[R.length-1];for(const k of['hk','hp','lk','lp','hk','hp','lk'])if(x.length<3&&k!==pv){x.push(k);pv=k}return[...R,...x,'sp']});
const SUPN=['超奧義・天焦烈日','超奧義・鐵壁崩界','超奧義・無影千殺','超奧義・雷霆終焉','超奧義・山河崩壞','超奧義・絕對冰河','超奧義・神風天翔','超奧義・月華萬象','超奧義・千手流星','超奧義・萬毒歸一',
 '超奧義・蝶夢千年','超奧義・全武裝解放','超奧義・天地一刀','超奧義・萬魂歸墟','超奧義・百獸之王','超奧義・天弓破曉','超奧義・巨神創世','超奧義・焚身業火','超奧義・神速無間','超奧義・萬象鏡界'];
// 超奧義的招式：以極・奧義為底，段數更多、停頓更長；k3＝每段傷害相對極・奧義的倍率（接在突進之後，校準到對手體力約 22%）
function makeFin3(i){const ch=CH[i],b=ch&&ch.mv.fin2;if(!b)return;const k3=(FIN[i][1].k3||1),m=Object.assign({},b,{fin:3,name:SUPN[i],hs:24,knock:1});delete m.cost;
 if(b.hits){m.hits=b.hits+3;m.ac=m.hits*(b.gap||4)+6;m.d=+(b.d*1.3*b.hits/(b.hits+3)*k3).toFixed(2)}else{m.hits=3;m.gap=9;m.mkb=2;m.ac=33;m.d=+(b.d*.5*k3).toFixed(2)}
 ch.nm.fin3=SUPN[i];ch.mv.fin3=m}
CH.forEach((c,i)=>makeFin3(i));
// 出招時記錄連招進度（空放、被擋、打中都算）
function superStep(f,m){const R=SROUTE[chi(f.ch)];if(!R||f.s3)return;const n=f.sr|0;
 if(n>0&&n<R.length&&f.srt>0&&rkMatch(R[n],m)){f.sr=n+1;f.srt=SRW}else if(rkMatch(R[0],m)){f.sr=1;f.srt=SRW}else{f.sr=0;f.srt=0}}
// 連招只差最後的必殺
function superReady(f){const R=f&&SROUTE[chi(f.ch)];return!!R&&!f.s3&&!f.ch.boss&&(f.sr|0)===R.length-1&&f.srt>0}
// 超奧義突進（每位角色共用）：起手 6 幀無敵、高速衝刺；衝中就接超奧義
const SUPRUSH={rep:1,d:4,su:6,ac:24,rc:26,vx:19,r:92,h:-76,st:30,kb:2,inv:1,iv:12,cn:0,sup:1};
CH.forEach(c=>{c.mv.sup=Object.assign({},SUPRUSH);c.nm.sup='超奧義突進'});
const SPM=m=>m==='sp'||m==='sp2'||m==='sp3'||m==='sp4'||m==='ex'||m==='asp';
// 開場鎖定：把對手拉到身前的地面，維持挨打
function finLock(f,o){f.dir=o.x>=f.x?1:-1;o.x=Math.max(40,Math.min(W-40,f.x+f.dir*70));if(Math.abs(o.x-f.x)<50){f.x=Math.max(40,Math.min(W-40,o.x-f.dir*70))}
 o.y=GY;o.vy=0;o.vx=0;o.kd=0;o.st='hit';o.stun=Math.max(o.stun,40);o.dir=-f.dir}
// 路線進度：路線的招式依序「打中」就前進一格（不必連在同一套連段裡，中間打中別的招也不影響），
// 每招之間要在 RPW 幀（2.5 秒）內打中；被擋的招不算但也不重算；自己被打中或超過時間才重算。
// f.rp＝已打中幾招、f.rpt＝剩餘時間、f.rps＝進度變化次數（電腦用）
const RPW=150;
function routeHit(f,a,o){const R=ROUTE[chi(f.ch)];if(!R||f.fu||a.fin||(f.hc|0)!==1||o.st!=='hit')return;
 const k=a.key,n=f.rp|0,w=RPW*(f.prw||1);
 if(n>0&&n<R.length&&f.rpt>0){if(rkMatch(R[n],k)){f.rp=n+1;f.rpt=w;f.rps=(f.rps|0)+1}}
 else if(rkMatch(R[0],k)){f.rp=1;f.rpt=w;f.rps=(f.rps|0)+1}}
// 目前路線打中了幾招（畫面提示、電腦用；奧義用過或時間到就是 0）
function routeProg(f){const R=f&&ROUTE[chi(f.ch)];return R&&!f.fu&&f.rpt>0?Math.min(R.length,f.rp|0):0}
function routeDone(f){const R=ROUTE[chi(f.ch)];return!!R&&(f.rp|0)>=R.length}
// 路線的按鍵（電腦與測試用）：f＝朝對手、b＝背對對手
const RKEY={lp:['lp'],hp:['hp'],lk:['lk'],hk:['hk'],jab:['f','lp'],lunge:['f','hp'],push:['f','lk'],spin:['f','hk'],flip:['b','hk'],upper:['d','lp'],dhp:['d','hp'],dlk:['d','lk'],blp:['b','lp'],bhp:['b','hp'],sweep:['d','hk']};
function routeInput(k,f){const i={};for(const x of RKEY[k]||[]){if(x==='f')i[f.dir>0?'r':'l']=1;else if(x==='b')i[f.dir>0?'l':'r']=1;else i[x]=1}return i}
const routeName=k=>({lp:'輕拳',hp:'重拳',lk:'輕腳',hk:'重腳',jab:'→輕拳',lunge:'→重拳',push:'→輕腳',spin:'→重腳',flip:'←重腳',upper:'↓輕拳',dhp:'↓重拳',dlk:'↓輕腳',blp:'←輕拳',bhp:'←重拳',sweep:'↓重腳'})[k]||k;
