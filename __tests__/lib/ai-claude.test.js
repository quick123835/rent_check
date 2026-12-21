/**
 * @jest-environment node
 */
// Claude 適配器：mock 掉 @anthropic-ai/sdk，確認送出的參數與回傳處理（不會真的呼叫 Claude）
import { z } from "zod";
import { generateJSON, generateText } from "@/lib/ai/claude";

const mockCreate = jest.fn();
const mockParse = jest.fn();

jest.mock("@anthropic-ai/sdk", () => {
  class APIError extends Error {
    constructor(status, message) {
      super(message);
      this.status = status;
    }
  }
  const Anthropic = jest.fn(() => ({ messages: { create: mockCreate, parse: mockParse } }));
  Anthropic.APIError = APIError;
  return { __esModule: true, default: Anthropic };
});
jest.mock("@anthropic-ai/sdk/helpers/zod", () => ({
  zodOutputFormat: jest.fn(() => ({ type: "json_schema", schema: "mock-schema" })),
}));

beforeEach(() => {
  mockCreate.mockReset();
  mockParse.mockReset();
});

const parts = [
  { type: "text", text: "請看" },
  { type: "image", mediaType: "image/png", data: "IMG" },
  { type: "pdf", data: "PDF" },
];

describe("generateText", () => {
  test("把共用 parts 轉成 Claude 格式，並帶入 effort", async () => {
    mockCreate.mockResolvedValue({ stop_reason: "end_turn", content: [{ type: "text", text: "第一條" }, { type: "text", text: "第二條" }] });
    await expect(generateText({ system: "sys", parts, effort: "low" })).resolves.toBe("第一條第二條");

    const req = mockCreate.mock.calls[0][0];
    expect(req).toMatchObject({ model: "claude-opus-5-5", system: "sys", output_config: { effort: "low" } });
    expect(req.messages[0].content).toEqual([
      { type: "text", text: "請看" },
      { type: "image", source: { type: "base64", media_type: "image/png", data: "IMG" } },
      { type: "document", source: { type: "base64", media_type: "application/pdf", data: "PDF" } },
    ]);
  });

  test("只取 text 區塊（忽略 thinking 等其他區塊）", async () => {
    mockCreate.mockResolvedValue({ stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" }, { type: "text", text: "答案" }] });
    await expect(generateText({ parts })).resolves.toBe("答案");
  });

  test("模型拒絕時回 422", async () => {
    mockCreate.mockResolvedValue({ stop_reason: "refusal", content: [] });
    await expect(generateText({ parts })).rejects.toMatchObject({ status: 422 });
  });

  test("API 錯誤轉成中文訊息（401 金鑰無效）", async () => {
    const { default: Anthropic } = jest.requireMock("@anthropic-ai/sdk");
    mockCreate.mockRejectedValue(new Anthropic.APIError(401, "invalid x-api-key"));
    await expect(generateText({ parts })).rejects.toMatchObject({ status: 500, hint: expect.stringContaining("Claude API key 無效") });
  });
});

describe("generateJSON", () => {
  const schema = z.object({ ok: z.boolean() });

  test("使用 messages.parse + zodOutputFormat，回傳 parsed_output", async () => {
    mockParse.mockResolvedValue({ stop_reason: "end_turn", parsed_output: { ok: true } });
    await expect(generateJSON({ parts, schema })).resolves.toEqual({ ok: true });
    expect(mockParse.mock.calls[0][0].output_config).toEqual({ format: { type: "json_schema", schema: "mock-schema" } });
  });

  test("沒有 parsed_output 時給格式錯誤", async () => {
    mockParse.mockResolvedValue({ stop_reason: "end_turn", parsed_output: null });
    await expect(generateJSON({ parts, schema })).rejects.toThrow("AI 回傳格式有誤");
  });

  test("429 轉成使用量上限", async () => {
    const { default: Anthropic } = jest.requireMock("@anthropic-ai/sdk");
    mockParse.mockRejectedValue(new Anthropic.APIError(429, "rate limited"));
    await expect(generateJSON({ parts, schema })).rejects.toMatchObject({ status: 429 });
  });
});
