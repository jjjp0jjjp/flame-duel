// 產生 Scratch 3 版（.sb3）的「烈焰對決」：node tools/sb3.mjs → scratch/flame-duel.sb3
// Scratch 只能執行自己的積木，所以這是簡化移植：烈（P1）對鋼（電腦或 P2），拳、腳、必殺（飛行道具）、跳躍、
// 按後防禦、氣、三戰兩勝、60 秒計時，以及「連段奧義」（拳→腳→拳 依序打中就發動）。
// 美術（SVG）、音效（WAV）與所有積木都由這支程式產生；不需要任何套件。
import { createHash } from 'node:crypto';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'scratch', 'flame-duel.sb3');
const md5 = (b) => createHash('md5').update(b).digest('hex');
const GROUND = -110;

// ---------------- 美術 ----------------
const P1C = { skin: '#f0c09a', top: '#e8473b', dk: '#9c2219', pants: '#2b2d42', hair: '#ff6a3d', band: '#ffffff', glove: '#b02a22', shoe: '#f4f4f4', glow: '#ff8a2a' };
const P2C = { skin: '#d9a37a', top: '#3c6fd1', dk: '#223f80', pants: '#1d2a44', hair: '#2b2b35', band: '#8892a6', glove: '#7e8aa3', shoe: '#2a3350', glow: '#7fd6ff' };
const OUTL = '#0c0c1c';
// 姿勢：每個關節的座標（畫布 120×140，腳底在 y=135、身體中心 x=60，面向右）
const POSE = {
  idle: { hip: [58, 86], sh: [60, 56], head: [63, 36], fk: [70, 110], ff: [76, 135], bk: [50, 110], bf: [44, 135], fe: [78, 66], fh: [86, 54], be: [70, 70], bh: [78, 60] },
  walk1: { hip: [58, 86], sh: [61, 56], head: [64, 36], fk: [72, 108], ff: [84, 133], bk: [50, 110], bf: [38, 133], fe: [78, 66], fh: [86, 54], be: [70, 70], bh: [78, 60] },
  walk2: { hip: [58, 86], sh: [61, 56], head: [64, 36], fk: [64, 110], ff: [62, 135], bk: [56, 110], bf: [56, 135], fe: [78, 66], fh: [86, 54], be: [70, 70], bh: [78, 60] },
  jump: { hip: [58, 82], sh: [60, 52], head: [63, 32], fk: [74, 96], ff: [68, 116], bk: [48, 100], bf: [44, 120], fe: [76, 58], fh: [84, 44], be: [48, 62], bh: [40, 50] },
  punch: { hip: [56, 86], sh: [62, 56], head: [66, 37], fk: [72, 110], ff: [82, 135], bk: [46, 110], bf: [36, 135], fe: [88, 56], fh: [112, 54], be: [66, 70], bh: [74, 62] },
  kick: { hip: [54, 84], sh: [52, 54], head: [52, 34], fk: [82, 80], ff: [112, 76], bk: [52, 110], bf: [50, 135], fe: [44, 64], fh: [36, 54], be: [62, 68], bh: [70, 58] },
  special: { hip: [56, 86], sh: [60, 56], head: [62, 37], fk: [72, 110], ff: [82, 135], bk: [46, 110], bf: [36, 135], fe: [84, 60], fh: [104, 60], be: [82, 66], bh: [102, 66] },
  hit: { hip: [60, 86], sh: [52, 58], head: [46, 40], fk: [70, 110], ff: [74, 135], bk: [54, 110], bf: [48, 135], fe: [42, 72], fh: [34, 82], be: [60, 74], bh: [66, 84] },
  block: { hip: [56, 88], sh: [58, 58], head: [60, 40], fk: [68, 112], ff: [72, 135], bk: [48, 112], bf: [42, 135], fe: [74, 62], fh: [76, 42], be: [70, 66], bh: [72, 46] },
  win: { hip: [58, 86], sh: [60, 56], head: [62, 36], fk: [68, 110], ff: [72, 135], bk: [50, 110], bf: [44, 135], fe: [68, 40], fh: [72, 18], be: [70, 70], bh: [78, 62] },
};
const line = (a, b, w, c) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${OUTL}" stroke-width="${w + 4}" stroke-linecap="round"/><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const circ = (p, r, c) => `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${c}" stroke="${OUTL}" stroke-width="2.5"/>`;
function fighterSVG(C, name, steel) {
  const P = POSE[name === 'ko' ? 'hit' : name];
  const h = P.head, hair = steel
    ? `<path d="M${h[0] - 14} ${h[1] - 2} Q${h[0] - 13} ${h[1] - 17} ${h[0] + 2} ${h[1] - 17} Q${h[0] + 15} ${h[1] - 15} ${h[0] + 14} ${h[1] - 3} L${h[0] + 8} ${h[1] - 9} L${h[0] - 9} ${h[1] - 9} Z" fill="${C.hair}" stroke="${OUTL}" stroke-width="2"/>`
    : `<path d="M${h[0] - 13} ${h[1] + 2} L${h[0] - 24} ${h[1] - 8} L${h[0] - 13} ${h[1] - 10} L${h[0] - 22} ${h[1] - 24} L${h[0] - 6} ${h[1] - 17} L${h[0] - 4} ${h[1] - 32} L${h[0] + 4} ${h[1] - 18} L${h[0] + 15} ${h[1] - 28} L${h[0] + 13} ${h[1] - 13} L${h[0] + 16} ${h[1] - 6} L${h[0] + 6} ${h[1] - 11} L${h[0] - 8} ${h[1] - 9} Z" fill="${C.hair}" stroke="${OUTL}" stroke-width="2"/>`;
  const glow = name === 'special' ? `<circle cx="${P.fh[0] + 6}" cy="${P.fh[1] + 2}" r="13" fill="${C.glow}" opacity=".55"/><circle cx="${P.fh[0] + 6}" cy="${P.fh[1] + 2}" r="7" fill="#fff6c0"/>` : '';
  const eye = name === 'ko' ? `<path d="M${h[0] + 4} ${h[1] - 4} l5 5 m0 -5 l-5 5" stroke="#111" stroke-width="2"/>` : `<ellipse cx="${h[0] + 7}" cy="${h[1] - 1}" rx="2.6" ry="3.4" fill="#111"/>`;
  const body = [
    line(P.hip, P.bk, 11, C.pants), line(P.bk, P.bf, 10, C.pants), `<ellipse cx="${P.bf[0] + 3}" cy="${P.bf[1] - 2}" rx="9" ry="5" fill="${C.shoe}" stroke="${OUTL}" stroke-width="2"/>`,
    line(P.sh, P.be, 8, C.top), line(P.be, P.bh, 7, C.skin), circ(P.bh, 6, C.glove),
    `<path d="M${P.sh[0] - 13} ${P.sh[1] - 4} L${P.sh[0] + 12} ${P.sh[1] - 4} L${P.hip[0] + 11} ${P.hip[1]} L${P.hip[0] - 11} ${P.hip[1]} Z" fill="${C.top}" stroke="${OUTL}" stroke-width="2.5" stroke-linejoin="round"/>`,
    `<line x1="${P.hip[0] - 11}" y1="${P.hip[1] - 4}" x2="${P.hip[0] + 11}" y2="${P.hip[1] - 4}" stroke="${C.dk}" stroke-width="5"/>`,
    line(P.hip, P.fk, 11, C.pants), line(P.fk, P.ff, 10, C.pants), `<ellipse cx="${P.ff[0] + 3}" cy="${P.ff[1] - 2}" rx="9" ry="5" fill="${C.shoe}" stroke="${OUTL}" stroke-width="2"/>`,
    circ(h, 14, C.skin), hair, `<rect x="${h[0] - 14}" y="${h[1] - 9}" width="28" height="5" fill="${C.band}" stroke="${OUTL}" stroke-width="1.5"/>`, eye,
    line(P.sh, P.fe, 8, C.top), line(P.fe, P.fh, 7, C.skin), circ(P.fh, 7, C.glove), glow,
  ].join('');
  const g = name === 'ko' ? `<g transform="translate(48 -9) rotate(-82 60 135)">${body}</g>` : body;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="150" viewBox="-10 -5 140 150">${g}</svg>`;
}
const FIGHTER_COSTUMES = ['idle', 'walk1', 'walk2', 'jump', 'punch', 'kick', 'special', 'hit', 'block', 'ko', 'win'];
const BACKDROP = (() => {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14102e"/><stop offset=".7" stop-color="#3a1f4f"/><stop offset="1" stop-color="#6b2f4f"/></linearGradient></defs>`;
  s += `<rect width="480" height="360" fill="url(#g)"/><circle cx="400" cy="70" r="30" fill="#f6efc6"/><circle cx="412" cy="62" r="28" fill="#2a1a40" opacity=".25"/>`;
  const bld = [[0, 150, 60], [55, 120, 50], [100, 170, 70], [165, 110, 45], [205, 140, 60], [260, 100, 55], [310, 160, 70], [375, 130, 50], [420, 150, 60]];
  for (const [x, h, w] of bld) {
    s += `<rect x="${x}" y="${290 - h}" width="${w}" height="${h}" fill="#1c1535"/>`;
    for (let yy = 300 - h; yy < 280; yy += 18) for (let xx = x + 8; xx < x + w - 8; xx += 14) if ((xx * 7 + yy * 3) % 5 < 3) s += `<rect x="${xx}" y="${yy}" width="6" height="8" fill="#ffd96b" opacity=".8"/>`;
  }
  s += `<rect y="290" width="480" height="70" fill="#2a1d3a"/><rect y="288" width="480" height="4" fill="#ff5fa2"/>`;
  for (let i = -6; i <= 6; i++) s += `<line x1="${240 + i * 40}" y1="292" x2="${240 + i * 110}" y2="360" stroke="#5a3a6a" stroke-width="1.5"/>`;
  return s + '</svg>';
})();
const FIREBALL = (c1, c2) => `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40" viewBox="0 0 60 40"><ellipse cx="22" cy="20" rx="22" ry="12" fill="${c1}" opacity=".45"/><circle cx="38" cy="20" r="14" fill="${c1}"/><circle cx="40" cy="20" r="8" fill="${c2}"/></svg>`;
const SPARK = `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><path d="M30 2 L36 22 L58 16 L40 30 L58 44 L36 38 L30 58 L24 38 L2 44 L20 30 L2 16 L24 22 Z" fill="#fff6a8" stroke="#ff8a1a" stroke-width="3"/></svg>`;
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const TEXT = (lines, sub, w = 440, h = 120) => {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="0" y="${h / 2 - 40}" width="${w}" height="80" fill="#000" opacity=".55"/><rect x="0" y="${h / 2 - 40}" width="${w}" height="3" fill="#ffd21a"/><rect x="0" y="${h / 2 + 37}" width="${w}" height="3" fill="#ffd21a"/>`;
  s += `<text x="${w / 2}" y="${h / 2 + (sub ? 6 : 16)}" font-family="Sans Serif" font-size="${sub ? 40 : 52}" font-weight="900" font-style="italic" text-anchor="middle" fill="#ffd21a" stroke="#3a1000" stroke-width="3" paint-order="stroke">${esc(lines)}</text>`;
  if (sub) s += `<text x="${w / 2}" y="${h / 2 + 30}" font-family="Sans Serif" font-size="16" font-weight="700" text-anchor="middle" fill="#ffffff">${esc(sub)}</text>`;
  return s + '</svg>';
};
const TITLE = (() => {
  const L = ['按 1：單人（對電腦）　按 2：雙人對戰', 'P1 烈：A D 移動　W 跳　J 拳　K 腳　L 必殺（30 氣）', 'P2 鋼：← → 移動　↑ 跳　1 拳　2 腳　3 必殺', '按住「後」防禦　拳 → 腳 → 拳 依序打中：連段奧義！'];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="300" viewBox="0 0 460 300"><rect width="460" height="300" rx="10" fill="#07070f" opacity=".82"/><rect x="4" y="4" width="452" height="292" rx="8" fill="none" stroke="#ffd21a" stroke-width="3"/>`;
  s += `<text x="230" y="92" font-family="Sans Serif" font-size="68" font-weight="900" font-style="italic" text-anchor="middle" fill="#ff8a1a" stroke="#3a1000" stroke-width="4" paint-order="stroke">烈焰對決</text><text x="230" y="120" font-family="Sans Serif" font-size="15" text-anchor="middle" fill="#ffd27a">FLAME DUEL ・ Scratch 版</text>`;
  L.forEach((t, i) => { s += `<text x="230" y="${160 + i * 30}" font-family="Sans Serif" font-size="${i ? 14 : 18}" font-weight="${i ? 400 : 900}" text-anchor="middle" fill="${i ? '#ffffff' : '#ffe14d'}">${esc(t)}</text>` });
  return s + '</svg>';
})();
const NAMEPLATE = (p2) => `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="24" viewBox="0 0 460 24"><text x="6" y="18" font-family="Sans Serif" font-size="17" font-weight="900" font-style="italic" fill="#ffffff" stroke="#000" stroke-width="3" paint-order="stroke">P1 烈</text><text x="454" y="18" font-family="Sans Serif" font-size="17" font-weight="900" font-style="italic" text-anchor="end" fill="#ffffff" stroke="#000" stroke-width="3" paint-order="stroke">${p2} 鋼</text></svg>`;

