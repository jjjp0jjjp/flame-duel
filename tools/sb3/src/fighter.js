// ===== 戰鬥核心：角色（逐行移植自 src/js/13-fighter.js、12c-routes.js 的判定部分）=====
// 寫法：f.x ＝ 清單 F_x 的第 f 項（f 是角色欄位編號 1～4）；a.su ＝ 清單 M_su 的第 a 項（a 是招式編號）
// 原版的 null 用 0（招式）或 ''（按鍵緩衝），陣列用字串（cl＝'|lp|hp|'），物件拆成數個欄位
let ATKN = 0;      // 每次換招式就加 1：原版用「同一個物件」判斷是不是同一次出招，這裡比對序號
let U0 = 0, U1 = 0, U2 = 0, U3 = 0, V0 = 0, V1 = 0, V2 = 0, V3 = 0;

function mvOf(f, k) { return MID[((f.ch - 1) * 2 + f.sty) * NK + KEYS.indexOf(k)] }

// 建立角色（原版 constructor）：不會被 reset() 清掉的欄位都在這裡歸零
function fNew(f, ch, side) {
  f.ch = ch; f.side = side; f.wins = 0;
  f.ait = 0; f.aimv = 0; f.aiblk = 0; f.aiact = 0;
  f.sc = ch.sc; f.pz = 0; f.pzc = 0; f.pw = 0; f.wk = 0; f.sl = 0; f.pf = 0; f.pfw = 0; f.tb = 0;
  f.hm = 1; f.sty = 0; f.sdm = 1; f.smg = 1; f.sspd = 1; f.sm = 0; f.pdc = 0; f.pls = 0; f.pth = 0; f.pmt = 0; f.pbu = 0; f.pfn = 0; f.pf2c = 0; f.prw = 0; f.pfd = 0; f.rv = 0; f.parm = 0;
  f.hzh = -1; f.rnt = -1; f.rnc = 0; f.bf = 0; f.boss = 0;
  f.aitk = 0; f.aibdr = 0; f.aibd = 0; f.hjmp = 0; f.hthr = 0; f.hprj = 0; f.hblk = 0; f.aioa = 0; f.aijc = 0; f.aiok = 0; f.aidone = 0; f.airca = 0; f.aircn = 0; f.aipfw = 0; f.aipa = 0; f.aipp = 0;
  f.aiaj = 0; f.aibw = 0; f.aiuh = 0; f.aikata = 0; f.aikn = 0; f.aif2 = 0; f.aif2go = 0; f.airqk = 0; f.airgo = 0; f.aipt = 'bal'; f.aact = 0; f.aivn = -1; f.aivd = 0; f.airn = -1; f.airg = 0;
  f.aicd = 0; f.aiba = 0; f.aibk = 0; f.aiblo = 0;
  f.r3a = 0; f.r3b = 0; f.r3c = 0; f.rcq = 0; f.pu = 0; f.dly = 0; f.tch = 0; f.nt = 0; f.bc = 0; f.wb = 0; f.hc = 0; f.hlt = 0; f.pd = 0; f.dj = 0; f.rps = 0; f.atkn = 0; f.alt = 0; f.tint = 0;
  fReset(f);
}
function fReset(f) {
  f.x = f.side ? W / 2 + 170 : W / 2 - 170; f.y = GY; f.vx = 0; f.vy = 0; f.dir = f.side ? -1 : 1; f.hp = f.ch.hp * f.hm; f.lag = f.hp; f.mt = f.pmt;
  f.st = 'idle'; f.t = 0; f.atk = 0; f.hit = 0; f.stun = 0; f.combo = 0; f.cd = 0; f.walk = 0; f.flash = 0; f.kt = 0; f.kd = 0; f.dt = 0; f.dd = 0; f.dcd = 0; f.dcm = 1;
  f.fu = 0; f.fn = 0; f.f2q = 0; f.rp = 0; f.rpt = 0; f.pfx = 0; f.sr = 0; f.srt = 0; f.s3 = 0; f.inv = 0; f.bufm = ''; f.buft = 0; f.cl = '|'; f.dbon = 0; f.dbd = 0; f.dbt = 0;
  f.jb = 0; f.jh = 0; f.phon = 0; f.bu = f.pbu ? f.pbu : 1; f.gd = 100; f.gbt = 99;
}
// 受擊框 → U0..U3；攻擊框 → V0..V3
function hurtBox(f) {
  let s = f.sc ? f.sc : 1, hh = 115;
  if ((f.st == 'block' && f.bc) || (f.atk && (f.atk.key == 'sweep' || f.atk.low))) hh = 85;
  U0 = f.x - 24 * s; U1 = f.y - hh * s; U2 = f.x + 24 * s; U3 = f.y;
}
function hitBox(f, a) {
  if (a.around) { V0 = f.x - a.r; V1 = f.y + a.h - 50; V2 = f.x + a.r; V3 = f.y + a.h + 50; return }
  let x1 = f.x + f.dir * 18, x2 = f.x + f.dir * a.r;
  V0 = Math.min(x1, x2); V1 = f.y + a.h - 24; V2 = Math.max(x1, x2); V3 = f.y + a.h + 24;
}
function passThru(sa, sb) { let sg = sb.x >= sa.x ? 1 : -1; sa.x = Math.max(40, Math.min(W - 40, sb.x + sg * 62)); sa.vx = 0 }
function routeKey(ch, n) { return RT[(ch - 1) * RL + n] }
function sroute(ch, n) { return SRT[(ch - 1) * SRL + n] }

