/**
 * app/api/inspect/route.js → POST /api/inspect
 * 看房照片 → 看得見的問題（壁癌、發霉、插座…），並對應到清單項目
 *
 * 請求：{ files: [{ mediaType, data(base64) }] }（只接受圖片，最多 6 張）
 * 回應：符合 InspectSchema 的 JSON（summary、findings），或 { error }
 */
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getClient, isMockMode, MODEL, toErrorResponse } from "@/lib/anthropic";
import { VISUAL_ITEMS } from "@/lib/checklist-data";
import { InspectSchema } from "@/lib/schemas";
import { MOCK_INSPECT } from "@/lib/mock";

export const maxDuration = 120;

const MAX_PHOTOS = 6; // 避免請求超過部署平台的大小上限

// System prompt：列出可對應的清單項目，並要求只描述照片中看得到的東西
const SYSTEM = `你是協助台灣年輕人看房的檢查助手。使用者會上傳看房時拍的照片，請找出照片中看得到的問題。

可以對應的清單項目（checklistItemId）：
${VISUAL_ITEMS.map((it) => `- ${it.id}：${it.text}`).join("\n")}

判斷原則：
- 只描述照片中「看得到」的東西，不要猜測看不到的狀況（例如水壓、隔音、異味）。
- 明顯問題標 red（例如壁癌、漏水痕跡、焦黑插座、缺少逃生口）；看不清楚或可能有問題標 yellow；值得一提的優點標 green。
- 照片模糊或無法判斷時，標 yellow 並建議重拍或現場確認。
- 每張照片都要看過，同一張照片可以有多個發現。
- 說明用白話、簡短；問房東的建議要具體、有禮貌。
- 你不是專業驗屋師，不要保證結構安全。
- 使用繁體中文。`;

// 看房照片 → 問題清單
export async function POST(req) {
  try {
    const { files } = await req.json();

    // ----- 檢查輸入 -----
    if (!Array.isArray(files) || files.length === 0) {
      return Response.json({ error: "請至少上傳一張照片。" }, { status: 400 });
    }
    if (files.length > MAX_PHOTOS) {
      return Response.json({ error: `一次最多檢查 ${MAX_PHOTOS} 張照片。` }, { status: 400 });
    }
    if (files.some((f) => !f.mediaType?.startsWith("image/"))) {
      return Response.json({ error: "只能上傳照片。" }, { status: 400 });
    }

    if (isMockMode()) {
      // 示範資料：把發現平均分配到實際上傳的照片
      const findings = MOCK_INSPECT.findings.map((f, i) => ({ ...f, photoIndex: (i % files.length) + 1 }));
      return Response.json({ ...MOCK_INSPECT, findings, mock: true });
    }

    // 每張照片前加上「第 N 張」，AI 回傳的 photoIndex 才對得上
    const content = files.flatMap((f, i) => [
      { type: "text", text: `第 ${i + 1} 張照片：` },
      { type: "image", source: { type: "base64", media_type: f.mediaType, data: f.data } },
    ]);
    content.push({ type: "text", text: "請檢查以上看房照片。" });

    // 用 InspectSchema 固定回傳格式
    const res = await getClient().messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      messages: [{ role: "user", content }],
      output_config: { format: zodOutputFormat(InspectSchema) },
    });

    // AI 拒絕處理時，回應內容不可用
    if (res.stop_reason === "refusal") {
      return Response.json({ error: "AI 無法分析這些照片，請換一組照片再試。" }, { status: 422 });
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
