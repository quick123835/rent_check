// 健檢總覽：各等級數量與缺漏事項
import { render, screen } from "@testing-library/react";
import RiskSummary from "@/components/RiskSummary/RiskSummary";

const clauses = [{ level: "red" }, { level: "red" }, { level: "yellow" }];


test("統計紅黃綠數量並顯示總結", () => {
  render(<RiskSummary summary="有兩項違規" clauses={clauses} missingItems={[]} />);
  expect(screen.getByText("違反規範").previousSibling).toHaveTextContent("2");
  expect(screen.getByText("建議確認").previousSibling).toHaveTextContent("1");
  expect(screen.getByText("符合規範").previousSibling).toHaveTextContent("0");
  expect(screen.getByText("有兩項違規")).toBeInTheDocument();
});

test("有缺漏事項時列出", () => {
  render(<RiskSummary summary="s" clauses={[]} missingItems={["契約審閱期", "押金返還"]} />);
  expect(screen.getByText("⚠️ 合約中沒寫到")).toBeInTheDocument();
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["契約審閱期", "押金返還"]);
});

test("沒有缺漏事項時不顯示該區塊", () => {
  render(<RiskSummary summary="s" clauses={[]} missingItems={[]} />);
  expect(screen.queryByText("⚠️ 合約中沒寫到")).toBeNull();
});

