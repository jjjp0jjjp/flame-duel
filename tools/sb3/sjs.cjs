// SJS：受限的 JavaScript → Scratch 3 積木編譯器
// 原始碼是合法的 JS（可以用 acorn 解析），但只能用下面這些功能，編譯成 Scratch 看得懂、也改得動的積木：
//   頂層 let/var 變數（舞台＝全域、角色＝只限這個角色，分身各有一份）、const 常數（編譯時代入）、
//   function 函式 → 自訂積木（預設「執行時不重新整理畫面」），參數唯讀，return 值放在變數 _r；
//   when 開頭的函式 → 事件（whenFlag、whenClone、whenMsg_名稱、whenKey_鍵名，名稱後可加 $2 區分同一事件的多個腳本）
//   if/else、while、for、do…while、return；= += -= *= /= %= ++ --；+ - * / %（Scratch 的 % 是向下取整的餘數）
//   比較、&& || !（當成真假值）、?:（展開成如果…否則）、Math.abs/floor/ceil/sqrt/round/min/max/sin/cos/random
//   清單：L[i]（從 1 開始）、L[i] = v、L.length、L.push(v)、L.indexOf(v)（找不到是 0）、L.includes(v)、L.clear()、L.del(i)、L.insert(i,v)
//   字串：join(a,b,…) 或樣板字串、letter(i,s)、strlen(s)、contains(s,t)
//   真假值存進變數時一律變成 1／0；數字當真假值時「不等於 0」就是真
// 不支援：物件、閉包、break/continue、遞迴（區域變數是每個函式一份的變數）
'use strict';
const acorn = require('acorn');

let UID = 0;
const nid = () => 'i' + (UID++).toString(36);
const blk = (op, inputs = {}, fields = {}, extra = {}) => Object.assign({ op, inputs, fields }, extra);
const lit = (v, p = 10) => ({ k: 'lit', p, v: String(v) });

class SJSError extends Error {}
const fail = (node, msg, src) => { const loc = node && node.loc ? `${src || ''}:${node.loc.start.line}:${node.loc.start.column + 1} ` : ''; throw new SJSError(loc + msg) };

// ---- 運算元：{t:'n',v}、{t:'s',v}、{t:'v',name}、{t:'l',name}、{t:'a',name}、{t:'r',b}（數字／字串報告積木）、{t:'b',b}（布林積木）
const N = (v) => ({ t: 'n', v }), S = (v) => ({ t: 's', v });
const isLit = (o) => o.t === 'n' || o.t === 's';
function inp(o, p = 10) {
  if (o.t === 'n' || o.t === 's') return lit(o.v, p);
  if (o.t === 'v') return { k: 'var', name: o.name, p };
  if (o.t === 'a') return { k: 'rep', b: blk('argument_reporter_string_number', {}, { VALUE: [o.name] }), p };
  if (o.t === 'r' || o.t === 'b') return { k: 'rep', b: o.b, p };
  throw new SJSError('不能當成值：' + JSON.stringify(o).slice(0, 80));
}
const TRUE = () => blk('operator_not', {}), FALSE = () => blk('operator_and', {});
const eqB = (a, b) => blk('operator_equals', { OPERAND1: inp(a), OPERAND2: inp(b) });
function boolOf(o) {
  if (o.t === 'b') return o.b;
  if (o.t === 'n') return o.v ? TRUE() : FALSE();
  if (o.t === 's') return o.v !== '' ? TRUE() : FALSE();
  return blk('operator_not', { OPERAND: { k: 'bool', b: eqB(o, N(0)) } });
}
// 布林存進變數或傳給自訂積木時變成 1／0
const valOf = (o) => (o.t === 'b' ? { t: 'r', b: blk('operator_add', { NUM1: lit(0, 4), NUM2: { k: 'rep', b: o.b, p: 4 } }) } : o);
const math = (op, a, b) => ({ t: 'r', b: blk(op, { NUM1: inp(a, 4), NUM2: inp(b, 4) }) });
const mathop = (f, a) => ({ t: 'r', b: blk('operator_mathop', { NUM: inp(a, 4) }, { OPERATOR: [f] }) });
const not = (o) => ({ t: 'b', b: blk('operator_not', { OPERAND: { k: 'bool', b: boolOf(o) } }) });
const and = (a, b) => ({ t: 'b', b: blk('operator_and', { OPERAND1: { k: 'bool', b: boolOf(a) }, OPERAND2: { k: 'bool', b: boolOf(b) } }) });
const or = (a, b) => ({ t: 'b', b: blk('operator_or', { OPERAND1: { k: 'bool', b: boolOf(a) }, OPERAND2: { k: 'bool', b: boolOf(b) } }) });
const cmp = (op, a, b) => ({ t: 'b', b: blk(op, { OPERAND1: inp(a), OPERAND2: inp(b) }) });
const joinOp = (a, b) => ({ t: 'r', b: blk('operator_join', { STRING1: inp(a), STRING2: inp(b) }) });
const setVar = (name, o) => blk('data_setvariableto', { VALUE: inp(valOf(o)) }, { VARIABLE: { variable: name } });
const chgVar = (name, o) => blk('data_changevariableby', { VALUE: inp(valOf(o), 4) }, { VARIABLE: { variable: name } });
const item = (list, i) => ({ t: 'r', b: blk('data_itemoflist', { INDEX: inp(i, 7) }, { LIST: { list } }) });
const menu = (op, field, v) => ({ k: 'menu', op, field, v });
const ifB = (c, a) => blk('control_if', { CONDITION: { k: 'bool', b: boolOf(c) }, SUBSTACK: { k: 'stack', arr: a } });
const ifElseB = (c, a, b) => blk('control_if_else', { CONDITION: { k: 'bool', b: boolOf(c) }, SUBSTACK: { k: 'stack', arr: a }, SUBSTACK2: { k: 'stack', arr: b } });
const stopThis = () => blk('control_stop', {}, { STOP_OPTION: ['this script'] }, { mutation: { tagName: 'mutation', children: [], hasnext: 'false' } });
const num = (o) => (o.t === 's' && o.v !== '' && !isNaN(+o.v) ? N(+o.v) : o);

