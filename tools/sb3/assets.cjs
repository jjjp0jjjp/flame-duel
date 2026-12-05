// 產生 Scratch 版的美術：用原版頁面渲染（render.cjs、render-page.js），PNG 減成 128 色（Python PIL），有快取
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { renderChar } = require('./render.cjs');
const { captureUI } = require('./ui.cjs');

const md5 = (b) => crypto.createHash('md5').update(b).digest('hex');
const CACHE = path.join(os.tmpdir(), 'flame-duel-sb3-cache');

async function renderAll(root, D) {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { window.requestAnimationFrame = () => 0 });
  await pg.goto('file://' + path.resolve(root, 'index.html'));
  await pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'render-page.js'), 'utf8') });
  await pg.evaluate(() => { if (typeof bossHead === 'function') bossHead(); NOFX = 1 });
  const R = (fn, ...a) => pg.evaluate(([fn, a]) => window.__R[fn](...a), [fn, a]);
  const A = { chars: [], bg: [], head: [], pbox: [], proj: [], cine: [], vs: [], hud: [], text: [], msg: [] };
  const keys = [...D.KEYS, 'ctr'];
  for (let li = 0; li < D.CH.length; li++) {
    A.chars.push(await renderChar(pg, li, 1, keys));
    A.head.push(...await R('head', li)); A.pbox.push(...await R('pbox', li));
    A.proj.push(...await R('proj', li, D.KEYS));
    for (const s of [0, 1]) { A.cine.push(...await R('cine', li, s)); A.vs.push(...await R('vs', li, s)) }
    if (li < 20) A.cine.push(...await R('finb', li));
  }
  for (let i = 0; i < D.STG.length; i++) A.bg.push(...await R('bg', i));
  A.hud = await R('hud');
  // 文字：彈出字、傷害數字、名字、計時數字、連段
  const T = async (name, s, o) => A.text.push(...await R('text', name, s, o));
  const POP = A.POPW = [['確反！', '#ff4d6d'], ['COUNTER!', '#ff7a3d'], ['中段！', '#ffd23d'], ['下段！', '#7ec8ff'], ['防禦崩潰！', '#ff6b6b'], ['破防！', '#ff6b6b'], ['TECH!', '#7ec8ff'], ['迅移！', '#7fe3ff'], ['招架！', '#7fe3ff'], ['反擊！', '#ffe14d'],
    ['爆氣！', '#ff4d6d'], ['受身', '#7fe3ff'], ['超奧義！', '#ffe14d'], ['破牆！', '#ffb36b'], ['神殿祝福！', '#ffe9a0'], ['鐘聲：雙方氣 +15', '#ffe14d'], ['焰帝 覺醒！', '#ff6b3a'], ['心眼', '#a8dadc'], ['燃魂！', '#ff9d2e'], ['上場！', '#ffffff'], ['換人！', '#ffffff']];
  for (let i = 0; i < POP.length; i++) await T('pop' + i, POP[i][0], { size: 30, color: POP[i][1] });
  for (let n = 0; n <= 40; n++) { await T('dmg' + n, String(n), { size: 22, color: '#fff' }); await T('dmgb' + n, String(n), { size: 22, color: '#ffe14d' }) }
  // 數字一個一個拼：計時器（白金、紅）、連段數（大）、連段傷害（小）；左對齊，記下寬度
  const L = { align: 'left' };
  for (let n = 0; n <= 9; n++) {
    await T('td' + n, String(n), { ...L, size: 46, stroke: 6, grad: ['#ffffff', '#ffd27a'] }); await T('tdr' + n, String(n), { ...L, size: 46, stroke: 6, grad: ['#ffd0d0', '#ff4040'] });
    await T('cg' + n, String(n), { ...L, size: 40, italic: 1, stroke: 8, grad: ['#fff6a8', '#ffb020', '#e04010'] }); await T('cs' + n, String(n), { ...L, size: 14, weight: 'bold', stroke: 5, color: '#ffd27a' });
  }
  await T('tminf', '∞', { ...L, size: 46, stroke: 6, grad: ['#ffffff', '#ffd27a'] });
  await T('hits', 'HITS', { ...L, size: 22, italic: 1, stroke: 5 }); await T('dmgl', 'DMG', { ...L, size: 14, weight: 'bold', stroke: 5, color: '#ffd27a' });
  // 名字分段拼：前綴（P1／P2／CPU／木樁）＋角色名＋流派＋標籤
  const PRE = ['P1 ', 'P2 ', 'CPU ', '木樁 '];
  for (let p = 0; p < 4; p++) await T('pre' + p, PRE[p], { ...L, size: 19, italic: 1, stroke: 5 });
  for (let li = 0; li < D.CH.length; li++) { await T('cn' + li, D.CH[li].n, { ...L, size: 19, italic: 1, stroke: 5 }); if (D.STY[li]) await T('sty' + li, '・' + D.STY[li].n, { ...L, size: 19, italic: 1, stroke: 5 }) }
  for (const [k, s] of [['sm', '　簡易'], ['rush', '　猛攻型'], ['counter', '　防守反擊型'], ['zone', '　遠攻型'], ['grab', '　投技型']]) await T('tag_' + k, s, { ...L, size: 19, italic: 1, stroke: 5 });
  await T('vslogo', 'VS', { size: 120, italic: 1, stroke: 14, grad: ['#fff27a', '#ff4d4d'] });
  // 超必殺的招式名稱（每位角色的超必殺、極・奧義、超奧義、頭目的極）
  const SN = new Set(); D.moves.slice(1).forEach((m) => { if (m.name) SN.add(m.name) });
  let si = 0; A.supName = {};
  for (const n of SN) { A.supName[n] = si; await T('sn' + si, n, { size: 70, stroke: 9 }); si++ }
  for (const [k, s] of [['sub0', '超必殺'], ['sub1', '極・奧義'], ['sub2', '超・奧義']]) await T(k, s, { size: 18, weight: 'bold', stroke: 0, color: '#ffd27a' });
  // 選單說明、結算提示、標題
  A.bars = [];
  const BAR = async (name, s, size, color) => A.bars.push(...await R('bar', name, s, size, color));
  for (const [k, s] of [
    ['hint_title', '按 J 或空白鍵開始（也可以點畫面）'], ['hint_keys', 'P1：A D 移動　W 跳　S 蹲／下段防禦　U I 拳　J K 腳　O 必殺　L 投技'], ['hint_keys2', 'P2：方向鍵　Z X 拳　V B 腳　C 必殺　N 投技（也可用數字鍵 4 5 1 2 6 3）'],
    ['hint_mode', 'W S A D／方向鍵 選擇　J／空白鍵 確定　K 返回'], ['hint_set', 'W S 選項目　A D 切換　J 確定　K 返回'],
    ['hint_char1', 'P1：W A S D 移動　J 確定　K 返回　Q 切換流派　R 隨機'], ['hint_char2', 'P1：W A S D＋J（K 取消）　P2：方向鍵＋Z（X 取消、C 流派）'],
    ['hint_cpu', '選擇電腦的角色：W A S D 移動　J 確定　K 返回　Q 流派　R 隨機'], ['hint_stage', '選擇場景：A D 移動　J 確定　K 返回'], ['hint_perk', '按 1／2／3 或點卡片選擇'],
    ['tip_menu', '按 J／空白鍵 回到選單'], ['tip_next', '按 J／空白鍵 進入下一戰　K 回選單'], ['tip_retry', '輸了…按 J 接關再戰　K 回選單'], ['tip_clear', '恭喜通關！按 J 回選單'], ['tip_perk', '突破！按 J 選擇強化卡'],
    ['t_settings', '設定'], ['t_back', '返回選單'], ['t_perk', '突破！選一張強化卡'], ['t_pause', '暫停中（按 P 繼續）'],
    ['sm1_0', 'P1 簡易操作：關'], ['sm1_1', 'P1 簡易操作：開'], ['sm2_0', 'P2 簡易操作：關'], ['sm2_1', 'P2 簡易操作：開'], ['hint_rp', 'R：觀看上一場重播'], ['rp_on', '● 重播中（按 0 離開）'], ['snd_0', '音效：關'], ['snd_1', '音效：開'], ['mus_0', '音樂：關'], ['mus_1', '音樂：開'], ['styl0', '流派：標準（Q 切換）'], ['styl1', '流派：角色流派（Q 切換）']]) await BAR(k, s, 22);
  // 街機：對白（每位角色左右各一）、魔王戰的對白、通關結局
  A.story = [];
  const INTRO = await pg.evaluate(() => INTRO), BOSSL = await pg.evaluate(() => BOSSL);
  for (let c = 0; c < 20; c++) { for (const k of [0, 1]) A.story.push(...await R('dlg', `dlg${c}_${k}`, INTRO[c] || '', k, D.CH[c].col)); A.story.push(...await R('ending', c)) }
  for (const k of [0, 1]) A.story.push(...await R('dlg', 'dlgb' + k, BOSSL[k], k, '#ffd21a'));
  // 訓練模式與教學的文字
  const KN = ['A', 'D', 'W', 'S', 'U', 'I', 'J', 'K', 'O', 'L'];
  const RN = await pg.evaluate(() => ROUTE.map((R) => R.map(routeName).join(' → ')));
  const TUTS = ['用 A／D 左右走動', '按 W 跳躍', '快速連按兩下 D（或 A）衝刺', '走近木樁，按 U 輕拳打中它', '按 K 重腳打中木樁', '按 O 放必殺技（需要 50 氣）', '連段：U 輕拳打中後，馬上按 I 重拳',
    '木樁會出拳：按住 S 蹲下防禦，擋下 3 次', '超必殺：按住 S 再按 O（需要 100 氣）'];
  for (let i = 0; i < TUTS.length; i++) await BAR('tut' + i, TUTS[i], 22);
  for (let c = 0; c < 20; c++) await BAR('tutr' + c, '連段奧義：依序打中 ' + RN[c] + '（每招 2.5 秒內）', 22);
  for (let i = 0; i < 10; i++) await BAR('tutn' + i, '新手教學 ' + (i + 1) + '／10（按 0 離開）', 14, '#ffe14d');
  await BAR('tutdone', '教學完成！去跟電腦打一場吧', 26, '#3ddc6a');
  for (const [k, s2] of [['dm0', '木樁：站立'], ['dm1', '木樁：蹲下防禦'], ['dm2', '木樁：隨機防禦'], ['dm3', '木樁：跳躍'], ['dm4', '木樁：防禦後反擊'], ['dm5', '木樁：重播錄製的動作'], ['rec', '● 錄製中：用 P1 按鍵操作木樁（最多 15 秒），再按 2 停止'],
    ['trhelp', '1 木樁行為　2 錄製　3 連段挑戰　4 奧義示範　5 判定框　6 重置　0 離開'], ['trok', '成功！'], ['frm_hit', '命中'], ['frm_blk', '被防'], ['frm_kd', '對手倒地']]) await BAR(k, s2, 18);
  const TRL = await pg.evaluate(() => TRIALS.map((L, c) => L.map((t) => t.map((k) => (k === 'fin2' ? '必殺：' : '') + mvName({ ch: CH[c] }, k)).join(' → '))));
  A.trials = TRL.map((L) => L.length);
  for (let c = 0; c < 20; c++) for (let j = 0; j < TRL[c].length; j++) await BAR(`tri${c}_${j}`, TRL[c][j], 18);
  for (let j = 0; j < 8; j++) await BAR('trn' + j, '連段挑戰 ' + (j + 1), 16, '#ffe14d');
  // 幀數數字（-30～60）與標籤
  for (let n = -30; n <= 60; n++) await T('fd' + n, (n > 0 ? '+' : '') + n, { size: 18, weight: 'bold', stroke: 4, color: n > 0 ? '#3ddc6a' : n < 0 ? '#ff6b6b' : '#fff' });
  for (const [k, s2] of [['fdsu', '起手'], ['fdac', '持續'], ['fdrc', '收招'], ['fdadv', '優劣']]) await T(k, s2, { size: 16, weight: 'bold', stroke: 4, color: '#cfd2ff' });
  // 爬塔強化卡
  A.perks = [];
  for (const [id, p] of Object.entries(D.PERKS)) A.perks.push(...await R('card', 'perk_' + id, p.n, p.d));
  // 回合字樣
  const MSG = ['ROUND 1', 'ROUND 2', 'ROUND 3', 'ROUND 4', 'ROUND 5', 'ROUND 6', 'ROUND 7', 'ROUND 8', 'ROUND 9', 'FIGHT!', 'K.O.!', 'PERFECT!', 'TIME UP', '奧義 K.O.', '極・奧義 K.O.', '超奧義 K.O.', '平手', '焰帝 降臨'];
  for (const pre of ['P1 ', 'P2 ', '電腦 ']) D.CH.forEach((c) => MSG.push(pre + c.n + ' 獲勝!'));
  MSG.push('街機模式 通關！', 'P1 隊伍 勝利', 'P2 隊伍 勝利', '電腦隊伍 勝利');
  for (let n = 0; n <= 30; n++) MSG.push('生存 ' + n + ' 勝');
  for (let n = 1; n <= 30; n++) MSG.push('止步第 ' + n + ' 層');
  A.msgs = MSG;
  for (let i = 0; i < MSG.length; i++) A.msg.push(...await R('msg', 'msg' + i, MSG[i]));
  // 音效（背景音樂用音樂音量 0.7×0.8，其他用音效音量 0.9×0.8）
  A.sounds = [];
  for (const [name, [dur, ...ev]] of Object.entries(require('./sounds.cjs').table())) {
    const r = await pg.evaluate(([ev, dur, g]) => window.__R.audio(ev, dur, g), [ev, dur, /^bgm/.test(name) ? .56 : .72]);
    A.sounds.push(Object.assign({ name }, r));
  }
  // 特效翻頁動畫
  A.fx = []; A.fxn = {};
  for (const e of require('./effects.cjs').list(D)) {
    const fr = await pg.evaluate(([n, c, ax, ay, mx, st]) => window.__R.flip(n, c, ax, ay, mx, st), [e.name, e.code, e.ax, e.ay, e.max, e.step]);
    if (fr[0] && fr[0].err) { console.log('特效錯誤', e.name, fr[0].err); continue }
    A.fx.push(...fr); A.fxn[e.name] = fr.length;
  }
  A.ui = await captureUI(pg, D);
  await b.close();
  if (errs.length) console.log('渲染時頁面錯誤：', errs.slice(0, 3).join(' | '));
  return A;
}

