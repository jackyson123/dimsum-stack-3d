# 點心疊疊樂 3D · Dim Sum Stack 3D

> 一撳即玩嘅 3D 蒸籠疊高遊戲。十款香港點心、三個模式，由茶樓疊穿屋頂，直上維港夜空。
>
> **▶ 即玩：[dimsum-stack-3d.vercel.app](https://dimsum-stack-3d.vercel.app)**
>
> A one-tap 3D bamboo-steamer stacking arcade game built with Next.js 15, React 19, TypeScript, Tailwind CSS 4 and Three.js r171.

![點心疊疊樂 3D](docs/desktop.png)

`Next.js 15.5` · `React 19` · `TypeScript` · `Tailwind CSS 4` · `Three.js r171` · `Vitest` · `Playwright` · `MIT`

---

## 有咩玩 · What's inside

- **一撳即玩**：蒸籠左右擺動，撳畫面、點滑鼠或者按空白鍵就落籠。冇教學都要識玩。
- **三種落點**：正中＝**完美**（金光爆閃、連擊加分、每三個完美蒸籠會變返大少少更穩）；疊歪＝**削邊**（削走突出部分，蒸籠越疊越細）；疊空＝**塌塔**，成座蒸籠散落茶樓。
- **十款點心**：蝦餃、燒賣、叉燒包、流沙包、蛋撻、馬拉糕、鳳爪、腸粉、春卷、小籠包，全部用 Three.js 幾何體親手砌出，逐款解鎖入**點心圖鑑**。
- **場景會升**：鏡頭隨住蒸籠塔升高，由暖木茶樓（圓枱、熱茶、紅燈籠、裊裊蒸氣）穿過屋頂，最後停喺維港夜空 —— 對岸有國金、中銀大廈、點點樓燈同月亮。
- **三個模式**：無盡疊高（越疊越快）、60 秒極速挑戰、每日同款挑戰（香港時間每日同一個點心序列同擺位，全港同一份卷）。
- **手感細節**：落籠擠壓回彈、蒸籠輕微搖晃、完美金環衝擊波、蒸氣粒子、鏡頭震動。
- **網頁音效**：全部用 Web Audio 即時合成（竹籠聲、金鈴、塌塔聲），無任何音效檔案，可靜音。
- **本地紀錄**：每個模式最佳分、每日榜、圖鑑解鎖進度同靜音設定全部存 localStorage。
- **手機優先版面**：`390×844`、`980×1400`（手機桌面版網站）、`1440×900` 三個視口都逐個測試過。

| 模式 | 玩法 | 特色 |
| --- | --- | --- |
| 無盡疊高 Endless Tower | 一直疊，越快越難 | 每 10 層有獎金，考穩定 |
| 60 秒極速 60s Speed Stack | 一分鐘內疊到最多 | 速度較快，考節奏 |
| 每日同款 Daily Challenge | 全港同一個序列 | 種子由香港日期決定，公平比併 |

## 操作 · Controls

| 動作 | 桌面 | 手機 |
| --- | --- | --- |
| 落籠 | 點擊 / `空白鍵` / `Enter` / `↓` | 撳畫面 |
| 暫停 | `Esc` / `P` | 右上角暫停鍵 |

## 開發 · Development

需要 Node.js 22.12 或以上（Next 15 + Tailwind 4 用 `require(ESM)`）。Node 22.11 就要加 `NODE_OPTIONS=--experimental-require-module` 先跑到 production build。

```bash
npm install
npm run dev        # http://127.0.0.1:3000
npm run build && npm start
npm run lint
npm run typecheck
npm test           # Vitest：24 個規則單元測試
npm run test:e2e   # Playwright：3 個視口 × 8 個流程測試
```

## 專案結構 · Structure

```
src/
  app/                 Next.js App Router（版面、全域樣式、首頁）
  components/          標題畫面、HUD、暫停、結果、點心圖鑑、玩法
  lib/game/
    constants.ts       十款點心資料 + 全部數值調校
    engine.ts          StackRun 狀態機：對位判定、計分、連擊、每日種子（純邏輯，無 Three.js）
    rng.ts             mulberry32、香港日期 key、三角波
    storage.ts         localStorage 存檔（高分、每日榜、圖鑑）
    audio.ts           Web Audio 合成音效
  lib/scene/
    GameScene.ts       場景、鏡頭、粒子、落籠動畫、塌塔
    environment.ts     茶樓、燈籠、蒸氣、維港天際線
    steamer.ts         竹蒸籠（紋理 + 內籠 + 點心）
    dimsum.ts          十款點心 3D 模型 + 圖鑑縮圖渲染
    textures.ts        程序化 canvas 紋理（竹、木、紙、窗燈）
tests/engine.test.ts   Vitest 單元測試
e2e/dimsum.spec.ts     Playwright 瀏覽器測試
```

## 測試備註 · Test notes

Headless Chromium 用 SwiftShader 軟件渲染 WebGL，幀率遠低於真機（通常只有 1–3 fps），所以自動測試只驗證畫面有正常渲染、冇 console error、遊戲流程同版面，唔會驗證幀率。真機（手機 Chrome / 桌面瀏覽器）為 60fps 目標。

## License

MIT © 2026 Jacky
