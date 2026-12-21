# 租安心｜AI 租約健檢

拍照上傳租約，AI 依內政部「住宅租賃定型化契約應記載及不得記載事項」逐條檢查；看房時拍照讓 AI 找出看得見的問題，再搭配人工清單確認。

## 技術

- Next.js（App Router）＋ JavaScript
- Sass（SCSS Modules），mobile-first RWD
- AI 可切換：Gemini（`@google/genai`，有免費額度）或 Claude（`@anthropic-ai/sdk`），搭配 Zod 結構化輸出

## 開始

```bash
npm install
cp .env.example .env.local   # 選擇 AI_PROVIDER 並填入對應的金鑰
npm run dev                  # http://localhost:3000
npm test                     # 執行測試（npm run test:watch 監看、npm run test:coverage 覆蓋率）
```

| 環境變數 | 說明 |
|---|---|
| `AI_PROVIDER` | `gemini`（預設）或 `claude` |
| `GEMINI_API_KEY` | 到 [Google AI Studio](https://aistudio.google.com/apikey) 免費申請 |
| `ANTHROPIC_API_KEY` | 到 [Claude Console](https://platform.claude.com) 申請（付費） |
| `GEMINI_MODEL` / `CLAUDE_MODEL` | 選填，覆蓋預設模型 |
| `USE_MOCK_DATA` | 設成 `true` 時不呼叫 AI，一律回傳示範資料（額度用完時用來測試畫面） |

`USE_MOCK_DATA=true`，或選到的那一家沒有金鑰時，三支 API 都會回傳示範資料（`lib/mock.js`），可以先開發與展示畫面。示範資料取自 E2E 測試時 Gemini 的實際回應（虛構的合約與房間照片），改完 `.env.local` 後重新啟動 `npm run dev` 即可切換。

> ⚠️ Gemini 免費方案的資料可能被 Google 用於改善服務，示範時請用範例合約；使用 Gemini 時頁尾會自動顯示提醒。

## 檔案結構

```
rent-check/
├─ app/                              頁面與 API（Next.js App Router：資料夾 = 網址）
│  ├─ layout.js                      全站版型：導覽列、頁尾免責聲明
│  ├─ globals.scss                   全站樣式與共用 class（.btn、.container、.bottom-bar…）
│  ├─ page.js                        首頁 /
│  ├─ contract/                      合約健檢（三個步驟）
│  │  ├─ page.js                     ① /contract          上傳照片或 PDF
│  │  ├─ confirm/page.js             ② /contract/confirm  確認、修改辨識文字
│  │  ├─ result/page.js              ③ /contract/result   健檢報告
│  │  └─ contract.module.scss        三個頁面共用的樣式
│  ├─ checklist/                     看房檢查 /checklist（AI 拍照 ＋ 人工清單）
│  └─ api/                           後端 API（只在伺服器執行，API key 不會外流）
│     ├─ extract/route.js            POST 照片／PDF → 合約文字
│     ├─ analyze/route.js            POST 合約文字 → 逐條健檢結果
│     └─ inspect/route.js            POST 看房照片 → 問題清單（對應到清單項目）
│
├─ components/                       UI 元件（每個元件一個資料夾：.js ＋ .module.scss）
│  ├─ StepIndicator/                 合約健檢的步驟條
│  ├─ UploadDropzone/                上傳區（拍照、選檔、拖曳、縮圖），合約與看房共用
│  ├─ ClauseCard/                    健檢報告的單條結果卡片
│  ├─ RiskSummary/                   健檢總覽（紅黃綠數量、缺漏事項）
│  ├─ PhotoInspector/                AI 拍照檢查區塊與問題卡片
│  └─ ChecklistItem/                 看房清單的單一項目
│
├─ lib/                              共用邏輯與資料
│  ├─ ai/                            AI 共用模組（API 只引用這裡，換廠商不用改程式）
│  │  ├─ index.js                    generateText、generateJSON：依設定轉給對應的適配器
│  │  ├─ config.js                   讀 AI_PROVIDER 與金鑰，決定 gemini / claude / mock
│  │  ├─ gemini.js                   Gemini 適配器（Interactions API，store: false）
│  │  ├─ claude.js                   Claude 適配器（messages.parse + Zod）
│  │  └─ errors.js                   統一錯誤格式與中文訊息
│  ├─ rules.js                       合約健檢規則（法規依據）→ 放進 AI 的 system prompt
│  ├─ schemas.js                     AI 回傳格式（Zod）：ResultSchema、InspectSchema
│  ├─ checklist-data.js              看房清單資料；visual: true 的項目交給 AI 判讀
│  ├─ inspect.js                     AI 看房結果套用到清單（純函式，方便測試）
│  ├─ contract-text.js               合約字數上下限與提示文字（前後端共用）
│  ├─ redact.js                      合約個資遮蔽：姓名、身分證、電話、地址等換成〔…〕
│  ├─ mock.js                        示範資料（沒有 API key 時使用）
│  ├─ image.js                       前端圖片壓縮、轉 base64
│  ├─ store.js                       頁面之間暫存資料、呼叫 API 的 postJSON
│  └─ useMounted.js                  判斷是否已在瀏覽器掛載（安全讀取 storage）
│
├─ styles/                           Sass 共用設定
│  ├─ _variables.scss                顏色、斷點、圓角等變數
│  ├─ _mixins.scss                   RWD 斷點 mixin（md、lg）與 card 樣式
│  └─ _index.scss                    打包上面兩個，元件用 @use "../../styles" as *;
│
├─ __tests__/                        Jest 測試（lib、api、components，結構對應原始碼）
├─ jest.config.js                    Jest 設定（next/jest）
├─ jest.env.js                       測試前清掉 AI 金鑰，避免真的呼叫 AI
├─ jest.setup.js                     載入 @testing-library/jest-dom
├─ .env.example                      環境變數範本（複製成 .env.local）
├─ jsconfig.json                     路徑別名：@/ 代表專案根目錄
└─ next.config.mjs                   Next.js 設定
```

## 資料流程

### 合約健檢

```
上傳頁 ──(照片 base64)──▶ /api/extract ──▶ Claude 辨識文字
   │                                        │
   ▼                                        ▼
確認頁（使用者修正錯字）──(文字)──▶ /api/analyze ──▶ Claude 依 rules.js 比對
                                              │      （Zod 固定輸出格式）
                                              ▼
                                         報告頁（紅 → 黃 → 綠）
```

### 看房檢查

```
① AI 拍照檢查 ──(照片)──▶ /api/inspect ──▶ Claude 找出看得見的問題
                                              │
                    checklistItemId 對應清單項目 ▼
② 現場清單：自動標記（紅→有問題、黃→待問房東、綠→OK）＋ 人工勾選照片看不出的項目
                                              │
                                              ▼
                              摘要：簽約前要問房東的問題
```

## 資料保存（隱私）

| 資料 | 存在哪裡 | 何時清除 |
|---|---|---|
| 合約照片、看房照片 | 記憶體 | 重新整理頁面 |
| 合約文字、健檢結果 | sessionStorage | 關閉分頁 |
| 看房勾選紀錄（不含照片） | localStorage | 按「清除紀錄」 |

伺服器不保存任何檔案，只轉送給 AI 分析（Gemini 設定 `store: false`）。

**個資遮蔽**（`lib/redact.js`）：姓名、身分證字號、電話、Email、銀行帳號、出生日期、地址門牌會換成 `〔出租人姓名〕`、`〔地址〕` 這類標記（地址保留縣市、鄉鎮區）。

- `/api/extract` 辨識完的文字先遮蔽才回傳，瀏覽器裡存的就是遮蔽後的版本
- 確認頁偵測到貼上的文字含個資時會提示，送出前自動遮蔽
- `/api/analyze` 送給 AI 前再遮蔽一次，避免直接呼叫 API 時漏掉
- 限制：照片辨識（OCR）那一步 AI 仍會看到原始照片；姓名只認得「出租人：王大明」這類有標籤的寫法

> `lib/rules.js` 的條文請在正式使用前對照全國法規資料庫的最新版本確認。

## 切換 AI

所有 AI 呼叫都經過 `lib/ai/index.js`：

```
API route ──▶ generateJSON({ system, parts, schema })
                 │
                 ├─ AI_PROVIDER=gemini ──▶ lib/ai/gemini.js ──▶ Gemini
                 └─ AI_PROVIDER=claude ──▶ lib/ai/claude.js ──▶ Claude
```

- 輸入統一用 `parts`（文字、圖片、PDF），各適配器負責轉成自家格式
- 輸出統一用 Zod schema 驗證，前端拿到的格式不會因為換 AI 而改變
- 新增其他 AI：在 `lib/ai/` 加一個適配器，並登記到 `config.js` 與 `index.js`

## 測試

使用 Jest ＋ React Testing Library，**測試不會呼叫真的 AI**：

- `jest.env.js` 會清掉 `.env.local` 裡的金鑰（next/jest 預設會載入它）
- AI 相關測試一律 mock 掉 SDK 或適配器，只驗證送出的參數與回傳處理

| 資料夾 | 測什麼 |
|---|---|
| `__tests__/lib` | 規則表、Zod schema、清單資料、AI 結果套用、暫存與 postJSON、供應商選擇、錯誤訊息、Gemini／Claude 適配器 |
| `__tests__/api` | 三支 API 的輸入驗證、示範模式、呼叫 AI 的參數、錯誤狀態碼 |
| `__tests__/components` | 條款卡片、總覽、步驟、清單項目、上傳區、AI 拍照檢查 |

伺服器端測試在檔案開頭加 `@jest-environment node`，其他預設在 jsdom 執行。
圖片壓縮需要 canvas（jsdom 沒有），這部分以瀏覽器實測為主。
