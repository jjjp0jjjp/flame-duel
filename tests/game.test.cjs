// 遊戲本體自動測試（不需伺服器，直接開 file://）
//   node tests/game.test.cjs
// 1. 兩個版本都能載入，各模式隨機亂按 2000 幀不出錯
// 2. 確定性：同樣的輸入跑兩次，狀態雜湊必須相同
// 3. 回滾一致性：從中途快照 loadAll() 後重跑，結果必須和沒回滾時相同（連線對戰靠這個）
// 4. 每個角色的連段挑戰都打得出來（對五個角色、多種距離）
// 5. 新手教學可以從頭走到完成
// 6. 薪火計畫：快轉模擬不留痕跡、存檔、編招（快照、重播、招名）、學招規則、稱號、手機上的完整操作流程
//   PART=1 只跑 1～5、PART=2 只跑 6（兩份可以同時跑，比較快）；不設就全部跑
const { chromium } = require('playwright');
const path = require('path');
const url = (f) => 'file://' + path.resolve(__dirname, '..', f);
const PART = process.env.PART || '';
let fails = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (detail ? '  ' + detail : ''));
  if (!cond) fails++;
};

(async () => {
  const b = await chromium.launch();
  if (PART !== '1') await xinhuo(b);
  if (PART === '2') { await b.close(); console.log(fails ? fails + ' 項失敗' : '全部通過'); process.exit(fails ? 1 : 0) }
  for (const f of ['index.html', 'claude-artifact/fighter_v2.html']) {
    const pg = await b.newPage();
    const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(url(f));
    await pg.waitForTimeout(200);
    await pg.evaluate(() => {
      for (const m of [1, 2, 3]) {
        for (let c = 0; c < CH.length; c++) {
          sel[0] = c; sel[1] = (c + 2) % CH.length; startGame(m); G.vs = 0;
          for (let i = 0; i < 2000; i++) {
            for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyU', 'KeyI', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'ArrowLeft', 'ArrowRight', 'KeyZ', 'KeyC']) {
              keys[k] = Math.random() < 0.2 ? 1 : 0; if (keys[k]) pend[k] = 1;
            }
            step(); if (i % 50 === 0) draw();
          }
          G.pause = false; toMenu();
        }
      }
    });
    ok(f + ' 載入並執行各模式', errs.length === 0, errs.slice(0, 3).join(' | '));
    await pg.close();
  }

  const pg = await b.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(url('index.html'));
  await pg.waitForTimeout(200);

  // ---- 確定性與回滾一致性
  const det = await pg.evaluate(() => {
    const KS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyU', 'KeyI', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyZ', 'KeyX', 'KeyV', 'KeyB', 'KeyC', 'KeyN'];
    const res = [];
    const hash = () => rbFnv(canon(JSON.parse(snapAll())));
    for (let seed = 1; seed <= 6; seed++) {
      let s = seed * 7919;
      const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const N = 3000, inp = [];
      for (let i = 0; i < N; i++) inp.push(KS.map((k) => (rand() < (k.includes('A') || k.includes('D') || k.includes('Arrow') ? 0.35 : 0.12) ? 1 : 0)));
      const run = (from, snap) => {
        // 載入快照時連同「還沒被讀取的按鍵佇列」一起還原（停在不讀輸入的幀時，按鍵會留在佇列；連線回滾用網路輸入，不經過這裡）
        if (snap) { for (const k in pend) pend[k] = 0; for (const k in keys) keys[k] = 0; loadAll(snap[0]); Object.assign(pend, snap[1]) }
        let mid = null;
        for (let i = from; i < N; i++) {
          if (i === 1500) mid = [snapAll(), Object.assign({}, pend)];
          KS.forEach((k, j) => { keys[k] = inp[i][j]; if (keys[k]) pend[k] = 1; });
          step();
        }
        return [hash(), mid];
      };
      const setup = () => { sel[0] = seed % 5; sel[1] = (seed * 3) % 5; G.stage = seed % STG.length; startGame(2); G.vs = 0; for (const k in pend) pend[k] = 0; };
      setup(); const [h1, mid] = run(0);
      setup(); const [h2] = run(0);
      setup(); run(0); const [h3] = run(1500, mid);
      res.push([seed, h1, h2, h3, p1.wins + p2.wins]);
    }
    return res;
  });
  ok('確定性：同輸入兩次結果相同', det.every((r) => r[1] === r[2]), JSON.stringify(det.map((r) => r.slice(1, 3))));
  ok('回滾一致性：快照載入後重跑結果相同', det.every((r) => r[1] === r[3]));

  // ---- 重播：打完一整局 → 打包成連結 → 解碼重播，最後狀態必須完全相同
  const rp = await pg.evaluate(async () => {
    const out = [];
    const KS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyU', 'KeyI', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'ArrowLeft', 'ArrowRight', 'KeyZ', 'KeyC'];
    // 比對遊戲狀態（不含按鍵邊緣偵測 v1/v2 與電腦 AI 的內部計時，重播時兩者都用不到）
    const hash = () => { const o = JSON.parse(snapAll()); delete o.v1; delete o.v2; delete o.a.ai; delete o.b.ai; return rbFnv(canon(o)) };
    for (const m of [1, 2]) {
      for (let c = 0; c < 5; c += 2) {
        sel[0] = c; sel[1] = (c + 1) % 5; startGame(m); G.vs = 0;
        for (let i = 0; i < 30000 && G.phase !== 'over'; i++) {
          for (const k of KS) { if (Math.random() < 0.06) { keys[k] = keys[k] ? 0 : 1; if (keys[k]) pend[k] = 1 } } // 按住一段時間才換，接近真人
          step();
        }
        for (const k in keys) keys[k] = 0;
        const si = G.si, h = hash(), link = await codeEnc(rpPack());
        const o = await codeDec(link);
        if (!startReplay(o)) throw new Error("重播資料被判為無效"); G.vs = 0;
        while (G.si < si) step();
        out.push({ m, c, si, len: link.length, same: hash() === h, over: G.phase === 'over' });
        RP = null; toMenu();
      }
    }
    return out;
  });
  ok('重播：重播結果和原本完全相同', rp.every((r) => r.same && r.over), JSON.stringify(rp.map((r) => [r.m, r.si, r.same])));
  ok('重播連結長度合理（< 12000 字）', rp.every((r) => r.len < 12000), rp.map((r) => r.len).join(','));

  // ---- 街機模式流程（讓對手直接倒地，檢查關卡順序、魔王、接關、通關紀錄、設定還原）
  const arc = await pg.evaluate(() => {
    localStorage.removeItem('fd_arc');
    sel[0] = 2; sel[1] = 0; G.diff = 0; G.stage = 1;
    arcStart();
    const seen = [], log = [];
    let lost = false, dlgOK = true;
    for (let guard = 0; guard < 20 && ARC && !ARC.done; guard++) {
      const boss = ARC.i === ARC.L.length - 1; dlgOK = dlgOK && G.vs === 200 && ARC.dlg && ARC.dlg[0] === (boss ? BOSSL[0] : INTRO[2]) && (boss || ARC.dlg[1] === INTRO[ARC.L[ARC.i]]); G.vs = 0; seen.push(p2.ch.n + (p2.hm ? '×' + p2.hm : '') + '/難度' + G.diff);
      while (G.phase !== 'over') {
        if (G.phase === 'fight') { if (!lost && ARC.i === 1) { p1.st = 'ko'; } else p2.st = 'ko'; }
        step();
      }
      log.push(ARC.res);
      if (ARC.res === 'lose') lost = true;
      arcNext();
    }
    const done = !!(ARC && ARC.done), rec = localStorage.getItem('fd_arc');
    G.vs = 0; draw(); const story = dlgOK && done && ENDING.length === CH.length && INTRO.length === CH.length;
    toMenu();
    return { story, seen, log, done, rec, diff: G.diff, stage: G.stage, cont: JSON.parse(rec || '{}')[2] };
  });
  ok('街機劇情：每場開打前有對話、魔王戰專屬對白、通關顯示結局', arc.story);
  ok('街機：5 位對手各一次、最後是強化版的自己', arc.seen.length === 6 && new Set(arc.seen.map((s) => s[0])).size === 5 && /^影×1.3\/難度2$/.test(arc.seen[5]), arc.seen.join(' → '));
  ok('街機：輸了可以接關再戰同一位', arc.log.join(',') === 'win,lose,win,win,win,win' && arc.seen[1] === arc.seen[2], arc.log.join(','));
  ok('街機：通關後記錄接關次數，回選單還原難度與場景', arc.done && arc.cont === 1 && arc.diff === 0 && arc.stage === 1, JSON.stringify(arc));

  // ---- 3 對 3 隊伍戰、生存模式、一回合決勝與延續體力的重播
  const chain = await pg.evaluate(async () => {
    const out = {}, ko = (who) => { while (G.phase !== 'over') { if (G.phase === 'fight') who.st = 'ko'; step() } };
    // 隊伍戰：P1 先贏兩場、輸一場、再贏一場 → P1 勝
    TEAM = { A: [0, 1, 2], B: [3, 4, 5], ia: 0, ib: 0, ha: null, hb: null, mode: 1, res: null }; teamFight(); G.vs = 0;
    const seq = [];
    for (const lose of [0, 0, 1, 0]) { G.vs = 0; seq.push(CH[sel[0]].n + 'v' + CH[sel[1]].n); ko(lose ? p1 : p2); teamNext() }
    out.team = seq.join(',') === '烈v雷,烈v岩,烈v霜,鋼v霜' && TEAM && TEAM.done && G.msg.includes('P1');
    toMenu();
    // 生存：贏 4 場後輸 → 紀錄 4 勝、難度隨勝場上升
    localStorage.removeItem('fd_surv'); G.diff = 0; sel[0] = 6;
    SURV = { me: 6, n: 0, hp: null, d0: 0, last: -1, res: null }; survFight(); const diffs = [];
    for (let i = 0; i < 5; i++) { G.vs = 0; diffs.push(G.diff); ko(i < 4 ? p2 : p1); survNext() }
    out.surv = SURV.done && SURV.n === 4 && JSON.parse(localStorage.getItem('fd_surv'))[6] === 4 && diffs.join('') === '00011';
    toMenu(); out.restore = G.diff === 0 && !G.ft;
    // 延續體力的一回合對戰，重播後結果相同
    const KS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyU', 'KeyI', 'KeyJ', 'KeyK', 'KeyO', 'KeyL'];
    const hash = () => { const o = JSON.parse(snapAll()); delete o.v1; delete o.v2; delete o.a.ai; delete o.b.ai; return rbFnv(canon(o)) };
    HZ = 1; G.stage = 3; const MU0 = MU; MU = { m: 8 | 16, r: 0 }; const SST0 = SST; SST = [1, 1];
    chainStart(2, 7, 1, 40, 70); G.vs = 0;
    for (let i = 0; i < 20000 && G.phase !== 'over'; i++) { for (const k of KS) { if (Math.random() < 0.06) { keys[k] = keys[k] ? 0 : 1; if (keys[k]) pend[k] = 1 } } step() }
    for (const k in keys) keys[k] = 0;
    const si = G.si, h = hash(), o = await codeDec(await codeEnc(rpPack())); const started = startReplay(o); if (!started) throw new Error("重播資料被判為無效"); G.vs = 0; while (G.si < si) step();
    out.replay = hash() === h && G.phase === 'over' && G.hz === 1 && G.mu === 24 && p1.sty === 1 && p2.sty === 1; RP = null; HZ = 0; G.stage = 0; MU = MU0; SST = SST0; toMenu();
    return out;
  });
  // ---- 爬塔：贏了選強化卡、強化效果套用、輸了保存最高層數、帶強化的一層可以正確重播
  const tower = await pg.evaluate(async () => {
    localStorage.removeItem('fd_tower'); sel[0] = 5; const out = {};
    const ko = (f) => { G.vs = 0; while (G.phase !== 'over') { if (G.phase === 'fight') f.st = 'ko'; step() } };
    towerStart(); ko(p2); towerNext(); const cards = [...document.querySelectorAll('#tpick [data-id]')].map((b) => b.dataset.id);
    // 指定選「力量」與「不屈」測效果
    TOWER.pick.remove(); TOWER.pick = null; TOWER.perks.push('atk', 'bu'); TOWER.floor++; TOWER.hp = p1.hp; towerFight();
    out.pick = cards.length === 3 && new Set(cards).size === 3 && TOWER.floor === 2 && Math.abs(p1.sdm - 1.1 * (SST[0] ? STY[5].dm || 1 : 1)) < 1e-9 && p1.bu === 2;
    // 帶強化打一段隨機輸入，重播結果相同
    const KS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyU', 'KeyI', 'KeyJ', 'KeyK', 'KeyO', 'KeyL']; G.vs = 0;
    for (let i = 0; i < 1500 && G.phase !== 'over'; i++) { for (const k of KS) { if (Math.random() < 0.08) { keys[k] = keys[k] ? 0 : 1; if (keys[k]) pend[k] = 1 } } step() }
    for (const k in keys) keys[k] = 0;
    const hash = () => { const o = JSON.parse(snapAll()); delete o.v1; delete o.v2; delete o.a.ai; delete o.b.ai; return rbFnv(canon(o)) };
    const si = G.si, h = hash(), T = TOWER, o = await codeDec(await codeEnc(rpPack())); TOWER = null; const started = startReplay(o); G.vs = 0; while (started && G.si < si) step();
    out.replay = started && hash() === h && p1.bu >= 1 && JSON.stringify(o.pk[0]) === '["atk","bu"]'; RP = null; TOWER = T;
    towerFight(); ko(p1); towerNext(); out.lose = TOWER.done === 1 && towerBest(5) === 1; toMenu(); out.clean = !TOWER && !document.getElementById('tpick');
    return out;
  });
  const ach = await pg.evaluate(() => {
    ACS = { u: {}, n: {}, w: [] }; const out = {};
    sel[0] = 3; sel[1] = 0; startGame(1); G.vs = 0; while (G.phase !== 'over') { if (G.phase === 'fight') p2.st = 'ko'; step() }
    out.win = !!ACS.u.win && ACS.w.includes(3) && !ACS.u.online;
    // 電腦贏了不算自己的成就；重播中不計
    ACS = { u: {}, n: {}, w: [] }; startGame(1); G.vs = 0; while (G.phase !== 'over') { if (G.phase === 'fight') p1.st = 'ko'; step() } out.cpu = !ACS.u.win;
    for (let i = 0; i < 9; i++) achEv('parry', p1); const p9 = !ACS.u.parry10; achEv('parry', p2); const p2no = !ACS.u.parry10; achEv('parry', p1);
    out.count = p9 && p2no && !!ACS.u.parry10;
    RP = { a: [], b: [], n: 0 }; achEv('match', p1); out.replay = !ACS.u.win; RP = null; toMenu();
    achPanel(); out.panel = document.querySelectorAll('#tpick .achl > div').length === ACH.length; document.getElementById('tpick').remove();
    localStorage.removeItem('fd_ach'); ACS = { u: {}, n: {}, w: [] };
    return out;
  });
  ok('成就：自己獲勝才解鎖、電腦贏不算、累計型要達到次數、重播不計', ach.win && ach.cpu && ach.count && ach.replay && ach.panel, JSON.stringify(ach));
  const boss = await pg.evaluate(() => {
    localStorage.removeItem('fd_boss'); ACS = { u: {}, n: {}, w: [] }; const out = {};
    sel[0] = 4; bossStart(); G.vs = 0; out.setup = p2.ch === BOSS && p2.sc === 1.5 && !CH.includes(BOSS) && G.ft === 1 && G.time === 99 && !!HEAD[BOSS.li];
    // 亂打一陣、畫面與暫停畫面都能畫
    const KS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyU', 'KeyI', 'KeyJ', 'KeyK', 'KeyO', 'KeyL'];
    for (let i = 0; i < 1500 && G.phase !== 'over'; i++) { for (const k of KS) { if (Math.random() < .1) { keys[k] = keys[k] ? 0 : 1; if (keys[k]) pend[k] = 1 } } p1.hp = Math.max(p1.hp, 50); step(); if (i % 100 === 0) { draw(); G.pause = true; draw(); G.pause = false } }
    for (const k in keys) keys[k] = 0;
    // 體力過半後覺醒
    p2.hp = p2.ch.hp * .4; for (let i = 0; i < 60; i++) step(); out.phase2 = BOSSF.ph === 2 && p2.parm === 1;
    // 頭目放超必殺「焰雨」：特寫畫面要能畫（頭目不在角色清單裡）
    p2.st = 'idle'; p2.atk = null; p2.mt = 100; p2.start('ex'); for (let i = 0; i < 5; i++) step(); G.supEnd = performance.now() + 500; draw(); out.phase2 = out.phase2 && G.supCh === BOSS.li;
    // 打倒頭目：保存成績、解鎖成就
    while (G.phase !== 'over') { if (G.phase === 'fight') p2.st = 'ko'; step() } chainTip(); out.win = BOSSF.res === 'a' && bossBest() > 0 && !!ACS.u.boss;
    toMenu(); out.clean = !BOSSF && G.diff !== undefined; localStorage.removeItem('fd_ach'); ACS = { u: {}, n: {}, w: [] };
    return out;
  });
  ok('頭目戰：焰帝放大、不在角色清單、能正常對戰與暫停', boss.setup, JSON.stringify(boss));
  ok('頭目戰：體力過半覺醒、打倒後保存成績與成就、回選單清乾淨', boss.phase2 && boss.win && boss.clean);
  const tag = await pg.evaluate(async () => {
    const out = {}, H0 = human, hash = () => { const o = JSON.parse(snapAll()); delete o.v1; delete o.v2; delete o.a.ai; delete o.b.ai; if (o.t) o.t.r.forEach((r) => delete r.ai); return rbFnv(canon(o)) };
    const press = (inp, n) => { let k = 0; human = (K) => Object.assign({}, NI, K === K1 ? (k === 0 ? inp : {}) : {}); for (let i = 0; i < n; i++) { step(); k++ } human = H0 };
    tagStart([0, 3], [4, 5], 2); G.vs = 0; while (G.phase !== 'fight') step();
    press({ th: 1, lk: 1 }, 5); const swapped = p1.ch === CH[3] && G.tag.r[0].ch === CH[0] && G.tag.cd[0] > 100;
    press({ th: 1, lk: 1 }, 5); out.swap = swapped && p1.ch === CH[3];
    // 援護：場外隊友衝過去打中對手
    p1.x = 300; p2.x = 520; G.tag.ac[0] = 0; const h0 = p2.hp; press({ th: 1, hk: 1 }, 40); out.assist = p2.hp < h0 && G.tag.ac[0] > 300;
    // 場上的人倒下 → 隊友自動上場，回合繼續；再倒下才結束回合
    p1.hp = 0; p1.st = 'ko'; p1.kt = 0; for (let i = 0; i < 60; i++) step(); const forced = G.phase === 'fight' && p1.st !== 'ko' && p1.ch === CH[0];
    p1.hp = 0; p1.st = 'ko'; p1.kt = 0; for (let i = 0; i < 30; i++) step(); out.ko = forced && (G.phase === 'ko' || G.phase === 'over') && p2.wins === 1;
    // 回滾一致：帶換人、援護的亂數輸入，從中途快照重跑
    tagStart([1, 6], [9, 12], 2); G.vs = 0; while (G.phase !== 'fight') step();
    let sd = 99; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, inp = [];
    for (let i = 0; i < 1600; i++) inp.push([{ r: R() < .4 ? 1 : 0, l: R() < .25 ? 1 : 0, lp: R() < .08 ? 1 : 0, hk: R() < .05 ? 1 : 0, th: R() < .03 ? 1 : 0, lk: R() < .06 ? 1 : 0 }, { l: R() < .4 ? 1 : 0, r: R() < .25 ? 1 : 0, hp: R() < .08 ? 1 : 0, th: R() < .03 ? 1 : 0, hk: R() < .06 ? 1 : 0 }]);
    const go = (from, to) => { let k = from; human = (K) => Object.assign({}, NI, inp[Math.min(k, inp.length - 1)][K === K1 ? 0 : 1]); for (; k < to; k++) step(); human = H0 };
    go(0, 800); const mid = snapAll(); go(800, 1600); const hA = snapAll(), swaps = G.tag.cd.some((c) => c > 0) || G.tag.ac.some((c) => c < 300); loadAll(mid); go(800, 1600); out.rollback = snapAll() === hA;
    // 重播：換人戰可以正確重播
    const si = G.si, h = hash(), o = await codeDec(await codeEnc(rpPack())); const started = startReplay(o); G.vs = 0; while (started && G.si < si) step();
    out.replay = started && !!G.tag && hash() === h; RP = null; toMenu();
    // 電腦對電腦打完一整場不出錯
    G.diff = 2; tagStart([7, 14], [2, 10], 1); G.vs = 0; human = (k) => (k === K1 ? aiInput(p1, p2) : NI); let n = 0; while (G.phase !== 'over' && n++ < 30000) step(); human = H0; out.ai = G.phase === 'over'; draw(); G.diff = 0; toMenu(); out.clean = !G.tag;
    return out;
  });
  ok('換人戰：投技＋輕腳換人、冷卻中不能再換', tag.swap, JSON.stringify(tag));
  ok('換人戰：援護會打中對手；場上的人倒下由隊友接替，兩人都倒下才結束回合', tag.assist && tag.ko);
  ok('換人戰：快照載入後重跑結果相同（連線回滾）、可以正確重播', tag.rollback && tag.replay);
  ok('換人戰：電腦對電腦能打完一整場、回選單清乾淨', tag.ai && tag.clean);
  const fin = await pg.evaluate(() => {
    const out = {}, H0 = human;
    // 機器人照路線出招（和連段挑戰相同的節奏）；blk＝對手一直防禦
    const go = (c, blk) => { sel[0] = c; sel[1] = 4; startGame(2); G.vs = 0; while (G.phase !== 'fight') step(); p1.x = 380; p2.x = 450; p1.mt = 0;
      const seq = ROUTE[c]; let idx = 0, last = null, wait = false, used = 0, dmg = 0;
      human = (k) => { const i = Object.assign({}, NI); if (k !== K1) { if (blk) { i[p2.dir > 0 ? 'l' : 'r'] = 1; i.d = 1 } return i } if (used || !actable(p1) || (p1.rp | 0) >= seq.length) return i;
        if (Math.abs(p2.x - p1.x) > 62) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i } Object.assign(i, routeInput(seq[p1.rp | 0], p1)); return i };
      const h0 = p2.hp; let fh = 0; for (let f = 0; f < 600; f++) { const hp = p2.hp; if (blk) p2.gd = 100; /* 一直防禦：防禦耐久保持全滿（不測防禦崩潰） */ step(); if (p1.atk && p1.atk.key === 'fin') { used = 1; if (p2.hp < hp) fh += hp - p2.hp } }
      human = H0; return { used, fu: p1.fu, fh, total: h0 - p2.hp } };
    const a = go(0, false); out.trigger = a.used === 1 && a.fu === 1 && a.fh > 5;
    // 同一回合再打一次路線不會再觸發
    let again = 0; { const seq = ROUTE[0]; let idx = 0, last = null, wait = false; p1.x = 380; p2.x = 450; p2.st = 'idle'; p2.stun = 0; p1.st = 'idle'; p1.atk = null;
      human = (k) => { const i = Object.assign({}, NI); if (k !== K1 || again || !actable(p1) || (p1.rp | 0) >= seq.length) return i; if (Math.abs(p2.x - p1.x) > 62) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i } Object.assign(i, routeInput(seq[p1.rp | 0], p1)); return i };
      for (let f = 0; f < 500; f++) { step(); if (p1.atk && p1.atk.key === 'fin') again = 1 } human = H0 }
    out.once = again === 0;
    const b = go(0, true); out.blocked = b.used === 0;
    // 困難的電腦在實戰中會打出奧義
    const R0 = Math.random; let sd = 777; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; // 固定亂數，結果不會因運氣而不穩
    NOFX = 1; let uses = 0; for (let m = 0; m < 12; m++) { sel[0] = m; sel[1] = (m + 5) % 16; G.diff = 2; startGame(1); G.vs = 0; human = (k) => (k === K1 ? aiInput(p1, p2) : NI); let n = 0; while (G.phase !== 'over' && n++ < 20000) { step(); if ((p1.atk && p1.atk.key === 'fin') || (p2.atk && p2.atk.key === 'fin')) { uses++; while ((p1.atk && p1.atk.key === 'fin') || (p2.atk && p2.atk.key === 'fin')) step() } } human = H0 }
    Math.random = R0; NOFX = 0; G.diff = 0; toMenu(); out.ai = uses > 0; out.uses = uses;
    return out;
  });
  ok('連段奧義：照路線打中會接出奧義、同回合只能一次、被擋不會觸發', fin.trigger && fin.once && fin.blocked, JSON.stringify(fin));
  ok('連段奧義：困難的電腦在實戰中會打出奧義', fin.ai, '12 場共 ' + fin.uses + ' 次');
  const finw = await pg.evaluate(() => {
    const H0 = human;
    // 不取消、每招等收招完再出（gap＝兩招之間額外等幾幀）；木樁不防禦
    const go = (c, gap) => { sel[0] = c; sel[1] = 4; startGame(3); G.vs = 0; while (G.phase !== 'fight') step(); TR.dm = 0; p1.x = 380; p2.x = 450;
      const seq = ROUTE[c]; let idx = 0, wt = 0, used = 0, maxp = 0, near = 1;
      human = (k) => { const i = Object.assign({}, NI); if (k !== K1 || idx >= seq.length) return i; if (!actable(p1)) { wt = 0; return i } if (wt++ < gap) return i;
        if (Math.abs(p2.x - p1.x) > 90) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i } Object.assign(i, routeInput(seq[idx], p1)); idx++; wt = 0; return i };
      for (let f = 0; f < 800; f++) { step(); maxp = Math.max(maxp, routeProg(p1)); if (p1.atk && p1.atk.key === 'fin') used = 1 }
      human = H0; return { used, maxp } };
    const link = CH.map((_, c) => go(c, 0)), late = go(0, 170);
    toMenu(); return { link: link.every((r) => r.used), late: !late.used && late.maxp <= 1, detail: [link, late] };
  });
  ok('連段奧義：不取消、收招後再出也能接（2.5 秒內打中下一招）', finw.link, JSON.stringify(finw.detail[0]));
  ok('連段奧義：兩招間隔超過 2.5 秒就重算', finw.late, JSON.stringify(finw.detail[1]));
  const finx = await pg.evaluate(() => {
    const H0 = human;
    // seq＝依序出的招（可夾別的招）；hitAt＝第幾招之後讓木樁打中自己
    const go = (seq, hitAt) => { sel[0] = 0; sel[1] = 4; startGame(3); G.vs = 0; while (G.phase !== 'fight') step(); TR.dm = 0; p1.x = 380; p2.x = 450; let idx = 0, used = 0, hit = 0;
      human = (k) => { const i = Object.assign({}, NI); if (k !== K1 || idx >= seq.length || !actable(p1) || !(p2.st === 'idle' || p2.st === 'hit')) return i; if (Math.abs(p2.x - p1.x) > 62) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i }
        if (hitAt && idx === hitAt && !hit) { hit = 1; p2.st = 'idle'; p2.stun = 0; p2.dir = p1.x > p2.x ? 1 : -1; p2.start('lp'); return i } Object.assign(i, routeInput(seq[idx], p1)); idx++; return i };
      for (let f = 0; f < 700; f++) { step(); if (p1.atk && p1.atk.key === 'fin') used = 1 }
      human = H0; return used };
    const R0 = ROUTE[0], other = ['lp', 'hp', 'lk', 'hk'].find((k) => !R0.includes(k));
    const out = { mix: go(R0.flatMap((k, j) => (j === 1 || j === 3 ? [other, k] : [k])), 0), hitReset: go(R0, 2) };
    toMenu(); return out;
  });
  ok('連段奧義：路線招式中間夾別的招也能接出奧義', finx.mix === 1, JSON.stringify(finx));
  ok('連段奧義：途中自己被打中，路線重算', finx.hitReset === 0, JSON.stringify(finx));
  // 奧義路線與超奧義連招只用攻擊鍵（不需要方向鍵），按的時候帶著方向也算同一顆鍵
  const fdir = await pg.evaluate(() => {
    const plain = ROUTE.every((R) => R.every((k) => ['lp', 'hp', 'lk', 'hk'].includes(k))) && SROUTE.every((R) => R.every((k) => ['lp', 'hp', 'lk', 'hk', 'sp'].includes(k)));
    const H0 = human; sel[0] = 0; sel[1] = 4; startGame(3); G.vs = 0; while (G.phase !== 'fight') step(); TR.dm = 0; p1.x = 380; p2.x = 450;
    const seq = ROUTE[0]; let idx = 0, used = 0;
    human = (k) => { const i = Object.assign({}, NI); if (k !== K1 || idx >= seq.length || !actable(p1) || !(p2.st === 'idle' || p2.st === 'hit')) return i; if (Math.abs(p2.x - p1.x) > 62) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i }
      i[seq[idx]] = 1; i[p1.dir > 0 ? 'r' : 'l'] = 1; idx++; return i }; // 每招都按著「前」
    for (let f = 0; f < 700; f++) { step(); if (p1.atk && p1.atk.key === 'fin') used = 1 }
    human = H0; toMenu(); return { plain, used };
  });
  ok('連段奧義：路線只用攻擊鍵，帶方向按也算', fdir.plain && fdir.used === 1, JSON.stringify(fdir));
  const fperk = await pg.evaluate(() => {
    const H0 = human;
    // pk＝強化卡、gap＝兩招之間等幾幀、mt＝開打的氣、twice＝路線打兩次；回傳奧義次數、極・奧義、奧義傷害
    const go = (pk, o) => { G.pko = [pk, []]; sel[0] = 0; sel[1] = 4; startGame(2); G.vs = 0; while (G.phase !== 'fight') step(); p1.x = 380; p2.x = 450; p1.mt = o.mt || 0;
      const seq = o.twice ? ROUTE[0].concat(ROUTE[0]) : ROUTE[0]; let idx = 0, wt = 0, fins = 0, f2 = 0, fd = 0, inFin = 0;
      human = (k) => { const i = Object.assign({}, NI); if (k !== K1) return i; if (p1.atk && p1.atk.key === 'fin' && o.f2) { i.sp = 1; return i } if (idx >= seq.length || !actable(p1)) { wt = 0; return i } if (wt++ < (o.gap || 0)) return i;
        if (Math.abs(p2.x - p1.x) > 90) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i } Object.assign(i, routeInput(seq[idx], p1)); idx++; wt = 0; return i };
      for (let f = 0; f < 1600; f++) { const cd0 = p2.cd; step(); const fk = p1.atk && p1.atk.key === 'fin'; if (fk && !inFin) fins++; inFin = fk; if (fk) fd += Math.max(0, p2.cd - cd0); /* 只算直接傷害（燒傷不受加成）*/ if (p1.atk && p1.atk.key === 'fin2') f2 = 1; if (!o.f2 && (p2.st === 'down' || p2.kd)) { p2.st = 'idle'; p2.kd = 0; p2.y = GY; p2.vy = 0; p2.stun = 0 } }
      human = H0; return { fins, f2, fd: +fd.toFixed(2), mt: Math.round(p1.mt) } };
    const out = {};
    out.base2 = go([], { twice: 1 }).fins; out.fn2 = go(['fn2'], { twice: 1 }).fins;
    out.f2c = go(['f2c'], { mt: 10, f2: 1 }).f2; out.f2no = go([], { mt: 10, f2: 1 }).f2;
    out.rpw = go(['rpw'], { gap: 170 }).fins; out.rpw0 = go([], { gap: 170 }).fins;
    const d0 = go([], {}).fd, d1 = go(['fdm'], {}).fd; out.fdm = +(d1 / d0).toFixed(2);
    toMenu(); return out;
  });
  const fmore = await pg.evaluate(() => {
    const H0 = human, out = {};
    // 簡易操作：只連按輕拳，靠近就按（每 2 幀按一次）
    const bad = []; for (let c = 0; c < CH.length; c++) { G.smo = [1, 0]; sel[0] = c; sel[1] = 4; startGame(2); G.vs = 0; while (G.phase !== 'fight') step(); p1.x = 380; p2.x = 450; let used = 0;
      human = (k) => { const i = Object.assign({}, NI); if (k !== K1) return i; if (Math.abs(p2.x - p1.x) > 70) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i } if (G.frame % 2) i.lp = 1; return i };
      for (let f = 0; f < 400 && !used; f++) { step(); if (p1.atk && p1.atk.key === 'fin') used = 1 } if (!used) bad.push(CH[c].n) }
    out.simple = bad.join(''); human = H0;
    // 奧義 K.O.／極・奧義 K.O.
    const ko = (f2) => { sel[0] = 0; sel[1] = 4; startGame(2); G.vs = 0; while (G.phase !== 'fight') step(); p1.x = 380; p2.x = 450; p1.mt = 100; const seq = ROUTE[0];
      human = (k) => { const i = Object.assign({}, NI); if (k !== K1) return i; if (p1.atk && p1.atk.key === 'fin' && f2) { i.sp = 1; return i } if (!actable(p1)) return i; if (Math.abs(p2.x - p1.x) > 62) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i } return Object.assign(i, routeInput(seq[Math.min(p1.rp | 0, seq.length - 1)], p1)) };
      // 路線前兩招不能先打倒：鎖住體力直到奧義出手
      let set = 0; for (let f = 0; f < 400 && G.phase === 'fight'; f++) { if (!set && p1.atk && p1.atk.key === (f2 ? 'fin2' : 'fin')) { p2.hp = 1; set = 1 } else if (!set) p2.hp = Math.max(p2.hp, 40); step() }
      human = H0; return G.msg };
    out.ko1 = ko(0); out.ko2 = ko(1);
    // 訓練模式：奧義示範會自動打出奧義與極・奧義，結束後交還操作
    sel[0] = 5; sel[1] = 4; startGame(3); G.vs = 0; while (G.phase !== 'fight') step(); demoStart(); let s1 = 0, s2 = 0, n = 0;
    while (TR.demo && n++ < 700) { step(); if (p1.atk && p1.atk.key === 'fin') s1 = 1; if (p1.atk && p1.atk.key === 'fin2') s2 = 1 }
    out.demo = s1 && s2 && !TR.demo && n < 700; out.demoN = n; toMenu(); return out;
  });
  ok('簡易操作：每位角色只連按輕拳也能打出連段奧義', fmore.simple === '', fmore.simple);
  ok('用奧義／極・奧義打倒對手顯示專屬字樣', fmore.ko1 === '奧義 K.O.' && fmore.ko2 === '極・奧義 K.O.', fmore.ko1 + '／' + fmore.ko2);
  ok('訓練模式：奧義示範自動打出奧義與極・奧義，結束後交還操作', fmore.demo, fmore.demoN + ' 幀');
  ok('爬塔奧義強化卡：奧義連發、極意（50 氣）、連綿（時間加倍）、奧義強化（+30%）', fperk.base2 === 1 && fperk.fn2 === 2 && fperk.f2c === 1 && fperk.f2no === 0 && fperk.rpw === 1 && fperk.rpw0 === 0 && fperk.fdm > 1.25 && fperk.fdm < 1.35, JSON.stringify(fperk));
  const fin2 = await pg.evaluate(() => {
    const out = {}, H0 = human;
    // 照路線打、奧義途中一直按必殺；mt＝開打時的氣、tag＝2 對 2（等援護冷卻結束）
    const go = (c, mt, tag) => { if (tag) { tagStart([c, 9], [4, 1], 2) } else { sel[0] = c; sel[1] = 4; startGame(2) } G.vs = 0; while (G.phase !== 'fight') step(); if (tag) for (let j = 0; j < 70; j++) step();
      p1.x = 380; p2.x = 450; p1.mt = mt; p2.mt = 0;
      const seq = ROUTE[c]; let idx = 0, last = null, wait = false; const r = { f2: 0, kd: 0, ast: 0, prog: [] };
      human = (k) => { const i = Object.assign({}, NI); if (k !== K1) return i; if (p1.atk && p1.atk.key === 'fin') { i.sp = 1; return i } if (idx >= seq.length) return i;
        if (wait) { if (p1.atk && p1.atk !== last) { last = p1.atk; wait = false } else return i }
        if (!actable(p1) || (p1.rp | 0) >= seq.length) return i; if (Math.abs(p2.x - p1.x) > 62) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i }
        Object.assign(i, routeInput(seq[p1.rp | 0], p1)); return i };
      for (let f = 0; f < 700; f++) { const m0 = p1.mt; step(); if (p1.atk && p1.atk.key === 'fin2' && p1.t === 0 && r.drop === undefined) r.drop = Math.round(m0 - p1.mt); const pr = routeProg(p1); if (pr && r.prog[r.prog.length - 1] !== pr) r.prog.push(pr); if (p1.atk && p1.atk.key === 'fin2') { r.f2 = 1; if (p2.kd) r.kd = 1 } if (projs.some((p) => p.k === 'ast' && p.a.tj) && !r.ast) { r.ast = 1; r.ac = G.tag.ac[0] } }
      r.mt = Math.round(p1.mt); human = H0; return r };
    const bad = []; let mt1 = true; for (let c = 0; c < CH.length; c++) { const r = go(c, 100); if (!r.f2 || !r.kd) bad.push(c + ':' + r.f2 + r.kd); if (!(r.drop >= 95)) mt1 = false }
    out.all = bad.length === 0; out.bad = bad.join(' '); out.cost = mt1;
    out.nomt = go(0, 0).f2 === 0;
    const p = go(3, 0); out.prog = p.prog.join(',');
    const t = go(0, 0, 1); out.tag = t.ast === 1 && t.ac > 380;
    // 困難電腦看到路線只差一招時會爆氣
    const R1 = Math.random; let sd2 = 4242; Math.random = () => (sd2 = (sd2 * 16807) % 2147483647) / 2147483647;
    sel[0] = 0; sel[1] = 4; G.diff = 2; startGame(1); G.vs = 0; while (G.phase !== 'fight') step(); let br = 0, fins = 0;
    for (let n = 0; n < 12; n++) { p1.x = 380; p2.x = 450; p1.st = p2.st = 'idle'; p1.atk = p2.atk = null; p1.stun = p2.stun = 0; p1.fu = 0; p2.bu = 1; p1.hp = p1.ch.hp; p2.hp = p2.ch.hp; projs = []; p2.ai.bdr = 0; p2.ai.bd = 0;
      const seq = ROUTE[0]; let idx = 0, last = null, wait = false, b = 0;
      human = (k) => { if (k !== K1) return aiInput(p2, p1); const i = Object.assign({}, NI); if (idx >= seq.length) return i; if (wait) { if (p1.atk && p1.atk !== last) { last = p1.atk; wait = false } else return i }
        if (!(idx === 0 || (p1.atk === last && p1.hit && p1.t > p1.atk.su) || actable(p1))) return i; Object.assign(i, routeInput(seq[idx], p1)); idx++; wait = true; return i };
      for (let f = 0; f < 120; f++) { step(); if (p2.atk && p2.atk.key === 'burst') b = 1; if (p1.atk && p1.atk.key === 'fin') { fins++; break } } br += b }
    Math.random = R1; human = H0; G.diff = 0; out.burst = br;
    G.tag = null; toMenu(); return out;
  });
  ok('極・奧義：每位角色奧義途中按必殺都會升級並擊倒、消耗 100 氣；氣不夠不會升級', fin2.all && fin2.cost && fin2.nomt, JSON.stringify(fin2));
  ok('連段奧義路線進度依序增加', fin2.prog === '1,2,3,4,5', fin2.prog);
  const f2u = await pg.evaluate(() => {
    // 每位角色都有極・奧義：名稱不重複、有專屬演出、和奧義至少有一項效果不同
    const SAME = ['d', 'd2', 'hits', 'ac', 'name', 'ex', 'cost', 'fin', 'su', 'rc', 'st', 'kb', 'mkb', 'hs', 'knock', 'rep', 'launch', 'thru', 'vx', 'gap', 'h'];
    const bad = [], names = new Set();
    CH.forEach((c, i) => { const a = c.mv.fin, b = c.mv.fin2; if (!b) { bad.push(c.n + '沒有'); return } names.add(c.nm.fin2); if (typeof F2A[i] !== 'function') bad.push(c.n + '沒演出');
      const diff = Object.keys(b).filter((k) => !SAME.includes(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k])); if (!diff.length) bad.push(c.n + '和奧義一樣') });
    // 晚按也能升級：鋼的奧義會擊倒，等對手倒地後才按必殺
    const H0 = human; sel[0] = 1; sel[1] = 4; startGame(2); G.vs = 0; while (G.phase !== 'fight') step(); p1.x = 380; p2.x = 450; p1.mt = 100; const seq = ROUTE[1]; let late = 0, pressed = 0;
    human = (k) => { const i = Object.assign({}, NI); if (k !== K1) return i; if (p1.atk && p1.atk.key === 'fin') { if (p2.st === 'down') { i.sp = 1; pressed = 1 } return i } if (!actable(p1)) return i; if (Math.abs(p2.x - p1.x) > 62) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i } return Object.assign(i, routeInput(seq[Math.min(p1.rp | 0, seq.length - 1)], p1)) };
    for (let f = 0; f < 500 && !late; f++) { step(); if (p1.atk && p1.atk.key === 'fin2') late = 1 } human = H0; toMenu();
    return { bad: bad.join('、'), uniq: names.size === CH.length, art: CH.every((_, i) => typeof F2A[i] === 'function'), late, pressed };
  });
  const more10 = await pg.evaluate(() => {
    const out = {}, H0 = human;
    // 頭目：第二階段打中玩家時接出極・焰帝滅世（每場一次）
    const R0 = Math.random; let sd = 2024; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    sel[0] = 0; bossStart(); G.vs = 0; while (G.phase !== 'fight') step(); p2.hp = p2.ch.hp * .45; let bf = 0, n = 0, kd = 0;
    human = (k) => (k === K1 ? NI : NI);
    while (n++ < 4000 && G.phase === 'fight' && !bf) { p1.hp = p1.ch.hp; step(); if (p2.atk && p2.atk.key === 'bfin') { bf = 1; for (let j = 0; j < 200; j++) { step(); if (p1.kd || p1.st === 'down' || p1.st === 'ko') kd = 1 } } }
    Math.random = R0; human = H0; out.boss = bf && kd && p2.bf === 1; out.bd = [bf, kd, p2.bf, n, G.phase, BOSSF && BOSSF.ph, Math.round(p2.hp), p2.boss, G.mode]; toMenu(); bossEnd();
    // 選角預覽的奧義示範：自動打完路線、奧義、極・奧義，再回到選單
    demoMenu(5); let s1 = 0, s2 = 0; n = 0; while (G.phase !== 'menu' && n++ < 2000) { step(); if (p1 && p1.atk && p1.atk.key === 'fin') s1 = 1; if (p1 && p1.atk && p1.atk.key === 'fin2') s2 = 1 }
    out.demo = s1 && s2 && G.phase === 'menu' && !TR.auto; out.demoN = n;
    // 觸控提示：烈打中輕拳後，下一招是輕腳：輕腳鍵發光，路線不需要方向，搖桿箭頭不亮
    const pad = $('pad'), d0 = pad.style.display; pad.style.display = 'flex';
    sel[0] = 0; sel[1] = 4; startGame(3); G.vs = 0; while (G.phase !== 'fight') step(); p1.x = 380; p2.x = 450; p1.dir = 1; p1.rp = 1; p1.rpt = 100; PADH = ''; padHint();
    const lit = [...pad.querySelectorAll('button.hint')].map((b) => b.dataset.k).join(); out.pad = lit === PADK[ROUTE[0][1]] && $('sarw').className === '';
    p1.rp = 0; p1.rpt = 0; padHint(); out.padOff = !pad.querySelector('button.hint') && $('sarw').className === ''; pad.style.display = d0; PADH = ''; toMenu();
    return out;
  });
  ok('頭目第二階段會打出極・焰帝滅世並擊倒玩家', more10.boss, JSON.stringify(more10));
  ok('選角的奧義示範會自動打出奧義與極・奧義並回到選單', more10.demo, more10.demoN + ' 幀');
  ok('觸控：路線下一招的按鍵會發光，沒有進度時熄滅', more10.pad && more10.padOff, JSON.stringify(more10));
  const sup = await pg.evaluate(() => {
    const H0 = human, out = {}, HZ0 = HZ, MU0 = MU, G0 = G.stage; HZ = 0; MU = { m: 0, r: 0 }; G.stage = 0;
    // kata：照 seq 出招（空放），gap＝兩招之間多等幾幀；blk＝對手一直防禦；hitAt＝第幾招前讓對手先打中自己
    const kata = (c, o) => { o = o || {}; sel[0] = c; sel[1] = 4; startGame(2); G.vs = 0; while (G.phase !== 'fight') step(); p1.x = 300; p2.x = 300 + (o.dist || 260); p1.mt = 100;
      const S = o.seq || SROUTE[c]; let idx = 0, wt = 0, rush = 0, used = 0, hit = 0, sup = 0;
      human = (k) => { const i = Object.assign({}, NI); if (k !== K1) { if (o.blk) i[p2.dir > 0 ? 'l' : 'r'] = 1; return i } if (idx >= S.length || !actable(p1)) { wt = 0; return i } if (wt++ < (o.gap || 0)) return i;
        if (o.hitAt && idx === o.hitAt && !hit) { hit = 1; p2.x = p1.x + p1.dir * 60; p2.st = 'idle'; p2.stun = 0; p2.dir = -p1.dir; p2.start('lp'); return i }
        const nx = S[idx++]; wt = 0; return Object.assign(i, nx === 'sp' ? { sp: 1 } : routeInput(nx, p1)) };
      for (let f = 0; f < 600; f++) { step(); if (p1.atk && p1.atk.key === 'sup') sup = 1; if (p1.atk && p1.atk.key === 'fin3') used = 1 }
      human = H0; return { sup, used, s3: p1.s3 } };
    // 每位角色：遠處空放整套連招 → 最後必殺變成突進 → 衝中接超奧義
    const bad = []; for (let c = 0; c < CH.length; c++) { const r = kata(c); if (!r.sup || !r.used || r.s3 !== 1) bad.push(CH[c].n) } out.bad = bad.join('');
    // 少打一招：最後的必殺只是普通必殺
    const S0 = SROUTE[0]; out.skip = kata(0, { seq: [S0[0], S0[2], S0[3], 'sp'] }).sup === 0;
    // 兩招間隔超過 1.5 秒就重算
    out.late = kata(0, { gap: 110 }).sup === 0;
    // 連招途中被打中就重算
    out.hitReset = kata(0, { hitAt: 3 }).sup === 0;
    // 對手防禦：突進被擋就落空，本回合還能再試
    const b = kata(0, { blk: 1, dist: 200 }); out.blocked = b.sup === 1 && b.used === 0 && !b.s3;
    // 同回合用過後，再打一次連招只是普通必殺
    kata(0); const S = SROUTE[0]; let idx = 0, sup2 = 0; p1.x = 300; p2.x = 560; p2.st = 'idle'; p2.y = GY; p2.vy = 0; p2.kd = 0; p1.st = 'idle'; p1.atk = null;
    human = (k) => { const i = Object.assign({}, NI); if (k !== K1 || idx >= S.length || !actable(p1)) return i; const nx = S[idx++]; return Object.assign(i, nx === 'sp' ? { sp: 1 } : routeInput(nx, p1)) };
    for (let f = 0; f < 400; f++) { step(); if (p1.atk && p1.atk.key === 'sup') sup2 = 1 } human = H0; out.once = sup2 === 0;
    // 超奧義打倒對手顯示專屬字樣
    sel[0] = 0; sel[1] = 4; startGame(2); G.vs = 0; while (G.phase !== 'fight') step(); p1.x = 300; p2.x = 560; idx = 0; let set = 0;
    human = (k) => { const i = Object.assign({}, NI); if (k !== K1 || idx >= S.length || !actable(p1)) return i; const nx = S[idx++]; return Object.assign(i, nx === 'sp' ? { sp: 1 } : routeInput(nx, p1)) };
    for (let f = 0; f < 600 && G.phase === 'fight'; f++) { if (!set && p1.atk && p1.atk.key === 'fin3') { p2.hp = 1; set = 1 } else if (!set) p2.hp = Math.max(p2.hp, 60); step() }
    human = H0; out.ko = G.msg; toMenu(); HZ = HZ0; MU = MU0; G.stage = G0; return out;
  });
  ok('超奧義：每位角色空放整套連招都能發動（最後必殺變突進、衝中接超奧義）', sup.bad === '', sup.bad);
  ok('超奧義：少打一招、間隔超過 1.5 秒、途中被打中都會重算', sup.skip && sup.late && sup.hitReset, JSON.stringify(sup));
  ok('超奧義：突進被擋就落空、本回合還能再試；成功後同回合不能再用', sup.blocked && sup.once, JSON.stringify(sup));
  ok('超奧義打倒對手顯示「超奧義 K.O.」', sup.ko === '超奧義 K.O.', sup.ko);
  ok('每位角色都有專屬的極・奧義（名稱、演出、效果都不同）', !f2u.bad && f2u.uniq && f2u.art, f2u.bad);
  ok('極・奧義：對手被奧義打倒地後才按必殺也來得及', f2u.late === 1 && f2u.pressed === 1, JSON.stringify(f2u));
  ok('合體奧義：2 對 2 打出奧義時隊友夾擊並消耗援護', fin2.tag);
  ok('困難電腦會在路線最後一招前爆氣破解', fin2.burst >= 2, '12 次中爆氣 ' + fin2.burst + ' 次');
  const ntag = await pg.evaluate(() => {
    // 連線 2 對 2 的再戰：房主把第一位換成原本的隊友，隊友自動換成原本的第一位；對手換角不影響隊友
    const keep = { on: NET.on, slot: NET.slot }; NET.slot = 0;
    beginNet(0, 5, 2, 2, 1, [0, 0], 0, 0, [0, 0], [[0, 9], [5, 14]]); const a = G.tag ? G.tag.tm.map((x) => x.slice()) : null;
    G.phase = 'over'; NET.pk = 9; NET.rpk = 6; NET.reL = 1; NET.reR = 1; netCheckRe(); const b = G.tag ? G.tag.tm : null, rst = NET.rst && NET.rst.tm;
    const bad = valTm([[1, 1], [2, 3]]) === null && valTm([[1, 2]]) === null && valTm([[1, 99], [2, 3]]) === null;
    NET.on = keep.on; NET.slot = keep.slot; NET.started = false; NET.rst = null; NET.tm = null; G.tag = null; toMenu();
    return { a, b, rst, bad };
  });
  ok('連線 2 對 2：開局建立雙方隊伍、再戰換角時隊友自動調整', JSON.stringify(ntag.a) === '[[0,9],[5,14]]' && JSON.stringify(ntag.b) === '[[9,0],[6,14]]' && JSON.stringify(ntag.rst) === '[[9,0],[6,14]]' && ntag.bad, JSON.stringify(ntag));
  ok('爬塔：贏了出現 3 張不同的強化卡，選了之後效果套用', tower.pick);
  ok('爬塔：帶強化的對戰可以正確重播', tower.replay);
  ok('爬塔：輸了保存最高層數、回選單清乾淨', tower.lose && tower.clean);
  ok('隊伍戰：輪番上陣、輸的換人、最後判定勝負', chain.team);
  ok('生存：勝場累積、難度上升、保存最佳紀錄', chain.surv);
  ok('連戰結束後還原難度與回合設定', chain.restore);
  ok('延續體力的一回合對戰可正確重播', chain.replay);

  // ---- 對戰機制（用腳本輸入驗證）
  const mech = await pg.evaluate(() => {
    const H0 = human, out = {};
    const hash0 = () => { const o = JSON.parse(snapAll()); delete o.v1; delete o.v2; delete o.a.ai; delete o.b.ai; return rbFnv(canon(o)) };
    const setup = (a, b) => { sel[0] = a; sel[1] = b; startGame(2); G.vs = 0; while (G.phase !== 'fight') step(); p1.x = 400; p2.x = 470; p1.mt = p2.mt = 0 };
    // f(n) 回傳 [P1 輸入, P2 輸入]
    const run = (n, f) => { let k = 0; human = (K) => { const r = f(k); return Object.assign({}, NI, K === K1 ? r[0] : r[1]) }; for (let i = 0; i < n; i++) { step(); if (G.hitstop === 0) k++ } human = H0 };
    // 精準招架：P1 重拳，P2 在快打到前按 →
    setup(0, 0); run(40, (k) => [k === 0 ? { hp: 1 } : {}, k === 5 ? { l: 1 } : {}]);
    out.parry = p2.hp === p2.ch.hp && !p1.hit;
    // 確反：P2 在收招中被打，傷害比平常高
    setup(0, 0); p2.st = 'atk'; p2.atk = Object.assign({ key: 'hk' }, MV.hk); p2.t = MV.hk.su + MV.hk.ac + 2; const h0 = p2.hp;
    run(20, (k) => [k === 0 ? { hp: 1 } : {}, {}]); const dPun = h0 - p2.hp;
    setup(0, 0); const h1 = p2.hp; run(20, (k) => [k === 0 ? { hp: 1 } : {}, {}]); const dNorm = h1 - p2.hp;
    out.punish = dPun > dNorm * 1.15;
    // 受身：被升龍打飛時按攻擊鍵 → 很快爬起；掃堂腿是強制倒地不能受身
    setup(0, 0); let tch = false; run(70, (k) => [k === 0 ? { d: 1, lp: 1 } : {}, k > 12 && k < 30 && k % 2 ? { lk: 1 } : {}]); tch = p2.tch === 1 || (p2.st !== 'down' && p2.y >= GY);
    setup(0, 0); let hard = false; run(70, (k) => { if (p2.st === 'down') hard = hard || p2.dt > 20; return [k === 0 ? { d: 1, hk: 1 } : {}, k > 4 && k < 30 && k % 2 ? { lk: 1 } : {}] });
    out.tech = tch && hard;
    // 撞牆：把對手打飛到牆邊會反彈
    setup(1, 0); p1.x = 830; p2.x = 900; p1.dir = 1; p2.dir = -1; p1.mt = 100; let wb = false; run(60, (k) => { wb = wb || p2.wb === 1; return [k === 0 ? { sp: 1 } : {}, {}] });
    out.wall = wb;
    // 爆氣：被連段時按投技＋必殺，震開對手、每回合只能一次
    setup(0, 0); let bursted = false;
    run(80, (k) => { if (p2.st === 'hit' && p2.combo >= 2 && p2.bu) return [{}, { th: 1, sp: 1 }]; if (!p2.bu) bursted = true; return [[0, 6, 12, 18].includes(k) ? (k % 12 ? { hp: 1 } : { lp: 1 }) : {}, {}] });
    out.burst = bursted && p2.bu === 0 && (p1.kd === 1 || p1.st === 'down' || p1.st === 'hit');
    // 防禦耐久：一直擋重攻擊會破防（用機的衝擊拳：不是中段，蹲著擋得住）
    setup(11, 0); let crushed = false;
    for (let r = 0; r < 12 && !crushed; r++) { p1.x = 400; p2.x = 470; run(40, (k) => { crushed = crushed || (p2.st === 'hit' && p2.stun > 30); return [k === 0 ? { hp: 1 } : {}, { d: 1 }] }) }
    out.guard = crushed;
    // 衝刺冷卻：衝刺後短時間內不能再衝刺；攻擊命中後的衝刺取消冷卻更長
    const dashes = (n, f) => { let c = 0, prev = ''; run(n, (k) => { const r = f(k); if (p1.st === 'dash' && prev !== 'dash') c++; prev = p1.st; return [r, {}] }); return c };
    setup(0, 0); p1.x = 200; p2.x = 760; const d1 = dashes(60, (k) => (k === 0 || k === 20 ? { dash: 1 } : {}));
    setup(0, 0); p1.x = 200; p2.x = 760; const d2 = dashes(60, (k) => (k === 0 || k === 45 ? { dash: 1 } : {}));
    setup(0, 0); let cancel = false, cd = 0; run(30, (k) => { if (!cancel && p1.st === 'dash') { cancel = true; cd = p1.dcd } return [k === 0 ? { lp: 1 } : k >= 5 && k <= 7 ? { dash: 1 } : {}, {}] });
    out.dashcd = d1 === 1 && d2 === 2 && cancel && cd >= 70;
    // 突變規則：低重力跳得高、玻璃大砲傷害高、吸血會回血、持久戰 99 秒、劇毒扣血但不倒下、狂熱衝刺無冷卻
    const MUb = MU, mu = (m, f) => { MU = { m, r: 0 }; const r = f(); MU = MUb; return r };
    const jumpH = (m) => mu(m, () => { setup(0, 0); let top = GY; run(60, (k) => { top = Math.min(top, p1.y); return [k === 0 ? { u: 1 } : {}, {}] }); return GY - top });
    const dmg = (m) => mu(m, () => { setup(0, 0); const h = p2.hp; p1.hp = 50; run(25, (k) => [k === 0 ? { hp: 1 } : {}, {}]); return [h - p2.hp, p1.hp] });
    const n0 = dmg(0), ng = dmg(8), nv = dmg(16);
    const tank = mu(32, () => { setup(0, 0); return G.time });
    const psn = mu(4, () => { setup(0, 0); p1.hp = 3; run(200, () => [{}, {}]); return p1.hp });
    const rush = mu(2, () => { setup(0, 0); p1.x = 200; p2.x = 760; let c = 0, prev = ''; run(40, (k) => { if (p1.st === 'dash' && prev !== 'dash') c++; prev = p1.st; return [k === 0 || k === 16 ? { dash: 1 } : {}, {}] }); return c });
    // 逆轉：第一回合輸的一方，第二回合開場 50 氣、傷害 +10%
    const rev = mu(64, () => { setup(0, 0); p2.st = 'ko'; let n = 0; while (G.round < 2 && n++ < 3000) step(); while (G.phase !== 'fight' && n++ < 6000) step(); return p2.rv === 1 && p1.rv === 0 && p2.mt >= 50 });
    // 天氣多變：每回合依回合數輪流，雨天地面濕滑（被擊退滑更遠）
    const wxs = mu(128, () => { G.stage = 0; setup(0, 0); const a = [1, 2, 3].map((r) => { G.round = r; return wxNow() }); G.round = 1; return a });
    const rainSlide = (m) => mu(m, () => { G.stage = 2; setup(0, 0); G.round = 1; run(30, (k) => [k === 0 ? { hp: 1 } : {}, {}]); G.stage = 0; return p2.x });
    out.mutators2 = rev && new Set(wxs).size === 3 && wxs.every((w) => WXN[w]) && rainSlide(128) > rainSlide(0) + 5;
    out.mutators = jumpH(1) > jumpH(0) * 1.5 && ng[0] > n0[0] * 1.5 && nv[1] > 50 && n0[1] === 50 && tank === 99 && psn === 1 && rush === 2;
    // 電腦性格：預設依角色、可指定、可隨機；不影響雙人對戰的確定性
    const AIP0 = AIP; AIP = 'def'; sel[0] = 4; sel[1] = 3; startGame(1); const pd = [p1.ai.pt, p2.ai.pt];
    AIP = 'grab'; startGame(1); const pg2 = p2.ai.pt; AIP = 'rand'; startGame(1); const pr = p2.ai.pt; AIP = AIP0; toMenu();
    out.aipt = pd[0] === 'grab' && pd[1] === 'zone' && pg2 === 'grab' && !!PTN[pr];
    // 角色流派：體力、速度、傷害倍率與招式覆寫都會套用
    const SSTb = SST; SST = [1, 0]; sel[0] = 1; sel[1] = 0; startGame(2); const sOK = p1.sty === 1 && p2.sty === 0 && p1.hm === 1.06 && p1.hp === p1.ch.hp * 1.06 && p1.sspd === .9; p1.start('hk'); const arm = !!p1.atk.arm;
    SST = [0, 0]; startGame(2); p1.start('hk'); const arm0 = !!p1.atk.arm; SST = SSTb; toMenu();
    out.style = sOK && arm && !arm0;
    // 重播資料：流派讓體力倍率低於 1、魔王與爬塔高於 1，都要能播放
    out.style = out.style && rpValid({ v: 1, m: 1, c: [2, 4], g: 0, a: [0], b: [0], h: [0.9, 1.3 * 1.04] });
    // 每日挑戰：同一天題目固定、不同天不同；開局套用規則與強化版對手
    const sA = dailySpec('2026-01-01'), sB = dailySpec('2026-01-01'), sC = dailySpec('2026-01-02');
    dailyStart(); const dOK = G.mu === dailySpec(today()).mu && G.mu > 0 && p2.hm === 1.15 && G.ft === 1 && G.diff === 2; toMenu();
    out.daily = JSON.stringify(sA) === JSON.stringify(sB) && JSON.stringify(sA) !== JSON.stringify(sC) && dOK && !DAILY && G.diff !== undefined;
    // 簡易操作：連按輕拳自動接 輕→輕腳→重拳→必殺，傷害較低；並寫進重播
    const SV = SIMPLE; SIMPLE = [1, 0]; setup(0, 0); p1.mt = 60; let seen = [];
    run(70, (k) => { if (p1.st === 'atk' && p1.atk && !seen.includes(p1.atk.key)) seen.push(p1.atk.key); return [k % 3 === 0 ? { lp: 1 } : {}, {}] });
    const simpleOK = p1.sm === 1 && p2.sm === 0 && ['lp', 'lk', 'hp', 'sp'].every(m => seen.includes(m)) && REC && REC.s && REC.s[0] === 1;
    SIMPLE = [0, 0]; setup(0, 0); p1.mt = 60; let seen2 = []; run(70, (k) => { if (p1.st === 'atk' && p1.atk && !seen2.includes(p1.atk.key)) seen2.push(p1.atk.key); return [k % 3 === 0 ? { lp: 1 } : {}, {}] });
    SIMPLE = SV; out.simple = simpleOK && !seen2.includes('sp');
    // 迅移取消：重腳揮空後同時按輕拳＋重拳＋輕腳 → 立刻回到可行動，扣 50 氣
    setup(0, 0); p1.x = 200; p2.x = 700; p1.mt = 80; let rcAt = -1;
    run(30, (k) => { if (rcAt < 0 && p1.st === 'idle' && k > 0) rcAt = k; return [k === 0 ? { hk: 1 } : k === 4 ? { lp: 1, hp: 1, lk: 1 } : {}, {}] });
    out.rc = rcAt > 0 && rcAt <= 6 && Math.abs(p1.mt - 30) < 1;
    // 場景機關：火山噴發會打中站在噴口的人；沒開機關時不會
    const hz0 = HZ; const vol = (on) => { HZ = on; G.stage = 3; setup(0, 0); const x = vcX(Math.floor(G.frame / VC) + 1); const h = p2.hp; let n = 0; while (G.frame % VC !== 440 && n++ < 2000) { p2.x = x; p1.x = x > 450 ? 150 : 750; human = () => NI; step() } human = H0; return h - p2.hp };
    const dOn = vol(1), dOff = vol(0);
    // 雪原：被擊退會滑得比較遠
    const slide = (on) => { HZ = on; G.stage = 2; setup(0, 0); run(30, (k) => [k === 0 ? { hp: 1 } : {}, {}]); return p2.x };
    const sOn = slide(1), sOff = slide(0);
    // 夜城強風：颳風期間兩人都被往同一邊推；竹林道場鐘聲：雙方加 15 氣
    HZ = 1; G.stage = 0; setup(0, 0); human = () => NI; while (G.frame % WC !== 421) step(); const wx = [p1.x, p2.x], wd = wdDir(Math.floor(G.frame / WC)); for (let i = 0; i < 40; i++) step(); human = H0;
    const wind = (p1.x - wx[0]) * wd > 20 && (p2.x - wx[1]) * wd > 20;
    G.stage = 4; setup(0, 0); human = () => NI; while (G.frame % BC !== BC - 22) step(); p1.mt = p2.mt = 10; step(); step(); step(); human = H0;
    const bell = p1.mt >= 25 && p2.mt >= 25;
    // 地下鐵：通電時只打到站在兩端的人；天空神殿：站滿符文得到強化
    G.stage = 5; setup(0, 0); human = () => NI; p1.x = 60; p2.x = 480; while (G.frame % SC !== 545) { p1.x = 60; p2.x = 480; step() } human = H0;
    const subway = p1.st === 'hit' && p1.hp < p1.ch.hp && p2.hp === p2.ch.hp;
    G.stage = 6; setup(0, 0); human = () => NI; let nR = 0; while (G.frame % RC !== 300 && nR++ < 2000) step(); const rx = rnX(Math.floor(G.frame / RC)); for (let i = 0; i < 50; i++) { p1.x = rx; p2.x = rx > 450 ? 150 : 800; step() } human = H0;
    const rune = p1.pw > 0 && p1.rnt === Math.floor(G.frame / RC) && !(p2.pw > 0);
    // 開著新場景機關時，快照載入後重跑結果相同（連線回滾）
    const rbHz = (st) => { G.stage = st; setup(0, 3); let sd = st * 31; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const inp = []; for (let i = 0; i < 1400; i++) inp.push([{ r: R() < .4 ? 1 : 0, l: R() < .3 ? 1 : 0, lp: R() < .1 ? 1 : 0, hk: R() < .06 ? 1 : 0 }, { l: R() < .4 ? 1 : 0, r: R() < .3 ? 1 : 0, hp: R() < .1 ? 1 : 0 }]);
      const go = (from, to) => { let k = from; human = (K) => Object.assign({}, NI, inp[k][K === K1 ? 0 : 1]); for (; k < to; k++) step(); human = H0 };
      go(0, 700); const mid = snapAll(); go(700, 1400); const h1 = snapAll(); loadAll(mid); go(700, 1400); return snapAll() === h1 };
    const rbOK = rbHz(5) && rbHz(6);
    HZ = hz0; G.stage = 0;
    out.hazard2 = subway && rune && rbOK;
    out.hazard = dOn >= 7 && dOff === 0 && sOn > sOff + 5 && wind && bell;
    // 兩種畫風都能正常繪製（只影響畫面，不影響模擬）
    setup(3, 9); run(20, (k) => [k % 4 === 0 ? { hp: 1 } : {}, {}]); const hb = hash0(); ART = 0; OLW = 1; OUTX = 0; draw(); ART = 1; OLW = 1.6; OUTX = 2.4; draw(); out.art = hash0() === hb;
    // 減少閃光：不會設定全畫面閃色，且照常繪製
    CALM = 1; FL = null; flash('#fff', .5, 200); const noFlash = FL === null; draw(); CALM = 0; flash('#fff', .5, 200); out.calm = noFlash && (FL !== null || !qHigh()); FL = null;
    return out;
  });
  for (const [k, v] of Object.entries(mech)) ok('機制：' + { parry: '精準招架', punish: '確反加傷', tech: '受身與強制倒地', wall: '撞牆反彈', burst: '爆氣', guard: '防禦崩潰', simple: '簡易操作輔助連段', rc: '迅移取消', hazard: '場景機關（火山、雪原、強風、鐘聲）', hazard2: '新場景機關（月台通電、神殿符文）與回滾一致', art: '街機／經典畫風繪製', calm: '減少閃光', dashcd: '衝刺冷卻（衝刺取消冷卻較長）', mutators: '突變規則（低重力、玻璃大砲、吸血、持久戰、劇毒、狂熱）', daily: '每日挑戰（同一天題目固定）', mutators2: '突變規則（逆轉、天氣多變）', aipt: '電腦性格（預設、指定、隨機）', style: '角色流派（體力、速度、招式覆寫）' }[k], v);

  // ---- 打擊感與音效：每個音效都合成得出來（沒有 NaN、峰值有正規化），命中停頓時火花照常前進、角色定格
  const sxr = await pg.evaluate(() => {
    const bad = [];
    for (const n in SX) { const d = sxMake(SX[n], sxHash(n), 44100); let pk = 0, fin = d.length > 0; for (let i = 0; i < d.length; i++) { if (!isFinite(d[i])) fin = false; pk = Math.max(pk, Math.abs(d[i])) } if (!fin || pk < .85 || pk > .95) bad.push(n) }
    const el = SXEL.every((e) => !e || SX['e_' + e]);
    const nf = NOFX; NOFX = 0; sel[0] = 0; sel[1] = 1; startGame(2); G.vs = 0; while (G.phase !== 'fight') step();
    parts = []; const p = P({ t: 'sb', x: 100, y: 100, c: '#fff', l: 10, s: 40, rot: 0, k: [1, 1, 1], g: 0, dr: 1 }); const x0 = p1.x, t0 = p1.t; G.hitstop = 5; step(); step();
    const adv = p.l === 8 && G.hitstop === 3 && p1.x === x0 && p1.t === t0; NOFX = nf; parts = []; toMenu();
    return { bad, el, adv, n: Object.keys(SX).length };
  });
  ok('音效：分層音效全部合成正常', !sxr.bad.length && sxr.el, sxr.n + ' 個' + (sxr.bad.length ? '  有問題：' + sxr.bad.join(',') : ''));
  ok('打擊感：命中停頓時火花照常播放、角色定格', sxr.adv);

  // ---- 結算與再戰：整場數據有累積、比賽結束可直接再戰（同角色、數據歸零）、決勝局顯示 FINAL ROUND
  const rsr = await pg.evaluate(() => {
    const H0 = human; sel[0] = 0; sel[1] = 12; G.stage = 1; G.diff = 2; startGame(1); G.vs = 0; human = (k) => (k === K1 ? aiInput(p1, p2) : NI);
    let n = 0; while (G.phase !== 'over' && n++ < 40000) step();
    const ms = [p1.ms.slice(), p2.ms.slice()], sane = ms.every((m) => m[0] > 0 && m[1] >= 1 && m[2] >= m[1]) && ms[0][2] + ms[1][2] > 5, plain = plainOver();
    rematch(); const re = G.phase !== 'over' && G.mode === 1 && chi(p1.ch) === 0 && chi(p2.ch) === 12 && p1.ms.every((v) => v === 0) && p2.ms.every((v) => v === 0);
    p1.wins = 1; p2.wins = 1; startRound(); const fin = G.msg === 'FINAL ROUND'; p1.wins = 0; p2.wins = 0; startRound(); const r1 = G.msg !== 'FINAL ROUND';
    human = H0; toMenu(); return { sane, plain, re, fin: fin && r1, ms };
  });
  ok('結算：整場數據有累積（傷害、連段、命中）', rsr.sane, JSON.stringify(rsr.ms.map((m) => m.map(Math.round))));
  ok('結算：比賽結束可直接再戰（同角色、數據歸零）', rsr.plain && rsr.re);
  ok('決勝局顯示 FINAL ROUND', rsr.fin);

  // ---- 連段挑戰
  const tr = await pg.evaluate(() => {
    const KM = { lp: ['lp'], hp: ['hp'], lk: ['lk'], hk: ['hk'], jab: ['f', 'lp'], lunge: ['f', 'hp'], push: ['f', 'lk'], spin: ['f', 'hk'], flip: ['b', 'hk'], upper: ['d', 'lp'], sweep: ['d', 'lk'], dlk: ['d', 'lk'], dhp: ['d', 'hp'], blp: ['b', 'lp'], bhp: ['b', 'hp'], sp: ['sp'], sp2: ['f', 'sp'], sp3: ['b', 'sp'], ex: ['d', 'sp'], ap: ['lp'], ak: ['lk'], asp: ['sp'] };
    const H0 = human, out = [];
    function run(c, ti, dist, o) {
      sel[0] = c; sel[1] = o; startGame(3); G.vs = 0;
      while (G.phase !== 'fight') step();
      TR.tr = ti; TR.seq = []; TR.ok = 0; p1.x = 380; p2.x = 380 + dist;
      const seq = TRIALS[c][ti].filter((k) => k !== 'fin' && k !== 'fin2'), f2 = TRIALS[c][ti].includes('fin2'), fin = TRIALS[c][ti].includes('fin'); let idx = 0, last = null, wait = false; // 奧義是自動接出的；極・奧義是奧義途中按必殺
      human = (k) => {
        const i = Object.assign({}, NI); if (k !== K1) return i; if (f2 && p1.atk && p1.atk.key === 'fin') { i.sp = 1; return i } if (idx >= seq.length) return i;
        if (wait) { if (p1.atk && p1.atk !== last) { last = p1.atk; wait = false } else return i }
        if (!(idx === 0 || (p1.atk === last && p1.hit && p1.t > p1.atk.su) || actable(p1))) return i;
        // 奧義題：路線分兩段，遠了先走近；招式落空就照路線進度重打
        if (fin) { if (!actable(p1)) return i; if (Math.abs(p2.x - p1.x) > 62) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i } idx = p1.rp | 0; if (idx >= seq.length) return i }
        for (const x of KM[seq[idx]]) { if (x === 'f') i[p1.dir > 0 ? 'r' : 'l'] = 1; else if (x === 'b') i[p1.dir > 0 ? 'l' : 'r'] = 1; else i[x] = 1 }
        idx++; wait = true; return i;
      };
      for (let f = 0; f < (fin ? 800 : 300) && !TR.ok; f++) step();
      human = H0; return TR.ok;
    }
    TRIALS.forEach((L, c) => L.forEach((seq, ti) => {
      let pass = false;
      for (const d of [60, 75, 90]) { if ([0, 1, 2, 3, 4].every((o) => run(c, ti, d, o))) { pass = true; break } }
      if (!pass) out.push(CH[c].n + ' ' + seq.join('→'));
    }));
    return out;
  });
  ok('連段挑戰全部打得出來', tr.length === 0, tr.join('；'));

  // ---- 新手教學
  const tut = await pg.evaluate(() => {
    const S = (n, ks) => { for (let i = 0; i < n; i++) { for (const k in keys) keys[k] = 0; (ks || []).forEach((k) => { keys[k] = 1; pend[k] = 1 }); step() } };
    const tap = (k, n = 1) => { S(1, [k]); S(n) };
    const near = () => { for (let i = 0; i < 60 && Math.abs(p1.x - p2.x) > 75; i++) S(1, ['KeyD']) };
    tutStart(); while (G.phase !== 'fight') step();
    S(50, ['KeyD']); tap('KeyW', 40); tap('KeyD', 3); tap('KeyD', 20);
    near(); tap('KeyU', 30); near(); tap('KeyK', 40); tap('KeyO', 60);
    for (let t = 0; t < 5 && TUT.i === 6; t++) { p1.x = 400; p2.x = 470; tap('KeyU', 6); tap('KeyI', 40) }
    S(400, ['KeyS']); S(1, ['KeyS', 'KeyO']); S(30);
    // 第 10 步：照路線打出連段奧義（收招後再出下一招）
    { for (let f = 0; f < 300 && !(p2.st === 'idle' && actable(p1)); f++) step();
      const H0 = human, seq = ROUTE[chi(p1.ch)]; let idx = 0; p1.x = 400; p2.x = 470;
      human = (k) => { const i = Object.assign({}, NI); if (k !== K1 || !actable(p1)) return i; if (Math.abs(p2.x - p1.x) > 62) { i[p1.dir > 0 ? 'r' : 'l'] = 1; return i } idx = p1.rp | 0; Object.assign(i, routeInput(seq[Math.min(idx, seq.length - 1)], p1)); return i };
      let ff = 0; for (; ff < 300 && TUT && TUT.i === 9; ff++) step(); human = H0; if (TUT && TUT.i === 9) return '9/10 ' + JSON.stringify([p1.ch.n, idx, p1.rp, Math.round(p2.x - p1.x), TUT.hits]) }
    return TUT ? TUT.i + '/' + TUT.L.length : 'done';
  });
  ok('新手教學可以完成', tut === '10/10', tut);
  ok('測試過程沒有錯誤', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fails ? fails + ' 項失敗' : '全部通過');
  process.exit(fails ? 1 : 0);
})();

