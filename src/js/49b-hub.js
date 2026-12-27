// ===== 薪火之路 1：羈絆與學招、奇招稱號、招式譜、編招 =====
// 規則：單人與街機打贏普通以上的電腦 → 對手羈絆上升、教你一招（三選一）→ 裝到自己角色的同一格。
// 進度都在 SV（49-save.js）；會影響勝負的只有開局時的 G.ldo（12f-loadout.js），這裡全是規則與畫面。
const BLV=[1,3,6,10,15],SLV=[1,1,1,2,4,3]; // 羈絆 1～5 級需要的點數；每一格（SLOT 的順序）要幾級才肯教
const LDC_N=[[70,6],[45,5],[25,4],[10,3],[0,2]]; // 學會幾招 → 單人編招可以借幾格
const bondLv=c=>{const p=SV.bond[c]|0;return BLV.filter(x=>p>=x).length};
const mvHas=(c,k)=>((SV.mv[c]|0)>>k&1)===1;
const mvCount=c=>[0,1,2,3,4,5].filter(k=>mvHas(c,k)).length;
const mvTotal=()=>CH.reduce((n,_,c)=>n+mvCount(c),0);
const mvTeach=c=>[0,1,2,3,4,5].filter(k=>SLV[k]<=bondLv(c)&&!mvHas(c,k)); // 肯教、還沒學會的
const ldCap=()=>{const n=mvTotal();return LDC_N.find(x=>n>=x[0])[1]};
const capNext=()=>{const n=mvTotal(),i=LDC_N.findIndex(x=>n>=x[0]);return i>0?LDC_N[i-1]:null};
// 招名與說明：CHM 裡「（…）」是說明，沒有的話用 cmdTag() 的特性
const slotFull=(c,k)=>k===5?CH[c].sp4n:CHM[c].m[k][1];
const slotName=(c,k)=>slotFull(c,k).replace(/（.*）/,'');
const slotTag=(c,k)=>((slotFull(c,k).match(/（(.*)）/)||cmdTag(CH[c][SLOT[k]]).match(/（(.*)）/)||[])[1])||'';
const slotNum=(c,k)=>{const a=CH[c][SLOT[k]],d=a.ctr?a.ctr.d:a.d,n=a.hits||(a.line&&a.line.length)||(a.n2?2:a.ph||1);return'<span class="nb">起手 '+(a.su+1)+'</span>'+(d?'　<span class="nb">傷害 '+d+(n>1?'×'+n:'')+'</span>':'')};
// 必殺清單（吃角色物件）：借來的招顯示來源角色
const spListOf=ch=>ch.ld?ch.ld.map((s,k)=>[SLN[k],slotFull(s,k)+(s===ch.li?'':'〔'+CH[s].n+'〕')]):spList(chi(ch));

// ---- 奇招稱號：由上到下，先符合的先用。六個字對應 SLOT 六格的來源角色，「.」＝不限；至少要有一格是別人的招
const TTL=[['你先請','鏡.岩..刃'],['停不下來','拳獸..隼.'],['抱緊處理','獸.鋼...'],['請勿踐踏草皮','.蠍...機'],['過來充電','..嵐..雷'],['城牆弓手','.霜羽...'],['打不死的','..巫..獸'],['人在哪裡','.影隼...'],['不要命了','..燼..燼'],['扇子批發商','蝶....蝶'],['回來挨打','蠍....鋼']];
function ldTitle(c,L){if(!ldOk(L))return'';
 for(const[n,p]of TTL){const ks=[0,1,2,3,4,5].filter(k=>p[k]!=='.');if(ks.every(k=>CH[L[k]].n===p[k])&&ks.some(k=>L[k]!==c))return n}
 if(L[0]!==c&&L.every(v=>v===L[0]))return'冒名頂替';
 return new Set(L).size===6&&!L.includes(c)?'七拼八湊':''}