// PNG 減成 128 色（保留透明度）；JPG 不動
function quantize(list) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fdq-'));
  const items = list.filter((x) => x.png && x.fmt !== 'jpg');
  // 檔名 h_ 開頭的先縮成一半（特效、回合字樣、超必殺色帶：大圖但不需要高解析度）
  items.forEach((x, i) => fs.writeFileSync(path.join(dir, (x.half ? 'h_' : '') + i + '.png'), Buffer.from(x.png, 'base64')));
  const py = `import sys,os\nfrom PIL import Image\nd=sys.argv[1]\nfor f in os.listdir(d):\n  p=os.path.join(d,f);im=Image.open(p).convert('RGBA')\n  if f.startswith('h_'): im=im.resize((max(1,im.width//2),max(1,im.height//2)),Image.LANCZOS)\n  q=im.quantize(colors=128,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)\n  q.save(p,'PNG',optimize=True)\n`;
  execFileSync('python3', ['-c', py, dir], { stdio: 'inherit' });
  items.forEach((x, i) => { const b = fs.readFileSync(path.join(dir, (x.half ? 'h_' : '') + i + '.png')); x.png = b.toString('base64'); if (x.half) { x.w = b.readUInt32BE(16); x.h = b.readUInt32BE(20); x.cx /= 2; x.cy /= 2; x.scale = 1 } });
  fs.rmSync(dir, { recursive: true, force: true });
}

