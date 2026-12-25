// ===== 音效引擎：預先合成的分層音效（只影響聲音，不影響遊戲） =====
// 每個音效由幾層疊成：瞬態（打中那一下的「啪」）、肉體低頻（音高往下掉的「咚」）、碎裂噪音、屬性尾音（火、雷、冰、金屬、刀…）。
// 第一次需要時用純 JS 合成成 AudioBuffer（每個 3 種變化），之後只播放緩衝：連段時不會一直建立一堆振盪器與濾波器。
// 播放時音高隨機 ±3.5% 避免機械感、依畫面位置分左右聲道、重擊送進短混響、重擊時背景音樂短暫壓低；總線加壓縮器，打擊大聲也不破音。
//
// 一層（L）的參數：
//  o  波形 sin／tri／sq／saw（沒有 o 是白噪音）；f0→f1 音高以時間常數 ft 從 f0 滑到 f1
//  f  濾波 lp／bp／hp；c0→c1 截止頻率以時間常數 ct 滑動；q 共振
//  a  起音秒數；d 衰減時間常數；bell 改用鐘形包絡（揮空的「咻」，數字越大越尖）
//  at 延遲開始；len 長度；v 音量；dr 失真（tanh）；sp 稀疏脈衝機率（劈啪聲、碎石聲）
// 整個音效：len 長度、g 播放音量、send 混響量、gap 同一音效最短間隔（秒）
const SXK=(f,v,d,at)=>({f:'hp',c0:f,d:d||.006,v,at,len:.04}); // 瞬態「喀」
const SX={
 // ---- 命中：輕／中／重／超必殺
 hL:{len:.17,g:.62,L:[SXK(2600,.7),{f:'bp',c0:1900,c1:850,ct:.03,q:1.2,d:.03,v:.9,len:.1},{o:'sin',f0:230,f1:92,ft:.03,d:.05,v:1,dr:1.6,len:.15}]},
 hM:{len:.27,g:.74,send:.08,L:[SXK(2300,.8,.008),{f:'bp',c0:1500,c1:600,ct:.05,q:1,d:.05,v:1,len:.15},{o:'sin',f0:180,f1:68,ft:.045,d:.085,v:1.15,dr:2,len:.24},{f:'bp',c0:3300,q:2,d:.02,v:.45,at:.003,len:.06,dr:2}]},
 hH:{len:.6,g:.92,send:.22,L:[SXK(1800,1,.012),{f:'bp',c0:1150,c1:330,ct:.08,q:.9,d:.09,v:1,len:.28},{o:'sin',f0:145,f1:46,ft:.06,d:.16,v:1.35,dr:2.6,len:.45},{o:'tri',f0:330,f1:120,ft:.03,d:.05,v:.5,dr:2,len:.13},{f:'bp',c0:2700,q:1.5,d:.035,v:.55,at:.003,dr:3,len:.1},{o:'sin',f0:54,f1:40,ft:.2,a:.015,d:.24,v:.5,len:.55}]},
 hX:{len:.95,g:1,send:.45,L:[SXK(1600,1,.016),{f:'bp',c0:1000,c1:280,ct:.1,q:.9,d:.11,v:1,len:.32},{o:'sin',f0:125,f1:36,ft:.1,d:.3,v:1.4,dr:3,len:.8},{f:'lp',c0:2600,c1:90,ct:.15,d:.3,v:1,len:.9},{f:'bp',c0:2500,q:1.4,d:.05,v:.6,at:.004,dr:3,len:.14},{o:'tri',f0:280,f1:90,ft:.05,d:.08,v:.45,dr:2,len:.2}]},
 kS:{len:.1,g:.5,L:[{f:'hp',c0:3200,d:.004,v:.8,len:.02},{f:'bp',c0:2500,c1:1100,ct:.03,q:1.4,d:.035,v:1,len:.09}]}, // 腳：多一層皮肉拍擊聲
 ctr:{len:.42,g:.28,send:.3,L:[{o:'sin',f0:1320,d:.2,v:.6},{o:'sin',f0:1980,d:.13,v:.35},{o:'sin',f0:2640,d:.08,v:.22},{o:'tri',f0:660,d:.09,v:.3}]}, // 反擊／確反的「叮」
 slam:{len:.65,g:.95,send:.25,L:[{o:'sin',f0:120,f1:40,ft:.07,d:.18,v:1.4,dr:3,len:.55},{f:'lp',c0:1600,c1:160,ct:.08,d:.12,v:1,len:.35},{f:'bp',c0:2300,q:1.6,d:.04,v:.6,dr:3,len:.1},{f:'bp',c0:420,q:.8,d:.2,v:.5,at:.01,len:.5},{o:'sin',f0:85,f1:48,ft:.05,d:.06,v:.55,at:.12,len:.18}]}, // 投技摔地
 // ---- 防禦、招架、受身、撞牆、破防
 blk:{len:.15,g:.5,gap:.04,L:[{f:'hp',c0:4200,d:.005,v:.8,len:.02},{f:'bp',c0:1650,q:3,d:.025,v:1,len:.08},{o:'sin',f0:1900,d:.04,v:.35},{o:'sin',f0:2870,d:.03,v:.2},{o:'sin',f0:270,f1:180,ft:.02,d:.03,v:.5,len:.08}]},
 blkH:{len:.28,g:.66,send:.1,L:[{f:'hp',c0:3600,d:.007,v:.9,len:.03},{f:'bp',c0:1100,q:2.5,d:.05,v:1,len:.15},{o:'sin',f0:1500,d:.07,v:.35},{o:'sin',f0:2310,d:.05,v:.22},{o:'sin',f0:190,f1:110,ft:.03,d:.07,v:.7,dr:1.5,len:.2}]},
 parry:{len:.6,g:.46,send:.35,L:[{f:'hp',c0:5200,d:.01,v:.8,len:.03},{o:'sin',f0:2093,d:.26,v:.5},{o:'sin',f0:3136,d:.18,v:.36},{o:'sin',f0:4186,d:.12,v:.26},{o:'sin',f0:5274,d:.08,v:.15},{f:'bp',c0:6000,c1:2500,ct:.1,q:2,d:.12,v:.25}]},
 tech:{len:.18,g:.3,L:[{f:'bp',c0:700,c1:2600,ct:.05,q:1.5,bell:2,v:1,len:.14},{f:'hp',c0:4000,d:.006,v:.4,len:.02}]},
 wall:{len:.4,g:.72,send:.2,L:[{o:'sin',f0:125,f1:50,ft:.05,d:.1,v:1.1,dr:2,len:.32},{f:'lp',c0:1500,c1:200,ct:.06,d:.1,v:.9,len:.3},{f:'bp',c0:2500,q:2,d:.03,v:.5,len:.08},{f:'bp',c0:1400,q:.8,sp:.15,d:.08,v:.6,at:.02,len:.2}]},
 gbrk:{len:.8,g:.8,send:.4,L:[{f:'hp',c0:2500,d:.02,v:1,len:.06},{o:'sin',f0:2600,d:.15,v:.3,at:.01},{o:'sin',f0:3700,d:.12,v:.25,at:.03},{o:'sin',f0:4900,d:.1,v:.2,at:.055},{f:'bp',c0:3500,q:1,sp:.08,d:.2,v:.8,len:.4},{o:'sin',f0:110,f1:40,ft:.08,d:.2,v:1.2,dr:2.5,len:.6}]},
 // ---- 揮空：輕、重、刀
 wL:{len:.13,g:.26,gap:.05,L:[{f:'bp',c0:750,c1:3200,ct:.05,q:1.6,bell:2,v:1}]},
 wH:{len:.24,g:.36,gap:.06,L:[{f:'bp',c0:420,c1:2000,ct:.1,q:1.3,bell:1.6,v:1},{f:'lp',c0:520,bell:1.4,v:.5}]},
 wB:{len:.2,g:.32,gap:.05,L:[{f:'bp',c0:1500,c1:5200,ct:.06,q:2,bell:2.2,v:1},{o:'sin',f0:3300,a:.05,d:.05,v:.1,len:.16}]},
 // ---- 移動
 jump:{len:.12,g:.2,gap:.08,L:[{f:'bp',c0:500,c1:1500,ct:.05,q:1.2,bell:1.5,v:.7},{o:'sin',f0:190,f1:120,ft:.02,d:.025,v:.35,len:.06}]},
 land:{len:.15,g:.34,gap:.06,L:[{o:'sin',f0:115,f1:55,ft:.03,d:.045,v:1,dr:1.6,len:.13},{f:'lp',c0:750,d:.04,v:.6,len:.12}]},
 dash:{len:.16,g:.28,gap:.08,L:[{f:'bp',c0:3500,q:2,d:.02,v:.7,len:.05},{f:'bp',c0:600,c1:2400,ct:.06,q:1.4,bell:1.6,v:.8,len:.15}]},
 fall:{len:.42,g:.74,send:.15,L:[{o:'sin',f0:98,f1:42,ft:.05,d:.12,v:1.2,dr:2,len:.34},{f:'lp',c0:900,c1:200,ct:.06,d:.1,v:.9,len:.3},{f:'bp',c0:320,q:.8,d:.15,v:.4,len:.4},{o:'sin',f0:82,f1:46,ft:.04,d:.05,v:.5,at:.11,len:.15},{f:'lp',c0:600,d:.04,v:.4,at:.11,len:.1}]}, // 倒地：身體落地＋彈一下
 // ---- 系統
 cancel:{len:.12,g:.3,L:[{o:'sin',f0:600,f1:1900,ft:.025,d:.05,v:.5},{f:'hp',c0:6000,d:.02,v:.3,len:.05}]},
 sup:{len:.6,g:.66,send:.5,L:[{f:'bp',c0:300,c1:3200,ct:.15,q:1.2,bell:1.2,v:.9},{o:'tri',f0:110,f1:220,ft:.15,a:.02,d:.3,v:.5},{o:'sin',f0:55,a:.01,d:.35,v:.7,dr:1.5},{o:'sin',f0:1760,a:.2,d:.2,v:.12,at:.15,len:.4}]}, // 超必殺發動
 clash:{len:.3,g:.5,send:.2,L:[{f:'hp',c0:2500,d:.03,v:.8,len:.08},{o:'sin',f0:900,d:.06,v:.4},{o:'sin',f0:1370,d:.05,v:.3},{f:'lp',c0:800,d:.1,v:.8,len:.25}]},
 burst:{len:.7,g:.8,send:.4,L:[{f:'lp',c0:3200,c1:180,ct:.2,d:.3,v:1},{o:'sin',f0:72,a:.01,d:.3,v:1,dr:2},{f:'bp',c0:900,c1:3000,ct:.1,q:1,bell:1.2,v:.6,len:.35}]},
 first:{len:.32,g:.3,send:.25,L:[{o:'sin',f0:880,d:.07,v:.6,len:.1},{o:'sin',f0:1320,d:.14,v:.7,at:.07},{o:'tri',f0:660,d:.08,v:.3,at:.07}]}, // 先制
 hb:{len:.42,g:.42,gap:.3,L:[{o:'sin',f0:62,f1:44,ft:.04,d:.07,v:1,dr:1.4,len:.16},{o:'sin',f0:58,f1:42,ft:.04,d:.09,v:.75,dr:1.3,at:.17,len:.2}]}, // 低血量心跳
 gong:{len:1.6,g:.5,send:.5,L:[{o:'sin',f0:120,f1:55,ft:.06,d:.12,v:1,dr:2,len:.4},{f:'lp',c0:900,d:.06,v:.6,len:.2},{o:'sin',f0:220,d:.7,v:.4,a:.005},{o:'sin',f0:331,d:.55,v:.3,a:.005},{o:'sin',f0:497,d:.4,v:.22,a:.005},{o:'sin',f0:703,d:.3,v:.14,a:.005}]}, // 回合開始：太鼓＋鑼
 ko:{len:1.7,g:1,send:.6,gap:.3,L:[{f:'hp',c0:2000,d:.02,v:1,len:.06},{o:'sin',f0:95,f1:30,ft:.2,d:.5,v:1.4,dr:3,len:1.5},{f:'lp',c0:1800,c1:60,ct:.3,d:.6,v:1,len:1.6},{f:'bp',c0:1100,c1:300,ct:.1,q:.9,d:.12,v:.8,len:.4},{o:'tri',f0:220,f1:55,ft:.4,a:.02,d:.5,v:.25,len:1.2}]},
 // ---- 屬性尾音（必殺技命中時疊上，刀、棍、爪等武器的普通技也小聲疊上）
 e_fire:{len:.45,g:.42,L:[{f:'lp',c0:1300,c1:400,ct:.2,bell:.8,v:.7},{f:'bp',c0:3000,q:1.2,sp:.03,d:.22,v:1}]},
 e_zap:{len:.3,g:.4,L:[{o:'sq',f0:160,f1:85,ft:.08,d:.1,v:.5,dr:2},{f:'bp',c0:4200,q:1,sp:.3,d:.1,v:.7},{o:'saw',f0:2400,f1:900,ft:.04,d:.04,v:.15}]},
 e_ice:{len:.4,g:.38,send:.2,L:[{f:'hp',c0:6000,d:.04,v:.5,len:.1},{f:'bp',c0:2600,q:2,d:.03,v:.5,len:.08},{o:'sin',f0:2830,d:.07,v:.3},{o:'sin',f0:3950,d:.06,v:.26,at:.03},{o:'sin',f0:5210,d:.06,v:.22,at:.06},{o:'sin',f0:4420,d:.05,v:.2,at:.1},{o:'sin',f0:6150,d:.05,v:.15,at:.14}]},
 e_metal:{len:.5,g:.34,send:.3,L:[{f:'hp',c0:3000,d:.006,v:.6,len:.02},{o:'sin',f0:520,d:.25,v:.5},{o:'sin',f0:1340,d:.18,v:.4},{o:'sin',f0:2210,d:.12,v:.3},{o:'sin',f0:3170,d:.08,v:.2}]},
 e_rock:{len:.4,g:.48,L:[{f:'bp',c0:900,q:.8,sp:.25,d:.12,v:1},{f:'lp',c0:420,d:.18,v:.6},{o:'sin',f0:72,d:.14,v:.6,dr:1.5}]},
 e_wind:{len:.38,g:.34,L:[{f:'bp',c0:600,c1:2300,ct:.12,q:2,bell:1.4,v:1,len:.3},{f:'bp',c0:1500,c1:850,ct:.1,q:2.5,bell:1.4,v:.6,at:.06,len:.3}]},
 e_shadow:{len:.45,g:.44,send:.3,L:[{o:'sin',f0:72,f1:48,ft:.15,a:.04,d:.2,v:.6},{f:'lp',c0:520,a:.05,d:.2,v:.5},{o:'tri',f0:230,f1:110,ft:.12,a:.03,d:.14,v:.3},{o:'sin',f0:233,f1:116,ft:.12,a:.03,d:.14,v:.22}]},
 e_poison:{len:.4,g:.3,L:[{f:'hp',c0:3600,a:.02,d:.18,v:.6},{f:'bp',c0:800,q:4,sp:.04,d:.25,v:1}]},
 e_blade:{len:.45,g:.4,send:.25,L:[{f:'bp',c0:4600,q:2,d:.05,v:.8,len:.1},{o:'sin',f0:3520,d:.2,v:.3},{o:'sin',f0:5280,d:.12,v:.2},{o:'sin',f0:2349,d:.15,v:.15}]},
 e_wood:{len:.12,g:.4,L:[{o:'tri',f0:620,f1:430,ft:.01,d:.03,v:.8},{o:'sin',f0:1160,d:.02,v:.4},{f:'bp',c0:1250,q:3,d:.02,v:.6,len:.05}]},
 e_glass:{len:.55,g:.34,send:.4,L:[{o:'sin',f0:1760,d:.3,v:.4},{o:'sin',f0:2637,d:.2,v:.3},{o:'sin',f0:3520,d:.15,v:.2},{f:'hp',c0:5000,d:.03,v:.4,len:.06},{o:'sin',f0:4699,d:.06,v:.15,at:.05}]}
};
// 合成一個音效（純數學，不需要 AudioContext；測試也用這個檢查音量與長度）
function sxMake(D,seed,sr){
 const N=Math.ceil(D.len*sr),out=new Float32Array(N);let s=(seed*2654435761>>>0)||7;
 const r1=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296};
 for(const L of D.L){
  const st=Math.round((L.at||0)*sr);if(st>=N)continue;const n=Math.min(N-st,Math.ceil((L.len||D.len)*sr));
  const pv=1+(r1()-.5)*.08,f0=(L.f0||0)*pv,f1=(L.f1!=null?L.f1:(L.f0||0))*pv,v=L.v*(1+(r1()-.5)*.2),k=1/(L.q||.707);
  const ia=L.a?1/(L.a*sr):0,ed=Math.exp(-1/((L.d||1e9)*sr)),pd=Math.exp(-1/((L.ft||1)*sr)),cd=Math.exp(-16/((L.ct||1)*sr)),c0=(L.c0||1000)*(1+(r1()-.5)*.1),c1=L.c1!=null?L.c1:c0;
  let ph=L.o==='sin'?0:r1(),pe=1,ce=1,e=1,ic1=0,ic2=0,a1=0,a2=0,a3=0;
  for(let i=0;i<n;i++){
   let x;
   if(L.o){const f=f1+(f0-f1)*pe;pe*=pd;ph+=f/sr;ph-=Math.floor(ph);x=L.o==='sin'?Math.sin(ph*6.283185):L.o==='tri'?1-4*Math.abs(ph-.5):L.o==='sq'?(ph<.5?.8:-.8):2*ph-1}
   else{x=r1()*2-1;if(L.sp)x=r1()<L.sp?x*3:0}
   if(L.f){if((i&15)===0){const c=c1+(c0-c1)*ce;ce*=cd;const g=Math.tan(Math.PI*Math.min(c,sr*.45)/sr);a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2}
    const v3=x-ic2,v1=a1*ic1+a2*v3,v2=ic2+a2*ic1+a3*v3;ic1=2*v1-ic1;ic2=2*v2-ic2;x=L.f==='lp'?v2:L.f==='bp'?v1*k:x-k*v1-v2}
   if(L.dr)x=Math.tanh(x*L.dr);
   let env;if(L.bell)env=Math.pow(Math.sin(Math.PI*i/n),L.bell);else if(ia&&i*ia<1)env=i*ia;else{env=e;e*=ed}
   out[st+i]+=x*env*v}
 }
 let pk=0;for(let i=0;i<N;i++){const a=Math.abs(out[i]);if(a>pk)pk=a}
 const m=pk>0?.9/pk:0,fo=Math.min(N,Math.round(sr*.008));for(let i=0;i<N;i++)out[i]*=m*(i>=N-fo?(N-i)/fo:1);
 return out}
