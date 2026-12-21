/**
 * API 測試共用工具
 */

/** 建立一個 POST JSON 的 Request */
export const jsonRequest = (body) =>
  new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

/** 設定使用 Gemini（假金鑰；搭配 mock 的適配器，不會真的呼叫） */
export const useGemini = () => {
  process.env.AI_PROVIDER = "gemini";
  process.env.GEMINI_API_KEY = "test-key";
};

export const clearAIEnv = () => {
  delete process.env.AI_PROVIDER;
  delete process.env.GEMINI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.USE_MOCK_DATA;
};