const ttlOf=f=>f.ch.ld?ldTitle(f.ch.li,f.ch.ld):'';
const vsSub=f=>f.ch.ds+(f.ch.ld?'　'+(ttlOf(f)?'「'+ttlOf(f)+'」':'編招'):''); // 出場畫面名字下面那一行
// 羈絆 5 級：自己用這個角色時，頭像多一圈角色色的外框（只影響名牌）
const bondRing=(f,k)=>!RP&&!NET.watch&&(G.mode===4?k===NET.slot:G.mode===2||k===0)&&bondLv(chi(f.ch))>=5;

// ---- 打贏電腦：羈絆上升，對手有招可以教就放一張「待領取」
let LASTW=null; // 剛打完這場得到的東西（給結算畫面顯示）
function mvDraw(c){const a=mvTeach(c);for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,3).sort()}
function svWin(w){LASTW=null;
 if(SIM||RP||NET.watch||G.mode!==1||G.tag||TEAM||SURV||TOWER||DAILY||BOSSF||w!==p1||G.diff<1)return;
 const c=chi(p2.ch);if(c>=CH.length)return;
 const a=(G.diff>1?2:1)+(G.pfw?1:0),l0=bondLv(c);SV.bond[c]=(SV.bond[c]|0)+a;
 let p=null;if(SV.pd.length<60&&mvTeach(c).length>SV.pd.filter(x=>x.c===c).length){p={c,k:mvDraw(c)};SV.pd.push(p)}
 svPut();LASTW={f:p1,c,a,l0,l1:bondLv(c),p,t:performance.now()}}
const hearts=c=>{const l=bondLv(c);return'♥'.repeat(l)+'♡'.repeat(5-l)};

// ---- 編招存取：pv＝1 是雙人與連線用（全招開放）
const ldGet=(c,pv)=>{const L=(pv?SV.pv:SV.ld)[c];return ldOk(L)?L.slice():SLOT.map(()=>c)};
function ldStore(c,L,pv){const S=pv?SV.pv:SV.ld;if(L.every(v=>v===c))delete S[c];else{S[c]=L.slice();SV.on=1}svPut()}
// 單人能不能這樣裝：每一格都學會了、沒有超過可借的格數
const ldLegal=(c,L)=>L.every((s,k)=>s===c||mvHas(s,k))&&L.filter(v=>v!==c).length<=ldCap();
function ldPut(c,k,s,pv){const L=ldGet(c,pv);L[k]=s;if(!pv&&!ldLegal(c,L))return false;ldStore(c,L,pv);return true}
const capText=()=>{const n=capNext();return'一個角色目前最多借 '+ldCap()+' 格'+(n?'，學會 '+n[0]+' 招就能借 '+n[1]+' 格':'')};
ldLine=i=>SV.on?[['單人',SV.ld[i]],['對戰',SV.pv[i]]].filter(x=>ldOk(x[1])).map(([n,L])=>'<div class="mv" style="color:#ffb35a">編招（'+n+'）：'+L.map((s,k)=>s===i?'':SLN[k]+' '+slotName(s,k)).filter(Boolean).join('　')+'</div>').join(''):'';

// ---- 共用零件
const HDU=[];
function hubHead(i){if(!HDU[i]){const c=document.createElement('canvas');c.width=c.height=112;c.getContext('2d').drawImage(HEAD[i],0,0,112,112);HDU[i]=c.toDataURL()}return HDU[i]}
const hImg=(i,cl)=>'<img alt="" class="hi'+(cl?' '+cl:'')+'" style="--c:'+CH[i].col+'" src="'+hubHead(i)+'">';
let HBMT=0;
function hubSay(t){let d=$('hbm');if(!d){d=document.createElement('div');d.id='hbm';document.body.appendChild(d)}d.textContent=t;d.classList.add('on');clearTimeout(HBMT);HBMT=setTimeout(()=>d.classList.remove('on'),2800)}
async function hubCopy(link,okT,ask){try{await navigator.clipboard.writeText(link);hubSay(okT)}catch(e){window.prompt(ask,link)}}

