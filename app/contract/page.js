// app/contract/page.js → 合約健檢 步驟 1：上傳合約（/contract）
// 上傳照片或 PDF → 呼叫 /api/extract 辨識文字 → 跳到確認頁
"use client";

import { useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import StepIndicator from "@/components/StepIndicator/StepIndicator";
import UploadDropzone from "@/components/UploadDropzone/UploadDropzone";
import { getFiles, setFiles, setText, setResult, postJSON } from "@/lib/store";
import styles from "./contract.module.scss";

// cacheComponents 會保留離開頁面的 state（見 Next 文件 Preserving UI state）
// 用 bfcacheId 當 key：按鈕跳頁（push）時重新建立、從暫存重新讀取；
// 瀏覽器上一頁／下一頁時保留原本的畫面
export default function UploadPage() {
  const { bfcacheId } = useRouter();
  return <UploadContent key={bfcacheId} />;
}

function UploadContent() {
  const router = useRouter();
  // 從確認頁返回時，保留已上傳的檔案
  const [files, setLocalFiles] = useState(() => getFiles());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 跳到下一頁時 loading 維持 true（避免跳頁前閃一下表單）。
  // cacheComponents 會用 <Activity> 把離開的頁面藏起來並保留 state，
  // 所以在頁面被藏起來時重設，否則按「上一頁」回來會一直顯示 Loading。
  useLayoutEffect(() => () => setLoading(false), []);

  // 同時更新畫面 state 與跨頁暫存
  function updateFiles(next) {
    setLocalFiles(next);
    setFiles(next);
  }

  // 送出照片 → AI 辨識文字 → 跳到確認頁
  async function handleExtract() {
    setError("");
    setLoading(true);
    try {
      // 只送 API 需要的欄位（縮圖 preview 不用送）
      const payload = files.map(({ mediaType, data }) => ({ mediaType, data }));
      const { text } = await postJSON("/api/extract", { files: payload });
      setText(text);
      setResult(null);
      router.push("/contract/confirm");
    } catch (e) {
      setError(e.message);
      setLoading(false);
    }
  }

  // 沒有照片時，直接跳到確認頁貼上文字
  function pasteText() {
    setFiles([]);
    setText("");
    setResult(null);
    router.push("/contract/confirm");
  }

  return (
    <div className="container">
      <StepIndicator current={0} />
      <h1 className="page-title">上傳租約</h1>
      <p className="page-desc">每一頁拍一張照片，或直接上傳 PDF。光線充足、拍正，辨識會更準確。</p>

      {error && <p className="error-box">{error}</p>}

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
          <p>AI 正在辨識 {files.length} 頁合約，約需 10～30 秒…</p>
        </div>
      ) : (
        <>
          <UploadDropzone files={files} onChange={updateFiles} />
          <p className={styles.altLink}>
            手邊有文字檔？<button type="button" onClick={pasteText}>改用貼上文字</button>
          </p>
        </>
      )}

      {/* 手機固定在底部的主要按鈕 */}
      <div className="bottom-bar">
        <div className="inner">
          <button type="button" className="btn btn-primary" disabled={files.length === 0 || loading} onClick={handleExtract}>
            {loading ? "辨識中…" : `開始辨識（${files.length} 頁）`}
          </button>
        </div>
      </div>
    </div>
  );
}
