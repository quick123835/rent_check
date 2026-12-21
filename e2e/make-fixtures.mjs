// e2e/make-fixtures.mjs
// 產生手動 E2E 測試用的素材（虛構內容，不含真實個資）：node e2e/make-fixtures.mjs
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

// 3. 房間：天花板與牆角水漬、壁癌、焦黑插座
const wall = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900">
<defs><radialGradient id="m"><stop offset="0" stop-color="#3b3a2a" stop-opacity=".85"/><stop offset=".6" stop-color="#6b6a4a" stop-opacity=".55"/><stop offset="1" stop-color="#9a9878" stop-opacity="0"/></radialGradient>
<radialGradient id="w"><stop offset="0" stop-color="#b08a4a" stop-opacity=".7"/><stop offset="1" stop-color="#c8a86a" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="160" fill="#e9e6dc"/>
<rect y="160" width="1200" height="620" fill="#ecebe4"/>
<rect y="780" width="1200" height="120" fill="#8a6a4a"/>
<line x1="0" y1="160" x2="1200" y2="160" stroke="#cfcabb" stroke-width="4"/>
<ellipse cx="300" cy="120" rx="220" ry="70" fill="url(#w)"/>
<ellipse cx="300" cy="120" rx="140" ry="40" fill="none" stroke="#9c7a3c" stroke-width="3" opacity=".6"/>
<ellipse cx="1080" cy="700" rx="200" ry="160" fill="url(#m)"/>
<ellipse cx="1130" cy="560" rx="90" ry="110" fill="url(#m)"/>
<g fill="#f7f6f0" opacity=".9"><circle cx="1040" cy="690" r="14"/><circle cx="1100" cy="640" r="10"/><circle cx="1070" cy="740" r="12"/></g>
<rect x="520" y="600" width="120" height="160" rx="10" fill="#f8f8f4" stroke="#bbb" stroke-width="3"/>
<rect x="548" y="640" width="14" height="38" fill="#333"/><rect x="598" y="640" width="14" height="38" fill="#333"/>
<ellipse cx="580" cy="650" rx="60" ry="50" fill="#1a1208" opacity=".55"/>
<path d="M580 600 q-30 -60 10 -120 q20 -40 -10 -80" stroke="#2a2016" stroke-width="10" fill="none" opacity=".5"/>
</svg>`;
writeFileSync(new URL("room-wall.svg", dir), wall);

// 4. 房間：窗戶裝鐵窗、沒有逃生口
const bars = Array.from({ length: 11 }, (_, i) => `<rect x="${330 + i * 54}" y="180" width="10" height="460" fill="#555"/>`).join("");
const windowSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900">
<rect width="1200" height="900" fill="#efeee8"/>
<rect x="300" y="160" width="600" height="500" fill="#9cc7e6" stroke="#ddd" stroke-width="20"/>
<rect x="320" y="400" width="560" height="10" fill="#555"/>${bars}
<rect x="300" y="660" width="600" height="30" fill="#d8d5cc"/>
<text x="600" y="800" font-family="'Microsoft JhengHei',sans-serif" font-size="30" fill="#666" text-anchor="middle">（套房唯一對外窗，整面固定式鐵窗）</text>
</svg>`;
writeFileSync(new URL("room-window.svg", dir), windowSvg);

// 5. 不支援的格式
writeFileSync(new URL("notes.txt", dir), "這不是圖片也不是 PDF");

// 6. 超過 3MB 的 PDF
writeFileSync(new URL("big.pdf", dir), Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(3.2 * 1024 * 1024, 32)]));
console.log("fixtures ready");