// ---------------- 音效（單聲道 22050 Hz，16 位元）----------------
function wav(fn, sec) {
  const rate = 22050, n = Math.floor(rate * sec), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
  for (let i = 0; i < n; i++) { const t = i / rate, v = Math.max(-1, Math.min(1, fn(t, t / sec, rnd))); b.writeInt16LE(Math.round(v * 30000), 44 + i * 2) }
  return { data: b, rate, sampleCount: n };
}
const SOUNDS = {
  hit: wav((t, p, r) => (r() * .7 + Math.sin(t * 2 * Math.PI * 140) * .5) * (1 - p) ** 2, .14),
  swing: wav((t, p, r) => r() * .35 * Math.sin(Math.PI * p), .1),
  block: wav((t, p) => Math.sin(t * 2 * Math.PI * 900) * .5 * (1 - p) ** 3, .08),
  fire: wav((t, p) => Math.sin(t * 2 * Math.PI * (220 + 500 * p)) * .45 * (1 - p), .3),
  ko: wav((t, p, r) => (Math.sin(t * 2 * Math.PI * (160 - 90 * p)) * .6 + r() * .25) * (1 - p), .7),
  ougi: wav((t, p) => [392, 523, 659, 784].reduce((s, f, i) => s + (p > i * .18 ? Math.sin(t * 2 * Math.PI * f) * .2 : 0), 0) * (1 - p * .6), .8),
  fight: wav((t, p) => (Math.sin(t * 2 * Math.PI * 523) * .3 + Math.sin(t * 2 * Math.PI * 784) * .25) * (1 - p), .4),
};