// ---- 學一招：三選一卡片（結算畫面、招式譜都用這個）
let LRN=null; // 目前開著的卡片或分享視窗；開著時按鍵不會傳到遊戲
function lrnClose(){if(LRN){LRN.remove();LRN=null}hubCard();if(HB.o)hubR()}
function lrnBox(html){if(LRN)LRN.remove();const d=document.createElement('div');d.id='tpick';d.className='lrn';d.innerHTML='<div class="tp lrnb">'+html+'</div>';document.body.appendChild(d);LRN=d;
 d.onclick=e=>{const b=e.target.closest('[data-a]');if(b&&d._on)d._on(b.dataset.a,b.dataset)};return d}
const lrnOn=()=>!!(LASTW&&LASTW.p&&LASTW.f===p1&&G.phase==='over'&&!LRN&&!HB.o&&SV.pd.some(p=>p.c===LASTW.c));
function lrnNow(){let i=SV.pd.indexOf(LASTW.p);if(i<0)i=SV.pd.findIndex(p=>p.c===LASTW.c);learnPick(i,chi(p1.ch))}
// i＝待領取的第幾張；me＝學會後要裝到哪個角色
function learnPick(i,me){const p=SV.pd[i];if(!p){lrnClose();return}
 let ks=p.k.filter(k=>!mvHas(p.c,k)&&SLV[k]<=bondLv(p.c));if(!ks.length)ks=mvDraw(p.c);
 if(!ks.length){SV.pd.splice(i,1);svPut();hubSay(CH[p.c].n+'目前沒有新招可以教，再熟一點會教你更多');lrnClose();return}
 p.k=ks;svPut();snd(620,.12,'triangle',.05,930);const c=p.c,ch=CH[c];
 lrnBox('<div class="lrnh">'+hImg(c)+'<div><b>'+ch.n+' 願意教你一招</b><small>'+hearts(c)+'　羈絆 '+bondLv(c)+' 級</small></div></div><div class="cards" style="grid-template-columns:repeat('+ks.length+',minmax(0,170px))">'+ks.map(k=>'<button data-a="pick" data-k="'+k+'"><small class="in">'+SLN[k]+'</small><b>'+slotName(c,k)+'</b><small>'+(slotTag(c,k)||'　')+'</small><small class="nu">'+slotNum(c,k)+'</small></button>').join('')+'</div><div class="row"><button data-a="later">晚點再選</button></div>')
 ._on=(a,d)=>{if(a==='later'){lrnClose();return}if(a==='pick')learnGet(i,+d.k,me)}}
function learnGet(i,k,me){const c=SV.pd[i].c,n0=ldCap();SV.mv[c]=(SV.mv[c]|0)|1<<k;SV.pd.splice(i,1);svPut();
 snd(700,.12,'triangle',.06,1050);setTimeout(()=>snd(1050,.2,'triangle',.06,1400),110);
 const run=ARC&&!ARC.done&&G.phase!=='menu',own=c===me,cap=ldCap(),L=ldGet(me);L[k]=c;const can=!own&&ldLegal(me,L),more=SV.pd.length;
 lrnBox('<div class="lrnh">'+hImg(c)+'<div><b>學會「'+slotName(c,k)+'」！</b><small>'+SLN[k]+(slotTag(c,k)?'・'+slotTag(c,k):'')+'　（'+mvTotal()+'／120）</small></div></div>'
  +'<p>'+(cap>n0?'學得夠多了，現在一個角色可以借 '+cap+' 格。<br>':'')+(own?'這本來就是'+CH[me].n+'的招，可以裝到別的角色身上。':can?'要把'+CH[me].n+'的「'+slotName(ldGet(me)[k],k)+'」換成這招嗎？':capText()+'。到編招把別格換回原招，就能裝這招。')+'</p>'
  +'<div class="row">'+(can?'<button class="main" data-a="put">裝到'+CH[me].n+'身上</button>':'')+(run?'':'<button'+(can?'':' class="main"')+' data-a="edit">打開編招</button>')+(more?'<button data-a="next">再領一招（還有 '+more+'）</button>':'')+'<button data-a="ok">'+(can?'先不要':'好')+'</button></div>')
 ._on=a=>{if(a==='put'){ldPut(me,k,c,0);snd(560,.1);const t=ldTitle(me,ldGet(me));hubSay('已裝上。單人對戰就能用'+(t?'　獲得稱號「'+t+'」':''));lrnClose()}
  else if(a==='edit'){lrnClose();if(G.phase!=='menu')toMenu();hubOpen('edit',{b:own?HB.b:me,p:0,k})}
  else if(a==='next')learnPick(0,me);else lrnClose()}}