const SXB={},SXT={};let SXV=0,REVIN=null,SXW=0;
const sxHash=n=>{let h=5381;for(let i=0;i<n.length;i++)h=(h*33+n.charCodeAt(i))>>>0;return h};
function sxBuf(n,i){const k=n+i;let b=SXB[k];if(b)return b;const sr=AC.sampleRate,d=sxMake(SX[n],sxHash(n)+i*977,sr);b=AC.createBuffer(1,d.length,sr);b.getChannelData(0).set(d);SXB[k]=b;return b}
// 建立總線壓縮器與混響（AudioContext 第一次建立時呼叫），之後在空檔時間慢慢把所有音效合成好
function sxInit(){
 try{const C=AC.createDynamicsCompressor();C.threshold.value=-8;C.knee.value=6;C.ratio.value=4;C.attack.value=.004;C.release.value=.12;BUS.all.connect(C);C.connect(AC.destination)}catch(e){BUS.all.connect(AC.destination)}
 try{const sr=AC.sampleRate,n=Math.round(sr*1.3),ir=AC.createBuffer(2,n,sr);for(let c=0;c<2;c++){const a=ir.getChannelData(c);let lp=0;for(let i=0;i<n;i++){const t=i/n;lp+=(Math.random()*2-1-lp)*(.55-.45*t);a[i]=lp*Math.pow(1-t,2.4)*(i<sr*.01?i/(sr*.01):1)}}
  const R=AC.createConvolver();R.buffer=ir;REVIN=AC.createGain();REVIN.gain.value=.55;REVIN.connect(R);R.connect(BUS.sfx)}catch(e){REVIN=null}
 if(!SXW){SXW=1;const L=[];for(const n in SX)for(let i=0;i<3;i++)L.push([n,i]);let j=0;const tick=()=>{const t0=performance.now();while(j<L.length&&performance.now()-t0<4){sxBuf(L[j][0],L[j][1]);j++}if(j<L.length)setTimeout(tick,25)};setTimeout(tick,150)}}
