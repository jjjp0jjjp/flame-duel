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
const { getAssets } = require('./assets.cjs');
// 選角游標：外框＋角落的 1P／2P 標籤；鎖定時加半透明底色
// 判定框外框：寬 4～320、高 48／100（攻擊框）與受擊框的幾種大小，單位原版像素（舞台上是一半）
function boxes(A) {
  const L = [], sv = (c, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w / 2}" height="${h / 2}"><rect x=".5" y=".5" width="${w / 2 - 1}" height="${h / 2 - 1}" fill="${c}" fill-opacity=".18" stroke="${c}" stroke-width="1"/></svg>`;
  for (let w = 4; w <= 320; w += 4) for (const h of [48, 100]) L.push(A.svg(`hb${w}_${h}`, sv('#ff4040', w, h), w / 4, h / 4));
  for (const s of [1, .86, 1.22, 1.5]) for (const hh of [85, 115]) { const w = Math.round(48 * s / 4) * 4, h = Math.round(hh * s / 4) * 4; L.push(A.svg(`hu${w}_${h}`, sv('#4d9bff', w, h), w / 4, h / 4)) }
  return L;
}
const cursor = (c, t, lock) => `<svg xmlns="http://www.w3.org/2000/svg" width="46" height="46"><rect x="2" y="2" width="42" height="42" rx="4" fill="${lock ? c : 'none'}" fill-opacity=".3" stroke="${c}" stroke-width="3"/><rect x="${t === '1P' ? 2 : 26}" y="2" width="18" height="11" rx="2" fill="${c}"/><text x="${t === '1P' ? 11 : 35}" y="11" font-family="Sans Serif" font-size="9" font-weight="bold" fill="#fff" text-anchor="middle">${t}</text></svg>`;

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = ['fighter.js', 'game.js', 'ai.js', 'hazards.js', 'boss.js', 'rules.js', 'tag.js', 'modes.js', 'training.js', 'replay.js', 'menu.js', 'view-stage.js', 'stubs.js', 'main.js'];

