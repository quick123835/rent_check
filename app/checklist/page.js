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

  // AI 結果自動寫入清單：使用者已手動標記的項目不覆蓋
  function applyInspect(result) {
    setInspect(result);
    const STATUS_BY_LEVEL = { red: "issue", yellow: "ask", green: "ok" };
    setAnswers((prev) => {
      const next = { ...prev };
      // 同一項目有多個發現時，以最嚴重的為準（findings 依 red → yellow → green 處理）
      const sorted = [...result.findings].sort(
        (a, b) => ["red", "yellow", "green"].indexOf(a.level) - ["red", "yellow", "green"].indexOf(b.level)
      );
      const touched = new Set();
      for (const f of sorted) {
        const id = f.checklistItemId;
        if (id === "none" || touched.has(id)) continue;
        if (prev[id]?.status && !prev[id]?.ai) continue; // 使用者自己標的，不動
        touched.add(id);
        next[id] = {
          status: STATUS_BY_LEVEL[f.level],
          note: f.level === "yellow" ? f.suggestion : f.title,
          photo: photos[f.photoIndex - 1]?.preview,
          ai: true,
        };
      }
      return next;
    });
    // 自動展開第一個有 AI 標記問題的分類
    const firstIssue = result.findings.find((f) => f.checklistItemId !== "none" && f.level !== "green");
    const section = CHECKLIST.find((s) => s.items.some((it) => it.id === firstIssue?.checklistItemId));
    if (section) setOpenId(section.id);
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
  const doneCount = allItems.filter((it) => answers[it.id]?.status).length;
  const issues = allItems.filter((it) => answers[it.id]?.status === "issue");
  const asks = allItems.filter((it) => answers[it.id]?.status === "ask");
  // AI 發現但不在清單裡的問題
  const otherFindings = (inspect?.findings ?? []).filter((f) => f.checklistItemId === "none" && f.level !== "green");

  // 清除全部：勾選、照片、AI 結果
  function reset() {
    if (!confirm("確定要清除所有勾選紀錄與照片？")) return;
    setAnswers({});
    setPhotos([]);
    setInspect(null);
    setShowSummary(false);
  }

  return (
    <div className="container">
      <h1 className="page-title">看房檢查</h1>
      <p className="page-desc">先讓 AI 看照片找出看得見的問題，再用清單確認水壓、隔音這類照片看不出來的項目。</p>

      {/* 步驟 1：AI 拍照檢查 */}
      <PhotoInspector photos={photos} onPhotosChange={setPhotos} result={inspect} onResult={applyInspect} />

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
          {issues.length === 0 && asks.length === 0 && otherFindings.length === 0 ? (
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