// ---------------- 積木：小型描述語言 ----------------
// 輸入值：數字或字串常數、V('變數')、報告積木（物件）。布林與堆疊另外標註。
const V = (name) => ({ $var: name });
const isBlk = (x) => x && typeof x === 'object' && x.op;
const num = (x, prim = 4) => ({ kind: 'val', prim, x });
const txt = (x) => ({ kind: 'val', prim: 10, x });
const bool = (b) => ({ kind: 'bool', b });
const stack = (arr) => ({ kind: 'stack', arr });
const menu = (op, field, value, prim) => ({ kind: 'menu', op, field, value, prim });
const blk = (op, inputs = {}, fields = {}, extra = {}) => Object.assign({ op, inputs, fields }, extra);
// 事件
const whenFlag = () => blk('event_whenflagclicked');
const whenGet = (m) => blk('event_whenbroadcastreceived', {}, { BROADCAST_OPTION: { bcast: m } });
const whenClone = () => blk('control_start_as_clone');
const send = (m) => blk('event_broadcast', { BROADCAST_INPUT: { kind: 'bcast', name: m } });
const sendWait = (m) => blk('event_broadcastandwait', { BROADCAST_INPUT: { kind: 'bcast', name: m } });
// 控制
const forever = (...a) => blk('control_forever', { SUBSTACK: stack(a) });
const IF = (c, ...a) => blk('control_if', { CONDITION: bool(c), SUBSTACK: stack(a) });
const IFELSE = (c, a, b) => blk('control_if_else', { CONDITION: bool(c), SUBSTACK: stack(a), SUBSTACK2: stack(b) });
const until = (c, ...a) => blk('control_repeat_until', { CONDITION: bool(c), SUBSTACK: stack(a) });
const repeat = (n, ...a) => blk('control_repeat', { TIMES: num(n, 6), SUBSTACK: stack(a) });
const wait = (s) => blk('control_wait', { DURATION: num(s, 5) });
const waitUntil = (c) => blk('control_wait_until', { CONDITION: bool(c) });
const cloneOf = (who) => blk('control_create_clone_of', { CLONE_OPTION: menu('control_create_clone_of_menu', 'CLONE_OPTION', who) });
const delClone = () => blk('control_delete_this_clone');
// 資料
const set = (v, x) => blk('data_setvariableto', { VALUE: txt(x) }, { VARIABLE: { variable: v } });
const chg = (v, x) => blk('data_changevariableby', { VALUE: num(x) }, { VARIABLE: { variable: v } });
// 運算
const op2 = (op, a, b, k1 = 'NUM1', k2 = 'NUM2') => blk(op, { [k1]: num(a), [k2]: num(b) });
const add = (a, b) => op2('operator_add', a, b), sub = (a, b) => op2('operator_subtract', a, b), mul = (a, b) => op2('operator_multiply', a, b);
const rnd = (a, b) => blk('operator_random', { FROM: num(a), TO: num(b) });
const abs = (x) => blk('operator_mathop', { NUM: num(x) }, { OPERATOR: ['abs'] });
const cmp = (op) => (a, b) => blk(op, { OPERAND1: txt(a), OPERAND2: txt(b) });
const gt = cmp('operator_gt'), lt = cmp('operator_lt'), eq = cmp('operator_equals');
const and = (a, b) => blk('operator_and', { OPERAND1: bool(a), OPERAND2: bool(b) });
const or = (a, b) => blk('operator_or', { OPERAND1: bool(a), OPERAND2: bool(b) });
const not = (a) => blk('operator_not', { OPERAND: bool(a) });
const join = (a, b) => blk('operator_join', { STRING1: txt(a), STRING2: txt(b) });
const ALL = (...c) => c.reduce((x, y) => and(x, y)), ANY = (...c) => c.reduce((x, y) => or(x, y));
// 感測
const key = (k) => blk('sensing_keypressed', { KEY_OPTION: menu('sensing_keyoptions', 'KEY_OPTION', k) });
const xOf = (s) => blk('sensing_of', { OBJECT: menu('sensing_of_object_menu', 'OBJECT', s) }, { PROPERTY: ['x position'] });
const yOf = (s) => blk('sensing_of', { OBJECT: menu('sensing_of_object_menu', 'OBJECT', s) }, { PROPERTY: ['y position'] });
const timer = () => blk('sensing_timer'), resetTimer = () => blk('sensing_resettimer');
// 動作與外觀
const X = () => blk('motion_xposition'), Y = () => blk('motion_yposition');
const gotoXY = (x, y) => blk('motion_gotoxy', { X: num(x), Y: num(y) });
const setX = (x) => blk('motion_setx', { X: num(x) }), setY = (y) => blk('motion_sety', { Y: num(y) });
const dX = (d) => blk('motion_changexby', { DX: num(d) }), dY = (d) => blk('motion_changeyby', { DY: num(d) });
const face = (d) => blk('motion_pointindirection', { DIRECTION: num(d, 8) });
const rotStyle = (s) => blk('motion_setrotationstyle', {}, { STYLE: [s] });
const costume = (c) => blk('looks_switchcostumeto', { COSTUME: menu('looks_costume', 'COSTUME', c) });
const show = () => blk('looks_show'), hide = () => blk('looks_hide');
const front = () => blk('looks_gotofrontback', {}, { FRONT_BACK: ['front'] });
const size = (n) => blk('looks_setsizeto', { SIZE: num(n) }), dSize = (n) => blk('looks_changesizeby', { CHANGE: num(n) });
const effect = (e, n) => blk('looks_seteffectto', { VALUE: num(n) }, { EFFECT: [e] }), dEffect = (e, n) => blk('looks_changeeffectby', { CHANGE: num(n) }, { EFFECT: [e] });
const clearFx = () => blk('looks_cleargraphiceffects');
const play = (s) => blk('sound_play', { SOUND_MENU: menu('sound_sounds_menu', 'SOUND_MENU', s) });
// 畫筆
const penClear = () => blk('pen_clear'), penDown = () => blk('pen_penDown'), penUp = () => blk('pen_penUp');
const penColor = (c) => blk('pen_setPenColorToColor', { COLOR: { kind: 'color', c } }), penSize = (n) => blk('pen_setPenSizeTo', { SIZE: num(n) });
const bar = (x0, y, len, w, c) => [penSize(w), penColor(c), gotoXY(x0, y), penDown(), gotoXY(add(x0, len), y), penUp()];

