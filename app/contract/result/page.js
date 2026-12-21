// app/contract/result/page.js → 合約健檢 步驟 3：健檢報告（/contract/result）
// 從 sessionStorage 讀取 /api/analyze 的結果並顯示
"use client";

import { useRouter } from "next/navigation";
import StepIndicator from "@/components/StepIndicator/StepIndicator";
import RiskSummary from "@/components/RiskSummary/RiskSummary";
import ClauseCard from "@/components/ClauseCard/ClauseCard";
import { getResult, setFiles, setText, setResult } from "@/lib/store";
import { useMounted } from "@/lib/useMounted";
import styles from "../contract.module.scss";

// 排序用：紅色最優先
const ORDER = { red: 0, yellow: 1, green: 2 };

// key={bfcacheId}：重新分析後跳回本頁時，重新讀取最新的結果（見 app/contract/page.js 的說明）
export default function ResultPage() {
  const { bfcacheId } = useRouter();
  return <ResultContent key={bfcacheId} />;
}

function ResultContent() {
  const router = useRouter();
  const mounted = useMounted();

  // 清除所有暫存，重新開始
  function restart() {
    setFiles([]);
    setText("");
    setResult(null);
    router.push("/contract");
  }

  // sessionStorage 只能在瀏覽器讀取，掛載後才渲染
  if (!mounted) return null;
  const result = getResult();

  // 直接打開網址、沒有結果時
  if (!result) {
    return (
      <div className="container">
        <p className="page-desc">還沒有健檢結果。</p>
        <button type="button" className="btn btn-primary" onClick={restart}>
          開始健檢
        </button>
      </div>
    );
  }

  // 依燈號排序，紅色排最前面
  const clauses = [...(result.clauses ?? [])].sort((a, b) => (ORDER[a.level] ?? 3) - (ORDER[b.level] ?? 3));

  return (
    <div className="container">
      <StepIndicator current={2} />
      <h1 className="page-title">健檢報告</h1>
      <p className="page-desc">
        紅色優先處理，簽約前和房東確認清楚。
        {/* 顯示這次是哪一家 AI 分析的 */}
        {result.provider && <small>（由 {result.provider} 分析）</small>}
      </p>

      {result.mock && (
        <p className={styles.mockNotice}>
          ⚠️ 目前是示範資料（尚未設定 AI 金鑰），結果不是依你的合約分析。
        </p>
      )}

      <div className={styles.resultLayout}>
        <div className={styles.summaryCol}>
          <RiskSummary summary={result.summary} clauses={clauses} missingItems={result.missingItems} />
        </div>
        <div className={styles.clauseList}>
          {clauses.map((c, i) => (
            <ClauseCard key={i} clause={c} />
          ))}
        </div>
      </div>

      <div className="bottom-bar">
        <div className="inner">
          <button type="button" className="btn" onClick={() => router.push("/contract/confirm")}>
            ← 修改文字
          </button>
          <button type="button" className="btn btn-primary" onClick={restart}>
            檢查另一份
          </button>
        </div>
      </div>
    </div>
  );
}
