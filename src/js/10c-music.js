// ===== 背景音樂：每個場景一首（鼓、貝斯、和弦墊、琶音、主旋律） =====
// 提前 0.25 秒把音符排到 AudioContext 的時間軸上（不靠計時器準時），節拍穩定；只在開場與對戰中播放，暫停、選單時停止。
// 主旋律用固定種子從和弦音產生（每個場景一段 8 小節、問答兩句），永遠和伴奏和聲相合。只影響聲音，不影響遊戲。
const SC_MIN=[0,2,3,5,7,8,10],SC_DOR=[0,2,3,5,7,9,10],SC_PHR=[0,1,3,5,7,8,10],SC_LYD=[0,2,4,6,7,9,11],SC_PEN=[0,3,5,7,10];
// k／s／h＝大鼓、小鼓、鈸（x 一般、o 開鈸、t 太鼓）；b＝貝斯（r 根音、o 高八度、f 五度）；ch＝每小節和弦（音階級數）；rh／rh2＝旋律節奏（前句／後句）
const SONGS=[
 {n:'夜城',bpm:118,key:57,sc:SC_MIN,ch:[0,5,2,6],k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.',b:'r.ro.rr.r.ro.rro',bw:'sawtooth',bc:760,pad:'sawtooth',arp:'square',lw:'square',lc:3400,rh:'x..x..x...x.x...',rh2:'x.x.x..x..x.....',seed:11},
 {n:'黃昏港',bpm:102,key:50,sc:SC_DOR,ch:[0,3,0,4],k:'x.....x...x.....',s:'....x.......x..x',h:'xxxxxxxxxxxxxxxx',b:'r..or..r.or..r.o',bw:'square',bc:620,pad:'triangle',arp:null,lw:'triangle',lc:2600,rh:'..x.x...x..x.x..',rh2:'x...x.x...x.....',seed:23},
 {n:'極光雪原',bpm:92,key:52,sc:SC_MIN,ch:[0,5,3,4],k:'x.........x.....',s:'........x.......',h:'....x.......x...',b:'r.......f.......',bw:'triangle',bc:900,pad:'sine',arp:'sine',lw:'sine',lc:6000,rh:'x...x...x.x.....',rh2:'x.......x...x...',seed:37,bell:1},
 {n:'火山口',bpm:150,key:49,sc:SC_PHR,ch:[0,0,1,6],k:'x.x...x.x.x...x.',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',b:'rrrrrrrrrrrrrrro',bw:'sawtooth',bc:480,pad:null,arp:null,lw:'sawtooth',lc:2200,rh:'x...x...x..x.x..',rh2:'x.x.x.x...x.x...',seed:41},
 {n:'竹林道場',bpm:106,key:50,sc:SC_PEN,ch:[0,3,1,0],k:'t..t....t..t....',s:'........x.......',h:'..x...x...x...x.',b:'r...r...f...r...',bw:'triangle',bc:800,pad:null,arp:null,lw:'triangle',lc:5000,rh:'x.x...x.x.x.....',rh2:'x...x.x.x...x...',seed:53,pluck:1},
 {n:'地下鐵月台',bpm:128,key:53,sc:SC_MIN,ch:[0,0,5,6],k:'x...x...x...x...',s:'....x.......x...',h:'o.x.o.x.o.x.o.x.',b:'rorororororororo',bw:'square',bc:560,pad:null,arp:'square',lw:'sawtooth',lc:2800,rh:'x.......x.x.....',rh2:'x...x...x...x.x.',seed:67},
 {n:'天空神殿',bpm:112,key:55,sc:SC_LYD,ch:[0,1,4,0],k:'x.......x.......',s:'....x.......x...',h:'..x...x...x...x.',b:'r...f...o...f...',bw:'triangle',bc:1000,pad:'triangle',arp:'triangle',lw:'triangle',lc:4800,rh:'x..x..x.x...x...',rh2:'x.x.x...x.x.x...',seed:79,bell:1}];
const mtof=m=>440*Math.pow(2,(m-69)/12);
// 音階級數（可超過一個八度）→ 半音
const degSemi=(sc,d)=>{const n=sc.length,o=Math.floor(d/n);return o*12+sc[((d%n)+n)%n]};
// 主旋律：每個節奏點從當前和弦的和弦音裡上下走（偶爾跳一格），後句最後落在根音；回傳每格 {d 級數, l 長度} 或 null
function mkMelody(S){let s=S.seed*7919;const r=()=>(s=(s*16807)%2147483647)/2147483647,N=S.ch.length,out=[];let ci=3;
 for(let rep=0;rep<2;rep++)for(let b=0;b<N;b++){const tpl=b%2?S.rh2:S.rh;for(let st=0;st<16;st++){if(tpl[st]!=='x'){out.push(null);continue}
  ci+=r()<.5?1:-1;if(r()<.3)ci+=r()<.5?1:-1;ci=Math.max(1,Math.min(7,ci));const last=rep===1&&b===N-1&&!tpl.slice(st+1).includes('x');
  out.push({d:S.ch[b]+(last?7:[0,2,4][ci%3]+Math.floor(ci/3)*(S.sc.length)),l:1})}}
 for(let i=0;i<out.length;i++)if(out[i]){let j=i+1;while(j<out.length&&!out[j]&&j-i<6)j++;out[i].l=j-i}
 return out}
SONGS.forEach(S=>S.mel=mkMelody(S));
// 樂器
function mOsc(t,f,d,type,v,o){const os=AC.createOscillator(),g=AC.createGain();os.type=type;os.frequency.setValueAtTime(f,t);if(o&&o.det)os.detune.setValueAtTime(o.det,t);
 let n=os;if(o&&o.cut){const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(o.cut,t);if(o.env)fl.frequency.exponentialRampToValueAtTime(Math.max(80,o.cut*.22),t+d);fl.Q.value=o.q||.7;os.connect(fl);n=fl}
 n.connect(g);g.connect(BUS.mus);const at=o&&o.at||.006;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+at);
 if(o&&o.sus)g.gain.setValueAtTime(v,t+Math.max(at,d-o.sus));g.gain.exponentialRampToValueAtTime(.0001,t+d);os.start(t);os.stop(t+d+.03)}
function mNoise(t,d,v,type,fc,q){if(!NB){NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const a=NB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;f.type=type;f.frequency.setValueAtTime(fc,t);if(q)f.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(BUS.mus);s.start(t,Math.random()*1.5,d+.02)}
function mKick(t,v,taiko){const os=AC.createOscillator(),g=AC.createGain();os.type='sine';os.frequency.setValueAtTime(taiko?120:150,t);os.frequency.exponentialRampToValueAtTime(taiko?55:42,t+(taiko?.2:.12));g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+(taiko?.35:.2));os.connect(g);g.connect(BUS.mus);os.start(t);os.stop(t+.4);if(taiko)mNoise(t,.08,v*.3,'lowpass',600)}
function mStep(S,i,t,spb,fast){const s=i&15,N=S.ch.length,bar=(i>>4)%N,cd=S.ch[bar],chord=[0,2,4].map(k=>degSemi(S.sc,cd+k));
 if(S.k[s]==='x')mKick(t,.34);else if(S.k[s]==='t')mKick(t,.4,1);
 if(S.s[s]==='x'){mNoise(t,.13,.16,'bandpass',1800,.8);mOsc(t,185,.07,'triangle',.07)}
 const h=fast&&S.h[s]==='.'&&s%2===0?'x':S.h[s];if(h==='x')mNoise(t,.03,S.h==='xxxxxxxxxxxxxxxx'?.025:.04,'highpass',7500);else if(h==='o')mNoise(t,.12,.035,'highpass',6500);
 const bc=S.b[s];if(bc!=='.'){const m=S.key-12+chord[0]+(bc==='o'?12:bc==='f'?7:0);mOsc(t,mtof(m),spb*1.7,S.bw,.085,{cut:S.bc,env:1,q:4})}
 if(s===0&&S.pad)for(const c of chord)for(const dt of[-7,7])mOsc(t,mtof(S.key+c),spb*15.5,S.pad,.011,{cut:1500,det:dt,at:.25,sus:.4});
 if(S.arp&&s%2===0){const c=chord[(s>>1)%3]+((s>>3)%2?12:0);mOsc(t,mtof(S.key+12+c+(fast?12:0)),spb*(S.bell?3:1.4),S.arp,S.bell?.02:.012,{cut:S.bell?8000:3200})}
 const M=S.mel[i%S.mel.length];if(M){const m=S.key+12+degSemi(S.sc,M.d),d=spb*M.l*(S.pluck?.7:.92);mOsc(t,mtof(m),d,S.lw,S.bell?.05:S.lw==='sawtooth'?.03:.04,{cut:S.lc,env:S.pluck?1:0,sus:S.pluck?0:.05});if(S.bell)mOsc(t,mtof(m+19),d*.6,'sine',.012)}}
// 排程器：每 60ms 把接下來 0.25 秒內的十六分音符排好；換場景或落後太多（分頁切走）就從頭對齊
const MQ={t:0,i:0,st:-1};
function musicTick(){if(mute||NOFX||G.pause||!(G.phase==='intro'||G.phase==='fight')){MQ.st=-1;return}
 try{ac();const S=SONGS[G.stage]||SONGS[0],fast=G.phase==='fight'&&G.time<=10&&G.mode!==3,spb=60/(S.bpm*(fast?1.08:1))/4,now=AC.currentTime;
  if(MQ.st!==G.stage||MQ.t<now-.15){MQ.st=G.stage;MQ.t=now+.06;MQ.i=0}
  while(MQ.t<now+.25){mStep(S,MQ.i,MQ.t,spb,fast);MQ.t+=spb;MQ.i++}}catch(e){}}
setInterval(musicTick,60);
