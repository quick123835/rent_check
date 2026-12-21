/**
 * @jest-environment node
 */
// AI 看房結果套用到清單：嚴重度優先、不覆蓋使用者手動標記
import { applyInspectResult, firstIssueSectionId, isListed, mergeInspectAnswers } from "@/lib/inspect";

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
    const prev = { leak: { status: "issue", note: "我看過了" } };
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

describe("applyInspectResult", () => {
  test("回傳實際標記的項目，不含手動標記的項目", () => {
    const prev = { leak: { status: "issue" } };
    const { marked } = applyInspectResult(prev, [f("leak", "red"), f("wall", "red"), f("exit", "yellow"), f("none", "red")]);
    expect(marked.sort()).toEqual(["exit", "wall"]);
  });

  test("目前房型看不到的項目不寫入、不計算", () => {
    const visibleIds = new Set(["wall"]);
    const { answers, marked } = applyInspectResult({}, [f("wall", "red"), f("gas", "yellow")], { visibleIds });
    expect(answers.gas).toBeUndefined();
    expect(marked).toEqual(["wall"]);
  });

  test("手動標 OK、AI 判斷 red／yellow：狀態不變，記下提醒", () => {
    const prev = { leak: { status: "ok", note: "看過了" }, light: { status: "ok" } };
    const { answers, marked, conflicts } = applyInspectResult(prev, [f("leak", "red"), f("light", "yellow")]);
    expect(answers.leak).toEqual({ status: "ok", note: "看過了", aiWarning: { level: "red", title: "leak-red" } });
    expect(answers.light.aiWarning.level).toBe("yellow");
    expect(conflicts.sort()).toEqual(["leak", "light"]);
    expect(marked).toEqual([]);
  });

  test("手動標 OK、AI 也判斷 green：不算衝突", () => {
    const prev = { light: { status: "ok" } };
    const { answers, conflicts } = applyInspectResult(prev, [f("light", "green")]);
    expect(answers.light).toEqual(prev.light);
    expect(conflicts).toEqual([]);
  });

  test("同一項目有 green 與 red 時，以 red 判斷衝突", () => {
    const { conflicts } = applyInspectResult({ leak: { status: "ok" } }, [f("leak", "green"), f("leak", "red")]);
    expect(conflicts).toEqual(["leak"]);
  });
});

describe("isListed", () => {
  test("none 或看不到的項目不算", () => {
    expect(isListed(f("none", "red"))).toBe(false);
    expect(isListed(f("gas", "red"), new Set(["wall"]))).toBe(false);
    expect(isListed(f("gas", "red"))).toBe(true);
  });
});

describe("firstIssueSectionId", () => {
  test("略過目前房型看不到的項目", () => {
    expect(firstIssueSectionId([f("gas", "red"), f("light", "yellow")], new Set(["light"]))).toBe("environment");
  });

  test("回傳第一個非 green 發現所在的分類", () => {
    expect(firstIssueSectionId([f("light", "green"), f("lock", "red")])).toBe("safety");
  });

  test("沒有問題時回傳 null", () => {
    expect(firstIssueSectionId([f("light", "green"), f("none", "red")])).toBeNull();
  });
});
