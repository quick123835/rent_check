/**
 * app/api/extract/route.js → POST /api/extract
 * 步驟 1：合約照片／PDF → 純文字
 *
 * 請求：{ files: [{ mediaType, data(base64) }] }
 * 回應：{ text }，或 { error }
 * 只負責辨識文字，不判斷內容；判斷交給 /api/analyze
 */
import { getClient, isMockMode, MODEL, toErrorResponse } from "@/lib/anthropic";
import { SAMPLE_CONTRACT } from "@/lib/mock";

// 部署到 Vercel 時，這支 API 最多可以執行 60 秒
export const maxDuration = 60;

// Claude 支援的圖片格式
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_FILES = 10;

// 給 AI 的指令：逐字轉文字，看不清楚就標記，不要自己補字
const PROMPT = `這是一份台灣的住宅租賃契約（可能有多頁）。
請逐字轉成純文字，依條次分段，每一條獨立一段。
- 看不清楚的字標記為 [無法辨識]，不要自行猜測或補字。
- 只輸出合約內容，不要加任何說明。
- 如果圖片不是租賃契約，只輸出：NOT_A_CONTRACT`;

// 圖片／PDF → 合約文字
export async function POST(req) {
  try {
    const { files } = await req.json();

    // ----- 檢查輸入 -----
    if (!Array.isArray(files) || files.length === 0) {
      return Response.json({ error: "請至少上傳一個檔案。" }, { status: 400 });
    }
    if (files.length > MAX_FILES) {
      return Response.json({ error: `一次最多上傳 ${MAX_FILES} 個檔案。` }, { status: 400 });
    }

    // 沒有 API key：回傳範例合約，方便先開發畫面
    if (isMockMode()) {
      return Response.json({ text: SAMPLE_CONTRACT, mock: true });
    }

    // ----- 組成訊息：每個檔案一個 image／document 區塊，最後接文字指令 -----
    const content = [];
    for (const f of files) {
      if (f.mediaType === "application/pdf") {
        content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: f.data } });
      } else if (IMAGE_TYPES.includes(f.mediaType)) {
        content.push({ type: "image", source: { type: "base64", media_type: f.mediaType, data: f.data } });
      } else {
        return Response.json({ error: `不支援的檔案格式：${f.mediaType}` }, { status: 400 });
      }
    }
    content.push({ type: "text", text: PROMPT });

    // ----- 呼叫 Claude -----
    const res = await getClient().messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "low" }, // 單純辨識文字，不需要深度思考
      messages: [{ role: "user", content }],
    });

    // AI 拒絕處理時，回應內容不可用
    if (res.stop_reason === "refusal") {
      return Response.json({ error: "AI 無法處理這份檔案，請改用貼上文字。" }, { status: 422 });
    }

    // 回應可能有多個區塊（例如 thinking），只取文字區塊
    const text = res.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();

    if (text === "NOT_A_CONTRACT") {
      return Response.json({ error: "看起來不是租賃契約，請確認上傳的檔案。" }, { status: 422 });
    }

    return Response.json({ text });
  } catch (err) {
    return toErrorResponse(err);
  }
}