// ---- 內建（敘述）：名稱 → (參數運算元們, 編譯器) => 積木
const STMT = {
  wait: (a) => blk('control_wait', { DURATION: inp(a[0], 5) }),
  broadcast: (a) => blk('event_broadcast', { BROADCAST_INPUT: { k: 'bcast', name: a[0].v } }),
  broadcastWait: (a) => blk('event_broadcastandwait', { BROADCAST_INPUT: { k: 'bcast', name: a[0].v } }),
  stopAll: () => blk('control_stop', {}, { STOP_OPTION: ['all'] }, { mutation: { tagName: 'mutation', children: [], hasnext: 'false' } }),
  stopOther: () => blk('control_stop', {}, { STOP_OPTION: ['other scripts in sprite'] }, { mutation: { tagName: 'mutation', children: [], hasnext: 'true' } }),
  createClone: (a) => blk('control_create_clone_of', { CLONE_OPTION: menu('control_create_clone_of_menu', 'CLONE_OPTION', a.length ? a[0].v : '_myself_') }),
  deleteClone: () => blk('control_delete_this_clone'),
  resetTimer: () => blk('sensing_resettimer'),
  gotoXY: (a) => blk('motion_gotoxy', { X: inp(a[0], 4), Y: inp(a[1], 4) }),
  setX: (a) => blk('motion_setx', { X: inp(a[0], 4) }),
  setY: (a) => blk('motion_sety', { Y: inp(a[0], 4) }),
  pointDir: (a) => blk('motion_pointindirection', { DIRECTION: inp(a[0], 8) }),
  rotStyle: (a) => blk('motion_setrotationstyle', {}, { STYLE: [a[0].v] }),
  costume: (a) => blk('looks_switchcostumeto', { COSTUME: Object.assign(menu('looks_costume', 'COSTUME', isLit(a[0]) ? String(a[0].v) : ''), isLit(a[0]) ? {} : { over: inp(a[0]) }) }),
  backdrop: (a) => blk('looks_switchbackdropto', { BACKDROP: Object.assign(menu('looks_backdrops', 'BACKDROP', isLit(a[0]) ? String(a[0].v) : ''), isLit(a[0]) ? {} : { over: inp(a[0]) }) }),
  show: () => blk('looks_show'), hide: () => blk('looks_hide'),
  front: () => blk('looks_gotofrontback', {}, { FRONT_BACK: ['front'] }),
  back: () => blk('looks_gotofrontback', {}, { FRONT_BACK: ['back'] }),
  layer: (a) => blk('looks_goforwardbackwardlayers', { NUM: inp(a[0], 7) }, { FORWARD_BACKWARD: ['forward'] }),
  setSize: (a) => blk('looks_setsizeto', { SIZE: inp(a[0], 4) }),
  setEffect: (a) => blk('looks_seteffectto', { VALUE: inp(a[1], 4) }, { EFFECT: [a[0].v] }),
  clearEffects: () => blk('looks_cleargraphiceffects'),
  say: (a) => blk('looks_say', { MESSAGE: inp(a[0]) }),
  sound: (a) => blk('sound_play', { SOUND_MENU: Object.assign(menu('sound_sounds_menu', 'SOUND_MENU', isLit(a[0]) ? String(a[0].v) : ''), isLit(a[0]) ? {} : { over: inp(a[0]) }) }),
  soundWait: (a) => blk('sound_playuntildone', { SOUND_MENU: Object.assign(menu('sound_sounds_menu', 'SOUND_MENU', isLit(a[0]) ? String(a[0].v) : ''), isLit(a[0]) ? {} : { over: inp(a[0]) }) }),
  stopSounds: () => blk('sound_stopallsounds'),
  setVolume: (a) => blk('sound_setvolumeto', { VOLUME: inp(a[0], 4) }),
  setPitch: (a) => blk('sound_seteffectto', { VALUE: inp(a[0], 4) }, { EFFECT: ['PITCH'] }),
  penClear: () => blk('pen_clear'), penDown: () => blk('pen_penDown'), penUp: () => blk('pen_penUp'), stamp: () => blk('pen_stamp'),
  penSize: (a) => blk('pen_setPenSizeTo', { SIZE: inp(a[0], 4) }),
  penColor: (a) => blk('pen_setPenColorToColor', { COLOR: { k: 'color', c: a[0].v } }),
  penParam: (a) => blk('pen_setPenColorParamTo', { COLOR_PARAM: menu('pen_menu_colorParam', 'colorParam', a[0].v), VALUE: inp(a[1], 4) }),
  showVar: (a) => blk('data_showvariable', {}, { VARIABLE: { variable: a[0].v } }),
  hideVar: (a) => blk('data_hidevariable', {}, { VARIABLE: { variable: a[0].v } }),
  ask: (a) => blk('sensing_askandwait', { QUESTION: inp(a[0]) }),
};
// ---- 內建（運算式）
const EXPR = {
  key: (a) => ({ t: 'b', b: blk('sensing_keypressed', { KEY_OPTION: Object.assign(menu('sensing_keyoptions', 'KEY_OPTION', isLit(a[0]) ? String(a[0].v) : 'space'), isLit(a[0]) ? {} : { over: inp(a[0]) }) }) }),
  mouseDown: () => ({ t: 'b', b: blk('sensing_mousedown') }),
  mouseX: () => ({ t: 'r', b: blk('sensing_mousex') }), mouseY: () => ({ t: 'r', b: blk('sensing_mousey') }),
  timer: () => ({ t: 'r', b: blk('sensing_timer') }),
  xpos: () => ({ t: 'r', b: blk('motion_xposition') }), ypos: () => ({ t: 'r', b: blk('motion_yposition') }),
  costumeNum: () => ({ t: 'r', b: blk('looks_costumenumbername', {}, { NUMBER_NAME: ['number'] }) }),
  answer: () => ({ t: 'r', b: blk('sensing_answer') }),
  days2000: () => ({ t: 'r', b: blk('sensing_dayssince2000') }),
  random: (a) => ({ t: 'r', b: blk('operator_random', { FROM: inp(a[0], 4), TO: inp(a[1], 4) }) }),
  letter: (a) => ({ t: 'r', b: blk('operator_letter_of', { LETTER: inp(a[0], 6), STRING: inp(a[1]) }) }),
  strlen: (a) => ({ t: 'r', b: blk('operator_length', { STRING: inp(a[0]) }) }),
  contains: (a) => ({ t: 'b', b: blk('operator_contains', { STRING1: inp(a[0]), STRING2: inp(a[1]) }) }),
  touching: (a) => ({ t: 'b', b: blk('sensing_touchingobject', { TOUCHINGOBJECTMENU: menu('sensing_touchingobjectmenu', 'TOUCHINGOBJECTMENU', a[0].v) }) }),
  mod: (a) => math('operator_mod', a[0], a[1]),
  round: (a) => ({ t: 'r', b: blk('operator_round', { NUM: inp(a[0], 4) }) }),
  num: (a) => math('operator_add', N(0), a[0]),
};