// 結算畫面：羈絆變化與「學一招」按鈕。手機直放時畫面下方有空位，就排在那裡；其他情況浮在獲勝字樣和結算表之間
let LNV=-1; // 目前顯示的內容：-1 沒顯示、0 只有羈絆、1 有按鈕
function lrnTick(){const L=LASTW,d=$('lnw'),on=!!(L&&L.f===p1&&G.phase==='over'&&!LRN&&!HB.o&&performance.now()-L.t>1000);
 if(!on){if(LNV>=0){LNV=-1;d.style.display='none'}return}
 const has=lrnOn()?1:0;if(LNV!==has){LNV=has;d.style.display='flex';const n=CH[L.c].n;$('ln-t').innerHTML='<b>'+n+'</b> 羈絆 +'+L.a+'　<span>'+hearts(L.c)+'</span>'+(L.l1>L.l0?'　升到 '+L.l1+' 級！':'');$('ob-ln').style.display=has?'':'none';$('ob-ln').textContent=n+'要教你一招'+(matchMedia('(pointer:coarse)').matches?'':'（T）')}
 const r=cv.getBoundingClientRect(),s=r.height/H,t0=190,t1=resShown()?resTop()-4:t0+120,fl=innerHeight-r.height<160||(t1-t0)*s>=d.offsetHeight;
 d.classList.toggle('fl',fl);d.style.top=fl?Math.round(r.top+(t0+t1)/2*s)+'px':''}
$('ob-ln').onclick=()=>{if(lrnOn())lrnNow()};

// ---- 薪火之路面板
const HB={o:0,v:'home',c:5,b:0,p:0,k:0,io:''}; // v 畫面、c 圖鑑看的角色、b 編招的本尊、p 0 單人／1 對戰、k 選中的格子、io 存檔碼區
let TRYB=null; // 試招中：結束後要回到哪一組編招
function hubOpen(v,o){Object.assign(HB,{o:1,v:v||'home',io:''},o||{});$('hub').style.display='flex';hubR(1)}
function hubClose(){HB.o=0;$('hub').style.display='none';hubCard();lab();helpRender()}
function hubCard(){const b=$('b14');if(!b)return;const n=SV.pd.length;b.classList.toggle('new',n>0);b.querySelector('small').textContent=n?'有 '+n+' 招等你領':'打贏對手把招學起來，裝到自己角色身上（'+mvTotal()+'／120）'}
function hubR(top){const h=$('hub'),bd=h.querySelector('.hbs'),hs=h.querySelector('.hds'),y=bd?bd.scrollTop:0,x=hs?[hs.scrollLeft,hs.scrollTop]:[0,0],book=HB.v!=='home',ae=document.activeElement,fo=h.contains(ae)&&ae.dataset.a?ae.dataset:null;
 h.innerHTML='<div class="hbt"><button data-a="'+(book?'home':'close')+'">‹ '+(book?'返回':'主選單')+'</button><h2>'+(book?'招式譜':'薪火之路')+'</h2><span>'+mvTotal()+'／120 招</span></div>'
  +'<div class="hbs"><div class="hbw">'+(book?'<div class="htb"><button data-a="dex"'+(HB.v==='dex'?' class="on"':'')+'>圖鑑</button><button data-a="edit"'+(HB.v==='edit'?' class="on"':'')+'>編招</button></div>':'')+(HB.v==='dex'?hubDex():HB.v==='edit'?hubEdit():hubHome())+'</div></div>'
  +(HB.v==='edit'?'<div class="hbb"><button class="main" data-a="try">試招</button><button data-a="clear">清除</button><button data-a="share">分享</button></div>':'');
 const b2=h.querySelector('.hbs'),h2=h.querySelector('.hds');if(top){b2.scrollTop=0;const s=h2&&h2.querySelector('.on');if(s){h2.scrollLeft=s.offsetLeft-h2.clientWidth/2+s.offsetWidth/2;h2.scrollTop=s.offsetTop-h2.clientHeight/2+s.offsetHeight/2}}else{b2.scrollTop=y;if(h2){h2.scrollLeft=x[0];h2.scrollTop=x[1]}}
 if(fo){const q=[...h.querySelectorAll('[data-a="'+fo.a+'"]')].find(e=>e.dataset.i===fo.i&&e.dataset.k===fo.k);if(q)q.focus({preventScroll:true})}} // 重畫後焦點留在同一顆按鈕，用鍵盤操作不會跳掉
