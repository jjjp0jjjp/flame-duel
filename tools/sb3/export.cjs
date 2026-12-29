// 從原版（index.html）匯出 Scratch 版需要的資料：招式、角色、路線、流派、強化卡、場景名稱等
// 招式先在這裡「解析」成每位角色、每種流派、每個招式鍵的最終數值（和 F.start 的 Object.assign 一樣）
'use strict';
const path = require('path');
const { chromium } = require('playwright');

async function grab(page) {
  return page.evaluate(() => {
    const clone = (o) => JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'function' ? undefined : v)));
    const all = [...CH, BOSS];
    return {
      W, H, GY, DCD, DCDC, RPW, SRW, CTR: clone(CTR), MV: clone(MV),
      CH: all.map((c) => clone(c)),
      ROUTE: clone(ROUTE), SROUTE: clone(SROUTE),
      STY: clone(STY), PERKS: Object.fromEntries(Object.entries(PERKS).map(([k, v]) => [k, { n: v.n, d: v.d, once: v.once || 0, heal: v.heal || 0 }])),
      STG: STG.map((s) => ({ n: s.n, k: s.k || '' })),
      MVN: clone(MVN), FIN2: clone(FIN2), SUPN: clone(SUPN), QUO: clone(QUO),
      SMC: typeof SMC !== 'undefined' ? clone(SMC) : {}, CHPT: clone(CHPT), ELEM: clone(ELEM), TRIALS: clone(TRIALS),
    };
  });
}

// 招式鍵：pick() 會產生的、加上系統招式
const KEYS = ['lp', 'hp', 'lk', 'hk', 'jab', 'lunge', 'push', 'spin', 'flip', 'upper', 'sweep', 'th', 'th2', 'ap', 'ak', 'ahp', 'dive', 'dhp', 'dlk', 'blp', 'bhp',
  'sp', 'sp2', 'sp3', 'sp4', 'ex', 'asp', 'burst', 'fin', 'fin2', 'fin3', 'sup', 'bfin'];
const SPK = new Set(['sp', 'sp2', 'sp3', 'sp4', 'asp']);

function resolveMoves(D) {
  const moves = [null]; // 從 1 開始
  const mid = []; // (角色, 流派, 鍵) → 招式編號
  const add = (m) => { moves.push(m); return moves.length - 1 };
  D.CH.forEach((ch, ci) => {
    for (let sty = 0; sty < 2; sty++) {
      KEYS.forEach((k, ki) => {
        const ov = ch.mv && ch.mv[k], so = sty && D.STY[ci] && D.STY[ci].mv && D.STY[ci].mv[k];
        const base = ov && ov.rep ? {} : D.MV[k] || ch[k];
        if (!base && !ov) { mid.push(0); return }
        const a = Object.assign({ key: k }, base, ov, so);
        delete a.rep;
        if (a.cn === undefined && SPK.has(k)) a.cn = 4;
        mid.push(add(a));
      });
    }
  });
  // 反擊：招式自己的 ctr（例如鏡的多段反打）或預設 CTR；飛行道具與落雷的攻擊資料；落地震波
  const ctrDef = add(Object.assign({ key: 'ctr' }, D.CTR));
  for (let i = 1; i < moves.length; i++) {
    const a = moves[i];
    if (a.counter) a.ctrId = a.ctr ? add(Object.assign({ key: 'ctr' }, a.ctr)) : ctrDef;
    if (a.type === 'proj') a.pa = add({ key: 'sp', d: a.d, kb: a.pkb || 7, st: 22, mk: a.key, launch: a.launch, knock: a.knock, ex: a.ex, psn: a.psn, low: a.low, wk: a.wk, sl: a.sl, ls: a.ls });
    if (a.type === 'strike') a.pa = add({ key: 'sp', d: a.d, kb: 6, st: 26, mk: a.key, launch: a.launch, ex: a.ex, wk: a.wk });
  }
  const quakeA = add({ key: 'sp', d: 8, kb: 5, st: 18, knock: 1 });
  // 2 對 2：援護、合體奧義（附帶隊友奧義的屬性效果）
  const astA = add({ key: 'ast', d: 9, kb: 10, st: 22, knock: 1 });
  const tagF = D.CH.map((ch) => { const fe = (ch.mv && ch.mv.fin) || {}, a = { key: 'ast', d: 12, kb: 4, st: 34, tj: 1 }; for (const q of ['burn', 'psn', 'sl', 'wk', 'drain', 'gb']) if (fe[q]) a[q] = fe[q]; return add(a) });
  // line（落雷位置陣列）展開成 line1..lineN
  for (let i = 1; i < moves.length; i++) { const a = moves[i]; if (Array.isArray(a.line)) { a.ln = a.line.length; a.line.forEach((q, j) => { a['line' + (j + 1)] = q }) } delete a.line; delete a.ctr }
  return { moves, mid, quakeA, astA, tagF, KEYS };
}

async function exportData(root) {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { window.requestAnimationFrame = () => 0 });
  await pg.goto('file://' + path.resolve(root, 'index.html'));
  const D = await grab(pg);
  await b.close();
  if (errs.length) throw new Error('原版載入錯誤：' + errs.join(' | '));
  Object.assign(D, resolveMoves(D));
  return D;
}
module.exports = { exportData, KEYS };
if (require.main === module) exportData(path.resolve(__dirname, '..', '..')).then((D) => {
  const fields = new Set(); D.moves.slice(1).forEach((m) => Object.keys(m).forEach((k) => fields.add(k)));
  console.log(`角色 ${D.CH.length}、招式 ${D.moves.length - 1}、欄位 ${fields.size}：${[...fields].join(' ')}`);
  console.log('每位角色缺的鍵：', D.CH.map((c, ci) => c.n + ':' + D.KEYS.filter((k, ki) => !D.mid[ci * D.KEYS.length * 2 + ki]).join('/')).join('  '));
});
