// 奧義傷害量表：每位角色照路線打（收招後再出），量「路線、連段奧義、極・奧義」的直接傷害佔對手體力的 %
//   node tools/fin.cjs
//   PATCH='CH[0].mv.fin.d=5' node tools/fin.cjs   先套用試調數值再量
// 直接傷害不含燒傷、中毒、吸血、吸氣、弱化等附加效果；目標是奧義約 15%、極・奧義約 17%，
// 附加效果強的角色刻意較低（目標值寫在下面的 TARGET，和 src/js/12c-routes.js 的 FIN 對應）。
const { chromium } = require('playwright');
const path = require('path');
const TARGET = [12, 15.5, 14.5, 15, 15.5, 14.5, 15.5, 15.5, 15.5, 9, 14, 15.5, 15.5, 13, 14, 15, 16, 17, 14.5, 14];
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  pg.on('pageerror', (e) => console.error('頁面錯誤', e.message));
  await pg.addInitScript(() => { window.requestAnimationFrame = () => 0 });
  await pg.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  if (process.env.PATCH) await pg.evaluate(process.env.PATCH);
  const rows = await pg.evaluate(() => {
    NOFX = 1; const H0 = human, out = [];
    for (let c = 0; c < CH.length; c++) {
      const sum = [0, 0, 0]; let n = 0;
      for (const o of [0, 1, 4, 8, 11]) for (const f2 of [0, 1]) {
        sel[0] = c; sel[1] = o; startGame(2); G.vs = 0; while (G.phase !== 'fight') step(); p1.x = 380; p2.x = 450; p1.mt = f2 ? 100 : 0;
        const R = ROUTE[c];
        human = (k) => { const i = Object.assign({}, NI); if (k !== K1) return i; if (f2 && p1.atk && p1.atk.key === 'fin') { i.sp = 1; return i }
          if (!actable(p1) || p1.fu) return i; if (Math.abs(p2.x - p1.x) > 62) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i }
          return Object.assign(i, routeInput(R[Math.min(p1.rp | 0, R.length - 1)], p1)) };
        const d = [0, 0, 0];
        for (let f = 0; f < 500; f++) { const cd = p2.cd; step(); const k = p1.atk && p1.atk.key, x = Math.max(0, p2.cd - cd); if (k === 'fin') d[1] += x; else if (k === 'fin2') d[2] += x; else if (!p1.fu) d[0] += x }
        const m = p2.ch.hp; if (f2) sum[2] += d[2] / m * 100; else { sum[0] += d[0] / m * 100; sum[1] += d[1] / m * 100; n++ }
      }
      out.push([CH[c].n, sum[0] / n, sum[1] / n, sum[2] / n]);
    }
    human = H0; NOFX = 0; return out;
  });
  console.log('角色  路線%  奧義%(目標)  極・奧義%(目標)  合計%');
  rows.forEach(([n, r, f, f2], i) => {
    const t = TARGET[i], mark = (v, g) => (Math.abs(v - g) > 1.5 ? ' ←' : '');
    console.log(`${n}   ${r.toFixed(1).padStart(5)}  ${f.toFixed(1).padStart(5)}(${t})${mark(f, t)}  ${f2.toFixed(1).padStart(5)}(${t + 2})${mark(f2, t + 2)}  ${(r + f + f2).toFixed(1).padStart(5)}`);
  });
  await b.close();
})();
