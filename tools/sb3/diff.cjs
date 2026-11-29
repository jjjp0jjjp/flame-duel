// 原版 vs Scratch 版逐格比對：同一組輸入，比較每一步雙方的位置、體力、氣、狀態、招式
//   node tools/sb3/diff.cjs [專案.sb3] [步數] [角色組數]
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { load } = require('./vm.cjs');
const ROOT = path.resolve(__dirname, '..', '..');

// 可重現的亂數輸入：方向持續一段時間、按鍵偶爾按、偶爾迅移取消（三鍵）、爆氣（投＋必殺）、衝刺
function makeInputs(seed, n) {
  let s = seed >>> 0; const R = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  const one = () => {
    const out = []; let hold = 0, dir = {};
    for (let k = 0; k < n; k++) {
      if (--hold <= 0) { hold = 4 + Math.floor(R() * 30); const r = R(); dir = r < .25 ? {} : r < .45 ? { r: 1 } : r < .65 ? { l: 1 } : r < .75 ? { d: 1 } : r < .82 ? { d: 1, r: 1 } : r < .89 ? { u: 1 } : r < .94 ? { u: 1, r: 1 } : { d: 1, l: 1 } }
      const i = { l: dir.l || 0, r: dir.r || 0, u: dir.u || 0, d: dir.d || 0, dash: 0, lp: 0, hp: 0, lk: 0, hk: 0, sp: 0, th: 0 };
      const r = R();
      if (r < .1) i[['lp', 'hp', 'lk', 'hk', 'sp', 'th', 'lp', 'lk'][Math.floor(R() * 8)]] = 1;
      else if (r < .108) { i.lp = i.hp = i.lk = 1 } else if (r < .113) { i.th = i.sp = 1 } else if (r < .123) i.dash = R() < .5 ? -1 : 1;
      out.push(i);
    }
    return out;
  };
  return [one(), one()];
}
// 連招腳本：P1 走近後打奧義路線（每招間隔 14～20 幀）、奧義途中按必殺（極・奧義）、退開空放超奧義連招再突進；P2 偶爾亂動
const RKEY = { lp: ['lp'], hp: ['hp'], lk: ['lk'], hk: ['hk'], jab: ['f', 'lp'], lunge: ['f', 'hp'], push: ['f', 'lk'], spin: ['f', 'hk'], flip: ['b', 'hk'], upper: ['d', 'lp'], dhp: ['d', 'hp'], dlk: ['d', 'lk'], blp: ['b', 'lp'], bhp: ['b', 'hp'], sweep: ['d', 'hk'], sp: ['sp'] };
function comboInputs(seed, n, R, SR) {
  let s = seed >>> 0; const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  const z = () => ({ l: 0, r: 0, u: 0, d: 0, dash: 0, lp: 0, hp: 0, lk: 0, hk: 0, sp: 0, th: 0 });
  const A = [], B = [];
  const press = (k) => { const i = z(); for (const x of RKEY[k]) { if (x === 'f') i.r = 1; else if (x === 'b') i.l = 1; else i[x] = 1 } return i };
  const wait = (m, dir) => { for (let j = 0; j < m; j++) { const i = z(); if (dir) i[dir] = 1; A.push(i) } };
  while (A.length < n) {
    wait(30 + Math.floor(rnd() * 30), 'r');
    for (const k of R) { A.push(press(k)); wait(14 + Math.floor(rnd() * 6)) }
    for (let j = 0; j < 6; j++) { const i = z(); i.sp = 1; A.push(i); wait(7) }
    wait(40 + Math.floor(rnd() * 20), 'l');
    for (const k of SR) { A.push(press(k)); wait(27 + Math.floor(rnd() * 6)) }
    wait(40);
  }
  for (let k = 0; k < n; k++) { const i = z(), r = rnd(); if (r < .02) i[['lp', 'lk', 'hp', 'th'][Math.floor(rnd() * 4)]] = 1; else if (r < .05) i.d = 1; else if (r < .06) i.r = 1; B.push(i) }
  return [A.slice(0, n), B];
}
const KEYS = ['l', 'r', 'u', 'd', 'dash', 'lp', 'hp', 'lk', 'hk', 'sp', 'th'];
const FIELDS = ['x', 'y', 'hp', 'mt', 'st', 't', 'k', 'stun', 'vx', 'vy', 'rp', 'sr', 'fu', 's3', 'buf', 'hit', 'db'];

