// 上傳前處理：PDF 大小限制與 base64、不支援的格式
// 圖片壓縮需要 canvas，jsdom 沒有實作，改由瀏覽器手動測試
import { MAX_PDF_BYTES, prepareFile } from "@/lib/image";

test("PDF 轉成 base64，不產生預覽圖", async () => {
  const file = new File(["%PDF-1.4"], "lease.pdf", { type: "application/pdf" });
  await expect(prepareFile(file)).resolves.toEqual({
    name: "lease.pdf",
    mediaType: "application/pdf",
    data: Buffer.from("%PDF-1.4").toString("base64"),
    preview: null,
  });
});

test("PDF 超過 3MB 時拒絕", async () => {
  const file = new File([new Uint8Array(MAX_PDF_BYTES + 1)], "big.pdf", { type: "application/pdf" });
  await expect(prepareFile(file)).rejects.toThrow("「big.pdf」超過 3MB");
});

test("不支援的格式", async () => {
  const file = new File(["x"], "notes.docx", { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  await expect(prepareFile(file)).rejects.toThrow("不支援「notes.docx」的格式");
});
