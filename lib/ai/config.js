/**
 * lib/ai/config.js
 * 決定目前使用哪一家 AI（只讀環境變數，不載入任何 SDK，頁面也可以安全引用）
 *
 * 環境變數：
 * - AI_PROVIDER：gemini 或 claude（預設 gemini）
 * - GEMINI_API_KEY / ANTHROPIC_API_KEY：對應的金鑰
 * 選到的那一家沒有金鑰時，自動改用示範資料（mock）
 */

export const PROVIDERS = {
  gemini: { label: "Gemini", keyEnv: "GEMINI_API_KEY" },
  claude: { label: "Claude", keyEnv: "ANTHROPIC_API_KEY" },
};

// 回傳 "gemini"、"claude" 或 "mock"
export function getProvider() {
  const name = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  const provider = PROVIDERS[name];
  if (!provider) {
    console.warn(`未知的 AI_PROVIDER「${name}」，改用示範資料。可用的值：${Object.keys(PROVIDERS).join("、")}`);
    return "mock";
  }
  return process.env[provider.keyEnv] ? name : "mock";
}

export const isMockMode = () => getProvider() === "mock";

// 給畫面顯示的名稱，例如「Gemini」
export const getProviderLabel = () => PROVIDERS[getProvider()]?.label ?? "示範資料";
