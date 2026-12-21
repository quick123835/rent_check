/**
 * @jest-environment node
 */
// POST /api/extract：檔案驗證、示範模式、轉成 AI parts、非合約判斷
import { POST } from "@/app/api/extract/route";
import { SAMPLE_CONTRACT } from "@/lib/mock";
import { redactContract } from "@/lib/redact";
import { generateText } from "@/lib/ai/gemini";
import { clearAIEnv, jsonRequest, useGemini } from "./helpers";

jest.mock("@/lib/ai/gemini", () => ({ generateText: jest.fn(), generateJSON: jest.fn() }));
jest.mock("@/lib/ai/claude", () => ({ generateText: jest.fn(), generateJSON: jest.fn() }));

const img = { mediaType: "image/jpeg", data: "IMG" };
const pdf = { mediaType: "application/pdf", data: "PDF" };

beforeEach(() => {
  clearAIEnv();
  jest.clearAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => console.error.mockRestore());

test.each([
  ["沒有檔案", {}, "至少上傳"],
  ["空陣列", { files: [] }, "至少上傳"],
  ["超過 10 個", { files: Array(11).fill(img) }, "最多上傳 10"],
])("%s → 400", async (_, body, msg) => {
  const res = await POST(jsonRequest(body));
  expect(res.status).toBe(400);
  expect((await res.json()).error).toContain(msg);
});

test("沒有金鑰時回傳範例合約", async () => {
  const res = await POST(jsonRequest({ files: [img] }));
  expect(await res.json()).toEqual({ text: redactContract(SAMPLE_CONTRACT).text, mock: true });
});

test("不支援的格式 → 400，不呼叫 AI", async () => {
  useGemini();
  const res = await POST(jsonRequest({ files: [{ mediaType: "image/heic", data: "x" }] }));
  expect(res.status).toBe(400);
  expect(generateText).not.toHaveBeenCalled();
});

test("圖片與 PDF 轉成 parts，最後加上辨識指示，effort 為 low", async () => {
  useGemini();
  generateText.mockResolvedValue("第一條 ...");
  const res = await POST(jsonRequest({ files: [img, pdf] }));
  expect(await res.json()).toEqual({ text: "第一條 ...", provider: "Gemini" });

  const { parts, effort } = generateText.mock.calls[0][0];
  expect(effort).toBe("low");
  expect(parts.slice(0, 2)).toEqual([
    { type: "image", mediaType: "image/jpeg", data: "IMG" },
    { type: "pdf", data: "PDF" },
  ]);
  expect(parts[2]).toMatchObject({ type: "text", text: expect.stringContaining("NOT_A_CONTRACT") });
});

test("AI 判斷不是合約 → 422", async () => {
  useGemini();
  generateText.mockResolvedValue("NOT_A_CONTRACT");
  const res = await POST(jsonRequest({ files: [img] }));
  expect(res.status).toBe(422);
  expect((await res.json()).error).toContain("不是租賃契約");
});

test("辨識結果先遮蔽個資才回傳", async () => {
  useGemini();
  generateText.mockResolvedValue("承租人：林小美\n手機：0912-345-678");
  const res = await POST(jsonRequest({ files: [{ mediaType: "image/png", data: "AAA" }] }));
  expect((await res.json()).text).toBe("承租人：〔承租人姓名〕\n手機：〔電話〕");
});