async function original(pg, c1, c2, A, B, N, mu, mode, lv) {
  return pg.evaluate(({ c1, c2, A, B, N, mu, mode, lv }) => {
    NOFX = 1; sel[0] = c1; sel[1] = c2; G.hzo = 0; G.muo = mu; G.sto = [0, 0]; G.smo = [0, 0]; G.pko = [[], []]; G.diff = lv;
    if (!window.__ai0) window.__ai0 = aiInput;
    let seed = 12345; const pm = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 };
    const AI = (me, op) => { const sv = Math.random; Math.random = pm; try { return window.__ai0(me, op) } finally { Math.random = sv } };
    aiInput = AI;
    startGame(mode);
    let k = 0; inputs = (hs) => { const r = [A[k], mode === 1 ? (hs ? null : AI(p2, p1)) : B[k]]; k++; return r };
    const out = [], f = (p) => [p.x, p.y, p.hp, p.mt, p.st, p.t, p.atk ? p.atk.key : '', p.stun, p.vx, p.vy, p.rp | 0, p.sr | 0, p.fu | 0, p.s3 | 0, p.buf ? p.buf.m + p.buf.t : '', p.hit ? 1 : 0, p.db ? p.db.d + ':' + p.db.t : ''];
    for (let s = 0; s < N; s++) { step(); out.push([...f(p1), ...f(p2), G.phase, G.time, G.hitstop, projs.length, k]) }
    return out;
  }, { c1, c2, A, B, N, mu, mode, lv });
}
async function scratch(buf, c1, c2, A, B, N, mu, mode, lv) {
  const r = await load(buf);
  r.step(2);
  r.setv('SEL1', c1 + 1); r.setv('SEL2', c2 + 1);
  r.setv('SET_MU', mu); r.setv('TESTM', mode); r.setv('G_diff', lv); r.setv('AISEED', 12345);
  const st = r.stage, tq = [];
  for (let k = 0; k < A.length; k++) for (const i of mode === 1 ? [A[k]] : [A[k], B[k]]) for (const n of KEYS) tq.push(i[n]);
  st.lookupVariableByNameAndType('TQ', 'list').value = tq;
  r.setv('TEST', 1); r.step(1);
  const Lr = (n) => st.lookupVariableByNameAndType(n, 'list').value;
  const MK = Lr('M_key'), num = (x) => (x !== '' && typeof x === 'string' && !isNaN(+x) ? +x : x);
  const out = [];
  for (let s = 0; s < N; s++) {
    r.step(1);
    const f = (j) => { const a = +Lr('F_atk')[j - 1]; return [Lr('F_x')[j - 1], Lr('F_y')[j - 1], Lr('F_hp')[j - 1], Lr('F_mt')[j - 1], Lr('F_st')[j - 1], Lr('F_t')[j - 1], a ? MK[a - 1] : '', Lr('F_stun')[j - 1], Lr('F_vx')[j - 1], Lr('F_vy')[j - 1], Lr('F_rp')[j - 1], Lr('F_sr')[j - 1], Lr('F_fu')[j - 1], Lr('F_s3')[j - 1], Lr('F_bufm')[j - 1] === '' ? '' : Lr('F_bufm')[j - 1] + Lr('F_buft')[j - 1], Lr('F_hit')[j - 1], +Lr('F_dbon')[j - 1] ? Lr('F_dbd')[j - 1] + ':' + Lr('F_dbt')[j - 1] : ''].map(num) };
    out.push([...f(1), ...f(2), r.v('G_phase'), r.v('G_time'), r.v('G_hitstop'), Lr('P_x').length, (r.v('TQi') - 1) / (mode === 1 ? 11 : 22)]);
  }
  return { out, errs: r.errs };
}
(async () => {
  const sb3 = path.resolve(process.argv[2] || path.join(ROOT, 'scratch', 'flame-duel-full.sb3'));
  const N = +(process.argv[3] || 1500), PAIRS = +(process.argv[4] || 10);
  const buf = fs.readFileSync(sb3);
  const b = await chromium.launch(), pg = await b.newPage();
  pg.on('pageerror', (e) => console.log('原版錯誤', e.message));
  await pg.addInitScript(() => { window.requestAnimationFrame = () => 0 });
  await pg.goto('file://' + path.join(ROOT, 'index.html'));
  let bad = 0;
  for (let p = +(process.env.FROM || 0); p < PAIRS; p++) {
    const c1 = (p * 2) % 20, c2 = (p * 2 + 1 + Math.floor(p / 10)) % 20;
    const RS = await pg.evaluate((c) => [ROUTE[c], SROUTE[c]], c1);
    const [A, B] = p % 2 ? comboInputs(99 + p * 31, N * 2, RS[0], RS[1]) : makeInputs(1234 + p * 77, N * 2);
    const AIM = process.env.AI ? 1 : 0, mode = AIM ? 1 : 2, lv = AIM ? p % 3 : 1, mu = !AIM && p % 2 ? 2 : 0;
    const o = await original(pg, c1, c2, A, B, N, mu, mode, lv), sres = await scratch(buf, c1, c2, A, B, N, mu, mode, lv), s = sres.out;
    let first = -1, col = -1;
    for (let k = 0; k < N && first < 0; k++) for (let j = 0; j < o[k].length; j++) {
      const x = o[k][j], y = s[k][j];
      const same = typeof x === 'number' && typeof y === 'number' ? Math.abs(x - y) < 1e-9 : String(x) === String(y);
      if (!same) { first = k; col = j; break }
    }
    const names = [...FIELDS.map((n) => 'P1.' + n), ...FIELDS.map((n) => 'P2.' + n), 'phase', 'time', 'hitstop', 'projs', '輸入數'];
    const used = new Set(); o.forEach((r) => { for (const j of [6, 6 + FIELDS.length]) if (/^(fin|fin2|fin3|sup|ctr|burst|th|th2)$/.test(r[j])) used.add(r[j]) });
    if (first < 0) console.log(`PASS 組 ${p}［${[...used].join(' ')}］（${c1 + 1} 對 ${c2 + 1}）${N} 步完全一致  最後體力 ${(+o[N - 1][2]).toFixed(1)} / ${(+o[N - 1][2 + FIELDS.length]).toFixed(1)} ${o[N - 1][2 * FIELDS.length]}${sres.errs.length ? ' 錯誤:' + sres.errs[0] : ''}`);
    else {
      bad++;
      console.log(`FAIL 組 ${p}（${c1 + 1} 對 ${c2 + 1}）第 ${first} 步 ${names[col]}：原版 ${JSON.stringify(o[first][col])}，Scratch ${JSON.stringify(s[first][col])}`);
      for (let k = Math.max(0, first - 2); k <= first; k++) { console.log('  原版', k, JSON.stringify(o[k])); console.log('  Scr ', k, JSON.stringify(s[k])) }
    }
  }
  await b.close();
  console.log(bad ? bad + ' 組不一致' : '全部一致');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1) });