function pick(f, i, g) {
  let fw = f.dir > 0 ? i.r : i.l, bk = f.dir > 0 ? i.l : i.r, dn = i.d;
  // 簡易操作：路線已打中第一招時，連按攻擊鍵自動出路線的下一招
  if (f.sm && g && !dn && !fw && !bk && (i.lp || i.hp || i.lk || i.hk) && !f.fu && f.rp > 0 && f.rpt > 0 && (f.st != 'atk' || f.hit)) { if (!f.ch.boss && f.rp < RL) return routeKey(f.ch, f.rp + 1) }
  if (f.sm && g && f.st == 'atk' && f.atk && !dn && !fw && !bk && (i.lp || i.hp || i.lk || i.hk)) {
    let j = SMC_K.indexOf(f.atk.key);
    if (j > 0) { let nx = SMC_V[j]; if (nx != 'sp' || f.mt >= 50) return nx }
  }
  if (i.sp) { if (dn) return 'ex'; if (!g && f.ch.asp) return 'asp'; if (fw) return 'sp2'; if (bk) return 'sp3'; return 'sp' }
  if (i.th && g) { if (dn && f.ch.sp4) return 'sp4'; if (bk) return 'th2'; return 'th' }
  if (g) {
    if (i.hk) { if (dn) return 'sweep'; if (fw) return 'spin'; if (bk) return 'flip'; return 'hk' }
    if (i.hp) { if (dn) return 'dhp'; if (fw) return 'lunge'; if (bk) return 'bhp'; return 'hp' }
    if (i.lk) { if (dn) return 'dlk'; if (fw) return 'push'; return 'lk' }
    if (i.lp) { if (dn) return 'upper'; if (fw) return 'jab'; if (bk) return 'blp'; return 'lp' }
  } else {
    if (i.hk) { if (dn) return 'dive'; return 'ak' }
    if (i.hp) return 'ahp';
    if (i.lk) { if (dn) return 'dive'; return 'ak' }
    if (i.lp) return 'ap';
  }
  return '';
}
// 取消規則
function cc(f, a, m) {
  if (contains(f.cl, join('|', m, '|'))) return 0;
  if (a.cn == 4) return m == 'ex';
  if (a.cn == 3) return m == 'ap' || m == 'ak' || m == 'ex' || m == 'asp';
  return a.cn != 0 && m != a.key && m != 'th' && m != 'th2' && m != 'ap' && m != 'ak' && m != 'dive' && (m == 'sp' || m == 'sp2' || m == 'sp3' || m == 'sp4' || m == 'ex' || m == 'upper' || a.cn == 1);
}
// 迅移取消：輕拳＋重拳＋輕腳 4 幀內同時按
function rcIn(f, i) {
  if (i.lp) f.r3a = 4; else if (f.r3a > 0) f.r3a--;
  if (i.hp) f.r3b = 4; else if (f.r3b > 0) f.r3b--;
  if (i.lk) f.r3c = 4; else if (f.r3c > 0) f.r3c--;
  if (f.r3a && f.r3b && f.r3c && (i.lp || i.hp || i.lk)) { f.r3a = 0; f.r3b = 0; f.r3c = 0; return 1 }
  return 0;
}
function setBuf(f, m) {
  let b = f.bufm;
  if (b != '' && (b == 'sp' || b == 'sp2' || b == 'sp3' || b == 'sp4' || b == 'ex' || b == 'asp' || b == 'upper') && !(m == 'sp' || m == 'sp2' || m == 'sp3' || m == 'sp4' || m == 'ex' || m == 'asp' || m == 'upper') && f.buft >= 7) return;
  f.bufm = m; f.buft = 10;
}
function dashGo(f, s, cd) {
  let v = 0;
  if (!MU2) v = Math.round((cd ? cd : DCD) * (f.pdc ? f.pdc : 1) * (f.ch.dcr ? f.ch.dcr : 1));
  f.dcd = v; f.dcm = v ? v : 1;
  fxGhost(f);
  f.st = 'dash'; f.dt = 13; f.dd = s; f.inv = s != f.dir ? 7 : 0; f.vx = s * 8.5;
  fxSpark(f.x, GY - 4, '#b9a8d8', 6); sfx('dash');
}
// 超奧義連招：出招就記錄（空放也算）
function superStep(f, m) {
  if (f.ch.boss || f.s3) return;
  let n = f.sr;
  if (n > 0 && n < SRL && f.srt > 0 && sroute(f.ch, n + 1) == m) { f.sr = n + 1; f.srt = SRW }
  else if (sroute(f.ch, 1) == m) { f.sr = 1; f.srt = SRW }
  else { f.sr = 0; f.srt = 0 }
}
function superReady(f) { return !f.ch.boss && !f.s3 && f.sr == SRL - 1 && f.srt > 0 }
// 連段奧義：路線的招式依序「打中」就前進一格
function routeHit(f, a, o) {
  if (f.ch.boss || f.fu || a.fin || f.hc != 1 || o.st != 'hit') return;
  let k = a.key, n = f.rp, w = RPW * (f.prw ? f.prw : 1);
  if (n > 0 && n < RL && f.rpt > 0) { if (routeKey(f.ch, n + 1) == k) { f.rp = n + 1; f.rpt = w; f.rps++ } }
  else if (routeKey(f.ch, 1) == k) { f.rp = 1; f.rpt = w; f.rps++ }
}
function routeDone(f) { return !f.ch.boss && f.rp >= RL }
function routeProg(f) { if (f.ch.boss || f.fu || f.rpt <= 0) return 0; return Math.min(RL, f.rp) }
// 極・奧義／超奧義開場鎖定：把對手拉到身前的地面，維持挨打
function finLock(f, o) {
  f.dir = o.x >= f.x ? 1 : -1;
  o.x = Math.max(40, Math.min(W - 40, f.x + f.dir * 70));
  if (Math.abs(o.x - f.x) < 50) f.x = Math.max(40, Math.min(W - 40, o.x - f.dir * 70));
  o.y = GY; o.vy = 0; o.vx = 0; o.kd = 0; o.st = 'hit'; o.stun = Math.max(o.stun, 40); o.dir = -f.dir;
}

