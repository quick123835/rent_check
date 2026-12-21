/**
 * lib/mock.js
 * 示範資料：沒有設定 AI 金鑰時（見 lib/ai/config.js），三支 API 都會回傳這裡的資料
 * SAMPLE_CONTRACT 也用在確認頁的「載入範例合約」按鈕，方便 demo
 */
// 沒有 API key 時使用的示範資料，方便先開發與展示畫面

// 故意埋了幾個常見地雷的範例合約（押金三個月、禁止報稅、修繕全轉嫁…）
export const SAMPLE_CONTRACT = `住宅租賃契約書

第一條 租賃標的：台北市大安區○○路○段○號○樓，套房一間。
第二條 租賃期間：自民國115年1月1日起至116年12月31日止，共二年。
第三條 租金：每月新台幣一萬五千元整，承租人應於每月五日前以現金支付。
第四條 押金：承租人應於簽約時交付押金新台幣四萬五千元整（三個月租金）。
第五條 承租人不得以本租賃契約申報租賃所得稅扣除額，亦不得申請租金補貼。
第六條 電費每度以新台幣六元計算，由承租人負擔。
第七條 租賃期間房屋及設備之一切修繕費用，概由承租人負擔。
第八條 承租人如提前終止租約，押金全數沒收不予返還。
第九條 本契約簽訂後，承租人應將契約書正本交還出租人保管。`;

// 合約健檢的示範結果（格式同 lib/schemas.js 的 ResultSchema）
export const MOCK_RESULT = {
  summary: "這份合約有 4 項明顯違反規範的條款，簽約前務必和房東協調修改。",
  clauses: [
    {
      title: "押金超過上限",
      clauseText: "第四條 押金：承租人應於簽約時交付押金新台幣四萬五千元整（三個月租金）。",
      level: "red",
      issue: "押金收了三個月租金，超過法定上限的兩個月。",
      legalBasis: "租賃住宅市場發展及管理條例第7條",
      suggestion: "「依租賃條例押金最多兩個月，可以調整成三萬元嗎？」",
    },
    {
      title: "禁止申報租金",
      clauseText: "第五條 承租人不得以本租賃契約申報租賃所得稅扣除額，亦不得申請租金補貼。",
      level: "red",
      issue: "禁止房客報稅或申請租金補貼，屬於不得記載事項，這條約定無效。",
      legalBasis: "住宅租賃定型化契約不得記載事項",
      suggestion: "「這條依規定不能寫進合約，麻煩刪除。」",
    },
    {
      title: "修繕全由房客負擔",
      clauseText: "第七條 租賃期間房屋及設備之一切修繕費用，概由承租人負擔。",
      level: "red",
      issue: "修繕原則上是房東的責任，把所有修繕都轉給房客對你很不利。",
      legalBasis: "應記載事項：修繕、民法第429條",
      suggestion: "「人為損壞我負責，但設備自然老化的修繕可以由房東負擔嗎？」",
    },
    {
      title: "提前解約沒收押金",
      clauseText: "第八條 承租人如提前終止租約，押金全數沒收不予返還。",
      level: "red",
      issue: "提前終止的違約金最多一個月租金，沒收全部押金（三個月）明顯過高。",
      legalBasis: "應記載事項：提前終止租約之約定",
      suggestion: "「改成提前一個月通知、違約金一個月租金可以嗎？」",
    },
    {
      title: "電費每度 6 元",
      clauseText: "第六條 電費每度以新台幣六元計算，由承租人負擔。",
      level: "yellow",
      issue: "電費每度不得超過台電夏季最高級距，6 元可能超過上限，建議查詢當年費率確認。",
      legalBasis: "應記載事項：租金以外費用",
      suggestion: "「電費可以依台電夏季最高級距計算嗎？」",
    },
    {
      title: "租金與租期",
      clauseText: "第二條、第三條",
      level: "green",
      issue: "租金金額、支付日期與租賃期間都有清楚記載。",
      legalBasis: "應記載事項：租賃期間、租金約定及支付",
      suggestion: "建議保留每次付款的收據或轉帳紀錄。",
    },
  ],
  missingItems: ["契約審閱期（至少三日）", "押金返還的時間與方式", "房屋稅、地價稅由誰負擔"],
};

// 看房照片檢查的示範結果（photoIndex 會依實際上傳張數調整）
export const MOCK_INSPECT = {
  summary: "照片中發現牆角壁癌與浴室發霉，建議入住前請房東處理，並在合約寫明修繕責任。",
  findings: [
    {
      photoIndex: 1,
      title: "牆角疑似壁癌",
      level: "red",
      description: "牆面下緣有白色粉狀剝落與水痕，通常是牆內滲水造成，會持續擴大。",
      checklistItemId: "leak",
      suggestion: "「牆角這塊壁癌入住前會處理嗎？是外牆漏水還是管線問題？」",
    },
    {
      photoIndex: 1,
      title: "浴室矽利康發黑",
      level: "yellow",
      description: "淋浴間角落的矽利康變黑，可能是發霉，代表浴室通風不佳。",
      checklistItemId: "bathroom",
      suggestion: "「浴室有抽風機嗎？矽利康可以入住前重新施作嗎？」",
    },
    {
      photoIndex: 1,
      title: "延長線串接",
      level: "yellow",
      description: "書桌下方有多條延長線串接，可能是插座數量不足。",
      checklistItemId: "outlets",
      suggestion: "「房間的插座只有這些嗎？冷氣是獨立迴路嗎？」",
    },
    {
      photoIndex: 1,
      title: "採光良好",
      level: "green",
      description: "有大面對外窗，白天自然光充足。",
      checklistItemId: "light",
      suggestion: "可以再確認窗戶方位，西曬會比較熱。",
    },
  ],
};
