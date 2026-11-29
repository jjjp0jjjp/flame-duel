// 用 Scratch 官方引擎（scratch-vm）無畫面實際執行 scratch/flame-duel.sb3，檢查遊戲流程
//   npm i --no-save scratch-vm scratch-storage && node tools/sb3-check.cjs
// 檢查：載入沒有錯誤、標題畫面、按 1 開始單人、回合開打、P1 打得到電腦、電腦會反擊、飛行道具、連段奧義、三戰兩勝結束
const path = require('path');
let VM, SS;
try { VM = require('scratch-vm'); SS = require('scratch-storage') } catch (e) { console.log('需要先安裝：npm i --no-save scratch-vm scratch-storage'); process.exit(2) }
const Storage = SS.ScratchStorage || SS.default || SS;
// Scratch 的「等待 N 秒」與計時器看真實時鐘；這裡改成每跑一幀時鐘就前進 1/30 秒，測試才跑得快又準
let FAKE = Date.now(); const T0 = FAKE; Date.now = () => FAKE; if (global.performance) performance.now = () => FAKE - T0;
const fs = require('fs');
// 無畫面：假的繪圖器，繪圖呼叫全部吞掉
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
let fails = 0;
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + extra : '')); if (!cond) fails++ };
(async () => {
  const errs = [];
  const vm = new VM(); vm.attachStorage(new Storage()); vm.attachRenderer(fakeRenderer());
  vm.runtime.on('RUNTIME_ERROR', (e) => errs.push(String(e)));
  const buf = fs.readFileSync(path.resolve(__dirname, '..', 'scratch', 'flame-duel.sb3'));
  await vm.loadProject(buf);
  vm.start(); vm.greenFlag();
  const st = vm.runtime.getTargetForStage(), g = (n) => { const v = st.lookupVariableByNameAndType(n).value; return v !== '' && !isNaN(+v) ? +v : v };
  const P1 = vm.runtime.getSpriteTargetByName('烈'), P2 = vm.runtime.getSpriteTargetByName('鋼');
  const l1 = (n) => { const v = P1.lookupVariableByNameAndType(n).value; return v !== '' && !isNaN(+v) ? +v : v };
  const step = (n = 1) => { for (let i = 0; i < n; i++) { FAKE += 1000 / 30; vm.runtime._step() } };
  const down = {}; const press = (k, d) => { if (!!down[k] === d) return; down[k] = d; vm.postIOData('keyboard', { key: k, isDown: d }) };
  step(20);
  ok('載入後停在標題畫面', g('狀態') === 0 && g('訊息') === 'title', [g('狀態'), g('訊息')]);
  press('1', true); step(4); press('1', false);
  let n = 0; while (g('狀態') !== 2 && n++ < 200) step();
  ok('按 1 開始單人、回合開打', g('狀態') === 2 && g('模式') === 1 && g('回合') === 1, [g('狀態'), g('模式'), g('回合')]);
  // 簡單的玩家：走近、拳腳交替；隔一陣子在遠處放必殺
  let hp2min = 100, hp1min = 100, fired = 0, ougi = 0, rounds = new Set(), frames = 0, mode = 0;
  const seq = ['j', 'k', 'j'];
  while (g('狀態') !== 4 && frames++ < 9000) {
    for (const k of ['a', 'd', 'j', 'k', 'l']) press(k, false);
    const d = Math.abs(P2.x - P1.x), toward = P2.x > P1.x ? 'd' : 'a';
    if (g('狀態') === 2) {
      if (l1('態') === 'idle' || l1('態') === 'block') {
        if (d > 160 && g('P1氣') >= 30 && frames % 60 === 0) { press('l', true); fired++ }
        else if (d > 72) press(toward, true);
        else { press(seq[mode % 3], true); if (frames % 6 === 0) mode++ }
      }
    }
    step();
    hp1min = Math.min(hp1min, g('P1體力')); hp2min = Math.min(hp2min, g('P2體力'));
    if (g('訊息') === 'OUGI1' || g('訊息') === 'OUGI2') ougi = 1;
    rounds.add(g('回合'));
  }
  ok('P1 的拳腳打得到電腦', hp2min < 100, '電腦最低體力 ' + hp2min);
  ok('電腦會反擊', hp1min < 100, 'P1 最低體力 ' + hp1min);
  ok('三戰兩勝打完，顯示勝利字幕', g('狀態') === 4 && ['P1WIN', 'CPUWIN', 'DRAW'].includes(g('訊息')) && (g('P1勝') === 2 || g('P2勝') === 2 || g('回合') > 4), [g('訊息'), g('P1勝'), g('P2勝'), '回合 ' + [...rounds].join(',')]);
  // 再開一場（空白鍵回標題、按 1），讓電腦停在原地，測必殺與連段奧義
  press(' ', true); n = 0; while (g('狀態') !== 0 && n++ < 200) step(); press(' ', false);
  press('1', true); n = 0; while (g('狀態') !== 2 && n++ < 300) step(); press('1', false);
  P2.lookupVariableByNameAndType('思').value = 1e9; // 電腦不再思考（停在原地）
  for (const k of ['左', '右', '上', '拳', '腳', '彈']) P2.lookupVariableByNameAndType(k).value = 'false';
  let got = 0;
  // 必殺：遠處放火球，飛過去打中電腦
  P1.setXY(-150, P1.y); P2.setXY(120, P2.y); step(2); P1.lookupVariableByNameAndType('態').value = 'idle'; st.lookupVariableByNameAndType('P1氣').value = 100;
  const hpF = g('P2體力'); press('l', true); step(3); press('l', false); let clones = 0; for (let i = 0; i < 60; i++) { step(); clones = Math.max(clones, vm.runtime.targets.filter((t) => !t.isOriginal && t.sprite.name === '火球').length) }
  ok('氣滿 30 可以放必殺：火球飛過去打中對手', clones > 0 && g('P2體力') < hpF && g('P1氣') <= 77, `火球 ${clones} 顆、扣 ${(hpF - g('P2體力')).toFixed(1)}`);
  // 連段奧義需要新的一回合（奧義每回合一次）：把體力補滿、奧用歸零後重新排位
  P1.lookupVariableByNameAndType('奧用').value = 0; P1.lookupVariableByNameAndType('路').value = 0; st.lookupVariableByNameAndType('P2體力').value = 100;
  P1.setXY(P2.x - 64, P1.y); step(30); const hpB = g('P2體力'); got = 0;
  for (const k of ['j', 'k', 'j']) {
    n = 0; while (l1('態') !== 'idle' && n++ < 60) step();
    P1.setXY(P2.x - 64, P1.y); press(k, true); step(3); press(k, false); step(26);
    if (g('訊息') === 'OUGI1') got = 1;
  }
  step(10); if (g('訊息') === 'OUGI1') got = 1;
  ok('連段奧義：拳 → 腳 → 拳 依序打中就發動（額外 20 傷害）', got && l1('奧用') === 1 && hpB - g('P2體力') >= 20 + 6 + 9 + 6 - 1, `扣了 ${(hpB - g('P2體力')).toFixed(1)}`);
  ok('執行過程沒有錯誤', errs.length === 0, errs.slice(0, 3).join(' | '));
  vm.quit();
  console.log(fails ? fails + ' 項失敗' : '全部通過');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('錯誤', e); process.exit(1) });
