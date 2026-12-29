// ===== 遊戲流程：回合、計時、飛行道具、推擠、輸入（移植自 src/js/15-game-loop.js、14-input-ai.js 的 dec）=====
let p1 = 1, p2 = 2, TR1 = 3, TR2 = 4;
let G_phase = 'menu', G_frame = 0, G_hitstop = 0, G_shake = 0, G_mt = 0, G_mm = 0, G_vs = 0, G_vm = 110, G_round = 1, G_time = 60, G_tf = 0, G_pt = 0, G_win = -1;
let G_mode = 0, G_si = 0, G_diff = 1, G_stage = 0, G_hz = 0, G_tag = 0, G_ft = 2, G_msg = '', G_wbk = 0, G_pause = 0;
let MU1 = 0, MU2 = 0, MU4 = 0, MU8 = 0, MU16 = 0, MU32 = 0, MU64 = 0;
let SEL1 = 1, SEL2 = 2, TEST = 0, TQi = 1;
let TQ = list([]);
// 按鍵前一幀的狀態（原版 pv1、pv2）
let V_lp = list([0, 0]), V_hp = list([0, 0]), V_lk = list([0, 0]), V_hk = list([0, 0]), V_sp = list([0, 0]), V_th = list([0, 0]), V_lx = list([0, 0]), V_rx = list([0, 0]), V_tt = list([0, 0]), V_ts = list([0, 0]);
// 飛行道具（原版 projs 陣列）：每個欄位一個清單，依加入順序
let PROJN = 0, P_ci = list([]), P_id = list([]), P_mv = list([]), P_strike = list([]), P_low = list([]), P_gr = list([]), P_x = list([]), P_y = list([]), P_vx = list([]), P_vy = list([]), P_own = list([]), P_big = list([]),
  P_ret = list([]), P_hm = list([]), P_wl = list([]), P_ph = list([]), P_a = list([]), P_life = list([]), P_wait = list([]), P_cool = list([]), P_rb = list([]), P_q = list([]);

