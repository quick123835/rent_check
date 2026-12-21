/**
 * @jest-environment node
 */
// AI 供應商選擇：依 AI_PROVIDER 與金鑰決定 gemini / claude / mock
import { getProvider, getProviderLabel, isMockMode } from "@/lib/ai/config";

const ENV_KEYS = ["AI_PROVIDER", "GEMINI_API_KEY", "ANTHROPIC_API_KEY", "USE_MOCK_DATA"];
afterEach(() => ENV_KEYS.forEach((k) => delete process.env[k]));

const setEnv = (vars) => Object.assign(process.env, vars);

test("沒有任何設定時使用示範資料", () => {
  expect(getProvider()).toBe("mock");
  expect(isMockMode()).toBe(true);
  expect(getProviderLabel()).toBe("示範資料");
});

test.each(["true", "TRUE", "1"])("USE_MOCK_DATA=%s：有金鑰也使用示範資料", (value) => {
  setEnv({ GEMINI_API_KEY: "k", USE_MOCK_DATA: value });
  expect(getProvider()).toBe("mock");
  expect(getProviderLabel()).toBe("示範資料");
});

test.each(["false", "", "0"])("USE_MOCK_DATA=%s：照常呼叫 AI", (value) => {
  setEnv({ GEMINI_API_KEY: "k", USE_MOCK_DATA: value });
  expect(getProvider()).toBe("gemini");
});

test("預設使用 Gemini（只設定 GEMINI_API_KEY）", () => {
  setEnv({ GEMINI_API_KEY: "k" });
  expect(getProvider()).toBe("gemini");
  expect(getProviderLabel()).toBe("Gemini");
});

test("AI_PROVIDER=claude 且有 ANTHROPIC_API_KEY 時使用 Claude（大小寫不拘）", () => {
  setEnv({ AI_PROVIDER: "Claude", ANTHROPIC_API_KEY: "k" });
  expect(getProvider()).toBe("claude");
  expect(getProviderLabel()).toBe("Claude");
});

test("選了 Claude 但只有 Gemini 金鑰時，退回示範資料（不會偷偷改用別家）", () => {
  setEnv({ AI_PROVIDER: "claude", GEMINI_API_KEY: "k" });
  expect(getProvider()).toBe("mock");
});

test("未知的 AI_PROVIDER 退回示範資料並警告", () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  setEnv({ AI_PROVIDER: "openai", GEMINI_API_KEY: "k" });
  expect(getProvider()).toBe("mock");
  expect(warn).toHaveBeenCalled();
  warn.mockRestore();
});
