/**
 * components/AiNotice
 * 頁尾的 AI 使用說明（伺服器元件）
 *
 * 用 connection() 等到有使用者請求時才決定內容，不在 build 時固定成靜態文字，
 * 所以改 USE_MOCK_DATA 或金鑰後重新啟動伺服器就會更新，不必重新 build。
 * 使用處要包在 <Suspense> 裡（cacheComponents 模式的要求）。
 */
import { connection } from "next/server";
// 只讀環境變數，不會載入 AI SDK
import { getProvider } from "@/lib/ai/config";

export default async function AiNotice() {
  await connection();
  if (getProvider() === "mock") {
    return <p>目前是示範模式，不會呼叫 AI，健檢與看房結果都是固定的示範資料。</p>;
  }
  // 使用 Gemini 免費方案時，誠實揭露資料可能被用於改善服務
  return <p>目前使用 Gemini 免費方案，上傳內容可能被 Google 用於改善服務，請勿上傳含真實個資的合約。</p>;
}