function start(f, m, nf) {
  if (!nf && m == 'ex' && f.mt < 100 && f.mt >= 50) m = 'sp';
  if (m == 'sp' && superReady(f)) { m = 'sup'; f.sr = 0; f.srt = 0 }
  let a = mvOf(f, m), air = f.y < GY - 2 ? 1 : 0;
  if (!a) { f.bufm = ''; return 0 }
  let ba = KEY_bair[KEYS.indexOf(m)];
  if (m != 'burst' && ba != -1 && ba != air) { f.bufm = ''; return 0 }
  if (a.cost) {
    let c = a.fin == 2 && f.pf2c ? f.pf2c : a.cost;
    if (f.mt < c) { f.bufm = ''; return 0 }
    f.mt -= c;
  }
  if (!a.fin && !a.sup) superStep(f, m);
  if (a.sup) fxSupRush(f);
  if (a.selfd && f.hp > 1) { f.hp = Math.max(1, f.hp - a.selfd); fxSelf(f, a.selfd) }
  f.st = 'atk'; f.atk = a; ATKN++; f.atkn = ATKN; f.t = 0; f.hit = 0; f.hc = 0; f.f2q = 0; f.hlt = 0; f.pd = 0; f.bufm = '';
  if (nf) f.cl = join(f.cl, m, '|'); else f.cl = join('|', m, '|');
  if (!air) f.vx = 0;
  if (a.ex) { G_hitstop = 24; supShow(f, a); G_shake = 10; sfx('super') }
  else if (m == 'hp' || m == 'hk' || m == 'lunge' || m == 'spin' || m == 'upper' || m == 'sweep' || m == 'th' || m == 'th2' || m == 'dhp' || m == 'bhp' || m == 'ahp') sfx('heavy');
  else sfx('swoosh');
  return 1;
}

