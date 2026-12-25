// 無畫面執行 .sb3：Scratch 官方引擎（scratch-vm）＋假的繪圖器＋假時鐘（每步前進 1/30 秒）
//   需要：npm i --no-save scratch-vm scratch-storage
'use strict';
let VM, SS;
try { VM = require('scratch-vm'); SS = require('scratch-storage') } catch (e) { console.log('需要先安裝：npm i --no-save scratch-vm scratch-storage'); process.exit(2) }
const Storage = SS.ScratchStorage || SS.default || SS;
let FAKE = Date.now(); const T0 = FAKE;
Date.now = () => FAKE; if (global.performance) performance.now = () => FAKE - T0;
function fakeRenderer() {
  let id = 1;
  const known = {
    createSVGSkin: () => id++, createBitmapSkin: () => id++, createPenSkin: () => id++, createTextBubbleSkin: () => id++, createDrawable: () => id++,
    getSkinSize: () => [100, 100], getCurrentSkinSize: () => [100, 100], getNativeSize: () => [480, 360], getSkinRotationCenter: () => [50, 50],
    getBounds: () => ({ left: -50, right: 50, top: 50, bottom: -50, width: 100, height: 100 }), getBoundsForBubble: () => ({ left: -50, right: 50, top: 50, bottom: -50, width: 100, height: 100 }),
    isTouchingDrawables: () => false, isTouchingColor: () => false, pick: () => -1, drawableTouching: () => false, getFencedPositionOfDrawable: (i, p) => p, setDrawableOrder: () => 0, extractDrawableScreenSpace: () => null,
  };
  return new Proxy(known, { get: (t, p) => (p in t ? t[p] : p === 'canvas' ? { width: 480, height: 360 } : p === 'gl' ? null : () => undefined) });
}
async function load(buf, { compat = true } = {}) {
  const vm = new VM(); vm.attachStorage(new Storage()); vm.attachRenderer(fakeRenderer());
  const errs = []; vm.runtime.on('RUNTIME_ERROR', (e) => errs.push(String(e)));
  // 關掉「找不到翻譯」之類的雜訊
  const log = console.log; console.log = (...a) => { if (!/Translation for/.test(String(a[0]))) log(...a) };
  await vm.loadProject(buf);
  vm.setCompatibilityMode(compat);
  // 每次 _step 只讓每個腳本跑一輪（時鐘是假的，不然排程器會在同一幀裡一直重跑沒有畫面變化的迴圈）
  vm.runtime.sequencer.timer = { c: 0, start() { this.c = 0 }, timeElapsed() { return this.c++ ? 1e9 : 0 } };
  vm.start(); vm.greenFlag();
  const stage = vm.runtime.getTargetForStage();
  const v = (name, t = stage) => { const x = t.lookupVariableByNameAndType(name); if (!x) throw new Error('沒有變數 ' + name); const r = x.value; return r !== '' && typeof r !== 'boolean' && !isNaN(+r) ? +r : r };
  const L = (name, t = stage) => { const x = t.lookupVariableByNameAndType(name, 'list'); if (!x) throw new Error('沒有清單 ' + name); return x.value.map((r) => (r !== '' && !isNaN(+r) ? +r : r)) };
  const setv = (name, val, t = stage) => { t.lookupVariableByNameAndType(name).value = val };
  const step = (n = 1) => { for (let i = 0; i < n; i++) { FAKE += 1000 / 30; vm.runtime._step() } };
  const down = {};
  const key = (k, d) => { if (!!down[k] === d) return; down[k] = d; vm.postIOData('keyboard', { key: k, isDown: d }) };
  return { vm, stage, v, L, setv, step, key, errs, sprite: (n) => vm.runtime.getSpriteTargetByName(n) };
}
module.exports = { load };
