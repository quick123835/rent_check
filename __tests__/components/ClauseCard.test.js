// 條款卡片：顯示等級、原文、話術與依據；缺漏項目不顯示原文
import { render, screen } from "@testing-library/react";
import ClauseCard from "@/components/ClauseCard/ClauseCard";

const clause = {
  title: "押金超過上限",
  clauseText: "押金為三個月租金",
  level: "red",
  issue: "押金最多兩個月",
  legalBasis: "租賃條例第7條",
  suggestion: "請改成兩個月",
};

test("顯示完整條款資訊", () => {
  render(<ClauseCard clause={clause} />);
  expect(screen.getByRole("heading", { name: "押金超過上限" })).toBeInTheDocument();
  expect(screen.getByText("🔴 違反規範")).toBeInTheDocument();
  expect(screen.getByText("押金為三個月租金")).toBeInTheDocument();
  expect(screen.getByText("請改成兩個月")).toBeInTheDocument();
  expect(screen.getByText("📘 依據：租賃條例第7條")).toBeInTheDocument();
});

test("合約缺漏（沒有原文、話術、依據）時不顯示這些區塊", () => {
  const { container } = render(<ClauseCard clause={{ ...clause, clauseText: "", suggestion: "", legalBasis: "" }} />);
  expect(container.querySelector("blockquote")).toBeNull();
  expect(screen.queryByText(/可以這樣跟房東說/)).toBeNull();
  expect(screen.queryByText(/依據/)).toBeNull();
});

test.each([
  ["yellow", "🟡 建議確認"],
  ["green", "🟢 符合規範"],
  ["unknown", "unknown"],
])("等級 %s 顯示「%s」", (level, label) => {
  render(<ClauseCard clause={{ ...clause, level }} />);
  expect(screen.getByText(label)).toBeInTheDocument();
});
