/**
 * lib/schemas.js
 * 用 Zod 定義 AI 回傳的 JSON 格式
 * API 搭配 messages.parse + zodOutputFormat 使用，AI 的回答一定會符合這些格式，前端可以放心渲染
 * .describe() 的文字會一起送給 AI，作為每個欄位的填寫說明
 */
import { z } from "zod";
import { VISUAL_ITEMS } from "./checklist-data";

// ===== 合約健檢結果（/api/analyze）=====
// AI 健檢結果的固定格式（前端依這個格式渲染）
export const ResultSchema = z.object({
  summary: z.string().describe("一到兩句話總結這份合約的整體狀況"),
  clauses: z.array(
    z.object({
      title: z.string().describe("問題標題，10 字以內"),
      clauseText: z.string().describe("合約中相關的原文；若是合約缺漏則留空字串"),
      level: z.enum(["red", "yellow", "green"]).describe("red=違反規範；yellow=需要確認或有疑慮；green=符合規範"),
      issue: z.string().describe("用白話說明問題所在"),
      legalBasis: z.string().describe("對應的法規依據"),
      suggestion: z.string().describe("可以怎麼跟房東溝通的具體話術"),
    })
  ),
  missingItems: z.array(z.string()).describe("應記載但合約中沒有寫到的事項"),
});

// ===== AI 看房照片檢查 =====

// AI 只能從可判讀的清單項目 id 中選擇（加上 none），避免對應到不存在的項目
const ITEM_IDS = [...VISUAL_ITEMS.map((it) => it.id), "none"];

export const InspectSchema = z.object({
  summary: z.string().describe("一到兩句話總結這些照片看到的整體狀況"),
  findings: z.array(
    z.object({
      photoIndex: z.number().int().describe("問題出現在第幾張照片，從 1 開始"),
      title: z.string().describe("問題標題，12 字以內"),
      level: z.enum(["red", "yellow", "green"]).describe("red=明顯問題；yellow=可能有問題需確認；green=狀況良好的重點"),
      description: z.string().describe("用白話描述照片中看到什麼、為什麼要注意"),
      checklistItemId: z.enum(ITEM_IDS).describe("對應的清單項目 id；沒有對應的填 none"),
      suggestion: z.string().describe("建議怎麼問房東或怎麼確認"),
    })
  ),
});
