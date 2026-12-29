// @sprite 背景
// 場景背景（原版 makeBg 渲染，上方補 180 像素天空）
function whenFlag() {
  hide(); setEffect('ghost', 0);
  while (true) {
    if (!VIEW) hide();
    else { costume(join('bg', G_stage)); setSize(100 * CAMZ); gotoXY((480 - CAML) * CAMK - 240 + SHX, -180 + 360 * CAMK + SHY); show() }
  }
}
// @sprite 影子
let me = 0;
function spawn() { me = 1; createClone(); me = 2; createClone(); me = 0 }
function whenFlag() { hide(); spawn() }
function whenClone() {
  setEffect('ghost', 65);
  while (true) {
    if (!VIEW) hide();
    else {
      let f = me == 1 ? p1 : p2, r = Math.max(10, 30 - (GY - f.y) * .08);
      setSize(r / 30 * 100 * CAMZ); gotoXY((f.x - CAML) * CAMK - 240 + SHX, -180 + (540 - GY - 3) * CAMK + SHY); show();
    }
  }
}
// @sprite 角色
let me = 0;
function spawn() { let j = 1; while (j <= 8) { me = j; createClone(); j++ } me = 0 }
function whenFlag() { hide(); rotStyle('left-right'); spawn() }
function frameName(f) {
  let li = f.ch - 1, st = f.st;
  if (st == 'atk' && f.atk) {
    let a = f.atk, k = a.key, t = f.t, tot = a.su + a.ac, n = FRN[(f.ch - 1) * NK2 + KEYS2.indexOf(k)];
    if (n == 0) return join(li, '_idle');
    if (t <= a.su) return join(li, '_', k, '_s');
    if (t <= tot) {
      if (n > 1) { let p = (t - a.su) / Math.max(1, a.ac); if (p < .34) return join(li, '_', k, '_a1'); if (p < .67) return join(li, '_', k, '_a2'); return join(li, '_', k, '_a3') }
      return join(li, '_', k, '_a1');
    }
    if (1 - (t - tot) / a.rc > .5) return join(li, '_', k, '_s');
    return join(li, '_idle');
  }
  if (st == 'ko') return join(li, f.kt < 8 ? '_ko0' : '_ko1');
  if (st == 'down') return join(li, f.dt >= 12 ? '_down0' : '_down1');
  if (st == 'hit') return join(li, '_hit');
  if (st == 'block') return join(li, f.bc ? '_blockl' : '_block');
  if (st == 'dash') return join(li, f.dd == f.dir ? '_dashf' : '_dashb');
  if (st == 'win') return join(li, '_win');
  if (f.y < GY - 2) return join(li, '_air');
  if (st == 'walk') { let w = f.walk % 6.283185307179586; return join(li, '_walk', Math.floor(w / 1.5707963267948966) % 4) }
  if (G_phase == 'intro' && G_pt > 20) return join(li, '_intro');
  return join(li, '_idle');
}
// 殘影（原版 gho）：舞台把要留影子的角色放進 GH_ 清單，這裡用那一刻的造型畫一個淡出的影子
function ghostLoop$nowarp() {
  let j = me - 2;
  while (true) {
    if (!VIEW || GH_t[j] <= 0) hide();
    else { costume(GH_c[j]); setSize(100 * CAMZ * GH_s[j]); pointDir(GH_d[j] > 0 ? 90 : -90); gotoXY((GH_x[j] - CAML) * CAMK - 240 + SHX, -180 + (540 - GH_y[j]) * CAMK + SHY); setEffect('ghost', 100 - 45 * GH_t[j] / 14); setEffect('brightness', 40); show() }
  }
}
// 重複的影格（不同招式同一個姿勢）只建一個造型，用對照表換成那個名字
function frameAlias(f) { let n = frameName(f), k = FRA_K.indexOf(n); if (k > 0) return FRA_V[k]; return n }
function whenClone() {
  if (me >= 3) ghostLoop$nowarp();
  while (true) {
    if (!VIEW) hide();
    else {
      let f = me == 1 ? p1 : p2;
      let nm = frameAlias(f);
      costume(nm); FC_n[me] = nm;
      setSize(100 * CAMZ * (f.sc ? f.sc : 1));
      pointDir(f.dir > 0 ? 90 : -90);
      let sx = (f.x - CAML) * CAMK - 240 + SHX;
      if (f.st == 'hit' && G_hitstop > 0) sx += (Math.random() - .5) * 3;
      gotoXY(sx, -180 + (540 - f.y) * CAMK + SHY);
      setEffect('brightness', f.flash > 0 ? 100 : 0);
      setEffect('color', me == 2 && p1.ch == p2.ch ? 40 : 0);
      show();
    }
  }
}
// @sprite 飛行道具
let me = 0;
function spawn() { let j = 1; while (j <= 10) { me = j; createClone(); j++ } me = 0 }
function whenFlag() { hide(); spawn() }
function whenClone() {
  while (true) {
    if (!VIEW || me > P_x.length) hide();
    else if (P_life[me] <= 0 && P_wait[me] <= 0) hide();
    else {
      let p = me, li = p.own.ch - 1, v = '';
      if (p.strike) v = p.wait > 0 ? 'w' : 's'; else if (p.big) v = 'b';
      if (p.q == 2) costume(join(p.ci - 1, '_dashf')); else if (p.q) costume('quake'); else costume(join('p', li, '_', p.mv.key, v, Math.floor(G_frame / 4) % 3));
      setSize(100 * CAMZ);
      pointDir(p.vx < 0 ? -90 : 90);
      gotoXY((p.x - CAML) * CAMK - 240 + SHX, -180 + (540 - p.y) * CAMK + SHY);
      show();
    }
  }
}
// @sprite 彈出字
let me = 0;
function spawn() { let j = 1; while (j <= 12) { me = j; createClone(); j++ } me = 0 }
function whenFlag() { hide(); spawn() }
function whenClone() {
  while (true) {
    if (!VIEW || TX_l[me] <= 0) hide();
    else {
      costume(TX_c[me]); setSize(100 * CAMZ); setEffect('ghost', 100 - 100 * TX_l[me] / TX_m[me]);
      gotoXY((TX_x[me] - CAML) * CAMK - 240, -180 + (540 - TX_y[me]) * CAMK); show(); front();
    }
  }
}
// @sprite 字樣
// 回合字樣（原版 arcMsg）：前 8 幀從左邊滑入，最後 12 幀淡出；結束畫面縮小放在上方
function whenFlag() {
  hide();
  while (true) {
    if (!VIEW || G_mt <= 0 || G_vs > 0 || G_pause) hide();
    else {
      let k = MSGS.indexOf(G_msg);
      if (k == 0) hide();
      else {
        costume(join('msg', k - 1));
        let el = G_mm - G_mt, slide = Math.max(0, 8 - el) / 8, ov = G_phase == 'over';
        setSize(ov ? 62 : 100); setEffect('ghost', 100 - 100 * Math.min(1, G_mt / 12));
        gotoXY(-slide * 288, ov ? 180 - 168 * .5 - 45 : -180 + (540 - 250) * .5); show(); front();
      }
    }
  }
}
// @sprite 演出
// 超必殺演出（原版 supCine）：暗幕＋色帶＋招式名稱
let me = 0;
function spawn() { me = 5; createClone(); me = 4; createClone(); me = 1; createClone(); me = 2; createClone(); me = 3; createClone(); me = 0 }
function whenFlag() { hide(); rotStyle('all around'); spawn() }
function whenClone() {
  while (true) {
    if (me == 4) {
      // 連段奧義橫幅：從自己那一側滑進來、停一下、淡出
      if (!VIEW || FIN_T <= 0) hide();
      else { let k = FIN_T / 60, al = Math.min(1, k * 4, (1 - k) * 8), sl = Math.min(1, (1 - k) * 6), sd = FIN_SIDE ? -1 : 1; costume(join('finb', FIN_LI)); setSize(100); pointDir(90); setEffect('ghost', 100 - 100 * al); gotoXY((1 - sl) * sd * -240, -180 + (540 - 162) * .5); show(); front() }
    } else if (me == 5) {
      // 全畫面閃光
      if (!VIEW || FL_t <= 0) hide();
      else { costume(FL_c); setSize(100); pointDir(90); gotoXY(0, 0); setEffect('ghost', 100 - 100 * FL_a * FL_t / FL_m); show(); front() }
    } else if (!VIEW || SUP_T <= 0) hide();
    else {
      let k = SUP_T / 51, sd = SUP_SIDE ? -1 : 1, e = 1 - k;
      if (me == 1) { costume('dark'); setSize(100); gotoXY(0, 0); setEffect('ghost', 100 - 62 * Math.min(1, k * 3)); pointDir(90) }
      else if (me == 2) { costume(join('cine', SUP_LI, '_', SUP_SIDE)); setSize(100); pointDir(90); gotoXY(0, -180 + (540 - (270 - 30)) * .5); setEffect('ghost', 100 - 100 * Math.min(1, k * 4)) }
      else { costume(join('sn', SUP_NAME)); setSize(100); pointDir(90 + 4.58 * sd); let tx = sd * (130 - e * 30); gotoXY(tx * .5, -180 + (540 - (270 - 30 + 2)) * .5); setEffect('ghost', 100 - 100 * Math.min(1, k * 4)) }
      show(); front();
    }
  }
}
// @sprite 出場
// 出場畫面（原版 vsScreen）：左右兩邊角色從外側滑入，中間 VS
let me = 0;
function spawn() { me = 4; createClone(); me = 1; createClone(); me = 2; createClone(); me = 3; createClone(); me = 5; createClone(); me = 6; createClone(); me = 0 }
function whenFlag() { hide(); spawn() }
function whenClone() {
  while (true) {
    if (!VIEW || G_vs <= 0) hide();
    else {
      let t = G_vm - G_vs, e = Math.min(1, t / 16), o = Math.min(1, G_vs / 12);
      setEffect('ghost', 100 - 100 * o);
      if (me == 4) { costume('dark'); setSize(100); gotoXY(0, 0) }
      else if (me >= 5) {
        // 街機的對白：P1 先說、P2 接著說
        if (!ARC_ON) { hide(); return }
        let k = me - 5, al = Math.max(0, Math.min(1, (t - 20 - k * 45) / 10));
        costume(k ? ARC_D2 : ARC_D1); setSize(100); gotoXY(0, 0); setEffect('ghost', 100 - 100 * al * o);
      }
      else if (me == 3) { costume('vslogo'); setSize(100 * (1 + Math.max(0, 1 - t / 10) * 1.4)); gotoXY(0, 0) }
      else { let f = me == 1 ? p1 : p2; costume(join('vs', f.ch - 1, '_', me - 1)); setSize(100); gotoXY((me == 1 ? -1 : 1) * (1 - e) * 150, 0) }
      show(); front();
    }
  }
}
// @sprite 介面
// 血條、氣槽、防禦耐久、頭像、名字、勝場、爆氣／衝刺／奧義圖示、連段數（照原版 artHud 的位置）
// 每個零件一個分身：me＝零件編號（奇數 P1、偶數 P2）；上方零件放在舞台頂端 90 像素，氣槽放在畫面底部
// 數字與名字一段一段拼（寬度清單是原版字型量出來的，單位：原版像素）
let me = 0;
function spawn() { let r = 1; while (r <= 50) { me = r; createClone(); r++ } me = 0 }
function whenFlag() { hide(); spawn() }
function topXY(x, y, k) { gotoXY((k ? 960 - x : x) * .5 - 240, 180 - y * .5) }
function botXY(x, y, k) { gotoXY((k ? 960 - x : x) * .5 - 240, -180 + (540 - y) * .5) }
function at(x, y) { gotoXY(x * .5 - 240, 180 - y * .5) }
function namePre(k) { if (!k) return 0; if (G_mode == 1) return 2; if (G_mode == 3) return 3; return 1 }
function nameTag(f, k) { if (f.sm) return 'sm'; if (k && G_mode == 1 && f.aipt != 'bal' && f.aipt != 'boss') return f.aipt; return '' }
function nameW(f, k) { let t = nameTag(f, k), w = PREW[namePre(k) + 1] + CNW[f.ch]; if (f.sty) w += STYW[f.ch]; if (t != '') w += TAGW[TAGK.indexOf(t)]; return w }
function hudOne() {
  let k = (me + 1) % 2, f = k ? p2 : p1, o = k ? p1 : p2, role = me - k, fl = G_frame % 16 < 8, mh = f.ch.hp * f.hm;
  pointDir(k && role <= 9 ? -90 : 90);
  if (role == 1) { costume('hpframe'); topXY(426, 30, k) }
  else if (role == 3) { costume(join('lag', Math.round(Math.max(0, Math.min(1, f.lag / mh)) * 50))); topXY(426, 30, k) }
  else if (role == 5) { let r = Math.max(0, Math.min(1, f.hp / mh)); costume(join(r < .3 ? (fl ? 'lf' : 'lo') : 'hp', Math.round(r * 50))); topXY(426, 30, k) }
  else if (role == 7) { let g = Math.max(0, f.gd) / 100; costume(join(g < .35 ? (fl ? 'gf' : 'gl') : 'gd', Math.round(g * 25))); topXY(426, 58, k) }
  else if (role == 9) { costume(join('pbox', f.ch - 1)); topXY(426, 30, k) }
  else if (role == 11 || role == 13) { let j = (role - 11) / 2; if (j >= G_ft) { hide(); return } costume(j < f.wins ? 'win1' : 'win0'); topXY(426 - 12 - j * 22, 76, k) }
  else if (role == 15) { costume(f.bu ? 'bu1' : 'bu0'); topXY(240, 61, k) }
  else if (role == 17) { costume(join('dc', f.dcd > 0 ? Math.ceil(f.dcd / f.dcm * 8) : 0)); at(k ? 742 : 218, 61) }
  else if (role == 19) { if (f.ch.boss) { hide(); return } costume(f.fu ? 'fi0' : 'fi1'); at(k ? 698 : 262, 61) }
  else if (role == 21 || role == 23) { let j = (role - 21) / 2, v = Math.max(0, Math.min(1, (f.mt - 50 * j) / 50)); costume(v >= 1 ? (fl ? 'mtfl' : 'mt25') : join('mt', Math.round(v * 25))); botXY(72 + j * 120, 506, k) }
  else if (role == 25) { costume(join('lv', Math.floor(f.mt / 50))); pointDir(90); botXY(48, 516, k) }
  else if (role >= 27 && role <= 33) {
    // 名字：前綴＋角色名＋流派＋標籤，P1 靠左、P2 靠右
    let x0 = k ? 856 - nameW(f, k) : 104, p = namePre(k), t = nameTag(f, k), x = x0;
    pointDir(90);
    if (role == 27) costume(join('pre', p));
    else if (role == 29) { costume(join('cn', f.ch - 1)); x = x0 + PREW[p + 1] }
    else if (role == 31) { if (!f.sty) { hide(); return } costume(join('sty', f.ch - 1)); x = x0 + PREW[p + 1] + CNW[f.ch] }
    else { if (t == '') { hide(); return } costume(join('tag_', t)); x = x0 + PREW[p + 1] + CNW[f.ch] + (f.sty ? STYW[f.ch] : 0) }
    at(x, 71);
  }
  else if (role >= 35 && role <= 47) {
    // 連段數：「12 HITS」＋「35 DMG」；P2 靠右、HITS 在數字左邊
    if (o.combo < 2) { hide(); return }
    let n = Math.min(99, o.combo), d1 = Math.floor(n / 10), d0 = n % 10, wn = (d1 ? CGW[d1 + 1] : 0) + CGW[d0 + 1], dm = Math.min(999, Math.round(o.cd));
    let e2 = Math.floor(dm / 100), e1 = Math.floor(dm / 10) % 10, e0 = dm % 10, wd = (e2 ? CSW[e2 + 1] : 0) + (e2 || e1 ? CSW[e1 + 1] : 0) + CSW[e0 + 1] + 4 + DMGLW;
    let x = k ? 920 - wn : 40, hx = k ? x - 6 - HITSW : x + wn + 6, xd = k ? 920 - wd : 40;
    pointDir(90);
    if (role == 35) { if (!d1) { hide(); return } costume(join('cg', d1)); at(x, 166) }
    else if (role == 37) { costume(join('cg', d0)); at(x + (d1 ? CGW[d1 + 1] : 0), 166) }
    else if (role == 39) { costume('hits'); at(hx, 172) }
    else if (role == 41) { if (!e2) { hide(); return } costume(join('cs', e2)); at(xd, 197) }
    else if (role == 43) { if (!e2 && !e1) { hide(); return } costume(join('cs', e1)); at(xd + (e2 ? CSW[e2 + 1] : 0), 197) }
    else if (role == 45) { costume(join('cs', e0)); at(xd + (e2 ? CSW[e2 + 1] : 0) + (e2 || e1 ? CSW[e1 + 1] : 0), 197) }
    else { costume('dmgl'); at(xd + wd - DMGLW, 197) }
  }
  else if (me == 49) { pointDir(90); costume('timer'); topXY(480, 45, 0) }
  else { hide(); return }
  show();
}
function whenClone() {
  rotStyle('left-right');
  while (true) { if (!VIEW || G_vs > 0) hide(); else hudOne() }
}
// @sprite 計時
// 計時器數字（兩位數置中；最後 10 秒紅色閃爍；訓練模式 ∞）
let me = 0;
function spawn() { me = 1; createClone(); me = 2; createClone(); me = 0 }
function whenFlag() { hide(); spawn() }
function whenClone() {
  while (true) {
    if (!VIEW || G_vs > 0) hide();
    else {
      let t = Math.max(0, G_time), d1 = Math.floor(t / 10), d0 = t % 10, red = G_time <= 10 && G_mode != 3 && G_frame % 20 < 10, w = (d1 ? TDW[d1 + 1] : 0) + TDW[d0 + 1], x = 480 - w / 2;
      if (G_mode == 3) { if (me == 1) { costume('tminf'); gotoXY((480 - INFW / 2) * .5 - 240, 180 - 48 * .5); show() } else hide() }
      else if (me == 1) { if (!d1) hide(); else { costume(join(red ? 'tdr' : 'td', d1)); gotoXY(x * .5 - 240, 180 - 48 * .5); show() } }
      else { costume(join(red ? 'tdr' : 'td', d0)); gotoXY((x + (d1 ? TDW[d1 + 1] : 0)) * .5 - 240, 180 - 48 * .5); show() }
      front();
    }
  }
}
// @sprite 選單
// 選單元件：舞台把要顯示的造型、位置、大小放進 UI_ 清單，這裡照著顯示；點到哪個就把編號放進 CLICK
let me = 0;
function spawn() { let j = 1; while (j <= 70) { me = j; createClone(); j++ } me = 0 }
function whenFlag() { hide(); spawn() }
function whenClone() {
  while (true) {
    if (me > UIN) hide();
    else { costume(UI_c[me]); setSize(UI_s[me]); gotoXY(UI_x[me], UI_y[me]); setEffect('ghost', UI_g[me]); show() }
  }
}
function whenClicked() { if (me > 0 && me <= UIN) CLICK = me }
// @sprite 特效
// 特效翻頁動畫：每格分身播一個（舞台的 FX_ 清單），往左時左右翻轉
let me = 0;
function spawn() { let j = 1; while (j <= 24) { me = j; createClone(); j++ } me = 0 }
function whenFlag() { hide(); rotStyle('left-right'); spawn() }
function whenClone() {
  while (true) {
    let i = Math.floor(FX_t[me] / FX_s[me]);
    if (!VIEW || i >= FX_n[me]) hide();
    else { costume(join(FX_k[me], '_', i)); setSize(100 * CAMZ); pointDir(FX_d[me] < 0 ? -90 : 90); gotoXY((FX_x[me] - CAML) * CAMK - 240 + SHX, -180 + (540 - FX_y[me]) * CAMK + SHY); show() }
  }
}
// @sprite 判定框
// 訓練模式的判定框：受擊框（藍）與攻擊框（紅），大小用預先做好的外框造型
let me = 0;
function spawn() { me = 1; createClone(); me = 2; createClone(); me = 3; createClone(); me = 4; createClone(); me = 0 }
function whenFlag() { hide(); spawn() }
function boxAt(c, w, h, x, y) { costume(join(c, Math.max(4, Math.min(320, Math.round(w / 4) * 4)), '_', Math.round(h / 4) * 4)); setSize(100 * CAMZ); gotoXY((x - CAML) * CAMK - 240 + SHX, -180 + (540 - y) * CAMK + SHY); show() }
function whenClone() {
  while (true) {
    if (!VIEW || !TR_HB || G_mode != 3) hide();
    else {
      let f = me % 2 ? p1 : p2, s = f.sc ? f.sc : 1, a = f.atk;
      if (me <= 2) { let hh = (f.st == 'block' && f.bc) || (a && (a.key == 'sweep' || a.low)) ? 85 : 115; boxAt('hu', 48 * s, hh * s, f.x, f.y - hh * s / 2) }
      else if (f.st == 'atk' && a && f.t > a.su && f.t <= a.su + a.ac && !a.counter && !a.nohit && a.type != 'proj' && a.type != 'strike') {
        if (a.around) boxAt('hb', a.r * 2, 100, f.x, f.y + a.h);
        else boxAt('hb', Math.abs(a.r - 18), 48, f.x + f.dir * (18 + a.r) / 2, f.y + a.h);
      } else hide();
    }
  }
}
