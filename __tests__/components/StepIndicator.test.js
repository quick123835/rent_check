// 步驟指示：已完成顯示 ✓，目前與之後的步驟顯示編號
import { render, screen } from "@testing-library/react";
import StepIndicator from "@/components/StepIndicator/StepIndicator";

test("current=1 時第一步完成，第二、三步顯示編號", () => {
  render(<StepIndicator current={1} />);
  const items = screen.getAllByRole("listitem");
  expect(items.map((li) => li.textContent)).toEqual(["✓上傳合約", "2確認文字", "3健檢報告"]);
});
