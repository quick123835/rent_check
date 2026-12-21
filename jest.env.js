/**
 * jest.env.js
 * next/jest 會自動載入 .env.local，裡面可能有真的 AI 金鑰。
 * 測試一律清掉，避免測試時真的呼叫 AI（花錢、耗免費額度、結果不穩定）。
 * 需要「有金鑰」情境的測試，自己在測試裡設定假金鑰，並 mock 掉 SDK。
 */
for (const key of ["AI_PROVIDER", "GEMINI_API_KEY", "ANTHROPIC_API_KEY", "GEMINI_MODEL", "CLAUDE_MODEL", "USE_MOCK_DATA"]) {
  delete process.env[key];
}
