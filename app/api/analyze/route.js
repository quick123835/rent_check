/**
 * app/api/analyze/route.js → POST /api/analyze
 * 步驟 2：合約文字 → 逐條健檢結果
 *
 * 請求：{ contractText }（送給 AI 前會先遮蔽個資，見 lib/redact.js）
 * 回應：符合 ResultSchema 的 JSON（summary、clauses、missingItems）＋ provider，或 { error }
 */
import { generateJSON, getProviderLabel, isMockMode, toErrorResponse } from "@/lib/ai";
import { rulesToPrompt } from "@/lib/rules";
import { ResultSchema } from "@/lib/schemas";
import { MOCK_RESULT } from "@/lib/mock";
import { MAX_LENGTH, MIN_LENGTH } from "@/lib/contract-text";
import { redactContract } from "@/lib/redact";

// 逐條比對需要思考，給比較長的執行時間
export const maxDuration = 120;


// System prompt：角色 + 規則清單 + 判斷原則，讓 AI 只依規則判斷
const SYSTEM = `你是台灣住宅租賃契約的檢查助手，服務對象是第一次租屋的年輕人。

任務：逐條比對使用者提供的合約與下列規則，找出違反規範或需要注意的條款。

規則：
${rulesToPrompt()}

判斷原則：
- 只能依照上述規則判斷，不要自行創造規則。
- 明確違反規則標 red；有疑慮、需要查證或對房客明顯不利但不一定違法的標 yellow；符合規則的重要條款標 green。
- 合約中沒有寫到「應記載事項」的，列入 missingItems。
- 合約裡的〔出租人姓名〕〔地址〕這類標記是為了保護隱私而遮蔽的個資，代表原本有填寫，不要當成缺漏，也不要評論。
- 說明用白話、簡短，像朋友提醒一樣；溝通話術要具體、有禮貌。
- 你不是律師，不要給出法律意見或保證結果。
- 使用繁體中文。`;

export async function POST(req) {
  try {
    const { contractText } = await req.json();
    const text = typeof contractText === "string" ? contractText.trim() : "";

    // ----- 檢查輸入 -----
    if (text.length < MIN_LENGTH) {
      return Response.json({ error: "合約內容太短，請確認文字是否完整。" }, { status: 400 });
    }
    if (text.length > MAX_LENGTH) {
      return Response.json({ error: "合約內容過長，請分段檢查。" }, { status: 400 });
    }

    // 沒有 AI 金鑰：回傳示範結果
    if (isMockMode()) {
      return Response.json({ ...MOCK_RESULT, mock: true });
    }

    // ----- 遮蔽個資後才送給 AI（前端已遮蔽過，這裡再做一次，避免直接呼叫 API 時漏掉）-----
    const safeText = redactContract(text).text;

    // ----- 呼叫 AI，強制回傳符合 ResultSchema 的 JSON -----
    const result = await generateJSON({
      system: SYSTEM,
      parts: [{ type: "text", text: `以下是租賃合約內容：\n\n${safeText}` }],
      schema: ResultSchema,
    });

    return Response.json({ ...result, provider: getProviderLabel() });
  } catch (err) {
    return toErrorResponse(err);
  }
}
