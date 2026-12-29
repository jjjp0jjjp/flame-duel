// ===== 選單（舞台算好要顯示的元件，「選單」角色的分身照清單顯示）=====
// MENU：1 標題、2 模式、3 設定、4 選角、5 場景、6 爬塔強化卡、0 遊戲中
// 鍵盤：P1 W/S/A/D 移動、J／空白鍵 確定、K 返回、Q 切換流派、R 隨機；P2（雙人）方向鍵、Z 確定、X 返回、C 切換流派；也可以用滑鼠點
let MENU = 1, MS = 0, SROW = 0, SCOL = 0, PICK = 0, CUR1 = 0, CUR2 = 1, LOCK1 = 0, LOCK2 = 0, MMODE = '', NTEAM = 0, CLICK = 0, STGSEL = 0, MBACK = 2;
let UI_c = list([]), UI_x = list([]), UI_y = list([]), UI_s = list([]), UI_g = list([]), UIN = 0;
let TP_A = list([]), TP_B = list([]);
let KN = list(['w', 'a', 's', 'd', 'j', 'k', 'q', 'r', 'up arrow', 'down arrow', 'left arrow', 'right arrow', 'z', 'x', 'c', 'space', 'enter', '1', '2', '3', 'p', '0', '4', '5', '6']);
let KV = list([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), KE = list([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
let MODEK = list(['cpu', 'arc', 'team', 'surv', 'daily', 'tower', 'boss', 'tag', 'vs2', 'train', 'tut', 'set']);
let MODEB = list(['b1', 'b7', 'b8', 'b9', 'b10', 'b11', 'b12', 'b13', 'b2', 'b3', 'b5', 'bset2']);
// 清單要先有項目，「替換第 N 項」才有作用
function uiInit() { KV.clear(); KE.clear(); let q = 0; while (q < KN.length) { KV.push(0); KE.push(0); q++ } UI_c.clear(); UI_x.clear(); UI_y.clear(); UI_s.clear(); UI_g.clear(); let j = 0; while (j < 70) { UI_c.push('dim'); UI_x.push(0); UI_y.push(0); UI_s.push(100); UI_g.push(0); j++ } UIN = 0 }
function keysPoll() { let j = 1; while (j <= KN.length) { let now = key(KN[j]) ? 1 : 0; KE[j] = now && !KV[j] ? 1 : 0; KV[j] = now; j++ } }
function kp(k) { return KE[KN.indexOf(k)] }
function ok1() { return kp('j') || kp('space') || kp('enter') }
function ui(c, x, y, s) { UIN++; UI_c[UIN] = c; UI_x[UIN] = x; UI_y[UIN] = y; UI_s[UIN] = s; UI_g[UIN] = 0; return UIN }
function uiReset() { UIN = 0 }
function sfxUi(n) { sfx(n == 'tick' ? 'mtick' : n) }
// ---- 每幀
function menuTick() {
  keysPoll(); uiReset();
  let c = CLICK; CLICK = 0;
  if (MENU == 1) menuTitle(c);
  else if (MENU == 2) menuModes(c);
  else if (MENU == 3) menuSet(c);
  else if (MENU == 4) menuChars(c);
  else if (MENU == 5) menuStage(c);
  else if (MENU == 6) menuPerk(c);
}
function menuTitle(c) {
  ui('dim', 0, 0, 100); ui('ui_logo', 0, 60, 80); ui('hint_title', 0, -80, 50); ui('hint_keys', 0, -118, 45); ui('hint_keys2', 0, -140, 45);
  if (ok1() || c) { MENU = 2; sfxUi('menu') }
}
// ---- 模式：兩欄 6 列
function menuModes(c) {
  ui('dim', 0, 0, 100); ui('ui_logo', 0, 160, 34);
  let j = 0;
  while (j < 12) { let k = ui(join('m_', MODEB[j + 1], '_', j == MS ? 1 : 0), j % 2 ? 72 : -72, 114 - Math.floor(j / 2) * 41, 54); if (c == k) { MS = j; c = -1 } j++ }
  ui('hint_mode', 0, -168, 50);
  if (RP_HAS) ui('hint_rp', 150, 160, 45);
  if (kp('r') && RP_HAS) { rpStart(); return }
  if (kp('w') || kp('up arrow')) MS = (MS + 10) % 12;
  if (kp('s') || kp('down arrow')) MS = (MS + 2) % 12;
  if (kp('a') || kp('left arrow') || kp('d') || kp('right arrow')) MS = MS % 2 ? MS - 1 : MS + 1;
  if (ok1() || c == -1) enterMode(MODEK[MS + 1]);
  if (kp('k')) MENU = 1;
}
function enterMode(m) {
  sfxUi('menu'); MMODE = m; TP_A.clear(); TP_B.clear(); LOCK1 = 0; LOCK2 = 0;
  if (m == 'set') { MENU = 3; SROW = 0; return }
  if (m == 'daily') { dailyStart(); return }
  NTEAM = m == 'team' ? 3 : m == 'tag' ? 2 : 0;
  MENU = 4; PICK = 1;
}
// ---- 設定：難度、場景機關、規則、電腦性格、簡易操作、返回
function menuSet(c) {
  ui('dim', 0, 0, 100); ui('t_settings', 0, 160, 50);
  ui('lb_df', -200, 120, 60); let j = 0; while (j < 3) { let k = ui(join('df', j, '_', G_diff == j ? 1 : 0), -140 + j * 34, 120, 60); if (c == k) { G_diff = j; SROW = 0 } j++ }
  ui('lb_hz', -200, 88, 60); if (c == ui(join('hz', SET_HZ), -112, 88, 60)) { SET_HZ = 1 - SET_HZ; SROW = 1 }
  ui('lb_mu', -200, 56, 60); j = 0;
  while (j < 9) { let on = j == 8 ? SET_MUR : (!SET_MUR && Math.floor(SET_MU / pow2(j)) % 2); let k = ui(join('mu', j, '_', on), -150 + (j % 5) * 52, 56 - Math.floor(j / 5) * 22, 60); if (c == k) { SROW = 2; SCOL = j; muToggle(j) } j++ }
  ui('lb_ai', -200, 0, 60); j = 0;
  while (j < 6) { let k = ui(join('ai', j, '_', AIPK[j + 1] == AIP ? 1 : 0), -150 + (j % 3) * 50, 0 - Math.floor(j / 3) * 22, 60); if (c == k) { AIP = AIPK[j + 1]; SROW = 3 } j++ }
  if (c == ui(join('sm1_', SIMPLE1), -90, -60, 50)) { SIMPLE1 = 1 - SIMPLE1; SROW = 4 }
  if (c == ui(join('sm2_', SIMPLE2), 90, -60, 50)) { SIMPLE2 = 1 - SIMPLE2; SROW = 4 }
  if (c == ui(join('snd_', SND_ON), -90, -90, 50)) { SND_ON = 1 - SND_ON; SROW = 5 }
  if (c == ui(join('mus_', MUS_ON), 90, -90, 50)) { MUS_ON = 1 - MUS_ON; SROW = 5 }
  if (c == ui('t_back', 0, -125, 50)) { MENU = 2; return }
  ui('srow', -232, srowY(), 100);
  ui('hint_set', 0, -168, 50);
  if (kp('w') || kp('up arrow')) SROW = (SROW + 6) % 7;
  if (kp('s') || kp('down arrow')) SROW = (SROW + 1) % 7;
  let dx = (kp('d') || kp('right arrow') ? 1 : 0) - (kp('a') || kp('left arrow') ? 1 : 0);
  if (dx) {
    if (SROW == 0) G_diff = Math.max(0, Math.min(2, G_diff + dx));
    else if (SROW == 1) SET_HZ = 1 - SET_HZ;
    else if (SROW == 2) SCOL = (SCOL + dx + 9) % 9;
    else if (SROW == 3) { let k = AIPK.indexOf(AIP) - 1; AIP = AIPK[(k + dx + 6) % 6 + 1] }
    else if (SROW == 4) { if (dx < 0) SIMPLE1 = 1 - SIMPLE1; else SIMPLE2 = 1 - SIMPLE2 }
    else if (SROW == 5) { if (dx < 0) SND_ON = 1 - SND_ON; else MUS_ON = 1 - MUS_ON }
    sfxUi('tick');
  }
  if (SROW == 2) ui('scol', -150 + (SCOL % 5) * 52, 44 - Math.floor(SCOL / 5) * 22, 100);
  if (ok1()) { if (SROW == 2) muToggle(SCOL); else if (SROW == 1) SET_HZ = 1 - SET_HZ; else if (SROW == 6) MENU = 2 }
  if (kp('k')) MENU = 2;
}
function srowY() { if (SROW == 0) return 120; if (SROW == 1) return 88; if (SROW == 2) return 56; if (SROW == 3) return 0; if (SROW == 4) return -60; if (SROW == 5) return -90; return -125 }
function pow2(j) { let b = 1; while (j > 0) { b *= 2; j-- } return b }
function muToggle(j) {
  if (j == 8) { SET_MUR = 1 - SET_MUR; return }
  SET_MUR = 0; let b = pow2(j);
  if (Math.floor(SET_MU / b) % 2) SET_MU -= b; else { SET_MU += b; if (Math.floor(SET_MU / 8) % 2 && Math.floor(SET_MU / 32) % 2) SET_MU -= j == 3 ? 32 : 8 }
}
// ---- 選角：5×4 格子、右邊是角色介紹；隊伍戰在上方顯示已選的頭像
function cellXY(i) { UIX = -214 + (i % 5) * 44; UIY = 112 - Math.floor(i / 5) * 44 }
let UIX = 0, UIY = 0;
function menuChars(c) {
  ui('dim', 0, 0, 100);
  let two = MMODE == 'vs2' || (NTEAM && TEAMP2), i = 0;
  while (i < 20) { cellXY(i); let k = ui(join('cell', i), UIX, UIY, 40); if (c == k) { if (PICK == 1) CUR1 = i; else CUR2 = i; pickConfirm(PICK == 2 && !two ? 2 : 1) } i++ }
  // 游標
  if (PICK == 1 || two) { cellXY(CUR1); ui(LOCK1 ? 'cur1L' : 'cur1', UIX, UIY, 100) }
  if (PICK == 2 || two) { cellXY(two ? CUR2 : CUR2); ui(LOCK2 ? 'cur2L' : 'cur2', UIX, UIY, 100) }
  // 角色介紹：目前游標的角色（雙人時 P1 在上、P2 在下）
  if (two) { ui(join('pv', CUR1), 124, 92, 34); ui(join('pv', CUR2), 124, -36, 34) }
  else ui(join('pv', PICK == 1 ? CUR1 : CUR2), 124, 60, 42);
  // 標題與已選隊伍
  ui(PICK == 1 && !two ? 'tab0_1' : 'tab1_1', -140, 160, 50);
  if (NTEAM) { let j = 1; while (j <= TP_A.length) { ui(join('head', TP_A[j]), -230 + j * 22, -88, 10); j++ } j = 1; while (j <= TP_B.length) { ui(join('head', TP_B[j]), 10 + j * 22, -88, 10); j++ } }
  ui(two ? 'hint_char2' : (PICK == 2 ? 'hint_cpu' : 'hint_char1'), 0, -130, 50);
  if (MMODE != 'vs2') ui(join('styl', PICK == 1 ? SST1 : SST2), 0, -150, 50); else { ui(join('styl', SST1), -120, -150, 50); ui(join('styl', SST2), 120, -150, 50) }
  // P1 游標（或「選電腦」時由 P1 控制 P2 的游標）
  let ctl = PICK == 1 || two ? 1 : 2;
  if (!(ctl == 1 && LOCK1)) {
    let dx = kp('d') - kp('a'), dy = kp('s') - kp('w');
    if (!two) { dx += kp('right arrow') - kp('left arrow'); dy += kp('down arrow') - kp('up arrow') }
    if (dx || dy) { if (ctl == 1) CUR1 = curMove(CUR1, dx, dy); else CUR2 = curMove(CUR2, dx, dy); sfxUi('tick') }
    if (kp('r')) { if (ctl == 1) CUR1 = Math.floor(Math.random() * 20); else CUR2 = Math.floor(Math.random() * 20); if (NTEAM) teamFill() }
    if (kp('q')) { if (ctl == 1) SST1 = 1 - SST1; else SST2 = 1 - SST2 }
    if (ok1()) pickConfirm(ctl);
  }
  if (two && !LOCK2) {
    let dx = kp('right arrow') - kp('left arrow'), dy = kp('down arrow') - kp('up arrow');
    if (dx || dy) { CUR2 = curMove(CUR2, dx, dy); sfxUi('tick') }
    if (kp('c')) SST2 = 1 - SST2;
    if (kp('z')) pickConfirm(2);
  }
  if (kp('k')) { if (LOCK1) LOCK1 = 0; else if (PICK == 2 && !two) PICK = 1; else { MENU = 2; TP_A.clear(); TP_B.clear() } }
  if (two && kp('x')) LOCK2 = 0;
}
let TEAMP2 = 0;
function curMove(c, dx, dy) { let x = (c % 5 + dx + 5) % 5, y = (Math.floor(c / 5) + dy + 4) % 4; return y * 5 + x }
function teamFill() { while (TP_A.length < NTEAM) TP_A.push(Math.floor(Math.random() * 20)); while (TP_B.length < NTEAM) TP_B.push(Math.floor(Math.random() * 20)); teamGo() }
function pickConfirm(who) {
  sfxUi('menu');
  if (NTEAM) {
    if (TP_A.length < NTEAM) TP_A.push(CUR1); else if (TP_B.length < NTEAM) TP_B.push(who == 2 ? CUR2 : CUR1);
    if (TP_B.length >= NTEAM) teamGo();
    return;
  }
  if (MMODE == 'vs2') { if (who == 1) LOCK1 = 1; else LOCK2 = 1; if (LOCK1 && LOCK2) { MENU = 5; STGSEL = G_stage } return }
  if (PICK == 1) {
    if (MMODE == 'cpu' || MMODE == 'train') { PICK = 2; return }
    SEL1 = CUR1 + 1;
    if (MMODE == 'arc') arcStart(); else if (MMODE == 'surv') survStart(); else if (MMODE == 'tower') towerStart(); else if (MMODE == 'boss') bossStart(); else if (MMODE == 'tut') tutStart();
    return;
  }
  MENU = 5; STGSEL = G_stage;
}
function teamGo() { MENU = 5; STGSEL = G_stage }
// ---- 場景
function menuStage(c) {
  ui('dim', 0, 0, 100); ui('lb_stg', 0, 150, 80);
  let k = 0;
  while (k < 7) { let j = ui(join('stg', k, '_', k == STGSEL ? 1 : 0), -150 + (k % 4) * 100, 90 - Math.floor(k / 4) * 70, 100); if (c == j) { STGSEL = k; c = -1 } k++ }
  ui('hint_stage', 0, -150, 50);
  let dx = kp('d') + kp('right arrow') - kp('a') - kp('left arrow');
  if (dx) { STGSEL = (STGSEL + dx + 7) % 7; sfxUi('tick') }
  if (kp('w') || kp('s') || kp('up arrow') || kp('down arrow')) STGSEL = (STGSEL + 4) % 8 % 7;
  if (ok1() || kp('z') || c == -1) { G_stage = STGSEL; fightGo() }
  if (kp('k') || kp('x')) { MENU = 4; LOCK1 = 0; LOCK2 = 0; if (NTEAM) { TP_A.clear(); TP_B.clear() } }
}
function fightGo() {
  sfxUi('menu'); MENU = 0;
  SEL1 = CUR1 + 1; SEL2 = CUR2 + 1;
  if (NTEAM == 3) teamStart(MMODE == 'team' && TEAMP2 ? 2 : 1);
  else if (NTEAM == 2) tagStart(TEAMP2 ? 2 : 1);
  else if (MMODE == 'vs2') startGame(2);
  else if (MMODE == 'train') startGame(3);
  else { G_ft = 2; startGame(1) }
}
// ---- 回到選單
function toMenu() { chainEnd(); G_phase = 'menu'; G_mt = 0; MENU = 2; projClear(); fxClear() }