async function getAssets(root, D) {
  const key = md5(Buffer.concat([fs.readFileSync(path.join(root, 'index.html')), fs.readFileSync(path.join(__dirname, 'render-page.js')), fs.readFileSync(path.join(__dirname, 'render.cjs')), fs.readFileSync(path.join(__dirname, 'sounds.cjs')), fs.readFileSync(path.join(__dirname, 'effects.cjs')), fs.readFileSync(path.join(__dirname, 'ui.cjs')), fs.readFileSync(__filename)]));
  fs.mkdirSync(CACHE, { recursive: true });
  const cf = path.join(CACHE, key + '.json');
  if (fs.existsSync(cf)) return JSON.parse(fs.readFileSync(cf, 'utf8'));
  const t0 = Date.now();
  const A = await renderAll(root, D);
  for (const x of [...A.fx, ...A.msg, ...A.cine, ...A.story.filter((x) => /^dlg/.test(x.name))]) x.half = 1;
  const all = [...A.chars.flat(), ...A.bg, ...A.head, ...A.pbox, ...A.proj, ...A.cine, ...A.vs, ...A.hud, ...A.text, ...A.msg, ...A.ui, ...A.bars, ...A.perks, ...A.fx, ...A.story];
  quantize(all);
  fs.writeFileSync(cf, JSON.stringify(A));
  console.log(`美術渲染 ${all.length} 張，${((Date.now() - t0) / 1000).toFixed(0)} 秒`);
  return A;
}
module.exports = { getAssets };
