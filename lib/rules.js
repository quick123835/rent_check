// lib/rules.js
// 合約健檢的規則清單，會放進 /api/analyze 的 system prompt
// AI 只依這份清單比對，不自行創造規則 → 結果有法源依據、可以解釋

// 健檢規則清單
// 依據：內政部「住宅租賃定型化契約應記載及不得記載事項」、《租賃住宅市場發展及管理條例》
// ⚠️ 上線或簡報前，請再對照全國法規資料庫的最新條文確認數字與用語。

// 每條規則：id 唯一代號、type 分類、title 標題、rule 規則內容、basis 法規依據
export const RULES = [
  // ===== 應記載事項 =====
  { id: "deposit", type: "應記載", title: "押金上限", rule: "押金不得超過二個月租金總額。", basis: "租賃住宅市場發展及管理條例第7條" },
  { id: "review", type: "應記載", title: "契約審閱期", rule: "承租人應有至少三日的契約審閱期間。", basis: "應記載事項：契約審閱權" },
  { id: "deposit-return", type: "應記載", title: "押金返還", rule: "租期屆滿或租約終止，承租人返還房屋並清償債務後，出租人應返還押金或抵充後的餘額。", basis: "應記載事項：押金" },
  { id: "early-termination", type: "應記載", title: "提前終止租約", rule: "雙方若約定得提前終止，應於一個月前通知他方；未先期通知而逕行終止者，違約金最高不得超過一個月租金。", basis: "應記載事項：提前終止租約之約定" },
  { id: "tax", type: "應記載", title: "稅費負擔", rule: "房屋稅、地價稅等應由出租人負擔。", basis: "應記載事項：稅費負擔之約定" },
  { id: "electricity", type: "應記載", title: "電費計算", rule: "電費由承租人負擔時，每度收費不得超過台電當年夏季用電最高級距的每度金額。", basis: "應記載事項：租金以外費用" },
  { id: "repair", type: "應記載", title: "修繕責任", rule: "租賃住宅或附屬設備損壞，原則上由出租人負責修繕；約定由承租人負擔或因可歸責於承租人者除外，但不應把所有修繕一律轉嫁承租人。", basis: "應記載事項：修繕、民法第429條" },
  { id: "use", type: "應記載", title: "租金與租期", rule: "應清楚記載租金金額、支付日期、支付方式與租賃期間。", basis: "應記載事項：租賃期間、租金約定及支付" },

  // ===== 不得記載事項 =====
  { id: "no-tax-deduction", type: "不得記載", title: "禁止申報租賃費用", rule: "不得約定承租人不得申報租賃費用支出（例如禁止報稅、禁止申請租金補貼）。", basis: "不得記載事項" },
  { id: "no-household", type: "不得記載", title: "禁止遷入戶籍", rule: "不得約定承租人不得遷入戶籍。", basis: "不得記載事項" },
  { id: "no-ad-reference", type: "不得記載", title: "廣告僅供參考", rule: "不得約定廣告僅供參考。", basis: "不得記載事項" },
  { id: "no-tax-shift", type: "不得記載", title: "稅賦轉嫁", rule: "不得約定應由出租人負擔的稅賦轉嫁給承租人。", basis: "不得記載事項" },
  { id: "no-return-contract", type: "不得記載", title: "繳回契約書", rule: "不得約定承租人須繳回契約書。", basis: "不得記載事項" },
  { id: "no-phone-notice", type: "不得記載", title: "僅以電話通知", rule: "不得約定契約的通知僅以電話方式為之。", basis: "不得記載事項" },
  { id: "no-waive-review", type: "不得記載", title: "拋棄審閱期", rule: "不得約定拋棄契約審閱期間。", basis: "不得記載事項" },
  { id: "no-liability-waiver", type: "不得記載", title: "免除出租人責任", rule: "不得約定免除或限制出租人故意或重大過失的責任，或其他違反法律強制規定、顯失公平的條款。", basis: "不得記載事項、消費者保護法第12條" },
];

// 轉成 system prompt 用的文字
export function rulesToPrompt() {
  return RULES.map(
    (r, i) => `${i + 1}. 【${r.type}】${r.title}：${r.rule}（依據：${r.basis}）`
  ).join("\n");
}
