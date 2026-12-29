const pend={};
const BT=['lp','hp','lk','hk','sp','th'];
function cap(k){const g=c=>[].concat(c).some(x=>{const v=keys[x]||pend[x];pend[x]=0;return v})?1:0;let b=0;for(let j=0;j<10;j++)b|=g(k[j])<<j;return b}
function dec(b,pv){
 const i={l:b&1,r:b>>1&1,u:b>>2&1,d:b>>3&1,dash:0};
 BT.forEach((n,j)=>{const v=b>>(4+j)&1;i[n]=v&&!pv[n]?1:0;pv[n]=v});
 ['l','r'].forEach((n,j)=>{const v=i[n];if(v&&!pv[n+'x']){const s=j?1:-1;if(G.frame-(pv.tt||-99)<14&&pv.ts===s)i.dash=s;pv.tt=G.frame;pv.ts=s}pv[n+'x']=v});
 return i;
}
function human(k,pv){return dec(cap(k),pv)}
let d1=NI,d2=NI;
const K1=[['KeyA','P0l','T0l'],['KeyD','P0r','T0r'],['KeyW','P0u','T0u'],['KeyS','P0d','T0d','T0e'],['KeyU','P0a','T0a'],['KeyI','P0b','T0b'],['KeyJ','P0x','T0x'],['KeyK','P0y','T0y'],['KeyO','P0s','T0s'],['KeyL','P0t','T0t']];
const K2=[['ArrowLeft','P1l'],['ArrowRight','P1r'],['ArrowUp','P1u'],['ArrowDown','P1d'],['Numpad4','KeyZ','P1a'],['Numpad5','KeyX','P1b'],['Numpad1','KeyV','P1x'],['Numpad2','KeyB','P1y'],['Numpad6','KeyC','P1s'],['Numpad3','KeyN','P1t']];
const pv1={},pv2={};
// 角色可用的反擊技（依序找：免費的 ←+重腳、必殺、←+必殺、↓+投技、超必殺），回傳招式資料與對應按鍵
function ctrMove(me){const ch=me.ch,L=[['flip',ch.mv&&ch.mv.flip,w=>({[w]:1,hk:1})],['sp',ch.sp,()=>({sp:1})],['sp3',ch.sp3,w=>({[w]:1,sp:1})],['sp4',ch.sp4,()=>({d:1,th:1})],['ex',ch.ex,()=>({d:1,sp:1})]];
 for(const[k,a,f]of L)if(a&&a.counter&&me.mt>=(a.cost||0)&&me.y>=GY)return{k,a:Object.assign({},MV[k]||{},a),in:f};return null}