function projAdd(mv, strike, low, gr, x, y, vx, vy, own, big, ret, hm, wl, ph, pa, life, wait, q) {
  PROJN++; P_id.push(PROJN); P_ci.push(0); P_mv.push(mv); P_strike.push(strike); P_low.push(low); P_gr.push(gr); P_x.push(x); P_y.push(y); P_vx.push(vx); P_vy.push(vy); P_own.push(own); P_big.push(big);
  P_ret.push(ret); P_hm.push(hm); P_wl.push(wl); P_ph.push(ph); P_a.push(pa); P_life.push(life); P_wait.push(wait); P_cool.push(0); P_rb.push(0); P_q.push(q);
}
function projDel(j) {
  P_ci.del(j); P_id.del(j); P_mv.del(j); P_strike.del(j); P_low.del(j); P_gr.del(j); P_x.del(j); P_y.del(j); P_vx.del(j); P_vy.del(j); P_own.del(j); P_big.del(j);
  P_ret.del(j); P_hm.del(j); P_wl.del(j); P_ph.del(j); P_a.del(j); P_life.del(j); P_wait.del(j); P_cool.del(j); P_rb.del(j); P_q.del(j);
}
function projClear() {
  P_ci.clear(); P_id.clear(); P_mv.clear(); P_strike.clear(); P_low.clear(); P_gr.clear(); P_x.clear(); P_y.clear(); P_vx.clear(); P_vy.clear(); P_own.clear(); P_big.clear();
  P_ret.clear(); P_hm.clear(); P_wl.clear(); P_ph.clear(); P_a.clear(); P_life.clear(); P_wait.clear(); P_cool.clear(); P_rb.clear(); P_q.clear();
}
function projFilter() { let j = P_x.length; while (j >= 1) { if (P_life[j] <= 0) projDel(j); j-- } }
function projNear(f) { let j = 1; while (j <= P_x.length) { if (P_own[j] != f && Math.abs(P_x[j] - f.x) < 150) return 1; j++ } return 0 }
function projSpawn(f, a) {
  let x = f.x + f.dir * (a.wl ? (a.dist ? a.dist : 70) : 50);
  let y = a.wl ? GY - 50 : f.y - (a.low ? 18 : a.vy ? 60 : f.t > a.su ? 96 : 72);
  projAdd(a, 0, a.low, a.gr, x, y, f.dir * a.spd, a.vy, f, a.big, a.ret, a.hm, a.wl, a.ph, a.pa, a.life ? a.life : (a.low ? 80 : 140), 0, 0);
  sfx('proj');
}
function lineQ(a, j) { if (j == 1) return a.line1; if (j == 2) return a.line2; if (j == 3) return a.line3; if (j == 4) return a.line4; return a.line5 }
function strikeOne(f, a, tx, w) { projAdd(a, 1, 0, 0, Math.max(30, Math.min(W - 30, tx)), GY - 60, 0, 0, f, 0, 0, 0, 0, 0, a.pa, w + 6, w, 0) }
function strikeSpawn(f, a, o) {
  if (a.tgt) strikeOne(f, a, o.x, 12);
  else if (a.multi) { strikeOne(f, a, o.x, 10); strikeOne(f, a, o.x - 110, 18); strikeOne(f, a, o.x + 110, 26) }
  else if (a.ln) { let j = 1; while (j <= a.ln) { strikeOne(f, a, f.x + f.dir * lineQ(a, j), 12 + (j - 1) * 8); j++ } }
  else strikeOne(f, a, f.x + f.dir * a.dist, 12);
  sfx('charge');
}
function projTick(p) {
  if (p.wait > 0) { p.wait--; p.life--; if (p.wait == 0) fxStrike(p); return }
  if (p.life <= 0) return;
  let own = p.own, ps = own.side ? 1 : 0;
  p.x += p.vx; p.y += p.vy;
  if (p.gr) p.vy += p.gr;
  p.life--;
  if (p.vy && p.y >= GY - 14) { p.life = 0; fxProjEnd(p) }
  if (p.ret && p.life == p.ret) { p.vx = -p.vx; p.rb = 1 }
  if (p.rb && Math.abs(p.x - own.x) < 28) p.life = 0;
  if (p.cool > 0) p.cool--;
  if (p.hm) { let tg = ps ? p1 : p2, dy = (tg.y - 70) - p.y; p.vy = Math.max(-2.5, Math.min(2.5, p.vy + (dy > 0 ? .12 : -.12))) }
  let tg = ps ? p1 : p2, r = p.big ? 28 : 14;
  if (p.strike) { V0 = p.x - 26; V1 = 0; V2 = p.x + 26; V3 = GY }
  else if (p.wl) { V0 = p.x - 16; V1 = GY - 110; V2 = p.x + 16; V3 = GY }
  else { V0 = p.x - r; V1 = p.y - r; V2 = p.x + r; V3 = p.y + r }
  if (p.life > 0 && !(p.cool > 0) && tg.st != 'ko') {
    hurtBox(tg);
    if (V0 < U2 && V2 > U0 && V1 < U3 && V3 > U1) {
      if (getHit(tg, own, p.a, p.strike ? own.x : p.x)) { if (p.ph > 1) { p.ph--; p.cool = 8 } else { p.life = 0; fxProjEnd(p) } }
    }
  }
  let q = 1;
  while (q <= P_x.length) {
    if (q != p && (q.own.side ? 1 : 0) != ps && !p.strike && !q.strike && Math.abs(q.x - p.x) < 24 && Math.abs(q.y - p.y) < 40 && p.life > 0 && q.life > 0) {
      if (!p.big && !p.wl) p.life = 0;
      if (!q.big && !q.wl) q.life = 0;
      fxClash(p.x, p.y);
    }
    q++;
  }
  if (p.x < -40 || p.x > W + 40) p.life = 0;
}

