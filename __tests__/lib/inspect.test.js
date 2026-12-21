/**
 * @jest-environment node
 */
// AI 看房結果套用到清單：嚴重度優先、不覆蓋使用者手動標記
import { firstIssueSectionId, mergeInspectAnswers } from "@/lib/inspect";

const f = (checklistItemId, level, extra = {}) => ({
  photoIndex: 1, title: `${checklistItemId}-${level}`, description: "", suggestion: `問房東 ${checklistItemId}`, checklistItemId, level, ...extra,
});

describe("mergeInspectAnswers", () => {
  test("red→issue、yellow→ask、green→ok，並標記 ai", () => {
    const out = mergeInspectAnswers({}, [f("leak", "red"), f("outlets", "yellow"), f("light", "green")]);
    expect(out.leak).toMatchObject({ status: "issue", note: "leak-red", ai: true });
    expect(out.outlets).toMatchObject({ status: "ask", note: "問房東 outlets", ai: true }); // yellow 用建議當備註
    expect(out.light).toMatchObject({ status: "ok", ai: true });
  });

  test("同一項目有多個發現時，以最嚴重的為準（不受順序影響）", () => {
    const out = mergeInspectAnswers({}, [f("leak", "green"), f("leak", "yellow"), f("leak", "red")]);
    expect(out.leak.status).toBe("issue");
  });

  test("不覆蓋使用者手動標記的項目", () => {
    const prev = { leak: { status: "ok", note: "我看過了" } };
    const out = mergeInspectAnswers(prev, [f("leak", "red")]);
    expect(out.leak).toEqual(prev.leak);
  });

  test("之前由 AI 標記的項目可以被新結果更新", () => {
    const prev = { leak: { status: "ok", ai: true } };
    expect(mergeInspectAnswers(prev, [f("leak", "red")]).leak.status).toBe("issue");
  });

  test("checklistItemId 為 none 的發現不寫入清單", () => {
    expect(mergeInspectAnswers({}, [f("none", "red")])).toEqual({});
  });

  test("依 photoIndex（從 1 開始）帶入照片預覽", () => {
    const photos = [{ preview: "p1" }, { preview: "p2" }];
    expect(mergeInspectAnswers({}, [f("leak", "red", { photoIndex: 2 })], photos).leak.photo).toBe("p2");
  });

  test("不修改原本的物件", () => {
    const prev = { wall: { status: "issue" } };
    const copy = structuredClone(prev);
    mergeInspectAnswers(prev, [f("leak", "red")]);
    expect(prev).toEqual(copy);
  });
});

describe("firstIssueSectionId", () => {
  test("回傳第一個非 green 發現所在的分類", () => {
    expect(firstIssueSectionId([f("light", "green"), f("lock", "red")])).toBe("safety");
  });

  test("沒有問題時回傳 null", () => {
    expect(firstIssueSectionId([f("light", "green"), f("none", "red")])).toBeNull();
  });
});
