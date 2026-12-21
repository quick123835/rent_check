// lib/store.js
// 合約健檢三個頁面（上傳 → 確認 → 報告）之間傳遞資料，以及呼叫 API 的共用函式
// 頁面之間共用的暫存資料
// - 上傳的檔案只放在記憶體（重新整理就消失），兌現「不保存合約」的承諾
// - 文字與結果放 sessionStorage，關閉分頁即清除

// 模組層級變數：在同一個分頁內換頁（client-side navigation）時會保留，重新整理就清空
let uploadedFiles = [];

export const getFiles = () => uploadedFiles;
export const setFiles = (files) => {
  uploadedFiles = files;
};

const KEY_TEXT = "rent-check:text";
const KEY_RESULT = "rent-check:result";

// 讀取 sessionStorage 並解析 JSON；在伺服器端或資料損壞時回傳 null
function read(key) {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}

// 寫入 sessionStorage（存成 JSON 字串）
function write(key, value) {
  sessionStorage.setItem(key, JSON.stringify(value));
}

export const getText = () => read(KEY_TEXT) ?? "";
export const setText = (text) => write(KEY_TEXT, text);
export const getResult = () => read(KEY_RESULT);
export const setResult = (result) => write(KEY_RESULT, result);

// 前端最多等 AI 多久（略長於 API 的 maxDuration），避免畫面無限轉圈
const TIMEOUT_MS = 150_000;

// 呼叫自己的 API：送出 JSON，失敗時丟出帶有中文訊息的 Error（給畫面顯示）
export async function postJSON(url, body) {
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS), // 時間到自動中止請求
    });
  } catch (e) {
    if (e.name === "TimeoutError") throw new Error("AI 回應逾時，請減少頁數或稍後再試。");
    throw new Error("無法連線到伺服器，請確認網路或開發伺服器是否啟動。");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "發生錯誤，請稍後再試。");
  return data;
}
