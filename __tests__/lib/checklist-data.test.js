/**
 * @jest-environment node
 */
// 看房清單資料：id 唯一、可拍照判讀項目正確篩選
import { CHECKLIST, ROOM_TYPES, VISUAL_ITEMS } from "@/lib/checklist-data";

test("所有清單項目 id 不重複", () => {
  const ids = CHECKLIST.flatMap((s) => s.items.map((it) => it.id));
  expect(new Set(ids).size).toBe(ids.length);
});

test("VISUAL_ITEMS 只包含 visual: true 的項目", () => {
  const expected = CHECKLIST.flatMap((s) => s.items).filter((it) => it.visual);
  expect(VISUAL_ITEMS).toEqual(expected);
  expect(VISUAL_ITEMS.map((it) => it.id)).toContain("leak");
});

test("roomTypes 只使用已定義的房型", () => {
  const valid = ROOM_TYPES.map((r) => r.id);
  for (const it of CHECKLIST.flatMap((s) => s.items)) {
    for (const t of it.roomTypes ?? []) expect(valid).toContain(t);
  }
});
