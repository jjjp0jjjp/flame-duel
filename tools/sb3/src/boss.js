// ===== 頭目戰：焰帝（移植自 src/js/41-boss.js 的判定部分）=====
let BOSS_ON = 0, BOSS_PH = 1;
function bossInput(me, op, i) {
  let dx = op.x - me.x, ad = Math.abs(dx), sg = dx > 0 ? 1 : -1, ph2 = me.hp < me.ch.hp * me.hm * .5;
  if (ph2 && BOSS_ON && BOSS_PH == 1) { BOSS_PH = 2; me.pw = 1000000000; me.sspd = 1.25; me.parm = 1; fxBossWake(me); G_shake = Math.max(G_shake, 14); sfx('ko') }
  // 極・焰帝滅世：第二階段，普通攻擊打中玩家的瞬間接出（每場一次）
  if (ph2 && !me.bf && me.st == 'atk' && me.atk && !me.atk.fin && me.hit && me.t > me.atk.su && op.st == 'hit' && ad < 170) { me.bf = 1; finLock(me, op); start(me, 'bfin', 1); fxFin(me, 2); return }
  // 防禦：對手出招時決定一次要不要擋
  let oa = op.atk;
  if (op.st == 'atk' && oa && op.atkn != me.aiba) { me.aiba = op.atkn; me.aibk = rand() < (ph2 ? .6 : .45) && ad < (oa.r ? oa.r : 80) + 120 ? (oa.su + oa.ac + 4) : 0; me.aiblo = oa.low ? 1 : 0 }
  if (me.aibk > 0 && (me.st == 'idle' || me.st == 'walk' || me.st == 'block')) { me.aibk--; dirIn(i, -sg); if (me.aiblo) i.d = 1; return }
  if (me.st != 'idle' && me.st != 'walk') return;
  if (me.aicd > 0) { me.aicd--; if (ad > 150) dirIn(i, sg); else if (ad < 90) dirIn(i, -sg); return }
  let R = rand(), c0 = ph2 ? 16 : 26, c1 = ph2 ? 30 : 46;
  me.aicd = c0 + Math.floor(rand() * (c1 - c0));
  if (ph2 && R < .16) { me.mt = 100; i.d = 1; i.sp = 1; return }
  if (op.y < GY - 40 && ad < 180) { i.hp = 1; return }
  if (ad < 170) { let k = Math.floor(R * 5); if (k == 0) i.lp = 1; else if (k == 1) i.hp = 1; else if (k == 2) i.lk = 1; else if (k == 3) i.hk = 1; else i.th = 1; return }
  if (ad < 420) { if (R < .35) { dirIn(i, -sg); i.sp = 1 } else if (R < .7) { dirIn(i, sg); i.sp = 1 } else i.sp = 1; return }
  if (R < .6) { i.sp = 1; return }
  dirIn(i, sg); me.aicd = 8;
}
