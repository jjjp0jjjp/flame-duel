// ===== 主迴圈：原版每秒 60 步。用計時器決定這一幀要跑幾步（Scratch 每秒 30 幀就跑 2 步；60 FPS 的環境跑 1 步），
// 落後太多（例如分頁切走）時最多補 4 步，不會快轉
let DONE = 0, TESTM = 2;
function tick() {
  let due = Math.floor(timer() * 60) - DONE;
  if (due > 4) { DONE += due - 4; due = 4 }
  let n = 0;
  while (n < due) { step(); n++ }
  DONE += due;
}
function whenFlag() {
  G_phase = 'menu'; resetTimer(); DONE = 0;
  while (true) {
    if (TEST == 1) { TQi = 1; startGame(TESTM); TEST = 2 }
    else if (TEST == 2) step();
    else tick();
  }
}
