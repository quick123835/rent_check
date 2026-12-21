/**
 * lib/ai/index.js
 * AI 共用入口：API route 只引用這個檔案，不直接碰 SDK
 * 目前只接 Gemini（免費額度）；要換其他 AI 時，新增一個同樣介面的適配器即可，API route 不用改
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
import { isMockMode } from "./config";
import { AIError } from "./errors";
import * as gemini from "./gemini";

function adapter() {
  // 正常情況下 API route 會先檢查 isMockMode()，不會走到這裡
  if (isMockMode()) throw new AIError("目前是示範模式，沒有呼叫 AI。", 500);
  return gemini;
}

export const generateText = (options) => adapter().generateText(options);
export const generateJSON = (options) => adapter().generateJSON(options);

export { getProvider, getProviderLabel, isMockMode } from "./config";
export { AIError, toErrorResponse } from "./errors";
