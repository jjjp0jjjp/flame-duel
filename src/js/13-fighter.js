// 穿身：攻擊者移到被攻擊者的另一側
const DCD=40,DCDC=75;
function passThru(s,t){const sg=t.x>=s.x?1:-1;s.x=Math.max(40,Math.min(W-40,t.x+sg*62));s.vx=0}
class F{
constructor(ch,side){this.ch=ch;this.side=side;this.wins=0;this.ms=[0,0,0,0,0,0,0];/* 整場數據：傷害、最大連段、命中、防禦、必殺、奧義、招架反擊 */this.ai={t:0,mv:0,blk:0,act:null};if(ch.sc)this.sc=ch.sc;this.reset()}
reset(){this.hr=0;this.x=this.side?W/2+170:W/2-170;this.y=GY;this.vx=0;this.vy=0;this.dir=this.side?-1:1;this.hp=this.ch.hp*(this.hm||1);this.lag=this.hp;this.mt=this.pmt||0;this.st='idle';this.t=0;this.atk=null;this.hit=false;this.stun=0;this.combo=0;this.cd=0;this.walk=0;this.flash=0;this.kt=0;this.kd=0;this.dt=0;this.dd=0;this.dcd=0;this.dcm=1;this.fu=0;this.fn=0;this.f2q=0;this.rp=0;this.rpt=0;this.pfx=0;this.sr=0;this.srt=0;this.s3=0;this.inv=0;this.buf=null;this.cl=[];this.db=null;this.jb=0;this.jh=0;this.ph=null;this.bu=this.pbu||1;this.gd=100;this.gbt=99}
pick(i,g){
 const fw=this.dir>0?i.r:i.l,bk=this.dir>0?i.l:i.r,dn=i.d;
 // 簡易操作：路線已打中第一招時，連按攻擊鍵自動出路線的下一招（奧義也能輕鬆打出）
 if(this.sm&&g&&!dn&&!fw&&!bk&&(i.lp||i.hp||i.lk||i.hk)&&!this.fu&&this.rp>0&&this.rpt>0&&(this.st!=='atk'||this.hit)){const R=ROUTE[chi(this.ch)];if(R&&this.rp<R.length)return R[this.rp]}
 if(this.sm&&g&&this.st==='atk'&&this.atk&&!dn&&!fw&&!bk&&(i.lp||i.hp||i.lk||i.hk)){const nx=SMC[this.atk.key];if(nx&&(nx!=='sp'||this.mt>=50))return nx}
 if(i.sp)return dn?'ex':(!g&&this.ch.asp)?'asp':fw?'sp2':bk?'sp3':'sp';
 if(i.th&&g)return dn&&this.ch.sp4?'sp4':bk?'th2':'th';
 const h=g?{lp:dn?'upper':fw?'jab':bk?'blp':'lp',hp:dn?'dhp':fw?'lunge':bk?'bhp':'hp',lk:dn?'dlk':fw?'push':'lk',hk:dn?'sweep':fw?'spin':bk?'flip':'hk'}:{lp:'ap',hp:'ahp',lk:dn?'dive':'ak',hk:dn?'dive':'ak'};
 for(const b of['hk','hp','lk','lp'])if(i[b])return h[b];
 return null;
}
cc(a,m){if(this.cl.includes(m))return false;if(a.cn===4)return m==='ex';if(a.cn===3)return m==='ap'||m==='ak'||m==='ex'||m==='asp';return a.cn&&m!==a.key&&m!=='th'&&m!=='th2'&&m!=='ap'&&m!=='ak'&&m!=='dive'&&(m==='sp'||m==='sp2'||m==='sp3'||m==='sp4'||m==='ex'||m==='upper'||a.cn===1)}
 rcIn(i){const r=this.r3||(this.r3=[0,0,0]);['lp','hp','lk'].forEach((k,j)=>{if(i[k])r[j]=4;else if(r[j]>0)r[j]--});if(r[0]&&r[1]&&r[2]&&(i.lp||i.hp||i.lk)){r[0]=r[1]=r[2]=0;return true}return false}
 setBuf(m){const sp=x=>x==='sp'||x==='sp2'||x==='sp3'||x==='sp4'||x==='ex'||x==='asp'||x==='upper';if(this.buf&&sp(this.buf.m)&&!sp(m)&&this.buf.t>=7)return;this.buf={m,t:10}}
 // 衝刺冷卻（幀，從衝刺開始算）：一般衝刺 DCD，攻擊命中後的衝刺取消 DCDC
 dashGo(s,cd){this.dcd=this.dcm=G.mu&2?0:Math.round((cd||DCD)*(this.pdc||1)*(this.ch.dcr||1));this.dcm=this.dcm||1;gho(this,colOf(this));this.st='dash';this.dt=13;this.dd=s;this.inv=s!==this.dir?7:0;this.vx=s*8.5;spark(this.x,GY-4,'#b9a8d8',6,1);sfx('dash',0,this.x)}
start(m,nf){
 if(!nf&&m==='ex'&&this.mt<100&&this.mt>=50)m='sp';
 if((m==='sp'||m==='sp2'||m==='sp3')&&superReady(this)){m='sup';this.sr=0;this.srt=0} // 連招最後一步：必殺（任何方向）變成超奧義突進
 const ov=this.ch.mv&&this.ch.mv[m],so=this.sty&&styOf(this),a=Object.assign({key:m},ov&&ov.rep?{}:(MV[m]||this.ch[m]),ov,so&&so.mv&&so.mv[m]),air=this.y<GY-2;
 if(a.cn===undefined&&(m==='sp'||m==='sp2'||m==='sp3'||m==='sp4'||m==='asp'))a.cn=4;
 if(m!=='burst'&&MV[m]&&!!MV[m].air!==air){this.buf=null;return false}
 if(a.cost){const c=a.fin===2&&this.pf2c?this.pf2c:a.cost;if(this.mt<c){this.buf=null;return false}this.mt-=c}
 if(!a.fin&&!a.sup)superStep(this,m); // 超奧義連招：出招就記錄（空放也算）
 if(a.sup&&!NOFX)supRushFx(this);
 if(a.selfd&&this.hp>1){this.hp=Math.max(1,this.hp-a.selfd);if(!NOFX)selfFx(this,a.selfd)} // 捨身：出招先扣自己的體力（不會因此倒下）
 this.st='atk';this.atk=a;this.t=0;this.hit=false;this.hc=0;this.f2q=0;this.hlt=0;this.pd=0;this.buf=null;if(nf)this.cl.push(m);else this.cl=[m];if(!air)this.vx=0;
 if(a.ex){G.hitstop=24;G.supEnd=performance.now()+850;G.supName=a.name;G.supSub=a.fin===3?'超・奧義':a.fin?'極・奧義':'';G.supCol=this.ch.col;G.supCh=chi(this.ch);G.supSide=this===p1?0:1;G.shake=10;sfx('sup',0,this.x)}
 else whiffSnd(this,m);
 return true;
}
update(i,o){
 const ch=this.ch,g=this.y>=GY,wasAir=!g;
 if(this.flash>0)this.flash--;if(this.dcd>0)this.dcd--;if(this.rpt>0&&--this.rpt<=0)this.rp=0;if(this.srt>0&&--this.srt<=0)this.sr=0;const upE=i.u&&!this.pu;this.pu=i.u;if(this.jb>0)this.jb--;if(upE)this.jb=8;if(i.dash)this.db={d:i.dash,t:8};else if(this.db&&--this.db.t<=0)this.db=null;
 if(this.lag>this.hp)this.lag=Math.max(this.hp,this.lag-.35);
 if(this.pz>0){this.pz--;if(this.hp>1)this.hp=Math.max(1,this.hp-.07)}if(this.pw>0)this.pw--;if(this.pfx>0)this.pfx--;if(this.wk>0)this.wk--;if(this.sl>0)this.sl--;
 {const fwN=this.dir>0?i.r:i.l;if(fwN&&!this.pfw&&g&&(this.st==='idle'||this.st==='walk'||(this.st==='block'&&this.stun===0)))this.pf=(this.ch.pfw||7)*(this.pfx>0?2:1);else if(this.pf>0)this.pf--;this.pfw=fwN}
 if(this.kd&&!g&&(i.lp||i.hp||i.lk||i.hk))this.tb=10;else if(this.tb>0)this.tb--;
 if(this.st==='block')this.gbt=0;else if(++this.gbt>60&&this.gd<100)this.gd=Math.min(100,this.gd+.25);
 if(this.bu&&this.st==='hit'&&i.th&&i.sp){this.bu--;this.stun=0;this.kd=0;this.st='idle';this.vy=Math.min(this.vy,0);this.buf=null;this.start('burst');this.buf=null;if(!NOFX)burstFx(this)}
 let rc=0;{const rq=this.rcIn(i)||this.rcq;this.rcq=0;if(rq&&this.st==='atk'&&this.atk&&this.atk.key!=='burst'&&!this.atk.throw&&this.mt>=50){rc=1;const hit=this.hit;this.mt-=50;this.atk=null;this.st='idle';this.t=0;this.cl=[];this.buf=null;this.hit=false;this.hc=0;this.vx=g?0:this.vx*.3;if(!g)this.vy=Math.min(this.vy,-2);if(hit&&o.st==='hit')o.stun+=10;rcFx(this)}}
 if(this.st!=='ko'&&!rc){const m=this.pick(i,g);if(m)this.setBuf(m);else if(this.buf&&!(this.st==='down'&&this.dt<=14)&&--this.buf.t<=0)this.buf=null}
 if(this.jh){if(g&&this.vy>=0)this.jh=0;else if(!i.u&&this.vy<-6){this.vy*=.6;this.jh=0}}
 if(this.st==='ko')this.kt++;
 else if(this.st==='win'){this.vx*=.8;this.kt++}
 else if(this.st==='down'){if(i.d&&!this.dly&&!this.tch&&this.dt===10){this.dt+=18;this.dly=1}this.dt--;this.vx*=.85;if(this.dt<=0){this.dly=0;this.tch=0}if(this.dt<=0){this.st='idle';if(this.buf&&this.buf.m!=='ap'&&this.buf.m!=='ak'&&this.buf.m!=='dive'&&this.buf.m!=='asp'){this.dir=o.x>=this.x?1:-1;this.start(this.buf.m)}}}
 else if(this.stun>0){if(this.st==='block')this.bc=i.d?1:0;this.stun--;if(this.stun===0){if(this.st==='hit')this.st='idle';this.combo=0;this.cd=0}this.vx*=.88}
 else if(this.st==='atk'){
  const a=this.atk;this.t++;
  // 連段奧義：路線最後一招打中（對手確實挨打、不是被擋）就自動接出奧義，每回合一次
  // 極・奧義：奧義途中按過 必殺 就記住（f2q），最後一段打完、對手還在挨打、氣滿就升級
  if(a.fin===1&&this.buf&&SPM(this.buf.m)){this.f2q=1;this.buf=null}
  if(a.sup&&this.hit&&this.t>a.su&&o.st==='hit'){this.s3=1;finLock(this,o);this.start('fin3',1);if(!NOFX){fin3Fx(this);fin3Art(this);achEv('fin3',this)}} // 超奧義突進衝中
  else if(a.fin===1&&this.f2q&&this.mt>=(this.pf2c||100)&&this.hit&&this.t>a.su&&(!a.hits||this.hc>=a.hits)&&(o.st==='hit'||o.st==='down')){finLock(this,o);this.start('fin2',1);if(!NOFX){fin2Fx(this);fin2Art(this);achEv('fin2',this)}}
  else if(this.hit&&!this.fu&&!a.fin&&this.t>a.su&&o.st==='hit'&&routeDone(this)){this.fn=(this.fn|0)+1;this.fu=this.fn>=(this.pfn||1)?1:0;this.rp=0;this.rpt=0;this.buf=null;if(!NOFX)gho(this,colOf(this),1);if(Math.abs(o.x-this.x)>72)this.x=Math.max(40,Math.min(W-40,o.x-this.dir*72));o.vx=0;this.start('fin',1);G.hitstop=Math.max(G.hitstop,16);if(!NOFX){finFx(this);achEv('fin',this)}if(G.tag)tagFin(this)}
  else if(this.hit&&this.buf&&this.t>a.su&&this.cc(a,this.buf.m)&&this.start(this.buf.m,1)){ring(this.x+this.dir*30,this.y-70,'#fff');sfx('cancel')}
  else if(this.hit&&this.db&&!(this.dcd>0)&&a.cn>=1&&a.cn<=3&&this.t>a.su&&g){const dd=this.db.d;this.db=null;this.atk=null;this.cl=[];this.dashGo(dd,DCDC);ring(this.x,this.y-60,'#7fe3ff');sfx('cancel')}
  else if(this.hit&&a.cn===2&&this.t>a.su&&g&&this.jb>0){this.jb=0;this.atk=null;this.st='idle';this.cl=[];this.vy=-ch.jmp;this.jh=1;this.dj=0;ring(this.x,this.y-20,'#7fe3ff');sfx('jump',0,this.x)}
  else{
   fxMove(this,a,g);
   if(a.vx&&this.t>a.su&&this.t<=a.su+a.ac&&!this.hit)this.vx=this.dir*a.vx;else if(g)this.vx*=.8;
   if(a.back&&this.t===1){const aw=o.x>=this.x?-1:1;spark(this.x,this.y-60,'#e3ccff',12);ring(this.x,this.y-60,'#b46bff');this.x=Math.max(50,Math.min(W-50,this.x+aw*200));spark(this.x,this.y-60,'#e3ccff',12);snd(600,.15,'sine',.06,200)}
   if(a.tele&&this.t===a.su){spark(this.x,this.y-60,'#e3ccff',14);ring(this.x,this.y-60,'#b46bff');this.x=Math.max(50,Math.min(W-50,o.x+this.dir*50));this.dir=-this.dir;spark(this.x,this.y-60,'#e3ccff',14);ring(this.x,this.y-60,'#b46bff');snd(700,.15,'sine',.06,200)}
   if(a.hop&&this.t===2&&g){this.vy=a.hop;if(a.hvx)this.vx=this.dir*a.hvx}
   if(a.float&&!g&&this.t>a.su&&this.t<=a.su+a.ac)this.vy=Math.min(this.vy,.6);
   if(a.heal&&this.t===a.su){this.hp=Math.min(this.ch.hp*(this.hm||1),this.hp+a.heal);if(!NOFX)healFx(this,a.heal)}
   if(a.buff&&this.t===a.su){this.pw=a.buff;if(!NOFX)buffFx(this)}
   if(a.pfx&&this.t===a.su){this.pfx=a.pfx;if(!NOFX)pfxFx(this)}
   if(a.dive&&this.t>=a.su&&!g){this.vy=Math.max(this.vy,12);this.vx=this.dir*5}
   if(a.lift&&this.t===a.su+1&&g){this.vy=a.lift;this.vx=this.dir*2.5;snd(250,.2,'sine',.05,700)}
   if(a.type==='proj'&&(this.t===a.su||(a.n2&&this.t===a.su+9))){projs.push({k:a.key,low:a.low,gr:a.gr,x:this.x+this.dir*(a.wl?(a.dist||70):50),y:a.wl?GY-50:this.y-(a.low?18:a.vy?60:this.t>a.su?96:72),vx:this.dir*a.spd,vy:a.vy||0,own:this,big:a.big,ret:a.ret,hm:a.hm,wl:a.wl,ph:a.ph,a:{d:a.d,kb:a.pkb||7,st:22,key:'sp',mk:a.key,launch:a.launch,knock:a.knock,ex:a.ex,psn:a.psn,low:a.low,wk:a.wk,sl:a.sl,ls:a.ls},life:a.life||(a.low?80:140)});sfx('proj')}
   if(a.type==='strike'&&this.t===a.su){const xs=a.tgt?[o.x]:a.multi?[o.x,o.x-110,o.x+110]:a.line?a.line.map(q=>this.x+this.dir*q):[this.x+this.dir*a.dist],ws=a.multi?[10,18,26]:a.line?a.line.map((q,j)=>12+j*8):[12];xs.forEach((tx,j)=>projs.push({k:a.key,strike:1,x:Math.max(30,Math.min(W-30,tx)),y:GY-60,vx:0,vy:0,own:this,wait:ws[j],life:ws[j]+6,a:{d:a.d,kb:6,st:26,key:'sp',mk:a.key,launch:a.launch,ex:a.ex,wk:a.wk}}));sfx('charge')}
   if(a.type!=='proj'&&a.type!=='strike'&&!a.counter&&!a.nohit&&this.t>a.su&&this.t<=a.su+a.ac&&(!this.hit||(a.hits&&this.hc<a.hits&&this.t-this.hlt>=(a.gap||4)))&&!this.ph&&!this.pd)this.tryHit(o);
   if((a.air&&g&&this.t>a.su+1)||this.t>=a.su+a.ac+a.rc){this.st='idle';this.atk=null}
  }
 }
 else if(this.st==='dash'){
  this.dt--;if(this.inv>0)this.inv--;if(this.dt%3===0)spark(this.x,GY-4,'#b9a8d8',2,1);if(this.dt%3===1)gho(this,colOf(this));
  if(this.dt<=9&&this.buf&&this.start(this.buf.m)){}
  else if(this.dt<=0){this.st='idle';this.vx*=.3}
 }
 else{
  if(g)this.dir=o.x>=this.x?1:-1;
  if(this.buf&&this.start(this.buf.m)){}
  else if((i.dash||this.db)&&g&&!(this.dcd>0)){const dd=i.dash||this.db.d;this.db=null;this.dashGo(dd)}
  else{
   this.st='idle';
   const mv=i.r-i.l,back=this.dir>0?i.l:i.r;
   if(g&&(i.d||(back&&((o.st==='atk'&&Math.abs(o.x-this.x)<190)||projs.some(p=>p.own!==this&&Math.abs(p.x-this.x)<150))))){this.st='block';this.bc=i.d?1:0;this.vx*=.6}
   else{this.vx=mv*ch.spd*(this.sspd||1)*(this.sl>0?.55:1)*(g?(mv&&(mv>0)!==(this.dir>0)?.85:1):.9*(ch.am||1));if(mv&&g){this.st='walk';this.walk+=.25}if((i.u||this.jb>0)&&g){this.jb=0;this.vy=-ch.jmp;this.dj=0;this.jh=1;sfx('jump',0,this.x)}else if(upE&&ch.dj&&!this.dj&&!g){this.vy=-ch.jmp*.85;this.dj=1;spark(this.x,this.y,'#e3ccff',8,1);ring(this.x,this.y,'#e3ccff');snd(500,.1,'sine',.04,900)}}
  }
 }
 this.x+=this.vx;this.y+=this.vy;
 if(this.y<GY||this.vy<0)this.vy+=G.mu&1?.42:.8;
 if(this.y>=GY){this.y=GY;if(this.vy>0)this.vy=0}
 if(wasAir&&this.y>=GY){this.dj=0;if(this.st==='ko')sfx('fall',0,this.x);else if(!this.kd)sfx('land',0,this.x);landFx(this);
  if(this.st==='atk'&&this.atk&&this.atk.quake){[-1,1].forEach(s=>projs.push({k:'qk',low:1,x:this.x+s*40,y:GY-18,vx:s*7,vy:0,own:this,life:30,a:{d:8,kb:5,st:18,key:'sp',knock:1}}));G.shake=Math.max(G.shake,8)}
  spark(this.x,GY,'#b9a8d8',6,1);
  this.wb=0;
  if(this.kd&&this.st!=='ko'&&this.tb>0&&!this.nt){const rl=(i.r?1:0)-(i.l?1:0);this.st='down';this.dt=14;this.tch=1;this.kd=0;this.stun=0;this.atk=null;this.tb=0;this.vx=rl*9;if(!NOFX)techFx(this)}
  else if(this.kd&&this.st!=='ko'){this.st='down';this.dt=40;this.kd=0;this.stun=0;this.atk=null;G.shake=Math.max(G.shake,6);ring(this.x,GY-4,'#b9a8d8');sfx('fall',0,this.x);if(!NOFX)downFx(this)}
 }
 if(this.st==='ko'&&this.y>=GY)this.vx*=.9;
 this.x=Math.max(40,Math.min(W-40,this.x));
 if(this.kd&&this.st==='hit'&&!this.wb&&this.y<GY&&(this.x<=40.5||this.x>=W-40.5)&&Math.abs(this.vx)>4){this.wb=1;this.vx=(this.x<W/2?1:-1)*3;this.vy=Math.min(this.vy,-6);G.shake=Math.max(G.shake,8);if(!NOFX)wallFx(this);hzWall(this)}
}
tryHit(o){
 if(o.st==='ko')return;
 if(ov(hbox(this,this.atk),hurt(o)))this.ph={a:this.atk,x:this.x};
}
getHit(src,a,px){
 if(this.st==='down'||this.st==='ko'||(this.st==='dash'&&this.inv>0)||(this.atk&&this.atk.inv&&this.t<=(this.atk.iv||this.atk.su+3)))return false;
 if(a.throw&&(this.y<GY||this.st==='hit'))return false;
 if(this.pf>0&&!a.throw&&this.y>=GY&&(this.st==='idle'||this.st==='walk'||this.st==='block')){this.pf=0;this.stun=0;this.st='idle';this.mt=Math.min(100,this.mt+(this.ch.pmg||8));G.hitstop=Math.max(G.hitstop,14);if(this.ms)this.ms[6]++;if(!NOFX){parryFx(this,px);achEv('parry',this)};return 'p'}
 if(this.st==='atk'&&this.atk&&this.atk.counter&&this.t>this.atk.su&&this.t<=this.atk.su+this.atk.ac&&!a.throw){
  const CD=this.atk.ctr||CTR; // 反擊招式可以自訂反打內容（例如鏡的萬華鏡是多段）
  ctrFx(this);if(this.ms)this.ms[6]++;this.atk=Object.assign({key:'ctr'},CD);this.t=CD.su;this.hit=false;this.hc=0;this.hlt=CD.su;this.cl.push('ctr');this.dir=px>=this.x?1:-1;
  if(Math.abs(src.x-this.x)<140&&src.st!=='ko'&&src.st!=='down'&&src.getHit(this,this.atk,this.x)){this.hit=true;this.hc=1}
  G.hitstop=Math.max(G.hitstop,10);return true}
 if(a.throw&&(a.key==='th'||a.key==='th2')&&((this.st==='atk'&&this.atk&&(this.atk.key==='th'||this.atk.key==='th2'))||(this.buf&&(this.buf.m==='th'||this.buf.m==='th2')&&this.buf.t>=5))){
  const sg=this.x>=px?1:-1;this.vx=sg*7;src.vx=-sg*7;this.stun=14;src.stun=14;this.st='hit';src.st='hit';this.atk=null;src.atk=null;this.buf=null;src.buf=null;
  ring(this.x,this.y-70,'#fff');ring(this.x,this.y-70,'#7ec8ff');pp({x:this.x,y:this.y-130,vx:0,vy:-.6,l:50,m:50,txt:'TECH!',c:'#7ec8ff',text:1,big:1});sfx('block');G.hitstop=Math.max(G.hitstop,6);return true}
 if(this.st==='atk'&&this.atk&&((this.ch.armor&&(this.atk.key==='hp'||this.atk.key==='hk'))||this.atk.arm||this.parm)&&this.t<=this.atk.su&&!a.throw){this.hp=Math.max(1,this.hp-a.d*(this.ch.ar||.5));spark(this.x,this.y-80,'#ffd23d',8);ring(this.x,this.y-80,'#ffd23d');sfx('blkH',0,this.x);G.hitstop=Math.max(G.hitstop,4);return true}
 const sgn=this.x>=px?1:-1;
 // 上下段：中段（含跳躍攻擊）蹲著擋不住，下段站著擋不住
 const hi=a.ovh||(src.y<GY-2&&!a.mk),lo=a.low||a.key==='sweep',mis=this.st==='block'&&((hi&&this.bc)||(lo&&!this.bc));
 if(mis&&!NOFX)pp({x:this.x,y:this.y-150,vx:0,vy:-.6,l:45,m:45,txt:hi?'中段！':'下段！',c:hi?'#ffd23d':'#7ec8ff',text:1,big:1});
 if(!a.throw&&!mis&&this.st==='block'&&this.y>=GY&&this.dir*(px-this.x)>0){
  if(TUT&&this===p1)TUT.blk++;this.gd-=a.d*2.2*(a.gb?2:1);if(this.gd<=0){this.gd=60;this.stun=40;this.st='hit';this.vx=sgn*4;if(!NOFX){pp({x:this.x,y:this.y-150,vx:0,vy:-.6,l:50,m:50,txt:'防禦崩潰！',c:'#ff6b6b',text:1,big:1});P({ring:1,x:this.x,y:this.y-70,c:'#ff6b6b',l:18,rs:8,lw:7});sfx('gbrk',0,this.x)}G.hitstop=Math.max(G.hitstop,12);return true}if(a.drain)this.mt=Math.max(0,this.mt-a.drain);if(a.thru)passThru(src,this);
  if(a.gb){this.mt=Math.max(0,this.mt-10);if(!NOFX)pp({x:this.x,y:this.y-150,vx:0,vy:-.6,l:45,m:45,txt:'破防！',c:'#ff6b6b',text:1,big:1})}
  {const cp=Math.min(this.hp-1,a.d*(a.ex?.2:.1)*(a.chip||1));if(this.ms)this.ms[3]++;if(src.ms&&cp>0)src.ms[0]+=cp}this.hp=Math.max(1,this.hp-a.d*(a.ex?.2:.1)*(a.chip||1));this.stun=a.gb?28:9;this.vx=sgn*a.kb*.9*(this.ch.kbr||1);this.mt=Math.min(100,this.mt+3);
  spark(this.x+this.dir*24,this.y-85,'#7ec8ff',8);if(!NOFX){P({t:'sh',x:this.x+this.dir*26,y:this.y-70,dir:this.dir,c:'#7ec8ff',l:12,g:0,dr:1});guardFx(this,a)}sfx(a.d>12||a.ex?'blkH':'block',0,this.x);G.hitstop=Math.max(G.hitstop,3);return true}
 const ct=this.st==='atk'&&this.atk&&this.t<=this.atk.su&&!a.throw,pun=this.st==='atk'&&this.atk&&this.t>this.atk.su+this.atk.ac&&!a.throw,dm=a.d*Math.max(.4,1-.12*this.combo)*(ct?1.3:pun?1.2:1)*(src.pw>0?1.25:1)*(a.mk?(this.ch.pr||1):1)*(src.wk>0?.75:1)*(src.sm?.85:1)*(src.sdm||1)*(src.rv?1.1:1)*(a.fin&&src.pfd?src.pfd:1)*(G.mu&8?1.7:1)*(G.mu&32?.6:1)*(src.ch.rg&&src.hp<src.ch.hp*(src.hm||1)*.35?1.3:1),last=!a.hits||(src.hc||0)+1>=a.hits;if(pun&&!NOFX)pp({x:this.x,y:this.y-150,vx:0,vy:-.6,l:55,m:55,txt:'確反！',c:'#ff4d6d',text:1,big:1});if(ct){pp({x:this.x,y:this.y-150,vx:0,vy:-.6,l:55,m:55,txt:'COUNTER!',c:'#ff7a3d',text:1,big:1})}
 this.jh=0;this.rp=0;this.rpt=0;this.sr=0;this.srt=0;const fa=!src.hr&&!this.hr;this.hp-=dm; // 被打中：自己的奧義路線重算
 if(src.ms){const S=src.ms;S[0]+=dm;S[2]++;if(this.combo+1>S[1])S[1]=this.combo+1;if(last&&a.fin)S[5]++;else if(last&&(a.ex||a.type==='proj'||a.type==='strike'||/^(sp|asp|dsp)/.test(a.key||'')))S[4]++}src.hr=(src.hr|0)+1; // 整場數據
 if(fa&&!NOFX&&!a.fin)firstFx(src,this); // 先制：這回合第一次打中
if(src.pls&&src.hp>0)src.hp=Math.min(src.ch.hp*(src.hm||1),src.hp+dm*src.pls);if(this.pth&&src.hp>1)src.hp=Math.max(1,src.hp-dm*this.pth);if(G.mu&16&&src.hp>0)src.hp=Math.min(src.ch.hp*(src.hm||1),src.hp+dm*.35);this.cd+=dm;this.combo++;if(this.combo>=10&&!NOFX)achEv('combo',{src,n:this.combo});if(G.mode===3&&this===p2&&src===p1)trHit(a,this.combo);this.stun=Math.max(10,a.st-Math.min(8,Math.max(0,this.combo-4)*2))+(pun?4:0);this.st='hit';this.atk=null;this.flash=5;if(a.rev)this.x=Math.max(50,Math.min(W-50,2*px-this.x));this.vx=(this.x>=px?1:-1)*(a.mkb!==undefined&&!last?a.mkb:a.kb)*(this.ch.kbr||1);if(a.su&&a.kb>0&&(this.x<=42||this.x>=W-42))src.vx=-sgn*Math.min(7,a.kb*.7);
 if(a.psn){this.pz=Math.max(this.pz||0,a.psn);this.pzc=0}if(a.burn){this.pz=Math.max(this.pz||0,a.burn);this.pzc=1}
 if(a.wk)this.wk=Math.max(this.wk||0,a.wk);if(a.sl)this.sl=Math.max(this.sl||0,a.sl);if(a.drain)this.mt=Math.max(0,this.mt-a.drain);
 {const ls=(a.ls||0)+(src.ch.ls||0);if(ls)src.hp=Math.min(src.ch.hp*(src.hm||1),src.hp+dm*ls)}
 if(a.thru)passThru(src,this);
 if(last&&(a.launch||a.knock||a.throw)){this.vy=a.throw?-8:a.knock?-6:-10;this.kd=1;this.nt=a.throw||a.key==='sweep'||a.ex?1:0}
 else if(this.y<GY){this.vy=Math.min(this.vy,-3);this.kd=1}
 src.mt=Math.min(100,src.mt+dm*1.3*(src.ch.mg||1)*(src.smg||1)*(a.mg||1));this.mt=Math.min(100,this.mt+dm*.7);
 const big=a.d>12;
 spark(this.x,this.y-75,big?'#ffe14d':'#ffffff',big?18:11);hitFx(src,a,this);pp({x:this.x+rnd(-20,20),y:this.y-120,vx:0,vy:-1.1,l:38,m:38,txt:String(Math.round(dm)),c:big?'#ffe14d':'#fff',text:1});if(big||a.ex)ring(this.x,this.y-75,big?'#ffe14d':'#fff');
 G.hitstop=Math.max(G.hitstop,a.hits&&!last?3:a.ex?13:big?10:6);if(a.hs)G.hitstop=Math.max(G.hitstop,a.hits&&!last?Math.min(a.hs,6):a.hs); // 多段招式只有最後一段停頓長
 G.pz=Math.max(G.pz||0,a.ex?.07:big?.045:.02);G.shake=Math.max(G.shake,Math.min(10,a.d*.7));rumble(src,this,big||a.ex?1:.5); // 畫面震動、鏡頭推近、手把／手機震動（只影響畫面與觸感）
 hitSnd(src,a,this,big,ct||pun,last);
 if(this.hp<=0&&G.mode===3&&this===p2){this.hp=this.ch.hp}else if(this.hp<=0){this.hp=0;this.st='ko';this.kt=0;this.vy=-9;this.vx=sgn*6;this.stun=0;this.atk=null;this.kd=0}
 return true;
}}

