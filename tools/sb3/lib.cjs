// .sb3 打包：造型（SVG／PNG）、音效（WAV）、目標屬性、zip（不壓縮）
'use strict';
const { createHash } = require('crypto');
const zlib = require('zlib');
const md5 = (b) => createHash('md5').update(b).digest('hex');

class Assets {
  constructor() { this.files = new Map() }
  put(buf, ext) { const id = md5(buf); this.files.set(id + '.' + ext, buf); return id }
  svg(name, svg, cx, cy) { const id = this.put(Buffer.from(svg), 'svg'); return { name, bitmapResolution: 1, dataFormat: 'svg', assetId: id, md5ext: id + '.svg', rotationCenterX: cx, rotationCenterY: cy } }
  // PNG 用 2 倍解析度（Scratch 的點陣造型慣例），旋轉中心以 2 倍座標表示
  png(name, buf, cx, cy, res = 2) { const id = this.put(buf, 'png'); return { name, bitmapResolution: res, dataFormat: 'png', assetId: id, md5ext: id + '.png', rotationCenterX: cx, rotationCenterY: cy } }
  // 把 PNG／JPG 包成 SVG：Scratch 只有在造型真的顯示時才把 SVG 轉成貼圖，大量造型也不會一開始就吃掉記憶體
  //   scale：圖片像素 → 舞台單位（0.5＝原版 960 寬對應舞台 480 寬）；cx/cy：旋轉中心（圖片像素）
  wrap(name, b64, w, h, cx, cy, scale = .5, fmt = 'png') {
    const sw = +(w * scale).toFixed(3), sh = +(h * scale).toFixed(3);
    // 注意：Scratch 以 viewBox 當造型的原生尺寸，所以縮放要寫在 viewBox（圖片本身保留原解析度，全螢幕時一樣清楚）
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${sw}" height="${sh}" viewBox="0 0 ${sw} ${sh}"><image width="${sw}" height="${sh}" xlink:href="data:image/${fmt === 'jpg' ? 'jpeg' : 'png'};base64,${b64}"/></svg>`;
    return this.svg(name, svg, +(cx * scale).toFixed(3), +(cy * scale).toFixed(3));
  }
  // 點陣造型：scale＝圖片像素 → 舞台單位（0.5 → bitmapResolution 2；1 → 1），旋轉中心用圖片像素
  bmp(name, b64, w, h, cx, cy, scale = .5, fmt = 'png') {
    const buf = Buffer.from(b64, 'base64'), ext = fmt === 'jpg' ? 'jpg' : 'png', id = this.put(buf, ext);
    return { name, bitmapResolution: scale === .5 ? 2 : 1, dataFormat: ext, assetId: id, md5ext: id + '.' + ext, rotationCenterX: cx, rotationCenterY: cy };
  }
  wav(name, w) { const id = this.put(w.data, 'wav'); return { name, assetId: id, dataFormat: 'wav', format: '', rate: w.rate, sampleCount: w.sampleCount, md5ext: id + '.wav' } }
}

// 單聲道 22050 Hz、16 位元；fn(t 秒, p 進度 0~1, 亂數 -1~1) → -1~1
function wav(fn, sec, rate = 22050) {
  const n = Math.max(1, Math.floor(rate * sec)), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
  for (let i = 0; i < n; i++) { const t = i / rate, v = Math.max(-1, Math.min(1, fn(t, t / sec, rnd))); b.writeInt16LE(Math.round(v * 30000), 44 + i * 2) }
  return { data: b, rate, sampleCount: n };
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 });
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 };
function zip(entries) {
  const locals = [], cents = []; let off = 0;
  for (const [name, data] of entries) {
    // 壓縮（deflate）：SVG 裡的 base64 圖片壓縮後大小接近原始 PNG
    const z = zlib.deflateRawSync(data, { level: 9 }), use = z.length < data.length, body = use ? z : data, meth = use ? 8 : 0;
    const nb = Buffer.from(name), crc = crc32(data), h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(meth, 8);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nb.length, 26);
    locals.push(h, nb, body);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(meth, 10);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42);
    cents.push(c, nb); off += 30 + nb.length + body.length;
  }
  const cd = Buffer.concat(cents), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, end]);
}

// targets：sjs.build() 的結果；props：每個目標名稱 → { costumes, sounds, layerOrder, visible, x, y, size, rotationStyle, ... }
function project(targets, props, assets, extensions = ['pen']) {
  const out = targets.map((t, i) => {
    const p = props[t.name] || {};
    const base = { isStage: t.isStage, name: t.name, variables: t.variables, lists: t.lists, broadcasts: t.broadcasts || {}, blocks: t.blocks, comments: {},
      currentCostume: 0, costumes: p.costumes || [], sounds: p.sounds || [], volume: 100, layerOrder: t.isStage ? 0 : p.layerOrder || i };
    if (!base.costumes.length) base.costumes = [assets.svg('空白', '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"/>', 1, 1)];
    if (t.isStage) return Object.assign(base, { tempo: 60, videoTransparency: 50, videoState: 'on', textToSpeechLanguage: null });
    return Object.assign(base, { visible: p.visible !== undefined ? p.visible : false, x: p.x || 0, y: p.y || 0, size: p.size || 100, direction: 90, draggable: false, rotationStyle: p.rotationStyle || 'all around' });
  });
  return { targets: out, monitors: [], extensions, meta: { semver: '3.0.0', vm: '0.2.0', agent: 'flame-duel tools/sb3' } };
}
function pack(proj, assets) {
  const entries = [['project.json', Buffer.from(JSON.stringify(proj))], ...assets.files];
  return zip(entries);
}
module.exports = { Assets, wav, zip, project, pack, md5 };