class Target {
  constructor(name, isStage) { Object.assign(this, { name, isStage, vars: new Map(), lists: new Map(), consts: new Map(), funcs: new Map(), hats: [], scripts: [], srcs: [] }) }
}

class Program {
  constructor() { this.stage = new Target('Stage', true); this.sprites = new Map(); this.bcast = new Set(); this.structs = new Map(); this.ftype = new Map() }
  // 結構：名稱 S、哪些變數名稱代表這種結構的索引、預設筆數；f.x → 清單 S_x 的第 f 項
  //   types：欄位型別（例如 F.ch → C、F.atk → M），讓 f.ch.spd、f.atk.su 這種寫法可以連下去
  struct(S, names, size = 0, types = {}) { this.structs.set(S, { names: new Set(names), size }); for (const [k, v] of Object.entries(types)) this.ftype.set(S + '.' + k, v) }
  target(name) { if (name === 'Stage') return this.stage; if (!this.sprites.has(name)) this.sprites.set(name, new Target(name, false)); return this.sprites.get(name) }
  // 外部資料：全域清單與常數（例如從原版匯出的招式表）
  list(name, items) { this.stage.lists.set(name, { id: nid(), items: items.map((x) => (typeof x === 'number' ? x : String(x))) }) }
  const(name, v, t = this.stage) { t.consts.set(name, v) }
  add(targetName, code, file = '?') {
    const T = this.target(targetName);
    let ast;
    try { ast = acorn.parse(code, { ecmaVersion: 2022, locations: true }) } catch (e) { throw new SJSError(`${file}: ${e.message}`) }
    T.srcs.push({ ast, file });
    for (const st of ast.body) {
      if (st.type === 'FunctionDeclaration') {
        const name = st.id.name;
        if (T.funcs.has(name)) fail(st, '函式重複定義：' + name, file);
        const params = st.params.map((p) => (p.type === 'Identifier' ? p.name : fail(p, '參數只能是名稱', file)));
        const hat = /^when/.test(name);
        T.funcs.set(name, { name, params, node: st, file, hat, argIds: params.map(() => nid()), warp: !hat && !/\$nowarp$/.test(name) });
      } else if (st.type === 'VariableDeclaration') {
        for (const d of st.declarations) {
          const n = d.id.name, init = d.init;
          if (init && init.type === 'CallExpression' && init.callee.name === 'list') {
            const items = init.arguments.length ? constEval(init.arguments[0], T, this, file) : [];
            if (!Array.isArray(items)) fail(init, 'list() 要給陣列', file);
            T.lists.set(n, { id: nid(), items });
          } else if (st.kind === 'const') {
            T.consts.set(n, constEval(init, T, this, file));
          } else {
            T.vars.set(n, { id: nid(), init: init ? constEval(init, T, this, file) : 0 });
          }
        }
      } else if (st.type === 'EmptyStatement') { /* 略過 */ } else fail(st, '頂層只能放變數、常數與函式', file);
    }
  }
  compile() {
    for (const T of [this.stage, ...this.sprites.values()]) for (const f of T.funcs.values()) new Fn(this, T, f).compile();
  }
}

// 編譯時計算常數（數字、字串、陣列、物件、簡單運算、其他常數）
function constEval(n, T, P, file) {
  switch (n.type) {
    case 'Literal': return n.value === true ? 1 : n.value === false ? 0 : n.value;
    case 'ArrayExpression': return n.elements.map((e) => constEval(e, T, P, file));
    case 'ObjectExpression': return Object.fromEntries(n.properties.map((p) => [p.key.name || p.key.value, constEval(p.value, T, P, file)]));
    case 'UnaryExpression': { const v = constEval(n.argument, T, P, file); return n.operator === '-' ? -v : n.operator === '+' ? +v : n.operator === '!' ? (v ? 0 : 1) : fail(n, '常數不支援 ' + n.operator, file) }
    case 'BinaryExpression': { const a = constEval(n.left, T, P, file), b = constEval(n.right, T, P, file); return Function('a', 'b', `return a ${n.operator} b`)(a, b) }
    case 'Identifier': { if (T.consts.has(n.name)) return T.consts.get(n.name); if (P.stage.consts.has(n.name)) return P.stage.consts.get(n.name); return fail(n, '不是常數：' + n.name, file) }
    case 'MemberExpression': { const o = constEval(n.object, T, P, file), k = n.computed ? constEval(n.property, T, P, file) : n.property.name; return o[k] }
    default: return fail(n, '不是常數運算式：' + n.type, file);
  }
}

