// 特效清單：每個特效用原版的函式觸發（程式碼字串在原版頁面裡執行），錨點固定在 (W/2, 400)＝角色腳下
// 在 Scratch 裡從角色（或指定的點）播放，方向依 dir 左右翻轉
'use strict';
const MK = (v, li, x) => `const ${v}=new F(${li}<CH.length?CH[${li}]:BOSS,0);${v}.x=${x};${v}.y=400;${v}.dir=1;${v}.mt=0;`;
function list(D) {
  const L = [];
  const add = (name, code, ax = 480, ay = 400, max = 18, step = 3) => L.push({ name, code, ax, ay, max, step });
  for (let li = 0; li < D.CH.length; li++) {
    // 受擊：一般、重擊（攻擊者 li 決定屬性特效）
    for (const big of [0, 1]) add(`hit${li}_${big}`, MK('s', li, 420) + MK('v', 0, 480) + `v.side=1;const a={d:${big ? 14 : 8},key:'${big ? 'hk' : 'lp'}'};spark(v.x,v.y-75,${big ? "'#ffe14d'" : "'#ffffff'"},${big ? 18 : 11});hitFx(s,a,v);${big ? "ring(v.x,v.y-75,'#ffe14d')" : ''}`);
    // 連段奧義發動、飛行道具消失
    add(`fin${li}`, MK('f', li, 480) + `finFx(f)`, 480, 400, 24, 4);
    add(`pend${li}`, MK('f', li, 300) + `const p={x:480,y:328,vx:8,vy:0,own:f,k:'sp',big:0,life:0,a:{}};projEnd(p)`, 480, 328, 12, 3);
    if (D.CH[li].sp && D.CH[li].sp.type === 'strike' || D.CH[li].sp2 && D.CH[li].sp2.type === 'strike' || D.CH[li].ex && D.CH[li].ex.type === 'strike') add(`strk${li}`, MK('f', li, 300) + `const p={x:480,y:390,vx:0,vy:0,own:f,k:'sp',strike:1,wait:0,life:6,a:{}};strikeFx(p)`, 480, 450, 18, 3);
  }
  // 共用：防禦、招架、爆氣、受身、撞牆、回復、強化、心眼、迅移、落地、瞬移、超奧義突進、對消、K.O.、機關
  add('block', `spark(ax+24,ay-85,'#7ec8ff',8);P({t:'sh',x:ax+26,y:ay-70,dir:1,c:'#7ec8ff',l:12,g:0,dr:1})`);
  add('parry', MK('f', 0, 480) + `parryFx(f,f.x+40)`);
  add('burst', MK('f', 0, 480) + `f.ch=Object.assign({},f.ch,{col:'#ffffff'});burstFx(f)`, 480, 400, 24, 4);
  add('tech', MK('f', 0, 480) + `techFx(f)`);
  add('wall', MK('f', 0, 100) + `wallFx(f)`, 36, 400);
  add('heal', MK('f', 0, 480) + `healFx(f,10)`, 480, 400, 24, 4);
  add('buff', MK('f', 8, 480) + `buffFx(f)`, 480, 400, 24, 4);
  add('pfx', MK('f', 19, 480) + `pfxFx(f)`);
  add('rc', MK('f', 0, 480) + `f.ch=Object.assign({},f.ch,{col:'#7fe3ff'});rcFx(f)`);
  add('land', MK('f', 0, 480) + `f.y=GY;landFx(f)`, 480, 450, 12, 3);
  add('tele', `spark(ax,ay-60,'#e3ccff',14);ring(ax,ay-60,'#b46bff')`);
  add('suprush', MK('f', 0, 480) + `supRushFx(f)`);
  add('clash', `spark(ax,ay-70,'#fff',16);ring(ax,ay-70,'#fff')`);
  add('finko', MK('f', 0, 480) + `const o=new F(CH[1],1);o.x=560;o.y=400;p1=f;p2=o;finKoFx(f)`, 480, 400, 24, 4);
  for (const c of ['e3ccff', 'ffd23d', 'b9a8d8', '7ec8ff']) add('spk' + c, `spark(ax,ay,'#${c}',8,${c === 'b9a8d8' ? 1 : 0})`, 480, 400, 15, 3);
  for (const c of ['ffffff', 'e3ccff', 'ffd23d', 'ff6b6b', '7fe3ff', 'b9a8d8', 'b46bff']) add('rng' + c, `ring(ax,ay,'#${c}')`, 480, 400, 16, 4);
  add('lava', MK('f', 0, 480) + `emb(f.x,f.y-40,'#ff8a3a',16,6,18,4,2);spark(f.x,f.y-50,'#ffd27a',10)`);
  add('rail', MK('f', 0, 480) + `for(let i=0;i<5;i++)P({t:'zz',x:f.x,y:f.y-60,ang:rr_(0,6.28),len:rr_(20,40),c:i%2?'#ffe680':'#8fe8ff',l:10,g:0,dr:1});spark(f.x,f.y-60,'#fff3b0',10)`);
  add('rune', `P({ring:1,x:ax,y:ay-4,c:'#ffe9a0',l:24,rs:9,lw:6,flat:1});emb(ax,ay-30,'#fff3b0',20,5,24,4,2)`, 480, 400, 24, 4);
  add('crate', `const wx=ax;for(let i=0;i<14;i++)rok(wx,ay-30-Math.random()*90,(2+Math.random()*5),-3-Math.random()*6,i%2?'#8a5a32':'#c08a4e');smk(wx,ay-40,30,'#a08060',30)`, 480, 400, 24, 4);
  add('wake', `P({ring:1,x:ax,y:ay-100,c:'#ff5a1a',l:30,rs:12,lw:8})`, 480, 400, 30, 5);
  add('tagin', `ring(ax,ay-70,'#ffffff');emb(ax,ay-70,'#ffe14d',14,5,18,4,1)`);
  return L;
}
module.exports = { list };
