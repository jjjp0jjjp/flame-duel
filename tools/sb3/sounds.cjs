// 音效表：照原版 10-data-audio.js 的 sfx() 與各特效函式裡的 snd()／noise() 參數
// 每個音效：[總長（秒）, 事件…]；事件格式見 render-page.js 的 __R.audio
'use strict';
const S = (t, f, d, ty, v, sl) => ['snd', t, f, d, ty, v, sl];
const N = (t, d, v, fc, ty, sl) => ['noise', t, d, v, fc, ty, sl];
const F2T = { fire: [[392, 523, 659, 784, 1047], 'sawtooth'], metal: [[196, 262, 330, 392, 523], 'square'], dark: [[220, 262, 311, 370, 440], 'triangle'], elec: [[523, 659, 784, 1047, 1319], 'square'], rock: [[131, 165, 196, 262, 330], 'sawtooth'], ice: [[659, 784, 988, 1175, 1568], 'sine'], wind: [[440, 554, 659, 880, 1109], 'triangle'],
  staff: [[294, 370, 440, 587, 740], 'triangle'], impact: [[262, 330, 392, 523, 659], 'square'], poison: [[233, 277, 311, 370, 415], 'sawtooth'], petal: [[587, 740, 880, 1175, 1480], 'sine'], jet: [[330, 415, 494, 659, 831], 'square'], blade: [[494, 587, 740, 988, 1175], 'triangle'], soul: [[208, 247, 311, 370, 415], 'sine'], claw: [[175, 220, 262, 349, 440], 'sawtooth'], feather: [[523, 659, 784, 988, 1319], 'sine'] };
const tune = (e) => { const [ns, ty] = F2T[e] || F2T.fire; return ns.map((n, i) => S(.62 + i * .085, n, .18 + (i === ns.length - 1 ? .25 : 0), ty, .05, n * (i === ns.length - 1 ? 1.5 : 1.02))) };
function table() {
  const T = {
    block: [.1, N(0, .06, .1, 3500, 'highpass'), S(0, 420, .07, 'square', .04, 300)], swoosh: [.16, N(0, .14, .07, 500, 'bandpass', 3000)], heavy: [.24, N(0, .22, .09, 300, 'bandpass', 2200)],
    cancel: [.1, S(0, 880, .08, 'triangle', .05, 1500)], throw: [.32, N(0, .15, .12, 1200, 'lowpass', 200), S(0, 110, .3, 'sawtooth', .1, 40)], land: [.08, N(0, .06, .05, 400, 'lowpass')],
    ko: [.85, S(0, 300, .8, 'sawtooth', .12, 40), N(0, .6, .2, 2500, 'lowpass', 100)], round: [.32, S(0, 330, .15, 'triangle', .07), S(.14, 392, .15, 'triangle', .07)],
    fight: [.4, S(0, 220, .35, 'sawtooth', .1, 440), N(0, .3, .1, 1500, 'bandpass', 4000)], tick: [.06, S(0, 880, .05, 'square', .04)], proj: [.27, S(0, 500, .25, 'sawtooth', .05, 150), N(0, .25, .05, 3000, 'bandpass', 600)],
    thunder: [.62, N(0, .5, .22, 4000, 'highpass', 300), S(0, 60, .6, 'sawtooth', .12, 30)], charge: [.27, S(0, 300, .25, 'sine', .04, 1200)], vs: [.52, S(0, 110, .5, 'sawtooth', .1, 55), N(0, .4, .12, 800, 'bandpass', 3000)],
    counter: [.22, S(0, 900, .12, 'square', .06, 300), N(0, .2, .15, 1500, 'lowpass', 200)],
    dash: [.12, S(0, 180, .1, 'sine', .04, 500)], jump: [.14, S(0, 300, .12, 'sine', .04, 600)], super: [.52, S(0, 100, .5, 'sawtooth', .1, 800)], lift: [.22, S(0, 250, .2, 'sine', .05, 700)], down: [.17, S(0, 80, .15, 'sawtooth', .08, 40)],
    quake: [.52, N(0, .5, .2, 900, 'lowpass', 80)], wind: [.92, N(0, .9, .08, 700, 'bandpass', 300)], bell: [1.42, S(0, 196, 1.4, 'sine', .12, 190), S(0, 392, 1, 'sine', .05, 380)], spark: [.32, N(0, .3, .12, 3000, 'highpass', 800)],
    rune: [.52, S(0, 784, .5, 'sine', .08, 1568)], tag: [.14, S(0, 520, .12, 'triangle', .05, 880)], assist: [.12, S(0, 660, .1, 'triangle', .05, 990)], menu: [.12, S(0, 500, .1, 'square', .05)], mtick: [.08, S(0, 600, .06, 'triangle', .05)],
    parry: [.22, S(0, 1400, .12, 'square', .05, 2200), S(0, 700, .2, 'triangle', .05)], burst: [.52, S(0, 120, .5, 'sawtooth', .1, 600), N(0, .4, .2, 2000, 'lowpass', 200)], tech: [.1, S(0, 300, .08, 'sine', .04, 600)],
    wall: [.32, N(0, .3, .18, 900, 'lowpass', 90)], heal: [.32, S(0, 520, .3, 'triangle', .06, 880)], buff: [.42, S(0, 200, .4, 'sawtooth', .08, 600)], rc: [.14, S(0, 1200, .12, 'sine', .06, 300), S(0, 880, .08, 'triangle', .05, 1500)],
    suprush: [.32, S(0, 300, .3, 'sawtooth', .08, 1200)], self: [.27, S(0, 160, .25, 'sawtooth', .06, 90)], pfx: [.22, S(0, 1200, .2, 'triangle', .05, 1800)],
    fin: [.52, S(0, 220, .5, 'sawtooth', .1, 880), S(0, 880, .4, 'triangle', .06, 1320)], finko: [.92, S(0, 90, .9, 'sawtooth', .14, 600), S(0, 1500, .6, 'triangle', .06, 2200)],
  };
  for (let c = 0; c <= 8; c++) {
    T['hit' + c] = [.14, N(0, .12, .12, 1800, 'lowpass', 300), S(0, 150 + c * 25, .1, 'square', .07, 60)];
    T['hitbig' + c] = [.27, N(0, .25, .2, 3000, 'lowpass', 200), S(0, 90, .25, 'sawtooth', .12, 35), S(0, 180 + c * 20, .08, 'square', .06, 80)];
  }
  // 極・奧義／超奧義：開場的重音＋依屬性的五音旋律
  for (const e of Object.keys(F2T)) T['fin2_' + e] = [1.4, S(0, 140, .7, 'sawtooth', .12, 1100), S(0, 1320, .5, 'triangle', .06, 1760), ...tune(e)];
  // 背景音樂：原版每 0.2 秒一拍、8 拍一輪（最後 10 秒琶音高八度）
  const BASS = [55, 55, 82, 55, 65, 65, 98, 65], ARP = [330, 392, 494, 392];
  for (const fast of [0, 1]) {
    const ev = [];
    for (let s = 0; s < 8; s++) { const t = s * .2; ev.push(S(t, BASS[s], .2, 'triangle', .05)); if (s % 4 === 0) ev.push(S(t, 120, .12, 'sine', .08, 40)); if (s % 2 === 1) ev.push(S(t, ARP[(s >> 1) % 4] * (fast ? 2 : 1), .1, 'square', .012)); ev.push(N(t, .04, .02, 6000, 'highpass')) }
    T[fast ? 'bgmfast' : 'bgm'] = [1.6, ...ev];
  }
  return T;
}
module.exports = { table };