// ---------------- 角色、變數、廣播 ----------------
const GLOBALS = ['狀態', '模式', '回合', '時間', '勝者', '訊息', 'P1體力', 'P2體力', 'P1氣', 'P2氣', 'P1勝', 'P2勝',
  'P1攻', 'P1攻距', 'P1攻號', 'P1攻種', 'P1中號', 'P2攻', 'P2攻距', 'P2攻號', 'P2攻種', 'P2中號', 'P1彈傷', 'P2彈傷', '彈主', '彈x', '彈y', '彈向', '火花x', '火花y', '奧義者'];
const FLOCALS = ['vy', '態', '招', 't', '硬直', '向', '已中', '左', '右', '上', '拳', '腳', '彈', '路', '路時', '路記', '奧用', '思', '距', '傷', '受直'];

// 招式資料：[起手, 持續, 全長, 傷害, 距離]
const MOVES = { 1: { p: [3, 3, 12, 6, 78], k: [6, 4, 18, 9, 92], s: [8, 1, 22, 10, 0] }, 2: { p: [4, 3, 13, 7, 76], k: [7, 4, 19, 10, 90], s: [9, 1, 24, 11, 0] } };
const OUGI = { 1: 'OUGI1', 2: 'OUGI2' };

// 一位格鬥者的全部腳本（me＝1 是烈、2 是鋼）
function fighterScripts(me) {
  const o = me === 1 ? 2 : 1, M = `P${me}`, O = `P${o}`, oName = me === 1 ? '鋼' : '烈', startX = me === 1 ? -120 : 120;
  const mv = MOVES[me], OX = xOf(oName), OY = yOf(oName);
  const onGround = lt(Y(), GROUND + 1);
  // 招式表查詢：依「招」回傳欄位 i
  const mvv = (i) => IFELSE(eq(V('招'), 1), [set('傷', mv.p[i])], [IFELSE(eq(V('招'), 2), [set('傷', mv.k[i])], [set('傷', mv.s[i])])]);
  const startMove = (n) => [set('態', 'atk'), set('招', n), set('t', 0), chg(`${M}攻號`, 1), set(`${M}攻`, 0), play('swing')];
  const holdBack = ANY(and(eq(V('向'), 1), eq(V('左'), 'true')), and(eq(V('向'), -1), eq(V('右'), 'true')));
  // 受到傷害（dmg＝傷害、stun＝硬直幀數）：按著後方、站在地上、沒在出招就防禦，只受 20%
  const takeHit = (dmg, stun) => [
    IFELSE(ALL(holdBack, onGround, ANY(eq(V('態'), 'idle'), eq(V('態'), 'block'))),
      [chg(`${M}體力`, mul(dmg, -0.2)), set('態', 'block'), set('硬直', 8), costume('block'), play('block')],
      [chg(`${M}體力`, mul(dmg, -1)), set('態', 'hit'), set('硬直', stun), costume('hit'), play('hit'), set('vy', 0), set('路', 0),
        IFELSE(gt(X(), OX), [dX(10)], [dX(-10)]), chg(`${O}氣`, 7), chg(`${M}氣`, 3), set('火花x', X()), set('火花y', add(Y(), 70)), send('火花')]),
  ];
  // 電腦（只有鋼、而且模式 1）：每 5 幀想一次，決定按哪些鍵
  const ai = [
    chg('思', -1),
    IF(lt(V('思'), 1), set('思', 5), set('左', 'false'), set('右', 'false'), set('上', 'false'), set('拳', 'false'), set('腳', 'false'), set('彈', 'false'),
      set('距', abs(sub(OX, X()))), set('傷', rnd(1, 100)),
      IFELSE(gt(V('距'), 140),
        [IFELSE(lt(OX, X()), [set('左', 'true')], [set('右', 'true')]), IF(and(lt(V('傷'), 12), gt(V(`${M}氣`), 29)), set('彈', 'true'))],
        [IFELSE(and(gt(V(`${O}攻`), 0), lt(V('傷'), 55)), [IFELSE(lt(OX, X()), [set('右', 'true')], [set('左', 'true')])],
          [IFELSE(lt(V('傷'), 34), [set('拳', 'true')], [IFELSE(lt(V('傷'), 52), [set('腳', 'true')], [IFELSE(lt(V('傷'), 58), [set('上', 'true')], [IF(gt(V('傷'), 88), IFELSE(lt(OX, X()), [set('右', 'true')], [set('左', 'true')]))])])])])])),
  ];
  const keys = me === 1 ? ['a', 'd', 'w', 'j', 'k', 'l'] : ['left arrow', 'right arrow', 'up arrow', '1', '2', '3'];
  const human = [set('左', key(keys[0])), set('右', key(keys[1])), set('上', key(keys[2])), set('拳', key(keys[3])), set('腳', key(keys[4])), set('彈', key(keys[5]))];
  const input = me === 2 ? [IFELSE(eq(V('模式'), 1), ai, human)] : human;

  const tick = [
    ...input,
    // 被近身攻擊打中
    IF(ALL(gt(V(`${O}攻`), 0), not(eq(V(`${O}攻號`), V('已中'))), not(eq(V('態'), 'ko')), lt(abs(sub(OX, X())), V(`${O}攻距`)), lt(abs(sub(OY, Y())), 70)),
      set('已中', V(`${O}攻號`)), set(`${O}中號`, V(`${O}攻號`)), IFELSE(eq(V(`${O}攻種`), 2), [set('受直', 18)], [set('受直', 14)]), ...takeHit(V(`${O}攻`), V('受直'))),
    // 被飛行道具打中
    IF(and(gt(V(`${O}彈傷`), 0), not(eq(V('態'), 'ko'))), ...takeHit(V(`${O}彈傷`), 16), set(`${O}彈傷`, 0)),
    // 狀態機
    IFELSE(eq(V('態'), 'ko'), [costume('ko'), IF(lt(X(), -150), setX(-150)), IF(gt(X(), 150), setX(150))], [
      IFELSE(ANY(eq(V('態'), 'hit'), eq(V('態'), 'block')), [chg('硬直', -1), IF(lt(V('硬直'), 1), set('態', 'idle'))], [
        IFELSE(eq(V('態'), 'atk'), [
          chg('t', 1),
          IFELSE(eq(V('招'), 1), [costume('punch')], [IFELSE(eq(V('招'), 2), [costume('kick')], [costume('special')])]),
          mvv(0),
          IF(and(eq(V('招'), 3), eq(V('t'), V('傷'))), set('彈主', me), set('彈x', add(X(), mul(V('向'), 44))), set('彈y', add(Y(), 62)), set('彈向', V('向')), cloneOf('火球'), play('fire')),
          set(`${M}攻`, 0),
          IF(and(not(eq(V('招'), 3)), not(lt(V('t'), V('傷')))), set('距', V('傷')), mvv(1),
            IF(lt(V('t'), add(V('距'), V('傷'))), mvv(3), set(`${M}攻`, V('傷')), mvv(4), set(`${M}攻距`, V('傷')), set(`${M}攻種`, V('招')))),
          mvv(2), IF(not(lt(V('t'), V('傷'))), set('態', 'idle'), set(`${M}攻`, 0)),
          // 打中確認 → 連段奧義路線：拳 → 腳 → 拳
          IF(and(eq(V(`${M}中號`), V(`${M}攻號`)), not(eq(V('路記'), V(`${M}攻號`)))), set('路記', V(`${M}攻號`)),
            IFELSE(ANY(and(eq(V('路'), 0), eq(V('招'), 1)), and(eq(V('路'), 1), eq(V('招'), 2)), and(eq(V('路'), 2), eq(V('招'), 1))),
              [chg('路', 1), set('路時', 45)], [IFELSE(eq(V('招'), 1), [set('路', 1), set('路時', 45)], [set('路', 0)])]),
            IF(and(eq(V('路'), 3), eq(V('奧用'), 0)), set('奧用', 1), set('路', 0), chg(`${O}體力`, -20), chg(`${M}氣`, 20), set('奧義者', me),
              set('火花x', OX), set('火花y', add(OY, 70)), send('火花'), send('奧義'))),
        ], [
          // 可以行動：出招或移動
          IFELSE(eq(V('拳'), 'true'), startMove(1), [IFELSE(eq(V('腳'), 'true'), startMove(2), [
            IFELSE(and(eq(V('彈'), 'true'), gt(V(`${M}氣`), 29)), [chg(`${M}氣`, -30), ...startMove(3)], [
              set('態', 'idle'),
              IF(eq(V('左'), 'true'), dX(-5)), IF(eq(V('右'), 'true'), dX(5)),
              IF(and(eq(V('上'), 'true'), onGround), set('vy', 13)),
              IFELSE(not(onGround), [costume('jump')], [IFELSE(ANY(eq(V('左'), 'true'), eq(V('右'), 'true')),
                [IFELSE(gt(V('t'), 4), [costume('walk1')], [costume('walk2')]), chg('t', 1), IF(gt(V('t'), 8), set('t', 0))],
                [IFELSE(and(holdBack, gt(V(`${O}攻`), 0)), [costume('block')], [costume('idle')])])]),
            ])])]),
        ]),
      ]),
    ]),
    // 面向對手（攻擊中不轉身）
    IF(not(eq(V('態'), 'atk')), IFELSE(gt(OX, X()), [face(90), set('向', 1)], [face(-90), set('向', -1)])),
    // 重力
    IF(ANY(gt(Y(), GROUND), gt(V('vy'), 0)), dY(V('vy')), chg('vy', -1), IF(lt(Y(), GROUND), setY(GROUND), set('vy', 0))),
    // 場地邊界與推擠
    IF(lt(X(), -215), setX(-215)), IF(gt(X(), 215), setX(215)),
    IF(and(lt(abs(sub(OX, X())), 40), lt(abs(sub(OY, Y())), 60)), IFELSE(gt(X(), OX), [dX(3)], [dX(-3)])),
    // 路線計時、氣上限
    IF(gt(V('路時'), 0), chg('路時', -1), IF(lt(V('路時'), 1), set('路', 0))),
    IF(gt(V(`${M}氣`), 100), set(`${M}氣`, 100)),
    // 體力歸零：KO
    IF(and(lt(V(`${M}體力`), 0.5), not(eq(V('態'), 'ko'))), set(`${M}體力`, 0), set('態', 'ko'), costume('ko'), IF(lt(X(), -150), setX(-150)), IF(gt(X(), 150), setX(150)), send('回合結束')),
  ];
  return [
    [whenFlag(), rotStyle('left-right'), gotoXY(startX, GROUND), face(me === 1 ? 90 : -90), costume('idle'), show()],
    [whenGet('就位'), set('態', 'idle'), set('vy', 0), set('t', 0), set('硬直', 0), set('路', 0), set('路時', 0), set('路記', -1), set('奧用', 0), set('已中', -1), set('思', 0),
      set('左', 'false'), set('右', 'false'), set('上', 'false'), set('拳', 'false'), set('腳', 'false'), set('彈', 'false'),
      gotoXY(startX, GROUND), face(me === 1 ? 90 : -90), set('向', me === 1 ? 1 : -1), costume('idle'), show()],
    [whenGet('開打'), until(not(eq(V('狀態'), 2)), ...tick), set(`${M}攻`, 0)],
    [whenGet('勝利'), IF(eq(V('勝者'), me), costume('win'))],
  ];
}

