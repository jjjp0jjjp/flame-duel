// 在原版頁面裡執行的渲染程式（tools/sb3/assets.cjs 用 page.addScriptTag 載入）
// 每個函式回傳 [{ name, w, h, cx, cy, png }]；png 是 base64（不含 data: 前綴），cx/cy 是旋轉中心（像素）
(function () {
  const out = (name, c, cx, cy, fmt) => ({ name, w: c.width, h: c.height, cx, cy, png: c.toDataURL(fmt === 'jpg' ? 'image/jpeg' : 'image/png', .88).split(',')[1], fmt: fmt || 'png' });
  const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
  // 在主畫布畫完後，裁掉透明邊；錨點（ax, ay）換成裁切後的座標
  function crop(name, ax, ay, pad = 1) {
    const w = cv.width, h = cv.height, d = ctx.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    if (x1 < 0) { x0 = Math.max(0, Math.round(ax) - 1); y0 = Math.max(0, Math.round(ay) - 1); x1 = x0 + 1; y1 = y0 + 1 }
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const c = mkc(x1 - x0 + 1, y1 - y0 + 1); c.getContext('2d').drawImage(cv, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
    return out(name, c, ax - x0, ay - y0);
  }
  window.__crop = (n, ax, ay) => crop(n, ax, ay, 2);
  function clear(w = W, h = H, s = 1) { cv.width = w * s; cv.height = h * s; ctx.setTransform(s, 0, 0, s, 0, 0); ctx.clearRect(0, 0, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over' }
  const R = (window.__R = {});
  // ---- 場景背景：上方多 180 像素（Scratch 舞台比較高，用天空最上面的顏色補滿）
  R.bg = (i) => {
    RS = 1; const S = STG[i], b = makeBg(S), c = mkc(W, H + 180), x = c.getContext('2d');
    x.fillStyle = S.s[0]; x.fillRect(0, 0, W, 190); x.drawImage(b, 0, 180);
    return [out('bg' + i, c, W / 2, (H + 180) / 2, 'jpg')];
  };
  // ---- 頭像（選角、血條旁）
  R.head = (li) => { const h = HEAD[li]; if (!h) return []; const c = mkc(h.width, h.height); c.getContext('2d').drawImage(h, 0, 0); return [out('head' + li, c, h.width / 2, h.height / 2)] };
  // ---- 飛行道具：每招 3 格動畫（面向右）；落雷類分「預告」與「落下」
  R.proj = (li, keys) => {
    const ch = li < CH.length ? CH[li] : BOSS, own = new F(ch, 0), res = [];
    own.x = 200; own.y = GY; own.dir = 1;
    const sv = G.frame;
    for (const k of keys) {
      const ov = ch.mv && ch.mv[k], a = Object.assign({ key: k }, ov && ov.rep ? {} : (MV[k] || ch[k]), ov);
      if (a.type !== 'proj' && a.type !== 'strike') continue;
      const strike = a.type === 'strike';
      const vars = strike ? [['w', 1], ['s', 0]] : a.big ? [['', 0], ['b', 1]] : [['', 0]];
      for (const [v, flag] of vars) for (let f = 0; f < 3; f++) {
        clear(); G.frame = f * 4 + 1;
        const p = { k, x: W / 2, y: strike ? GY - 60 : 200, vx: strike ? 0 : (a.spd || 8), vy: 0, own, big: !strike && flag, strike: strike ? 1 : 0, wait: strike && flag ? 6 : 0, life: 20, a: {}, low: a.low, wl: a.wl };
        if (a.low && !strike) p.y = 200;
        try { drawProj(p) } catch (e) { }
        res.push(crop('p' + li + '_' + k + v + f, p.x, p.y));
      }
    }
    G.frame = sv; return res;
  };
  // ---- 文字：彈出字（傷害、確反…）、HUD 名字等
  R.text = (name, s, o) => {
    o = Object.assign({ size: 22, weight: 900, italic: 0, color: '#fff', stroke: 4, sc: '#000', grad: null, align: 'center' }, o || {});
    clear(); ctx.font = (o.italic ? 'italic ' : '') + o.weight + ' ' + o.size + 'px ' + FONT; ctx.textAlign = o.align; ctx.lineJoin = 'round';
    const y = H / 2, tw = ctx.measureText(s).width;
    if (o.stroke) { ctx.lineWidth = o.stroke; ctx.strokeStyle = o.sc; ctx.strokeText(s, W / 2, y) }
    if (o.grad) { const g = ctx.createLinearGradient(0, y - o.size * .8, 0, y + o.size * .2); o.grad.forEach((c, i) => g.addColorStop(i / (o.grad.length - 1), c)); ctx.fillStyle = g } else ctx.fillStyle = o.color;
    ctx.fillText(s, W / 2, y);
    const r = crop(name, W / 2, y - o.size * .35); r.tw = tw; return [r];
  };
  // ---- 回合字樣（原版 arcMsg：黑色橫幅＋斜體漸層字）
  R.msg = (name, s) => {
    clear(); const sv = [G.msg, G.phase]; G.msg = s; G.phase = 'fight';
    ctx.save(); arcMsg(20, 1); ctx.restore(); G.msg = sv[0]; G.phase = sv[1];
    return [crop(name, W / 2, H / 2 - 20)];
  };
  // ---- 超必殺演出的色帶（含角色剪影），左右兩邊各一張；招式名稱另外用文字
  R.cine = (li, side) => {
    clear(); const ch = li < CH.length ? CH[li] : BOSS, sd = side ? -1 : 1, e = .5, t = 1.3;
    ctx.save(); ctx.translate(W / 2, H / 2 - 30); ctx.rotate(-.08 * sd);
    ctx.save(); ctx.beginPath(); ctx.rect(-W, -82, W * 2, 164); ctx.clip();
    const g = ctx.createLinearGradient(-W / 2, 0, W / 2, 0); g.addColorStop(0, '#05050c'); g.addColorStop(.5, ch.col); g.addColorStop(1, '#05050c'); ctx.fillStyle = g; ctx.fillRect(-W, -82, W * 2, 164);
    supPattern(li, t, e); portrait(ch, 'sup', -sd * (250 - e * 50), 225, 2.1, sd, side);
    ctx.restore(); ctx.fillStyle = '#fff'; ctx.fillRect(-W, -84, W * 2, 3); ctx.fillRect(-W, 81, W * 2, 3); ctx.restore();
    return [crop('cine' + li + '_' + side, W / 2, H / 2 - 30, 0)];
  };
  // ---- 出場畫面：一邊一張（角色、名字、介紹）
  R.vs = (li, side) => {
    clear(); const ch = li < CH.length ? CH[li] : BOSS, i = side, sd = side ? -1 : 1;
    ctx.save(); ctx.beginPath(); if (!i) { ctx.moveTo(0, 0); ctx.lineTo(W / 2 + 56, 0); ctx.lineTo(W / 2 - 64, H); ctx.lineTo(0, H) } else { ctx.moveTo(W, 0); ctx.lineTo(W / 2 + 64, 0); ctx.lineTo(W / 2 - 56, H); ctx.lineTo(W, H) } ctx.closePath(); ctx.clip();
    const g = ctx.createLinearGradient(i ? W : 0, 0, W / 2, 0); g.addColorStop(0, ch.col); g.addColorStop(1, '#07070f'); ctx.fillStyle = '#07070f'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = .8; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; for (let k = 0; k < 14; k++) { const y = (k * 41) % H; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }
    portrait(ch, 'intro', i ? W * .75 : W * .25, H + 70, 2.8, sd, i); ctx.restore();
    ctx.textAlign = i ? 'right' : 'left'; const nx = i ? W - 40 : 40;
    ctx.font = '900 72px ' + FONT; ctx.lineWidth = 8; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.strokeText(ch.n, nx, 116); ctx.fillStyle = '#fff'; ctx.fillText(ch.n, nx, 116);
    ctx.font = 'bold 20px ' + FONT; ctx.fillStyle = ch.col2; ctx.fillText(ch.ds, nx, 148);
    const c = mkc(W / 2, H / 2); c.getContext('2d').drawImage(cv, 0, 0, W, H, 0, 0, W / 2, H / 2);
    return [out('vs' + li + '_' + side, c, W / 4, H / 4)];
  };
  // ---- HUD 零件（照原版 artHud 的幾何）：P1 那一側；P2 在 Scratch 裡左右翻轉
  R.hud = () => {
    const res = [], BW = 336, BH = 22, Y = 30, S = 12, XR = W / 2 - 54, XL = XR - BW;
    const piece = (name, draw, ax, ay) => { clear(); ctx.save(); draw(); ctx.restore(); res.push(crop(name, ax, ay, 0)) };
    // 血條外框與底色
    piece('hpframe', () => { para(XL - 4, XR + 4, Y - 4, BH + 8, S); ctx.fillStyle = '#07070f'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke(); para(XL, XR, Y, BH, S); ctx.fillStyle = '#2a0a10'; ctx.fill() }, XR, Y);
    // 血量（每 2%）：一般、低血、低血閃爍、延遲紅條
    const fills = { hp: ['#fff6a8', '#ffd21a', '#e08a00'], lo: ['#ffb090', '#e8402a', '#901008'], lf: ['#ffd0b0', '#ff5a3a', '#b01a10'] };
    for (let v = 0; v <= 50; v++) {
      const r = v / 50;
      for (const [k, cs] of Object.entries(fills)) piece(k + v, () => { para(XL, XR, Y, BH, S); ctx.clip(); ctx.fillStyle = vgrad(Y, BH, cs); ctx.fillRect(XR - BW * r, Y, BW * r + S, BH); if (r > 0) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(XR - BW * r, Y + 2, BW * r + S, 3); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(XR - BW * r, Y + BH - 5, BW * r + S, 5) } }, XR, Y);
      piece('lag' + v, () => { para(XL, XR, Y, BH, S); ctx.clip(); ctx.fillStyle = '#e02a2a'; ctx.fillRect(XR - BW * r, Y, BW * r + S, BH) }, XR, Y);
    }
    // 防禦耐久（每 4%）
    const gw = BW * .5;
    for (let v = 0; v <= 25; v++) { const gr = v / 25; for (const [k, c] of [['gd', '#7ec8ff'], ['gl', '#ff9f9f'], ['gf', '#ff6b6b']]) piece(k + v, () => { para(XR - gw, XR, Y + BH + 6, 6, -4); ctx.fillStyle = '#000a'; ctx.fill(); if (gr > 0) { para(XR - gw * gr, XR, Y + BH + 6, 6, -4); ctx.fillStyle = c; ctx.fill() } }, XR, Y + BH + 6) }
    // 超必殺槽：每格 0～1（每 4%）、滿格兩色
    const sw = 112;
    for (let v = 0; v <= 25; v++) { const x0 = 0, by = 0, r = v / 25; piece('mt' + v, () => { ctx.translate(100, 100); para(x0 - 3, x0 + sw + 3, by - 3, 20, 6); ctx.fillStyle = '#07070f'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.stroke(); if (r > 0) { para(x0, x0 + sw * r, by, 14, 5); ctx.fillStyle = v === 25 ? vgrad(by, 14, ['#fff6a8', '#ffb020', '#e06a10']) : vgrad(by, 14, ['#bff6ff', '#3fb0ff', '#1f50c0']); ctx.fill() } }, 100, 100) }
    piece('mtfl', () => { ctx.translate(100, 100); para(-3, sw + 3, -3, 20, 6); ctx.fillStyle = '#07070f'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.stroke(); para(0, sw, 0, 14, 5); ctx.fillStyle = vgrad(0, 14, ['#ffffff', '#ffe14d', '#ff8a2e']); ctx.fill() }, 100, 100);
    for (let lv = 0; lv <= 2; lv++) piece('lv' + lv, () => { ctx.font = 'italic 900 26px ' + FONT; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.strokeText(lv, 100, 120); ctx.fillStyle = vgrad(100, 22, lv ? ['#fff6a8', '#ff9d2e'] : ['#cfe6ff', '#4d7bff']); ctx.fillText(lv, 100, 120); ctx.font = 'bold 9px ' + FONT; ctx.fillStyle = '#fff'; ctx.fillText('LV', 100, 98) }, 100, 110);
    // 勝場徽章
    for (const on of [0, 1]) piece('win' + on, () => { const cx = 100, cy = 100; ctx.beginPath(); ctx.moveTo(cx, cy - 8); ctx.lineTo(cx + 8, cy); ctx.lineTo(cx, cy + 8); ctx.lineTo(cx - 8, cy); ctx.closePath(); ctx.fillStyle = on ? '#ffe14d' : '#1a1a2a'; ctx.fill(); ctx.strokeStyle = on ? '#fff' : '#555'; ctx.lineWidth = 1.5; ctx.stroke() }, 100, 100);
    // 爆氣、奧義圖示（有／沒有）；衝刺冷卻（0～8 格）
    const icon = (txt, on, fg, bg, st) => () => { ctx.beginPath(); ctx.arc(100, 100, 8, 0, 6.3); ctx.fillStyle = on ? bg : '#333a'; ctx.fill(); ctx.strokeStyle = on ? st : '#555'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = on ? fg : '#777'; ctx.font = 'bold 10px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(txt, 100, 104) };
    for (const on of [0, 1]) { piece('bu' + on, icon('爆', on, '#fff', '#ff4d6d', '#ffe14d'), 100, 100); piece('fi' + on, icon('奧', on, '#2a1000', '#ffb020', '#fff6a8'), 100, 100) }
    for (let k = 0; k <= 8; k++) piece('dc' + k, () => { const c = k > 0, r = k / 8; ctx.beginPath(); ctx.arc(100, 100, 8, 0, 6.3); ctx.fillStyle = c ? '#333a' : '#2a7fffcc'; ctx.fill(); if (c) { ctx.beginPath(); ctx.moveTo(100, 100); ctx.arc(100, 100, 8, -Math.PI / 2, -Math.PI / 2 + 6.283 * r); ctx.closePath(); ctx.fillStyle = '#0009'; ctx.fill() } ctx.strokeStyle = c ? '#555' : '#7fe3ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(100, 100, 8, 0, 6.3); ctx.stroke(); ctx.fillStyle = c ? '#888' : '#fff'; ctx.font = 'bold 10px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('衝', 100, 104) }, 100, 100);
    // 路線、超奧義連招的小菱形
    for (const [k, c, s] of [['rd0', '#1a1a2a', '#666'], ['rd1', '#ffb020', '#fff'], ['rd2', '#fff6a8', '#fff']]) piece(k, () => { ctx.beginPath(); ctx.moveTo(100, 94); ctx.lineTo(105, 100); ctx.lineTo(100, 106); ctx.lineTo(95, 100); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = s; ctx.lineWidth = 1.2; ctx.stroke() }, 100, 100);
    // 計時器外框
    piece('timer', () => { const x0 = W / 2 - 44, x1 = W / 2 + 44, y0 = 16, y1 = 74; ctx.beginPath(); ctx.moveTo(x0 - 6, y0); ctx.lineTo(x1 + 6, y0); ctx.lineTo(x1 - 4, y1); ctx.lineTo(x0 + 4, y1); ctx.closePath(); ctx.fillStyle = vgrad(y0, y1 - y0, ['#1a1a30', '#07070f']); ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.stroke() }, W / 2, 45);
    return res;
  };
  // 連段奧義橫幅（原版 finBanner，停在畫面中間的那一刻）
  R.finb = (li) => {
    clear(); const ch = li < CH.length ? CH[li] : BOSS, sv = [G.finName, G.finSub, G.finCol, G.finSide];
    G.finName = ch.nm && ch.nm.fin || ''; G.finSub = ''; G.finCol = ch.col; G.finSide = 0; finBanner(.5);
    [G.finName, G.finSub, G.finCol, G.finSide] = sv;
    return [crop('finb' + li, W / 2, H * .3, 0)];
  };
  // 街機開打前的對白泡泡（原版 vsDialog：k＝0 左邊 P1、1 右邊 P2），錨點是泡泡的文字基準點
  R.dlg = (name, ln, k, col) => {
    clear(); const y = H - 132 + k * 50, x = k ? W - 40 : 40;
    ctx.font = 'bold 19px ' + FONT; const w = Math.min(W * .6, ctx.measureText(ln).width + 40);
    ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.beginPath(); ctx.moveTo(k ? x - w : x, y - 26); ctx.lineTo(k ? x : x + w, y - 26); ctx.lineTo(k ? x - 8 : x + w - 8, y + 12); ctx.lineTo(k ? x - w - 8 : x + 8, y + 12); ctx.fill();
    ctx.fillStyle = col; ctx.fillRect(k ? x - 4 : x, y - 26, 4, 38); ctx.fillStyle = '#fff'; ctx.textAlign = k ? 'right' : 'left'; ctx.fillText('「' + ln + '」', k ? x - 20 : x + 20, y);
    return [crop(name, W / 2, H / 2, 0)];
  };
  // 街機通關結局（原版 arcStory，整段文字直接顯示）：整個畫面，半解析度
  R.ending = (c) => {
    clear(); const ch = CH[c];
    ctx.fillStyle = '#05040c'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, ch.col + '55'); g.addColorStop(.5, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (HEAD[c]) ctx.drawImage(HEAD[c], 60, 120, 260, 260); ctx.strokeStyle = '#d9a640'; ctx.lineWidth = 3; ctx.strokeRect(60, 120, 260, 260);
    ctx.textAlign = 'left'; ctx.font = 'italic 900 40px ' + FONT; ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; const tt = ch.n + ' 的結局'; ctx.strokeText(tt, 360, 150); ctx.fillStyle = '#ffd21a'; ctx.fillText(tt, 360, 150);
    ctx.font = '19px ' + FONT; ctx.fillStyle = '#f2f2f7'; wrapText(ENDING[c] || '', 540).forEach((ln, i) => ctx.fillText(ln, 360, 200 + i * 34));
    ctx.font = 'bold 18px ' + FONT; ctx.fillStyle = '#ffd27a'; ctx.fillText('按 J／空白鍵 回到選單', 360, 470);
    const o = mkc(W / 2, H / 2); o.getContext('2d').drawImage(cv, 0, 0, W, H, 0, 0, W / 2, H / 2);
    return [out('end' + c, o, W / 4, H / 4)];
  };
  // 卡片（爬塔強化）：深色圓角框、金邊、名稱與說明
  R.card = (name, title, desc) => {
    clear(); const w = 260, h = 150, x = W / 2 - w / 2, y = H / 2 - h / 2;
    ctx.fillStyle = '#121226'; ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 30px ' + FONT; ctx.fillText(title, W / 2, y + 52);
    ctx.fillStyle = '#e8e8f8'; ctx.font = '18px ' + FONT; const L = []; let cur = ''; for (const ch of desc) { if (ctx.measureText(cur + ch).width > w - 30) { L.push(cur); cur = '' } cur += ch } L.push(cur);
    L.forEach((t, i) => ctx.fillText(t, W / 2, y + 92 + i * 24));
    return [crop(name, W / 2, H / 2, 0)];
  };
  // 一行說明文字（深色底條）
  R.bar = (name, s, size = 22, color = '#ffffff') => {
    clear(); ctx.font = 'bold ' + size + 'px ' + FONT; const tw = ctx.measureText(s).width + 36, hh = size + 16;
    ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, H / 2 - hh / 2, tw, hh, 10); ctx.fill();
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(s, W / 2, H / 2 + size * .35);
    return [crop(name, W / 2, H / 2, 0)];
  };
  // 頭像框（血條旁，含角色頭像）
  R.pbox = (li) => {
    const ch = li < CH.length ? CH[li] : BOSS, BW = 336, Y = 30, XR = W / 2 - 54, XL = XR - BW, bx = XL - 76, by = Y - 14, bw = 66, bh = 56;
    clear(); para(bx, bx + bw, by, bh, 8); ctx.fillStyle = vgrad(by, bh, [ch.col + 'cc', '#0b0b1e']); ctx.fill(); ctx.save(); ctx.clip(); if (HEAD[li]) ctx.drawImage(HEAD[li], bx - 10, by - 8, bw + 24, bw + 24); ctx.restore(); para(bx, bx + bw, by, bh, 8); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.stroke();
    return [crop('pbox' + li, XR, Y, 0)];
  };
})();
// ---- 音效：照原版 snd()／noise() 的參數，用離線音訊錄成 WAV（單聲道 22050 Hz、16 位元）
//   ev：[['snd', 開始秒, 頻率, 長度, 波形, 音量, 滑到的頻率], ['noise', 開始秒, 長度, 音量, 濾波頻率, 濾波種類, 滑到的頻率]]
(function () {
  window.__R.audio = async (ev, dur, gain) => {
    const sr = 22050, ctx = new OfflineAudioContext(1, Math.ceil(sr * dur), sr), out = ctx.createGain();
    out.gain.value = gain; out.connect(ctx.destination);
    const nb = ctx.createBuffer(1, sr * 2, sr), a = nb.getChannelData(0);
    let s = 12345; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647 * 2 - 1 }
    for (const e of ev) {
      if (e[0] === 'snd') {
        const [, n, f, d, t, v, sl] = e, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = t || 'square'; o.frequency.setValueAtTime(f, n); if (sl) o.frequency.exponentialRampToValueAtTime(sl, n + d);
        g.gain.setValueAtTime(v == null ? .05 : v, n); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g); g.connect(out); o.start(n); o.stop(n + d);
      } else {
        const [, n, d, v, fc, ty, sl] = e, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        src.buffer = nb; f.type = ty || 'lowpass'; f.frequency.setValueAtTime(fc || 2000, n); if (sl) f.frequency.exponentialRampToValueAtTime(sl, n + d);
        g.gain.setValueAtTime(v == null ? .06 : v, n); g.gain.exponentialRampToValueAtTime(.001, n + d); src.connect(f); f.connect(g); g.connect(out); src.start(n, .3, d);
      }
    }
    const buf = await ctx.startRendering(), x = buf.getChannelData(0), n = x.length, b = new DataView(new ArrayBuffer(44 + n * 2));
    const w = (o, str) => { for (let i = 0; i < str.length; i++) b.setUint8(o + i, str.charCodeAt(i)) };
    w(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, sr, true); b.setUint32(28, sr * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
    let bin = ''; const u = new Uint8Array(b.buffer); for (let i = 0; i < u.length; i += 8192) bin += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return { wav: btoa(bin), rate: sr, n };
  };
})();
// ---- 特效翻頁動畫：用原版粒子系統觸發特效，每 step 幀拍一張（不含彈出字與殘影），錨點是 (ax, ay)
(function () {
  window.__R.flip = (name, code, ax, ay, max = 18, step = 3) => {
    const sv = { nofx: NOFX, frame: G.frame, sh: G.shake, hs: G.hitstop };
    NOFX = 0; parts.length = 0; G.frame = 1;
    try { Function('ax', 'ay', code)(ax, ay) } catch (e) { NOFX = sv.nofx; return [{ name, err: String(e) }] }
    parts = parts.filter((p) => !p.text && p.t !== 'gh');
    const res = [];
    for (let f = 0; f < max && parts.length; f++) {
      if (f % step === 0) {
        cv.width = W; cv.height = H; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        try { drawParts(parts) } catch (e) { }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        const d = ctx.getImageData(0, 0, W, H).data; let any = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 6) { any = 1; break }
        if (any) { const w = window.__crop(name + '_' + res.length, ax, ay); res.push(w) }
      }
      for (const p of parts) { if (!p.ring) { p.x += p.vx; p.y += p.vy; p.vy += p.text ? 0 : (p.g === undefined ? .25 : p.g); p.vx *= (p.dr || .97); if (p.grow) p.s += p.grow; if (p.vr) p.rot += p.vr } p.l-- }
      parts = parts.filter((p) => p.l > 0); G.frame++;
    }
    parts.length = 0; NOFX = sv.nofx; G.frame = sv.frame; G.shake = sv.sh; G.hitstop = sv.hs;
    return res;
  };
})();