function hubHome(){const n=SV.pd.length,who=[...new Set(SV.pd.map(p=>CH[p.c].n))];
 return(n?'<button class="hbig hot" data-a="claim"><b>有 '+n+' 招等你領</b><small>'+who.slice(0,6).join('、')+(who.length>6?'…':'')+' 願意教你，按這裡選</small></button>':'')
 +'<div class="hb2"><button class="hbig" data-a="dex"><b>圖鑑</b><small>每個角色會什麼、肯教你什麼</small></button><button class="hbig" data-a="edit"><b>編招</b><small>把學會的招裝到自己角色身上</small></button></div>'
 +'<div class="hbox hsw"><div><b>自訂編招</b><small>'+(SV.on?'開著：單人、雙人、連線會用你編的招':'關著：對戰一律用角色原本的招')+'</small></div><button data-a="on" aria-pressed="'+!!SV.on+'" class="sw'+(SV.on?' on':'')+'">'+(SV.on?'開':'關')+'</button></div>'
 +'<div class="hbox"><b>怎麼學招</b><ol><li>在「單人 vs 電腦」或「街機模式」打贏<b>普通</b>或<b>困難</b>的電腦。</li><li>你和對手的羈絆會上升，對手會拿出幾招讓你選一招學。贏得越多、越漂亮，肯教的招越強。</li><li>到「編招」把學會的招裝到自己角色的<b>同一格</b>。例如「→+必殺」只能換成別人的「→+必殺」。</li></ol><small>先送你三招：獸的飛撲、霜的冰牆、鏡的明鏡。雙人和連線對戰不用先學，全部的招都能裝。</small></div>'
 +'<div class="hbox"><b>存檔碼</b><small>進度只存在這個瀏覽器。換裝置或清除瀏覽資料之前，先匯出存檔碼留著。</small><div class="hrow"><button data-a="exp">匯出存檔碼</button><button data-a="imp">匯入存檔碼</button></div>'
 +(HB.io==='exp'?'<textarea id="hbx" rows="4" readonly></textarea><small id="hbxn"></small>':HB.io==='imp'?'<textarea id="hbx" rows="4" placeholder="把存檔碼貼在這裡"></textarea><div class="hrow"><button class="main" data-a="impok">確定匯入</button></div><small>會蓋掉現在的進度。原本的進度會先備份，匯錯了可以換回來。</small>':HB.io==='done'?'<p>已匯入，現在學會 '+mvTotal()+' 招。</p><div class="hrow"><button data-a="undo">換回匯入前的進度</button></div>':'')+'</div>'}
