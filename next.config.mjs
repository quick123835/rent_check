/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 開發模式允許同一個區網的裝置連線（例如用手機開 http://192.168.x.x:3000 測試拍照）
  // 沒有這行，手機上的頁面載入不了開發用的 JS，按鈕會沒有反應
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
};

export default nextConfig;
