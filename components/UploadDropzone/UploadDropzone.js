// components/UploadDropzone
// 上傳區：手機顯示「拍照」按鈕，桌機可拖曳；選好的檔案會先壓縮，再顯示縮圖
"use client";

import { useRef, useState } from "react";
import { prepareFile } from "@/lib/image";
import styles from "./UploadDropzone.module.scss";

// 合約上傳與看房照片共用
// - allowPdf：是否接受 PDF
// - maxFiles：張數上限
// - icon / hint / unit：顯示文字
export default function UploadDropzone({
  files,
  onChange,
  allowPdf = true,
  maxFiles = 10,
  icon = "📄",
  hint = "把合約照片或 PDF 拖曳到這裡，或",
  mobileHint = "每一頁拍一張，可以多頁上傳",
  unit = "頁",
}) {
  // 兩個隱藏的 <input type="file">，由按鈕觸發
  const cameraRef = useRef(null); // 直接開相機
  const pickerRef = useRef(null); // 選擇檔案（可多選）
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const full = files.length >= maxFiles; // 滿了就停用上傳按鈕

  // 處理新加入的檔案：過濾格式 → 檢查張數 → 壓縮 → 加到清單
  async function addFiles(fileList) {
    setError("");
    setBusy(true);
    const added = [];
    let list = Array.from(fileList);
    if (!allowPdf && list.some((f) => f.type === "application/pdf")) {
      setError("這裡只能上傳照片。");
      list = list.filter((f) => f.type !== "application/pdf");
    }
    const room = maxFiles - files.length;
    if (list.length > room) {
      setError(`最多 ${maxFiles} ${unit}，多出的檔案已略過。`);
      list = list.slice(0, Math.max(room, 0));
    }
    for (const file of list) {
      try {
        added.push(await prepareFile(file));
      } catch (e) {
        setError(e.message);
      }
    }
    onChange([...files, ...added]);
    setBusy(false);
  }

  function handleInput(e) {
    if (e.target.files?.length) addFiles(e.target.files);
    e.target.value = ""; // 讓同一張照片可以再選一次
  }

  // 桌機拖曳上傳
  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
  }

  // 移除第 index 個檔案
  function remove(index) {
    onChange(files.filter((_, i) => i !== index));
  }

  return (
    <div>
      <div
        className={`${styles.zone} ${dragging ? styles.dragging : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <div className={styles.icon}>{icon}</div>
        <p className={styles.hint}>
          <span className={styles.desktopOnly}>{hint}</span>
          <span className={styles.mobileOnly}>{mobileHint}</span>
        </p>

        <div className={styles.actions}>
          {/* 手機：直接開相機 */}
          <button type="button" className={`btn btn-primary ${styles.mobileOnly}`} onClick={() => cameraRef.current?.click()} disabled={busy || full}>
            📷 拍照
          </button>
          <button type="button" className="btn" onClick={() => pickerRef.current?.click()} disabled={busy || full}>
            🖼️ 選擇檔案
          </button>
        </div>

        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={handleInput} />
        <input ref={pickerRef} type="file" accept={allowPdf ? "image/*,application/pdf" : "image/*"} multiple hidden onChange={handleInput} />

        {busy && <p className={styles.busy}>處理中…</p>}
      </div>

      {error && <p className="error-box" style={{ marginTop: 12 }}>{error}</p>}

      {/* 已選擇的檔案縮圖，可個別移除 */}
      {files.length > 0 && (
        <ul className={styles.list}>
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className={styles.item}>
              {f.preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.preview} alt={`第 ${i + 1} ${unit}`} className={styles.thumb} />
              ) : (
                <div className={styles.pdf}>PDF</div>
              )}
              <span className={styles.page}>第 {i + 1} {unit}</span>
              <button type="button" className={styles.remove} onClick={() => remove(i)} aria-label={`移除第 ${i + 1} ${unit}`}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
