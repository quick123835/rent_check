/**
 * components/ChecklistItem
 * 看房清單中的單一項目：OK／有問題／待問房東、備註、拍照
 *
 * props：
 * - item：項目資料（lib/checklist-data.js）
 * - value：{ status, note, photo, ai, aiWarning }，ai=true 代表由 AI 自動標記；
 *   aiWarning 是使用者標 OK、但 AI 從照片判斷有問題時留下的提醒
 * - onChange：更新後的 value 交給父層保存
 */
"use client";

import { useRef } from "react";
import { STATUS } from "@/lib/checklist-data";
import styles from "./ChecklistItem.module.scss";

export default function ChecklistItem({ item, value = {}, onChange }) {
  const fileRef = useRef(null);
  const { status, note = "", photo, ai, aiWarning } = value;

  // 合併更新這個項目的資料，交給父層存起來
  function set(patch) {
    onChange({ ...value, ...patch });
  }

  function handlePhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    // 照片只留在這次瀏覽，不上傳也不保存
    set({ photo: URL.createObjectURL(file) });
    e.target.value = "";
  }

  return (
    <li className={`${styles.item} ${status ? styles[status] : ""}`}>
      <p className={styles.text}>
        {item.text}
        {/* 可用照片判讀的項目標 📷 AI；已被 AI 判讀的改標 🤖 */}
        {item.visual && !ai && <span className={styles.visualTag}>📷 AI</span>}
        {ai && <span className={styles.aiTag}>🤖 AI 已判讀</span>}
      </p>

      <div className={styles.row}>
        <div className={styles.statusGroup} role="group" aria-label="檢查結果">
          {Object.entries(STATUS).map(([key, s]) => (
            <button
              key={key}
              type="button"
              className={`${styles.statusBtn} ${status === key ? styles.selected : ""}`}
              aria-pressed={status === key}
              // 使用者手動改過，就不再算是 AI 判讀的結果；AI 的提醒也視為已確認
              onClick={() => set({ status: status === key ? undefined : key, ai: false, aiWarning: undefined })}
            >
              {s.emoji} {s.label}
            </button>
          ))}
        </div>

        <button type="button" className={styles.photoBtn} onClick={() => fileRef.current?.click()} aria-label="拍照記錄">
          📷
        </button>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={handlePhoto} />
      </div>

      {/* 使用者標 OK，但 AI 從照片判斷有問題 */}
      {status === "ok" && aiWarning && (
        <p className={styles.aiWarning}>
          🤖 AI 從照片判斷「{aiWarning.title}」，但你標為 OK，請再確認一次。
        </p>
      )}

      {/* 有問題或待問時，才顯示備註欄 */}
      {(status === "issue" || status === "ask") && (
        <input
          className={styles.note}
          value={note}
          onChange={(e) => set({ note: e.target.value })}
          placeholder={status === "issue" ? "記下問題，例如：浴室天花板有水漬" : "要問房東什麼？"}
        />
      )}

      {/* 照片預覽（手動拍的，或 AI 檢查時上傳的） */}
      {photo && (
        <div className={styles.photoWrap}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="看房照片" />
          <button type="button" onClick={() => set({ photo: undefined })} aria-label="移除照片">
            ✕
          </button>
        </div>
      )}
    </li>
  );
}
