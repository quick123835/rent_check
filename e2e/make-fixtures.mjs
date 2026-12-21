// e2e/make-fixtures.mjs
// 產生手動 E2E 測試用的素材（虛構內容，不含真實個資）：node e2e/make-fixtures.mjs
// 房間照片改用網路上的真實照片，放在 fixtures/photos/，來源與授權見 photos/CREDITS.md
import { writeFileSync } from "node:fs";

const dir = new URL("./fixtures/", import.meta.url);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// 1. 租約（一頁，內含多個違規條款）
const lines = [
  "住宅租賃契約書",
  "",
  "出租人：王大明（以下簡稱甲方）  承租人：陳小華（以下簡稱乙方）",
  "",
  "第一條 租賃標的：台北市中正區範例路 100 號 5 樓之 3，套房一間。",
  "第二條 租賃期間：自民國 116 年 1 月 1 日起至 116 年 12 月 31 日止。",
  "第三條 租金：每月新台幣一萬二千元，乙方應於每月 5 日前匯款支付。",
  "第四條 押金：乙方應於簽約時支付押金新台幣三萬六千元（三個月租金），",
  "        租期屆滿後，甲方得視房屋狀況決定是否返還。",
  "第五條 稅費：房屋稅、地價稅由乙方負擔。",
  "第六條 電費：依獨立電錶計算，每度新台幣八元。",
  "第七條 乙方不得申報租賃費用支出，亦不得將戶籍遷入本房屋。",
  "第八條 租期內乙方提前終止契約者，應賠償甲方三個月租金作為違約金。",
  "第九條 房屋及設備之修繕，不論原因，一律由乙方自行負擔。",
  "第十條 本契約經雙方簽章後生效，乙方同意拋棄契約審閱期。",
  "",
  "立契約書人  甲方：王大明（簽章）    乙方：陳小華（簽章）",
];
const contract = `<svg xmlns="http://www.w3.org/2000/svg" width="1240" height="1100" viewBox="0 0 1240 1100">
<rect width="100%" height="100%" fill="#fffdf7"/>
<g font-family="'Microsoft JhengHei','Noto Sans TC',sans-serif" fill="#222">
${lines.map((l, i) => `<text x="${i === 0 ? 620 : 70}" y="${90 + i * 56}" font-size="${i === 0 ? 44 : 27}" ${i === 0 ? 'text-anchor="middle" font-weight="bold"' : ""}>${esc(l)}</text>`).join("\n")}
</g></svg>`;
writeFileSync(new URL("contract.svg", dir), contract);

// 2. 不是合約的圖（菜單）
const menu = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="700">
<rect width="100%" height="100%" fill="#fff4e0"/>
<g font-family="'Microsoft JhengHei',sans-serif" fill="#5a3200">
<text x="450" y="110" font-size="64" text-anchor="middle" font-weight="bold">小華早餐店</text>
<text x="120" y="240" font-size="40">蘿蔔糕 ……… 35 元</text>
<text x="120" y="320" font-size="40">火腿蛋吐司 … 40 元</text>
<text x="120" y="400" font-size="40">大冰奶 ……… 30 元</text>
<text x="120" y="480" font-size="40">鮪魚蛋餅 …… 45 元</text>
<circle cx="760" cy="580" r="70" fill="#f6b73c"/>
</g></svg>`;
writeFileSync(new URL("not-contract.svg", dir), menu);

// 3. 不支援的格式
writeFileSync(new URL("notes.txt", dir), "這不是圖片也不是 PDF");

// 4. 超過 3MB 的 PDF
writeFileSync(new URL("big.pdf", dir), Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(3.2 * 1024 * 1024, 32)]));
console.log("fixtures ready");