// ===== 薪火計畫（企劃書階段 0、1）=====
async function xinhuo(b) {
  const { devices } = require('playwright');
  const errs = [], open = async (o, hash) => { const c = await b.newContext(o || {}), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url('index.html') + (hash || '')); await p.waitForTimeout(250); await p.evaluate(() => { mute = true }); return p };

  // ---- 階段 0：快轉模擬不留痕跡、可重現、可重播、左右公平；特殊模式入口
  const pg = await open();
  const sim = await pg.evaluate(() => {
    const o = {}, rng = seedRng('xinhuo-0'), rr = (n) => Math.floor(rng() * n);
    const mk = () => { const c = rr(20); return { c, ld: SLOT.map(() => (rng() < .5 ? c : rr(20))), sty: rr(2), lv: rng() * 2, hm: .8 + rng() * .6, dm: .8 + rng() * .4 } };
    const F = (f) => { const s = Object.assign({}, f); delete s.tr; s.ch = chi(f.ch); s.ai = JSON.stringify(f.ai, (k, v) => (v && v.own ? 'proj' : v)); s.atk = f.atk && f.atk.key; return JSON.stringify(s) };
    const snap = () => JSON.stringify([Object.keys(G).sort().map((k) => [k, JSON.stringify(G[k])]), sel, SST, NOFX, mute, AIP, projs.length, parts.length, $('menu').style.display, JSON.stringify(localStorage), JSON.stringify(TR), p1 ? F(p1) + F(p2) : '']);
    const a0 = snap(), q0 = p1; for (let i = 0; i < 3; i++) simMatch(mk(), mk()); o.menu = a0 === snap() && q0 === p1;
    sel[0] = 2; sel[1] = 9; startGame(1); G.vs = 0; for (let i = 0; i < 420; i++) step();
    const P = p1, r0 = REC, m0 = snap(); for (let i = 0; i < 5; i++) simMatch(mk(), mk()); o.mid = m0 === snap() && P === p1 && r0 === REC && SIM === 0;
    for (let i = 0; i < 200; i++) step(); toMenu();
    const L = [...Array(24)].map(() => [mk(), mk()]), R = L.map(([A, B], i) => simMatch(A, B, { seed: 's' + i, g: i % 7 }));
    o.seed = L.filter(([A, B], i) => JSON.stringify(simMatch(A, B, { seed: 's' + i, g: i % 7 })) === JSON.stringify(R[i])).length;
    o.rep = R.filter((x) => { if (!startReplay(JSON.parse(JSON.stringify(x.rp)))) return false; G.vs = 0; let n = 0; while (G.phase !== 'over' && n++ < 40000) step(); const k = JSON.stringify([p1.hp, p2.hp, p1.wins]) === JSON.stringify([...x.hp, x.wins[0]]); toMenu(); return k }).length;
    let w = 0, n = 0; for (let i = 1; i <= 600; i++) { const q = simMatch({ c: i % 20 }, { c: i % 20 }, { seed: i, g: i % 7 }); if (q.w >= 0) { n++; if (q.w === 0) w++ } } o.mir = w / n;
    let st = 0, dr = 0; startGame(2); XM = { step() { st++ }, draw() { dr++ } }; const si = G.si; step(); step(); draw(); o.xm = st === 2 && dr === 1 && G.si === si; toMenu(); o.xm = o.xm && XM === null;
    return o;
  });
  ok('快轉模擬：在選單與對戰中途呼叫，前後狀態、選角、存檔完全相同', sim.menu && sim.mid, JSON.stringify(sim));
  ok('快轉模擬：同種子結果相同、重播和快轉一致', sim.seed === 24 && sim.rep === 24, sim.seed + '／24、' + sim.rep + '／24');
  ok('快轉模擬：鏡像對戰 600 場左邊勝率 45%～55%', sim.mir > .45 && sim.mir < .55, (sim.mir * 100).toFixed(1) + '%');
  ok('特殊模式入口：接管 step 與 draw，回選單後清掉', sim.xm);

  // ---- 存檔：壞檔不當掉、逐欄檢查、存檔碼來回、匯錯可以換回來
  const sv = await pg.evaluate(async () => {
    const o = {}, z = (t) => { localStorage.setItem(SAVE_KEY, t); svLoad(); return SV };
    localStorage.removeItem(SAVE_KEY); svLoad(); o.def = JSON.stringify(SV) === JSON.stringify(SAVE0()) && mvTotal() === 3 && SV.on === 0;
    o.bad = ['{壞掉', '[]', '{"v":9}', 'null', '{"v":1}'].every((t) => { localStorage.removeItem(SAVE_KEY + '_bad'); return JSON.stringify(z(t)) === JSON.stringify(SAVE0()) && localStorage.getItem(SAVE_KEY + '_bad') === t });
    const f = z(JSON.stringify({ v: 1, mv: { 3: 5, 99: 1, 4: 'x', 6: 64 }, bond: { 1: 4, 2: -3 }, ld: { 0: [1, 0, 0, 0, 0, 0], 1: [1, 2], 2: [0, 0, 0, 0, 0, 20] }, pv: 7, pd: [{ c: 3, k: [0, 1] }, { c: 30, k: [0] }, 5], on: 'y', later: { a: 1 } }));
    o.fix = JSON.stringify([f.mv, f.bond, f.ld, f.pv, f.pd, f.on, f.later]) === JSON.stringify([{ 3: 5 }, { 1: 4 }, { 0: [1, 0, 0, 0, 0, 0] }, {}, [{ c: 3, k: [0, 1] }], 1, { a: 1 }]);
    const mine = JSON.stringify(SV), code = await svExport(); SV = SAVE0(); SV.bond[7] = 12; svPut(); const cur = JSON.stringify(SV);
    o.imp = await svImport('  ' + code + '\n') && JSON.stringify(SV.mv) === JSON.stringify(JSON.parse(mine).mv) && JSON.parse(localStorage.getItem(SAVE_KEY)).bond[1] === 4;
    o.undo = svUndo() && JSON.stringify(SV) === cur;
    const rej = []; for (const t of ['', 'abc', 'x???', code.slice(0, 20), await codeEnc({ v: 1, m: 1, c: [0, 1], a: [], b: [] })]) rej.push(await svImport(t)); o.rej = rej.every((x) => x === false) && JSON.stringify(SV) === cur;
    localStorage.removeItem(SAVE_KEY); svLoad(); return o;
  });
  ok('存檔：壞檔換成預設並留備份、逐欄檢查', sv.def && sv.bad && sv.fix, JSON.stringify(sv));
  ok('存檔碼：匯出再匯入相同、可以換回匯入前、不是存檔的一律拒絕', sv.imp && sv.undo && sv.rej);

  // ---- 階段 1：編招（快照、重播、驗證、招名、開關）
  const ld = await pg.evaluate(async () => {
    const o = { snap: 0, rep: 0, act: [0, 0] }, rng = seedRng('xinhuo-1'), rr = (n) => Math.floor(rng() * n), hash = () => rbFnv(canon(JSON.parse(snapAll())));
    const mk = (c) => { const L = SLOT.map(() => (rng() < .35 ? c : rr(20))); if (L.every((v) => v === c)) L[0] = (c + 1) % 20; return L };
    const rnd = () => { const i = Object.assign({}, NI); for (const x of ['l', 'r', 'u', 'd', 'lp', 'hp', 'lk', 'hk', 'sp', 'th']) i[x] = rng() < .15 ? 1 : 0; return i }, ip = inputs;
    for (let t = 0; t < 40; t++) {
      const a = rr(20), c = rr(20), A = mk(a), B = mk(c); sel[0] = a; sel[1] = c; G.stage = t % 7; G.ldo = [A, B]; startGame(2); G.vs = 0; REC = null; p1.mt = p2.mt = 100;
      const I = [...Array(800)].map(() => [rnd(), rnd()]); let q = 0; inputs = () => I[Math.min(799, q)];
      const run = (f, to) => { for (q = f; q < to; q++) step(); return hash() }; run(0, 350); const s = snapAll(), h1 = run(350, 800); loadAll(s); const keep = p1.ch === buildCh(a, A) && p2.ch === buildCh(c, B) && p1.ch.ld.join() === A.join(); if (run(350, 800) === h1 && keep) o.snap++; inputs = ip;
    }
    toMenu();
    for (let t = 0; t < 20; t++) {
      const a = rr(20), c = rr(20); G.stage = t % 7; sel[0] = a; sel[1] = c; G.ldo = [mk(a), t % 3 ? mk(c) : null]; startGame(t % 2 + 1); G.vs = 0; const n0 = p1.ch.ld.join();
      const K = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyU', 'KeyI', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'ArrowLeft', 'ArrowRight', 'KeyZ', 'KeyC'];
      for (let i = 0; i < 3000 && G.phase !== 'over'; i++) { for (const k of K) if (rng() < .06) { keys[k] = keys[k] ? 0 : 1; if (keys[k]) pend[k] = 1 } step() }
      for (const k in keys) keys[k] = 0; const st = () => JSON.stringify([p1.hp, p2.hp, p1.x, p2.x, p1.mt, p2.mt, p1.st, p2.st, G.time, G.round, p1.wins, p2.wins, projs.length]), si = G.si, h = st(), k = await codeDec(await codeEnc(rpPack()));
      if (startReplay(k)) { G.vs = 0; while (G.si < si) step(); if (st() === h && p1.ch.ld.join() === n0) o.rep++ } toMenu();
    }
    sel[0] = 0; sel[1] = 1; startGame(1); G.vs = 0; for (let i = 0; i < 10; i++) step(); const base = JSON.parse(JSON.stringify(rpPack())); toMenu();
    o.bad = [[[1, 2, 3], null], [[0, 0, 0, 0, 0, 20], null], [[0, 0, 0, 0, 0, -1], null], [[0, 0, 0, 0, 0, 1.5], null], ['x', null], [null], 5].every((l) => rpValid(Object.assign({}, base, { ld: l })) === false) && rpValid(base);
    o.junk = [[1, 2], 'x', [0, 0, 0, 0, 0, 99], null].every((l) => { G.ldo = [l, l]; startGame(2); const k = p1.ch === CH[0] && p2.ch === CH[1] && !p1.ld; toMenu(); return k });
    o.name = CH.every((_, s) => { const c = (s + 7) % 20; G.ldo = [SLOT.map(() => s), null]; sel[0] = c; startGame(3); const k = SLOT.every((m, j) => mvName(p1, m) === slotName(s, j)) && spListOf(p1.ch).every((x) => x[1].includes('〔' + CH[s].n + '〕')) && p1.ch.hp === CH[c].hp && p1.ch.n === CH[c].n; draw(); toMenu(); return k });
    // 每一招借到別人身上都放得出來、氣有扣
    o.cast = CH.flatMap((_, s) => SLOT.map((m, j) => { const c = (s + 3) % 20; sel[0] = c; sel[1] = 4; G.ldo = [SLOT.map((x, k) => (k === j ? s : c)), null]; startGame(2); G.vs = 0; while (G.phase !== 'fight') step(); p1.mt = 100; if (m === 'asp') { p1.y = GY - 90; p1.vy = 0 } const g = p1.start(m) && p1.atk.key === m; for (let i = 0; i < 90; i++) step(); toMenu(); return g ? '' : CH[c].n + '←' + slotName(s, j) })).filter(Boolean);
    // 開關：關著＝原本的角色物件；打開＝編招；街機等模式一律原招
    sel[0] = 0; sel[1] = 1; SV = SAVE0(); SV.ld[0] = [14, 0, 0, 0, 0, 0]; SV.pv[0] = [0, 5, 0, 0, 0, 0]; SV.pv[1] = [19, 1, 1, 1, 1, 1]; const go = (id) => { $(id).click(); const r = [p1.ch.ld ? p1.ch.ld.join() : p1.ch === CH[sel[0]], p2.ch.ld ? p2.ch.ld.join() : p2.ch === CH[sel[1]]]; return r };
    const off = [go('b1'), (toMenu(), go('b2'))]; toMenu(); SV.on = 1; const on1 = go('b1'); G.phase = 'over'; rematch(); const re = p1.ch.ld && p1.ch.ld.join(); toMenu(); const on2 = go('b2'); toMenu(); go('b7'); const arc = p1.ch === CH[0] && !p2.ch.ld; toMenu(); go('b3'); const tr = p1.ch === CH[0]; toMenu();
    o.sw = [off, on1, re, on2, arc, tr]; o.swOK = off.flat().every((x) => x === true) && on1[0] === '14,0,0,0,0,0' && on1[1] === true && re === on1[0] && on2.join('|') === '0,5,0,0,0,0|19,1,1,1,1,1' && arc && tr;
    SV = SAVE0(); return o;
  });
  ok('編招：40 組隨機編招從快照還原後重算相同，角色仍是編招', ld.snap === 40, ld.snap + '／40');
  ok('編招：20 場重播結果一致；壞掉的編招資料被拒絕、不會當掉', ld.rep === 20 && ld.bad && ld.junk, ld.rep + '／20 ' + ld.bad + ld.junk);
  ok('編招：六格招名都是來源角色的，本尊的外觀與體力不變', ld.name);
  ok('編招：120 招借到別人身上都放得出來', ld.cast.length === 0, ld.cast.join('、'));
  ok('自訂編招開關：關著時用原本的角色物件；打開後單人、雙人、再戰套用，街機與訓練維持原招', ld.swOK, JSON.stringify(ld.sw));

  // ---- 學招規則、稱號
  const lr = await pg.evaluate(() => {
    const o = {}, d0 = G.diff; const fight = (me, op, diff, how, setup) => { sel[0] = me; sel[1] = op; G.diff = diff; (setup || (() => startGame(1)))(); G.vs = 0; let r = 0; while (G.phase !== 'over') { if (G.phase === 'fight') { if (how === 'lose') p1.st = 'ko'; else { if (how === 'win') p1.hp = 50; p2.st = 'ko'; if (G.tag) { p2.hp = 0; G.tag.r[1].hp = 0; G.tag.r[1].st = 'ko' } } } step() } const x = LASTW; if (!TOWER && !SURV && !TEAM && !ARC) toMenu(); return x };
    SV = SAVE0(); fight(0, 3, 0, 'win'); o.easy = !SV.bond[3] && !SV.pd.length; fight(0, 3, 2, 'lose'); o.lose = !SV.bond[3];
    fight(0, 3, 1, 'win'); const b1 = SV.bond[3]; o.first = b1 === 1 && SV.pd.length === 1 && SV.pd[0].k.join() === '0,1,2';
    fight(0, 3, 2, 'win'); const b2 = SV.bond[3]; fight(0, 3, 2, 'perfect'); const b3 = SV.bond[3]; o.pts = [b1, b2, b3].join() === '1,3,6';
    o.lv = [0, 1, 2, 3, 5, 6, 9, 10, 14, 15, 99].map((p) => { SV.bond[8] = p; return bondLv(8) }).join() === '0,1,1,2,2,3,3,4,4,5,5';
    o.teach = [1, 3, 6, 10].map((p) => { SV.bond[9] = p; return mvTeach(9).join('') }).join() === '012,0123,01235,012345';
    SV = SAVE0(); for (let i = 0; i < 4; i++) fight(0, 3, 1, 'win'); o.pend = SV.bond[3] === 4 && SV.pd.length === 4; // 4 點＝2 級，最多 4 招可教
    SV = SAVE0(); SV.mv[3] = 63; const x = fight(0, 3, 2, 'win'); o.none = SV.pd.length === 0 && SV.bond[3] === 2 && x && !x.p;
    SV = SAVE0(); fight(0, 0, 2, 'win', () => { SURV = { me: 0, n: 0, hp: null, d0: 2, last: -1, res: null }; survFight() }); o.surv = !Object.keys(SV.bond).length; toMenu();
    fight(0, 0, 2, 'win', towerStart); o.tower = !Object.keys(SV.bond).length; toMenu();
    fight(0, 0, 2, 'win', () => tagStart([0, 1], [3, 4], 1)); o.tag = !Object.keys(SV.bond).length; if (G.phase !== 'menu') toMenu();
    G.diff = 1; fight(0, 0, 1, 'win', arcStart); o.arc = Object.keys(SV.bond).length === 1 && SV.pd.length === 1; toMenu();
    o.cap = [[3, 2], [10, 3], [25, 4], [45, 5], [70, 6], [120, 6]].every(([n, k]) => { SV = SAVE0(); SV.mv = {}; for (let i = 0, m = n; m > 0; i++, m -= 6) SV.mv[i] = m >= 6 ? 63 : (1 << m) - 1; return mvTotal() === n && ldCap() === k });
    SV = SAVE0(); o.put = ldPut(0, 0, 14, 0) && SV.on === 1 && !ldPut(0, 2, 14, 0) && ldPut(0, 1, 5, 0) && ldPut(0, 0, 19, 0) && ldGet(0, 0).join() === '19,5,0,0,0,0' && ldPut(0, 0, 0, 0) && ldPut(0, 1, 0, 0) && !SV.ld[0] && ldPut(0, 4, 18, 1);
    const id = (n) => CH.findIndex((c) => c.n === n), T = (c, p) => ldTitle(id(c), [...p].map((x) => (x === '.' ? id(c) : id(x))));
    o.ttl = TTL.every(([n, p]) => T('月', p) === n) && T('月', '拳拳拳拳拳拳') === '冒名頂替' && T('月', '烈鋼影雷岩霜') === '七拼八湊' && T('烈', '烈鋼影雷岩霜') === '' && T('燼', '..燼..燼') === '' && T('獸', '獸.鋼...') === '抱緊處理' && T('烈', '......') === '' && TTL.length === 11;
    SV = SAVE0(); svPut(); G.diff = d0; sel[0] = 0; sel[1] = 1; lab(); return o;
  });
  ok('學招：普通 +1、困難 +2、沒掉血再 +1；簡單、輸掉、生存、爬塔、2 對 2 不算，街機算', lr.tag && lr.easy && lr.lose && lr.first && lr.pts && lr.surv && lr.tower && lr.arc, JSON.stringify(lr));
  ok('學招：羈絆等級決定肯教的招、待領取會累積、沒得教就只加羈絆', lr.lv && lr.teach && lr.pend && lr.none);
  ok('學招：學得越多單人能借越多格，沒學會或超過格數裝不上；對戰全招開放', lr.cap && lr.put);
  ok('奇招稱號：13 個條件都對，本尊自己的招不算借來的', lr.ttl);
  await pg.context().close();

  // ---- 手機直向實際點一遍：打贏 → 選卡 → 裝上 → 再戰 → 編招 → 試招 → 回編招；三種畫面檢查按鈕大小與左右超出
  const flow = async (name, o) => {
    const p = await open(o), touch = !!o.hasTouch, hit = (s) => (touch ? p.tap(s) : p.click(s));
    await p.evaluate(() => { localStorage.clear(); svLoad(); sel[0] = 0; sel[1] = 14; G.diff = 1; lab() });
    const fits = () => p.evaluate((touch) => { const bad = [], vis = (e) => e.getClientRects().length > 0; document.querySelectorAll('#hub button,.lrn button,#ob-ln' + (touch ? ',#tb-try' : '')).forEach((e) => { if (!vis(e)) return; const r = e.getBoundingClientRect(); if (r.height < 43.5 || r.width < 43.5) bad.push(e.textContent.trim().slice(0, 10) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)) }); const s = document.querySelector('.hbs'); if (s && s.scrollWidth > s.clientWidth + 1) bad.push('左右超出 ' + s.scrollWidth + '>' + s.clientWidth); const l = document.querySelector('.lrnb'); if (l) { const r = l.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) bad.push('卡片超出畫面') } const k = $('ob-ln'); if (vis(k)) { const r = k.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) bad.push('學一招超出畫面') } return bad }, touch);
    const bad = [], chk = async () => bad.push(...await fits()), st = [];
    await p.locator('#b1').scrollIntoViewIfNeeded(); await hit('#b1');
    await p.evaluate(() => { G.vs = 0; let i = 0; while (G.phase !== 'over' && i++ < 20000) { if (G.phase === 'fight') { p1.hp = 50; p2.st = 'ko' } step() } });
    await p.waitForSelector('#ob-ln', { state: 'visible', timeout: 6000 }); await chk(); await hit('#ob-ln'); await chk();
    st.push(await p.evaluate(() => [...document.querySelectorAll('.lrn .cards button b')].map((e) => e.textContent).join('・')));
    await hit('.lrn .cards button:first-child'); await chk(); await hit('.lrn [data-a=put]'); await p.waitForTimeout(80);
    st.push(await p.evaluate(() => [G.phase, SV.on, myLd(0).join(''), $('ob-ln').offsetParent === null].join()));
    if (touch) await p.evaluate(() => rematch()); else await p.keyboard.press('Enter');
    st.push(await p.evaluate(() => [G.phase, mvName(p1, SLOT[p1.ch.ld.findIndex((v) => v === 14)])].join())); await p.evaluate(() => toMenu());
    await p.locator('#b14').scrollIntoViewIfNeeded(); await hit('#b14'); await chk(); await hit('#hub [data-a=dex]'); await chk(); await hit('#hub .hd[data-i="19"]'); await hit('#hub .mvr.on'); await chk();
    await hit('#hub .oi[data-i="19"]'); st.push(await p.evaluate(() => [HB.v, HB.k, ldGet(0, 0).filter((v) => v === 19).length].join()));
    await hit('#hub [data-a=try]'); await p.waitForTimeout(120); await chk(); st.push(await p.evaluate(() => [G.mode, G.phase !== 'menu', p1.ch.ld.join(''), $('tb-tr').style.display].join()));
    if (touch) await hit('#tb-try'); else { await p.keyboard.press('Escape'); await p.keyboard.press('KeyQ') }
    st.push(await p.evaluate(() => [G.phase, HB.o, HB.v, HB.b, sel.join('')].join()));
    // 面板開著時方向鍵不會動到選角；Esc 一層一層關
    const s0 = await p.evaluate(() => sel.join()); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Escape'); const v1 = await p.evaluate(() => HB.v); await p.keyboard.press('Escape'); st.push(await p.evaluate(([s, v]) => [sel.join() === s, v, HB.o, $('hub').style.display].join(), [s0, v1]));
    await p.context().close();
    const want = ['撕咬・咆哮', 'over,1,', 'intro,', 'edit,0,1', '3,true,', 'menu,1,edit,0,014', 'true,home,0,none'], good = st.every((x, i) => x.startsWith(want[i])) && st[1].endsWith('true') && st[4].endsWith('none');
    ok('薪火之路完整流程：' + name, good, st.join(' ｜ ')); ok('薪火之路版面：' + name + ' 按鈕至少 44px、不超出畫面', bad.length === 0, [...new Set(bad)].slice(0, 6).join('；'));
  };
  await Promise.all([flow('手機直放', { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }), flow('手機橫放', { ...devices['iPhone 13 landscape'], viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }), flow('桌機', { viewport: { width: 1280, height: 720 } })]);

  // ---- 分享連結：打開後可以存下來；沒學會的招只能存到對戰；壞連結不當掉
  const enc = await open(), code = (o) => enc.evaluate((x) => codeEnc(x), o), sh = [];
  for (const [o, one] of [[{ v: 1, c: 7, l: [14, 5, 7, 7, 7, 7] }, true], [{ v: 1, c: 7, l: [3, 7, 7, 7, 18, 7] }, false]]) {
    const p = await open({}, '#ld=' + await code(o)); await p.waitForSelector('.lrn [data-a=pv]', { timeout: 4000 }); const has = await p.$('.lrn [data-a=ld]'); await p.click(one ? '.lrn [data-a=ld]' : '.lrn [data-a=pv]');
    sh.push(!!has === one && await p.evaluate(([o, one]) => (one ? SV.ld : SV.pv)[7].join() === o.l.join() && SV.on === 1 && HB.v === 'edit' && HB.b === 7 && location.hash === '', [o, one])); await p.context().close();
  }
  for (const o of [{ v: 1, c: 7, l: [1, 2] }, { v: 1, c: 70, l: [0, 0, 0, 0, 0, 0] }, 5]) { const p = await open({}, '#ld=' + await code(o)); await p.waitForTimeout(150); sh.push(await p.evaluate(() => !LRN && !HB.o && $('hbm').classList.contains('on'))); await p.context().close() }
  ok('分享編招連結：能存下來、沒學會的只能存到對戰、壞連結會提示', sh.every(Boolean), sh.join());
  ok('薪火計畫測試過程沒有錯誤', errs.length === 0, errs.slice(0, 3).join(' | '));
}
