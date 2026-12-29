// ===== 電腦 AI（逐行移植自 src/js/14-input-ai.js 的 aiInput）=====
// 亂數用可重現的 Park–Miller 產生器（測試時原版也換成同一個，才能逐格比對）
let AISEED = 12345, CM_su = 0, CM_ac = 0, AIP = 'def';
function rand() { AISEED = (AISEED * 16807) % 2147483647; return (AISEED - 1) / 2147483646 }
function rndi(a, b) { return a + Math.floor(rand() * (b - a)) }
function lvv(lv, a, b, c) { if (lv == 0) return a; if (lv == 1) return b; return c }
function sgnf(x) { if (x > 0) return 1; if (x < 0) return -1; return 0 }
function actable(f) { return f.y >= GY && (f.st == 'idle' || f.st == 'walk' || (f.st == 'block' && f.stun == 0)) }
function aiClear(i) { i.l = 0; i.r = 0; i.u = 0; i.d = 0; i.dash = 0; i.lp = 0; i.hp = 0; i.lk = 0; i.hk = 0; i.sp = 0; i.th = 0 }
function dirIn(i, s) { if (s > 0) i.r = 1; else i.l = 1 }
// 路線招式的按鍵（原版 routeInput）：前＝朝向的方向
function routeIn(i, k, f) {
  if (k == 'lp' || k == 'jab' || k == 'upper' || k == 'blp') i.lp = 1;
  if (k == 'hp' || k == 'lunge' || k == 'dhp' || k == 'bhp') i.hp = 1;
  if (k == 'lk' || k == 'push' || k == 'dlk') i.lk = 1;
  if (k == 'hk' || k == 'spin' || k == 'flip' || k == 'sweep') i.hk = 1;
  if (k == 'jab' || k == 'lunge' || k == 'push' || k == 'spin') dirIn(i, f.dir);
  if (k == 'flip' || k == 'blp' || k == 'bhp') dirIn(i, -f.dir);
  if (k == 'upper' || k == 'dhp' || k == 'dlk' || k == 'sweep') i.d = 1;
}
// 等一下要按的鍵（原版 a.act）
function setAct(me, l, r, u, d, dash, lp, hp, lk, hk, sp, th) { me.aact = 1; me.aal = l; me.aar = r; me.aau = u; me.aad = d; me.aadash = dash; me.aalp = lp; me.aahp = hp; me.aalk = lk; me.aahk = hk; me.aasp = sp; me.aath = th }
function actDir(me, s, u, d, lp, hp, lk, hk, sp, th) { setAct(me, s < 0 ? 1 : 0, s > 0 ? 1 : 0, u, d, 0, lp, hp, lk, hk, sp, th) }
// 用第 4 組輸入當暫存（第 3 組是「沒有輸入」，K.O. 期間雙方都會讀它，不能弄髒）
function actRoute(me, k) { aiClear(4); routeIn(4, k, me); setAct(me, I_l[4], I_r[4], 0, I_d[4], 0, I_lp[4], I_hp[4], I_lk[4], I_hk[4], 0, 0) }
// 角色可用的反擊技（依序：←+重腳、必殺、←+必殺、↓+投技、超必殺）
function ctrMove(me) {
  let j = 1;
  while (j <= 5) { let b = (me.ch - 1) * 5 + j; if (CM_ok[b] && me.mt >= CM_cost[b] && me.y >= GY) { CM_su = CM_suL[b]; CM_ac = CM_acL[b]; return j } j++ }
  return 0;
}
function aiCtr(me, op, oa, i, R, lv, sg) {
  let k = ctrMove(me), left = oa.su - op.t;
  if (!k || left < CM_su || left > CM_su + CM_ac - 2) return 0;
  me.aidone = 1;
  if (R < lvv(lv, 0, .3, .55)) {
    if (k == 1) { dirIn(i, -sg); i.hk = 1 } else if (k == 2) i.sp = 1; else if (k == 3) { dirIn(i, -sg); i.sp = 1 } else if (k == 4) { i.d = 1; i.th = 1 } else { i.d = 1; i.sp = 1 }
    return 1;
  }
  return 0;
}
function aiInput(me, op, i) {
  aiClear(i);
  if (me.ch.boss) { bossInput(me, op, i); return }
  let lv = G_diff, dx = op.x - me.x, ad = Math.abs(dx), sg = dx > 0 ? 1 : -1;
  if (G_tag && G_phase == 'fight') { if (aiTag(me, i, ad, lv)) return }
  if (me.kd && me.y < GY) { if (!me.aitk) { me.aitk = 1; if (rand() < lvv(lv, .1, .4, .7)) { i.lp = 1; return } } } else me.aitk = 0;
  // 對手的連段奧義只差最後一招：困難／普通的電腦會趁機爆氣
  if (me.st == 'hit' && me.bu && !me.aibdr && !(G_hitstop > 0)) {
    if (!op.ch.boss && routeProg(op) >= RL - 1) { me.aibdr = 1; if (rand() < lvv(lv, 0, .35, .6)) { i.th = 1; i.sp = 1; return } }
  } else if (me.combo == 0) me.aibdr = 0;
  if (me.st == 'hit' && me.combo >= 3 && me.bu && !(G_hitstop > 0)) { if (!me.aibd) { me.aibd = 1; if (rand() < lvv(lv, 0, .4, .7)) { i.th = 1; i.sp = 1; return } } } else if (me.combo == 0) me.aibd = 0;
  // 學習對手習慣（會慢慢遺忘）
  if (G_frame % 10 == 0) { me.hjmp *= .985; me.hthr *= .985; me.hprj *= .985; me.hblk *= .985 }
  let oair = op.y < GY - 2 ? 1 : 0;
  if (oair && !me.aioa) { me.hjmp++; me.aijc++ }
  me.aioa = oair;
  if (op.atk && op.atkn != me.aiok) { me.aiok = op.atkn; me.aidone = 0; if (op.atk.throw) me.hthr++; if (op.atk.type == 'proj') me.hprj++ }
  if (op.st == 'block' && me.st == 'atk' && me.hit && me.t == me.atk.su + 1) me.hblk++;
  // 場景機關
  if (G_hz) { if (aiHazard(me, i, lv)) return }
  // 迅移取消
  if (me.st == 'atk' && me.atk && me.atkn != me.airca && me.mt >= 50 && lv) {
    let at = me.atk, rec = at.su + at.ac + at.rc - me.t;
    if (me.hit && op.st == 'hit' && me.t > at.su + at.ac && rec > 6 && (at.cn == 4 || at.cn == 0) && me.mt >= (lv > 1 ? 60 : 75)) { me.airca = me.atkn; if (rand() < lvv(lv, 0, .12, .3)) { i.lp = 1; i.hp = 1; i.lk = 1; me.ait = 3; me.aircn = 1; return } }
    else if (!me.hit && me.t > at.su + at.ac && rec >= 14 && ad < 130 && lv > 1) { me.airca = me.atkn; if (rand() < .3) { i.lp = 1; i.hp = 1; i.lk = 1; me.ait = 8; return } }
  }
  if (me.aircn && me.st == 'idle') { me.aircn = 0; if (ad < 110) { dirIn(i, sg); i.hp = 1; return } }
  // 精準招架：讀到對手出招快打到時往前按
  if (lv && me.y >= GY && (me.st == 'idle' || me.st == 'walk' || (me.st == 'block' && me.stun == 0)) && !me.aipfw) {
    let oa = op.atk;
    if (op.st == 'atk' && oa && op.atkn != me.aipa && !oa.throw && oa.type != 'proj' && oa.type != 'strike' && !op.hit) {
      let left = oa.su - op.t;
      if (left >= 1 && left <= 4 && ad < (oa.r ? oa.r : 80) + 50) { me.aipa = op.atkn; if (rand() < lvv(lv, 0, .15, .28)) { me.aipfw = 2; dirIn(i, sg); return } }
    }
    let j = 1;
    while (j <= P_x.length) {
      if (P_own[j] == op && P_id[j] != me.aipp && sgnf(me.x - P_x[j]) == sgnf(P_vx[j]) && Math.abs(P_x[j] - me.x) < 40 + Math.abs(P_vx[j]) * 3 && Math.abs(P_x[j] - me.x) > 10) {
        me.aipp = P_id[j];
        if (rand() < lvv(lv, 0, .12, .3)) { me.aipfw = 2; dirIn(i, sg); return }
      }
      j++;
    }
  }
  if (me.aipfw > 0) { me.aipfw--; return }
  // 即時反應（普通以上）：拆投、反擊技、確反揮空
  let free = me.y >= GY && (me.st == 'idle' || me.st == 'walk' || me.st == 'block');
  if (lv && free && op.atk && !me.aidone) {
    let oa = op.atk, R = rand() / (me.aipt == 'counter' ? 1.25 : 1);
    if (oa.throw && (oa.key == 'th' || oa.key == 'th2') && op.t <= oa.su && ad < 100) { me.aidone = 1; if (R < lvv(lv, 0, .35, .7)) { i.th = 1; return } }
    else if (!oa.throw && op.st == 'atk' && op.t < oa.su && ad < 140 && aiCtr(me, op, oa, i, R, lv, sg)) return;
    else if (op.st == 'atk' && !op.hit && !oa.air && op.t > oa.su + oa.ac && oa.su + oa.ac + oa.rc - op.t >= 10 && ad < 115) {
      me.aidone = 1;
      if (R < lvv(lv, 0, .4, .75)) { if (lv > 1 && me.mt >= 100) { i.d = 1; i.sp = 1 } else i.hp = 1; return }
    }
  }
  if (lv && free && oair && op.vy > -4 && op.y < GY - 40 && ad < 130 && me.aiaj != me.aijc) { me.aiaj = me.aijc; if (rand() < lvv(lv, 0, .45, .75) + Math.min(.2, me.hjmp * .02)) { i.d = 1; i.lp = 1; return } }
  let old = me.ait;
  me.ait--;
  if (old <= 0) aiDecide(me, op, lv, ad, sg);
  if (me.aiblk > 0) {
    me.aiblk--;
    let oa = op.atk, hi = op.y < GY - 2 || (oa && oa.ovh) ? 1 : 0;
    if (hi != me.aibw) dirIn(i, -sg); else i.d = 1;
  } else { if (me.aimv > 0) dirIn(i, sg); if (me.aimv < 0) dirIn(i, -sg) }
  if (me.aact) {
    if (me.aal) i.l = 1; if (me.aar) i.r = 1; if (me.aau) i.u = 1; if (me.aad) i.d = 1; if (me.aadash) i.dash = me.aadash;
    if (me.aalp) i.lp = 1; if (me.aahp) i.hp = 1; if (me.aalk) i.lk = 1; if (me.aahk) i.hk = 1; if (me.aasp) i.sp = 1; if (me.aath) i.th = 1;
    me.aact = 0;
  }
  if (i.u) me.aiuh = 12; else if (me.aiuh > 0) { me.aiuh--; i.u = 1 }
  // 超奧義連招：遠距離偶爾空放整套連招
  if (!me.ch.boss && !me.s3 && lv) {
    if (!me.aikata && ad > 260 && actable(me) && rand() < lvv(lv, 0, .004, .008)) { me.aikata = 1; me.aikn = 0 }
    if (me.aikata) {
      let n = me.sr;
      if (me.st == 'hit' || n < me.aikn) me.aikata = 0;
      else if (actable(me)) { let nx = sroute(me.ch, n + 1); me.aikn = n + 1; if (n >= SRL - 1) me.aikata = 0; if (nx == 'sp') i.sp = 1; else routeIn(i, nx, me); return }
      else return;
    }
  }
  // 極・奧義：奧義打出來且氣滿時，依難度按必殺升級
  if (me.st == 'atk' && me.atk && me.atk.fin == 1 && me.mt >= (me.pf2c ? me.pf2c : 100)) {
    if (me.aif2 != me.atkn) { me.aif2 = me.atkn; me.aif2go = rand() < lvv(lv, 0, .35, .75) ? 1 : 0 }
    if (me.aif2go) { i.sp = 1; return }
  }
  // 連段奧義：打中路線的前幾招後，依難度接下一招
  if (!me.fu && me.rp > 0 && me.rpt > 0 && Math.abs(op.x - me.x) < 130 && ((me.st == 'atk' && me.hit && me.t > me.atk.su) || actable(me))) {
    if (!me.ch.boss && me.rp < RL) {
      if (me.airqk != me.rps) { me.airqk = me.rps; me.airgo = rand() < lvv(lv, .1, .4, .75) ? 1 : 0 }
      if (me.airgo) { routeIn(i, routeKey(me.ch, me.rp + 1), me); return }
    }
  }
  if (me.st == 'atk' && me.hit && me.atk.cn && rand() < lvv(lv, 0, .1, .25)) {
    if (me.atk.cn == 4) { if (me.mt >= 100) { i.d = 1; i.sp = 1 } } else if (me.atk.cn == 1) i.hk = 1; else if (me.mt >= 50) i.sp = 1;
  }
}
// 重新決定行動（原版 a.t 歸零時的那一大段）
function aiDecide(me, op, lv, ad, sg) {
  me.ait = lvv(lv, 24, 14, 7) + rndi(0, 10); me.aimv = 0; me.aiblk = 0; me.aact = 0;
  let r = rand(), pj = me.ch.sptype == 'proj', P = me.aipt;
  if (P == 'rush') me.ait = Math.round(me.ait * .7);
  if (op.st == 'atk' && ad < 150 && r < Math.min(.95, lvv(lv, .25, .5, .78) * (P == 'counter' ? 1.25 : P == 'rush' ? .65 : 1))) { me.aiblk = 16; me.aibw = rand() < lvv(lv, .35, .12, 0) ? 1 : 0 }
  else if (P == 'rush' && ad >= 115 && r < .55) { me.aimv = 1; if (r < .3) setAct(me, 0, 0, 0, 0, sg, 0, 0, 0, 0, 0, 0) }
  else if (P == 'counter' && ad < 220 && op.st != 'atk' && r < .4) { me.aiblk = 12; me.aibw = rand() < lvv(lv, .35, .12, 0) ? 1 : 0 }
  else if (P == 'zone' && ad < 125 && r < .55) {
    let c = rndi(0, 4);
    if (c == 0) actDir(me, sg, 0, 0, 1, 0, 0, 0, 0, 0); else if (c == 1) actDir(me, sg, 0, 0, 0, 0, 0, 1, 0, 0); else if (c == 2) actDir(me, 0, 0, 1, 0, 0, 1, 0, 0, 0); else actDir(me, -sg, 0, 0, 0, 0, 0, 1, 0, 0);
  }
  else if (P == 'zone' && ad < 240 && r < .8) { me.aimv = -1; if (r < .18 && me.x > 110 && me.x < W - 110) setAct(me, 0, 0, 0, 0, -sg, 0, 0, 0, 0, 0, 0) }
  else if (P == 'zone' && me.mt >= 50 && r < .75) { if (pj) actDir(me, 0, 0, 0, 0, 0, 0, 0, 1, 0); else if (me.ch.sp2type != 0) actDir(me, sg, 0, 0, 0, 0, 0, 0, 1, 0); else actDir(me, sg, 0, 0, 0, 0, 0, 1, 0, 0) }
  else if (P == 'zone' && r < .6) me.aimv = 0;
  else if (P == 'grab' && ad < 95 && r < .5) { if (me.ch.spthrow && me.mt >= 50) actDir(me, 0, 0, 0, 0, 0, 0, 0, 1, 0); else if (me.ch.sp3throw && me.mt >= 50) actDir(me, -sg, 0, 0, 0, 0, 0, 0, 1, 0); else actDir(me, 0, 0, 0, 0, 0, 0, 0, 0, 1) }
  else if (P == 'grab' && ad >= 95 && r < .55) { me.aimv = 1; if (r < .18) setAct(me, 0, 0, 0, 0, sg, 0, 0, 0, 0, 0, 0) }
  else if (lv && op.st == 'block' && op.gd < 40 && ad < 120 && r < lvv(lv, 0, .45, .7)) {
    let c = rndi(0, 4);
    if (c == 0) actDir(me, 0, 0, 0, 0, 1, 0, 0, 0, 0); else if (c == 1) actDir(me, 0, 0, 0, 0, 0, 0, 1, 0, 0); else if (c == 2) actDir(me, sg, 0, 0, 0, 1, 0, 0, 0, 0); else actDir(me, sg, 0, 0, 0, 0, 0, 1, 0, 0);
  }
  else if (me.ch.sp2type == 'strike' && me.mt >= 50 && ad > 170 && ad < 300 && (op.y < GY - 30 || r < .12)) actDir(me, sg, 0, 0, 0, 0, 0, 0, 1, 0);
  else if (me.ch.exthrow && me.mt >= 100 && ad < 110 && r < .35) actDir(me, 0, 0, 1, 0, 0, 0, 0, 1, 0);
  else if (op.y < GY - 40 && ad < 125 && lv && r < .6) actDir(me, 0, 0, 1, 1, 0, 0, 0, 0, 0);
  else if (lv && me.hblk > 2 && ad < 90 && r < .3) actDir(me, 0, 0, 0, 0, 0, 0, 0, 0, 1);
  else if (lv > 1 && me.hthr > 2 && ad < 90 && r < .25) setAct(me, 0, 0, 0, 0, -sg, 0, 0, 0, 0, 0, 0);
  else if (ad > 220 && lv && me.hprj > 2 && r < .35) { me.aimv = 1; actDir(me, sg, 1, 0, 0, 0, 0, 0, 0, 0) }
  else if (ad > 220) {
    me.aimv = 1;
    if (me.mt >= 100 && pj && r < .3) actDir(me, 0, 0, 1, 0, 0, 0, 0, 1, 0);
    else if (me.mt >= 50 && pj && r < .4) actDir(me, 0, 0, 0, 0, 0, 0, 0, 1, 0);
    else if (r < .12) setAct(me, 0, 0, 0, 0, sg, 0, 0, 0, 0, 0, 0);
    else if (r < .18) actDir(me, 0, 1, 0, 0, 0, 0, 0, 0, 0);
  }
  else if (ad > 115) { me.aimv = 1; if (r < .14) setAct(me, 0, 0, 0, 0, sg, 0, 0, 0, 0, 0, 0); else if (r < .22) actDir(me, 0, 1, 0, 0, 0, 0, 0, 0, 0) }
  else if (ad < 100 && lv && r < .18 && !me.ch.boss && !me.fu) actRoute(me, routeKey(me.ch, 1));
  else if (r < .5 + .1 * lv) aiPick(me, op, sg);
  else if (r < .6) me.aimv = -1;
  else if (r < .75 && me.mt >= 50) actDir(me, 0, 0, 0, 0, 0, 0, 0, 1, 0);
}
// 近身隨機出招（原版 L[rnd(0,L.length)]）
function aiPick(me, op, sg) {
  if (op.st == 'block') { let c = rndi(0, 3); if (c < 2) actDir(me, 0, 0, 0, 0, 0, 0, 0, 0, 1); else actDir(me, 0, 0, 1, 0, 0, 0, 1, 0, 0); return }
  let n = 9 + (me.mt >= 50 ? 2 : 0) + (me.ch.mvth ? 3 : 0), c = rndi(0, n);
  if (c == 0) actDir(me, 0, 0, 0, 1, 0, 0, 0, 0, 0);
  else if (c == 1) actDir(me, 0, 0, 0, 0, 0, 1, 0, 0, 0);
  else if (c == 2) actDir(me, 0, 0, 0, 0, 1, 0, 0, 0, 0);
  else if (c == 3) actDir(me, 0, 0, 0, 0, 0, 0, 1, 0, 0);
  else if (c == 4) actDir(me, 0, 0, 1, 0, 0, 0, 1, 0, 0);
  else if (c == 5) actDir(me, sg, 0, 0, 0, 1, 0, 0, 0, 0);
  else if (c == 6) actDir(me, sg, 0, 0, 0, 0, 0, 1, 0, 0);
  else if (c == 7) actDir(me, sg, 0, 0, 1, 0, 0, 0, 0, 0);
  else if (c == 8) actDir(me, -sg, 0, 0, 0, 0, 0, 1, 0, 0);
  else if (me.mt >= 50 && c == 9) actDir(me, sg, 0, 0, 0, 0, 0, 0, 1, 0);
  else if (me.mt >= 50 && c == 10) actDir(me, -sg, 0, 0, 0, 0, 0, 0, 1, 0);
  else { let k = c - (me.mt >= 50 ? 11 : 9); if (k < 2) actDir(me, 0, 0, 0, 0, 0, 0, 0, 0, 1); else actDir(me, 0, 0, 0, 0, 0, 0, 0, 1, 0) }
}
// 角色預設性格（原版 CHPT；AIP＝'def' 角色預設、'rand' 隨機、或指定性格）
function aiPers(f) {
  if (AIP == 'rand') { let k = Math.floor(Math.random() * 4); if (k == 0) return 'rush'; if (k == 1) return 'counter'; if (k == 2) return 'zone'; return 'grab' }
  if (AIP == 'def') { if (f.ch.boss) return 'rush'; return CHPT[f.ch] }
  return AIP;
}
