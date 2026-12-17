// app/page.js → 首頁（/）
// 產品介紹，以及「合約健檢」「看房檢查」兩個功能入口
import Link from "next/link";
import styles from "./page.module.scss";

export default function Home() {
  return (
    <div className="container">
      {/* 主標語 */}
      <section className={styles.hero}>
        <h1 className={styles.title}>
          租屋前，<br className={styles.br} />
          先讓 AI 幫你看一遍
        </h1>
        <p className={styles.desc}>
          拍下租約，AI 依內政部規範逐條檢查押金、報稅、修繕等常見地雷，還附上跟房東溝通的話術。
        </p>
      </section>

      {/* 兩大功能入口 */}
      <section className={styles.cards}>
        <Link href="/contract" className={`${styles.card} ${styles.main}`}>
          <span className={styles.emoji}>📑</span>
          <h2>合約健檢</h2>
          <p>拍照或上傳 PDF，3 步驟找出不合理條款。</p>
          <span className={styles.cta}>開始健檢 →</span>
        </Link>

        <Link href="/checklist" className={styles.card}>
          <span className={styles.emoji}>🔍</span>
          <h2>看房檢查清單</h2>
          <p>看房時逐項打勾拍照，整理出簽約前要問房東的問題。</p>
          <span className={styles.cta}>打開清單 →</span>
        </Link>
      </section>

      {/* 產品特色 */}
      <section className={styles.features}>
        <div>
          <strong>📘 有法源依據</strong>
          <p>依「住宅租賃定型化契約應記載及不得記載事項」比對。</p>
        </div>
        <div>
          <strong>💬 給你話術</strong>
          <p>每個問題都附上可以直接跟房東說的建議。</p>
        </div>
        <div>
          <strong>🔒 不保存檔案</strong>
          <p>合約只用於本次分析，關閉頁面即清除。</p>
        </div>
      </section>
    </div>
  );
}
