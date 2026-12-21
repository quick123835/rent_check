/**
 * lib/ai/config.js
 * 決定這次要呼叫 Gemini 還是回傳示範資料（只讀環境變數，不載入 SDK，頁面也可以安全引用）
 *
 * 環境變數：
 * - GEMINI_API_KEY：Gemini 金鑰（Google AI Studio 免費申請）
 * - USE_MOCK_DATA：設成 true 時一律使用示範資料，不呼叫 AI（額度用完時也能測試畫面）
 * 沒有金鑰時，也會自動改用示範資料（mock）
 */

// USE_MOCK_DATA=true（或 1）時強制使用示範資料
export const isMockDataForced = () => ["true", "1"].includes((process.env.USE_MOCK_DATA || "").trim().toLowerCase());

// 回傳 "gemini" 或 "mock"
export function getProvider() {
  if (isMockDataForced()) return "mock";
  return process.env.GEMINI_API_KEY ? "gemini" : "mock";
}

export const isMockMode = () => getProvider() === "mock";

// 給畫面顯示的名稱：「Gemini」或「示範資料」
export const getProviderLabel = () => (isMockMode() ? "示範資料" : "Gemini");
