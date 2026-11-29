// 用原版的繪圖程式（drawF、場景背景）把畫面渲染成圖片，給 Scratch 當造型
//   角色：每個動作取幾個關鍵影格（待機、走路 6 格、跳、防禦、受擊、倒地、K.O.、衝刺、勝利、開場，每招起手 2 格＋出招 1～3 格）
//   全部面向右邊；Scratch 用「左右翻轉」處理面向左
'use strict';

// 在頁面裡執行：回傳 { frames: [{ name, w, h, cx, cy, png }], ... }
async function renderChar(page, li, R, keys) {
  return page.evaluate(({ li, R, keys }) => {
    const ch = li < CH.length ? CH[li] : BOSS;
    const out = [], seen = new Map();
    const tmp = document.createElement('canvas'), tc = tmp.getContext('2d');
    cv.width = W * R; cv.height = H * R;
    const mk = () => { const f = new F(ch, 0); f.ns = 1; f.mt = 0; f.x = W / 2; f.y = GY; f.dir = 1; f.hit = false; f.flash = 0; return f };
    const shot = (name, f) => {
      ctx.setTransform(R, 0, 0, R, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1;
      ctx.save(); drawF(f); ctx.restore();
      const img = ctx.getImageData(0, 0, cv.width, cv.height), d = img.data, w = cv.width, h = cv.height;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
      if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 1 }
      x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(w - 1, x1 + 1); y1 = Math.min(h - 1, y1 + 1);
      const cw = x1 - x0 + 1, chh = y1 - y0 + 1;
      tmp.width = cw; tmp.height = chh; tc.clearRect(0, 0, cw, chh); tc.drawImage(cv, x0, y0, cw, chh, 0, 0, cw, chh);
      const png = tmp.toDataURL('image/png').split(',')[1];
      // 一樣的圖只存一次（例如不同招式同一個姿勢）
      const dup = seen.get(png);
      out.push({ name, w: cw, h: chh, cx: f.x * R - x0, cy: f.y * R - y0, png: dup ? null : png, same: dup || null });
      if (!dup) seen.set(png, name);
    };
    const save = { frame: G.frame, phase: G.phase, pt: G.pt, hs: G.hitstop }; G.frame = 0; G.phase = 'fight'; G.hitstop = 0;
    let f = mk(); f.st = 'idle'; shot('idle', f);
    for (let k = 0; k < 6; k++) { f = mk(); f.st = 'walk'; f.walk = k * Math.PI / 3; shot('walk' + k, f) }
    f = mk(); f.y = GY - 60; f.st = 'idle'; shot('air', f);
    f = mk(); f.st = 'block'; f.bc = 0; shot('block', f);
    f = mk(); f.st = 'block'; f.bc = 1; shot('blockl', f);
    f = mk(); f.st = 'hit'; shot('hit', f);
    for (let k = 0; k < 4; k++) { f = mk(); f.st = 'ko'; f.kt = k * 5; shot('ko' + k, f) }
    for (let k = 0; k < 3; k++) { f = mk(); f.st = 'down'; f.dt = [16, 10, 5][k]; shot('down' + k, f) }
    f = mk(); f.st = 'dash'; f.dd = 1; shot('dashf', f);
    f = mk(); f.st = 'dash'; f.dd = -1; shot('dashb', f);
    f = mk(); f.st = 'win'; shot('win', f);
    G.phase = 'intro'; G.pt = 60; f = mk(); f.st = 'idle'; shot('intro', f); G.phase = 'fight';
    // 招式：起手 2 格、出招 1～3 格
    for (const m of keys) {
      const ov = ch.mv && ch.mv[m], base = ov && ov.rep ? {} : (MV[m] || ch[m]);
      if (!base && !ov && m !== 'ctr') continue;
      const a = m === 'ctr' ? Object.assign({ key: 'ctr' }, CTR) : Object.assign({ key: m }, base, ov);
      const air = (MV[m] && MV[m].air) || m === 'asp';
      const many = (a.anim && ANIM[a.anim]) || (a.hits > 1) || a.ac >= 10;
      const ts = [['s1', Math.max(1, Math.round(a.su * .5))], ['s2', a.su], ['a1', a.su + 1]];
      if (many) ts.push(['a2', a.su + Math.round(a.ac / 2)], ['a3', a.su + a.ac]);
      for (const [nm, t] of ts) { f = mk(); f.st = 'atk'; f.atk = a; f.t = t; if (air) f.y = GY - 60; shot(m + '_' + nm, f) }
    }
    Object.assign(G, { frame: save.frame, phase: save.phase, pt: save.pt, hitstop: save.hs });
    return out;
  }, { li, R, keys });
}
module.exports = { renderChar };