function fUpdate(f, i, o) {
  let g = f.y >= GY ? 1 : 0, wasAir = 1 - g;
  if (f.flash > 0) f.flash--;
  if (f.dcd > 0) f.dcd--;
  if (f.rpt > 0) { f.rpt--; if (f.rpt <= 0) f.rp = 0 }
  if (f.srt > 0) { f.srt--; if (f.srt <= 0) f.sr = 0 }
  let upE = i.u && !f.pu ? 1 : 0;
  f.pu = i.u;
  if (f.jb > 0) f.jb--;
  if (upE) f.jb = 8;
  if (i.dash) { f.dbon = 1; f.dbd = i.dash; f.dbt = 8 } else if (f.dbon) { f.dbt--; if (f.dbt <= 0) f.dbon = 0 }
  if (f.lag > f.hp) f.lag = Math.max(f.hp, f.lag - .35);
  if (f.pz > 0) { f.pz--; if (f.hp > 1) f.hp = Math.max(1, f.hp - .07) }
  if (f.pw > 0) f.pw--;
  if (f.pfx > 0) f.pfx--;
  if (f.wk > 0) f.wk--;
  if (f.sl > 0) f.sl--;
  // 精準招架：按「前」的瞬間開始的幾幀內被打中就招架
  let fwN = f.dir > 0 ? i.r : i.l;
  if (fwN && !f.pfw && g && (f.st == 'idle' || f.st == 'walk' || (f.st == 'block' && f.stun == 0))) f.pf = (f.ch.pfw ? f.ch.pfw : 7) * (f.pfx > 0 ? 2 : 1);
  else if (f.pf > 0) f.pf--;
  f.pfw = fwN;
  if (f.kd && !g && (i.lp || i.hp || i.lk || i.hk)) f.tb = 10; else if (f.tb > 0) f.tb--;
  if (f.st == 'block') f.gbt = 0; else { f.gbt++; if (f.gbt > 60 && f.gd < 100) f.gd = Math.min(100, f.gd + .25) }
  // 爆氣
  if (f.bu && f.st == 'hit' && i.th && i.sp) { f.bu--; f.stun = 0; f.kd = 0; f.st = 'idle'; f.vy = Math.min(f.vy, 0); f.bufm = ''; start(f, 'burst', 0); f.bufm = ''; fxBurst(f) }
  // 迅移取消
  let rc = 0, rq = rcIn(f, i);
  if (f.rcq) rq = 1;
  f.rcq = 0;
  if (rq && f.st == 'atk' && f.atk && f.atk.key != 'burst' && !f.atk.throw && f.mt >= 50) {
    rc = 1;
    let hit = f.hit;
    f.mt -= 50; f.atk = 0; f.st = 'idle'; f.t = 0; f.cl = '|'; f.bufm = ''; f.hit = 0; f.hc = 0;
    f.vx = g ? 0 : f.vx * .3;
    if (!g) f.vy = Math.min(f.vy, -2);
    if (hit && o.st == 'hit') o.stun += 10;
    fxRc(f);
  }
  if (f.st != 'ko' && !rc) {
    let m = pick(f, i, g);
    if (m != '') setBuf(f, m);
    else if (f.bufm != '' && !(f.st == 'down' && f.dt <= 14)) { f.buft--; if (f.buft <= 0) f.bufm = '' }
  }
  if (f.jh) { if (g && f.vy >= 0) f.jh = 0; else if (!i.u && f.vy < -6) { f.vy *= .6; f.jh = 0 } }
  if (f.st == 'ko') f.kt++;
  else if (f.st == 'win') { f.vx *= .8; f.kt++ }
  else if (f.st == 'down') {
    if (i.d && !f.dly && !f.tch && f.dt == 10) { f.dt += 18; f.dly = 1 }
    f.dt--; f.vx *= .85;
    if (f.dt <= 0) { f.dly = 0; f.tch = 0 }
    if (f.dt <= 0) {
      f.st = 'idle';
      let b = f.bufm;
      if (b != '' && b != 'ap' && b != 'ak' && b != 'dive' && b != 'asp') { f.dir = o.x >= f.x ? 1 : -1; start(f, b, 0) }
    }
  }
  else if (f.stun > 0) {
    if (f.st == 'block') f.bc = i.d ? 1 : 0;
    f.stun--;
    if (f.stun == 0) { if (f.st == 'hit') f.st = 'idle'; f.combo = 0; f.cd = 0 }
    f.vx *= .88;
  }
  else if (f.st == 'atk') atkTick(f, i, o, g);
  else if (f.st == 'dash') {
    f.dt--;
    if (f.inv > 0) f.inv--;
    if (f.dt % 3 == 0) fxSpark(f.x, GY - 4, '#b9a8d8', 2);
    if (f.dt % 3 == 1) fxGhost(f);
    let ok = 0;
    if (f.dt <= 9 && f.bufm != '') ok = start(f, f.bufm, 0);
    if (!ok && f.dt <= 0) { f.st = 'idle'; f.vx *= .3 }
  }
  else {
    if (g) f.dir = o.x >= f.x ? 1 : -1;
    let ok = 0;
    if (f.bufm != '') ok = start(f, f.bufm, 0);
    if (!ok) {
      if ((i.dash || f.dbon) && g && !(f.dcd > 0)) { let dd = i.dash ? i.dash : f.dbd; f.dbon = 0; dashGo(f, dd, 0) }
      else {
        f.st = 'idle';
        let mv = i.r - i.l, back = f.dir > 0 ? i.l : i.r;
        if (g && (i.d || (back && ((o.st == 'atk' && Math.abs(o.x - f.x) < 190) || projNear(f))))) { f.st = 'block'; f.bc = i.d ? 1 : 0; f.vx *= .6 }
        else {
          f.vx = mv * f.ch.spd * f.sspd * (f.sl > 0 ? .55 : 1) * (g ? (mv && (mv > 0) != (f.dir > 0) ? .85 : 1) : .9 * (f.ch.am ? f.ch.am : 1));
          if (mv && g) { f.st = 'walk'; f.walk += .25 }
          if ((i.u || f.jb > 0) && g) { f.jb = 0; f.vy = -f.ch.jmp; f.dj = 0; f.jh = 1; sfx('jump') }
          else if (upE && f.ch.dj && !f.dj && !g) { f.vy = -f.ch.jmp * .85; f.dj = 1; fxSpark(f.x, f.y, '#e3ccff', 8); fxRing(f.x, f.y, '#e3ccff'); sfx('jump') }
        }
      }
    }
  }
  f.x += f.vx; f.y += f.vy;
  if (f.y < GY || f.vy < 0) f.vy += MU1 ? .42 : .8;
  if (f.y >= GY) { f.y = GY; if (f.vy > 0) f.vy = 0 }
  if (wasAir && f.y >= GY) {
    f.dj = 0; sfx('land'); fxLand(f);
    if (f.st == 'atk' && f.atk && f.atk.quake) { projAdd(f.atk, 0, 1, 0, f.x - 40, GY - 18, -7, 0, f, 0, 0, 0, 0, 0, QUAKE_A, 30, 0, 1); projAdd(f.atk, 0, 1, 0, f.x + 40, GY - 18, 7, 0, f, 0, 0, 0, 0, 0, QUAKE_A, 30, 0, 1); G_shake = Math.max(G_shake, 8) }
    fxSpark(f.x, GY, '#b9a8d8', 6);
    f.wb = 0;
    if (f.kd && f.st != 'ko' && f.tb > 0 && !f.nt) { let rl = i.r - i.l; f.st = 'down'; f.dt = 14; f.tch = 1; f.kd = 0; f.stun = 0; f.atk = 0; f.tb = 0; f.vx = rl * 9; fxTech(f) }
    else if (f.kd && f.st != 'ko') { f.st = 'down'; f.dt = 40; f.kd = 0; f.stun = 0; f.atk = 0; G_shake = Math.max(G_shake, 6); fxRing(f.x, GY - 4, '#b9a8d8'); sfx('down') }
  }
  if (f.st == 'ko' && f.y >= GY) f.vx *= .9;
  f.x = Math.max(40, Math.min(W - 40, f.x));
  if (f.kd && f.st == 'hit' && !f.wb && f.y < GY && (f.x <= 40.5 || f.x >= W - 40.5) && Math.abs(f.vx) > 4) {
    f.wb = 1; f.vx = (f.x < W / 2 ? 1 : -1) * 3; f.vy = Math.min(f.vy, -6); G_shake = Math.max(G_shake, 8); fxWall(f); hzWall(f);
  }
}
// 攻擊中的每一幀（原版 update 的 atk 分支）
function atkTick(f, i, o, g) {
  let a = f.atk;
  f.t++;
  let b = f.bufm;
  // 極・奧義：奧義途中按過必殺就記住
  if (a.fin == 1 && b != '' && (b == 'sp' || b == 'sp2' || b == 'sp3' || b == 'sp4' || b == 'ex' || b == 'asp')) { f.f2q = 1; f.bufm = '' }
  // 超奧義突進衝中
  if (a.sup && f.hit && f.t > a.su && o.st == 'hit') { f.s3 = 1; finLock(f, o); start(f, 'fin3', 1); fxFin(f, 3); return }
  if (a.fin == 1 && f.f2q && f.mt >= (f.pf2c ? f.pf2c : 100) && f.hit && f.t > a.su && (!a.hits || f.hc >= a.hits) && (o.st == 'hit' || o.st == 'down')) { finLock(f, o); start(f, 'fin2', 1); fxFin(f, 2); return }
  // 連段奧義：路線最後一招打中就自動接出奧義
  if (f.hit && !f.fu && !a.fin && f.t > a.su && o.st == 'hit' && routeDone(f)) {
    f.fn++; f.fu = f.fn >= (f.pfn ? f.pfn : 1) ? 1 : 0; f.rp = 0; f.rpt = 0; f.bufm = ''; fxGhost(f);
    if (Math.abs(o.x - f.x) > 72) f.x = Math.max(40, Math.min(W - 40, o.x - f.dir * 72));
    o.vx = 0; start(f, 'fin', 1); G_hitstop = Math.max(G_hitstop, 16); fxFin(f, 1);
    if (G_tag) tagFin(f);
    return;
  }
  if (f.hit && f.bufm != '' && f.t > a.su && cc(f, a, f.bufm)) { if (start(f, f.bufm, 1)) { fxRing(f.x + f.dir * 30, f.y - 70, '#fff'); sfx('cancel'); return } }
  if (f.hit && f.dbon && !(f.dcd > 0) && a.cn >= 1 && a.cn <= 3 && f.t > a.su && g) { let dd = f.dbd; f.dbon = 0; f.atk = 0; f.cl = '|'; dashGo(f, dd, DCDC); fxRing(f.x, f.y - 60, '#7fe3ff'); sfx('cancel'); return }
  if (f.hit && a.cn == 2 && f.t > a.su && g && f.jb > 0) { f.jb = 0; f.atk = 0; f.st = 'idle'; f.cl = '|'; f.vy = -f.ch.jmp; f.jh = 1; f.dj = 0; fxRing(f.x, f.y - 20, '#7fe3ff'); sfx('jump'); return }
  fxMove(f, a, g);
  if (a.vx && f.t > a.su && f.t <= a.su + a.ac && !f.hit) f.vx = f.dir * a.vx; else if (g) f.vx *= .8;
  if (a.back && f.t == 1) { let aw = o.x >= f.x ? -1 : 1; fxTele(f); f.x = Math.max(50, Math.min(W - 50, f.x + aw * 200)); fxTele(f) }
  if (a.tele && f.t == a.su) { fxTele(f); f.x = Math.max(50, Math.min(W - 50, o.x + f.dir * 50)); f.dir = -f.dir; fxTele(f) }
  if (a.hop && f.t == 2 && g) { f.vy = a.hop; if (a.hvx) f.vx = f.dir * a.hvx }
  if (a.float && !g && f.t > a.su && f.t <= a.su + a.ac) f.vy = Math.min(f.vy, .6);
  if (a.heal && f.t == a.su) { f.hp = Math.min(f.ch.hp * f.hm, f.hp + a.heal); fxHeal(f, a.heal) }
  if (a.buff && f.t == a.su) { f.pw = a.buff; fxBuff(f) }
  if (a.pfx && f.t == a.su) { f.pfx = a.pfx; fxPfx(f) }
  if (a.dive && f.t >= a.su && !g) { f.vy = Math.max(f.vy, 12); f.vx = f.dir * 5 }
  if (a.lift && f.t == a.su + 1 && g) { f.vy = a.lift; f.vx = f.dir * 2.5; sfx('lift') }
  if (a.type == 'proj' && (f.t == a.su || (a.n2 && f.t == a.su + 9))) projSpawn(f, a);
  if (a.type == 'strike' && f.t == a.su) strikeSpawn(f, a, o);
  if (a.type != 'proj' && a.type != 'strike' && !a.counter && !a.nohit && f.t > a.su && f.t <= a.su + a.ac && (!f.hit || (a.hits && f.hc < a.hits && f.t - f.hlt >= (a.gap ? a.gap : 4))) && !f.phon && !f.pd) tryHit(f, o);
  if ((a.air && g && f.t > a.su + 1) || f.t >= a.su + a.ac + a.rc) { f.st = 'idle'; f.atk = 0 }
}
function tryHit(f, o) {
  if (o.st == 'ko') return;
  hitBox(f, f.atk); hurtBox(o);
  if (V0 < U2 && V2 > U0 && V1 < U3 && V3 > U1) { f.phon = 1; f.pha = f.atk; f.phx = f.x; f.phn = f.atkn }
}
// 被打：回傳 0＝沒打到、1＝打到（含被擋）、2＝被精準招架
function getHit(f, src, a, px) {
  if (f.st == 'down' || f.st == 'ko' || (f.st == 'dash' && f.inv > 0)) return 0;
  if (f.atk && f.atk.inv) { if (f.t <= (f.atk.iv ? f.atk.iv : f.atk.su + 3)) return 0 }
  if (a.throw && (f.y < GY || f.st == 'hit')) return 0;
  if (f.pf > 0 && !a.throw && f.y >= GY && (f.st == 'idle' || f.st == 'walk' || f.st == 'block')) {
    f.pf = 0; f.stun = 0; f.st = 'idle'; f.mt = Math.min(100, f.mt + (f.ch.pmg ? f.ch.pmg : 8)); G_hitstop = Math.max(G_hitstop, 14); fxParry(f, px); return 2;
  }
  if (f.st == 'atk' && f.atk && f.atk.counter && f.t > f.atk.su && f.t <= f.atk.su + f.atk.ac && !a.throw) {
    let cd = f.atk.ctrId;
    fxCtr(f);
    f.atk = cd; ATKN++; f.atkn = ATKN; f.t = cd.su; f.hit = 0; f.hc = 0; f.hlt = cd.su; f.cl = join(f.cl, 'ctr|'); f.dir = px >= f.x ? 1 : -1;
    if (Math.abs(src.x - f.x) < 140 && src.st != 'ko' && src.st != 'down') { if (getHit(src, f, f.atk, f.x)) { f.hit = 1; f.hc = 1 } }
    G_hitstop = Math.max(G_hitstop, 10); return 1;
  }
  // 拆投
  if (a.throw && (a.key == 'th' || a.key == 'th2') && ((f.st == 'atk' && f.atk && (f.atk.key == 'th' || f.atk.key == 'th2')) || (f.bufm != '' && (f.bufm == 'th' || f.bufm == 'th2') && f.buft >= 5))) {
    let sg = f.x >= px ? 1 : -1;
    f.vx = sg * 7; src.vx = -sg * 7; f.stun = 14; src.stun = 14; f.st = 'hit'; src.st = 'hit'; f.atk = 0; src.atk = 0; f.bufm = ''; src.bufm = '';
    fxRing(f.x, f.y - 70, '#fff'); fxText(f.x, f.y - 130, 'TECH!', '#7ec8ff'); sfx('block'); G_hitstop = Math.max(G_hitstop, 6); return 1;
  }
  // 霸體
  if (f.st == 'atk' && f.atk && ((f.ch.armor && (f.atk.key == 'hp' || f.atk.key == 'hk')) || f.atk.arm || f.parm) && f.t <= f.atk.su && !a.throw) {
    f.hp = Math.max(1, f.hp - a.d * (f.ch.ar ? f.ch.ar : .5)); fxSpark(f.x, f.y - 80, '#ffd23d', 8); fxRing(f.x, f.y - 80, '#ffd23d'); sfx('block'); G_hitstop = Math.max(G_hitstop, 4); return 1;
  }
  let sgn = f.x >= px ? 1 : -1;
  // 上下段：中段（含跳躍攻擊）蹲著擋不住，下段站著擋不住
  let hi = a.ovh || (src.y < GY - 2 && !a.mk), lo = a.low || a.key == 'sweep', mis = f.st == 'block' && ((hi && f.bc) || (lo && !f.bc));
  if (mis) fxText(f.x, f.y - 150, hi ? '中段！' : '下段！', hi ? '#ffd23d' : '#7ec8ff');
  if (!a.throw && !mis && f.st == 'block' && f.y >= GY && f.dir * (px - f.x) > 0) {
    if (TUT_ON && f == p1) TUT_BLK++;
    f.gd -= a.d * 2.2 * (a.gb ? 2 : 1);
    if (f.gd <= 0) { f.gd = 60; f.stun = 40; f.st = 'hit'; f.vx = sgn * 4; fxText(f.x, f.y - 150, '防禦崩潰！', '#ff6b6b'); fxRing(f.x, f.y - 70, '#ff6b6b'); sfx('ko'); G_hitstop = Math.max(G_hitstop, 12); return 1 }
    if (a.drain) f.mt = Math.max(0, f.mt - a.drain);
    if (a.thru) passThru(src, f);
    if (a.gb) { f.mt = Math.max(0, f.mt - 10); fxText(f.x, f.y - 150, '破防！', '#ff6b6b') }
    f.hp = Math.max(1, f.hp - a.d * (a.ex ? .2 : .1) * (a.chip ? a.chip : 1)); f.stun = a.gb ? 28 : 9; f.vx = sgn * a.kb * .9 * (f.ch.kbr ? f.ch.kbr : 1); f.mt = Math.min(100, f.mt + 3);
    fxSpark(f.x + f.dir * 24, f.y - 85, '#7ec8ff', 8); fxShield(f); sfx('block'); G_hitstop = Math.max(G_hitstop, 3); return 1;
  }
  let ct = f.st == 'atk' && f.atk && f.t <= f.atk.su && !a.throw;
  let pun = f.st == 'atk' && f.atk && f.t > f.atk.su + f.atk.ac && !a.throw;
  let dm = a.d * Math.max(.4, 1 - .12 * f.combo) * (ct ? 1.3 : pun ? 1.2 : 1) * (src.pw > 0 ? 1.25 : 1) * (a.mk ? (f.ch.pr ? f.ch.pr : 1) : 1) * (src.wk > 0 ? .75 : 1) * (src.sm ? .85 : 1) * src.sdm * (src.rv ? 1.1 : 1) * (a.fin && src.pfd ? src.pfd : 1) * (MU8 ? 1.7 : 1) * (MU32 ? .6 : 1) * (src.ch.rg && src.hp < src.ch.hp * src.hm * .35 ? 1.3 : 1);
  let last = !a.hits || src.hc + 1 >= a.hits;
  if (pun) fxText(f.x, f.y - 150, '確反！', '#ff4d6d');
  if (ct) { fxText(f.x, f.y - 150, 'COUNTER!', '#ff7a3d'); sfx('cancel') }
  f.jh = 0; f.rp = 0; f.rpt = 0; f.sr = 0; f.srt = 0; f.hp -= dm;
  if (src.pls && src.hp > 0) src.hp = Math.min(src.ch.hp * src.hm, src.hp + dm * src.pls);
  if (f.pth && src.hp > 1) src.hp = Math.max(1, src.hp - dm * f.pth);
  if (MU16 && src.hp > 0) src.hp = Math.min(src.ch.hp * src.hm, src.hp + dm * .35);
  f.cd += dm; f.combo++;
  if (G_mode == 3 && f == p2 && src == p1) trHit(a, f.combo, src.atkn);
  f.stun = Math.max(10, a.st - Math.min(8, Math.max(0, f.combo - 4) * 2)) + (pun ? 4 : 0);
  f.st = 'hit'; f.atk = 0; f.flash = 5;
  if (a.rev) f.x = Math.max(50, Math.min(W - 50, 2 * px - f.x));
  f.vx = (f.x >= px ? 1 : -1) * (a.mkb && !last ? a.mkb : a.kb) * (f.ch.kbr ? f.ch.kbr : 1);
  if (a.su && a.kb > 0 && (f.x <= 42 || f.x >= W - 42)) src.vx = -sgn * Math.min(7, a.kb * .7);
  if (a.psn) { f.pz = Math.max(f.pz, a.psn); f.pzc = 0 }
  if (a.burn) { f.pz = Math.max(f.pz, a.burn); f.pzc = 1 }
  if (a.wk) f.wk = Math.max(f.wk, a.wk);
  if (a.sl) f.sl = Math.max(f.sl, a.sl);
  if (a.drain) f.mt = Math.max(0, f.mt - a.drain);
  let ls = a.ls + src.ch.ls;
  if (ls) src.hp = Math.min(src.ch.hp * src.hm, src.hp + dm * ls);
  if (a.thru) passThru(src, f);
  if (last && (a.launch || a.knock || a.throw)) { f.vy = a.throw ? -8 : a.knock ? -6 : -10; f.kd = 1; f.nt = a.throw || a.key == 'sweep' || a.ex ? 1 : 0 }
  else if (f.y < GY) { f.vy = Math.min(f.vy, -3); f.kd = 1 }
  src.mt = Math.min(100, src.mt + dm * 1.3 * (src.ch.mg ? src.ch.mg : 1) * src.smg * (a.mg ? a.mg : 1));
  f.mt = Math.min(100, f.mt + dm * .7);
  let big = a.d > 12;
  fxHit(f, src, a, dm, big);
  G_hitstop = Math.max(G_hitstop, a.hits && !last ? 3 : a.ex ? 12 : big ? 8 : 5);
  if (a.hs) G_hitstop = Math.max(G_hitstop, a.hits && !last ? Math.min(a.hs, 6) : a.hs);
  if (a.throw) sfx('throw'); else sfx(join(big ? 'hitbig' : 'hit', Math.min(8, f.combo)));
  if (f.hp <= 0 && G_mode == 3 && f == p2) f.hp = f.ch.hp;
  else if (f.hp <= 0) { f.hp = 0; f.st = 'ko'; f.kt = 0; f.vy = -9; f.vx = sgn * 6; f.stun = 0; f.atk = 0; f.kd = 0 }
  return 1;
}
// 同時命中：兩邊都打到就互相命中
function resolveHits() {
  let h1 = p1.phon, a1 = p1.pha, x1 = p1.phx, n1 = p1.phn, h2 = p2.phon, a2 = p2.pha, x2 = p2.phx, n2 = p2.phn;
  p1.phon = 0; p2.phon = 0;
  let r1 = 0, r2 = 0;
  if (h1 && p2.st != 'ko') r1 = getHit(p2, p1, a1, x1);
  if (h2 && p1.st != 'ko') r2 = getHit(p1, p2, a2, x2);
  if (r1 == 2 && p1.atk && p1.atkn == n1) p1.pd = 1;
  if (r2 == 2 && p2.atk && p2.atkn == n2) p2.pd = 1;
  if (r1 == 1 && p1.atk && p1.atkn == n1) { p1.hit = 1; p1.hc++; p1.hlt = p1.t; routeHit(p1, a1, p2) }
  if (r2 == 1 && p2.atk && p2.atkn == n2) { p2.hit = 1; p2.hc++; p2.hlt = p2.t; routeHit(p2, a2, p1) }
}
