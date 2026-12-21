// 上傳區：檔案數上限、限制只能上傳照片、轉檔錯誤、移除檔案
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import UploadDropzone from "@/components/UploadDropzone/UploadDropzone";
import { prepareFile } from "@/lib/image";

// 轉檔需要 canvas，jsdom 沒有；改用假的結果
jest.mock("@/lib/image", () => ({ prepareFile: jest.fn() }));

const jpg = (name) => new File(["x"], name, { type: "image/jpeg" });
const pdf = (name) => new File(["x"], name, { type: "application/pdf" });

beforeEach(() => {
  prepareFile.mockReset();
  prepareFile.mockImplementation(async (f) => ({ name: f.name, mediaType: f.type, data: "D", preview: f.type === "application/pdf" ? null : `prev-${f.name}` }));
});

const picker = (container) => container.querySelector("input[multiple]");
const selectFiles = (container, files) => fireEvent.change(picker(container), { target: { files } });

test("選擇檔案後回傳轉好的檔案", async () => {
  const onChange = jest.fn();
  const { container } = render(<UploadDropzone files={[]} onChange={onChange} />);
  selectFiles(container, [jpg("a.jpg"), pdf("b.pdf")]);
  await waitFor(() => expect(onChange).toHaveBeenCalled());
  expect(onChange.mock.calls[0][0].map((f) => f.name)).toEqual(["a.jpg", "b.pdf"]);
});

test("超過上限時只加入剩下的名額並提示", async () => {
  const onChange = jest.fn();
  const existing = [{ name: "1", preview: "p" }];
  const { container } = render(<UploadDropzone files={existing} onChange={onChange} maxFiles={2} unit="張" />);
  selectFiles(container, [jpg("a.jpg"), jpg("b.jpg")]);
  await waitFor(() => expect(onChange).toHaveBeenCalled());
  expect(onChange.mock.calls[0][0]).toHaveLength(2);
  expect(screen.getByText("最多 2 張，多出的檔案已略過。")).toBeInTheDocument();
});

test("不允許 PDF 時略過 PDF 並提示", async () => {
  const onChange = jest.fn();
  const { container } = render(<UploadDropzone files={[]} onChange={onChange} allowPdf={false} />);
  expect(picker(container)).toHaveAttribute("accept", "image/*");
  selectFiles(container, [pdf("a.pdf"), jpg("b.jpg")]);
  await waitFor(() => expect(onChange).toHaveBeenCalled());
  expect(onChange.mock.calls[0][0].map((f) => f.name)).toEqual(["b.jpg"]);
  expect(screen.getByText("這裡只能上傳照片。")).toBeInTheDocument();
});

test("轉檔失敗時顯示錯誤，其他檔案照常加入", async () => {
  prepareFile.mockImplementationOnce(async () => { throw new Error("「big.pdf」超過 3MB"); });
  const onChange = jest.fn();
  const { container } = render(<UploadDropzone files={[]} onChange={onChange} />);
  selectFiles(container, [pdf("big.pdf"), jpg("ok.jpg")]);
  await waitFor(() => expect(onChange).toHaveBeenCalled());
  expect(onChange.mock.calls[0][0].map((f) => f.name)).toEqual(["ok.jpg"]);
  expect(screen.getByText("「big.pdf」超過 3MB")).toBeInTheDocument();
});

test("已滿時停用上傳按鈕", () => {
  render(<UploadDropzone files={[{ name: "1" }]} onChange={() => {}} maxFiles={1} />);
  expect(screen.getByRole("button", { name: /選擇檔案/ })).toBeDisabled();
});

test("可以移除單一檔案", async () => {
  const onChange = jest.fn();
  const files = [{ name: "a", preview: "pa" }, { name: "b", preview: null }];
  render(<UploadDropzone files={files} onChange={onChange} />);
  expect(screen.getByText("PDF")).toBeInTheDocument(); // 沒有預覽圖的顯示 PDF
  await userEvent.click(screen.getByRole("button", { name: "移除第 1 頁" }));
  expect(onChange).toHaveBeenCalledWith([files[1]]);
});
