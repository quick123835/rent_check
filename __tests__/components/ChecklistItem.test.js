// 清單項目：勾選狀態、AI 標籤、備註欄
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ChecklistItem from "@/components/ChecklistItem/ChecklistItem";

const item = { id: "leak", text: "天花板有無水漬", visual: true };

test("可拍照判讀的項目顯示 📷 AI 標籤", () => {
  render(<ChecklistItem item={item} onChange={() => {}} />);
  expect(screen.getByText("📷 AI")).toBeInTheDocument();
  expect(screen.queryByText("🤖 AI 已判讀")).toBeNull();
});

test("AI 已判讀的項目改顯示 🤖 標籤", () => {
  render(<ChecklistItem item={item} value={{ status: "issue", ai: true }} onChange={() => {}} />);
  expect(screen.getByText("🤖 AI 已判讀")).toBeInTheDocument();
  expect(screen.queryByText("📷 AI")).toBeNull();
});

test("點選狀態會回傳新值，且清除 AI 標記（變成使用者手動標記）", async () => {
  const onChange = jest.fn();
  render(<ChecklistItem item={item} value={{ status: "ok", ai: true }} onChange={onChange} />);
  await userEvent.click(screen.getByRole("button", { name: /有問題/ }));
  expect(onChange).toHaveBeenCalledWith({ status: "issue", ai: false, aiWarning: undefined });
});

test("再點一次已選的狀態會取消", async () => {
  const onChange = jest.fn();
  render(<ChecklistItem item={item} value={{ status: "ok" }} onChange={onChange} />);
  expect(screen.getByRole("button", { name: /OK/ })).toHaveAttribute("aria-pressed", "true");
  await userEvent.click(screen.getByRole("button", { name: /OK/ }));
  expect(onChange).toHaveBeenCalledWith({ status: undefined, ai: false, aiWarning: undefined });
});

test.each([
  [undefined, false],
  ["ok", false],
  ["issue", true],
  ["ask", true],
])("狀態 %s 時備註欄顯示：%s", (status, shown) => {
  render(<ChecklistItem item={item} value={{ status }} onChange={() => {}} />);
  expect(screen.queryByRole("textbox") !== null).toBe(shown);
});

test("輸入備註會回傳新值", async () => {
  const onChange = jest.fn();
  render(<ChecklistItem item={item} value={{ status: "ask", note: "" }} onChange={onChange} />);
  await userEvent.type(screen.getByRole("textbox"), "熱");
  expect(onChange).toHaveBeenLastCalledWith({ status: "ask", note: "熱" });
});

test("有照片時可以移除", async () => {
  const onChange = jest.fn();
  render(<ChecklistItem item={item} value={{ photo: "blob:x" }} onChange={onChange} />);
  expect(screen.getByAltText("看房照片")).toHaveAttribute("src", "blob:x");
  await userEvent.click(screen.getByRole("button", { name: "移除照片" }));
  expect(onChange).toHaveBeenCalledWith({ photo: undefined });
});

test("標 OK 但 AI 判斷有問題時顯示提醒；改選狀態後提醒清除", async () => {
  const onChange = jest.fn();
  render(<ChecklistItem item={item} value={{ status: "ok", aiWarning: { level: "red", title: "天花板水漬" } }} onChange={onChange} />);
  expect(screen.getByText(/AI 從照片判斷「天花板水漬」，但你標為 OK/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /有問題/ }));
  expect(onChange).toHaveBeenCalledWith({ status: "issue", ai: false, aiWarning: undefined });
});

test("不是 OK 時不顯示 AI 提醒", () => {
  render(<ChecklistItem item={item} value={{ status: "ask", aiWarning: { level: "red", title: "天花板水漬" } }} onChange={() => {}} />);
  expect(screen.queryByText(/AI 從照片判斷/)).toBeNull();
});
