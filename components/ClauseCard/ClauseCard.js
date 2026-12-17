/**
 * components/ClauseCard
 * 健檢報告中的單條結果卡片：標題、燈號、合約原文、白話說明、溝通話術、法規依據
 *
 * props：clause（ResultSchema.clauses 的其中一筆）
 */
import styles from "./ClauseCard.module.scss";

// 燈號對應的顯示文字
const LEVEL_LABEL = {
  red: "🔴 違反規範",
  yellow: "🟡 建議確認",
  green: "🟢 符合規範",
};

export default function ClauseCard({ clause }) {
  const { title, clauseText, level, issue, legalBasis, suggestion } = clause;

  return (
    <article className={`${styles.card} ${styles[level] ?? ""}`}>
      <header className={styles.header}>
        <h3 className={styles.title}>{title}</h3>
        <span className={styles.badge}>{LEVEL_LABEL[level] ?? level}</span>
      </header>

      {/* 合約原文（合約缺漏的項目沒有原文，就不顯示） */}
      {clauseText && <blockquote className={styles.quote}>{clauseText}</blockquote>}

      <p className={styles.issue}>{issue}</p>

      {suggestion && (
        <div className={styles.suggestion}>
          <strong>💬 可以這樣跟房東說</strong>
          <p>{suggestion}</p>
        </div>
      )}

      {legalBasis && <p className={styles.basis}>📘 依據：{legalBasis}</p>}
    </article>
  );
}
