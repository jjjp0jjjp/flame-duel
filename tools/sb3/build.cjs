// 產生完整版 Scratch 3 專案：node tools/sb3/build.cjs [輸出檔]
//   1. 從原版 index.html 匯出資料（招式、角色、路線…）
//   2. 把 tools/sb3/src/*.js（受限 JS）編譯成 Scratch 積木
//   3. 加上造型、音效，打包成 .sb3
'use strict';
const fs = require('fs');
const path = require('path');
const { Program, build } = require('./sjs.cjs');
const { Assets, project, pack } = require('./lib.cjs');
const { exportData } = require('./export.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = ['fighter.js', 'game.js', 'ai.js', 'hazards.js', 'boss.js', 'rules.js', 'stubs.js', 'main.js'];

async function make(out) {
  const D = await exportData(ROOT);
  const P = new Program();
  const NK = D.KEYS.length, NCH = D.CH.length;
  // 常數
  for (const [k, v] of Object.entries({ W: D.W, H: D.H, GY: D.GY, DCD: D.DCD, DCDC: D.DCDC, RPW: D.RPW, SRW: D.SRW, NK, RL: 3, SRL: 7, QUAKE_A: D.quakeA, NCH: D.CH.length - 1 })) P.const(k, v);
  // 結構：F＝角色欄位（4 格：P1、P2、隊伍戰的兩位後援）、M＝招式、C＝角色資料、I＝輸入、P＝飛行道具
  P.struct('F', ['f', 'o', 'src', 'w', 'me', 'op', 'tg', 'p1', 'p2', 'TR1', 'TR2', 'r', 'l', 'own', 'sa', 'sb'], 4, { ch: 'C', atk: 'M', pha: 'M' });
  P.struct('M', ['a', 'wa', 'cd', 'oa', 'at'], D.moves.length - 1, { ctrId: 'M' });
  P.struct('C', ['ch'], NCH);
  P.struct('I', ['i'], 3);
  P.struct('P', ['p', 'q'], 0, { own: 'F', a: 'M', mv: 'M' });
  // 清單：招式鍵、招式編號表、路線
  P.list('KEYS', D.KEYS);
  P.list('MID', D.mid);
  P.list('KEY_bair', D.KEYS.map((k) => (D.MV[k] ? (D.MV[k].air ? 1 : 0) : -1)));
  P.list('RT', D.ROUTE.flat());
  P.list('SRT', D.SROUTE.flat());
  P.list('SMC_K', Object.keys(D.SMC)); P.list('SMC_V', Object.values(D.SMC));
  // 招式欄位：M_欄位[招式編號]
  const mf = new Set(); D.moves.slice(1).forEach((m) => Object.keys(m).forEach((k) => mf.add(k)));
  for (const k of mf) P.list('M_' + k, D.moves.slice(1).map((m) => (m[k] === undefined || m[k] === null ? 0 : typeof m[k] === 'boolean' ? (m[k] ? 1 : 0) : m[k])));
  // 角色欄位：C_欄位[角色編號]
  const cf = ['n', 'ds', 'col', 'col2', 'spd', 'jmp', 'hp', 'w', 'armor', 'ar', 'dj', 'am', 'mg', 'kbr', 'pr', 'ls', 'rg', 'pfw', 'pmg', 'dcr', 'sc', 'boss', 'staff', 'blade'];
  for (const k of cf) P.list('C_' + k, D.CH.map((c) => (c[k] === undefined ? 0 : typeof c[k] === 'boolean' ? (c[k] ? 1 : 0) : c[k])));
  for (const k of ['asp', 'sp4']) P.list('C_' + k, D.CH.map((c) => (c[k] ? 1 : 0)));
  // 電腦用的原始角色資料（原版 aiInput 讀 me.ch.sp.type 等未合併的欄位）
  P.list('C_sptype', D.CH.map((c) => (c.sp && c.sp.type) || 0)); P.list('C_sp2type', D.CH.map((c) => (c.sp2 && c.sp2.type) || 0));
  P.list('C_spthrow', D.CH.map((c) => (c.sp && c.sp.throw ? 1 : 0))); P.list('C_sp3throw', D.CH.map((c) => (c.sp3 && c.sp3.throw ? 1 : 0)));
  P.list('C_exthrow', D.CH.map((c) => (c.ex && c.ex.throw ? 1 : 0))); P.list('C_mvth', D.CH.map((c) => (c.mv && c.mv.th ? 1 : 0)));
  // 反擊技候選（原版 ctrMove 的順序：←+重腳、必殺、←+必殺、↓+投技、超必殺）
  const CM = { ok: [], cost: [], su: [], ac: [] };
  D.CH.forEach((c) => [['flip', c.mv && c.mv.flip], ['sp', c.sp], ['sp3', c.sp3], ['sp4', c.sp4], ['ex', c.ex]].forEach(([k, a]) => {
    const m = a && a.counter ? Object.assign({}, D.MV[k] || {}, a) : null;
    CM.ok.push(m ? 1 : 0); CM.cost.push(m ? m.cost || 0 : 0); CM.su.push(m ? m.su : 0); CM.ac.push(m ? m.ac : 0);
  }));
  P.list('CM_ok', CM.ok); P.list('CM_cost', CM.cost); P.list('CM_suL', CM.su); P.list('CM_acL', CM.ac);
  P.list('CHPT', D.CHPT);
  // 流派：傷害、集氣、速度、體力倍率（招式變化已經在招式表裡）
  for (const k of ['dm', 'mg', 'spd', 'hp']) P.list('STY_' + k, D.CH.map((c, i) => (D.STY[i] && D.STY[i][k]) || 1));
  for (const f of SRC) P.add('Stage', fs.readFileSync(path.join(__dirname, 'src', f), 'utf8'), f);
  const ts = build(P), A = new Assets();
  const proj = project(ts, {}, A);
  const buf = pack(proj, A);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, buf);
  const nb = proj.targets.reduce((s, t) => s + Object.keys(t.blocks).length, 0);
  console.log(`${path.relative(ROOT, out)}  ${(buf.length / 1024).toFixed(0)} KB，${proj.targets.length - 1} 個角色、${nb} 個積木、${A.files.size} 個美術與音效檔`);
  return { D, out };
}
module.exports = { make };
if (require.main === module) make(path.resolve(process.argv[2] || path.join(ROOT, 'scratch', 'flame-duel-full.sb3'))).catch((e) => { console.error(e.message); process.exit(1) });
