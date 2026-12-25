// ===== 開局規則（移植自 smApply、hzApply、muApply、aiApply、styApply、stySet、perkApply）=====
// 設定值（選單會改）：簡易操作、場景機關、突變規則（位元組合、隨機）、流派
let SIMPLE1 = 0, SIMPLE2 = 0, SET_HZ = 0, SET_MU = 0, SET_MUR = 0, SST1 = 0, SST2 = 0;
// 這一場的覆寫（原版 G.smo、G.hzo、G.muo、G.sto；-1＝不覆寫）
let O_SM1 = -1, O_SM2 = -1, O_HZ = -1, O_MU = -1, O_ST1 = -1, O_ST2 = -1, G_mu = 0;
function muSet(m) {
  G_mu = m;
  MU1 = m % 2; MU2 = Math.floor(m / 2) % 2; MU4 = Math.floor(m / 4) % 2; MU8 = Math.floor(m / 8) % 2;
  MU16 = Math.floor(m / 16) % 2; MU32 = Math.floor(m / 32) % 2; MU64 = Math.floor(m / 64) % 2; MU128 = Math.floor(m / 128) % 2;
}
// 隨機抽 1～2 條規則，避免「玻璃大砲」和「持久戰」同時出現
function muRand() {
  let n = Math.random() < .5 ? 1 : 2, m = 0;
  while (true) {
    m = 0;
    let k = 0;
    while (k < n) { let b = 1, e = Math.floor(Math.random() * 8); while (e > 0) { b *= 2; e-- } if (Math.floor(m / b) % 2 == 0) m += b; k++ }
    if (!(Math.floor(m / 8) % 2 == 1 && Math.floor(m / 32) % 2 == 1)) return m;
  }
}
function stySet(f, s) {
  let ch = f.ch;
  f.sty = s && !ch.boss ? 1 : 0;
  if (f.sty) { f.sdm = STY_dm[ch]; f.smg = STY_mg[ch]; f.sspd = STY_spd[ch]; f.hm = f.hm * STY_hp[ch] } else { f.sdm = 1; f.smg = 1; f.sspd = 1 }
  fReset(f);
}
function applyRules(m) {
  p1.sm = O_SM1 >= 0 ? O_SM1 : SIMPLE1; p2.sm = O_SM2 >= 0 ? O_SM2 : (m == 2 ? SIMPLE2 : 0); O_SM1 = -1; O_SM2 = -1;
  G_hz = O_HZ >= 0 ? O_HZ : SET_HZ; O_HZ = -1;
  muSet(O_MU >= 0 ? O_MU : (SET_MUR ? muRand() : SET_MU)); O_MU = -1;
  if (m == 4) { p1.aipt = 'bal'; p2.aipt = 'bal' } else { p1.aipt = aiPers(p1); p2.aipt = aiPers(p2) }
  stySet(p1, O_ST1 >= 0 ? O_ST1 : SST1);
  stySet(p2, O_ST2 >= 0 ? O_ST2 : (m == 1 && ARC_ON ? arcSty() : m == 1 && SURV_ON ? (Math.random() < .5 ? 1 : 0) : SST2));
  O_ST1 = -1; O_ST2 = -1;
  perkApply();
}