// ===== 輸入：I_欄位[1]＝P1、[2]＝P2、[3]＝空（原版 NI）
function decode(i, l, r, u, d, lp, hp, lk, hk, sp, th) {
  i.l = l; i.r = r; i.u = u; i.d = d; i.dash = 0;
  i.lp = lp && !V_lp[i] ? 1 : 0; V_lp[i] = lp;
  i.hp = hp && !V_hp[i] ? 1 : 0; V_hp[i] = hp;
  i.lk = lk && !V_lk[i] ? 1 : 0; V_lk[i] = lk;
  i.hk = hk && !V_hk[i] ? 1 : 0; V_hk[i] = hk;
  i.sp = sp && !V_sp[i] ? 1 : 0; V_sp[i] = sp;
  i.th = th && !V_th[i] ? 1 : 0; V_th[i] = th;
  if (l && !V_lx[i]) { if (G_frame - (V_tt[i] ? V_tt[i] : -99) < 14 && V_ts[i] == -1) i.dash = -1; V_tt[i] = G_frame; V_ts[i] = -1 }
  V_lx[i] = l;
  if (r && !V_rx[i]) { if (G_frame - (V_tt[i] ? V_tt[i] : -99) < 14 && V_ts[i] == 1) i.dash = 1; V_tt[i] = G_frame; V_ts[i] = 1 }
  V_rx[i] = r;
}
function pvClear() {
  let i = 1;
  while (i <= 2) { V_lp[i] = 0; V_hp[i] = 0; V_lk[i] = 0; V_hk[i] = 0; V_sp[i] = 0; V_th[i] = 0; V_lx[i] = 0; V_rx[i] = 0; V_tt[i] = 0; V_ts[i] = 0; i++ }
}
function keysP1(i) { decode(i, key('a') ? 1 : 0, key('d') ? 1 : 0, key('w') ? 1 : 0, key('s') ? 1 : 0, key('u') ? 1 : 0, key('i') ? 1 : 0, key('j') ? 1 : 0, key('k') ? 1 : 0, key('o') ? 1 : 0, key('l') ? 1 : 0) }
function keysP2(i) {
  decode(i, key('left arrow') ? 1 : 0, key('right arrow') ? 1 : 0, key('up arrow') ? 1 : 0, key('down arrow') ? 1 : 0,
    key('z') || key('4') ? 1 : 0, key('x') || key('5') ? 1 : 0, key('v') || key('1') ? 1 : 0, key('b') || key('2') ? 1 : 0, key('c') || key('6') ? 1 : 0, key('n') || key('3') ? 1 : 0);
}
// 測試：輸入從 TQ 清單讀（每步 2 組 × 11 個值，已經解碼好）
function testIn(i) {
  i.l = TQ[TQi]; i.r = TQ[TQi + 1]; i.u = TQ[TQi + 2]; i.d = TQ[TQi + 3]; i.dash = TQ[TQi + 4]; i.lp = TQ[TQi + 5]; i.hp = TQ[TQi + 6]; i.lk = TQ[TQi + 7]; i.hk = TQ[TQi + 8]; i.sp = TQ[TQi + 9]; i.th = TQ[TQi + 10];
  TQi += 11;
}
let I_on2 = 1;
function readInputs(hs) {
  I_on2 = 1;
  if (TEST) { testIn(1); if (G_mode == 1) { if (hs) I_on2 = 0; else aiInput(p2, p1, 2) } else testIn(2); return }
  if (RP_ON) { rpIn(); return }
  if (DEMO) aiInput(p1, p2, 1); else keysP1(1);
  if (G_mode == 1) { if (hs) I_on2 = 0; else aiInput(p2, p1, 2) }
  else if (G_mode == 2) keysP2(2);
  else dummyIn(1, 2);
  if (RP_REC) recPush();
}
// 頓幀中也記住按鍵（原版 step 的 bf）
function bufIn(f, i) {
  if (G_tag && i.th && (i.lk || i.hk)) return;
  if (rcIn(f, i)) f.rcq = 1;
  let m = pick(f, i, f.y >= GY ? 1 : 0);
  if (m != '') setBuf(f, m);
  if (i.u && !f.pu) f.jb = 8;
  f.pu = i.u;
  if (i.dash) { f.dbon = 1; f.dbd = i.dash; f.dbt = 8 }
}

function sideDown(k) {
  let f = k ? p2 : p1;
  if (f.st != 'ko') return 0;
  if (G_tag) { let r = k ? TR2 : TR1; if (r.hp > 0 && r.st != 'ko') return 0 }
  return 1;
}
function sideHP(k) { let f = k ? p2 : p1, r = k ? TR2 : TR1; return f.hp + (G_tag ? Math.max(0, r.hp) : 0) }

function startRound() {
  let pw = G_win;
  G_win = -1; G_wbk = 0;
  if (G_tag) tagRound();
  fReset(p1); fReset(p2);
  p1.rv = 0; p2.rv = 0;
  if (MU64 && G_round > 1 && pw >= 0) { let l = pw == 0 ? p2 : p1; l.mt = Math.max(l.mt, 50); l.rv = 1 }
  projClear(); fxClear();
  G_phase = 'intro'; G_pt = 100; G_time = MU32 ? 99 : 60; G_tf = 0; G_msg = join('ROUND ', G_round); G_mt = 100; G_mm = 100; sfx('round');
}
function endRound(why) {
  let ko1 = sideDown(0), ko2 = sideDown(1), w = 0;
  if (why == 'ko') { if (ko1 && !ko2) w = p2; else if (ko2 && !ko1) w = p1 }
  else { let a1 = sideHP(0), b1 = sideHP(1); w = a1 > b1 ? p1 : b1 > a1 ? p2 : 0 }
  G_win = w ? (w == p1 ? 0 : 1) : -1;
  if (w) w.wins++; else { p1.wins++; p2.wins++ }
  G_phase = 'ko'; G_pt = 140;
  if (why == 'ko') { if (w && w.hp >= w.ch.hp * w.hm) G_msg = 'PERFECT!'; else G_msg = 'K.O.!' } else G_msg = 'TIME UP';
  G_mt = 140; G_mm = 140;
  if (why == 'ko') { G_hitstop = 14; G_shake = 16; sfx('ko') }
  if (why == 'ko' && w) {
    let wa = w.atk;
    if (wa && wa.fin) { G_msg = wa.fin == 3 ? '超奧義 K.O.' : wa.fin == 2 ? '極・奧義 K.O.' : '奧義 K.O.'; G_hitstop = 36; fxFinKo(w) }
  }
}

