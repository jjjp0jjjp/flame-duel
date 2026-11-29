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
 ['影縫・千刃',{d:7,hits:3,gap:5,ac:16,r:110,h:-80,thru:1,anim:'slash',fx:'dark'}],
 ['雷神轟',{d:18,ac:5,r:100,h:-84,hs:24,mg:2,anim:'palm',fx:'elec'}],
 ['地裂天崩',{d:22,ac:6,r:110,h:-60,knock:1,kb:14,anim:'hammer',fx:'rock'}],
 ['絕對零度',{d:16,ac:5,r:100,h:-84,hs:32,sl:150,anim:'palm',fx:'ice'}],
 ['颶風亂舞',{d:4,hits:5,gap:4,ac:22,r:100,h:-60,launch:1,anim:'spin',fx:'wind'}],
 ['月輪棍舞',{d:5,hits:4,gap:5,ac:20,r:130,h:-80,kb:10,anim:'swing',fx:'staff'}],
 ['疾風連打',{d:3.5,hits:6,gap:3,ac:20,r:84,h:-86,launch:1,anim:'double',fx:'impact'}],
 ['萬毒穿心',{d:14,ac:5,r:104,h:-84,psn:240,anim:'claw',fx:'poison'}],
 ['蝶舞千華',{d:5,hits:4,gap:5,ac:20,r:104,h:-80,drain:40,anim:'fan',fx:'petal'}],
 ['全彈發射',{d:20,ac:8,r:110,h:-84,vx:8,kb:16,knock:1,anim:'straight',fx:'jet'}],
 ['一閃・斬鐵',{d:26,ac:5,r:130,h:-84,thru:1,chip:3,anim:'slash',fx:'blade'}],
 ['魂魄吞噬',{d:16,ac:5,r:100,h:-84,ls:.8,wk:300,anim:'palm',fx:'soul'}],
 ['狂獸噬咬',{d:6,hits:4,gap:5,ac:20,r:90,h:-74,ls:.3,anim:'bite',fx:'claw'}],
 ['天鷹墜',{d:20,ac:6,r:116,h:-70,knock:1,sl:90,anim:'axe',fx:'feather'}]];
FIN.forEach((f,i)=>{const ch=CH[i];if(!ch)return;ch.nm.fin=f[0];ch.mv.fin=Object.assign({rep:1,su:3,rc:24,st:24,kb:8,cn:0,fin:1},f[1])});
// 目前的連段（f.cl）是不是剛好打完這位角色的路線
function routeDone(f){const R=ROUTE[chi(f.ch)];return!!R&&f.cl.length===R.length&&R.every((k,i)=>f.cl[i]===k)}
// 路線的按鍵（電腦與測試用）：f＝朝對手、b＝背對對手
const RKEY={lp:['lp'],hp:['hp'],lk:['lk'],hk:['hk'],jab:['f','lp'],lunge:['f','hp'],push:['f','lk'],spin:['f','hk'],flip:['b','hk'],upper:['d','lp'],dhp:['d','hp'],dlk:['d','lk'],blp:['b','lp'],bhp:['b','hp'],sweep:['d','hk']};
function routeInput(k,f){const i={};for(const x of RKEY[k]||[]){if(x==='f')i[f.dir>0?'r':'l']=1;else if(x==='b')i[f.dir>0?'l':'r']=1;else i[x]=1}return i}
const routeName=k=>({lp:'輕拳',hp:'重拳',lk:'輕腳',hk:'重腳',jab:'→輕拳',lunge:'→重拳',push:'→輕腳',spin:'→重腳',flip:'←重腳',upper:'↓輕拳',dhp:'↓重拳',dlk:'↓輕腳',blp:'←輕拳',bhp:'←重拳',sweep:'↓重腳'})[k]||k;