class Fn {
  constructor(P, T, f) { Object.assign(this, { P, T, f, locals: new Map(), tmpN: 0, file: f.file }) ; this.assigned = new Set() }
  err(n, m) { fail(n, m, this.file) }
  vname(n) { return `${this.f.name}.${n}` }
  local(n) {
    if (!this.locals.has(n)) { const vn = this.vname(n); this.locals.set(n, vn); if (!this.T.vars.has(vn)) this.T.vars.set(vn, { id: nid(), init: 0 }) }
    return this.locals.get(n);
  }
  temp() { const vn = this.vname('$' + ++this.tmpN); if (!this.T.vars.has(vn)) this.T.vars.set(vn, { id: nid(), init: 0 }); return vn }
  retVar() { const T = this.T; if (!T.vars.has('_r')) T.vars.set('_r', { id: nid(), init: 0 }); return '_r' }
  // 名稱解析：區域 → 參數 → 這個角色的變數／常數 → 全域
  resolve(n, node) {
    if (this.locals.has(n)) return { t: 'v', name: this.locals.get(n) };
    if (this.params.has(n)) return this.params.get(n);
    const T = this.T, G = this.P.stage;
    if (T.consts.has(n)) return this.constOp(T.consts.get(n), node);
    if (T.vars.has(n)) return { t: 'v', name: n };
    if (T.lists.has(n)) return { t: 'l', name: n };
    if (G.consts.has(n)) return this.constOp(G.consts.get(n), node);
    if (G.vars.has(n)) return { t: 'v', name: n };
    if (G.lists.has(n)) return { t: 'l', name: n };
    if (n === 'undefined') return N(0);
    return this.err(node, '找不到名稱：' + n);
  }
  // 這個運算式代表哪一種結構的索引（沒有就是 null）
  structOf(n) {
    if (n.type === 'Identifier') { for (const [S, c] of this.P.structs) if (c.names.has(n.name) && !this.P.stage.lists.has(n.name)) return S; return null }
    if (n.type === 'MemberExpression' && !n.computed) { const S = this.structOf(n.object); if (S) return this.P.ftype.get(S + '.' + n.property.name) || null }
    return null;
  }
  structList(S, field) {
    const name = S + '_' + field, G = this.P.stage;
    if (!G.lists.has(name) && !this.T.lists.has(name)) { const sz = this.P.structs.get(S).size; G.lists.set(name, { id: nid(), items: Array(sz).fill(0) }) }
    return name;
  }
  constOp(v, node) { if (typeof v === 'number') return N(v); if (typeof v === 'string') return S(v); return { t: 'c', v } }
  compile() {
    const f = this.f, T = this.T;
    this.params = new Map(f.params.map((p) => [p, { t: 'a', name: p }]));
    // 會被改寫的參數：開頭先複製到區域變數
    const assigned = new Set();
    const walk = (n) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(walk); if ((n.type === 'AssignmentExpression' && n.left.type === 'Identifier') || (n.type === 'UpdateExpression' && n.argument.type === 'Identifier')) assigned.add((n.left || n.argument).name); for (const k in n) if (k !== 'loc' && k !== 'start' && k !== 'end') walk(n[k]) };
    walk(f.node.body);
    const body = [];
    for (const p of f.params) if (assigned.has(p)) { const vn = this.local(p); body.push(setVar(vn, { t: 'a', name: p })); this.params.delete(p) }
    const stmts = f.node.body.body;
    stmts.forEach((s, i) => this.stmt(s, body, i === stmts.length - 1));
    if (f.hat) {
      const m = /^when(Flag|Clone|Key|Msg|Clicked)(?:_(.+?))?(?:\$\w+)?$/.exec(f.name);
      if (!m) this.err(f.node, '事件函式名稱不認得：' + f.name);
      const hat = m[1] === 'Flag' ? blk('event_whenflagclicked') : m[1] === 'Clone' ? blk('control_start_as_clone') : m[1] === 'Clicked' ? blk('event_whenthisspriteclicked')
        : m[1] === 'Key' ? blk('event_whenkeypressed', {}, { KEY_OPTION: [m[2].replace(/_/g, ' ')] })
          : (this.P.bcast.add(m[2]), blk('event_whenbroadcastreceived', {}, { BROADCAST_OPTION: { bcast: m[2] } }));
      T.scripts.push([hat, ...body]);
    } else {
      T.scripts.push([{ op: '$define', fn: f }, ...body]);
    }
  }
  block(n, out) { if (n.type === 'BlockStatement') n.body.forEach((s) => this.stmt(s, out, false)); else this.stmt(n, out, false) }
  stmt(n, out, last) {
    this.tmpN = 0;
    switch (n.type) {
      case 'EmptyStatement': return;
      case 'BlockStatement': return this.block(n, out);
      case 'VariableDeclaration':
        for (const d of n.declarations) { if (d.id.type !== 'Identifier') this.err(d, '只能宣告單一名稱'); const vn = this.local(d.id.name); out.push(setVar(vn, d.init ? this.ex(d.init, out) : N(0))) }
        return;
      case 'ExpressionStatement': return this.exprStmt(n.expression, out);
      case 'IfStatement': {
        const c = this.ex(n.test, out), a = [], b = [];
        this.block(n.consequent, a);
        if (n.alternate) { this.block(n.alternate, b); out.push(ifElseB(c, a, b)) } else out.push(ifB(c, a));
        return;
      }
      case 'WhileStatement': case 'ForStatement': {
        if (n.type === 'ForStatement' && n.init) { if (n.init.type === 'VariableDeclaration') this.stmt(n.init, out, false); else this.exprStmt(n.init, out) }
        const body = [];
        if (!n.test || (n.test.type === 'Literal' && n.test.value === true)) {
          this.block(n.body, body); if (n.update) this.exprStmt(n.update, body);
          out.push(blk('control_forever', { SUBSTACK: { k: 'stack', arr: body } })); return;
        }
        // 條件需要先算的東西：迴圈前算一次、每圈結尾再算一次（用同一組暫存變數）
        const t0 = this.tmpN, pre = [], c = this.ex(n.test, pre), t1 = this.tmpN;
        out.push(...pre);
        this.block(n.body, body);
        if (n.update) this.exprStmt(n.update, body);
        if (pre.length) { const save = this.tmpN; this.tmpN = t0; const pre2 = []; this.ex(n.test, pre2); body.push(...pre2); this.tmpN = Math.max(save, t1) }
        out.push(blk('control_repeat_until', { CONDITION: { k: 'bool', b: boolOf(not(c)) }, SUBSTACK: { k: 'stack', arr: body } }));
        return;
      }
      case 'DoWhileStatement': {
        const first = []; this.block(n.body, first); out.push(...first);
        return this.stmt({ type: 'WhileStatement', test: n.test, body: n.body, loc: n.loc }, out, false);
      }
      case 'ReturnStatement': {
        if (n.argument) out.push(setVar(this.retVar(), this.ex(n.argument, out)));
        if (!last) out.push(stopThis());
        return;
      }
      default: this.err(n, '不支援的敘述：' + n.type);
    }
  }
  listName(n) { if (n.type !== 'Identifier') return null; const r = this.resolve(n.name, n); return r.t === 'l' ? r.name : null }
  exprStmt(e, out) {
    if (e.type === 'AssignmentExpression') return this.assign(e.left, e.operator, e.right, out, e);
    if (e.type === 'UpdateExpression') return this.assign(e.argument, e.operator === '++' ? '+=' : '-=', { type: 'Literal', value: 1 }, out, e);
    if (e.type === 'SequenceExpression') return e.expressions.forEach((x) => this.exprStmt(x, out));
    if (e.type === 'CallExpression') {
      const c = e.callee;
      // 清單方法
      if (c.type === 'MemberExpression' && !c.computed) {
        const L = this.listName(c.object), m = c.property.name;
        if (L) {
          const a = e.arguments.map((x) => this.ex(x, out));
          if (m === 'push') return a.forEach((x) => out.push(blk('data_addtolist', { ITEM: inp(valOf(x)) }, { LIST: { list: L } })));
          if (m === 'clear') return out.push(blk('data_deletealloflist', {}, { LIST: { list: L } }));
          if (m === 'del') return out.push(blk('data_deleteoflist', { INDEX: inp(a[0], 7) }, { LIST: { list: L } }));
          if (m === 'insert') return out.push(blk('data_insertatlist', { INDEX: inp(a[0], 7), ITEM: inp(valOf(a[1])) }, { LIST: { list: L } }));
          if (m === 'show') return out.push(blk('data_showlist', {}, { LIST: { list: L } }));
          if (m === 'hide') return out.push(blk('data_hidelist', {}, { LIST: { list: L } }));
          this.err(e, '清單不支援 .' + m);
        }
      }
      if (c.type === 'Identifier') {
        if (STMT[c.name] && !this.T.funcs.has(c.name)) {
          const a = e.arguments.map((x) => (x.type === 'Literal' ? (typeof x.value === 'number' ? N(x.value) : S(x.value)) : this.ex(x, out)));
          if (c.name === 'showVar' || c.name === 'hideVar') { const r = this.resolve(e.arguments[0].value, e); a[0] = S(r.name) }
          return out.push(STMT[c.name](a, this));
        }
        if (this.T.funcs.has(c.name)) return out.push(this.call(c.name, e, out));
      }
      // 運算式當敘述（例如呼叫有回傳值的函式但不用結果）
    }
    this.err(e, '不支援的敘述運算式：' + e.type);
  }
  call(name, e, out) {
    const f = this.T.funcs.get(name);
    if (f.hat) this.err(e, '事件函式不能直接呼叫');
    if (e.arguments.length !== f.params.length) this.err(e, `${name} 需要 ${f.params.length} 個參數`);
    const ins = {};
    e.arguments.forEach((x, i) => { ins[f.argIds[i]] = inp(valOf(this.ex(x, out))) });
    return { op: '$call', fn: f, ins };
  }
  assign(left, op, right, out, node) {
    if (left.type === 'Identifier') {
      const r = this.resolve(left.name, left);
      if (r.t !== 'v') this.err(left, '不能指定給 ' + left.name);
      const v = this.ex(right, out);
      if (op === '=') return out.push(setVar(r.name, v));
      if (op === '+=') return out.push(chgVar(r.name, v));
      if (op === '-=') return out.push(chgVar(r.name, v.t === 'n' ? N(-v.v) : math('operator_subtract', N(0), v)));
      const mop = { '*=': 'operator_multiply', '/=': 'operator_divide', '%=': 'operator_mod' }[op];
      if (!mop) this.err(node, '不支援 ' + op);
      return out.push(setVar(r.name, math(mop, r, v)));
    }
    if (left.type === 'MemberExpression' && !left.computed && this.structOf(left.object)) {
      const S = this.structOf(left.object), L = this.structList(S, left.property.name);
      const i = this.ex(left.object, out), v = this.ex(right, out);
      let nv = v;
      if (op !== '=') {
        const mop = { '+=': 'operator_add', '-=': 'operator_subtract', '*=': 'operator_multiply', '/=': 'operator_divide', '%=': 'operator_mod' }[op];
        if (!mop) this.err(node, '不支援 ' + op);
        nv = math(mop, item(L, i), v);
      }
      return out.push(blk('data_replaceitemoflist', { INDEX: inp(i, 7), ITEM: inp(valOf(nv)) }, { LIST: { list: L } }));
    }
    if (left.type === 'MemberExpression') {
      const L = this.listName(left.object);
      if (L && left.computed) {
        const i = this.ex(left.property, out), v = this.ex(right, out);
        let nv = v;
        if (op !== '=') {
          const mop = { '+=': 'operator_add', '-=': 'operator_subtract', '*=': 'operator_multiply', '/=': 'operator_divide', '%=': 'operator_mod' }[op];
          if (!mop) this.err(node, '不支援 ' + op);
          nv = math(mop, item(L, i), v);
        }
        return out.push(blk('data_replaceitemoflist', { INDEX: inp(i, 7), ITEM: inp(valOf(nv)) }, { LIST: { list: L } }));
      }
      if (L && !left.computed && left.property.name === 'length' && op === '=') return out.push(blk('data_deletealloflist', {}, { LIST: { list: L } }));
    }
    this.err(left, '不能指定給這個目標');
  }
  // 運算式：回傳運算元；需要先做的事（呼叫函式、展開 ?:）放進 pre
  ex(n, pre) {
    switch (n.type) {
      case 'Literal':
        if (typeof n.value === 'number') return N(n.value);
        if (typeof n.value === 'string') return S(n.value);
        if (typeof n.value === 'boolean') return N(n.value ? 1 : 0);
        if (n.value === null) return N(0);
        return this.err(n, '不支援的常數');
      case 'Identifier': { const r = this.resolve(n.name, n); if (r.t === 'c') this.err(n, n.name + ' 是陣列／物件常數，要用 [索引] 取值'); if (r.t === 'l') this.err(n, n.name + ' 是清單，要用 [索引] 取值'); return r }
      case 'TemplateLiteral': {
        let acc = null;
        n.quasis.forEach((q, i) => {
          const parts = [];
          if (q.value.cooked) parts.push(S(q.value.cooked));
          if (i < n.expressions.length) parts.push(this.ex(n.expressions[i], pre));
          for (const p of parts) acc = acc ? (isLit(acc) && isLit(p) ? S(String(acc.v) + p.v) : joinOp(acc, p)) : p;
        });
        return acc || S('');
      }
      case 'BinaryExpression': {
        const a = this.ex(n.left, pre), b = this.ex(n.right, pre), o = n.operator;
        if (o === '+') {
          if (a.t === 's' || b.t === 's') return isLit(a) && isLit(b) ? S(String(a.v) + b.v) : joinOp(a, b);
          if (a.t === 'n' && b.t === 'n') return N(a.v + b.v);
          if (b.t === 'n' && b.v === 0) return a;
          return math('operator_add', a, b);
        }
        const fold = a.t === 'n' && b.t === 'n';
        if (o === '-') return fold ? N(a.v - b.v) : math('operator_subtract', a, b);
        if (o === '*') return fold ? N(a.v * b.v) : math('operator_multiply', a, b);
        if (o === '/') return fold ? N(a.v / b.v) : math('operator_divide', a, b);
        if (o === '%') return fold ? N(((a.v % b.v) + b.v) % b.v) : math('operator_mod', a, b);
        if (o === '<') return cmp('operator_lt', a, b);
        if (o === '>') return cmp('operator_gt', a, b);
        if (o === '<=') return not(cmp('operator_gt', a, b));
        if (o === '>=') return not(cmp('operator_lt', a, b));
        if (o === '==' || o === '===') return cmp('operator_equals', a, b);
        if (o === '!=' || o === '!==') return not(cmp('operator_equals', a, b));
        return this.err(n, '不支援的運算子 ' + o);
      }
      case 'LogicalExpression': {
        const a = this.ex(n.left, pre);
        const rp = [], b = this.ex(n.right, rp);
        if (!rp.length) return n.operator === '&&' ? and(a, b) : or(a, b);
        // 右邊有副作用（呼叫函式）：照 JS 的短路順序展開
        const t = this.temp();
        pre.push(setVar(t, a.t === 'b' ? a : { t: 'b', b: boolOf(a) }));
        const body = [...rp, setVar(t, b.t === 'b' ? b : { t: 'b', b: boolOf(b) })];
        pre.push(n.operator === '&&' ? ifB(cmp('operator_equals', { t: 'v', name: t }, N(1)), body) : ifB(cmp('operator_equals', { t: 'v', name: t }, N(0)), body));
        return cmp('operator_equals', { t: 'v', name: t }, N(1));
      }
      case 'UnaryExpression': {
        const a = this.ex(n.argument, pre);
        if (n.operator === '!') return a.t === 'n' ? N(a.v ? 0 : 1) : not(a);
        if (n.operator === '-') return a.t === 'n' ? N(-a.v) : math('operator_subtract', N(0), a);
        if (n.operator === '+') return a.t === 'n' ? a : math('operator_add', N(0), a);
        return this.err(n, '不支援的運算子 ' + n.operator);
      }
      case 'ConditionalExpression': {
        const c = this.ex(n.test, pre);
        if (c.t === 'n') return this.ex(c.v ? n.consequent : n.alternate, pre);
        const t = this.temp(), A = [], B = [];
        const a = this.ex(n.consequent, A); A.push(setVar(t, a));
        const b = this.ex(n.alternate, B); B.push(setVar(t, b));
        pre.push(ifElseB(c, A, B));
        return { t: 'v', name: t };
      }
      case 'MemberExpression': {
        if (!n.computed) { const S = this.structOf(n.object); if (S) return item(this.structList(S, n.property.name), this.ex(n.object, pre)) }
        if (!n.computed && n.object.type === 'Identifier' && n.object.name === 'Math') {
          if (n.property.name === 'PI') return N(Math.PI);
          return this.err(n, '不支援 Math.' + n.property.name);
        }
        const L = this.listName(n.object);
        if (L) {
          if (n.computed) return item(L, this.ex(n.property, pre));
          if (n.property.name === 'length') return { t: 'r', b: blk('data_lengthoflist', {}, { LIST: { list: L } }) };
          return this.err(n, '清單不支援 .' + n.property.name);
        }
        // 陣列／物件常數：索引是常數就直接代入
        if (n.object.type === 'Identifier' || n.object.type === 'MemberExpression') {
          const base = this.constPath(n.object);
          if (base !== undefined) {
            const k = n.computed ? this.ex(n.property, pre) : S(n.property.name);
            if (isLit(k)) { const v = base[k.v]; if (typeof v === 'number') return N(v); if (typeof v === 'string') return S(v); if (v === undefined) return N(0); return this.err(n, '常數裡的這一項不是數字或字串') }
            return this.err(n, '陣列常數的索引要是常數（會變的請改用清單）');
          }
        }
        if (!n.computed && n.property.name === 'length') return { t: 'r', b: blk('operator_length', { STRING: inp(this.ex(n.object, pre)) }) };
        return this.err(n, '不支援的成員運算式');
      }
      case 'CallExpression': {
        const c = n.callee;
        if (c.type === 'MemberExpression' && !c.computed && c.object.type === 'Identifier' && c.object.name === 'Math') {
          const m = c.property.name, a = n.arguments.map((x) => this.ex(x, pre));
          if (['abs', 'floor', 'sqrt', 'sin', 'cos', 'tan'].includes(m)) {
            if (a[0].t === 'n') return N(Math[m](a[0].v));
            if (m === 'sin' || m === 'cos' || m === 'tan') return mathop(m, math('operator_multiply', a[0], N(180 / Math.PI)));
            return mathop(m, a[0]);
          }
          if (m === 'ceil') return a[0].t === 'n' ? N(Math.ceil(a[0].v)) : mathop('ceiling', a[0]);
          if (m === 'round') return a[0].t === 'n' ? N(Math.round(a[0].v)) : { t: 'r', b: blk('operator_round', { NUM: inp(a[0], 4) }) };
          if (m === 'random') return { t: 'r', b: blk('operator_random', { FROM: lit('0', 4), TO: lit('0.9999999999', 4) }) };
          if (m === 'min' || m === 'max') {
            if (a.every((x) => x.t === 'n')) return N(Math[m](...a.map((x) => x.v)));
            // 展開：t = 第一個；之後每個比較一次（每個參數只算一次）
            const t = this.temp();
            pre.push(setVar(t, a[0]));
            for (const x of a.slice(1)) {
              let y = x;
              if (!isLit(x) && x.t !== 'v' && x.t !== 'a') { const u = this.temp(); pre.push(setVar(u, x)); y = { t: 'v', name: u } }
              pre.push(ifB(cmp(m === 'min' ? 'operator_lt' : 'operator_gt', y, { t: 'v', name: t }), [setVar(t, y)]));
            }
            return { t: 'v', name: t };
          }
          return this.err(n, '不支援 Math.' + m);
        }
        if (c.type === 'MemberExpression' && !c.computed) {
          const L = this.listName(c.object), m = c.property.name;
          if (L) {
            const a = n.arguments.map((x) => this.ex(x, pre));
            if (m === 'indexOf') return { t: 'r', b: blk('data_itemnumoflist', { ITEM: inp(a[0]) }, { LIST: { list: L } }) };
            if (m === 'includes') return { t: 'b', b: blk('data_listcontainsitem', { ITEM: inp(a[0]) }, { LIST: { list: L } }) };
            return this.err(n, '清單不支援 .' + m + '()');
          }
        }
        if (c.type === 'Identifier') {
          if (this.T.funcs.has(c.name)) {
            pre.push(this.call(c.name, n, pre));
            const t = this.temp(); pre.push(setVar(t, { t: 'v', name: this.retVar() }));
            return { t: 'v', name: t };
          }
          if (c.name === 'join') { const a = n.arguments.map((x) => this.ex(x, pre)); return a.reduce((x, y) => (isLit(x) && isLit(y) ? S(String(x.v) + y.v) : joinOp(x, y))) }
          if (EXPR[c.name]) { const a = n.arguments.map((x) => this.ex(x, pre)); return EXPR[c.name](a, this) }
        }
        return this.err(n, '不支援的呼叫');
      }
      default: return this.err(n, '不支援的運算式：' + n.type);
    }
  }
  constPath(n) {
    if (n.type === 'Identifier') { const T = this.T, G = this.P.stage; const v = T.consts.has(n.name) ? T.consts.get(n.name) : G.consts.has(n.name) && !this.locals.has(n.name) && !this.params.has(n.name) ? G.consts.get(n.name) : undefined; return v && typeof v === 'object' ? v : undefined }
    if (n.type === 'MemberExpression') { const b = this.constPath(n.object); if (b === undefined) return undefined; const k = n.computed ? (n.property.type === 'Literal' ? n.property.value : undefined) : n.property.name; if (k === undefined) return undefined; const v = b[k]; return v && typeof v === 'object' ? v : undefined }
    return undefined;
  }
}

