// ===== 訓練模式與新手教學（移植自 src/js/40-features.js 的 dummyIn、trainTick、trHit、demoIn、tutStart…）=====
// 訓練按鍵：1 木樁行為　2 錄製／停止　3 連段挑戰　4 奧義示範　5 判定框　6 重置位置　0 回選單
let TR_DM = 0, TR_REC = 0, TR_PI = 0, TR_RA = 0, TR_RB = 0, TR_TR = -1, TR_OK = 0, TR_OKT = 0, TR_LA = '', TR_DEMO = 0, TR_DD = 0, TR_HB = 0;
let RB_l = list([]), RB_r = list([]), RB_u = list([]), RB_d = list([]), RB_dash = list([]), RB_lp = list([]), RB_hp = list([]), RB_lk = list([]), RB_hk = list([]), RB_sp = list([]), RB_th = list([]);
let TR_SEQ = list([]), TUT_H = list([]);
let TUT_ON = 0, TUT_I = 0, TUT_C = 0, TUT_BLK = 0, TUT_DONE = 0;
let FD_on = 0, FD_a = 0, FD_su = 0, FD_ac = 0, FD_rc = 0, FD_res = '', FD_adv = -999, FD_t1 = 0, FD_t2 = 0, FD_kd = 0;
function rbClear() { RB_l.clear(); RB_r.clear(); RB_u.clear(); RB_d.clear(); RB_dash.clear(); RB_lp.clear(); RB_hp.clear(); RB_lk.clear(); RB_hk.clear(); RB_sp.clear(); RB_th.clear() }
function rbPush(i) { RB_l.push(i.l); RB_r.push(i.r); RB_u.push(i.u); RB_d.push(i.d); RB_dash.push(i.dash); RB_lp.push(i.lp); RB_hp.push(i.hp); RB_lk.push(i.lk); RB_hk.push(i.hk); RB_sp.push(i.sp); RB_th.push(i.th) }
function inCopy(ia, ib) { ib.l = ia.l; ib.r = ia.r; ib.u = ia.u; ib.d = ia.d; ib.dash = ia.dash; ib.lp = ia.lp; ib.hp = ia.hp; ib.lk = ia.lk; ib.hk = ia.hk; ib.sp = ia.sp; ib.th = ia.th }
// 木樁（P2）的輸入；錄製中 P1 的按鍵改去控制木樁；奧義示範時 P1 自動打
function dummyIn(ia, ib) {
  aiClear(ib);
  if (TR_REC) { if (RB_l.length < 900) rbPush(ia); else trRec(); inCopy(ia, ib); aiClear(ia); return }
  if (TR_DEMO) { demoIn(ia); return }
  let to = p1.x > p2.x ? 1 : -1;
  if (TUT_ON && TUT_I == 7) { if (Math.abs(p1.x - p2.x) > 85) dirIn(ib, to); else if (p2.st != 'atk' && p2.st != 'hit' && G_frame % 45 == 0) ib.hp = 1; return }
  let m = TR_DM;
  if (m == 1) ib.d = 1;
  else if (m == 2) { if (p1.atk && p1.atkn != TR_RA) { TR_RA = p1.atkn; TR_RB = Math.random() < .5 ? 1 : 0 } if (!p1.atk) TR_RA = 0; if (TR_RB && p1.atk) ib.d = 1 }
  else if (m == 3) { if (p2.y >= GY && G_frame % 45 == 0) ib.u = 1 }
  else if (m == 4) { ib.d = 1; if (p2.stun == 1 || (p2.st == 'down' && p2.dt == 6)) ib.lp = 1 }
  else if (m == 5 && RB_l.length) {
    let k = TR_PI % RB_l.length + 1; TR_PI++;
    ib.l = RB_l[k]; ib.r = RB_r[k]; ib.u = RB_u[k]; ib.d = RB_d[k]; ib.dash = RB_dash[k]; ib.lp = RB_lp[k]; ib.hp = RB_hp[k]; ib.lk = RB_lk[k]; ib.hk = RB_hk[k]; ib.sp = RB_sp[k]; ib.th = RB_th[k];
  }
}
// 奧義示範：走近、照路線出招、奧義途中按必殺升級極・奧義；對手起身後結束，最多 10 秒
function demoIn(i) {
  aiClear(i); TR_DEMO++;
  if (p1.ch.boss || TR_DEMO > 600) { TR_DEMO = 0; TR_DD = 0; return }
  if (p1.atk && p1.atk.key == 'fin') { i.sp = 1; return }
  if (p1.atk && p1.atk.key == 'fin2') { TR_DD = 1; return }
  if (TR_DD) { if (actable(p1) && p2.st == 'idle') { TR_DEMO = 0; TR_DD = 0 } return }
  if (!actable(p1)) return;
  if (Math.abs(p2.x - p1.x) > 62) { dirIn(i, p1.dir); return }
  routeIn(i, routeKey(p1.ch, Math.min(p1.rp, RL - 1) + 1), p1);
}
function demoStart() { if (TR_REC || p1.ch.boss) return; trReset(); TR_TR = -1; TR_DEMO = 1; TR_DD = 0; p1.mt = 100 }
function trRec() { if (TR_REC) { TR_REC = 0; if (RB_l.length) { TR_DM = 5; TR_PI = 0 } } else { TR_REC = 1; rbClear(); trReset() } }
function trReset() { fReset(p1); fReset(p2); projClear(); FD_on = 0; CAMZ = 1; CAMX = W / 2 }
function trialCount() { return TRI_N[p1.ch] }
function trialNext() { TR_TR++; if (TR_TR >= trialCount()) TR_TR = -1; TR_SEQ.clear(); TR_OK = 0; if (TR_TR >= 0) trReset() }
// 打中木樁：連段挑戰的進度、教學的打中紀錄（多段招式只算一次）
function trHit(a, combo, n) {
  let k = a.mk ? a.mk : a.key, id = join(a, '#', n);
  if (id == TR_LA && combo > 1) return;
  TR_LA = id;
  if (TUT_ON) TUT_H.push(k);
  if (TR_TR < 0 || TR_OK) return;
  if (combo == 1) TR_SEQ.clear();
  TR_SEQ.push(k);
  let b = TRI_S[(p1.ch - 1) * 8 + TR_TR + 1], len = TRI_L[(p1.ch - 1) * 8 + TR_TR + 1];
  if (TR_SEQ.length == len) { let j = 1, ok = 1; while (j <= len) { if (TR_SEQ[j] != TRI_K[b + j - 1]) ok = 0; j++ } if (ok) { TR_OK = 1; TR_OKT = 90; sfx('round') } }
}
function trialProg() {
  if (TR_OK) return TRI_L[(p1.ch - 1) * 8 + TR_TR + 1];
  let b = TRI_S[(p1.ch - 1) * 8 + TR_TR + 1], k = 0;
  while (k < TR_SEQ.length && TR_SEQ[k + 1] == TRI_K[b + k]) k++;
  return k;
}
function trainTick() {
  if (p2.combo == 0 && p1.st != 'atk') { p1.fu = 0; p1.fn = 0; if (p2.st != 'down') p1.s3 = 0 }
  if (G_phase != 'fight') return;
  if (TUT_ON) tutTick();
  // 招式幀數與優劣（原版 FD）
  let a = p1.atk;
  if (a && p1.st == 'atk' && (!FD_on || FD_a != p1.atkn)) { FD_on = 1; FD_a = p1.atkn; FD_su = a.su + 1; FD_ac = a.ac; FD_rc = a.rc; FD_res = ''; FD_adv = -999; FD_t1 = 0; FD_t2 = 0; FD_kd = 0 }
  if (!FD_on) return;
  if (FD_res == '' && p1.hit) FD_res = p2.st == 'hit' ? 'hit' : p2.st == 'block' ? 'blk' : 'touch';
  if (FD_res != '' && FD_adv == -999 && !FD_kd) {
    if (p2.kd || p2.st == 'down' || (p2.y < GY - 4 && FD_res == 'hit')) { FD_kd = 1; return }
    if (!FD_t1 && actable(p1)) FD_t1 = G_frame;
    if (!FD_t2 && actable(p2)) FD_t2 = G_frame;
    if (FD_t1 && FD_t2) FD_adv = FD_t2 - FD_t1;
  }
}
// 訓練與教學的按鍵（遊戲中、模式 3）
function trainKeys() {
  if (kp('0')) { toMenu(); return }
  if (TUT_ON) return;
  if (kp('1')) TR_DM = (TR_DM + 1) % (RB_l.length ? 6 : 5);
  if (kp('2')) trRec();
  if (kp('3')) trialNext();
  if (kp('4')) demoStart();
  if (kp('5')) TR_HB = 1 - TR_HB;
  if (kp('6')) trReset();
}
// 訓練畫面上的文字
function trainHud() {
  if (TUT_ON) {
    if (TUT_I >= 10) { ui('tutdone', 0, 66, 50); return }
    ui(join('tutn', TUT_I), 0, 80, 50);
    if (TUT_I == 9) ui(join('tutr', p1.ch - 1), 0, 62, 50); else ui(join('tut', TUT_I), 0, 62, 50);
    return;
  }
  ui('trhelp', 0, -170, 45);
  ui(TR_REC ? 'rec' : join('dm', TR_DM), -150, -150, 45);
  if (TR_TR >= 0) {
    ui(join('trn', TR_TR), 0, 80, 50); ui(join('tri', p1.ch - 1, '_', TR_TR), 0, 62, 50);
    if (TR_OK) { ui('trok', 0, 44, 50); TR_OKT--; if (TR_OKT <= 0) trialNext() }
    else { let n = trialProg(); if (n > 0) ui(join('fd', n), 60, 80, 100) }
  }
  if (FD_on) {
    ui('fdsu', 40, -130, 100); ui(join('fd', Math.min(60, FD_su)), 66, -130, 100);
    ui('fdac', 100, -130, 100); ui(join('fd', Math.min(60, FD_ac)), 126, -130, 100);
    ui('fdrc', 160, -130, 100); ui(join('fd', Math.min(60, FD_rc)), 186, -130, 100);
    if (FD_res != '') {
      ui(FD_res == 'blk' ? 'frm_blk' : 'frm_hit', 50, -112, 50);
      if (FD_kd) ui('frm_kd', 110, -112, 50); else if (FD_adv != -999) { ui('fdadv', 100, -112, 100); ui(join('fd', Math.max(-30, Math.min(60, FD_adv))), 130, -112, 100) }
    }
  }
}
// ---- 新手教學（10 步）
function tutStart() {
  TR_DM = 0; TR_TR = -1; TR_REC = 0; TUT_ON = 1; TUT_I = 0; TUT_C = 0; TUT_BLK = 0; TUT_DONE = 0; TUT_H.clear();
  MENU = 0; SEL2 = SEL1 == 2 ? 1 : 2; startGame(3); G_vs = 0;
}
function tutHitAfter(a, b) { let j = TUT_H.length; while (j >= 1) { if (TUT_H[j] == b) return j > 1 && TUT_H[j - 1] == a; j-- } return 0 }
function tutTick() {
  if (TUT_I >= 10) { TUT_DONE--; if (TUT_DONE <= 0) toMenu(); return }
  let ok = 0, i = TUT_I, k = p1.atk ? p1.atk.key : '';
  if (i == 0) { if (p1.st == 'walk') { TUT_C++; ok = TUT_C > 40 } }
  else if (i == 1) ok = p1.y < GY - 25;
  else if (i == 2) ok = p1.st == 'dash';
  else if (i == 3) ok = TUT_H.includes('lp');
  else if (i == 4) ok = TUT_H.includes('hk');
  else if (i == 5) ok = k == 'sp' || k == 'sp2' || k == 'sp3' || k == 'asp' || k == 'sp4';
  else if (i == 6) ok = p2.combo >= 2 && tutHitAfter('lp', 'hp');
  else if (i == 7) ok = TUT_BLK >= 3;
  else if (i == 8) ok = k == 'ex';
  else ok = k == 'fin';
  if (ok) { TUT_I++; TUT_C = 0; TUT_H.clear(); sfx('round'); if (TUT_I >= 10) TUT_DONE = 180 }
}
