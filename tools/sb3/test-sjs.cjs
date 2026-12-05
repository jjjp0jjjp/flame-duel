// SJS 編譯器的語意測試：編一個小程式、用 Scratch 官方引擎跑，比對結果
//   node tools/sb3/test-sjs.cjs
'use strict';
const { Program, build } = require('./sjs.cjs');
const { Assets, project, pack } = require('./lib.cjs');
const { load } = require('./vm.cjs');

const SRC = `
const K = 3;
const TBL = { a: [10, 20, 30], b: 'xyz' };
let done = 0, cnt = 0, s = 0, a = 0, j = 0;
let OUT = list([]);
let L = list([1, 2, 3]);
function sq(x) { return x * x }
function sgn(x) { if (x > 0) return 1; if (x < 0) return -1; return 0 }
function bump() { cnt++; return 1 }
function inc2(x) { x = x + 1; return x * 2 }
function lt5(v) { return v < 5 }
function add3(p, q, r) { return p + q + r }
function fib(n) { let x = 0, y = 1, i = 0; while (i < n) { let t = x + y; x = y; y = t; i++ } return x }
let C_spd = list([4.5, 3]);
function setx(f, v) { f.x = v; f.x += 1; f.x++ }
function getx(f) { return f.x * 2 }
function spdOf(f) { return f.ch.spd + f.x }
function whenFlag() {
  OUT.push(1 + 2 * 3);
  OUT.push(sq(5) + sq(2));
  a = 3; OUT.push(a > 2 ? 10 : 20);
  OUT.push(Math.min(5, 3, 9)); OUT.push(Math.max(a * 2, 1));
  s = 0; let i = 1; while (i <= 10) { s += i; i++ } OUT.push(s);
  let s2 = 0; for (let k = 0; k < 5; k++) s2 += k; OUT.push(s2);
  OUT.push(sgn(5)); OUT.push(sgn(-3)); OUT.push(sgn(0));
  L.push(4); L[1] = 9; OUT.push(L.length); OUT.push(L.indexOf(9)); OUT.push(L[4]);
  if (0 && bump()) OUT.push(99); OUT.push(cnt);
  if (1 || bump()) OUT.push(cnt);
  if (1 && bump()) OUT.push(cnt);
  OUT.push(\`a\${1 + a}b\`);
  OUT.push(add3(sq(2), sq(3), K));
  OUT.push(inc2(3));
  j = 0; while (lt5(j)) j++; OUT.push(j);
  let b = 3 > 2; OUT.push(b);
  OUT.push(Math.floor(-2.5)); OUT.push(Math.abs(-4)); OUT.push(Math.round(2.5));
  OUT.push(TBL.a[2]); OUT.push(TBL.b);
  OUT.push(7 % 3); OUT.push(a % 2);
  OUT.push(!0); OUT.push(!a);
  OUT.push('sp' == 'sp'); OUT.push(join('x', a, 'y'));
  OUT.push(fib(10));
  L[2] += 5; OUT.push(L[2]);
  let m = a > 5 ? 1 : a > 2 ? 2 : 3; OUT.push(m);
  OUT.push(Math.max(sq(2), sgn(-1), a));
  setx(2, 7); OUT.push(F_x[2]); OUT.push(getx(2)); OUT.push(F_x[1]);
  F_ch[2] = 1; OUT.push(spdOf(2));
  done = 1;
}
`;
const EXPECT = [7, 29, 10, 3, 6, 55, 10, 1, -1, 0, 4, 1, 4, 0, 0, 1, 'a4b', 16, 8, 5, 1, -3, 4, 3, 30, 'xyz', 1, 1, 1, 0, 1, 'x3y', 55, 7, 2, 4, 9, 18, 0, 13.5];

(async () => {
  const P = new Program();
  P.struct('F', ['f'], 2, { ch: 'C' }); P.struct('C', [], 0);
  P.add('Stage', SRC, 'test');
  const ts = build(P), A = new Assets();
  const buf = pack(project(ts, {}, A), A);
  const r = await load(buf);
  let n = 0; while (r.v('done') !== 1 && n++ < 100) r.step();
  const got = r.L('OUT');
  let bad = 0;
  EXPECT.forEach((e, i) => { if (got[i] !== e) { bad++; console.log(`FAIL #${i}: 期望 ${JSON.stringify(e)}，得到 ${JSON.stringify(got[i])}`) } });
  if (got.length !== EXPECT.length) { bad++; console.log('數量不同', got.length, EXPECT.length, JSON.stringify(got)) }
  if (r.errs.length) { bad++; console.log('執行錯誤', r.errs) }
  console.log(bad ? bad + ' 項失敗' : `全部通過（${EXPECT.length} 項；${Object.keys(ts[0].blocks).length} 個積木）`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1) });
