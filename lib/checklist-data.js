/**
 * lib/checklist-data.js
 * 看房檢查清單的資料來源，清單頁面與 AI 判讀（/api/inspect）共用
 * 要新增或修改檢查項目，只需要改這個檔案
 */
// 看房檢查清單（寫死的資料）
// roomTypes：此項目適用的房型；沒寫代表全部適用
// visual：照片看得出來的項目，AI 拍照檢查可以自動判讀

// 房型選項：切換後會依 roomTypes 過濾項目
export const ROOM_TYPES = [
  { id: "suite", label: "套房" },
  { id: "shared", label: "雅房" },
  { id: "whole", label: "整層住家" },
];

// 依分類分組；每個項目的 id 必須唯一（會當作 answers 的 key 與 AI 的對應代號）
export const CHECKLIST = [
  {
    id: "water",
    title: "💧 水與衛浴",
    items: [
      { id: "water-pressure", text: "打開水龍頭、蓮蓬頭，水壓是否足夠" },
      { id: "hot-water", text: "熱水多久會來？熱水器是電熱還是瓦斯" },
      { id: "drain", text: "洗手台、地板排水是否順暢、有無異味" },
      { id: "toilet", text: "馬桶沖水是否正常" },
      { id: "leak", text: "天花板、牆角有無水漬、壁癌、發霉", visual: true },
      { id: "bathroom", text: "浴室磁磚、矽利康有無破損或發黑", visual: true },
    ],
  },
  {
    id: "power",
    title: "⚡ 電與設備",
    items: [
      { id: "outlets", text: "插座數量、有無老舊焦黑或延長線亂接", visual: true },
      { id: "meter", text: "有無獨立電錶？電費每度怎麼算" },
      { id: "ac", text: "冷氣能否正常運轉、濾網是否髒污", visual: true },
      { id: "appliances", text: "附的家電（冰箱、洗衣機）能否正常使用" },
      { id: "internet", text: "網路怎麼申請、費用是否含在租金" },
    ],
  },
  {
    id: "environment",
    title: "🌤️ 採光與通風",
    items: [
      { id: "light", text: "白天採光是否足夠", visual: true },
      { id: "window", text: "有無對外窗、窗戶與紗窗是否完好", visual: true },
      { id: "wall", text: "牆面、天花板有無裂縫或油漆剝落", visual: true },
      { id: "noise", text: "關窗後聽聽隔音（馬路、鄰居、電梯）" },
      { id: "smell", text: "房間有無霉味、菸味" },
    ],
  },
  {
    id: "safety",
    title: "🔐 安全",
    items: [
      { id: "lock", text: "大門、房門門鎖是否牢固，換租客有無換鎖", visual: true },
      { id: "smoke", text: "有無偵煙器、滅火器", visual: true },
      { id: "exit", text: "逃生路線是否暢通、鐵窗有無逃生口", visual: true },
      { id: "gas", text: "瓦斯熱水器是否裝在室外或通風良好處", visual: true, roomTypes: ["whole", "shared"] },
    ],
  },
  {
    id: "shared-space",
    title: "👥 公共空間",
    items: [
      { id: "roommates", text: "共用的室友人數、作息、有無養寵物", roomTypes: ["shared", "whole"] },
      { id: "clean", text: "公共區域由誰打掃、垃圾怎麼處理" },
      { id: "laundry", text: "洗衣、曬衣空間在哪裡" },
      { id: "visitor", text: "訪客、開伙的規定" },
    ],
  },
  {
    id: "area",
    title: "🗺️ 周邊與房東",
    items: [
      { id: "transport", text: "到公司／學校的通勤時間" },
      { id: "shops", text: "附近有無超商、餐廳、醫院" },
      { id: "owner", text: "確認對方是屋主本人（看權狀與身分證）或合法代管" },
      { id: "subsidy", text: "可否申請租金補貼、報稅、遷戶籍" },
    ],
  },
];

// AI 可以判讀的項目（給 /api/inspect 的 prompt 與 schema 使用）
export const VISUAL_ITEMS = CHECKLIST.flatMap((s) => s.items.filter((it) => it.visual));

// 每個項目可選的檢查結果；key 會存進 answers[itemId].status
export const STATUS = {
  ok: { label: "OK", emoji: "✅" },
  issue: { label: "有問題", emoji: "❌" },
  ask: { label: "待問房東", emoji: "❓" },
};