function step() {
  if (G_phase == 'menu' || G_pause) return;
  if (G_vs > 0) { G_vs--; if (G_vs == 0) sfx('round'); return }
  G_si++;
  if (G_hitstop > 0) {
    G_hitstop--;
    if (G_phase == 'fight') { readInputs(1); bufIn(p1, 1); if (I_on2) bufIn(p2, 2) }
    return;
  }
  G_frame++; G_shake *= .88;
  if (G_mt > 0) G_mt--;
  if (G_phase == 'ko' && G_frame % 2 == 1) return;
  let s1 = 3, s2 = 3;
  if (G_phase == 'fight') {
    readInputs(0); s1 = 1; s2 = I_on2 ? 2 : 3;
    if (G_tag) { tagStep(s1, s2); s1 = TAG_S1; s2 = TAG_S2 }
    let mr = MU2 ? .35 : .03;
    p1.mt = Math.min(100, p1.mt + mr); p2.mt = Math.min(100, p2.mt + mr);
    if (MU4) { if (p1.hp > 1) p1.hp = Math.max(1, p1.hp - .035); if (p2.hp > 1) p2.hp = Math.max(1, p2.hp - .035) }
    if (G_mode == 3) { p1.mt = 100; if (p2.combo == 0 && p2.st == 'idle') { p2.hp = p2.ch.hp; p2.lag = p2.hp } }
  }
  fUpdate(p1, s1, p2); fUpdate(p2, s2, p1); resolveHits(); hzStep();
  if (G_mode == 3) trainTick();
  let dx = p2.x - p1.x;
  if (Math.abs(dx) < 44 && Math.abs(p1.y - p2.y) < 60 && p1.st != 'ko' && p2.st != 'ko' && p1.st != 'down' && p2.st != 'down') {
    let pu = (44 - Math.abs(dx)) / 2, s = dx >= 0 ? 1 : -1;
    p1.x -= s * pu; p2.x += s * pu;
    p1.x = Math.max(40, Math.min(W - 40, p1.x)); p2.x = Math.max(40, Math.min(W - 40, p2.x));
  }
  let j = 1;
  while (j <= P_x.length) { projTick(j); j++ }
  projFilter();
  if ((G_phase == 'ko' || G_phase == 'over') && G_win >= 0) {
    let w = G_win ? p2 : p1;
    if (w.y >= GY && (w.st == 'idle' || w.st == 'walk' || w.st == 'block')) { w.st = 'win'; w.kt = 0; w.vx = 0 }
  }
  fxStep();
  if (G_phase == 'intro') { G_pt--; if (G_pt <= 0) { G_phase = 'fight'; G_msg = 'FIGHT!'; G_mt = 50; G_mm = 50; sfx('fight') } }
  else if (G_phase == 'fight') {
    G_tf++;
    if (G_tf >= 60) { G_tf = 0; if (G_mode != 3) { G_time--; if (G_time <= 10 && G_time > 0) sfx('tick') } }
    if (sideDown(0) || sideDown(1)) endRound('ko'); else if (G_time <= 0) endRound('time');
  } else if (G_phase == 'ko') {
    G_pt--;
    if (G_pt <= 0) {
      if (p1.wins >= G_ft || p2.wins >= G_ft) { G_phase = 'over'; matchOver() }
      else { G_round++; startRound() }
    }
  }
}
// 開一場（原版 startGame）：選角、各種規則套用後開第一回合
function startGame(m) {
  G_mode = m; G_frame = 0; G_tag = 0; G_hitstop = 0; G_shake = 0; pvClear();
  fNew(p1, SEL1, 0); fNew(p2, SEL2, 1);
  applyRules(m);
  recStart(m);
  G_round = 1; G_si = 0; G_pause = 0;
  startRound();
  G_vs = m == 3 ? 0 : 110; G_vm = 110;
  if (G_vs) sfx('vs');
}
