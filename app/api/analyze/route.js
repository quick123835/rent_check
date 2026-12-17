/**
 * app/api/analyze/route.js → POST /api/analyze
 * 步驟 2：合約文字 → 逐條健檢結果
 *
 * 請求：{ contractText }
 * 回應：符合 ResultSchema 的 JSON（summary、clauses、missingItems），或 { error }
 */
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getClient, isMockMode, MODEL, toErrorResponse } from "@/lib/anthropic";
import { rulesToPrompt } from "@/lib/rules";
import { ResultSchema } from "@/lib/schemas";
import { MOCK_RESULT } from "@/lib/mock";

// 逐條比對需要思考，給比較長的執行時間
export const maxDuration = 120;

const MAX_LENGTH = 30000; // 字數上限，避免過長的輸入

// System prompt：角色 + 規則清單 + 判斷原則，讓 AI 只依規則判斷
const SYSTEM = `你是台灣住宅租賃契約的檢查助手，服務對象是第一次租屋的年輕人。

任務：逐條比對使用者提供的合約與下列規則，找出違反規範或需要注意的條款。

規則：
${rulesToPrompt()}

判斷原則：
- 只能依照上述規則判斷，不要自行創造規則。
- 明確違反規則標 red；有疑慮、需要查證或對房客明顯不利但不一定違法的標 yellow；符合規則的重要條款標 green。
- 合約中沒有寫到「應記載事項」的，列入 missingItems。
- 說明用白話、簡短，像朋友提醒一樣；溝通話術要具體、有禮貌。
- 你不是律師，不要給出法律意見或保證結果。
- 使用繁體中文。`;

// 合約文字 → 結構化健檢結果
export async function POST(req) {
  try {
    const { contractText } = await req.json();
    const text = typeof contractText === "string" ? contractText.trim() : "";

    // ----- 檢查輸入 -----
    if (text.length < 20) {
      return Response.json({ error: "合約內容太短，請確認文字是否完整。" }, { status: 400 });
    }
    if (text.length > MAX_LENGTH) {
      return Response.json({ error: "合約內容過長，請分段檢查。" }, { status: 400 });
    }

    // 沒有 API key：回傳示範結果
    if (isMockMode()) {
      return Response.json({ ...MOCK_RESULT, mock: true });
    }

    // messages.parse + zodOutputFormat：強制 AI 回傳符合 ResultSchema 的 JSON，
    // 並自動解析到 res.parsed_output
    const res = await getClient().messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      messages: [{ role: "user", content: `以下是租賃合約內容：\n\n${text}` }],
      output_config: { format: zodOutputFormat(ResultSchema) },
    });

    // AI 拒絕處理時，回應內容不可用
    if (res.stop_reason === "refusal") {
      return Response.json({ error: "AI 無法分析這份內容，請確認是否為租賃契約。" }, { status: 422 });
    }
    // 解析失敗時 parsed_output 會是 null
    if (!res.parsed_output) {
      return Response.json({ error: "AI 回傳格式有誤，請再試一次。" }, { status: 502 });
    }

    return Response.json(res.parsed_output);
  } catch (err) {
    return toErrorResponse(err);
  }
}
