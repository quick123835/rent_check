// lib/useMounted.js
// React hook：判斷元件是否已經在瀏覽器掛載
"use client";

import { useSyncExternalStore } from "react";

// 不需要訂閱任何變化，回傳空的取消函式即可
const subscribe = () => () => {};

// 伺服器端渲染時回傳 false，瀏覽器端回傳 true
// 用來安全讀取 sessionStorage / localStorage，避免 hydration 不一致
export function useMounted() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
