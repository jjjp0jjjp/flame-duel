// ===== 主迴圈：原版每秒 60 步。用計時器決定這一幀要跑幾步（Scratch 每秒 30 幀就跑 2 步；60 FPS 的環境跑 1 步），
// 落後太多（例如分頁切走）時最多補 4 步，不會快轉
let DONE = 0, TESTM = 2, DEMO = 0;
function tick() {
  let due = Math.floor(timer() * 60) - DONE;
  if (due > 4) { DONE += due - 4; due = 4 }
  let n = 0;
  while (n < due) { step(); n++ }
  DONE += due;
}
function whenFlag() {
  G_phase = 'menu'; MENU = 1; resetTimer(); DONE = 0; uiInit(); fxClear(); fxInit(); ghInit(); projClear();
  while (true) {
    if (TEST == 1) { TQi = 1; startGame(TESTM); TEST = 2 }
    else if (TEST == 2) step();
    else {
      if (DEMO == 1) { DEMO = 2; MENU = 0; startGame(1) }
      if (MENU > 0) menuTick();
      else if (G_phase == 'over') overTick();
      else { keysPoll(); uiReset(); if (kp('p') && G_phase != 'menu') G_pause = 1 - G_pause; if (G_mode == 3 && G_phase != 'menu') { trainKeys(); trainHud() } if (RP_ON && G_phase != 'menu') { ui('rp_on', 0, 70, 50); if (kp('0')) toMenu() } if (G_pause) { ui('dim2', 0, 0, 100); ui('t_pause', 0, 0, 60) } }
      tick();
    }
    viewPrep();
  }
}
