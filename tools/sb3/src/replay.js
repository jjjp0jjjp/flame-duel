// ===== 重播：記錄單人對電腦、雙人對戰每一步的輸入（模擬是確定性的，照著輸入就能重現整場）=====
// 每次讀輸入存成一個數字：P1 的 10 個鍵與衝刺方向（0～4095）＋ P2（×4096）＋ 電腦這一步有沒有出手（×4096²）
let RP_FT = 2, RP_ON = 0, RP_HAS = 0, RP_I = 1, RP_REC = 0, RP_MODE = 1, RP_S1 = 1, RP_S2 = 2, RP_STG = 0, RP_MU = 0, RP_HZ = 0, RP_ST1 = 0, RP_ST2 = 0, RP_SM1 = 0, RP_SM2 = 0;
let RQ = list([]);
function inPack(i) { return i.l + i.r * 2 + i.u * 4 + i.d * 8 + i.lp * 16 + i.hp * 32 + i.lk * 64 + i.hk * 128 + i.sp * 256 + i.th * 512 + (i.dash + 1) * 1024 }
function inUnpack(i, v) {
  i.l = v % 2; i.r = Math.floor(v / 2) % 2; i.u = Math.floor(v / 4) % 2; i.d = Math.floor(v / 8) % 2; i.lp = Math.floor(v / 16) % 2; i.hp = Math.floor(v / 32) % 2;
  i.lk = Math.floor(v / 64) % 2; i.hk = Math.floor(v / 128) % 2; i.sp = Math.floor(v / 256) % 2; i.th = Math.floor(v / 512) % 2; i.dash = Math.floor(v / 1024) - 1;
}
// 開局時決定要不要錄（連戰模式、頭目、換人戰、重播中都不錄）
function recStart(m) {
  RP_REC = (m == 1 || m == 2) && !RP_ON && !ARC_ON && !TEAM_ON && !SURV_ON && !TOWER_ON && !DAILY_ON && !BOSS_ON && !G_tag ? 1 : 0;
  if (!RP_REC) return;
  RQ.clear(); RP_HAS = 0; RP_MODE = m; RP_S1 = SEL1; RP_S2 = SEL2; RP_STG = G_stage; RP_MU = G_mu; RP_HZ = G_hz; RP_ST1 = p1.sty; RP_ST2 = p2.sty; RP_SM1 = p1.sm; RP_SM2 = p2.sm; RP_FT = G_ft;
}
function recPush() { RQ.push(inPack(1) + inPack(2) * 4096 + I_on2 * 16777216) }
function rpIn() {
  if (RP_I > RQ.length) { aiClear(1); aiClear(2); return }
  let v = RQ[RP_I]; RP_I++;
  inUnpack(1, v % 4096); inUnpack(2, Math.floor(v / 4096) % 4096); I_on2 = Math.floor(v / 16777216);
}
function rpStart() {
  if (!RP_HAS) return;
  RP_ON = 1; RP_I = 1; MENU = 0; SEL1 = RP_S1; SEL2 = RP_S2; G_stage = RP_STG;
  O_MU = RP_MU; O_HZ = RP_HZ; O_ST1 = RP_ST1; O_ST2 = RP_ST2; O_SM1 = RP_SM1; O_SM2 = RP_SM2; G_ft = RP_FT;
  startGame(RP_MODE);
}
