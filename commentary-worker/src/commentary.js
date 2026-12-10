// 烈焰對決：賽後解說員（本機腳本和 Worker 共用）
// 只接受固定欄位的數字和角色名，再由這裡組成提示；
// 玩家送不進任何自由文字，所以這個端點沒辦法被拿來當成免費聊天機器人。

export const CHARS = ["烈", "鋼", "影", "雷", "岩"];
const MODES = { cpu: "對電腦", local: "本機雙人", online: "線上對戰" };
const SIDES = { P1: "P1", P2: "P2", CPU: "電腦" };

// 這些模型支援「被安全分類器拒答時，自動改用別的模型重試」（server-side fallback）。
const FALLBACK_MODELS = new Set([
  "claude-fable-5-2",
  "claude-fable-5-1",
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
]);

const SYSTEM = [
  "你是格鬥遊戲《烈焰對決》的賽後解說員。",
  "根據對戰數據，用一句繁體中文寫出幽默、帶點毒舌的賽後短評，最多 40 個字。",
  "可以調侃輸家、誇張讚美贏家，但不要罵髒話，也不要攻擊真實的人。",
  "只輸出那一句話，不要加引號、前綴或說明。",
].join("\n");

const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

// 檢查遊戲送來的數據。格式不對就回傳 null。
export function parseStats(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const keys = ["mode", "winner", "loser", "winnerSide", "score", "hpLeft", "combo"];
  if (Object.keys(o).some((k) => !keys.includes(k))) return null;
  const { mode, winner, loser, winnerSide, score, hpLeft, combo } = o;
  if (!(mode in MODES) || !(winnerSide in SIDES)) return null;
  if (!CHARS.includes(winner) || !CHARS.includes(loser)) return null;
  if (!Array.isArray(score) || score.length !== 2 || !int(score[0], 1, 3) || !int(score[1], 0, 3) || score[0] <= score[1]) return null;
  if (!int(hpLeft, 0, 100)) return null;
  if (!combo || typeof combo !== "object" || !int(combo.winner, 0, 99) || !int(combo.loser, 0, 99)) return null;
  return { mode, winner, loser, winnerSide, score: [score[0], score[1]], hpLeft, combo: { winner: combo.winner, loser: combo.loser } };
}

export function buildPrompt(s) {
  return [
    `模式：${MODES[s.mode]}`,
    `贏家：${SIDES[s.winnerSide]}（角色「${s.winner}」）`,
    `輸家：角色「${s.loser}」`,
    `比分：${s.score[0]} 比 ${s.score[1]}`,
    `贏家最後一回合剩下 ${s.hpLeft}% 血量`,
    `最高連擊：贏家 ${s.combo.winner} 段，輸家 ${s.combo.loser} 段`,
  ].join("\n");
}

// 問 Claude 要一句解說。拿不到就回傳 null，讓遊戲顯示預設台詞。
export async function generateLine(client, model, stats) {
  const req = {
    model,
    max_tokens: 2048, // 包含模型思考用的 token；一句話用不到這麼多，這只是上限
    output_config: { effort: "low" }, // 短短一句話，不需要想太深，也比較省錢
    system: SYSTEM,
    messages: [{ role: "user", content: buildPrompt(stats) }],
  };
  const res = FALLBACK_MODELS.has(model)
    ? await client.beta.messages.create({ ...req, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
    : await client.messages.create(req);
  if (res.stop_reason === "refusal") return { line: null, usage: res.usage };
  let text = "";
  for (const b of res.content) if (b.type === "text") text += b.text;
  text = text.replace(/\s+/g, " ").trim().replace(/^[「『"']+|[」』"']+$/g, "");
  return { line: text ? Array.from(text).slice(0, 60).join("") : null, usage: res.usage };
}
