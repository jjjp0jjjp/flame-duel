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
  if (a.ex) flash('fw', .3, 13); else if (a.d > 12) flash('fw', .12, 5);
  fxPlay(join('hit', src.ch - 1, '_', a.d > 12 || a.ex ? 1 : 0), f.x, f.y, src.dir);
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
  fxAge(); ghAge();
  if (FL_t > 0) FL_t--;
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

// ===== 特效翻頁動畫（原版粒子特效錄下來的影格）：24 格輪流使用 =====
let FX_k = list([]), FX_x = list([]), FX_y = list([]), FX_d = list([]), FX_t = list([]), FX_n = list([]), FX_s = list([]), FXI = 0;
function fxInit() { FX_k.clear(); FX_x.clear(); FX_y.clear(); FX_d.clear(); FX_t.clear(); FX_n.clear(); FX_s.clear(); let j = 0; while (j < 24) { FX_k.push('block'); FX_x.push(0); FX_y.push(0); FX_d.push(1); FX_t.push(99); FX_n.push(0); FX_s.push(3); j++ } }
function fxPlay(k, x, y, d) {
  let j = FXK.indexOf(k);
  if (j < 1) return;
  FXI = FXI % 24 + 1;
  FX_k[FXI] = k; FX_x[FXI] = x; FX_y[FXI] = y; FX_d[FXI] = d; FX_t[FXI] = 0; FX_n[FXI] = FXN[j]; FX_s[FXI] = FXS[j];
}
function fxAge() { let j = 1; while (j <= 24) { if (FX_t[j] < 99) FX_t[j]++; j++ } }
function fxSpark(x, y, c, n) { let k = SPK_C.indexOf(c); if (k > 0 && n >= 6) fxPlay(SPK_N[k], x, y, 1) }
function fxRing(x, y, c) { let k = RNG_C.indexOf(c); if (k > 0) fxPlay(RNG_N[k], x, y, 1) }
function fxSupRush(f) { fxGhost(f); fxPlay('suprush', f.x, f.y, f.dir); popWord(f.x, f.y - 170, '超奧義！'); sfx('suprush') }
function fxSelf(f, n) { sfx('self') }
function fxBurst(f) { fxPlay('burst', f.x, f.y, 1); flash('fw', .25, 8); popWord(f.x, f.y - 160, '爆氣！'); sfx('burst') }
function fxRc(f) { fxGhost(f); fxPlay('rc', f.x, f.y, 1); popWord(f.x, f.y - 160, '迅移！'); sfx('rc') }
function fxLand(f) { fxPlay('land', f.x, GY, f.dir) }
function fxTech(f) { fxPlay('tech', f.x, f.y, f.dir); popWord(f.x, f.y - 150, '受身'); sfx('tech') }
function fxWall(f) { fxPlay('wall', f.x < W / 2 ? 36 : W - 36, f.y, f.x < W / 2 ? 1 : -1); sfx('wall') }
function fxFin(f, n) {
  fxPlay(join('fin', f.ch - 1), f.x, f.y, f.dir);
  if (n == 1) { sfx('fin'); FIN_T = 60; FIN_LI = f.ch - 1; FIN_SIDE = f.side ? 1 : 0; flash('fg', .35, 13) } else { sfx(join('fin2_', ELEMK[f.ch])); flash('fg', .4, 16) }
}
// 全畫面閃光（原版 flash(顏色, 不透明度, 毫秒)）：白或金
let FL_c = 'fw', FL_a = 0, FL_t = 0, FL_m = 1, FIN_LI = 0;
function flash(c, a, n) { FL_c = c; FL_a = a; FL_t = n; FL_m = n }
function fxFinKo(f) { fxPlay('finko', f.x, f.y, f.dir); sfx('finko') }
function fxTele(f) { fxPlay('tele', f.x, f.y, 1) }
function fxHeal(f, n) { fxPlay('heal', f.x, f.y, 1); sfx('heal') }
function fxBuff(f) { fxPlay('buff', f.x, f.y, 1); popWord(f.x, f.y - 160, '燃魂！'); sfx('buff') }
function fxPfx(f) { fxPlay('pfx', f.x, f.y, 1); popWord(f.x, f.y - 160, '心眼'); sfx('pfx') }
function fxParry(f, px) { fxPlay('parry', f.x, f.y, px >= f.x ? 1 : -1); popWord(f.x, f.y - 150, '招架！'); sfx('parry') }
function fxCtr(f) { popWord(f.x, f.y - 145, '反擊！'); sfx('counter') }
function fxShield(f) { fxPlay('block', f.x, f.y, f.dir) }
function fxStrike(p) { fxPlay(join('strk', p.own.ch - 1), p.x, GY, 1) }
function fxProjEnd(p) { fxPlay(join('pend', p.own.ch - 1), p.x, p.y, p.vx < 0 ? -1 : 1) }
function fxClash(x, y) { fxPlay('clash', x, y + 70, 1); sfx('block') }
function fxLava(f) { fxPlay('lava', f.x, f.y, 1) }
function fxRail(f) { fxPlay('rail', f.x, f.y, 1) }
function fxRune(f, x) { fxPlay('rune', x, GY, 1); popWord(f.x, f.y - 160, '神殿祝福！') }
function fxBell() { popWord(W / 2, 140, '鐘聲：雙方氣 +15') }
function fxCrate(f) { fxPlay('crate', f.x < W / 2 ? 20 : W - 20, f.y, f.x < W / 2 ? 1 : -1); popWord(f.x, f.y - 160, '破牆！') }
function fxBossWake(f) { fxPlay('wake', f.x, f.y, 1); popWord(f.x, f.y - 230, '焰帝 覺醒！') }
function fxTag(f, forced) { fxPlay('tagin', f.x, f.y, 1); popWord(f.x, f.y - 160, forced ? '上場！' : '換人！') }
// ===== 音效（舞台上的聲音；SND_ON／MUS_ON 是設定裡的開關）=====
let SND_ON = 1, MUS_ON = 1;
function sfx(n) { if (SND_ON) sound(n) }
// 背景音樂：開打與回合開場時播（原版每 0.2 秒一拍的低音＋琶音，最後 10 秒加快）
function whenFlag$bgm() {
  while (true) {
    if (MUS_ON && MENU == 0 && !G_pause && (G_phase == 'intro' || G_phase == 'fight') && G_vs <= 0) soundWait(G_phase == 'fight' && G_time <= 10 ? 'bgmfast' : 'bgm');
    else wait(.1);
  }
}

// ===== 殘影（6 格輪流）：記下角色目前的造型、位置、方向，14 幀淡出 =====
let GH_c = list([]), GH_x = list([]), GH_y = list([]), GH_d = list([]), GH_s = list([]), GH_t = list([]), GHI = 0;
let FC_n = list(['', '']);
function ghInit() { GH_c.clear(); GH_x.clear(); GH_y.clear(); GH_d.clear(); GH_s.clear(); GH_t.clear(); let j = 0; while (j < 6) { GH_c.push(''); GH_x.push(0); GH_y.push(0); GH_d.push(1); GH_s.push(1); GH_t.push(0); j++ } }
function fxGhost(f) {
  let k = f == p1 ? 1 : f == p2 ? 2 : 0;
  if (!k || FC_n[k] == '') return;
  GHI = GHI % 6 + 1;
  GH_c[GHI] = FC_n[k]; GH_x[GHI] = f.x; GH_y[GHI] = f.y; GH_d[GHI] = f.dir; GH_s[GHI] = f.sc ? f.sc : 1; GH_t[GHI] = 14;
}
function ghAge() { let j = 1; while (j <= 6) { if (GH_t[j] > 0) GH_t[j]--; j++ } }
