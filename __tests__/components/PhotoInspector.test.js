// AI 拍照檢查：送出照片、顯示結果（依嚴重度排序）、錯誤訊息
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PhotoInspector from "@/components/PhotoInspector/PhotoInspector";
import { postJSON } from "@/lib/store";

jest.mock("@/lib/store", () => ({ postJSON: jest.fn() }));
jest.mock("@/lib/image", () => ({ prepareFile: jest.fn() }));

const photos = [
  { name: "a.jpg", mediaType: "image/jpeg", data: "A", preview: "pa" },
  { name: "b.jpg", mediaType: "image/jpeg", data: "B", preview: "pb" },
];

const setup = (props = {}) => {
  const onResult = jest.fn();
  render(<PhotoInspector photos={photos} onPhotosChange={() => {}} result={null} onResult={onResult} {...props} />);
  return { onResult };
};

beforeEach(() => postJSON.mockReset());

test("沒有照片時不能按檢查", () => {
  setup({ photos: [] });
  expect(screen.getByRole("button", { name: /AI 檢查照片（0 張）/ })).toBeDisabled();
});

test("只送出 mediaType 與 data（不送預覽圖與檔名）", async () => {
  postJSON.mockResolvedValue({ summary: "s", findings: [] });
  const { onResult } = setup();
  await userEvent.click(screen.getByRole("button", { name: /AI 檢查照片（2 張）/ }));
  expect(postJSON).toHaveBeenCalledWith("/api/inspect", {
    files: [{ mediaType: "image/jpeg", data: "A" }, { mediaType: "image/jpeg", data: "B" }],
  });
  await waitFor(() => expect(onResult).toHaveBeenCalledWith({ summary: "s", findings: [] }));
});

test("失敗時顯示錯誤訊息，按鈕恢復可按", async () => {
  postJSON.mockRejectedValue(new Error("AI 使用量已達上限"));
  setup();
  await userEvent.click(screen.getByRole("button", { name: /AI 檢查照片/ }));
  expect(await screen.findByText("AI 使用量已達上限")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /AI 檢查照片/ })).toBeEnabled();
});

test("結果依嚴重度排序，並顯示分析來源與父層算好的標記數", () => {
  const result = {
    summary: "整體還可以",
    provider: "Gemini",
    findings: [
      { photoIndex: 1, title: "採光好", level: "green", description: "", checklistItemId: "light", suggestion: "" },
      { photoIndex: 2, title: "壁癌", level: "red", description: "牆角發霉", checklistItemId: "leak", suggestion: "問房東" },
      { photoIndex: 2, title: "其他", level: "yellow", description: "", checklistItemId: "none", suggestion: "" },
    ],
  };
  setup({ result, marks: { marked: 1, conflicts: 0 } });
  expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["壁癌", "其他", "採光好"]);
  expect(screen.getByText("由 Gemini 分析")).toBeInTheDocument();
  expect(screen.getByText("✅ 已自動標記 1 個清單項目，請到下方確認。")).toBeInTheDocument();
  // 依 photoIndex 顯示對應的縮圖
  const leak = screen.getByRole("heading", { name: "壁癌" }).closest("li");
  expect(within(leak).getByRole("img")).toHaveAttribute("src", "pb");
  expect(screen.queryByText(/示範資料/)).toBeNull();
});

test("示範資料時顯示提醒，並說明不會標記到清單", () => {
  setup({ result: { summary: "s", findings: [], mock: true } });
  expect(screen.getByText(/目前是示範資料.*不會標記到下方清單/)).toBeInTheDocument();
  expect(screen.queryByText(/已自動標記/)).toBeNull();
});

test("有項目跟手動 OK 衝突時顯示提醒；沒有標記時不顯示數字", () => {
  setup({ result: { summary: "s", findings: [] }, marks: { marked: 0, conflicts: 1 } });
  expect(screen.getByText("⚠️ 有 1 個你標為 OK 的項目，AI 從照片判斷有問題，請到下方確認。")).toBeInTheDocument();
  expect(screen.queryByText(/已自動標記/)).toBeNull();
});
