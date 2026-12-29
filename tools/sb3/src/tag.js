// ===== 2 對 2 換人戰（移植自 src/js/42-tag.js）=====
// 每方 2 位：投技＋輕腳 換人（冷卻 3 秒）、投技＋重腳 呼叫場外隊友援護（冷卻 7 秒）；場上的人倒下時隊友自動上場
// p1／p2 永遠是場上那位（欄位編號），TR1／TR2 是場外隊友
let TAG_A1 = 0, TAG_B1 = 0, TAG_CD1 = 0, TAG_CD2 = 0, TAG_AC1 = 0, TAG_AC2 = 0, TAG_S1 = 1, TAG_S2 = 2;
let TAG_PR = list([0, 0, 0, 0, 0, 0]);
function tagStart(m) {
  SEL1 = TP_A[1] + 1; SEL2 = TP_B[1] + 1; TAG_A1 = SEL1; TAG_B1 = SEL2;
  p1 = 1; p2 = 2; TR1 = 3; TR2 = 4;
  startGame(m);
  fNew(TR1, TP_A[2] + 1, 0); fNew(TR2, TP_B[2] + 1, 1);
  TR1.sm = p1.sm; TR2.sm = p2.sm; TR1.aipt = m != 4 ? aiPers(TR1) : 'bal'; TR2.aipt = m != 4 ? aiPers(TR2) : 'bal';
  G_tag = 1; tagRound();
}
// 每回合：各方第一位先上場，兩人都回滿，勝場同步
function tagRound() {
  tagSide(0); tagSide(1);
  TAG_CD1 = 0; TAG_CD2 = 0; TAG_AC1 = 60; TAG_AC2 = 60; let j = 1; while (j <= 6) { TAG_PR[j] = 0; j++ }
}
function tagSide(k) {
  let fa = k ? p2 : p1, fb = k ? TR2 : TR1, first = fa, second = fb, w = Math.max(fa.wins, fb.wins);
  if (fb.ch == (k ? TAG_B1 : TAG_A1) && fa.ch != (k ? TAG_B1 : TAG_A1)) { first = fb; second = fa }
  first.wins = w; second.wins = w;
  if (k) { p2 = first; TR2 = second } else { p1 = first; TR1 = second }
  fReset(second);
}
function tagSwap(k, forced) {
  let o = k ? p2 : p1, nf = k ? TR2 : TR1;
  nf.x = o.x; nf.y = GY; nf.vx = 0; nf.vy = 0; nf.dir = o.dir; nf.st = 'idle'; nf.atk = 0; nf.stun = 0; nf.bufm = ''; nf.hit = 0; nf.t = 0; nf.wins = o.wins; nf.mt = o.mt; nf.combo = 0; nf.kd = 0; nf.dcd = 0; nf.pf = 0; nf.flash = 6;
  if (!forced) { o.st = 'idle'; o.atk = 0; o.vx = 0; o.vy = 0; o.y = GY }
  if (k) { p2 = nf; TR2 = o; TAG_CD2 = forced ? 60 : 180 } else { p1 = nf; TR1 = o; TAG_CD1 = forced ? 60 : 180 }
  fxTag(nf, forced); sfx('tag');
}
function tagAssist(k) {
  let f = k ? p2 : p1, r = k ? TR2 : TR1, d = f.dir;
  if (k) TAG_AC2 = 420; else TAG_AC1 = 420;
  projAdd(0, 0, 0, 0, f.x - d * 70, GY - 70, d * 10, 0, f, 1, 0, 0, 0, 0, ASTA, 60, 0, 2);
  P_ci[P_ci.length] = r.ch;
  sfx('tag');
}
// 合體奧義：打出連段奧義時，隊友援護已就緒就從對手背後夾擊（附帶隊友奧義的屬性效果）
function tagFin(f) {
  let k = f.side ? 1 : 0, r = k ? TR2 : TR1;
  if (!(r.hp > 0 && r.st != 'ko') || (k ? TAG_AC2 : TAG_AC1) > 0) return;
  let o = k ? p1 : p2, d = o.x >= f.x ? 1 : -1;
  if (k) TAG_AC2 = 420; else TAG_AC1 = 420;
  projAdd(0, 0, 0, 0, Math.max(16, Math.min(W - 16, o.x + d * 170)), GY - 70, -d * 11, 0, f, 1, 0, 0, 0, 0, TAGF[r.ch], 30, 0, 2);
  P_ci[P_ci.length] = r.ch;
  sfx('tag');
}
// 每幀：投技＋輕腳／重腳 4 幀內都算；先按到的投技或腳技已經起手就取消
function tagStep(s1, s2) { tagSideStep(0, s1); tagSideStep(1, s2); TAG_S1 = s1; TAG_S2 = s2 }
function tagSideStep(k, i) {
  let f = k ? p2 : p1, r = k ? TR2 : TR1, b = k * 3;
  if (k) { if (TAG_CD2 > 0) TAG_CD2--; if (TAG_AC2 > 0) TAG_AC2-- } else { if (TAG_CD1 > 0) TAG_CD1--; if (TAG_AC1 > 0) TAG_AC1-- }
  if (r.st != 'ko' && r.hp > 0 && r.hp < r.ch.hp * r.hm) r.hp = Math.min(r.ch.hp * r.hm, r.hp + .03);
  if (f.st == 'ko' && r.hp > 0 && r.st != 'ko' && f.kt >= 40) { tagSwap(k, 1); return }
  if (i.th) TAG_PR[b + 1] = 4; else if (TAG_PR[b + 1] > 0) TAG_PR[b + 1]--;
  if (i.lk) TAG_PR[b + 2] = 4; else if (TAG_PR[b + 2] > 0) TAG_PR[b + 2]--;
  if (i.hk) TAG_PR[b + 3] = 4; else if (TAG_PR[b + 3] > 0) TAG_PR[b + 3]--;
  let want = '';
  if (TAG_PR[b + 1] > 0 && TAG_PR[b + 2] > 0) want = 'tag'; else if (TAG_PR[b + 1] > 0 && TAG_PR[b + 3] > 0) want = 'ast';
  if (want == '') return;
  if (i != 3) { i.th = 0; i.lk = 0; i.hk = 0 }
  TAG_PR[b + 1] = 0; TAG_PR[b + 2] = 0; TAG_PR[b + 3] = 0;
  if (f.st == 'atk' && f.atk && f.t <= 4 && (f.atk.throw || f.atk.key == 'lk' || f.atk.key == 'hk')) { f.st = 'idle'; f.atk = 0; f.bufm = '' }
  let free = f.y >= GY && (f.st == 'idle' || f.st == 'walk'), ok = r.hp > 0 && r.st != 'ko';
  if (want == 'tag' && free && ok && (k ? TAG_CD2 : TAG_CD1) <= 0) tagSwap(k, 0);
  else if (want == 'ast' && ok && (k ? TAG_AC2 : TAG_AC1) <= 0 && (free || f.st == 'atk')) tagAssist(k);
}
// 電腦：快倒下時換人、遠距離偶爾呼叫援護
function aiTag(me, i, ad, lv) {
  let k = me.side ? 1 : 0, r = k ? TR2 : TR1, ok = r.hp > 0 && r.st != 'ko', free = me.y >= GY && (me.st == 'idle' || me.st == 'walk');
  if (free && ok && (k ? TAG_CD2 : TAG_CD1) <= 0 && me.hp < me.ch.hp * me.hm * .35 && r.hp > me.hp * 1.4 && rand() < .06) { i.th = 1; i.lk = 1; return 1 }
  if (ok && (k ? TAG_AC2 : TAG_AC1) <= 0 && ad > 120 && ad < 420 && rand() < lvv(lv, .004, .01, .02)) { i.th = 1; i.hk = 1; return 1 }
  return 0;
}
