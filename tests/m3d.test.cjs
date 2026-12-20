// 3D 角色（試做：烈）測試：模型解碼、WebGL 初始化、各種狀態的繪製、只影響畫面（不改變對戰結果）、沒有 WebGL 時退回 2D
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? '  ' + d : '')); if (!c) fails++; };
(async () => {
  // 無頭模式用 SwiftShader 軟體 WebGL
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await pg.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  ok('預設關閉', await pg.evaluate(() => !M3D));
  const r = await pg.evaluate(() => {
    const out = {};
    QM = 1; fitCanvas(); mute = true; ART = 1;
    const setup = (c2) => { sel[0] = 0; sel[1] = c2; G.stage = 1; startGame(2); G.vs = 0; while (G.phase !== 'fight') step(); p1.x = 420; p2.x = 520; human = () => Object.assign({}, NI); for (let i = 0; i < 20; i++) step(); };
    // 1) 初始化與繪製
    M3D = 1; setup(5); draw();
    out.ok = M3S.ok; out.nt = M3S.nt; out.bones = M3S.hd && M3S.hd.bones.length;
    { const c = document.createElement('canvas'); c.width = M3S.cv.width; c.height = M3S.cv.height; const x = c.getContext('2d'); x.drawImage(M3S.cv, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; out.px = n; }
    // 2) 3D 開關前後畫面不同（身體換成 3D）
    { const cv = document.querySelector('canvas'), x = cv.getContext('2d'), rd = () => { draw(); return x.getImageData(0, 0, cv.width, cv.height).data; };
      M3D = 0; const a = rd(); M3D = 1; const c = rd(); let diff = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]) > 30) diff++; out.diff = diff; }
    // 3) 各種狀態都畫得出來（不丟例外）：攻擊、蹲、跳、受擊、倒地、KO、勝利、面向左（鏡像）
    try {
      for (const k of ['lp', 'hp', 'lk', 'hk', 'dhp', 'upper', 'th']) { setup(5); p1.start(k); for (let i = 0; i < 8; i++) { step(); draw(); } }
      setup(5); for (const st of ['hit', 'down', 'ko', 'win', 'block']) { p1.st = st; p1.kt = 20; p1.dt = 20; p1.stun = 8; draw(); }
      setup(0); p1.x = 600; p2.x = 400; for (let i = 0; i < 30; i++) { step(); draw(); } // 烈對烈：右邊那位面向左
      p1.flash = 4; draw(); p1.tint = '#ff5a4d'; draw(); delete p1.tint;
      out.states = true;
    } catch (e) { out.states = e.message; }
    // 4) 只影響畫面：同一場電腦對戰，開 3D 與關 3D 的對戰結果完全相同
    const run = (m3) => { M3D = m3; Math.random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); sel[0] = 0; sel[1] = 0; G.stage = 2; startGame(0); G.vs = 0; while (G.phase !== 'fight') step();
      for (let i = 0; i < 900; i++) { step(); if (i % 3 === 0) draw(); } return JSON.stringify([p1.x, p1.y, p1.hp, p2.x, p2.y, p2.hp, G.frame, G.round]); };
    const rnd = Math.random; out.s0 = run(0); out.s1 = run(1); Math.random = rnd;
    // 5) 沒有 WebGL：退回 2D、不出錯
    try { M3S.ok = 0; M3D = 1; setup(5); draw(); out.fb = M3S.ok === 0; } catch (e) { out.fb = e.message; }
    M3D = 0;
    return out;
  });
  ok('WebGL 初始化成功', r.ok === 1, r.ok);
  ok('模型：三角形數 6000～14000', r.nt > 6000 && r.nt < 14000, r.nt);
  ok('骨架 17 根', r.bones === 17, r.bones);
  ok('3D 畫布有畫出角色', r.px > 1500, r.px + ' px');
  ok('開 3D 後角色畫面改變', r.diff > 1500, r.diff + ' px');
  ok('各種狀態都能繪製', r.states === true, r.states);
  ok('只影響畫面（對戰結果相同）', r.s0 === r.s1, r.s0 + ' / ' + r.s1);
  ok('沒有 WebGL 時退回 2D', r.fb === true, r.fb);
  ok('沒有執行錯誤', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(fails ? fails + ' 項失敗' : '全部通過'); process.exit(fails ? 1 : 0);
})();
