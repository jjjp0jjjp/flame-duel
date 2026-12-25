// 選單美術：直接截原版選單的 HTML 元件（模式卡片、角色格子、角色介紹、場景縮圖、設定按鈕），外觀和原版一樣
'use strict';
const path = require('path');

async function captureUI(page, D) {
  const out = [];
  const shot = async (name, sel, opt = {}) => {
    const el = typeof sel === 'string' ? page.locator(sel).first() : sel;
    const b = await el.screenshot({ omitBackground: true, animations: 'disabled' });
    const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
    out.push({ name, w, h, cx: opt.cx != null ? opt.cx : w / 2, cy: opt.cy != null ? opt.cy : h / 2, png: b.toString('base64') });
  };
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.evaluate(() => { document.getElementById('menu').style.display = 'flex'; G.phase = 'menu'; selUI.hv = -1 });
  await page.waitForTimeout(300);
  await shot('ui_logo', '#mhead h1');
  // 模式卡片：一般／選中（套用 .main 的紅色樣式）
  const MODES = ['b1', 'b7', 'b8', 'b9', 'b10', 'b11', 'b12', 'b13', 'b2', 'b3', 'b5'];
  await page.evaluate(() => { const b = document.getElementById('b1').cloneNode(true); b.id = 'bset2'; b.classList.remove('main'); b.querySelector('i').textContent = '⚙️'; b.querySelector('b').textContent = '設定'; b.querySelector('small').textContent = '難度、機關、規則、電腦、簡易操作、流派'; document.getElementById('mgrid').appendChild(b) });
  for (const id of [...MODES, 'bset2']) {
    for (const on of [0, 1]) {
      await page.evaluate(([id, on]) => { for (const b of document.querySelectorAll('#mgrid .mode')) b.classList.remove('main'); if (on) document.getElementById(id).classList.add('main') }, [id, on]);
      await shot(`m_${id}_${on}`, '#' + id);
    }
  }
  // 角色格子（不含選取框）
  await page.evaluate(() => { sel[0] = 0; sel[1] = 1; selUI(); for (const c of document.querySelectorAll('#grid .cell')) { c.classList.remove('p1', 'p2', 'cur'); c.querySelectorAll('.bd').forEach((x) => (x.style.display = 'none')) } });
  const cells = page.locator('#grid .cell');
  for (let i = 0; i < 20; i++) await shot('cell' + i, cells.nth(i));
  // 角色介紹（含預覽圖、能力值、奧義說明）：P1 與 P2 分頁各一份（P2 分頁的流派按鈕是 P2 的）
  for (let i = 0; i < 20; i++) {
    await page.evaluate((i) => { PT = 0; sel[0] = i; sel[1] = (i + 1) % 20; selUI.hv = -1; selUI(); PVF = 30; menuTick() }, i);
    await shot('pv' + i, '#pvbox');
  }
  // 場景縮圖
  for (let k = 0; k < D.STG.length; k++) for (const on of [0, 1]) {
    await page.evaluate(([k, on]) => { G.stage = on ? k : -1; selUI() }, [k, on]);
    await shot(`stg${k}_${on}`, page.locator('#stgs > *').nth(k));
  }
  // 設定：難度、機關、規則、電腦性格
  for (let v = 0; v < 3; v++) for (const on of [0, 1]) { await page.evaluate(([v, on]) => { G.diff = on ? v : -1; selUI() }, [v, on]); await shot(`df${v}_${on}`, page.locator('#dfseg > *').nth(v)) }
  for (const on of [0, 1]) { await page.evaluate((on) => { HZ = on; hzLabel() }, on); await shot('hz' + on, '#hzbtn') }
  const nmu = await page.evaluate(() => { MU = { m: 0, r: 0 }; muUI(); return document.querySelectorAll('#mutr button').length });
  for (let j = 0; j < nmu; j++) for (const on of [0, 1]) { await page.evaluate(([j, on]) => { MU = j === 8 ? { m: 0, r: on } : { m: on ? 1 << j : 0, r: 0 }; muUI() }, [j, on]); await shot(`mu${j}_${on}`, page.locator('#mutr button').nth(j)) }
  const nai = await page.evaluate(() => { AIP = 'x'; aipUI(); return document.querySelectorAll('#aipr button').length });
  for (let j = 0; j < nai; j++) for (const on of [0, 1]) { await page.evaluate(([j, on]) => { const k = ['def', 'rush', 'counter', 'zone', 'grab', 'rand'][j]; AIP = on ? k : 'x'; aipUI() }, [j, on]); await shot(`ai${j}_${on}`, page.locator('#aipr button').nth(j)) }
  for (const [k, sel] of [['lb_df', 0], ['lb_stg', 1], ['lb_hz', 2], ['lb_mu', 3], ['lb_ai', 4]]) await shot(k, page.locator('#modes .opt > span').nth(sel));
  // 頁籤（選擇 P1／選擇 P2／電腦）
  for (const p of [0, 1]) for (const on of [0, 1]) { await page.evaluate(([p, on]) => { PT = on ? p : 1 - p; selUI() }, [p, on]); await shot(`tab${p}_${on}`, page.locator('#ptabs [data-p]').nth(p)) }
  return out;
}
module.exports = { captureUI };
