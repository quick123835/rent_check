/**
 * components/PhotoInspector
 * 看房步驟 1：AI 拍照檢查（上傳照片 → /api/inspect → 顯示問題卡片）
 *
 * props：
 * - photos / onPhotosChange：照片清單（由父層保管，結果卡片才能顯示對應縮圖）
 * - result / onResult：AI 結果；父層收到後會自動寫入清單
 * - marks：父層寫入清單後的統計 { marked, conflicts }（示範資料不寫入，為 null）
 */
"use client";

import { useState } from "react";
import UploadDropzone from "@/components/UploadDropzone/UploadDropzone";
import { postJSON } from "@/lib/store";
import styles from "./PhotoInspector.module.scss";

const MAX_PHOTOS = 6;

const LEVEL_LABEL = {
  red: "🔴 明顯問題",
  yellow: "🟡 需要確認",
  green: "🟢 狀況良好",
};

const ORDER = { red: 0, yellow: 1, green: 2 };

// AI 拍照檢查：上傳看房照片 → AI 找出看得見的問題
export default function PhotoInspector({ photos, onPhotosChange, result, marks, onResult }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 把照片送到 /api/inspect，結果交給父層處理
  async function inspect() {
    setError("");
    setLoading(true);
    try {
      const payload = photos.map(({ mediaType, data }) => ({ mediaType, data }));
      onResult(await postJSON("/api/inspect", { files: payload }));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // 依嚴重程度排序：紅 → 黃 → 綠
  const findings = [...(result?.findings ?? [])].sort((a, b) => (ORDER[a.level] ?? 3) - (ORDER[b.level] ?? 3));

  return (
    <section className={styles.box}>
      <header className={styles.header}>
        <span className={styles.step}>1</span>
        <div>
          <h2>📷 AI 拍照檢查</h2>
          <p>拍下牆角、天花板、浴室、插座、窗戶，AI 幫你找出看得見的問題，並自動標記到下方清單。</p>
        </div>
      </header>

      <UploadDropzone
        files={photos}
        onChange={(next) => {
          onPhotosChange(next);
          setError("");
        }}
        allowPdf={false}
        maxFiles={MAX_PHOTOS}
        icon="🏠"
        hint={`把看房照片拖曳到這裡（最多 ${MAX_PHOTOS} 張），或`}
        mobileHint={`每個角落拍一張，最多 ${MAX_PHOTOS} 張`}
        unit="張"
      />

      {error && <p className="error-box" style={{ marginTop: 12 }}>{error}</p>}

      <button type="button" className={`btn btn-primary btn-block ${styles.inspectBtn}`} disabled={!photos.length || loading} onClick={inspect}>
        {loading ? "AI 檢查中，約需 20～40 秒…" : `🤖 AI 檢查照片（${photos.length} 張）`}
      </button>

      {result && !loading && (
        <div className={styles.result}>
          {result.mock && (
            <p className={styles.mock}>⚠️ 目前是示範資料（未呼叫 AI），結果不是依你的照片分析，也不會標記到下方清單。</p>
          )}
          <p className={styles.summary}>{result.summary}</p>
          {/* 顯示這次是 AI 分析還是示範資料 */}
          {result.provider && <p className={styles.provider}>由 {result.provider} 分析</p>}
          {marks?.marked > 0 && <p className={styles.marked}>✅ 已自動標記 {marks.marked} 個清單項目，請到下方確認。</p>}
          {marks?.conflicts > 0 && (
            <p className={styles.conflict}>⚠️ 有 {marks.conflicts} 個你標為 OK 的項目，AI 從照片判斷有問題，請到下方確認。</p>
          )}

          <ul className={styles.findings}>
            {findings.map((f, i) => {
              // photoIndex 從 1 開始，陣列從 0 開始
              const photo = photos[f.photoIndex - 1];
              return (
                <li key={i} className={`${styles.finding} ${styles[f.level] ?? ""}`}>
                  {photo?.preview && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo.preview} alt={`第 ${f.photoIndex} 張`} className={styles.thumb} />
                  )}
                  <div className={styles.body}>
                    <div className={styles.titleRow}>
                      <h3>{f.title}</h3>
                      <span className={styles.badge}>{LEVEL_LABEL[f.level] ?? f.level}</span>
                    </div>
                    <p className={styles.desc}>
                      <small>第 {f.photoIndex} 張｜</small>
                      {f.description}
                    </p>
                    {f.suggestion && <p className={styles.suggestion}>💬 {f.suggestion}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