const hubHeads=(cur,a,sub)=>'<div class="hds">'+CH.map((c,i)=>'<button class="hd'+(i===cur?' on':'')+(sub&&!sub(i)?' dim':'')+'" data-a="'+a+'" data-i="'+i+'" title="'+c.n+'">'+hImg(i)+'<span>'+c.n+(sub?'<em>'+mvCount(i)+'／6</em>':'')+'</span></button>').join('')+'</div>';
function hubDex(){const c=HB.c,ch=CH[c],l=bondLv(c),p=SV.bond[c]|0,d=Math.max(1,G.diff);
 return'<div class="hcol">'+hubHeads(c,'dc',i=>mvCount(i)||bondLv(i))+'<div class="hcr"><div class="dxh">'+hImg(c,'hib')+'<div><h3 style="color:'+ch.col+'">'+ch.n+'</h3><small>'+ch.ds+'</small><div class="hrt" title="羈絆 '+l+' 級">'+hearts(c)+'</div><small>羈絆 '+p+' 點'+(l<5?'，再 '+(BLV[l]-p)+' 點升到 '+(l+1)+' 級':'，已經是最高級，用這個角色出場時頭像會多一圈外框')+'</small></div></div>'
 +'<div class="mvs">'+[0,1,2,3,4,5].map(k=>{const h=mvHas(c,k),ok=SLV[k]<=l,tg=slotTag(c,k);return'<'+(h?'button data-a="use" data-k="'+k+'"':'div')+' class="mvr'+(h?' on':ok?' ok':'')+'"><span class="in">'+SLN[k]+'</span><b>'+slotName(c,k)+'</b><small>'+(tg?tg+'　':'')+slotNum(c,k)+'</small><i>'+(h?'學會了，按這裡裝':ok?'肯教了，打贏就能選':'羈絆 '+SLV[k]+' 級肯教')+'</i></'+(h?'button':'div')+'>'}).join('')+'</div>'
 +'<div class="hrow"><button class="main" data-a="vs">挑戰'+ch.n+'（'+DF[d]+'）</button></div><small>打贏普通 +1 點、困難 +2 點，其中一回合沒掉血再 +1 點。簡單難度學不到招。</small></div></div>'}
function hubEdit(){const c=HB.b,pv=HB.p,L=ldGet(c,pv),n=L.filter(v=>v!==c).length,k=HB.k,tt=ldTitle(c,L);
 const op=[c].concat(CH.map((_,i)=>i).filter(i=>i!==c&&(pv||mvHas(i,k)))),miss=19-op.length+1;
 return'<div class="htb sm"><button data-a="set" data-i="0"'+(pv?'':' class="on"')+'>單人（用學會的招）</button><button data-a="set" data-i="1"'+(pv?' class="on"':'')+'>對戰（全招開放）</button></div>'
 +(SV.on?'':'<div class="hbox hsw"><small>自訂編招目前關著，對戰會用原本的招。</small><button data-a="on" class="sw">打開</button></div>')
 +'<div class="hcol">'+hubHeads(c,'bc')+'<div class="hcr"><div class="edh"><h3 style="color:'+CH[c].col+'">'+CH[c].n+'</h3>'+(tt?'<span class="ttl">'+tt+'</span>':'')+'<small>'+(pv?'借了 '+n+' 格':'借了 '+n+'／'+ldCap()+' 格')+'</small></div>'
 +'<div class="sls">'+SLOT.map((_,j)=>'<button class="sl'+(j===k?' on':'')+(L[j]!==c?' br':'')+'" data-a="slot" data-k="'+j+'"><small>'+SLN[j]+'</small><b>'+slotName(L[j],j)+'</b>'+hImg(L[j])+'</button>').join('')+'</div>'
 +'<div class="lsh">「'+SLN[k]+'」可以放：</div><div class="lst">'+op.map(i=>'<button class="oi'+(L[k]===i?' on':'')+'" data-a="put" data-i="'+i+'">'+hImg(i)+'<div><b>'+slotName(i,k)+'</b><small>'+(slotTag(i,k)?slotTag(i,k)+'　':'')+slotNum(i,k)+'</small></div><em>'+(i===c?'原招':CH[i].n)+'</em></button>').join('')+'</div>'
 +(pv?'':'<small class="lsn">'+(miss?'這一格還有 '+miss+' 招沒學會，圖鑑看得到誰肯教。':'')+capText()+'。</small>')+'</div></div>'}
