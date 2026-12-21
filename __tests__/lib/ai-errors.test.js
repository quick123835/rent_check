/**
 * @jest-environment node
 */
// 錯誤轉換：各家 API 的 HTTP 狀態轉成統一的中文訊息
import { AIError, fromStatus, toErrorResponse } from "@/lib/ai/errors";

describe("fromStatus", () => {
  test.each([401, 403])("%i → 金鑰無效", (status) => {
    const err = fromStatus(status, "Claude");
    expect(err).toBeInstanceOf(AIError);
    // 使用者看到的訊息不提伺服器設定檔
    expect(err.message).toBe("AI 服務設定有誤，暫時無法使用，請稍後再試或聯絡網站管理員。");
    expect(err.message).not.toContain(".env");
    expect(err.status).toBe(500);
    // 給開發者的提示留在 hint
    expect(err.hint).toContain("Claude API key 無效");
  });

  test("Gemini 金鑰錯誤回 400，從 message 辨識", () => {
    const err = fromStatus(400, "Gemini", { message: "API key not valid. Please pass a valid API key." });
    expect(err.hint).toContain("Gemini API key 無效");
  });

  test("Gemini 金鑰錯誤回 400，從 body 的 API_KEY_INVALID 辨識", () => {
    const err = fromStatus(400, "Gemini", { message: "Bad Request", body: '{"reason":"API_KEY_INVALID"}' });
    expect(err.hint).toContain("API key 無效");
  });

  test("其他 400 → 無法處理請求", () => {
    const err = fromStatus(400, "Gemini", { message: "Model not found" });
    expect(err.message).toContain("無法處理這個請求");
    expect(err.status).toBe(502);
  });

  test("429 → 使用量上限，保留 429", () => {
    const err = fromStatus(429, "Gemini");
    expect(err.message).toContain("使用量已達上限");
    expect(err.status).toBe(429);
  });

  test("其他錯誤顯示狀態碼；沒有狀態碼時顯示連線失敗", () => {
    expect(fromStatus(503, "Gemini").message).toContain("503");
    expect(fromStatus(undefined, "Gemini").message).toContain("連線失敗");
  });

  test("保留原始錯誤在 cause，方便除錯", () => {
    const cause = new Error("raw");
    expect(fromStatus(500, "Claude", cause).cause).toBe(cause);
  });
});

describe("toErrorResponse", () => {
  beforeEach(() => jest.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => console.error.mockRestore());

  test("AIError 回傳它的訊息與狀態碼", async () => {
    const res = toErrorResponse(new AIError("額度用完", 429));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "額度用完" });
  });

  test("金鑰錯誤：前端只拿到通用訊息，設定提示只印在伺服器 log", async () => {
    const res = toErrorResponse(fromStatus(401, "Claude"));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain(".env");
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining(".env.local"));
  });

  test("未預期的錯誤不洩漏內部訊息", async () => {
    const res = toErrorResponse(new Error("database password is 1234"));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "伺服器發生錯誤，請稍後再試。" });
  });
});
