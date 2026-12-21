/**
 * app/layout.js
 * 全站共用版型：每一頁都會包在這裡面
 * 載入全站樣式（globals.scss），並放置導覽列與免責聲明
 */
import Link from "next/link";
import "./globals.scss";
import styles from "./layout.module.scss";
// 只讀環境變數，不會載入 AI SDK
import { getProvider } from "@/lib/ai/config";

// 網頁標題與描述（瀏覽器分頁、SEO、分享預覽）
export const metadata = {
  title: "租安心｜AI 租約健檢",
  description: "拍照上傳租約，AI 依內政部規範逐條檢查，並提供看房檢查清單。",
};

// 手機版必要設定：寬度跟著裝置
export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2f6f5e",
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-Hant">
      <body>
        {/* 全站共用的頂部導覽列 */}
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <Link href="/" className={styles.logo}>
              🏠 租安心
            </Link>
            <nav className={styles.nav}>
              <Link href="/contract">合約健檢</Link>
              <Link href="/checklist">看房清單</Link>
            </nav>
          </div>
        </header>

        {/* 各頁面的內容會放在這裡 */}
        <main>{children}</main>

        {/* 免責聲明與隱私說明 */}
        <footer className={styles.footer}>
          <p>
            本服務僅供參考，不構成法律意見。實際權利義務請以法規及專業人士意見為準。
          </p>
          <p>
            上傳的合約僅用於本次分析，系統不會保存檔案。租屋糾紛可洽各縣市政府地政局、消保官或法律扶助基金會。
          </p>
          {/* 使用 Gemini 免費方案時，誠實揭露資料可能被用於改善服務 */}
          {getProvider() === "gemini" && (
            <p>目前使用 Gemini 免費方案，上傳內容可能被 Google 用於改善服務，請勿上傳含真實個資的合約。</p>
          )}
        </footer>
      </body>
    </html>
  );
}