// 飛行道具（clone）：主＝誰放的，往前飛，碰到對手就交給對手扣血
const fireballScripts = [
  [whenFlag(), hide()],
  [whenClone(), set('主', V('彈主')), set('方', V('彈向')), gotoXY(V('彈x'), V('彈y')), IFELSE(eq(V('主'), 1), [costume('fire')], [costume('steel')]),
    IFELSE(eq(V('方'), 1), [face(90)], [face(-90)]), show(), front(),
    until(ANY(gt(abs(X()), 235), not(eq(V('狀態'), 2))),
      dX(mul(V('方'), 9)),
      IFELSE(eq(V('主'), 1),
        [IF(and(lt(abs(sub(xOf('鋼'), X())), 30), lt(abs(sub(add(yOf('鋼'), 60), Y())), 60)), set('P1彈傷', 10), set('火花x', X()), set('火花y', Y()), send('火花'), delClone())],
        [IF(and(lt(abs(sub(xOf('烈'), X())), 30), lt(abs(sub(add(yOf('烈'), 60), Y())), 60)), set('P2彈傷', 11), set('火花x', X()), set('火花y', Y()), send('火花'), delClone())])),
    delClone()],
];
const sparkScripts = [
  [whenFlag(), hide()],
  [whenGet('火花'), cloneOf('_myself_')],
  [whenClone(), gotoXY(V('火花x'), V('火花y')), size(60), effect('GHOST', 0), show(), front(), repeat(6, dSize(16), dEffect('GHOST', 16)), delClone()],
];
const msgScripts = [
  [whenFlag(), hide()],
  [whenGet('顯示字幕'), costume(V('訊息')), gotoXY(0, 40), size(70), show(), front(), repeat(5, dSize(6))],
  [whenGet('隱藏字幕'), hide()],
];
const nameScripts = [[whenFlag(), gotoXY(0, 166), costume('vsCPU'), hide()], [whenGet('標題'), hide()], [whenGet('回合開始'), IFELSE(eq(V('模式'), 1), [costume('vsCPU')], [costume('vsP2')]), show()]];
// 介面：每幀用畫筆畫體力條、氣條、勝場
// 標題畫面不畫；數值歸零時不畫（畫筆的圓頭會留下一個點）
const hudScripts = [[whenFlag(), hide(), forever(penClear(), IF(gt(V('狀態'), 0),
  ...bar(-225, 150, 200, 14, '#2a0a10'), ...bar(25, 150, 200, 14, '#2a0a10'),
  IF(gt(V('P1體力'), 0.5), ...bar(-25, 150, mul(V('P1體力'), -2), 10, '#ffd21a')), IF(gt(V('P2體力'), 0.5), ...bar(25, 150, mul(V('P2體力'), 2), 10, '#ffd21a')),
  ...bar(-225, 134, 120, 6, '#101030'), ...bar(105, 134, 120, 6, '#101030'),
  IF(gt(V('P1氣'), 0.5), ...bar(-225, 134, mul(V('P1氣'), 1.2), 4, '#4dd2ff')), IF(gt(V('P2氣'), 0.5), ...bar(225, 134, mul(V('P2氣'), -1.2), 4, '#4dd2ff')),
  IF(gt(V('P1勝'), 0), ...bar(-36, 134, 1, 9, '#ffe14d')), IF(gt(V('P1勝'), 1), ...bar(-52, 134, 1, 9, '#ffe14d')),
  IF(gt(V('P2勝'), 0), ...bar(36, 134, 1, 9, '#ffe14d')), IF(gt(V('P2勝'), 1), ...bar(52, 134, 1, 9, '#ffe14d'))))]];
