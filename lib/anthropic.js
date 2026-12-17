/**
 * lib/anthropic.js
 * Claude API 的共用設定（只在伺服器端的 API route 使用）
 *
 * - MODEL：統一管理使用的模型
 * - isMockMode：沒有 API key 時改回傳示範資料
 * - getClient：建立並重複使用同一個 Anthropic client
 * - toErrorResponse：把 SDK 錯誤轉成使用者看得懂的訊息
 */
import Anthropic from "@anthropic-ai/sdk";

// 只能在伺服器端（app/api/**/route.js）使用，API key 不會傳到瀏覽器
export const MODEL = "claude-opus-5-5";

// 沒設定 ANTHROPIC_API_KEY 時，API 會回傳示範資料，方便先開發畫面
export const isMockMode = () => !process.env.ANTHROPIC_API_KEY;

// 模組層級的快取：同一個伺服器程序只建立一次 client
let client = null;
export function getClient() {
  // new Anthropic() 會自動讀取環境變數 ANTHROPIC_API_KEY
  if (!client) client = new Anthropic();
  return client;
}

// 把 SDK 錯誤轉成給使用者看的訊息
export function toErrorResponse(err) {
  console.error(err); // 完整錯誤只印在伺服器 log，不回傳給前端
  // 依錯誤類型由細到粗判斷（子類別要寫在 APIError 前面）
  if (err instanceof Anthropic.AuthenticationError) {
    return Response.json({ error: "API key 無效，請檢查 .env.local 的設定。" }, { status: 500 });
  }
  if (err instanceof Anthropic.RateLimitError) {
    return Response.json({ error: "目前使用人數較多，請稍後再試。" }, { status: 429 });
  }
  if (err instanceof Anthropic.APIError) {
    return Response.json({ error: `AI 服務發生錯誤（${err.status ?? "連線失敗"}），請稍後再試。` }, { status: 502 });
  }
  return Response.json({ error: "伺服器發生錯誤，請稍後再試。" }, { status: 500 });
}
