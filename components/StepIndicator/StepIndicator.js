/**
 * components/StepIndicator
 * 合約健檢的步驟條：上傳合約 → 確認文字 → 健檢報告
 *
 * props：current 目前在第幾步（從 0 開始）
 */
import styles from "./StepIndicator.module.scss";

const STEPS = ["上傳合約", "確認文字", "健檢報告"];

export default function StepIndicator({ current }) {
  return (
    <ol className={styles.steps}>
      {STEPS.map((label, i) => {
        // 每一步的狀態：已完成 / 進行中 / 未開始
        const state = i < current ? styles.done : i === current ? styles.active : "";
        return (
          <li key={label} className={`${styles.step} ${state}`}>
            <span className={styles.num}>{i < current ? "✓" : i + 1}</span>
            <span className={styles.label}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
