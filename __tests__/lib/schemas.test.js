/**
 * @jest-environment node
 */
// Zod schema：確認 AI 回傳格式的驗證規則，以及示範資料符合格式
import { InspectSchema, ResultSchema } from "@/lib/schemas";
import { MOCK_INSPECT, MOCK_RESULT } from "@/lib/mock";
import { VISUAL_ITEMS } from "@/lib/checklist-data";

const clause = { title: "押金", clauseText: "押金三個月", level: "red", issue: "超過上限", legalBasis: "第7條", suggestion: "請改為兩個月" };

describe("ResultSchema", () => {
  test("示範資料符合格式（前端拿到的格式與真實 AI 一致）", () => {
    expect(ResultSchema.safeParse(MOCK_RESULT).success).toBe(true);
  });

  test("接受正確格式", () => {
    expect(ResultSchema.safeParse({ summary: "s", clauses: [clause], missingItems: [] }).success).toBe(true);
  });

  test.each(["orange", "", undefined])("拒絕不合法的 level：%p", (level) => {
    expect(ResultSchema.safeParse({ summary: "s", clauses: [{ ...clause, level }], missingItems: [] }).success).toBe(false);
  });

  test("缺少 missingItems 時驗證失敗", () => {
    expect(ResultSchema.safeParse({ summary: "s", clauses: [] }).success).toBe(false);
  });
});

describe("InspectSchema", () => {
  const finding = { photoIndex: 1, title: "壁癌", level: "red", description: "牆角發霉", checklistItemId: "leak", suggestion: "問房東" };

  test("示範資料符合格式", () => {
    expect(InspectSchema.safeParse(MOCK_INSPECT).success).toBe(true);
  });

  test("checklistItemId 可以是任何可拍照判讀的項目或 none", () => {
    for (const id of [...VISUAL_ITEMS.map((it) => it.id), "none"]) {
      expect(InspectSchema.safeParse({ summary: "s", findings: [{ ...finding, checklistItemId: id }] }).success).toBe(true);
    }
  });

  test("拒絕不可拍照判讀的項目（例如水壓）", () => {
    expect(InspectSchema.safeParse({ summary: "s", findings: [{ ...finding, checklistItemId: "water-pressure" }] }).success).toBe(false);
  });

  test("photoIndex 必須是整數", () => {
    expect(InspectSchema.safeParse({ summary: "s", findings: [{ ...finding, photoIndex: 1.5 }] }).success).toBe(false);
  });
});
