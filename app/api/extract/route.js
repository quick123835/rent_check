/**
 * app/api/extract/route.js → POST /api/extract
 * 步驟 1：合約照片／PDF → 純文字
 *
 * 請求：{ files: [{ mediaType, data(base64) }] }
 * 回應：{ text（已遮蔽個資）, provider }，或 { error }
 * 只負責辨識文字，不判斷內容；判斷交給 /api/analyze
 */
import { generateText, getProviderLabel, isMockMode, AIError, toErrorResponse } from "@/lib/ai";
import { SAMPLE_CONTRACT } from "@/lib/mock";
import { redactContract } from "@/lib/redact";

// 部署到 Vercel 時，這支 API 最多可以執行 60 秒
export const maxDuration = 60;

// AI 支援的圖片格式
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_FILES = 10;

// 給 AI 的指令：逐字轉文字，看不清楚就標記，不要自己補字
const PROMPT = `這是一份台灣的住宅租賃契約（可能有多頁）。
請逐字轉成純文字，依條次分段，每一條獨立一段。
- 看不清楚的字標記為 [無法辨識]，不要自行猜測或補字。
- 只輸出合約內容，不要加任何說明。
- 如果圖片不是租賃契約，只輸出：NOT_A_CONTRACT`;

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

    // 示範模式：回傳範例合約（和真的辨識一樣先遮蔽個資），方便先開發畫面
    if (isMockMode()) {
      return Response.json({ text: redactContract(SAMPLE_CONTRACT).text, mock: true });
    }

    // ----- 轉成共用格式：每個檔案一個 image／pdf，最後接文字指令 -----
    const parts = [];
    for (const f of files) {
      if (f.mediaType === "application/pdf") {
        parts.push({ type: "pdf", data: f.data });
      } else if (IMAGE_TYPES.includes(f.mediaType)) {
        parts.push({ type: "image", mediaType: f.mediaType, data: f.data });
      } else {
        return Response.json({ error: `不支援的檔案格式：${f.mediaType}` }, { status: 400 });
      }
    }
    parts.push({ type: "text", text: PROMPT });

    // ----- 呼叫 AI（單純辨識文字，用較低的思考強度）-----
    const text = await generateText({ parts, effort: "low" });

    if (text === "NOT_A_CONTRACT") {
      throw new AIError("看起來不是租賃契約，請確認上傳的檔案。", 422);
    }

    // 辨識出來的文字先遮蔽個資才回傳，之後存在瀏覽器、送去分析的都是遮蔽後的版本
    return Response.json({ text: redactContract(text).text, provider: getProviderLabel() });
  } catch (err) {
    return toErrorResponse(err);
  }
}
