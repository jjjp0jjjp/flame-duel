// ===== 模式：街機、生存、隊伍戰、爬塔、每日挑戰、頭目、2 對 2 換人戰（移植自 35-modes、40-features、39d-tower、39-mutators、41-boss、42-tag）=====
let ARC_D1 = '', ARC_D2 = '', ARC_ON = 0, ARC_I = 0, ARC_ME = 0, ARC_CONT = 0, ARC_RES = '', ARC_DONE = 0, ARC_D0 = 0, ARC_G0 = 0;
let ARC_L = list([]);
let SURV_ON = 0, SURV_ME = 0, SURV_N = 0, SURV_HP = -1, SURV_D0 = 0, SURV_LAST = -1, SURV_RES = '', SURV_DONE = 0;
let TEAM_ON = 0, TEAM_IA = 1, TEAM_IB = 1, TEAM_HA = -1, TEAM_HB = -1, TEAM_MODE = 1, TEAM_RES = '', TEAM_DONE = 0;
let TOWER_ON = 0, TOWER_ME = 0, TOWER_FL = 1, TOWER_HP = -1, TOWER_LAST = -1, TOWER_RES = '', TOWER_DONE = 0, TOWER_D0 = 0, TOWER_G0 = 0, TOWER_STY = 0;
let TOWER_P = list([]), PK_C = list([]);
let DAILY_ON = 0, DAILY_RES = '', BOSS_RES = '';
function arcSty() { if (ARC_I == ARC_L.length) return 0; return Math.random() < .5 ? 1 : 0 }
function regen(f, r) { return Math.min(f.ch.hp * f.hm, f.hp + f.ch.hp * r) }
function chainStart(c0, c1, m, hp0, hp1) {
  SEL1 = c0; SEL2 = c1; startGame(m); G_ft = 1;
  if (hp0 >= 0) { p1.hp = hp0; p1.lag = hp0 }
  if (hp1 >= 0) { p2.hp = hp1; p2.lag = hp1 }
}
// ---- 街機：隨機 4 位對手，最後是強化版的自己（體力 ×1.3、困難）
function arcStart() {
  ARC_L.clear();
  let i = 1;
  while (i <= 20) { if (i != SEL1) ARC_L.insert(Math.floor(Math.random() * (ARC_L.length + 1)) + 1, i); i++ }
  while (ARC_L.length > 4) ARC_L.del(ARC_L.length);
  ARC_L.push(SEL1);
  ARC_ON = 1; ARC_I = 1; ARC_ME = SEL1; ARC_CONT = 0; ARC_D0 = G_diff; ARC_G0 = G_stage; ARC_DONE = 0;
  arcFight();
}
function arcFight() {
  let boss = ARC_I == ARC_L.length;
  SEL1 = ARC_ME; SEL2 = ARC_L[ARC_I]; G_diff = boss ? 2 : Math.min(2, ARC_D0 + (ARC_I >= 3 ? 1 : 0)); G_stage = ARC_I % 7; G_ft = 2;
  startGame(1);
  if (boss) { p2.hm = p2.hm * 1.3; fReset(p2) }
  ARC_RES = ''; G_vs = 200; G_vm = 200;
  ARC_D1 = boss ? 'dlgb0' : join('dlg', ARC_ME - 1, '_0'); ARC_D2 = boss ? 'dlgb1' : join('dlg', SEL2 - 1, '_1');
}
function arcNext() {
  if (ARC_DONE) { toMenu(); return }
  if (ARC_RES == 'win') { ARC_I++; if (ARC_I > ARC_L.length) { ARC_DONE = 1; G_msg = '街機模式 通關！'; G_mt = 1000000000; G_mm = G_mt; sfx('round'); return } }
  else ARC_CONT++;
  arcFight();
}
// ---- 生存：無限連戰，勝場回復 25% 體力，每 3 勝難度提高
function survStart() { SURV_ON = 1; SURV_ME = SEL1; SURV_N = 0; SURV_HP = -1; SURV_D0 = G_diff; SURV_LAST = -1; SURV_DONE = 0; survFight() }
function survFight() {
  let c = SURV_LAST;
  while (c == SURV_LAST) c = Math.floor(Math.random() * 20) + 1;
  SURV_LAST = c; G_diff = Math.min(2, SURV_D0 + Math.floor(SURV_N / 3)); G_stage = Math.floor(Math.random() * 7);
  chainStart(SURV_ME, c, 1, SURV_HP, -1); SURV_RES = '';
}
function survNext() {
  if (SURV_DONE) { toMenu(); return }
  if (SURV_RES == 'a') { SURV_N++; SURV_HP = regen(p1, .25); survFight(); return }
  SURV_DONE = 1; G_msg = join('生存 ', Math.min(30, SURV_N), ' 勝'); G_mt = 1000000000; G_mm = G_mt;
}
// ---- 3 對 3 隊伍戰：輸的換下一位，贏的保留體力並回復 20%
function teamStart(m) { TEAM_ON = 1; TEAM_IA = 1; TEAM_IB = 1; TEAM_HA = -1; TEAM_HB = -1; TEAM_MODE = m; TEAM_DONE = 0; teamFight() }
function teamFight() { chainStart(TP_A[TEAM_IA] + 1, TP_B[TEAM_IB] + 1, TEAM_MODE, TEAM_HA, TEAM_HB); TEAM_RES = '' }
function teamNext() {
  if (TEAM_DONE) { toMenu(); return }
  if (TEAM_RES == 'a') { TEAM_HA = regen(p1, .2); TEAM_HB = -1; TEAM_IB++ } else { TEAM_HB = regen(p2, .2); TEAM_HA = -1; TEAM_IA++ }
  if (TEAM_IA > 3 || TEAM_IB > 3) { TEAM_DONE = 1; G_msg = TEAM_IA > 3 ? (TEAM_MODE == 1 ? '電腦隊伍 勝利' : 'P2 隊伍 勝利') : 'P1 隊伍 勝利'; G_mt = 1000000000; G_mm = G_mt; sfx('round'); return }
  teamFight();
}
// ---- 爬塔：每層選一張強化卡；第 5、10… 層是精英（隨機規則、更強）
function towerStart() { TOWER_ON = 1; TOWER_ME = SEL1; TOWER_FL = 1; TOWER_P.clear(); TOWER_HP = -1; TOWER_LAST = -1; TOWER_DONE = 0; TOWER_D0 = G_diff; TOWER_G0 = G_stage; TOWER_STY = SST1; towerFight() }
function towerFight() {
  let c = TOWER_LAST;
  while (c == TOWER_LAST) c = Math.floor(Math.random() * 20) + 1;
  TOWER_LAST = c;
  let fl = TOWER_FL, elite = fl % 5 == 0;
  G_diff = fl <= 2 ? 0 : fl <= 5 ? 1 : 2; G_stage = Math.floor(Math.random() * 7); O_MU = elite ? muRand() : 0;
  O_ST1 = TOWER_STY; O_ST2 = Math.random() < .5 ? 1 : 0;
  chainStart(TOWER_ME, c, 1, -1, -1);
  let sc = Math.min(1.6, 1 + .05 * (fl - 1) + (elite ? .1 : 0));
  if (sc != 1) { p2.hm = p2.hm * sc; fReset(p2) }
  if (TOWER_HP >= 0) { p1.hp = Math.min(p1.ch.hp * p1.hm, TOWER_HP); p1.lag = p1.hp }
  TOWER_RES = '';
}
function towerNext() {
  if (TOWER_DONE) { toMenu(); return }
  if (TOWER_RES == 'a') { towerPick(); return }
  TOWER_DONE = 1; G_msg = join('止步第 ', Math.min(30, TOWER_FL), ' 層'); G_mt = 1000000000; G_mm = G_mt;
}
// 從還能拿的卡（只能拿一次的不重複）抽 3 張
function towerPick() {
  PK_C.clear();
  let pool = 0;
  while (PK_C.length < 3 && pool < 200) {
    let id = PERK_K[Math.floor(Math.random() * PERK_K.length) + 1];
    if (!PK_C.includes(id) && !(PERK_ONCE[PERK_K.indexOf(id)] && TOWER_P.includes(id))) PK_C.push(id);
    pool++;
  }
  MENU = 6;
}
function menuPerk(c) {
  ui('dim2', 0, 0, 100); ui('t_perk', 0, 140, 50);
  let j = 1, pick = 0;
  while (j <= PK_C.length) { let k = ui(join('perk_', PK_C[j]), -150 + (j - 1) * 150, 20, 50); if (c == k) pick = j; j++ }
  ui('hint_perk', 0, -120, 50);
  if (kp('1')) pick = 1; if (kp('2')) pick = 2; if (kp('3')) pick = 3;
  if (pick) {
    let id = PK_C[pick], mx = p1.ch.hp * p1.hm, hp = Math.min(mx, p1.hp + p1.ch.hp * .25);
    if (id == 'heal') hp = Math.min(mx, hp + mx * .5); else TOWER_P.push(id);
    TOWER_HP = hp; TOWER_FL++; MENU = 0; sfx('menu'); towerFight();
  }
}
// 強化卡效果（原版 PERKS[id].f）；只用在爬塔的 P1
function perkApply() {
  if (!TOWER_ON || G_mode != 1) return;
  let j = 1, f = p1;
  while (j <= TOWER_P.length) {
    let id = TOWER_P[j];
    if (id == 'atk') f.sdm *= 1.1; else if (id == 'hp') f.hm *= 1.15; else if (id == 'mg') f.smg *= 1.3; else if (id == 'spd') f.sspd *= 1.08;
    else if (id == 'ls') f.pls += .1; else if (id == 'mt') f.pmt = Math.min(100, f.pmt + 50); else if (id == 'bu') f.pbu = 2; else if (id == 'th') f.pth += .15;
    else if (id == 'dc') f.pdc = .5; else if (id == 'fn2') f.pfn = 2; else if (id == 'f2c') f.pf2c = 50; else if (id == 'rpw') f.prw = 2; else if (id == 'fdm') f.pfd = (f.pfd ? f.pfd : 1) * 1.3;
    j++;
  }
  if (TOWER_P.length) fReset(f);
}
// ---- 每日挑戰：用日期當種子（Scratch 的「2000 年以來的天數」），每天的題目固定
let DSEED = 1;
function drand() { DSEED = (DSEED * 16807) % 2147483647; return (DSEED - 1) / 2147483646 }
function dailyStart() {
  DSEED = Math.floor(days2000()) % 2147483646 + 1; drand(); drand();
  let me = Math.floor(drand() * 20) + 1, op = me;
  while (op == me) op = Math.floor(drand() * 20) + 1;
  G_diff = 2; G_stage = Math.floor(drand() * 7);
  let n = drand() < .5 ? 1 : 2, m = 0;
  while (m == 0 || (Math.floor(m / 8) % 2 && Math.floor(m / 32) % 2)) { m = 0; let k = 0; while (k < n) { let b = pow2(Math.floor(drand() * 8)); if (Math.floor(m / b) % 2 == 0) m += b; k++ } }
  O_MU = m; DAILY_ON = 1; MENU = 0;
  chainStart(me, op, 1, -1, -1);
  p2.hm = p2.hm * 1.15; fReset(p2); DAILY_RES = '';
}
// ---- 頭目戰：焰帝（體型 1.5 倍、體力剩一半覺醒）
function bossStart() {
  BOSS_ON = 1; BOSS_PH = 1; G_diff = 2; G_stage = 3; MENU = 0;
  startGame(1);
  fNew(p2, NCH + 1, 1); p2.sc = 1.5; p2.boss = 1; p2.aipt = 'boss'; G_ft = 1;
  startRound(); G_time = 99; G_msg = '焰帝 降臨'; G_mt = 100; G_mm = 100; G_vs = 110; G_vm = 110; BOSS_RES = '';
}
// ---- 一場結束（原版 step 的 over 分支）
function matchOver() {
  if (RP_REC) { RP_REC = 0; RP_HAS = 1 }
  let w = p1.wins > p2.wins ? p1 : p2.wins > p1.wins ? p2 : 0, r = w == p1 ? 'a' : 'b';
  if (ARC_ON) ARC_RES = w == p1 ? 'win' : 'lose';
  TEAM_RES = r; SURV_RES = r; DAILY_RES = r; TOWER_RES = r; BOSS_RES = r;
  if (w) G_msg = join(w == p1 ? 'P1 ' : G_mode == 1 ? '電腦 ' : 'P2 ', w.ch.n, ' 獲勝!'); else G_msg = '平手';
  G_mt = 1000000000; G_mm = G_mt;
}
function chainNext() { if (ARC_ON) arcNext(); else if (TEAM_ON) teamNext(); else if (SURV_ON) survNext(); else if (TOWER_ON) towerNext(); else toMenu() }
function chainEnd() {
  if (ARC_ON) { G_diff = ARC_D0; G_stage = ARC_G0 }
  if (SURV_ON) G_diff = SURV_D0;
  if (TOWER_ON) { G_diff = TOWER_D0; G_stage = TOWER_G0 }
  ARC_ON = 0; SURV_ON = 0; TEAM_ON = 0; TOWER_ON = 0; DAILY_ON = 0; BOSS_ON = 0; G_tag = 0; G_ft = 2;
  TUT_ON = 0; TR_DEMO = 0; TR_REC = 0; TR_TR = -1; TR_HB = 0; RP_ON = 0; RP_REC = 0;
}
// 結算畫面的提示字
function overTip() {
  if (ARC_ON) { if (ARC_DONE) return 'tip_clear'; if (ARC_RES == 'win') return 'tip_next'; return 'tip_retry' }
  if (TEAM_ON || SURV_ON) { if (TEAM_DONE || SURV_DONE) return 'tip_menu'; return 'tip_next' }
  if (TOWER_ON) { if (TOWER_DONE) return 'tip_menu'; if (TOWER_RES == 'a') return 'tip_perk'; return 'tip_next' }
  return 'tip_menu';
}
function overTick() {
  keysPoll(); uiReset();
  if (ARC_ON && ARC_DONE) ui(join('end', ARC_ME - 1), 0, 0, 100);
  else if (G_mt > 100000) ui(overTip(), 0, -150, 50);
  let c = CLICK; CLICK = 0;
  if (ok1() || c) { if (ARC_ON || TEAM_ON || SURV_ON || TOWER_ON) chainNext(); else toMenu() }
  else if (kp('k')) toMenu();
}
