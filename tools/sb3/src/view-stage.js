// ===== 畫面狀態（舞台）：攝影機、晃動、超必殺演出計時、彈出字佇列（原版 step 裡 !NOFX 的部分與 draw 的攝影機）=====
// 世界座標（原版 960×540，地面 y=450）→ 舞台：下方 270 像素是戰鬥畫面，上方 90 像素放血條
let CAMZ = 1, CAMX = 480, CAML = 0, CAMK = .5, SHX = 0, SHY = 0, VIEW = 0;
let SUP_T = 0, SUP_LI = 0, SUP_SIDE = 0, SUP_NAME = 0, SUP_SUB = 0;
let FIN_T = 0, FIN_SIDE = 0;
// 彈出字：costume 名稱、世界座標、壽命
let TX_c = list([]), TX_x = list([]), TX_y = list([]), TX_l = list([]), TX_m = list([]), TX_n = 0;
function popText(x, y, c) {
  TX_n++; if (TX_n > 12) TX_n = 1;
  TX_c[TX_n] = c; TX_x[TX_n] = x; TX_y[TX_n] = y; TX_l[TX_n] = 45; TX_m[TX_n] = 45;
}
function popWord(x, y, w) { let k = POPW.indexOf(w); if (k > 0) popText(x, y, join('pop', k - 1)) }
function fxText(x, y, s, c) { popWord(x, y, s) }
function fxClear() {
  TX_c.clear(); TX_x.clear(); TX_y.clear(); TX_l.clear(); TX_m.clear();
  let j = 1; while (j <= 12) { TX_c.push('dmg0'); TX_x.push(0); TX_y.push(0); TX_l.push(0); TX_m.push(1); j++ }
  SUP_T = 0; FIN_T = 0;
}
function fxHit(f, src, a, dm, big) {
  let n = Math.round(dm);
  if (n > 60) n = 60;
  popText(f.x + Math.floor(Math.random() * 40) - 20, f.y - 120, join(big ? 'dmgb' : 'dmg', n));
}
function supShow(f, a) {
  SUP_T = 51; SUP_LI = f.ch - 1; SUP_SIDE = f == p1 ? 0 : 1; SUP_NAME = SUPN.indexOf(a.name) - 1; SUP_SUB = a.fin == 3 ? 2 : a.fin ? 1 : 0;
}
function fxStep() {
  // 彈出字往上飄
  let j = 1;
  while (j <= 12) { if (TX_l[j] > 0) { TX_y[j] -= .6; TX_l[j]-- } j++ }
  if (SUP_T > 0) SUP_T--;
  if (FIN_T > 0) FIN_T--;
  // 攝影機：兩人越近越放大（1～1.3 倍），中心跟著兩人中間
  let dd = Math.abs(p1.x - p2.x), tz = Math.min(1.3, Math.max(1, 640 / (dd + 260))), tcx = (p1.x + p2.x) / 2;
  CAMZ += (tz - CAMZ) * .15; CAMX += (tcx - CAMX) * .12;
}
// 每幀畫面前算一次
function viewPrep() {
  CAML = Math.max(0, Math.min(W - W / CAMZ, CAMX - W / (2 * CAMZ)));
  CAMK = .5 * CAMZ;
  if (G_shake > .5) { SHX = (Math.random() - .5) * G_shake * .5; SHY = (Math.random() - .5) * G_shake * .5 } else { SHX = 0; SHY = 0 }
  VIEW = G_phase != 'menu' ? 1 : 0;
}