function aiInput(me,op){
 if(me.boss)return bossInput(me,op);
 const a=me.ai,lv=me.ai.lv==null?G.diff:(me.ai.lv|0)+(Math.random()<me.ai.lv%1?1:0),i=Object.assign({},NI),dx=op.x-me.x,ad=Math.abs(dx),to=dx>0?'r':'l',aw=dx>0?'l':'r',sg=dx>0?1:-1;
 if(G.tag&&G.phase==='fight'){const k=sideOf(me),T=G.tag,r=T.r[k],ok=r.hp>0&&r.st!=='ko',free=me.y>=GY&&(me.st==='idle'||me.st==='walk');
  if(free&&ok&&T.cd[k]<=0&&me.hp<mhp(me)*.35&&r.hp>me.hp*1.4&&Math.random()<.06)return Object.assign({},NI,{th:1,lk:1});
  if(ok&&T.ac[k]<=0&&ad>120&&ad<420&&Math.random()<[.004,.01,.02][lv])return Object.assign({},NI,{th:1,hk:1})}
 if(me.kd&&me.y<GY){if(!a.tk){a.tk=1;if(Math.random()<[.1,.4,.7][lv]){i.lp=1;return i}}}else a.tk=0;
 // 對手的連段奧義只差最後一招：困難／普通的電腦會趁機爆氣
 if(me.st==='hit'&&me.bu&&!a.bdr&&!(G.hitstop>0)){const R=ROUTE[chi(op.ch)];if(R&&routeProg(op)>=R.length-1){a.bdr=1;if(Math.random()<[0,.35,.6][lv]){i.th=1;i.sp=1;return i}}}else if(me.combo===0)a.bdr=0;
 if(me.st==='hit'&&me.combo>=3&&me.bu&&!(G.hitstop>0)){if(!a.bd){a.bd=1;if(Math.random()<[0,.4,.7][lv]){i.th=1;i.sp=1;return i}}}else if(me.combo===0)a.bd=0;
 // 學習對手習慣（會慢慢遺忘）：常跳、常投、常放飛行道具、常防禦
 const h=a.h||(a.h={jmp:0,thr:0,prj:0,blk:0});
 if(G.frame%10===0)for(const k in h)h[k]*=.985;
 const oair=op.y<GY-2;if(oair&&!a.oa){h.jmp++;a.jc=(a.jc|0)+1}a.oa=oair;
 if(op.atk&&op.atk!==a.ok){a.ok=op.atk;a.done=0;if(op.atk.throw)h.thr++;if(op.atk.type==='proj')h.prj++}
 if(op.st==='block'&&me.st==='atk'&&me.hit&&me.t===me.atk.su+1)h.blk++;
 // 火山口機關：地面發光時離開噴口（難度越高越會躲）
 if(G.hz&&G.stage===3&&me.st!=='atk'&&me.st!=='hit'&&me.st!=='down'){const n=Math.floor(G.frame/VC),c=G.frame%VC,vx=vcX(n);
  if(c>=360&&c<450&&Math.abs(me.x-vx)<90){if(a.vn!==n){a.vn=n;a.vd=Math.random()<[.35,.75,.95][lv]}if(a.vd){const away=me.x<vx?'l':'r';if(me.x<70||me.x>W-70)i.u=1;i[away]=1;if(lv>1&&c<400&&!(me.x<90||me.x>W-90))i.dash=away==='r'?1:-1;return i}}}
 // 地下鐵：兩端即將通電時往中間走；天空神殿：符文出現時去搶（難度越高越積極）
 if(G.hz&&G.stage===5&&me.st!=='atk'&&me.st!=='hit'&&me.st!=='down'){const c=G.frame%SC;if(c>=470&&c<580&&(me.x<SEDGE+30||me.x>W-SEDGE-30)&&Math.random()<[.5,.85,1][lv]){i[me.x<W/2?'r':'l']=1;if(me.x<SEDGE||me.x>W-SEDGE)i.u=1;return i}}
 if(G.hz&&G.stage===6&&me.st!=='atk'&&me.st!=='hit'&&me.st!=='down'&&me.y>=GY){const n=Math.floor(G.frame/RC),c=G.frame%RC;if(c>=300&&c<480&&p1.rnt!==n&&p2.rnt!==n){const rx=rnX(n),dx2=rx-me.x;if(a.rn!==n){a.rn=n;a.rg=Math.random()<[.3,.6,.85][lv]}if(a.rg){if(Math.abs(dx2)>20){i[dx2>0?'r':'l']=1;return i}if(ad>90)return i}}}
 // 迅移取消：命中後延長連段（氣夠且不想留超必殺時），或揮空收招太長時保命
 if(me.st==='atk'&&me.atk&&me.atk!==a.rcA&&me.mt>=50&&lv){const at=me.atk,rec=at.su+at.ac+at.rc-me.t;
  if(me.hit&&op.st==='hit'&&me.t>at.su+at.ac&&rec>6&&(at.cn===4||at.cn===0||at.cn===undefined)&&me.mt>=(lv>1?60:75)){a.rcA=at;if(Math.random()<[0,.12,.3][lv]){i.lp=i.hp=i.lk=1;a.t=3;a.rcN=1;return i}}
  else if(!me.hit&&me.t>at.su+at.ac&&rec>=14&&ad<130&&lv>1){a.rcA=at;if(Math.random()<.3){i.lp=i.hp=i.lk=1;a.t=8;return i}}}
 if(a.rcN&&me.st==='idle'){a.rcN=0;if(ad<110){i[to]=1;i.hp=1;return i}}
 // 精準招架：讀到對手出招快打到時往前按（難度越高越常用）
 if(lv&&me.y>=GY&&(me.st==='idle'||me.st==='walk'||(me.st==='block'&&me.stun===0))&&!a.pfw){
  const oa=op.atk;if(op.st==='atk'&&oa&&oa!==a.pa&&!oa.throw&&oa.type!=='proj'&&oa.type!=='strike'&&!op.hit){const left=oa.su-op.t;if(left>=1&&left<=4&&ad<(oa.r||80)+50){a.pa=oa;if(Math.random()<[0,.15,.28][lv]){a.pfw=2;i[to]=1;return i}}}
  for(const p of projs)if(p.own===op&&p!==a.pp&&Math.sign(me.x-p.x)===Math.sign(p.vx)&&Math.abs(p.x-me.x)<40+Math.abs(p.vx)*3&&Math.abs(p.x-me.x)>10){a.pp=p;if(Math.random()<[0,.12,.3][lv]){a.pfw=2;i[to]=1;return i}}}
 if(a.pfw>0){a.pfw--;return i}
 // 猛攻型：看到飛行道具就跳過去
 if(a.pt==='rush'&&me.y>=GY&&(me.st==='idle'||me.st==='walk'||me.st==='block')&&projs.some(p=>p.own===op&&!p.strike&&Math.sign(me.x-p.x)===Math.sign(p.vx||1)&&Math.abs(p.x-me.x)<130)&&Math.random()<.65){i.u=1;i[to]=1;a.uh=12;return i}
 // 即時反應（普通以上）：拆投、確反揮空、對空
 const free=me.y>=GY&&(me.st==='idle'||me.st==='walk'||me.st==='block');
 if(lv&&free&&op.atk&&!a.done){const oa=op.atk,R=Math.random()/(a.pt==='counter'?1.6:1);
  if(oa.throw&&(oa.key==='th'||oa.key==='th2')&&op.t<=oa.su&&ad<100){a.done=1;if(R<[0,.35,.7][lv]*(a.pt==='counter'?.35:a.pt==='zone'?1.2:1)){i.th=1;return i}}
  // 反擊技：對手還在起手、時間對得上就擺反擊架勢（鏡、岩、刃等有反擊技的角色）
  else if(!oa.throw&&op.st==='atk'&&op.t<oa.su&&ad<140&&(()=>{const cm=ctrMove(me),left=oa.su-op.t;if(!cm||left<cm.a.su||left>cm.a.su+cm.a.ac-2)return false;a.done=1;if(R<[0,.3,.55][lv]){Object.assign(i,cm.in(aw));return true}return false})())return i;
  else if(op.st==='atk'&&!op.hit&&!oa.air&&op.t>oa.su+oa.ac&&oa.su+oa.ac+oa.rc-op.t>=10&&ad<115){a.done=1;if(R<[0,.4,.75][lv]){Object.assign(i,lv>1&&me.mt>=100?{d:1,sp:1}:{hp:1});return i}}
 }
 if(lv&&free&&oair&&op.vy>-4&&op.y<GY-40&&ad<130&&a.aj!==a.jc){a.aj=a.jc;if(Math.random()<[0,.45,.75][lv]+Math.min(.2,h.jmp*.02)){i.d=1;i.lp=1;return i}}
 if(a.t--<=0){
  a.t=[24,14,7][lv]+rnd(0,10);a.mv=0;a.blk=0;a.act=null;
  const r=Math.random(),pj=me.ch.sp.type==='proj';
  const P=a.pt||'bal';if(P==='rush')a.t=Math.round(a.t*.7); // bal＝無性格（平衡模擬用）
  if(op.st==='atk'&&ad<150&&r<Math.min(.95,[.25,.5,.78][lv]*(P==='counter'?1.25:P==='rush'?.9:1))){a.blk=16;a.bw=Math.random()<[.35,.12,0][lv]}
  // 性格：猛攻型一直逼近；防守反擊型等對手出招；遠攻型保持距離放飛行道具；投技型貼身就抓
  else if(P==='rush'&&ad>=115&&r<.8){a.mv=1;if(r<.45)a.act={dash:sg}}
  else if(P==='counter'&&ad<220&&op.st!=='atk'&&r<.4){a.blk=12;a.bw=Math.random()<[.35,.12,0][lv]}
  else if(P==='zone'&&ad<125&&r<.25)a.act=[{[to]:1,lp:1},{[to]:1,hk:1},{d:1,lk:1},{[aw]:1,hk:1}][rnd(0,4)];
  else if(P==='zone'&&ad<240&&r<.8){a.mv=-1;if(r<.18&&me.x>110&&me.x<W-110)a.act={dash:-sg}}
  else if(P==='zone'&&me.mt>=50&&r<.75)a.act=pj?{sp:1}:me.ch.sp2&&me.ch.sp2.type?{[to]:1,sp:1}:{[to]:1,hk:1};
  else if(P==='zone'&&r<.6)a.mv=0;
  else if(P==='grab'&&ad<95&&r<(op.st==='block'?.95:.65))a.act=me.ch.sp&&me.ch.sp.throw&&me.mt>=50?{sp:1}:me.ch.sp3&&me.ch.sp3.throw&&me.mt>=50?{[aw]:1,sp:1}:{th:1};
  else if(P==='grab'&&ad>=95&&r<.4){a.mv=1;if(r<.18)a.act={dash:sg}}
  else if(lv&&op.st==='block'&&op.gd<40&&ad<120&&r<[0,.45,.7][lv])a.act=[{hp:1},{hk:1},{[to]:1,hp:1},{[to]:1,hk:1}][rnd(0,4)];
  else if(me.ch.sp2.type==='strike'&&me.mt>=50&&ad>170&&ad<300&&(op.y<GY-30||r<.12))a.act={[to]:1,sp:1};
  else if(me.ch.ex.throw&&me.mt>=100&&ad<110&&r<.35)a.act={d:1,sp:1};
  else if(op.y<GY-40&&ad<125&&lv&&r<.6)a.act={d:1,lp:1};
  else if(lv&&h.blk>2&&ad<90&&r<.3)a.act={th:1};
  else if(lv>1&&h.thr>2&&ad<90&&r<.25)a.act={dash:-sg};
  else if(ad>220&&lv&&h.prj>2&&r<.35){a.mv=1;a.act={u:1,[to]:1}}
  else if(ad>220){a.mv=1;if(me.mt>=100&&pj&&r<.3)a.act={d:1,sp:1};else if(me.mt>=50&&pj&&r<.4)a.act={sp:1};else if(r<.12)a.act={dash:sg};else if(r<.18)a.act={u:1}}
  else if(ad>115){a.mv=1;if(r<.14)a.act={dash:sg};else if(r<.22)a.act={u:1}}
  else if(ad<100&&lv&&r<.18&&ROUTE[chi(me.ch)]&&!me.fu)a.act=routeInput(ROUTE[chi(me.ch)][0],me);
  else if(r<.5+.1*lv){const L=op.st==='block'?[{th:1},{th:1},{d:1,hk:1}]:[{lp:1},{lk:1},{hp:1},{hk:1},{d:1,hk:1},{[to]:1,hp:1},{[to]:1,hk:1},{[to]:1,lp:1},{[aw]:1,hk:1}].concat(me.mt>=50?[{[to]:1,sp:1},{[aw]:1,sp:1}]:[]).concat(me.ch.mv&&me.ch.mv.th?[{th:1},{th:1},{sp:1}]:[]);a.act=L[rnd(0,L.length)]}
  else if(r<.6)a.mv=-1;
  else if(r<.75&&me.mt>=50)a.act={sp:1};
 }
 if(a.blk>0){a.blk--;const oa=op.atk,hi=op.y<GY-2||!!(oa&&oa.ovh);if(hi!==!!a.bw)i[aw]=1;else i.d=1}else{if(a.mv>0)i[to]=1;if(a.mv<0)i[aw]=1}
 if(a.act){Object.assign(i,a.act);a.act=null}
 if(i.u)a.uh=12;else if(a.uh>0){a.uh--;i.u=1}
 // 超奧義連招：普通以上的電腦在遠距離偶爾空放整套連招，最後的必殺變成超奧義突進
 {const SR=SROUTE[chi(me.ch)];if(SR&&!me.s3&&lv){if(!a.kata&&ad>260&&actable(me)&&Math.random()<[0,.004,.008][lv]){a.kata=1;a.kn=0}
  if(a.kata){const n=me.sr|0;if(me.st==='hit'||n<a.kn){a.kata=0}else if(actable(me)){const nx=SR[n];a.kn=n+1;if(n>=SR.length-1)a.kata=0;return Object.assign(i,nx==='sp'?{sp:1}:routeInput(nx,me))}else return i}}}
 // 極・奧義：奧義打出來且氣滿時，依難度按必殺升級
 if(me.st==='atk'&&me.atk&&me.atk.fin===1&&me.mt>=(me.pf2c||100)){if(a.f2!==me.atk){a.f2=me.atk;a.f2go=Math.random()<[0,.35,.75][lv]}if(a.f2go)return Object.assign(i,{sp:1})}
 // 連段奧義：打中路線的前幾招後，依難度接下一招
 if(!me.fu&&me.rp>0&&me.rpt>0&&Math.abs(op.x-me.x)<130&&((me.st==='atk'&&me.hit&&me.t>me.atk.su)||actable(me))){const R=ROUTE[chi(me.ch)];if(R&&me.rp<R.length){if(a.rqk!==me.rps){a.rqk=me.rps;a.rgo=Math.random()<[.1,.4,.75][lv]}if(a.rgo)return Object.assign(i,routeInput(R[me.rp],me))}}
 if(me.st==='atk'&&me.hit&&me.atk.cn&&Math.random()<[0,.1,.25][lv]){if(me.atk.cn===4){if(me.mt>=100){i.d=1;i.sp=1}}else if(me.atk.cn===1)i.hk=1;else if(me.mt>=50)i.sp=1}
 return i;
}