async function make(out, noArt) {
  const D = await exportData(ROOT);
  const P = new Program();
  const NK = D.KEYS.length, NCH = D.CH.length;
  // 常數
  for (const [k, v] of Object.entries({ W: D.W, H: D.H, GY: D.GY, DCD: D.DCD, DCDC: D.DCDC, RPW: D.RPW, SRW: D.SRW, NK, RL: 3, SRL: 7, QUAKE_A: D.quakeA, NCH: D.CH.length - 1 })) P.const(k, v);
  // 結構：F＝角色欄位（4 格：P1、P2、隊伍戰的兩位後援）、M＝招式、C＝角色資料、I＝輸入、P＝飛行道具
  P.struct('F', ['f', 'o', 'src', 'w', 'me', 'op', 'tg', 'p1', 'p2', 'TR1', 'TR2', 'r', 'l', 'own', 'sa', 'sb', 'fa', 'fb', 'first', 'second', 'nf'], 4, { ch: 'C', atk: 'M', pha: 'M' });
  P.struct('M', ['a', 'wa', 'cd', 'oa', 'at'], D.moves.length - 1, { ctrId: 'M' });
  P.struct('C', ['ch'], NCH);
  P.struct('I', ['i', 'ia', 'ib'], 4);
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
  P.const('ASTA', D.astA); P.list('TAGF', D.tagF);
  P.list('AIPK', ['def', 'rush', 'counter', 'zone', 'grab', 'rand']);
  P.list('PERK_K', Object.keys(D.PERKS)); P.list('PERK_ONCE', Object.values(D.PERKS).map((p) => p.once ? 1 : 0));
  // 流派：傷害、集氣、速度、體力倍率（招式變化已經在招式表裡）
  for (const k of ['dm', 'mg', 'spd', 'hp']) P.list('STY_' + k, D.CH.map((c, i) => (D.STY[i] && D.STY[i][k]) || 1));
  for (const f of SRC) P.add('Stage', fs.readFileSync(path.join(__dirname, 'src', f), 'utf8'), f);
  // ---- 美術與各角色（sprite）的程式
  const ART = noArt ? null : await getAssets(ROOT, D);
  const A = new Assets(), props = {};
  const KEYS2 = [...D.KEYS, 'ctr'];
  P.list('KEYS2', KEYS2); P.const('NK2', KEYS2.length);
  const MSGS = ART ? ART.msgs : ['FIGHT!'];
  P.list('MSGS', MSGS);
  P.list('POPW', ART ? ART.POPW.map((x) => x[0]) : []);
  // 特效：名稱 → 影格數、每格幾幀；通用火花／光環的顏色對照
  const FXL = require('./effects.cjs').list(D).filter((e) => ART && ART.fxn[e.name]);
  P.list('FXK', FXL.map((e) => e.name)); P.list('FXN', FXL.map((e) => ART.fxn[e.name])); P.list('FXS', FXL.map((e) => e.step));
  P.list('SPK_C', ['#e3ccff', '#ffd23d', '#b9a8d8']); P.list('SPK_N', ['spke3ccff', 'spkffd23d', 'spkb9a8d8']);
  P.list('RNG_C', ['#fff', '#ffffff', '#e3ccff', '#ffd23d', '#ff6b6b', '#7fe3ff', '#b9a8d8', '#b46bff']); P.list('RNG_N', ['rngffffff', 'rngffffff', 'rnge3ccff', 'rngffd23d', 'rngff6b6b', 'rng7fe3ff', 'rngb9a8d8', 'rngb46bff']);
  // 連段挑戰：每位角色最多 8 題（題目的招式鍵攤平成一個清單）
  { const N = [], S = [], Ln = [], K = [];
    D.CH.forEach((c, i) => { const L = (D.TRIALS[i] || []).slice(0, 8); N.push(L.length); for (let j = 0; j < 8; j++) { const t = L[j] || []; S.push(K.length + 1); Ln.push(t.length); K.push(...t) } });
    P.list('TRI_N', N); P.list('TRI_S', S); P.list('TRI_L', Ln); P.list('TRI_K', K) }
  P.list('ELEMK', D.CH.map((c, i) => (D.ELEM && D.ELEM[i]) || 'fire'));
  P.list('SUPN', ART ? Object.keys(ART.supName) : []);
  // 每位角色每個招式鍵有幾格出招影格（0＝沒有，用待機）
  P.list('FRN', D.CH.flatMap((c, li) => KEYS2.map((k) => { if (!ART) return 0; const L = ART.chars[li]; return L.some((x) => x.name === k + '_a3') ? 3 : L.some((x) => x.name === k + '_a1') ? 1 : 0 })));
  // 文字寬度（原版像素）：名字分段、數字
  const TW = (n) => { const x = ART && ART.text.find((t) => t.name === n); return x ? x.tw : 0 };
  P.list('PREW', [0, 1, 2, 3].map((p) => TW('pre' + p))); P.list('CNW', D.CH.map((c, li) => TW('cn' + li))); P.list('STYW', D.CH.map((c, li) => TW('sty' + li)));
  const TAGK = ['sm', 'rush', 'counter', 'zone', 'grab']; P.list('TAGK', TAGK); P.list('TAGW', TAGK.map((k) => TW('tag_' + k)));
  for (const [L, pre] of [['TDW', 'td'], ['CGW', 'cg'], ['CSW', 'cs']]) P.list(L, [...Array(10).keys()].map((n) => TW(pre + n)));
  P.const('HITSW', TW('hits')); P.const('DMGLW', TW('dmgl')); P.const('INFW', TW('tminf'));
  const sprites = fs.readFileSync(path.join(__dirname, 'src', 'view-sprites.js'), 'utf8').split(/^\/\/ @sprite /m).slice(1);
  const order = [];
  for (const sec of sprites) { const name = sec.slice(0, sec.indexOf('\n')).trim(); order.push(name); P.add(name, sec.slice(sec.indexOf('\n') + 1), 'view-sprites.js:' + name) }
  if (ART) {
    // 全部用點陣造型（包成 SVG 的版本在 Scratch 載入時慢很多）；縮過一半的圖 scale 是 1
    const C = (list, scale = .5, pre = '') => list.map((x) => A.bmp(pre + x.name, x.png, x.w, x.h, x.cx, x.cy, x.scale || scale, x.fmt));
    const charCost = [], FK = [], FV = [];
    // 角色動作：預設用 PNG 點陣造型（載入快）；BITMAP=0 改包成 SVG（只有顯示過的造型才佔記憶體，但載入慢很多）
    const bmp = process.env.BITMAP !== '0';
    ART.chars.forEach((L, li) => { for (const x of L) { if (x.png) charCost.push(bmp ? A.png(li + '_' + x.name, Buffer.from(x.png, 'base64'), x.cx, x.cy, 2) : A.wrap(li + '_' + x.name, x.png, x.w, x.h, x.cx, x.cy, .5)); else { FK.push(li + '_' + x.name); FV.push(li + '_' + x.same) } } });
    P.list('FRA_K', FK); P.list('FRA_V', FV);
    const dark = A.svg('dark', '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#000"/></svg>', 240, 180);
    const shadow = A.svg('shadow', '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="7"><ellipse cx="15" cy="3.5" rx="15" ry="3.5" fill="#000"/></svg>', 15, 3.5);
    const quake = A.svg('quake', '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><path d="M2 30 L12 6 L20 16 L28 2 L38 30 Z" fill="#7f8cab" stroke="#10162a" stroke-width="2"/></svg>', 20, 30);
    Object.assign(props, {
      背景: { costumes: C(ART.bg), layerOrder: 1 },
      影子: { costumes: [shadow], layerOrder: 2 },
      角色: { costumes: charCost, layerOrder: 3 },
      飛行道具: { costumes: [...C(ART.proj), quake, ...ART.chars.map((L, li) => { let x = L.find((t) => t.name === 'dashf'); if (!x.png) x = L.find((t) => t.name === x.same); return A.bmp(li + '_dashf', x.png, x.w, x.h, x.cx, x.cy, .5) })], layerOrder: 4 },
      彈出字: { costumes: C(ART.text.filter((x) => /^(pop|dmg)/.test(x.name))), layerOrder: 5 },
      介面: { costumes: C([...ART.hud, ...ART.pbox, ...ART.text.filter((x) => /^(pre|cn|sty|tag_|cg|cs|hits|dmgl)/.test(x.name))]), layerOrder: 6 },
      計時: { costumes: C(ART.text.filter((x) => /^(td|tminf)/.test(x.name))), layerOrder: 7 },
      字樣: { costumes: C(ART.msg), layerOrder: 7 },
      演出: { costumes: [dark, A.svg('fw', '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#fff"/></svg>', 240, 180), A.svg('fg', '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#ffe14d"/></svg>', 240, 180), ...C(ART.cine), ...C(ART.text.filter((x) => /^(sn|sub)/.test(x.name)))], layerOrder: 8 },
      出場: { costumes: [dark, ...C(ART.vs, 1), ...C(ART.text.filter((x) => x.name === 'vslogo')), ...C(ART.story.filter((x) => /^dlg/.test(x.name)))], layerOrder: 9 },
      特效: { costumes: C(ART.fx), layerOrder: 5 },
      判定框: { costumes: boxes(A), layerOrder: 6 },
      選單: { costumes: [A.svg('dim', '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><defs><radialGradient id="g" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#2a1640"/><stop offset="1" stop-color="#07070f"/></radialGradient></defs><rect width="480" height="360" fill="url(#g)"/></svg>', 240, 180),
        A.svg('dim2', '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#07070f" fill-opacity=".8"/></svg>', 240, 180),
        A.svg('cur1', cursor('#ff4d6d', '1P', 0), 23, 23), A.svg('cur1L', cursor('#ff4d6d', '1P', 1), 23, 23), A.svg('cur2', cursor('#4d8bff', '2P', 0), 23, 23), A.svg('cur2L', cursor('#4d8bff', '2P', 1), 23, 23),
        A.svg('srow', '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="14"><path d="M1 1 L11 7 L1 13 Z" fill="#ffe14d"/></svg>', 6, 7),
        A.svg('scol', '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="4"><rect width="30" height="4" rx="2" fill="#ffe14d"/></svg>', 15, 2),
        ...C(ART.ui, 1), ...C(ART.bars, 1), ...C(ART.perks, 1), ...C(ART.head, 1), ...C(ART.story.filter((x) => /^end/.test(x.name)), 1), ...C(ART.text.filter((x) => /^fd/.test(x.name)))], layerOrder: 20, visible: false },
    });
  }
  if (!ART) { P.list('FRA_K', []); P.list('FRA_V', []) }
  const ts = build(P);
  props.Stage = { costumes: [A.svg('黑', '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#000"/></svg>', 240, 180)],
    sounds: ART ? ART.sounds.map((x) => A.wav(x.name, { data: Buffer.from(x.wav, 'base64'), rate: x.rate, sampleCount: x.n })) : [] };
  const proj = project(ts, props, A);
  const buf = pack(proj, A);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, buf);
  const nb = proj.targets.reduce((s, t) => s + Object.keys(t.blocks).length, 0);
  console.log(`${path.relative(ROOT, out)}  ${(buf.length / 1024).toFixed(0)} KB，${proj.targets.length - 1} 個角色、${nb} 個積木、${A.files.size} 個美術與音效檔`);
  return { D, out };
}
module.exports = { make };
if (require.main === module) make(path.resolve(process.argv[2] || path.join(ROOT, 'scratch', 'flame-duel-full.sb3')), process.env.NOART === '1').catch((e) => { console.error(e.message); process.exit(1) });