// ---- 序列化成 project.json 的 blocks
function serialize(P, T) {
  const out = {};
  const G = P.stage;
  const varRef = (name) => { const v = T.vars.get(name) || G.vars.get(name); if (!v) throw new SJSError(`${T.name}：找不到變數 ${name}`); return [name, v.id] };
  const listRef = (name) => { const v = T.lists.get(name) || G.lists.get(name); if (!v) throw new SJSError(`${T.name}：找不到清單 ${name}`); return [name, v.id] };
  const emit = (b, parent) => {
    const id = nid();
    if (b.op === '$call') {
      const f = b.fn;
      const e = out[id] = { opcode: 'procedures_call', next: null, parent: parent || null, inputs: {}, fields: {}, shadow: false, topLevel: false,
        mutation: { tagName: 'mutation', children: [], proccode: proccode(f), argumentids: JSON.stringify(f.argIds), warp: String(f.warp) } };
      for (const [k, v] of Object.entries(b.ins)) e.inputs[k] = input(v, id);
      return id;
    }
    const e = out[id] = { opcode: b.op, next: null, parent: parent || null, inputs: {}, fields: {}, shadow: !!b.shadow, topLevel: false };
    if (b.mutation) e.mutation = b.mutation;
    for (const [k, f] of Object.entries(b.fields || {})) {
      if (f && f.variable) e.fields[k] = varRef(f.variable);
      else if (f && f.list) e.fields[k] = listRef(f.list);
      else if (f && f.bcast) { P.bcast.add(f.bcast); e.fields[k] = [f.bcast, bcastId(f.bcast)] }
      else e.fields[k] = [f[0], null];
    }
    for (const [k, v] of Object.entries(b.inputs || {})) { const r = input(v, id); if (r) e.inputs[k] = r }
    return id;
  };
  const input = (v, id) => {
    if (v.k === 'lit') return [1, [v.p, v.v]];
    if (v.k === 'rep') return [3, emit(v.b, id), [v.p, v.p === 10 ? '' : '0']];
    if (v.k === 'var') return [3, [12, ...varRef(v.name)], [v.p, v.p === 10 ? '' : '0']];
    if (v.k === 'bool') return v.b ? [2, emit(v.b, id)] : null;
    if (v.k === 'stack') { const f = emitStack(v.arr, id); return f ? [2, f] : null }
    if (v.k === 'bcast') { P.bcast.add(v.name); return [1, [11, v.name, bcastId(v.name)]] }
    if (v.k === 'color') return [1, [9, v.c]];
    if (v.k === 'menu') {
      const sh = emit({ op: v.op, fields: { [v.field]: [v.v] }, shadow: true }, id);
      if (v.over) { const o = input(v.over, id); if (o[0] === 1) return [1, sh]; return [3, o[1], sh] }
      return [1, sh];
    }
    throw new SJSError('不認得的輸入 ' + v.k);
  };
  const emitStack = (arr, parent) => {
    let first = null, prev = null;
    for (const b of arr.flat(Infinity)) {
      if (!b) continue;
      const id = emit(b, prev || parent);
      if (prev) out[prev].next = id; else first = id;
      prev = id;
    }
    return first;
  };
  let y = 0;
  T.scripts.forEach((s, i) => {
    let first;
    if (s[0].op === '$define') {
      const f = s[0].fn, did = nid(), pid = nid();
      out[did] = { opcode: 'procedures_definition', next: null, parent: null, inputs: { custom_block: [1, pid] }, fields: {}, shadow: false, topLevel: true };
      const pin = {};
      f.params.forEach((p, j) => { const rid = nid(); out[rid] = { opcode: 'argument_reporter_string_number', next: null, parent: pid, inputs: {}, fields: { VALUE: [p, null] }, shadow: true, topLevel: false }; pin[f.argIds[j]] = [1, rid] });
      out[pid] = { opcode: 'procedures_prototype', next: null, parent: did, inputs: pin, fields: {}, shadow: true, topLevel: false,
        mutation: { tagName: 'mutation', children: [], proccode: proccode(f), argumentids: JSON.stringify(f.argIds), argumentnames: JSON.stringify(f.params), argumentdefaults: JSON.stringify(f.params.map(() => '')), warp: String(f.warp) } };
      const nx = emitStack(s.slice(1), did);
      out[did].next = nx;
      first = did;
    } else { first = emitStack(s, null); out[first].topLevel = true }
    out[first].x = (i % 4) * 900; out[first].y = Math.floor(i / 4) * 1200; y++;
  });
  return out;
}
const BC = new Map();
const bcastId = (n) => { if (!BC.has(n)) BC.set(n, nid()); return BC.get(n) };
const proccode = (f) => [f.name.replace(/\$\w+$/, ''), ...f.params.map(() => '%s')].join(' ');

// 產生 targets（不含造型、音效；由呼叫端補上）
function build(P) {
  P.compile();
  const ts = [];
  for (const T of [P.stage, ...P.sprites.values()]) {
    const blocks = serialize(P, T);
    const variables = Object.fromEntries([...T.vars].map(([n, v]) => [v.id, [n, v.init]]));
    const lists = Object.fromEntries([...T.lists].map(([n, v]) => [v.id, [n, v.items]]));
    ts.push({ name: T.name, isStage: T.isStage, blocks, variables, lists });
  }
  const broadcasts = Object.fromEntries([...P.bcast].map((n) => [bcastId(n), n]));
  ts[0].broadcasts = broadcasts;
  return ts;
}

module.exports = { Program, build, SJSError };
