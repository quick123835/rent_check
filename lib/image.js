/**
 * lib/image.js
 * 前端（瀏覽器）處理上傳檔案
 * 手機照片動輒 3～5MB，先壓縮再送出，避免超過部署平台的請求大小上限（Vercel 約 4.5MB）
 */
// 前端處理上傳檔案：圖片壓縮成 JPEG（避免超過部署平台的請求大小上限），PDF 轉 base64

const MAX_SIDE = 1600; // 長邊最多 1600px：文字仍清楚，檔案約 200～400KB
const QUALITY = 0.8; // JPEG 品質（0～1）
// PDF 無法在前端壓縮，只能限制原始大小（轉成 base64 後會再大約 1/3）
export const MAX_PDF_BYTES = 3 * 1024 * 1024;

// 讀取檔案成 data URL（data:image/jpeg;base64,....）
function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// 把 data URL 載入成 <img>，才能畫到 canvas 上
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// 用 canvas 等比例縮小並轉成 JPEG；scale 最大為 1，小圖不會被放大
async function compressImage(file) {
  const img = await loadImage(await readAsDataURL(file));
  const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", QUALITY);
}

// 回傳 { name, mediaType, data(base64，不含前綴), preview(dataURL 或 null) }
export async function prepareFile(file) {
  // PDF：檢查大小後直接轉 base64（去掉 "data:...;base64," 前綴）
  if (file.type === "application/pdf") {
    if (file.size > MAX_PDF_BYTES) {
      throw new Error(`「${file.name}」超過 3MB，請改用拍照上傳或分頁上傳。`);
    }
    const dataUrl = await readAsDataURL(file);
    return { name: file.name, mediaType: "application/pdf", data: dataUrl.split(",")[1], preview: null };
  }
  // 圖片：壓縮後轉 base64；preview 保留完整 data URL，給畫面顯示縮圖
  if (file.type.startsWith("image/")) {
    const dataUrl = await compressImage(file);
    return { name: file.name, mediaType: "image/jpeg", data: dataUrl.split(",")[1], preview: dataUrl };
  }
  throw new Error(`不支援「${file.name}」的格式，請上傳圖片或 PDF。`);
}
