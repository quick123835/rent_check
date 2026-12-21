/**
 * lib/ai/claude.js
 * Claude（Anthropic）的適配器：把共用的輸入格式轉成 Claude API 的格式
 * 環境變數：ANTHROPIC_API_KEY、CLAUDE_MODEL（選填）
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { AIError, fromStatus } from "./errors";

const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

// 模組層級的快取：同一個伺服器程序只建立一次 client
let client = null;
function getClient() {
  // new Anthropic() 會自動讀取環境變數 ANTHROPIC_API_KEY
  if (!client) client = new Anthropic();
  return client;
}

// 共用格式 → Claude 的 content 區塊
function toContent(parts) {
  return parts.map((p) => {
    if (p.type === "text") return { type: "text", text: p.text };
    if (p.type === "image") return { type: "image", source: { type: "base64", media_type: p.mediaType, data: p.data } };
    if (p.type === "pdf") return { type: "document", source: { type: "base64", media_type: "application/pdf", data: p.data } };
    throw new AIError(`不支援的內容類型：${p.type}`, 400);
  });
}

// SDK 錯誤 → AIError
function wrap(err) {
  if (err instanceof AIError) return err;
  if (err instanceof Anthropic.APIError) return fromStatus(err.status, "Claude", err);
  return err;
}

// AI 拒絕處理時，回應內容不可用
function checkRefusal(res) {
  if (res.stop_reason === "refusal") throw new AIError("AI 無法處理這份內容，請換一份資料再試。", 422);
}

export async function generateText({ system, parts, effort }) {
  try {
    const res = await getClient().messages.create({
      model: MODEL,
      max_tokens: 16000,
      ...(system && { system }),
      ...(effort && { output_config: { effort } }),
      messages: [{ role: "user", content: toContent(parts) }],
    });
    checkRefusal(res);
    // 回應可能有多個區塊（例如 thinking），只取文字區塊
    return res.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
  } catch (err) {
    throw wrap(err);
  }
}

export async function generateJSON({ system, parts, schema }) {
  try {
    // messages.parse + zodOutputFormat：強制回傳符合 schema 的 JSON，並自動解析到 parsed_output
    const res = await getClient().messages.parse({
      model: MODEL,
      max_tokens: 16000,
      ...(system && { system }),
      messages: [{ role: "user", content: toContent(parts) }],
      output_config: { format: zodOutputFormat(schema) },
    });
    checkRefusal(res);
    if (!res.parsed_output) throw new AIError("AI 回傳格式有誤，請再試一次。", 502);
    return res.parsed_output;
  } catch (err) {
    throw wrap(err);
  }
}
