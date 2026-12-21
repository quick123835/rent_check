/**
 * @jest-environment node
 */
// 法規規則表：確認規則完整、prompt 格式正確
import { RULES, rulesToPrompt } from "@/lib/rules";

describe("RULES", () => {
  test("每條規則都有必要欄位", () => {
    for (const r of RULES) {
      expect(r).toEqual(
        expect.objectContaining({ id: expect.any(String), title: expect.any(String), rule: expect.any(String), basis: expect.any(String) })
      );
      expect(["應記載", "不得記載"]).toContain(r.type);
    }
  });

  test("id 不重複", () => {
    const ids = RULES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("包含核心規則：押金上限、禁止報稅、禁止遷戶籍", () => {
    const ids = RULES.map((r) => r.id);
    expect(ids).toEqual(expect.arrayContaining(["deposit", "no-tax-deduction", "no-household"]));
  });
});

describe("rulesToPrompt", () => {
  test("每條規則一行，依序編號並附上類型與依據", () => {
    const lines = rulesToPrompt().split("\n");
    expect(lines).toHaveLength(RULES.length);
    expect(lines[0]).toBe(`1. 【${RULES[0].type}】${RULES[0].title}：${RULES[0].rule}（依據：${RULES[0].basis}）`);
    expect(lines.at(-1)).toMatch(new RegExp(`^${RULES.length}\\. 【`));
  });
});
