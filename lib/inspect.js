/**
 * lib/inspect.js
 * 把 AI 看房照片檢查的結果（findings）套用到清單勾選紀錄
 * 抽成純函式，方便單元測試（使用處：app/checklist/page.js）
 */
import { CHECKLIST } from "./checklist-data";

const SEVERITY = ["red", "yellow", "green"];
const STATUS_BY_LEVEL = { red: "issue", yellow: "ask", green: "ok" };

/**
 * @param {object} prev     目前的勾選紀錄 { [itemId]: { status, note, photo, ai, aiWarning } }
 * @param {Array}  findings AI 回傳的發現
 * @param {object} options
 * @param {Array}  options.photos     上傳的照片（用 photoIndex 對應預覽圖）
 * @param {Set}    options.visibleIds 目前房型看得到的項目 id；沒給就全部都算
 * @returns {{ answers, marked, conflicts }}
 *   answers：新的勾選紀錄（不會修改 prev）
 *   marked：這次由 AI 標記或更新的項目 id
 *   conflicts：AI 認為有問題，但使用者手動標成 OK 的項目 id
 *
 * 規則：
 * - 同一項目有多個發現時，以最嚴重的為準（red > yellow > green）
 * - 使用者自己標過的項目不覆蓋；之前由 AI 標的可以被新結果更新
 * - 使用者標 OK、AI 卻判斷 red／yellow 時，狀態不變，但記下 aiWarning 提醒使用者
 * - checklistItemId 為 none、或目前房型看不到的項目，不寫入清單
 */
export function applyInspectResult(prev, findings, { photos = [], visibleIds } = {}) {
  const answers = { ...prev };
  const marked = [];
  const conflicts = [];
  const sorted = [...findings].sort((a, b) => SEVERITY.indexOf(a.level) - SEVERITY.indexOf(b.level));
  const touched = new Set();
  for (const f of sorted) {
    const id = f.checklistItemId;
    if (!isListed(f, visibleIds) || touched.has(id)) continue;
    touched.add(id); // 只看最嚴重的那一個發現
    const current = prev[id];
    if (current?.status && !current.ai) {
      // 使用者自己標的，不動；但 OK 跟 AI 的判斷衝突時要提醒
      if (current.status === "ok" && f.level !== "green") {
        answers[id] = { ...current, aiWarning: { level: f.level, title: f.title } };
        conflicts.push(id);
      }
      continue;
    }
    answers[id] = {
      status: STATUS_BY_LEVEL[f.level],
      note: f.level === "yellow" ? f.suggestion : f.title,
      photo: photos[f.photoIndex - 1]?.preview,
      ai: true,
    };
    marked.push(id);
  }
  return { answers, marked, conflicts };
}

/** 只回傳新的勾選紀錄（舊的呼叫方式） */
export function mergeInspectAnswers(prev, findings, photos = []) {
  return applyInspectResult(prev, findings, { photos }).answers;
}

/** 這個發現能不能寫進清單：有對應項目，且目前房型看得到 */
export function isListed(finding, visibleIds) {
  const id = finding.checklistItemId;
  return id !== "none" && (!visibleIds || visibleIds.has(id));
}

/** 找出第一個有 AI 標記問題（非 green、有對應項目、目前房型看得到）的分類 id，用來自動展開；沒有則回傳 null */
export function firstIssueSectionId(findings, visibleIds) {
  const firstIssue = findings.find((f) => isListed(f, visibleIds) && f.level !== "green");
  if (!firstIssue) return null;
  return CHECKLIST.find((s) => s.items.some((it) => it.id === firstIssue.checklistItemId))?.id ?? null;
}