$('hub').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,i=+b.dataset.i,k=+b.dataset.k;
 if(a==='close'){snd(420,.06);hubClose();return}
 if(a==='home'||a==='dex'||a==='edit'){snd(520,.06);if(HB.v==='home'&&a==='edit')HB.b=sel[0];HB.v=a;HB.io='';hubR(1);return}
 if(a==='on'){SV.on=SV.on?0:1;svPut();snd(SV.on?760:420,.08);hubR();return}
 if(a==='claim'){learnPick(0,sel[0]);return}
 if(a==='dc'){HB.c=i;snd(560+i*20,.05);hubR();return}
 if(a==='bc'){HB.b=i;snd(560+i*20,.05);hubR();return}
 if(a==='set'){HB.p=i;snd(600,.05);hubR();return}
 if(a==='slot'){HB.k=k;snd(640,.05);hubR();const s=$('hub').querySelector('.hbs'),dy=$('hub').querySelector('.lst').getBoundingClientRect().top+130-s.getBoundingClientRect().bottom;if(dy>0)s.scrollTop+=dy;return} // 清單在畫面外就捲進來
 if(a==='use'){Object.assign(HB,{v:'edit',k,p:0,b:HB.b===HB.c?(sel[0]===HB.c?(HB.c+1)%CH.length:sel[0]):HB.b});snd(520,.06);hubR(1);return}
 if(a==='put'){const w=ldTitle(HB.b,ldGet(HB.b,HB.p)),on=SV.on;if(!ldPut(HB.b,HB.k,i,HB.p)){snd(200,.12,'square',.04);hubSay(capText()+'。先把別格換回原招');return}
  snd(700,.08,'triangle',.05,900);const t=ldTitle(HB.b,ldGet(HB.b,HB.p));if(t&&t!==w){hubSay('獲得稱號「'+t+'」！');snd(880,.2,'triangle',.06,1320)}else if(!on&&SV.on)hubSay('自訂編招打開了');hubR();return}
 if(a==='try'){hubTry();return}
 if(a==='clear'){ldStore(HB.b,SLOT.map(()=>HB.b),HB.p);snd(360,.1);hubSay(CH[HB.b].n+'換回原本的招了');hubR();return}
 if(a==='share'){ldShare(HB.b,ldGet(HB.b,HB.p));return}
 if(a==='vs'){sel[1]=HB.c;G.diff=Math.max(1,G.diff);hubClose();$('b1').click();return}
 if(a==='exp'){HB.io='exp';hubR();svExport().then(t=>{const x=$('hbx');if(!x)return;x.value=t;$('hbxn').textContent='共 '+t.length+' 字，整段複製下來。';hubCopy(t,'已複製存檔碼','複製這段存檔碼：')});return}
 if(a==='imp'){HB.io=HB.io==='imp'?'':'imp';hubR();const x=$('hbx');if(x)x.focus();return}
 if(a==='impok'){svImport($('hbx').value).then(ok=>{if(!ok){snd(200,.12);hubSay('存檔碼不正確，請確認整段都有貼上');return}HB.io='done';snd(700,.1,'triangle',.05,1050);hubR();hubCard()});return}
 if(a==='undo'){if(svUndo()){HB.io='';hubSay('已換回匯入前的進度');hubR();hubCard()}}};
