import Anthropic from "@anthropic-ai/sdk";
import { parseStats, generateLine } from "./commentary.js";

// 烈焰對決：賽後解說 Worker
// 遊戲打完一場，把數據 POST 到 /commentary，這裡用藏在 Worker secret 的金鑰去問 Claude。
// 金鑰只存在 Cloudflare（wrangler secret put ANTHROPIC_API_KEY），不會出現在網頁或 repo 裡。

const json = (o, status, cors) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", ...cors } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin);
    const cors = ok
      ? {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "POST",
          "Access-Control-Allow-Headers": "content-type",
          "Access-Control-Max-Age": "86400",
          Vary: "Origin",
        }
      : { Vary: "Origin" };

    if (url.pathname !== "/commentary") return json({ error: "not found" }, 404, cors);
    if (req.method === "OPTIONS") return new Response(null, { status: ok ? 204 : 403, headers: cors });
    if (req.method !== "POST") return json({ error: "method" }, 405, cors);
    // 只接受從遊戲網頁發出的請求（擋得住一般網頁，擋不住自己寫程式的人，所以下面還有次數限制）
    if (!ok) return json({ error: "forbidden" }, 403, cors);

    // 次數限制：每個 IP 每分鐘 3 次、全部加起來每分鐘 10 次（Cloudflare 的限制是大約值）
    const ip = req.headers.get("CF-Connecting-IP") || "unknown";
    if (env.PER_IP && !(await env.PER_IP.limit({ key: ip })).success) return json({ error: "slow down" }, 429, cors);
    if (env.GLOBAL && !(await env.GLOBAL.limit({ key: "all" })).success) return json({ error: "busy" }, 429, cors);

    const body = await req.text();
    if (body.length > 1000) return json({ error: "too large" }, 413, cors);
    let stats;
    try {
      stats = parseStats(JSON.parse(body));
    } catch (e) {
      stats = null;
    }
    if (!stats) return json({ error: "bad stats" }, 400, cors);

    if (!env.ANTHROPIC_API_KEY) return json({ line: null, error: "no key" }, 503, cors);
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 20_000 });
    try {
      const { line } = await generateLine(client, env.MODEL || "claude-opus-5-5", stats);
      return json({ line }, 200, cors);
    } catch (err) {
      // 只記錄錯誤種類，不記錄金鑰或請求內容
      console.error("claude error", err instanceof Anthropic.APIError ? err.status : "", err?.name);
      return json({ line: null }, 502, cors);
    }
  },
};
