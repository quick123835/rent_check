/**
 * lib/redact.js
 * 合約個資遮蔽：把姓名、身分證字號、電話、Email、帳號、出生日期、地址門牌換成〔…〕
 *
 * - 前端（確認頁）與後端（/api/extract、/api/analyze）共用，送給 AI 分析前一定會先遮蔽
 * - 規則式比對，只認得常見寫法；確認頁會顯示遮蔽了哪些，使用者可以再手動修改
 * - 遮蔽後的文字再跑一次結果不變（〔…〕不會被重複比對）
 */

// 中文字（不含標點）
const HAN = "\\u4e00-\\u9fff";
// 門牌數字：阿拉伯數字、全形數字、國字數字、已經被打圈的 ○
const NUM = "[\\d０-９一二三四五六七八九十百○〇]+";

// ----- 姓名：從「出租人：王大明」這類標籤抓到名字，再把全文同一個名字都換掉 -----
// 角色 → 顯示在〔…〕裡的名稱
const NAME_ROLES = {
  出租人: "出租人姓名",
  承租人: "承租人姓名",
  房東: "出租人姓名",
  房客: "承租人姓名",
  甲方: "甲方姓名",
  乙方: "乙方姓名",
  連帶保證人: "保證人姓名",
  保證人: "保證人姓名",
  法定代理人: "代理人姓名",
  代理人: "代理人姓名",
  立契約書人: "姓名",
  姓名: "姓名",
  戶名: "姓名",
};
// 標籤（長的放前面，避免「保證人」先吃掉「連帶保證人」）＋ 可有可無的「姓名」＋ 冒號
const NAME_LABEL = new RegExp(
  `(${Object.keys(NAME_ROLES).sort((a, b) => b.length - a.length).join("|")})((?:姓名|名稱)?\\s*[:：]\\s*)` +
    // 名字 2～4 個字；後面接非中文字，或接常見的下一個欄位名稱
    `([${HAN}]{2,4}?)(?=[^${HAN}]|$|身分|簽|蓋章|電話|手機|住址|地址|戶籍|通訊|出生|統一)`,
  "g",
);
// 標籤後面不是名字的情況
const NOT_A_NAME = /^(本人|同上|如下|如附|詳如|出租|承租|甲方|乙方|簽章|蓋章|印章|未填|不詳)/;

// ----- 其他固定格式 -----
const PATTERNS = [
  // 身分證字號／居留證號：1 個英文字母 + 9 碼數字
  { type: "身分證字號", re: /(?<![A-Za-z0-9])[A-Za-z][1289]\d{8}(?![A-Za-z0-9])/g },
  { type: "Email", re: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g },
  // 手機 09xx-xxx-xxx、市話 (02)2345-6789
  { type: "電話", re: /(?<!\d)09\d{2}[-\s]?\d{3}[-\s]?\d{3}(?!\d)/g },
  { type: "電話", re: /(?<!\d)\(?0\d{1,2}\)?[-\s]?\d{3,4}[-\s]?\d{4}(?!\d)/g },
];

// 帳號、出生日期：保留標籤，只遮蔽後面的值
const LABELED = [
  { type: "帳號", re: /((?:帳號|帳戶|戶頭)[^\d\n]{0,6})(\d[\d-]{6,}\d)/g },
  { type: "出生日期", re: /(出生(?:年月日|日期)?\s*[:：]\s*)([^\s，,。；;\n]+)/g },
];

// ----- 地址：保留縣市、鄉鎮區（判斷規則時可能用到），遮蔽路名之後的門牌 -----
const CITY = "(?:[臺台][北中南東]|新北|桃園|高雄|基隆|新竹|嘉義|苗栗|彰化|南投|雲林|屏東|宜蘭|花蓮|澎湖|金門|連江)[市縣]";
// 門牌的每一段之間可能有空白（OCR 常把「100 號 5 樓」分開）
const part = (unit) => `(?:\\s*${NUM}\\s*${unit})`;
const ADDRESS = new RegExp(
  `(${CITY})?([${HAN}]{1,3}?[區鄉鎮市])?` +
    `([${HAN}○]{1,6}?(?:路|街|大道)${part("段")}?${part("巷")}?${part("弄")}?${part("號")}` +
    `(?:\\s*之\\s*${NUM})?${part("樓")}?(?:\\s*之\\s*${NUM})?)`,
  "g",
);

const mark = (label) => `〔${label}〕`;

/**
 * 遮蔽合約裡的個資
 * @param {string} text
 * @returns {{ text: string, counts: Record<string, number>, total: number }}
 *   counts：每一類遮蔽了幾處，例如 { 姓名: 2, 電話: 1 }
 */
export function redactContract(text) {
  const counts = {};
  const add = (type, n = 1) => {
    counts[type] = (counts[type] ?? 0) + n;
  };
  let out = text;

  // 1. 姓名：先從標籤找出所有名字
  const names = new Map(); // 名字 → 〔…〕
  for (const [, role, , name] of out.matchAll(NAME_LABEL)) {
    if (!NOT_A_NAME.test(name) && !names.has(name)) names.set(name, mark(NAME_ROLES[role]));
  }
  // 再把全文同一個名字都換掉（長的名字先換，避免「王大明」被「王大」切開）
  for (const [name, placeholder] of [...names].sort((a, b) => b[0].length - a[0].length)) {
    const parts = out.split(name);
    if (parts.length > 1) {
      add("姓名", parts.length - 1);
      out = parts.join(placeholder);
    }
  }

  // 2. 固定格式
  for (const { type, re } of PATTERNS) {
    out = out.replace(re, () => {
      add(type);
      return mark(type);
    });
  }
  for (const { type, re } of LABELED) {
    out = out.replace(re, (_, label) => {
      add(type);
      return label + mark(type);
    });
  }

  // 3. 地址：門牌已經是 ○ 的（例如範例合約）不算個資，維持原樣
  out = out.replace(ADDRESS, (all, city = "", district = "", detail) => {
    if (!/[\d０-９一二三四五六七八九十]/.test(detail.replace(/[一二三四五六七八九十]+段/, ""))) return all;
    add("地址");
    return city + district + mark("地址");
  });

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { text: out, counts, total };
}

// 把 counts 轉成「姓名 2、電話 1」這樣的文字
export function describeCounts(counts) {
  return Object.entries(counts)
    .map(([type, n]) => `${type} ${n}`)
    .join("、");
}
