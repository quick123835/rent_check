/**
 * lib/ai/index.js
 * AI 共用入口：API route 只引用這個檔案，不直接碰任何一家的 SDK
 * 換 AI 廠商只要改環境變數 AI_PROVIDER，程式碼不用動
 *
 * 共用的輸入格式（parts）：
 *   { type: "text", text }
 *   { type: "image", mediaType, data(base64) }
 *   { type: "pdf", data(base64) }
 *
 * 提供兩個函式：
 * - generateText({ system, parts, effort })  → 字串
 * - generateJSON({ system, parts, schema })  → 符合 Zod schema 的物件
 */
import { getProvider } from "./config";
import { AIError } from "./errors";
import * as claude from "./claude";
import * as gemini from "./gemini";

const ADAPTERS = { claude, gemini };

function adapter() {
  const provider = getProvider();
  // 正常情況下 API route 會先檢查 isMockMode()，不會走到這裡
  if (provider === "mock") throw new AIError("尚未設定 AI 金鑰。", 500);
  return ADAPTERS[provider];
}

export const generateText = (options) => adapter().generateText(options);
export const generateJSON = (options) => adapter().generateJSON(options);

export { getProvider, getProviderLabel, isMockMode } from "./config";
export { AIError, toErrorResponse } from "./errors";
