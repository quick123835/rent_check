/**
 * jest.config.js
 * 使用 next/jest：自動處理 JSX 轉譯、SCSS Module mock、讀取 next.config 與 .env
 *
 * 預設在 jsdom（模擬瀏覽器）執行；API route 等伺服器端測試
 * 在檔案開頭加上 @jest-environment node 註解改用 Node 環境。
 */
const nextJest = require("next/jest");

const createJestConfig = nextJest({ dir: "./" });

/** @type {import('jest').Config} */
const config = {
  testEnvironment: "jsdom",
  coverageProvider: "v8",
  // jest.env.js：每個測試檔執行前清掉 AI 金鑰，確保不會真的呼叫 AI
  setupFiles: ["<rootDir>/jest.env.js"],
  // jest.setup.js：加入 toBeInTheDocument 等 DOM 斷言
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  // 對應 jsconfig.json 的 @/* 路徑
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/$1" },
  testMatch: ["<rootDir>/__tests__/**/*.test.js"],
  collectCoverageFrom: ["lib/**/*.js", "app/api/**/*.js", "components/**/*.js", "!lib/mock.js"],
};

module.exports = createJestConfig(config);
