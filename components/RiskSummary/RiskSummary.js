/**
 * components/RiskSummary
 * 健檢總覽：紅黃綠各幾條、整體摘要、合約中沒寫到的應記載事項
 *
 * props：summary、clauses、missingItems（都來自 /api/analyze）
 */
import styles from "./RiskSummary.module.scss";

export default function RiskSummary({ summary, clauses, missingItems }) {
  // 計算某個燈號有幾條
  const count = (level) => clauses.filter((c) => c.level === level).length;

  return (
    <aside className={styles.box}>
      <h2 className={styles.heading}>健檢總覽</h2>

      <div className={styles.counts}>
        <div className={`${styles.count} ${styles.red}`}>
          <strong>{count("red")}</strong>
          <span>違反規範</span>
        </div>
        <div className={`${styles.count} ${styles.yellow}`}>
          <strong>{count("yellow")}</strong>
          <span>建議確認</span>
        </div>
        <div className={`${styles.count} ${styles.green}`}>
          <strong>{count("green")}</strong>
          <span>符合規範</span>
        </div>
      </div>

      <p className={styles.summary}>{summary}</p>

      {missingItems?.length > 0 && (
        <div className={styles.missing}>
          <h3>⚠️ 合約中沒寫到</h3>
          <ul>
            {missingItems.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}
