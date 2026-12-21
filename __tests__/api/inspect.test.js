/**
 * @jest-environment node
 */
// POST /api/inspect：照片驗證、示範模式分配照片編號、照片標號後送 AI
import { POST } from "@/app/api/inspect/route";
import { MOCK_INSPECT } from "@/lib/mock";
import { generateJSON } from "@/lib/ai/gemini";
import { clearAIEnv, jsonRequest, useGemini } from "./helpers";

jest.mock("@/lib/ai/gemini", () => ({ generateText: jest.fn(), generateJSON: jest.fn() }));

const photo = (n) => ({ mediaType: "image/jpeg", data: `P${n}` });

beforeEach(() => {
  clearAIEnv();
  jest.clearAllMocks();
});

test.each([
  ["沒有照片", { files: [] }, "至少上傳一張"],
  ["超過 6 張", { files: [1, 2, 3, 4, 5, 6, 7].map(photo) }, "最多檢查 6"],
  ["混入 PDF", { files: [photo(1), { mediaType: "application/pdf", data: "x" }] }, "只能上傳照片"],
])("%s → 400", async (_, body, msg) => {
  const res = await POST(jsonRequest(body));
  expect(res.status).toBe(400);
  expect((await res.json()).error).toContain(msg);
});

test("示範模式：照片夠多時保留原本的 photoIndex", async () => {
  const res = await POST(jsonRequest({ files: [photo(1), photo(2)] }));
  const data = await res.json();
  expect(data.mock).toBe(true);
  expect(data.findings.map((f) => f.photoIndex)).toEqual(MOCK_INSPECT.findings.map((f) => f.photoIndex));
});

test("示範模式：只上傳一張時，photoIndex 都指向第 1 張", async () => {
  const data = await (await POST(jsonRequest({ files: [photo(1)] }))).json();
  expect(data.findings).toHaveLength(MOCK_INSPECT.findings.length);
  for (const f of data.findings) expect(f.photoIndex).toBe(1);
});

test("呼叫 AI 時：每張照片前加上編號，並標示分析來源", async () => {
  useGemini();
  generateJSON.mockResolvedValue({ summary: "s", findings: [] });

  const res = await POST(jsonRequest({ files: [photo(1), photo(2)] }));
  expect(await res.json()).toEqual({ summary: "s", findings: [], provider: "Gemini" });

  const { parts, system } = generateJSON.mock.calls[0][0];
  expect(system).toContain("leak");
  expect(parts).toEqual([
    { type: "text", text: "第 1 張照片：" },
    { type: "image", mediaType: "image/jpeg", data: "P1" },
    { type: "text", text: "第 2 張照片：" },
    { type: "image", mediaType: "image/jpeg", data: "P2" },
    { type: "text", text: "請檢查以上看房照片。" },
  ]);
});

test("提示詞要求特別檢查裸露電線與瓦斯（對應 outlets、gas）", async () => {
  useGemini();
  generateJSON.mockResolvedValue({ summary: "s", findings: [] });
  await POST(jsonRequest({ files: [photo(1)] }));
  const { system } = generateJSON.mock.calls[0][0];
  expect(system).toMatch(/裸露或破損的電線.*red，對應 outlets/);
  expect(system).toMatch(/瓦斯.*red，對應 gas/);
});
