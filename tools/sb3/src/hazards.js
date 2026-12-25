// ===== 場景機關與天氣（移植自 src/js/36-hazards.js、39-mutators.js 的判定部分）=====
// 夜城強風、黃昏港木箱牆、極光雪原濕滑、火山口噴發、竹林道場鐘聲、地下鐵月台通電、天空神殿符文；天氣：雨（濕滑）、風、霧（只影響畫面）
const VC = 480, WC = 540, BC = 720, SC = 600, SEDGE = 110, RC = 540;
let MU128 = 0;
function vcX(n) { return 120 + ((n * 7919 + G_round * 131) % 720) }
function wdDir(n) { return (n * 5 + G_round) % 2 ? 1 : -1 }
function rnX(n) { return 200 + ((n * 263 + G_round * 71) % 560) }
function wxNow() { if (MU128 && G_phase != 'menu') { let k = (G_round + G_stage) % 3; if (k == 0) return 'rain'; if (k == 1) return 'wind'; return 'fog' } return '' }
function hzLava(f, n, x) {
  if (f.hzh == n || f.st == 'ko' || f.st == 'down' || (f.st == 'dash' && f.inv > 0) || Math.abs(f.x - x) > 48 || f.y < GY - 230) return;
  f.hzh = n; f.hp = Math.max(1, f.hp - 7); f.st = 'hit'; f.atk = 0; f.bufm = ''; f.stun = 22; f.kd = 1; f.vy = -12; f.vx = (f.x < x ? -1 : 1) * 2.5; f.flash = 6; G_hitstop = Math.max(G_hitstop, 5);
  fxLava(f); sfx('hitbig');
}
function hzWind(f, dr) { if (f.y >= GY && f.st != 'down' && f.st != 'ko') f.x = Math.max(40, Math.min(W - 40, f.x + dr * 1.1)) }
function hzRail(f, n) {
  if (f.hzh == 1000 + n || f.st == 'ko' || f.st == 'down' || f.y < GY - 2 || (f.x > SEDGE && f.x < W - SEDGE)) return;
  f.hzh = 1000 + n; f.hp = Math.max(1, f.hp - 6); f.st = 'hit'; f.atk = 0; f.bufm = ''; f.stun = 26; f.vx = (f.x < W / 2 ? 1 : -1) * 5; f.flash = 8; G_hitstop = Math.max(G_hitstop, 8);
  fxRail(f); sfx('thunder');
}
function hzRune(f, n, x) {
  let on = f.y >= GY && Math.abs(f.x - x) < 40 && f.st != 'hit' && f.st != 'down' && f.st != 'ko';
  f.rnc = on ? f.rnc + 1 : 0;
  if (f.rnc >= 40) { f.rnt = n; f.pw = 300; f.mt = Math.min(100, f.mt + 25); fxRune(f, x); sfx('rune'); return 1 }
  return 0;
}
function hzSlip(f) { if (f.y >= GY && (f.st == 'hit' || f.st == 'block' || f.st == 'down' || f.st == 'dash' || f.st == 'atk') && Math.abs(f.vx) > .3) { f.x = Math.max(40, Math.min(W - 40, f.x + f.vx * .45)); if (G_frame % 4 == 0) fxSlip(f) } }
function hzStep() {
  let wx = wxNow();
  if ((!G_hz && wx == '') || G_phase != 'fight') return;
  let hz = G_hz ? G_stage : -1;
  if (hz == 3) {
    let n = Math.floor(G_frame / VC), c = G_frame % VC, x = vcX(n);
    if (c == 420) { G_shake = Math.max(G_shake, 10); sfx('quake') }
    if (c >= 420 && c < 450) { hzLava(p1, n, x); hzLava(p2, n, x) }
  }
  if (hz == 0 || wx == 'wind') {
    let n = Math.floor(G_frame / WC), c = G_frame % WC;
    if (c >= 420 && c < 510) { let dr = wdDir(n); hzWind(p1, dr); hzWind(p2, dr) }
    if (c == 420) sfx('wind');
  }
  if (hz == 4 && G_frame % BC == BC - 20) {
    if (p1.st != 'ko') p1.mt = Math.min(100, p1.mt + 15);
    if (p2.st != 'ko') p2.mt = Math.min(100, p2.mt + 15);
    fxBell(); sfx('bell');
  }
  if (hz == 5) {
    let n = Math.floor(G_frame / SC), c = G_frame % SC;
    if (c == 540) sfx('spark');
    if (c >= 540 && c < 580) { hzRail(p1, n); hzRail(p2, n) }
  }
  if (hz == 6) {
    let n = Math.floor(G_frame / RC), c = G_frame % RC, x = rnX(n);
    if (c == 300) { p1.rnc = 0; p2.rnc = 0 }
    if (c >= 300 && c < 480 && p1.rnt != n && p2.rnt != n) { if (!hzRune(p1, n, x)) hzRune(p2, n, x) }
  }
  if (hz == 2 || wx == 'rain') { hzSlip(p1); hzSlip(p2) }
}
// 黃昏港：第一次在血量 60% 以下被撞牆，木箱牆碎裂
function hzWall(f) {
  if (!G_hz || G_stage != 1 || G_wbk || f.hp >= f.ch.hp * f.hm * .6) return;
  G_wbk = f.x < W / 2 ? 1 : 2; f.hp = Math.max(1, f.hp - 8); f.vx *= 2.2; f.vy = -9; G_shake = Math.max(G_shake, 16); G_hitstop = Math.max(G_hitstop, 8);
  fxCrate(f); sfx('hitbig');
}
// 電腦躲機關、搶符文（原版 aiInput 裡的三段）
function aiHazard(me, i, lv) {
  if (G_stage == 3 && me.st != 'atk' && me.st != 'hit' && me.st != 'down') {
    let n = Math.floor(G_frame / VC), c = G_frame % VC, vx = vcX(n);
    if (c >= 360 && c < 450 && Math.abs(me.x - vx) < 90) {
      if (me.aivn != n) { me.aivn = n; me.aivd = rand() < lvv(lv, .35, .75, .95) ? 1 : 0 }
      if (me.aivd) {
        let away = me.x < vx ? -1 : 1;
        if (me.x < 70 || me.x > W - 70) i.u = 1;
        dirIn(i, away);
        if (lv > 1 && c < 400 && !(me.x < 90 || me.x > W - 90)) i.dash = away;
        return 1;
      }
    }
  }
  if (G_stage == 5 && me.st != 'atk' && me.st != 'hit' && me.st != 'down') {
    let c = G_frame % SC;
    if (c >= 470 && c < 580 && (me.x < SEDGE + 30 || me.x > W - SEDGE - 30) && rand() < lvv(lv, .5, .85, 1)) { dirIn(i, me.x < W / 2 ? 1 : -1); if (me.x < SEDGE || me.x > W - SEDGE) i.u = 1; return 1 }
  }
  if (G_stage == 6 && me.st != 'atk' && me.st != 'hit' && me.st != 'down' && me.y >= GY) {
    let n = Math.floor(G_frame / RC), c = G_frame % RC;
    if (c >= 300 && c < 480 && p1.rnt != n && p2.rnt != n) {
      let rx = rnX(n), dx2 = rx - me.x;
      if (me.airn != n) { me.airn = n; me.airg = rand() < lvv(lv, .3, .6, .85) ? 1 : 0 }
      if (me.airg) { if (Math.abs(dx2) > 20) { dirIn(i, dx2 > 0 ? 1 : -1); return 1 } if (Math.abs(me.x - (me == p1 ? p2.x : p1.x)) > 90) return 1 }
    }
  }
  return 0;
}
