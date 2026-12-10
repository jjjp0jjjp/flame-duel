# 烈焰對決 Flame Duel

瀏覽器格鬥遊戲，單一 HTML 檔，不需安裝。支援本機雙人、對電腦，以及線上對戰（rollback 網路同步）。

線上版：https://flame-duel-fighter.pages.dev

## 線上對戰怎麼運作

1. **房間代碼（配對）**：`/api/ws` 由 Cloudflare Durable Object（`rooms-worker`）負責，一間房只收房主＋一位對手，只轉送 WebRTC 的 offer/answer，連上後就關閉 WebSocket。
2. **P2P 對戰**：對戰資料走 WebRTC DataChannel（unordered、不重傳），玩家之間直連。
3. **TURN 中繼**：配對成功時才向 Cloudflare Realtime TURN 申請 2 小時的短期憑證；直連打不通時自動改走中繼。
4. **手動代碼備援**：直接開檔案（file://）或伺服器連不上時，改用手動複製代碼。

## 目錄

| 路徑 | 內容 |
|---|---|
| `index.html` | 遊戲本體（獨立網頁版） |
| `rooms-worker/` | 房間配對 Worker + Durable Object（`Room`） |
| `pages/_worker.template.js` | Pages 進階模式 worker：送出頁面、把 `/api/ws` 轉給 `ROOMS` |
| `pages/build.mjs` | 把 `index.html` 壓縮嵌入，產生 `dist/_worker.js` |
| `commentary-worker/` | 賽後解說員 Worker：打完一場，用 Claude 寫一句毒舌短評（預設關閉） |
| `tests/` | 本機模擬伺服器 + Playwright 雙視窗連線測試 |
| `claude-artifact/fighter_v2.html` | claude.ai artifact 版（使用 artifact 的 room 功能，不走上面的伺服器） |

## 部署

```bash
# 1. 房間 Worker
cd rooms-worker
wrangler secret put TURN_KEY_ID      # Cloudflare Realtime TURN key id
wrangler secret put TURN_KEY_TOKEN   # 該 key 的 secret（只在建立時顯示一次）
wrangler deploy

# 2. Pages（專案需綁定 Durable Object：ROOMS → flame-duel-rooms 的 Room）
cd ..
node pages/build.mjs
wrangler pages deploy dist --project-name flame-duel-fighter
```

## 賽後解說員（Claude API）

打完一場（對電腦、本機雙人、線上對戰），遊戲把比分、剩血、最高連擊送到 `commentary-worker`，Worker 用 Claude 寫一句賽後短評，顯示在結算畫面。遊戲只送數字和角色名，Worker 會檢查格式，所以這個端點不能被拿來亂問 Claude。

`index.html` 裡的 `CMT_URL` 預設是空的，也就是功能關閉；部署 Worker 之後填入網址才會開啟。

```bash
cd commentary-worker
npm install
npm test                         # 不花錢：用假回應檢查 Worker

# 1. 先在自己電腦上試一句（會花一點 API 額度）
ant auth login                   # 或 export ANTHROPIC_API_KEY=你的金鑰
npm run try

# 2. 部署 Worker
wrangler secret put ANTHROPIC_API_KEY
wrangler deploy                  # 會印出 https://flame-duel-commentary.<子網域>.workers.dev

# 3. 把印出的網址加上 /commentary，填進 index.html 的 CMT_URL，再照上面「部署」第 2 步重新部署 Pages
```

- 模型在 `commentary-worker/wrangler.toml` 的 `MODEL` 設定，預設 `claude-opus-5-5`；改成 `claude-haiku-5-5` 每句大約便宜 40 倍。
- 次數限制：每個 IP 每分鐘 3 次，全部每分鐘 10 次。API 額度是預先儲值的，花完就停，不會超額扣款（除非你在 Console 開了自動儲值）。
- 金鑰只放在 Worker secret 或本機的 `.dev.vars`（已在 `.gitignore`），不要寫進任何會提交的檔案。

## 本機測試

```bash
node tests/mockserver.js index.html 8790 &
pip install playwright && python tests/roomtest.py
```

## 注意

- 4 位數代碼可被猜中；只能闖進一場對戰，拿不到其他資料。
- TURN 憑證只在配對成功後發出、2 小時過期；若被濫用可在 Cloudflare 後台撤銷 TURN key。機密值只放在 Worker secrets，不要提交到這個 repo。
