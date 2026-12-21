/**
 * lib/ai/errors.js
 * 統一的錯誤格式：不論是哪一家 AI 出錯，API route 都回傳同樣格式的中文訊息
 */

// 可以直接顯示給使用者看的錯誤（帶 HTTP 狀態碼）
export class AIError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = "AIError";
    this.status = status;
  }
}

// 依 HTTP 狀態碼（與原始錯誤訊息）轉成中文訊息；兩家 SDK 的錯誤物件都有 status 欄位
// cause：原始錯誤，會一起印在伺服器 log，方便除錯
export function fromStatus(status, providerLabel, cause) {
  // 錯誤細節可能在 message 或 body（Gemini 把原始回應放在 body）
  const raw = `${cause?.message ?? ""} ${cause?.body ?? ""}`;
  // Gemini 的金鑰錯誤回傳 400，要看訊息內容才分得出來
  const keyInvalid = status === 401 || status === 403 || (status === 400 && /API_KEY_INVALID|api.?key/i.test(raw));
  const err = build(status, providerLabel, keyInvalid);
  err.cause = cause;
  return err;
}

function build(status, providerLabel, keyInvalid) {
  if (keyInvalid) {
    // 使用者看到的訊息不提伺服器設定檔；給開發者的提示（hint）只印在伺服器 log
    const err = new AIError("AI 服務設定有誤，暫時無法使用，請稍後再試或聯絡網站管理員。", 500);
    err.hint = `${providerLabel} API key 無效或沒有權限，請檢查 .env.local。`;
    return err;
  }
  if (status === 429) {
    return new AIError("AI 使用量已達上限（免費方案有每分鐘／每日次數限制），請稍後再試。", 429);
  }
  if (status === 400) {
    return new AIError(`${providerLabel} 無法處理這個請求（可能是模型名稱或檔案格式有誤）。`, 502);
  }
  return new AIError(`AI 服務發生錯誤（${status ?? "連線失敗"}），請稍後再試。`, 502);
}

// 在 API route 的 catch 中使用：把任何錯誤轉成 JSON 回應
export function toErrorResponse(err) {
  // 完整錯誤（含原始錯誤 cause）只印在伺服器 log，不回傳給前端
  if (err?.hint) console.error(`[AI 設定] ${err.hint}`);
  console.error(err, err?.cause ?? "");
  if (err instanceof AIError) {
    return Response.json({ error: err.message }, { status: err.status });
  }
  return Response.json({ error: "伺服器發生錯誤，請稍後再試。" }, { status: 500 });
}
