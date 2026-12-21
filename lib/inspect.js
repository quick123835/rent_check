/**
 * lib/inspect.js
 * 把 AI 看房照片檢查的結果（findings）套用到清單勾選紀錄
 * 抽成純函式，方便單元測試（使用處：app/checklist/page.js）
 */
import { CHECKLIST } from "./checklist-data";

const SEVERITY = ["red", "yellow", "green"];
const STATUS_BY_LEVEL = { red: "issue", yellow: "ask", green: "ok" };

/**
 * @param {object} prev     目前的勾選紀錄 { [itemId]: { status, note, photo, ai } }
 * @param {Array}  findings AI 回傳的發現
 * @param {Array}  photos   上傳的照片（用 photoIndex 對應預覽圖）
 * @returns 新的勾選紀錄（不會修改 prev）
 *
 * 規則：
 * - 同一項目有多個發現時，以最嚴重的為準（red > yellow > green）
 * - 使用者自己標過的項目不覆蓋；之前由 AI 標的可以被新結果更新
 * - checklistItemId 為 none 的發現不寫入清單
 */
export function mergeInspectAnswers(prev, findings, photos = []) {
  const next = { ...prev };
  const sorted = [...findings].sort((a, b) => SEVERITY.indexOf(a.level) - SEVERITY.indexOf(b.level));
  const touched = new Set();
  for (const f of sorted) {
    const id = f.checklistItemId;
    if (id === "none" || touched.has(id)) continue;
    if (prev[id]?.status && !prev[id]?.ai) continue; // 使用者自己標的，不動
    touched.add(id);
    next[id] = {
      status: STATUS_BY_LEVEL[f.level],
      note: f.level === "yellow" ? f.suggestion : f.title,
      photo: photos[f.photoIndex - 1]?.preview,
      ai: true,
    };
  }
  return next;
}

/** 找出第一個有 AI 標記問題（非 green、有對應項目）的分類 id，用來自動展開；沒有則回傳 null */
export function firstIssueSectionId(findings) {
  const firstIssue = findings.find((f) => f.checklistItemId !== "none" && f.level !== "green");
  if (!firstIssue) return null;
  return CHECKLIST.find((s) => s.items.some((it) => it.id === firstIssue.checklistItemId))?.id ?? null;
}