$('b14').onclick=()=>{snd(500,.1);hubOpen('home')};
// 試招：帶著這組編招進訓練模式，結束後回到編招
function hubTry(){const c=HB.b,L=ldGet(c,HB.p);TRYB={b:c,p:HB.p,k:HB.k,s:sel[0]};HB.o=0;$('hub').style.display='none';snd(500,.1);
 sel[0]=c;G.ldo=[L,null];startGame(3);sel[0]=TRYB.s;toast(matchMedia('(pointer:coarse)').matches?'按「回編招」結束試招':'按 Esc 看招式表，再按 Q 回編招')}
function hubBack(){const t=TRYB;TRYB=null;tbar();if(G.mode===3)hubOpen('edit',{b:t.b,p:t.p,k:t.k})}
$('tb-try').onclick=()=>toMenu();

// ---- 分享編招：#ld=… 連結，打開後可以存下來
async function ldShare(c,L){hubCopy(pageURL()+'#ld='+await codeEnc({v:1,c,l:L}),'已複製連結，貼給朋友就能存下這組編招','複製這個編招連結：')}
function ldGift(c,L){const t=ldTitle(c,L),one=ldLegal(c,L)&&!L.every(v=>v===c);if(G.phase!=='menu'&&G.phase!=='over')G.pause=true;
 lrnBox('<div class="lrnh">'+hImg(c)+'<div><b>朋友分享的編招：'+CH[c].n+'</b><small>'+(t?'稱號「'+t+'」':'借了 '+L.filter(v=>v!==c).length+' 格')+'</small></div></div><div class="gls">'+L.map((s,k)=>'<div'+(s!==c?' class="br"':'')+'><small>'+SLN[k]+'</small><b>'+slotName(s,k)+'</b><em>'+(s===c?'原招':CH[s].n)+'</em></div>').join('')+'</div><p>存下來會換掉'+CH[c].n+'目前的編招。'+(one?'':'裡面有還沒學會的招，只能在雙人和連線對戰用。')+'</p>'
 +'<div class="row"><button class="main" data-a="pv">存到對戰編招</button>'+(one?'<button data-a="ld">存到單人編招</button>':'')+'<button data-a="no">不用了</button></div>')
 ._on=a=>{lrnClose();if(a==='no')return;ldStore(c,L,a==='pv'?1:0);snd(700,.1,'triangle',.05,1050);hubSay('已存下來，自訂編招是打開的');if(G.phase==='menu')hubOpen('edit',{b:c,p:a==='pv'?1:0,k:Math.max(0,L.findIndex(v=>v!==c))})}}
function ldHash(){const m=location.hash.match(/^#ld=([A-Za-z0-9_\-]+)$/);if(!m)return;history.replaceState(null,'',pageURL());if(NET.on||NET.room||NET.watch)return;
 codeDec(m[1]).then(o=>{if(!svObj(o)||!svInt(o.c,0,CH.length-1)||!ldOk(o.l))throw new Error('bad');ldGift(o.c,o.l)}).catch(()=>hubSay('編招連結不正確，請確認整段都有複製'))}
addEventListener('hashchange',ldHash);
// 面板或卡片開著時，按鍵只給它們用（在擷取階段攔下來，不會傳到對戰和選角）
addEventListener('keydown',e=>{if((!LRN&&!HB.o)||KCAP)return;e.stopImmediatePropagation();
 if(e.code==='Escape'){e.preventDefault();if(LRN)lrnClose();else if(HB.v==='home')hubClose();else{HB.v='home';hubR(1)}return}
 const n={Digit1:0,Digit2:1,Digit3:2,Numpad1:0,Numpad2:1,Numpad3:2}[e.code];if(LRN&&n!=null){const b=LRN.querySelectorAll('.cards button')[n];if(b)b.click()}},true);
// 同一台電腦開兩個分頁時，另一個分頁存檔後這邊跟著更新
addEventListener('storage',e=>{if(e.key!==SAVE_KEY)return;svLoad();hubCard();if(HB.o)hubR()});
hubCard();ldHash();if(SV.on){lab();helpRender()}
