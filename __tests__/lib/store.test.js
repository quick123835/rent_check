/**
 * 前端暫存與 postJSON（jsdom 環境，有 sessionStorage）
 */
import { getFiles, getResult, getText, postJSON, setFiles, setResult, setText } from "@/lib/store";

beforeEach(() => sessionStorage.clear());

describe("暫存", () => {
  test("檔案只放在記憶體，不寫入 sessionStorage", () => {
    setFiles([{ name: "a.jpg", data: "xxx" }]);
    expect(getFiles()).toHaveLength(1);
    expect(sessionStorage.length).toBe(0);
  });

  test("合約文字與結果存在 sessionStorage", () => {
    setText("合約內容");
    setResult({ summary: "s" });
    expect(getText()).toBe("合約內容");
    expect(getResult()).toEqual({ summary: "s" });
  });

  test("沒有資料或資料損壞時回傳預設值", () => {
    expect(getText()).toBe("");
    sessionStorage.setItem("rent-check:result", "{壞掉的 JSON");
    expect(getResult()).toBeNull();
  });
});

describe("postJSON", () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  const mockFetch = (impl) => {
    global.fetch = jest.fn(impl);
  };

  test("成功時回傳 JSON，並以 POST 送出", async () => {
    mockFetch(async () => ({ ok: true, json: async () => ({ text: "ok" }) }));
    await expect(postJSON("/api/x", { a: 1 })).resolves.toEqual({ text: "ok" });
    const [url, init] = global.fetch.mock.calls[0];
    expect(url).toBe("/api/x");
    expect(init).toMatchObject({ method: "POST", body: JSON.stringify({ a: 1 }) });
    expect(init.signal).toBeDefined(); // 有逾時設定
  });

  test("伺服器回錯誤時，顯示伺服器給的訊息", async () => {
    mockFetch(async () => ({ ok: false, json: async () => ({ error: "合約內容太短" }) }));
    await expect(postJSON("/api/x", {})).rejects.toThrow("合約內容太短");
  });

  test("錯誤回應不是 JSON 時，顯示預設訊息", async () => {
    mockFetch(async () => ({ ok: false, json: async () => { throw new Error("not json"); } }));
    await expect(postJSON("/api/x", {})).rejects.toThrow("發生錯誤，請稍後再試。");
  });

  test("逾時時顯示逾時訊息", async () => {
    mockFetch(async () => { throw Object.assign(new Error("timeout"), { name: "TimeoutError" }); });
    await expect(postJSON("/api/x", {})).rejects.toThrow("AI 回應逾時");
  });

  test("連不上伺服器時顯示連線訊息", async () => {
    mockFetch(async () => { throw new TypeError("Failed to fetch"); });
    await expect(postJSON("/api/x", {})).rejects.toThrow("無法連線到伺服器");
  });
});