// 舞台：標題、回合流程、計時、勝負判定、奧義演出
const stageScripts = [
  [whenFlag(), send('標題')],
  [whenGet('標題'), set('狀態', 0), set('P1體力', 100), set('P2體力', 100), set('P1氣', 0), set('P2氣', 0), set('P1勝', 0), set('P2勝', 0), set('時間', 60),
    set('訊息', 'title'), send('顯示字幕'), wait(0.3), waitUntil(ANY(key('1'), key('2'))),
    IFELSE(key('2'), [set('模式', 2)], [set('模式', 1)]), send('隱藏字幕'), set('回合', 1), send('回合開始')],
  [whenGet('回合開始'), set('狀態', 1), set('P1體力', 100), set('P2體力', 100), set('時間', 60),
    ...['P1攻', 'P2攻', 'P1彈傷', 'P2彈傷'].map((v) => set(v, 0)), set('P1中號', -1), set('P2中號', -1), sendWait('就位'),
    set('訊息', join('ROUND', V('回合'))), send('顯示字幕'), wait(1.1), set('訊息', 'FIGHT'), send('顯示字幕'), blk('sound_play', { SOUND_MENU: menu('sound_sounds_menu', 'SOUND_MENU', 'fight') }), wait(0.7), send('隱藏字幕'),
    set('狀態', 2), send('開打'), resetTimer(),
    until(not(eq(V('狀態'), 2)), IF(gt(timer(), 1), chg('時間', -1), resetTimer(), IF(lt(V('時間'), 1), send('回合結束'))))],
  [whenGet('回合結束'), IF(eq(V('狀態'), 2), set('狀態', 3), wait(0.05),
    IFELSE(gt(V('P1體力'), V('P2體力')), [chg('P1勝', 1), set('勝者', 1)], [IFELSE(gt(V('P2體力'), V('P1體力')), [chg('P2勝', 1), set('勝者', 2)], [set('勝者', 0)])]),
    IFELSE(lt(V('時間'), 1), [set('訊息', 'TIMEUP')], [set('訊息', 'KO')]), send('顯示字幕'), blk('sound_play', { SOUND_MENU: menu('sound_sounds_menu', 'SOUND_MENU', 'ko') }), wait(1.6),
    IFELSE(ANY(gt(V('P1勝'), 1), gt(V('P2勝'), 1), gt(V('回合'), 4)),
      [set('狀態', 4), IFELSE(gt(V('P1勝'), V('P2勝')), [set('訊息', 'P1WIN'), set('勝者', 1)], [IFELSE(gt(V('P2勝'), V('P1勝')), [IFELSE(eq(V('模式'), 1), [set('訊息', 'CPUWIN')], [set('訊息', 'P2WIN')]), set('勝者', 2)], [set('訊息', 'DRAW'), set('勝者', 0)])]),
        send('顯示字幕'), send('勝利'), wait(1), waitUntil(key('space')), send('隱藏字幕'), send('標題')],
      [chg('回合', 1), send('隱藏字幕'), send('回合開始')]))],
  [whenGet('奧義'), IFELSE(eq(V('奧義者'), 1), [set('訊息', OUGI[1])], [set('訊息', OUGI[2])]), send('顯示字幕'),
    blk('sound_play', { SOUND_MENU: menu('sound_sounds_menu', 'SOUND_MENU', 'ougi') }), effect('BRIGHTNESS', 45), repeat(9, dEffect('BRIGHTNESS', -5)), wait(0.6), IF(eq(V('狀態'), 2), send('隱藏字幕'))],
];

