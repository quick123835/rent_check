/**
 * @jest-environment node
 */
// Gemini 適配器：mock 掉 @google/genai，確認送出的參數與回傳處理（不會真的呼叫 Google）
import { z } from "zod";
import { generateJSON, generateText } from "@/lib/ai/gemini";
import { AIError } from "@/lib/ai/errors";

const mockCreate = jest.fn();
jest.mock("@google/genai", () => ({
  GoogleGenAI: jest.fn(() => ({ interactions: { create: mockCreate } })),
}));

beforeEach(() => mockCreate.mockReset());

const parts = [
  { type: "text", text: "請看" },
  { type: "image", mediaType: "image/jpeg", data: "IMG" },
  { type: "pdf", data: "PDF" },
];

describe("generateText", () => {
  test("把共用 parts 轉成 Gemini 格式，並設定不保存對話", async () => {
    mockCreate.mockResolvedValue({ output_text: "  合約文字  " });
    await expect(generateText({ system: "sys", parts, effort: "low" })).resolves.toBe("合約文字");

    const req = mockCreate.mock.calls[0][0];
    expect(req).toMatchObject({
      model: "gemini-3.5-flash",
      store: false,
      system_instruction: "sys",
      generation_config: { thinking_level: "low" },
    });
    expect(req.input).toEqual([
      { type: "text", text: "請看" },
      { type: "image", data: "IMG", mime_type: "image/jpeg" },
      { type: "document", data: "PDF", mime_type: "application/pdf" },
    ]);
  });

  test("沒有 system / effort 時不送這兩個參數", async () => {
    mockCreate.mockResolvedValue({ output_text: "x" });
    await generateText({ parts: [{ type: "text", text: "hi" }] });
    const req = mockCreate.mock.calls[0][0];
    expect(req).not.toHaveProperty("system_instruction");
    expect(req).not.toHaveProperty("generation_config");
  });

  test("空白回應視為被擋下（422）", async () => {
    mockCreate.mockResolvedValue({ output_text: "   " });
    await expect(generateText({ parts })).rejects.toMatchObject({ status: 422 });
  });

  test("不支援的內容類型", async () => {
    await expect(generateText({ parts: [{ type: "audio" }] })).rejects.toThrow("不支援的內容類型");
  });

  test("SDK 的 HTTP 錯誤轉成中文訊息（400 金鑰無效）", async () => {
    mockCreate.mockRejectedValue(Object.assign(new Error("Bad Request"), { status: 400, body: "API_KEY_INVALID" }));
    await expect(generateText({ parts })).rejects.toMatchObject({ status: 500, hint: expect.stringContaining("Gemini API key 無效") });
  });

  test("沒有狀態碼的錯誤原樣拋出", async () => {
    const raw = new Error("network down");
    mockCreate.mockRejectedValue(raw);
    await expect(generateText({ parts })).rejects.toBe(raw);
  });
});

describe("generateJSON", () => {
  const schema = z.object({ items: z.array(z.string()) });

  test("送出 JSON Schema（不含 $schema），並用 Zod 驗證結果", async () => {
    mockCreate.mockResolvedValue({ output_text: '{"items":["押金過高"]}' });
    await expect(generateJSON({ parts, schema })).resolves.toEqual({ items: ["押金過高"] });

    const { response_format } = mockCreate.mock.calls[0][0];
    expect(response_format).toMatchObject({ type: "text", mime_type: "application/json" });
    expect(response_format.schema).not.toHaveProperty("$schema");
    expect(response_format.schema.properties).toHaveProperty("items");
  });

  test("回傳不是 JSON 時給格式錯誤", async () => {
    mockCreate.mockResolvedValue({ output_text: "抱歉我無法回答" });
    await expect(generateJSON({ parts, schema })).rejects.toThrow("AI 回傳格式有誤");
  });

  test("JSON 不符合 schema 時給格式錯誤", async () => {
    mockCreate.mockResolvedValue({ output_text: '{"items":"不是陣列"}' });
    const err = await generateJSON({ parts, schema }).catch((e) => e);
    expect(err).toBeInstanceOf(AIError);
    expect(err.message).toContain("AI 回傳格式有誤");
  });
});
