/**
 * @jest-environment node
 */
// POST /api/analyze：輸入驗證、示範模式、呼叫 AI 與錯誤處理
import { POST } from "@/app/api/analyze/route";
import { MOCK_RESULT } from "@/lib/mock";
import { AIError } from "@/lib/ai/errors";
import { generateJSON } from "@/lib/ai/gemini";
import { clearAIEnv, jsonRequest, useGemini } from "./helpers";

jest.mock("@/lib/ai/gemini", () => ({ generateText: jest.fn(), generateJSON: jest.fn() }));
jest.mock("@/lib/ai/claude", () => ({ generateText: jest.fn(), generateJSON: jest.fn() }));

const CONTRACT = "第一條 押金為三個月租金。第二條 承租人不得申報租賃費用支出。";

beforeEach(() => {
  clearAIEnv();
  jest.clearAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => console.error.mockRestore());

describe("輸入驗證", () => {
  test.each([
    ["太短", { contractText: "押金三個月" }, "太短"],
    ["不是字串", { contractText: 123 }, "太短"],
    ["過長", { contractText: "字".repeat(30001) }, "過長"],
  ])("%s → 400", async (_, body, msg) => {
    const res = await POST(jsonRequest(body));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain(msg);
  });

  test("請求不是 JSON → 500 且不洩漏細節", async () => {
    const res = await POST(jsonRequest("not json"));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe("伺服器發生錯誤，請稍後再試。");
  });
});

test("沒有金鑰時回傳示範資料，不呼叫 AI", async () => {
  const res = await POST(jsonRequest({ contractText: CONTRACT }));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ...MOCK_RESULT, mock: true });
  expect(generateJSON).not.toHaveBeenCalled();
});

test("有金鑰時呼叫 AI，帶入規則與合約，並標示分析來源", async () => {
  useGemini();
  generateJSON.mockResolvedValue({ summary: "s", clauses: [], missingItems: [] });

  const res = await POST(jsonRequest({ contractText: `  ${CONTRACT}  ` }));
  expect(await res.json()).toEqual({ summary: "s", clauses: [], missingItems: [], provider: "Gemini" });

  const { system, parts } = generateJSON.mock.calls[0][0];
  expect(system).toContain("押金上限");
  expect(parts[0].text).toBe(`以下是租賃合約內容：\n\n${CONTRACT}`); // 前後空白已去除
});

test("AI 錯誤轉成對應的狀態碼與訊息", async () => {
  useGemini();
  generateJSON.mockRejectedValue(new AIError("AI 使用量已達上限", 429));
  const res = await POST(jsonRequest({ contractText: CONTRACT }));
  expect(res.status).toBe(429);
  expect((await res.json()).error).toBe("AI 使用量已達上限");
});

test("送給 AI 前遮蔽個資，並告訴 AI〔…〕不是缺漏", async () => {
  useGemini();
  generateJSON.mockResolvedValue({ summary: "s", clauses: [], missingItems: [] });

  await POST(jsonRequest({ contractText: `出租人：王大明 身分證 A123456789\n${CONTRACT}` }));
  const { system, parts } = generateJSON.mock.calls[0][0];
  expect(parts[0].text).toContain("出租人：〔出租人姓名〕 身分證 〔身分證字號〕");
  expect(parts[0].text).not.toMatch(/王大明|A123456789/);
  expect(system).toContain("遮蔽的個資");
});