// ---------------- 序列化成 project.json ----------------
let uid = 0; const nid = (p) => p + (uid++).toString(36);
const VARS = {}, BCAST = {};
const varId = (target, name) => { const own = target.vars[name]; if (own) return own; if (VARS[name]) return VARS[name]; throw new Error('找不到變數 ' + name) };
const bcastId = (name) => BCAST[name] || (BCAST[name] = nid('b'));
function serialize(target, scripts) {
  const out = {};
  const emit = (b, parent) => {
    const id = nid('k'), e = { opcode: b.op, next: null, parent: parent || null, inputs: {}, fields: {}, shadow: !!b.shadow, topLevel: false };
    out[id] = e;
    if (b.mutation) e.mutation = b.mutation;
    for (const [k, f] of Object.entries(b.fields || {})) {
      if (f && f.variable) e.fields[k] = [f.variable, varId(target, f.variable)];
      else if (f && f.bcast) e.fields[k] = [f.bcast, bcastId(f.bcast)];
      else e.fields[k] = [f[0], null];
    }
    for (const [k, v] of Object.entries(b.inputs || {})) {
      if (v.kind === 'val') {
        const sh = [v.prim, v.prim === 10 ? '' : '0'];
        if (isBlk(v.x)) e.inputs[k] = [3, emit(v.x, id), sh];
        else if (v.x && v.x.$var) e.inputs[k] = [3, [12, v.x.$var, varId(target, v.x.$var)], sh];
        else e.inputs[k] = [1, [v.prim, String(v.x)]];
      } else if (v.kind === 'bool') e.inputs[k] = [2, emit(v.b, id)];
      else if (v.kind === 'stack') { const first = emitStack(v.arr, id); if (first) e.inputs[k] = [2, first] }
      else if (v.kind === 'bcast') e.inputs[k] = [1, [11, v.name, bcastId(v.name)]];
      else if (v.kind === 'color') e.inputs[k] = [1, [9, v.c]];
      else if (v.kind === 'menu') {
        if (v.value && v.value.$var) { const m = emit({ op: v.op, fields: { [v.field]: ['idle'] }, shadow: true }, id); e.inputs[k] = [3, [12, v.value.$var, varId(target, v.value.$var)], m] }
        else e.inputs[k] = [1, emit({ op: v.op, fields: { [v.field]: [v.value] }, shadow: true }, id)];
      }
    }
    return id;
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
  scripts.forEach((s, i) => { const first = emitStack(s, null); out[first].topLevel = true; out[first].x = 40 + (i % 3) * 700; out[first].y = 40 + Math.floor(i / 3) * 900 });
  return out;
}

// ---------------- 資產與目標 ----------------
const files = {};
const svgCostume = (name, svg, cx, cy) => { const b = Buffer.from(svg); const id = md5(b); files[id + '.svg'] = b; return { name, bitmapResolution: 1, dataFormat: 'svg', assetId: id, md5ext: id + '.svg', rotationCenterX: cx, rotationCenterY: cy } };
const sound = (name) => { const s = SOUNDS[name]; const id = md5(s.data); files[id + '.wav'] = s.data; return { name, assetId: id, dataFormat: 'wav', format: '', rate: s.rate, sampleCount: s.sampleCount, md5ext: id + '.wav' } };
const target = (name, opts) => Object.assign({ isStage: false, name, variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {}, currentCostume: 0, costumes: [], sounds: [], volume: 100, layerOrder: 1, visible: true, x: 0, y: 0, size: 100, direction: 90, draggable: false, rotationStyle: 'all around' }, opts);

for (const g of GLOBALS) VARS[g] = nid('v');
const stage = target('Stage', { isStage: true, layerOrder: 0, tempo: 60, videoTransparency: 50, videoState: 'on', textToSpeechLanguage: null, costumes: [svgCostume('夜城', BACKDROP, 240, 180)], sounds: ['ko', 'ougi', 'fight'].map(sound) });
delete stage.x; delete stage.y; delete stage.size; delete stage.direction; delete stage.draggable; delete stage.rotationStyle; delete stage.visible;
const mkFighter = (me) => {
  const C = me === 1 ? P1C : P2C, t = target(me === 1 ? '烈' : '鋼', { layerOrder: me + 1, x: me === 1 ? -120 : 120, y: GROUND, direction: me === 1 ? 90 : -90, rotationStyle: 'left-right',
    costumes: FIGHTER_COSTUMES.map((c) => svgCostume(c, fighterSVG(C, c, me === 2), 70, 140)), sounds: ['hit', 'swing', 'block', 'fire'].map(sound) });
  t.vars = {}; for (const v of FLOCALS) t.vars[v] = nid('l');
  return t;
};
const T = {
  stage, p1: mkFighter(1), p2: mkFighter(2),
  fb: target('火球', { layerOrder: 4, visible: false, costumes: [svgCostume('fire', FIREBALL('#ff8a2a', '#fff2b0'), 30, 20), svgCostume('steel', FIREBALL('#4d9bff', '#e0f4ff'), 30, 20)] }),
  sp: target('火花', { layerOrder: 5, visible: false, costumes: [svgCostume('spark', SPARK, 30, 30)] }),
  hud: target('介面', { layerOrder: 6, visible: false, costumes: [svgCostume('dot', '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"/>', 1, 1)] }),
  nm: target('名牌', { layerOrder: 7, costumes: [svgCostume('vsCPU', NAMEPLATE('CPU'), 230, 12), svgCostume('vsP2', NAMEPLATE('P2'), 230, 12)] }),
  msg: target('字幕', { layerOrder: 8, visible: false, costumes: [
    svgCostume('title', TITLE, 230, 150), ...[1, 2, 3, 4, 5].map((n) => svgCostume('ROUND' + n, TEXT('ROUND ' + n), 220, 60)), svgCostume('FIGHT', TEXT('FIGHT!'), 220, 60),
    svgCostume('KO', TEXT('K.O.'), 220, 60), svgCostume('TIMEUP', TEXT('TIME UP'), 220, 60), svgCostume('P1WIN', TEXT('烈 勝利！', '按空白鍵回到標題'), 220, 60),
    svgCostume('CPUWIN', TEXT('電腦 鋼 勝利', '按空白鍵回到標題'), 220, 60), svgCostume('P2WIN', TEXT('P2 鋼 勝利！', '按空白鍵回到標題'), 220, 60), svgCostume('DRAW', TEXT('平手', '按空白鍵回到標題'), 220, 60),
    svgCostume('OUGI1', TEXT('奧義・炎龍連舞', '拳 → 腳 → 拳'), 220, 60), svgCostume('OUGI2', TEXT('奧義・鋼鐵崩擊', '拳 → 腳 → 拳'), 220, 60)] }),
};
T.fb.vars = { 主: nid('l'), 方: nid('l') };
for (const t of Object.values(T)) t.vars = t.vars || {};
T.stage.blocks = serialize(T.stage, stageScripts);
T.p1.blocks = serialize(T.p1, fighterScripts(1));
T.p2.blocks = serialize(T.p2, fighterScripts(2));
T.fb.blocks = serialize(T.fb, fireballScripts);
T.sp.blocks = serialize(T.sp, sparkScripts);
T.hud.blocks = serialize(T.hud, hudScripts);
T.nm.blocks = serialize(T.nm, nameScripts);
T.msg.blocks = serialize(T.msg, msgScripts);
// 變數表：全域放在舞台，個別角色的放在自己身上
T.stage.variables = Object.fromEntries(GLOBALS.map((g) => [VARS[g], [g, ['P1體力', 'P2體力'].includes(g) ? 100 : g === '時間' ? 60 : 0]]));
T.stage.broadcasts = Object.fromEntries(Object.entries(BCAST).map(([n, id]) => [id, n]));
for (const t of Object.values(T)) { if (!t.isStage) t.variables = Object.fromEntries(Object.entries(t.vars).map(([n, id]) => [id, [n, 0]])); delete t.vars }
const project = {
  targets: [T.stage, T.p1, T.p2, T.fb, T.sp, T.hud, T.nm, T.msg],
  monitors: [{ id: VARS['時間'], mode: 'large', opcode: 'data_variable', params: { VARIABLE: '時間' }, spriteName: null, value: 60, width: 0, height: 0, x: 222, y: 4, visible: true, sliderMin: 0, sliderMax: 100, isDiscrete: true }],
  extensions: ['pen'],
  meta: { semver: '3.0.0', vm: '0.2.0', agent: 'flame-duel tools/sb3.mjs' },
};
files['project.json'] = Buffer.from(JSON.stringify(project));

// ---------------- 打包成 zip（不壓縮）----------------
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 };
function zip(entries) {
  const locals = [], cents = []; let off = 0;
  for (const [name, data] of entries) {
    const nb = Buffer.from(name), crc = crc32(data), h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0, 8); h.writeUInt32LE(0, 10);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nb.length, 26); h.writeUInt16LE(0, 28);
    locals.push(h, nb, data);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(0, 10); c.writeUInt32LE(0, 12);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42);
    cents.push(c, nb); off += 30 + nb.length + data.length;
  }
  const cd = Buffer.concat(cents), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, end]);
}
mkdirSync(dirname(OUT), { recursive: true });
const z = zip(Object.entries(files));
writeFileSync(OUT, z);
const nBlocks = project.targets.reduce((s, t) => s + Object.keys(t.blocks).length, 0);
console.log(`${OUT}  ${(z.length / 1024).toFixed(0)} KB，${project.targets.length - 1} 個角色、${nBlocks} 個積木、${Object.keys(files).length - 1} 個美術與音效檔`);
