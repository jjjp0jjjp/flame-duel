// 在自己電腦上先試一次（不用部署）：
//   cd commentary-worker && npm install
//   ant auth login            # 或改用：export ANTHROPIC_API_KEY=你的金鑰
//   npm run try
// 想換模型：MODEL=claude-haiku-5-5 npm run try
import Anthropic from "@anthropic-ai/sdk";
import { parseStats, generateLine } from "../src/commentary.js";

const client = new Anthropic(); // 自動讀 ant auth login 的登入，或 ANTHROPIC_API_KEY
const model = process.env.MODEL || "claude-opus-5-5";

// 假的一場對戰數據，跟遊戲實際送出的格式一樣
const stats = parseStats({
  mode: "cpu",
  winner: "烈",
  loser: "岩",
  winnerSide: "P1",
  score: [2, 1],
  hpLeft: 8,
  combo: { winner: 12, loser: 4 },
});

try {
  const { line, usage } = await generateLine(client, model, stats);
  console.log(`模型：${model}`);
  console.log(`解說：${line ?? "（沒拿到，遊戲會改用預設台詞）"}`);
  console.log(`用量：輸入 ${usage.input_tokens} tokens，輸出 ${usage.output_tokens} tokens`);
} catch (err) {
  if (err instanceof Anthropic.AuthenticationError) console.error("登入失敗：先跑 ant auth login，或設定 ANTHROPIC_API_KEY。");
  else if (err instanceof Anthropic.APIError) console.error(`API 錯誤 ${err.status}：${err.message}`);
  else throw err;
  process.exitCode = 1;
}
