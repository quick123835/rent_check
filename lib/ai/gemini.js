/**
 * lib/ai/gemini.js
 * Gemini（Google）的適配器：使用 @google/genai 的 Interactions API
 * 環境變數：GEMINI_API_KEY、GEMINI_MODEL（選填）
 *
 * ⚠️ 免費方案的資料可能被 Google 用於改善服務，示範時請使用範例合約
 */
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { AIError, fromStatus } from "./errors";

// 可在 Google AI Studio 查詢目前免費方案可用的模型，用 GEMINI_MODEL 覆蓋
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";

let client = null;
function getClient() {
  // new GoogleGenAI({}) 會自動讀取環境變數 GEMINI_API_KEY
  if (!client) client = new GoogleGenAI({});
  return client;
}

// 共用格式 → Gemini 的 input 區塊
function toInput(parts) {
  return parts.map((p) => {
    if (p.type === "text") return { type: "text", text: p.text };
    if (p.type === "image") return { type: "image", data: p.data, mime_type: p.mediaType };
    if (p.type === "pdf") return { type: "document", data: p.data, mime_type: "application/pdf" };
    throw new AIError(`不支援的內容類型：${p.type}`, 400);
  });
}

// SDK 錯誤 → AIError（Gemini 的錯誤物件也有 status 欄位）
function wrap(err) {
  if (err instanceof AIError) return err;
  if (typeof err?.status === "number") return fromStatus(err.status, "Gemini", err);
  return err;
}

// Zod schema → JSON Schema（拿掉 $schema 欄位，避免 API 不接受）
function toJSONSchema(schema) {
  const { $schema, ...rest } = z.toJSONSchema(schema);
  return rest;
}

// API route 傳入的 effort 對應到 Gemini 的 thinking_level
const THINKING = { low: "low", medium: "medium", high: "high" };

async function create({ system, parts, effort, responseFormat }) {
  const interaction = await getClient().interactions.create({
    model: MODEL,
    input: toInput(parts),
    store: false, // 不在 Google 伺服器保存這次對話
    ...(system && { system_instruction: system }),
    ...(effort && THINKING[effort] && { generation_config: { thinking_level: THINKING[effort] } }),
    ...(responseFormat && { response_format: responseFormat }),
  });
  const text = interaction.output_text?.trim();
  if (!text) throw new AIError("AI 沒有回傳內容（可能被安全機制擋下），請換一份資料再試。", 422);
  return text;
}

export async function generateText({ system, parts, effort }) {
  try {
    return await create({ system, parts, effort });
  } catch (err) {
    throw wrap(err);
  }
}

export async function generateJSON({ system, parts, schema }) {
  try {
    const text = await create({
      system,
      parts,
      // 要求回傳 JSON，並把 Zod schema 轉成 JSON Schema 交給 Gemini
      responseFormat: { type: "text", mime_type: "application/json", schema: toJSONSchema(schema) },
    });
    // 再用 Zod 驗證一次，確保前端拿到的格式一定正確
    const result = schema.safeParse(JSON.parse(text));
    if (!result.success) throw new AIError("AI 回傳格式有誤，請再試一次。", 502);
    return result.data;
  } catch (err) {
    if (err instanceof SyntaxError) throw new AIError("AI 回傳格式有誤，請再試一次。", 502);
    throw wrap(err);
  }
}