// 播放：o.x 畫面位置（左右聲道）、o.r 音高倍率、o.v 音量倍率、o.send 額外混響
function sxPlay(n,o){if(mute||NOFX||!SX[n])return;try{ac();const D=SX[n],now=AC.currentTime;o=o||{};
 if(SXT[n]!==undefined&&now-SXT[n]<(D.gap||.022))return;if(SXV>=24)return;SXT[n]=now;
 const s=AC.createBufferSource(),g=AC.createGain();s.buffer=sxBuf(n,(Math.random()*3)|0);s.playbackRate.value=(o.r||1)*(1+(Math.random()-.5)*.07);g.gain.value=D.g*(o.v==null?1:o.v);s.connect(g);let out=g;
 if(o.x!=null&&AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=Math.max(-.75,Math.min(.75,(o.x/W-.5)*1.4));g.connect(p);out=p}
 out.connect(BUS.sfx);const sd=(D.send||0)+(o.send||0);if(sd>0&&REVIN){const r=AC.createGain();r.gain.value=sd;out.connect(r);r.connect(REVIN)}
 SXV++;s.onended=()=>{SXV--;try{s.disconnect();g.disconnect();out.disconnect()}catch(e){}};s.start(now)}catch(e){}}
// 重擊時背景音樂短暫壓低（側鏈閃避），讓打擊聲更突出
function duck(a,hold){if(!BUS||mute||NOFX)return;try{const g=BUS.mus.gain,t=AC.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(VOL.mus*(1-a),t+.015);g.setTargetAtTime(VOL.mus,t+.015+hold,.18)}catch(e){}}
// 角色屬性（依角色編號）：必殺技命中時疊上的尾音；SXWP＝武器角色，普通技也小聲疊上
const SXEL=['fire','metal','shadow','zap','rock','ice','wind','wood',null,'poison','wind','metal','blade','shadow','blade','blade','rock','fire','wind','glass','fire'],SXWP={7:1,12:1,14:1};
function hitSnd(src,a,v,big,ct,last){if(mute||NOFX)return;
 const li=chi(src.ch),x=v.x,k=a.key||'',sp=a.type==='proj'||a.type==='strike'||a.fin||/^(sp|asp|ex|sup|ctr|dsp)/.test(k);
 if(a.throw){sxPlay('slam',{x});duck(.45,.15);return}
 const multi=a.hits&&!last,tier=a.ex||a.fin?'hX':big?'hH':a.d>=8?'hM':'hL';
 sxPlay(multi?'hL':tier,{x,r:1+Math.min(v.combo,12)*.012,v:multi?.75:1});
 if(!multi&&/k|sweep|spin|flip|push|dive/.test(k))sxPlay('kS',{x,v:tier==='hL'?.55:.75});
 const el=SXEL[li];if(el&&(sp||SXWP[li]))sxPlay('e_'+el,{x,v:a.ex||a.fin?1:sp?.85:.45});
 if(ct)sxPlay('ctr',{x});
 if(tier==='hX')duck(.6,.25);else if(tier==='hH'&&!multi)duck(.38,.08)}
function whiffSnd(f,m){const h=/hp|hk|lunge|spin|upper|sweep|th/.test(m);sxPlay(chi(f.ch)===12?'wB':h?'wH':'wL',{x:f.x,v:h?1:.9})}
