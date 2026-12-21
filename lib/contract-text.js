// lib/contract-text.js
// 合約文字的字數限制：前端提示（確認頁）與 API 檢查（/api/analyze）共用同一組數字

export const MIN_LENGTH = 20; // 太短通常是辨識失敗或貼錯
export const MAX_LENGTH = 30000; // 太長會超過 AI 單次處理的合理範圍

/**
 * 檢查合約文字長度（前後空白不計）
 * @returns {{ ok: boolean, length: number, message: string }}
 *   message：要顯示在輸入框下方的提示；沒有內容時為空字串
 */
export function checkContractText(text) {
  const length = text.trim().length;
  if (length === 0) return { ok: false, length, message: "" };
  if (length < MIN_LENGTH) {
    return { ok: false, length, message: `還差 ${MIN_LENGTH - length} 字才能開始健檢（至少 ${MIN_LENGTH} 字）` };
  }
  if (length > MAX_LENGTH) {
    return { ok: false, length, message: `超過 ${MAX_LENGTH.toLocaleString()} 字上限，請分段檢查` };
  }
  return { ok: true, length, message: `共 ${length.toLocaleString()} 字` };
}
