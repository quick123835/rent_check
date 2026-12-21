/**
 * app/checklist/page.js → 看房檢查（/checklist）
 *
 * 步驟 1：AI 拍照檢查（PhotoInspector）→ 結果自動寫入下方清單
 * 步驟 2：現場檢查清單（ChecklistItem）→ 照片看不出的項目手動勾選
 * 最後「產生摘要」，整理成簽約前要問房東的問題
 *
 * 資料保存：勾選紀錄存在 localStorage；照片與 AI 結果只放記憶體
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ChecklistItem from "@/components/ChecklistItem/ChecklistItem";
import PhotoInspector from "@/components/PhotoInspector/PhotoInspector";
import { CHECKLIST, ROOM_TYPES } from "@/lib/checklist-data";
import { useMounted } from "@/lib/useMounted";
import { applyInspectResult, firstIssueSectionId, isListed } from "@/lib/inspect";
import styles from "./checklist.module.scss";

// localStorage 的 key（勾選紀錄會保留，下次打開還在）
const STORAGE_KEY = "rent-check:checklist";

// 讀取上次的紀錄；沒有或格式錯誤時回傳空物件
function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

// localStorage 只能在瀏覽器讀取，等掛載後再渲染內容
export default function ChecklistPage() {
  return useMounted() ? <ChecklistContent /> : null;
}

function ChecklistContent() {
  // 讀取上次的勾選紀錄（照片不保存）
  const [roomType, setRoomType] = useState(() => loadSaved().roomType ?? "suite");
  const [answers, setAnswers] = useState(() => loadSaved().answers ?? {});
  const [openId, setOpenId] = useState(CHECKLIST[0].id); // 目前展開的分類
  const [showSummary, setShowSummary] = useState(false);
  // AI 拍照檢查：照片與結果只放記憶體，不保存
  const [photos, setPhotos] = useState([]);
  const [inspect, setInspect] = useState(null);
  // 這次 AI 實際標記了幾項、有幾項跟手動標記衝突（顯示在拍照檢查結果上）
  const [marks, setMarks] = useState(null);

  // AI 結果自動寫入清單：使用者已手動標記的項目不覆蓋，目前房型看不到的項目不寫入
  function applyInspect(result) {
    setInspect(result);
    // 示範資料不是依使用者的照片分析，不寫進清單
    if (result.mock) {
      setMarks(null);
      return;
    }
    const { answers: next, marked, conflicts } = applyInspectResult(answers, result.findings, { photos, visibleIds });
    setAnswers(next);
    setMarks({ marked: marked.length, conflicts: conflicts.length });
    // 自動展開第一個有 AI 標記問題的分類
    const sectionId = firstIssueSectionId(result.findings, visibleIds);
    if (sectionId) setOpenId(sectionId);
  }

  // 勾選變動時自動存檔；照片不存（隱私考量，且 localStorage 容量有限）
  useEffect(() => {
    const withoutPhotos = Object.fromEntries(
      Object.entries(answers).map(([k, { photo, ...rest }]) => [k, rest])
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ roomType, answers: withoutPhotos }));
  }, [roomType, answers]);

  // 依房型過濾項目
  const sections = useMemo(
    () =>
      CHECKLIST.map((s) => ({
        ...s,
        items: s.items.filter((it) => !it.roomTypes || it.roomTypes.includes(roomType)),
      })),
    [roomType]
  );

  // 進度與摘要用的統計
  const allItems = sections.flatMap((s) => s.items);
  const visibleIds = new Set(allItems.map((it) => it.id));
  const doneCount = allItems.filter((it) => answers[it.id]?.status).length;
  const issues = allItems.filter((it) => answers[it.id]?.status === "issue");
  const asks = allItems.filter((it) => answers[it.id]?.status === "ask");
  // 使用者標 OK，但 AI 從照片判斷有問題的項目
  const warnings = allItems.filter((it) => answers[it.id]?.status === "ok" && answers[it.id]?.aiWarning);
  // AI 發現但沒寫進清單的問題（沒有對應項目，或目前房型看不到）；示範資料不算
  const otherFindings = inspect?.mock
    ? []
    : (inspect?.findings ?? []).filter((f) => !isListed(f, visibleIds) && f.level !== "green");

  // 清除全部：勾選、照片、AI 結果
  function reset() {
    if (!confirm("確定要清除所有勾選紀錄與照片？")) return;
    setAnswers({});
    setPhotos([]);
    setInspect(null);
    setMarks(null);
    setShowSummary(false);
  }

  return (
    <div className="container">
      <h1 className="page-title">看房檢查</h1>
      <p className="page-desc">先讓 AI 看照片找出看得見的問題，再用清單確認水壓、隔音這類照片看不出來的項目。</p>

      {/* 步驟 1：AI 拍照檢查 */}
      <PhotoInspector photos={photos} onPhotosChange={setPhotos} result={inspect} marks={marks} onResult={applyInspect} />

      {/* 步驟 2：現場檢查清單 */}
      <header className={styles.stepHeader}>
        <span className={styles.step}>2</span>
        <div>
          <h2>📋 現場檢查清單</h2>
          <p>
            標有 <span className={styles.aiTag}>📷 AI</span> 的項目可以用照片檢查，其他項目請在現場親自確認。
          </p>
        </div>
      </header>

      {/* 房型切換 + 進度條 */}
      <div className={styles.toolbar}>
        <div className={styles.roomTypes} role="group" aria-label="房型">
          {ROOM_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`${styles.roomBtn} ${roomType === t.id ? styles.active : ""}`}
              aria-pressed={roomType === t.id}
              onClick={() => setRoomType(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className={styles.progress}>
          <div className={styles.bar}>
            <span style={{ width: `${(doneCount / allItems.length) * 100}%` }} />
          </div>
          <small>
            已檢查 {doneCount} / {allItems.length}
          </small>
        </div>
      </div>

      {/* 分類摺疊清單（一次展開一類） */}
      <div className={styles.sections}>
        {sections.map((s) => {
          const open = openId === s.id;
          const done = s.items.filter((it) => answers[it.id]?.status).length;
          return (
            <section key={s.id} className={`${styles.section} ${open ? styles.open : ""}`}>
              <button type="button" className={styles.sectionHead} aria-expanded={open} onClick={() => setOpenId(open ? null : s.id)}>
                <span>{s.title}</span>
                <span className={styles.sectionCount}>
                  {done}/{s.items.length} <span className={styles.chevron}>▾</span>
                </span>
              </button>
              <ul className={styles.items}>
                {s.items.map((it) => (
                  <ChecklistItem
                    key={it.id}
                    item={it}
                    value={answers[it.id]}
                    onChange={(v) => setAnswers((prev) => ({ ...prev, [it.id]: v }))}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {/* 看房紀錄摘要：按下「產生摘要」後顯示 */}
      {showSummary && (
        <section className={styles.summary}>
          <h2>📝 看房紀錄摘要</h2>
          {issues.length === 0 && asks.length === 0 && otherFindings.length === 0 && warnings.length === 0 ? (
            <p>目前沒有標記問題，看起來不錯！</p>
          ) : (
            <>
              {issues.length > 0 && (
                <>
                  <h3>❌ 發現的問題</h3>
                  <ul>
                    {issues.map((it) => (
                      <li key={it.id}>
                        {answers[it.id].ai && "🤖 "}
                        {it.text}
                        {answers[it.id].note && <em>：{answers[it.id].note}</em>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {warnings.length > 0 && (
                <>
                  <h3>⚠️ AI 判斷有問題，但你標為 OK</h3>
                  <ul>
                    {warnings.map((it) => (
                      <li key={it.id}>
                        {it.text}
                        <em>：AI 認為「{answers[it.id].aiWarning.title}」，建議現場再確認</em>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {otherFindings.length > 0 && (
                <>
                  <h3>🤖 AI 在照片中發現的其他問題</h3>
                  <ul>
                    {otherFindings.map((f, i) => (
                      <li key={i}>
                        {f.title}
                        <em>：{f.description}</em>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <h3>❓ 簽約前要問房東</h3>
              <ul>
                {asks.map((it) => (
                  <li key={it.id}>
                    {answers[it.id].note || it.text}
                  </li>
                ))}
                {issues.map((it) => (
                  <li key={`fix-${it.id}`}>「{answers[it.id].note || it.text}」這個問題會在入住前處理嗎？修繕費用由誰負擔？</li>
                ))}
                {warnings.map((it) => (
                  <li key={`warn-${it.id}`}>照片中看到「{answers[it.id].aiWarning.title}」，這是什麼狀況？入住前會處理嗎？</li>
                ))}
                {otherFindings.map((f, i) => (
                  <li key={`other-${i}`}>{f.suggestion}</li>
                ))}
              </ul>
              <p className={styles.link}>
                👉 記得在<Link href="/contract">合約健檢</Link>確認合約有寫清楚修繕責任。
              </p>
            </>
          )}
        </section>
      )}

      <div className="bottom-bar">
        <div className="inner">
          <button type="button" className="btn" onClick={reset}>
            清除紀錄
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setShowSummary(true);
              setTimeout(() => document.querySelector(`.${styles.summary}`)?.scrollIntoView({ behavior: "smooth" }), 0);
            }}
          >
            產生摘要
          </button>
        </div>
      </div>
    </div>
  );
}
