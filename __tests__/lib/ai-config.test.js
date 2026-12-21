/**
 * @jest-environment node
 */
// AI 設定：有 Gemini 金鑰才呼叫 AI，USE_MOCK_DATA=true 時一律使用示範資料
import { getProvider, getProviderLabel, isMockMode } from "@/lib/ai/config";

const ENV_KEYS = ["GEMINI_API_KEY", "USE_MOCK_DATA"];
afterEach(() => ENV_KEYS.forEach((k) => delete process.env[k]));

const setEnv = (vars) => Object.assign(process.env, vars);

test("沒有金鑰時使用示範資料", () => {
  expect(getProvider()).toBe("mock");
  expect(isMockMode()).toBe(true);
  expect(getProviderLabel()).toBe("示範資料");
});

test("有 GEMINI_API_KEY 時使用 Gemini", () => {
  setEnv({ GEMINI_API_KEY: "k" });
  expect(getProvider()).toBe("gemini");
  expect(isMockMode()).toBe(false);
  expect(getProviderLabel()).toBe("Gemini");
});

test.each(["true", "TRUE", "1"])("USE_MOCK_DATA=%s：有金鑰也使用示範資料", (value) => {
  setEnv({ GEMINI_API_KEY: "k", USE_MOCK_DATA: value });
  expect(getProvider()).toBe("mock");
  expect(getProviderLabel()).toBe("示範資料");
});

test.each(["false", "", "0"])("USE_MOCK_DATA=%s：照常呼叫 Gemini", (value) => {
  setEnv({ GEMINI_API_KEY: "k", USE_MOCK_DATA: value });
  expect(getProvider()).toBe("gemini");
});
