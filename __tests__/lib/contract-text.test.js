/**
 * @jest-environment node
 */
// 合約文字字數檢查：確認頁的提示與 API 共用
import { MAX_LENGTH, MIN_LENGTH, checkContractText } from "@/lib/contract-text";

test("空白時不能送出，也不顯示提示（由上方說明引導）", () => {
  expect(checkContractText("   ")).toEqual({ ok: false, length: 0, message: "" });
});

test("不足最低字數時提示還差幾字", () => {
  const r = checkContractText("押金三個月");
  expect(r.ok).toBe(false);
  expect(r.message).toBe(`還差 ${MIN_LENGTH - 5} 字才能開始健檢（至少 ${MIN_LENGTH} 字）`);
});

test("前後空白不計入字數", () => {
  expect(checkContractText(`  ${"字".repeat(MIN_LENGTH)}  `)).toMatchObject({ ok: true, length: MIN_LENGTH });
});

test("剛好在上下限內可以送出，並顯示字數", () => {
  expect(checkContractText("字".repeat(MIN_LENGTH)).ok).toBe(true);
  expect(checkContractText("字".repeat(MAX_LENGTH))).toMatchObject({ ok: true, message: "共 30,000 字" });
});

test("超過上限時提示分段", () => {
  expect(checkContractText("字".repeat(MAX_LENGTH + 1))).toMatchObject({ ok: false, message: "超過 30,000 字上限，請分段檢查" });
});
