// app/contract/confirm/page.js → 合約健檢 步驟 2：確認文字（/contract/confirm）
// 對照照片修正 AI 辨識的文字（也可以直接貼上文字）→ 呼叫 /api/analyze → 跳到報告頁
"use client";

import { useId, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import StepIndicator from "@/components/StepIndicator/StepIndicator";
import { getFiles, getText, setText, setResult, postJSON } from "@/lib/store";
import { SAMPLE_CONTRACT } from "@/lib/mock";
import { checkContractText } from "@/lib/contract-text";
import { redactContract, describeCounts } from "@/lib/redact";
import { useMounted } from "@/lib/useMounted";
import styles from "../contract.module.scss";

// sessionStorage 只能在瀏覽器讀取，等掛載後再渲染內容
// key={bfcacheId}：按鈕跳頁時重新讀取暫存；瀏覽器上一頁／下一頁時保留編輯中的文字
export default function ConfirmPage() {
  const { bfcacheId } = useRouter();
  return useMounted() ? <ConfirmContent key={bfcacheId} /> : null;
}

function ConfirmContent() {
  const router = useRouter();
  const [text, setLocalText] = useState(() => getText());
  const [previews] = useState(() => getFiles().filter((f) => f.preview).map((f) => f.preview));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const hintId = useId();
  // 字數檢查：不符合時停用按鈕，並在輸入框下方說明原因
  const check = checkContractText(text);
  // 個資偵測：貼上的文字可能還沒遮蔽，提示使用者並在送出前自動遮蔽
  const pii = redactContract(text);

  // 跳到下一頁時 loading 維持 true（避免跳頁前閃一下表單）。
  // cacheComponents 會用 <Activity> 把離開的頁面藏起來並保留 state，
  // 所以在頁面被藏起來時重設，否則按「上一頁」回來會一直顯示 Loading。
  useLayoutEffect(() => () => setLoading(false), []);

  // 修改文字時同步存到 sessionStorage，返回時不會遺失
  function update(value) {
    setLocalText(value);
    setText(value);
  }

  // 送出文字 → AI 健檢 → 跳到報告頁
  async function handleAnalyze() {
    setError("");
    setLoading(true);
    // 送出前遮蔽個資，並更新輸入框（返回時看到的就是實際送出的內容）
    const safeText = pii.text;
    if (pii.total > 0) update(safeText);
    try {
      const result = await postJSON("/api/analyze", { contractText: safeText });
      setResult(result);
      router.push("/contract/result");
    } catch (e) {
      setError(e.message);
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <StepIndicator current={1} />
      <h1 className="page-title">確認合約文字</h1>
      <p className="page-desc">請對照照片檢查辨識結果，有錯字可以直接修改，健檢會更準確。</p>

      {error && <p className="error-box">{error}</p>}

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
          <p>AI 正在逐條比對規範，約需 20～60 秒…</p>
        </div>
      ) : (
        <div className={previews.length ? styles.confirmGrid : ""}>
          {previews.length > 0 && (
            <div className={styles.previewCol}>
              {previews.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt={`第 ${i + 1} 頁`} />
              ))}
            </div>
          )}
          <div>
            {/* 個資提示：偵測到未遮蔽的個資時顯示數量與「立即遮蔽」按鈕 */}
            {pii.total > 0 ? (
              <p className={styles.privacyWarn} role="status">
                偵測到個資（{describeCounts(pii.counts)}），送出前會自動遮蔽。
                <button type="button" className="btn" onClick={() => update(pii.text)}>
                  立即遮蔽
                </button>
              </p>
            ) : (
              <p className={styles.privacy}>姓名、身分證字號、電話、地址等個資會遮蔽成〔…〕再送給 AI，不影響健檢結果。</p>
            )}
            {/* 上方一列：左邊是說明，右邊是字數提示（放在輸入框上方，手機也看得到） */}
            <div className={styles.tipRow}>
              <p className={styles.tip}>
                {text ? "可直接編輯：" : "貼上合約文字，或"}
                {!text && (
                  <button type="button" className="btn" style={{ minHeight: 32, marginLeft: 8 }} onClick={() => update(SAMPLE_CONTRACT)}>
                    載入範例合約
                  </button>
                )}
              </p>
              <p id={hintId} className={`${styles.hint} ${check.ok ? "" : styles.hintWarn}`} aria-live="polite">
                {check.message}
              </p>
            </div>
            <textarea
              className={styles.textarea}
              value={text}
              onChange={(e) => update(e.target.value)}
              placeholder="第一條 租賃標的…"
              aria-describedby={hintId}
              aria-invalid={Boolean(check.message) && !check.ok}
            />
          </div>
        </div>
      )}

      <div className="bottom-bar">
        <div className="inner">
          <button type="button" className="btn" onClick={() => router.push("/contract")} disabled={loading}>
            ← 重新上傳
          </button>
          <button type="button" className="btn btn-primary" onClick={handleAnalyze} disabled={loading || !check.ok}>
            {loading ? "分析中…" : "開始健檢"}
          </button>
        </div>
      </div>
    </div>
  );
}
