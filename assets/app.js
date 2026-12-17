/* ==========================================================================
   SQL Server 2019 刷题系统 · 应用逻辑
   纯原生 JS，无外部依赖；学习数据保存在 localStorage。
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------ 基础常量 ------------------------------ */
  const BANK = window.QUIZ_BANK || {
    meta: {},
    exam: { count: 15, minutes: 20 },
    chapters: [],
    questions: []
  };
  const CHAPTERS = BANK.chapters || [];
  const QUESTIONS = BANK.questions || [];
  const CMAP = new Map(CHAPTERS.map((c) => [c.id, c]));
  const QMAP = new Map(QUESTIONS.map((q) => [q.id, q]));
  const QINDEX = new Map(QUESTIONS.map((q, i) => [q.id, i + 1]));
  const STORAGE_KEY = "sql2019_quiz_state_v1";
  const VIEW_KEY = "sql2019_quiz_view_v1";
  const EXAM_COUNT = Math.max(1, Math.min(Number(BANK.exam && BANK.exam.count) || 15, Math.max(QUESTIONS.length, 1)));
  const DEFAULT_EXAM_MINUTES = Number(BANK.exam && BANK.exam.minutes) || 20;
  const MINUTE_OPTIONS = [15, 20, 30];
  const VIEWS = ["home", "practice", "exam", "wrong", "bank"];

  /* ------------------------------ 小工具 ------------------------------ */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const pad2 = (n) => String(n).padStart(2, "0");

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  function sameSet(a, b) {
    const aa = Array.from(new Set(a || []));
    const bb = Array.from(new Set(b || []));
    if (aa.length !== bb.length) return false;
    return aa.every((x) => bb.includes(x));
  }

  function normalizeSelected(q, selected) {
    if (!q || !Array.isArray(selected)) return [];
    const valid = q.options.map((o) => o.key);
    let out = Array.from(new Set(selected.filter((k) => valid.includes(k)))).sort();
    if (q.type === "single" && out.length > 1) out = [out[0]];
    return out;
  }

  function formatAnswer(q, selected) {
    const arr = normalizeSelected(q, selected == null ? q.answer : selected);
    return arr.length ? arr.join("、") : "未作答";
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function fmtDateTime(ts) {
    const d = new Date(Number(ts));
    if (isNaN(d.getTime())) return "—";
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function fmtClock(totalSec) {
    const s = Math.max(0, Math.ceil(totalSec));
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${pad2(m)}:${pad2(sec)}`;
  }

  function fmtDuration(totalSec) {
    const s = Math.max(0, Math.round(totalSec));
    const m = Math.floor(s / 60);
    const sec = s % 60;
    if (m <= 0) return `${s} 秒`;
    return `${m} 分 ${pad2(sec)} 秒`;
  }

  function firstLine(text) {
    return String(text || "").split("\n")[0];
  }

  function getChapter(id) {
    return CMAP.get(id) || { id: id, code: "第" + id + "章", name: "", tone: "blue", examQuota: 1 };
  }

  function scrollTop() {
    try {
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (e) {
      window.scrollTo(0, 0);
    }
  }

  /* ------------------------------ 图标 ------------------------------ */
  const ICONS = {
    home: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/>',
    practice: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    exam: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6"/><path d="M9 16h4"/>',
    wrong: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/><path d="M9 8h7"/><path d="M9 12h5"/>',
    bank: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3"/>',
    settings: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1.5 14h5"/><path d="M9.5 8h5"/><path d="M17.5 16h5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    alert: '<path d="M10.3 3.6 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    play: '<path d="m6 3 14 9-14 9V3Z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z"/>',
    flag: '<path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/>',
    list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5L22 3Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    bolt: '<path d="M13 2 3 14h8l-1 8 10-12h-8l1-8Z"/>',
    layers: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>'
  };

  function icon(name, cls) {
    return `<span class="ico ${cls || ""}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ""}</svg></span>`;
  }

  /* ------------------------------ 状态与持久化 ------------------------------ */
  function defaultState() {
    return {
      version: 1,
      settings: { examMinutes: DEFAULT_EXAM_MINUTES },
      practice: { currentId: null, answers: {}, startedAt: null, updatedAt: null },
      exam: { active: null, history: [] },
      wrong: {}
    };
  }

  function sanitizeState(raw) {
    const s = defaultState();
    if (!raw || typeof raw !== "object") return s;

    const mins = Number(raw.settings && raw.settings.examMinutes);
    s.settings.examMinutes = MINUTE_OPTIONS.includes(mins) ? mins : DEFAULT_EXAM_MINUTES;

    /* 顺序练习 */
    const p = raw.practice && typeof raw.practice === "object" ? raw.practice : {};
    s.practice.currentId = QMAP.has(p.currentId) ? p.currentId : null;
    s.practice.startedAt = Number.isFinite(Number(p.startedAt)) && Number(p.startedAt) > 0 ? Number(p.startedAt) : null;
    s.practice.updatedAt = Number.isFinite(Number(p.updatedAt)) && Number(p.updatedAt) > 0 ? Number(p.updatedAt) : null;
    if (p.answers && typeof p.answers === "object") {
      Object.keys(p.answers).forEach((qid) => {
        const q = QMAP.get(qid);
        if (!q) return;
        const a = p.answers[qid];
        if (!a || !Array.isArray(a.selected)) return;
        const sel = normalizeSelected(q, a.selected);
        if (!sel.length) return;
        s.practice.answers[qid] = {
          selected: sel,
          correct: sameSet(sel, q.answer),
          at: Number(a.at) || 0
        };
      });
    }

    /* 错题本 */
    if (raw.wrong && typeof raw.wrong === "object") {
      Object.keys(raw.wrong).forEach((qid) => {
        const q = QMAP.get(qid);
        if (!q) return;
        const w = raw.wrong[qid];
        if (!w || typeof w !== "object") return;
        s.wrong[qid] = {
          wrongCount: Math.max(1, Math.floor(Number(w.wrongCount) || 1)),
          lastWrongAt: Number(w.lastWrongAt) || 0,
          lastAnswer: Array.isArray(w.lastAnswer) ? normalizeSelected(q, w.lastAnswer) : [],
          mastered: !!w.mastered,
          masteredAt: w.mastered ? Number(w.masteredAt) || 0 : null,
          source: ["practice", "exam", "retrain"].includes(w.source) ? w.source : "practice"
        };
      });
    }

    /* 模拟考试 */
    const ex = raw.exam && typeof raw.exam === "object" ? raw.exam : {};
    if (ex.active && typeof ex.active === "object") {
      const a = ex.active;
      const ids = Array.from(new Set((Array.isArray(a.questionIds) ? a.questionIds : []).filter((id) => QMAP.has(id))));
      if (ids.length) {
        const active = {
          id: typeof a.id === "string" && a.id ? a.id : uid("exam-"),
          questionIds: ids,
          answers: {},
          currentIdx: 0,
          startedAt: Number(a.startedAt) || Date.now(),
          durationLimitSec: Math.max(60, Number(a.durationLimitSec) || s.settings.examMinutes * 60),
          deadline: Number(a.deadline) || 0,
          status: a.status === "result" ? "result" : "active",
          result: null
        };
        if (!active.deadline) active.deadline = active.startedAt + active.durationLimitSec * 1000;
        if (a.answers && typeof a.answers === "object") {
          ids.forEach((qid) => {
            const q = QMAP.get(qid);
            const sel = Array.isArray(a.answers[qid] && a.answers[qid].selected)
              ? normalizeSelected(q, a.answers[qid].selected)
              : [];
            if (sel.length) active.answers[qid] = { selected: sel, at: Number(a.answers[qid].at) || 0 };
          });
        }
        active.currentIdx = Math.min(Math.max(0, Math.floor(Number(a.currentIdx) || 0)), ids.length - 1);

        if (active.status === "result" && a.result && Array.isArray(a.result.details)) {
          const details = a.result.details
            .filter((d) => d && QMAP.has(d.qid))
            .map((d) => {
              const q = QMAP.get(d.qid);
              const sel = Array.isArray(d.selected) ? normalizeSelected(q, d.selected) : [];
              return { qid: d.qid, selected: sel, correct: sel.length > 0 && sameSet(sel, q.answer) };
            });
          if (details.length) {
            const total = details.length;
            const correctCount = details.filter((d) => d.correct).length;
            const unansweredCount = details.filter((d) => !d.selected.length).length;
            active.result = {
              id: a.result.id || active.id,
              submittedAt: Number(a.result.submittedAt) || Date.now(),
              auto: !!a.result.auto,
              score: Math.round((correctCount / total) * 100),
              correctCount: correctCount,
              wrongCount: total - correctCount - unansweredCount,
              unansweredCount: unansweredCount,
              total: total,
              durationSec: Math.max(0, Math.round(Number(a.result.durationSec) || 0)),
              details: details
            };
          } else {
            active.status = "active";
          }
        } else {
          active.result = null;
        }
        s.exam.active = active;
      }
    }
    if (Array.isArray(ex.history)) {
      s.exam.history = ex.history
        .filter((h) => h && typeof h === "object" && Number.isFinite(Number(h.score)))
        .slice(0, 12)
        .map((h) => ({
          id: String(h.id || ""),
          submittedAt: Number(h.submittedAt) || 0,
          score: Math.max(0, Math.min(100, Math.round(Number(h.score)))),
          correctCount: Math.max(0, Math.floor(Number(h.correctCount) || 0)),
          total: Math.max(0, Math.floor(Number(h.total) || 0)),
          durationSec: Math.max(0, Math.round(Number(h.durationSec) || 0)),
          auto: !!h.auto
        }));
    }
    return s;
  }

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return sanitizeState(raw);
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();
  let modal = null; // { title, html, confirmText, cancelText, danger, onConfirm, hideCancel, icon }
  const ui = {
    view: "home",
    practiceReport: false,
    retrain: null, // { ids, idx, answers, startedAt, report }
    draft: null, // { qid, selected }
    examFilter: "all",
    wrongFilter: { chapter: "all", status: "all", type: "all", sort: "recent" },
    wrongOpen: new Set(),
    bankChapter: "all",
    storageWarned: false
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      if (!ui.storageWarned) {
        ui.storageWarned = true;
        toast("浏览器存储不可用，学习进度可能无法保存", "warn");
      }
    }
  }

  function rememberView(view) {
    try {
      sessionStorage.setItem(VIEW_KEY, VIEWS.includes(view) ? view : "home");
    } catch (e) {
      /* sessionStorage 不可用时忽略 */
    }
  }

  /* ------------------------------ 错题记录 ------------------------------ */
  function recordWrong(qid, selected, source) {
    const q = QMAP.get(qid);
    if (!q) return;
    const sel = normalizeSelected(q, selected);
    if (!sel.length) return;
    const prev = state.wrong[qid];
    state.wrong[qid] = {
      wrongCount: (prev ? prev.wrongCount : 0) + 1,
      lastWrongAt: Date.now(),
      lastAnswer: sel,
      mastered: false,
      masteredAt: null,
      source: source || "practice"
    };
  }

  function markMastered(qid) {
    const w = state.wrong[qid];
    if (!w) return;
    w.mastered = true;
    w.masteredAt = Date.now();
  }

  function getWrongEntries() {
    const list = [];
    Object.keys(state.wrong).forEach((qid) => {
      const q = QMAP.get(qid);
      if (!q) return;
      list.push(Object.assign({ qid: qid, q: q }, state.wrong[qid]));
    });
    return list;
  }

  function getFilteredWrongEntries() {
    const f = ui.wrongFilter;
    const list = getWrongEntries().filter((e) => {
      if (f.chapter !== "all" && String(e.q.chapter) !== String(f.chapter)) return false;
      if (f.status === "unmastered" && e.mastered) return false;
      if (f.status === "mastered" && !e.mastered) return false;
      if (f.type !== "all" && e.q.type !== f.type) return false;
      return true;
    });
    if (f.sort === "count") {
      list.sort((a, b) => b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt);
    } else {
      list.sort((a, b) => b.lastWrongAt - a.lastWrongAt);
    }
    return list;
  }

  /* ------------------------------ 顺序练习逻辑 ------------------------------ */
  function practiceStats() {
    const total = QUESTIONS.length;
    let answered = 0;
    let correct = 0;
    QUESTIONS.forEach((q) => {
      const a = state.practice.answers[q.id];
      if (a) {
        answered += 1;
        if (a.correct) correct += 1;
      }
    });
    return {
      total: total,
      answered: answered,
      correct: correct,
      wrong: answered - correct,
      remaining: total - answered,
      accuracy: answered ? Math.round((correct / answered) * 100) : 0,
      allDone: total > 0 && answered === total
    };
  }

  function getPracticeIndex() {
    const list = QUESTIONS;
    if (!list.length) return 0;
    const cur = list.findIndex((q) => q.id === state.practice.currentId);
    if (cur >= 0) return cur;
    const firstUnanswered = list.findIndex((q) => !state.practice.answers[q.id]);
    return firstUnanswered >= 0 ? firstUnanswered : 0;
  }

  function getPracticeSession() {
    const list = QUESTIONS;
    const idx = getPracticeIndex();
    const q = list[idx] || null;
    return { mode: "practice", list: list, idx: idx, q: q, answers: state.practice.answers, record: q ? state.practice.answers[q.id] : null };
  }

  function getRetrainSession() {
    if (!ui.retrain) return null;
    const list = ui.retrain.ids.map((id) => QMAP.get(id)).filter(Boolean);
    if (!list.length) return null;
    const idx = Math.min(Math.max(0, ui.retrain.idx || 0), list.length - 1);
    const q = list[idx];
    return { mode: "retrain", list: list, idx: idx, q: q, answers: ui.retrain.answers, record: ui.retrain.answers[q.id] || null };
  }

  function activeSession() {
    return ui.view === "retrain" ? getRetrainSession() : getPracticeSession();
  }

  function sessionStats(session) {
    let done = 0;
    let ok = 0;
    session.list.forEach((q) => {
      const a = session.answers[q.id];
      if (a) {
        done += 1;
        if (a.correct) ok += 1;
      }
    });
    return { total: session.list.length, done: done, ok: ok, no: done - ok, allDone: session.list.length > 0 && done === session.list.length };
  }

  function draftFor(qid) {
    return ui.draft && ui.draft.qid === qid ? ui.draft.selected : [];
  }

  function clearTransient() {
    ui.draft = null;
  }

  /* ------------------------------ 视图切换与渲染入口 ------------------------------ */
  function setView(view, opts) {
    const options = opts || {};
    if (view !== "retrain") ui.retrain = null;
    if (view === "practice") ui.practiceReport = false;
    ui.view = view;
    clearTransient();
    if (modal) {
      modal = null;
      renderModal();
    }
    rememberView(view);
    render();
    if (!options.keepScroll) scrollTop();
  }

  function render() {
    const app = $("#app");
    if (!app) return;
    app.innerHTML = renderSidebar() + `<main class="main"><div class="view view-enter">${renderView()}</div></main>`;
    renderModal();
    alignPaletteCurrent();
  }

  /* 窄屏下答题卡变为横向滚动条：把当前题号滚动到可见区域中间 */
  function alignPaletteCurrent() {
    const cur = document.querySelector(".palette-grid .p-btn.current");
    const grid = cur && cur.parentElement;
    if (!cur || !grid) return;
    if (grid.scrollWidth > grid.clientWidth + 4) {
      const gr = grid.getBoundingClientRect();
      const cr = cur.getBoundingClientRect();
      if (cr.left < gr.left + 4 || cr.right > gr.right - 4) {
        grid.scrollLeft += (cr.left - gr.left) - (gr.width - cr.width) / 2;
      }
    }
  }

  function renderView() {
    switch (ui.view) {
      case "practice":
      case "retrain":
        return renderSessionView();
      case "exam":
        return renderExam();
      case "wrong":
        return renderWrong();
      case "bank":
        return renderBank();
      default:
        return renderHome();
    }
  }

  function navActive(view) {
    if (view === "retrain") return "wrong";
    return view;
  }

  function renderSidebar() {
    const ps = practiceStats();
    const pct = ps.total ? Math.round((ps.answered / ps.total) * 100) : 0;
    const active = navActive(ui.view);
    const item = (view, iconName, full, short) => `
      <button type="button" class="nav-item ${active === view ? "active" : ""}" data-action="nav" data-view="${view}" title="${full}">
        ${icon(iconName)}
        <span class="nav-label"><span class="nav-full">${full}</span><span class="nav-short">${short}</span></span>
        ${view === "wrong" ? `<span class="nav-badge ${getWrongEntries().filter((e) => !e.mastered).length ? "" : "zero"}">${getWrongEntries().filter((e) => !e.mastered).length}</span>` : ""}
      </button>`;
    return `
      <aside class="sidebar">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 44 44" fill="none">
              <rect width="44" height="44" rx="13" fill="url(#brandGrad)"/>
              <ellipse cx="22" cy="14" rx="11" ry="4.2" fill="#fff" fill-opacity=".95"/>
              <path d="M11 14v7.5c0 2.3 4.9 4.2 11 4.2s11-1.9 11-4.2V14" stroke="#fff" stroke-width="2.2" stroke-opacity=".9"/>
              <path d="M11 22v7.5c0 2.3 4.9 4.2 11 4.2s11-1.9 11-4.2V22" stroke="#fff" stroke-width="2.2" stroke-opacity=".72"/>
              <path d="m23.5 17-5 7h4l-1 5 5.5-7.5h-4l.5-4.5Z" fill="#FDE68A"/>
              <defs><linearGradient id="brandGrad" x1="4" y1="2" x2="40" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#3B82F6"/><stop offset="1" stop-color="#1E3A8A"/></linearGradient></defs>
            </svg>
          </div>
          <div class="brand-text">
            <strong>SQL 刷题</strong>
            <span>课后题专项 · 2019</span>
          </div>
        </div>

        <div class="nav-caption">学习导航</div>
        <nav class="side-nav" aria-label="主导航">
          ${item("home", "home", "学习首页", "首页")}
          ${item("practice", "practice", "顺序刷题", "刷题")}
          ${item("exam", "exam", "模拟考试", "考试")}
          ${item("wrong", "wrong", "错题本", "错题")}
          ${item("bank", "bank", "题库总览", "题库")}
        </nav>

        <div class="side-foot">
          <div class="side-progress">
            <div class="side-progress-top"><span>顺序练习</span><strong>${ps.answered}<small>/${ps.total}</small></strong></div>
            <div class="bar"><i style="width:${pct}%"></i></div>
            <p>${ps.answered === 0 ? "还没有开始，今天刷一题吧" : ps.allDone ? "全部题目已完成，可以回看解析" : `已完成 ${pct}%，继续保持`}</p>
          </div>
          <button type="button" class="side-link" data-action="open-settings">${icon("settings")} 设置与数据</button>
          <div class="side-version">题库 v${esc((BANK.meta && BANK.meta.version) || "1.0.0")} · 离线可用</div>
        </div>
      </aside>`;
  }

  /* ------------------------------ 通用展示组件 ------------------------------ */
  function chapterBadge(chId, short) {
    const ch = getChapter(chId);
    const label = short ? ch.code : `${ch.code} · ${ch.name}`;
    return `<span class="badge ch-badge tone-${esc(ch.tone)}">${esc(label)}</span>`;
  }

  function typeBadge(q) {
    return q.type === "multiple"
      ? `<span class="badge type-multi">多选</span>`
      : `<span class="badge type-single">单选</span>`;
  }

  function originBadge(q) {
    return q.origin === "original"
      ? `<span class="badge origin-original">原题</span>`
      : `<span class="badge origin-adapted">改编</span>`;
  }

  function metaHTML(q, opts) {
    const o = opts || {};
    return `<div class="q-meta">
      ${chapterBadge(q.chapter, o.shortChapter)}
      ${typeBadge(q)}
      ${o.hideOrigin ? "" : originBadge(q)}
      ${o.hideSource ? "" : `<span class="q-source">课后题 · ${esc(q.source)}</span>`}
    </div>`;
  }

  function optionsReviewHTML(q, selected, opts) {
    const o = opts || {};
    const sel = Array.isArray(selected) ? selected : [];
    const submitted = o.submitted !== false;
    const isInteractive = !submitted;
    const action = o.action || (ui.view === "exam" ? "exam-select" : "q-select");
    return `<div class="option-list" role="group" aria-label="选项">
      ${q.options.map((opt) => {
        const isSel = sel.includes(opt.key);
        const isAns = q.answer.includes(opt.key);
        let cls = "option" + (q.type === "multiple" ? " is-multi" : "");
        if (submitted) {
          cls += " locked";
          if (isAns) cls += " correct";
          else if (isSel) cls += " wrong";
        } else if (isSel) {
          cls += " selected";
        }
        let tag = "";
        if (submitted) {
          if (isAns && isSel && o.keyMode) tag = `<span class="opt-tag tag-ans">正确答案</span>`;
          else if (isAns && isSel) tag = `<span class="opt-tag tag-ok">你选对了</span>`;
          else if (isAns) tag = `<span class="opt-tag tag-ans">正确答案</span>`;
          else if (isSel) tag = `<span class="opt-tag tag-bad">你的选择</span>`;
        }
        const inner = `
          <span class="option-key">${esc(opt.key)}</span>
          <span class="option-text">${esc(opt.text)}</span>
          ${tag}`;
        if (isInteractive) {
          return `<button type="button" class="${cls}" data-action="${esc(action)}" data-key="${esc(opt.key)}" aria-pressed="${isSel}">${inner}</button>`;
        }
        return `<div class="${cls}">${inner}</div>`;
      }).join("")}
    </div>`;
  }

  function resultBanner(correct, q, mode) {
    const extra = correct
      ? mode === "retrain"
        ? `<span class="rb-note">已标记为「已掌握」</span>`
        : `<span class="rb-note">继续保持</span>`
      : mode === "retrain"
        ? `<span class="rb-note">错误次数已累计，解析再看一遍</span>`
        : `<span class="rb-note">已自动收入错题本</span>`;
    return `<div class="result-banner ${correct ? "ok" : "bad"}">
      <span class="rb-icon">${icon(correct ? "check" : "x")}</span>
      <div class="rb-text">
        <strong>${correct ? "回答正确" : "回答错误"}</strong>
        <span>正确答案：<b>${formatAnswer(q)}</b>${extra}</span>
      </div>
    </div>`;
  }

  function explainPanel(q) {
    return `<div class="explain-panel">
      <div class="explain-head">
        <span class="explain-title">${icon("bulb")} 答案解析</span>
        <span class="answer-chip">正确答案 <b>${formatAnswer(q)}</b></span>
      </div>
      <div class="explain-body">${esc(q.explanation)}</div>
    </div>`;
  }

  /* ------------------------------ 首页 ------------------------------ */
  function renderHome() {
    const total = QUESTIONS.length;
    const ps = practiceStats();
    const wrongEntries = getWrongEntries();
    const unmasteredCount = wrongEntries.filter((e) => !e.mastered).length;
    const masteredCount = wrongEntries.length - unmasteredCount;
    const originalCount = QUESTIONS.filter((q) => q.origin === "original").length;
    const adaptedCount = total - originalCount;
    const activeExam = state.exam.active;
    const latestResult = activeExam && activeExam.status === "result" ? activeExam.result : null;
    const history = state.exam.history || [];
    const latestHistory = history[0] || null;
    const wrongByChapter = {};
    wrongEntries.forEach((e) => {
      wrongByChapter[e.q.chapter] = (wrongByChapter[e.q.chapter] || 0) + 1;
    });
    const latestWrong = wrongEntries.slice().sort((a, b) => b.lastWrongAt - a.lastWrongAt)[0] || null;

    /* Hero 文案 */
    let heroTitle;
    let heroDesc;
    let primaryLabel;
    if (ps.answered === 0 && !latestResult && !activeExam) {
      heroTitle = "把课后题，<br><em>真正刷明白。</em>";
      heroDesc = `覆盖教材第 1、4、5、6、7 章课后题，共 ${total} 道。原题与改编题分开标注，每题都配答案解析。`;
      primaryLabel = "开始顺序刷题";
    } else if (ps.allDone) {
      heroTitle = "题已刷完，<br><em>再巩固一遍。</em>";
      heroDesc = `顺序练习已完成 ${ps.answered} / ${ps.total}，正确率 ${ps.accuracy}%。可以回看错题，或者来一套模拟考试检验手感。`;
      primaryLabel = "回看练习";
    } else if (ps.answered > 0) {
      heroTitle = "保持手感，<br><em>继续往下刷。</em>";
      heroDesc = `已经完成 ${ps.answered} / ${ps.total} 题，正确率 ${ps.accuracy}%。下一题是第 ${getPracticeIndex() + 1} 题，进度已自动保存。`;
      primaryLabel = "继续刷题";
    } else {
      heroTitle = "练一套，<br><em>检验真实水平。</em>";
      heroDesc = latestResult
        ? `顺序练习还没开始。最近一次模拟考试得分 ${latestResult.score} 分，可以查看成绩与逐题解析，也可以从第一题开始打基础。`
        : `顺序练习还没开始。也可以先生成一套 ${EXAM_COUNT} 题的模拟试卷，交卷后立即出分并查看逐题解析。`;
      primaryLabel = "开始顺序刷题";
    }

    let examBtnLabel = "模拟考试";
    if (activeExam && activeExam.status === "active") examBtnLabel = "继续考试";
    else if (latestResult) examBtnLabel = "查看考试成绩";

    /* 章节进度行 */
    const chapterRows = CHAPTERS.map((ch) => {
      const list = QUESTIONS.filter((q) => q.chapter === ch.id);
      let answered = 0;
      let correct = 0;
      list.forEach((q) => {
        const a = state.practice.answers[q.id];
        if (a) {
          answered += 1;
          if (a.correct) correct += 1;
        }
      });
      const pct = list.length ? Math.round((answered / list.length) * 100) : 0;
      const acc = answered ? Math.round((correct / answered) * 100) + "%" : "—";
      return `<div class="chapter-row">
        <div class="ch-tile tone-${esc(ch.tone)}">${esc(ch.code.replace("第", "").replace("章", ""))}<small>章</small></div>
        <div class="chapter-info">
          <div class="chapter-line">
            <strong>${esc(ch.name)}</strong>
            <span class="chapter-count">${answered}<small>/${list.length} 题</small></span>
          </div>
          <div class="bar"><i class="tone-${esc(ch.tone)}-bg" style="width:${pct}%"></i></div>
          <div class="chapter-sub"><span>正确率 ${acc}</span><span>待做 ${list.length - answered} 题</span></div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm chapter-go" data-action="chapter-practice" data-chapter="${ch.id}">
          ${answered === list.length && list.length > 0 ? "回看" : "去刷题"} ${icon("chevronRight")}
        </button>
      </div>`;
    }).join("");

    /* 模拟考试卡片 */
    let examCard;
    if (activeExam && activeExam.status === "active") {
      const done = Object.keys(activeExam.answers).filter((id) => activeExam.questionIds.includes(id)).length;
      const left = Math.max(0, Math.ceil((activeExam.deadline - Date.now()) / 1000));
      examCard = `
        <div class="teaser-top"><span class="teaser-icon tone-blue">${icon("exam")}</span><span class="badge live-badge">考试进行中</span></div>
        <h3>模拟考试还在进行</h3>
        <p>已完成 ${done} / ${activeExam.questionIds.length} 题，剩余时间 <b class="mono">${fmtClock(left)}</b>。计时不会因离开页面而暂停。</p>
        <button type="button" class="btn btn-primary btn-block" data-action="hero-exam">继续考试 ${icon("arrowRight")}</button>`;
    } else if (latestResult) {
      examCard = `
        <div class="teaser-top"><span class="teaser-icon tone-blue">${icon("exam")}</span><span class="muted small">最近一次模拟考试</span></div>
        <div class="latest-exam">
          <div class="score-dial ${scoreToneClass(latestResult.score)}" style="--p:${latestResult.score}">
            <div class="score-dial-inner"><strong>${latestResult.score}</strong><span>分</span></div>
          </div>
          <div class="latest-exam-info">
            <h3>${esc(examVerdict(latestResult.score).short)}</h3>
            <p>答对 ${latestResult.correctCount} / ${latestResult.total} 题 · 用时 ${fmtDuration(latestResult.durationSec)}</p>
            <p class="muted small">${fmtDateTime(latestResult.submittedAt)}</p>
          </div>
        </div>
        <div class="teaser-actions">
          <button type="button" class="btn btn-primary" data-action="hero-exam">查看成绩与解析</button>
          <button type="button" class="btn btn-ghost" data-action="exam-start">再考一套</button>
        </div>`;
    } else {
      examCard = `
        <div class="teaser-top"><span class="teaser-icon tone-blue">${icon("exam")}</span><span class="muted small">随机组卷 · 即时出分</span></div>
        <h3>模拟考试</h3>
        <p>每次从五个章节中抽取 <b>${EXAM_COUNT}</b> 道题，限时 <b>${state.settings.examMinutes}</b> 分钟。交卷后显示成绩、章节表现和逐题解析，答错的题自动进入错题本。</p>
        <button type="button" class="btn btn-primary btn-block" data-action="exam-start">生成试卷并开始 ${icon("arrowRight")}</button>`;
    }

    /* 错题本卡片 */
    let wrongCard;
    if (!wrongEntries.length) {
      wrongCard = `
        <div class="teaser-top"><span class="teaser-icon tone-rose">${icon("wrong")}</span><span class="muted small">自动收集 · 支持重练</span></div>
        <h3>错题本还是空的</h3>
        <p>练习或考试中答错的题目会自动收进来。每道错题都可以按章节、题型筛选，也可以一键组卷重练。</p>
        <button type="button" class="btn btn-ghost btn-block" data-action="nav" data-view="wrong">打开错题本 ${icon("chevronRight")}</button>`;
    } else {
      wrongCard = `
        <div class="teaser-top"><span class="teaser-icon tone-rose">${icon("wrong")}</span><span class="muted small">共 ${wrongEntries.length} 题 · 未掌握 ${unmasteredCount}</span></div>
        <h3>错题本</h3>
        <div class="mini-wrong">
          <div class="mini-wrong-num"><strong>${unmasteredCount}</strong><span>待攻克</span></div>
          <div class="mini-wrong-num soft"><strong>${masteredCount}</strong><span>已掌握</span></div>
          <button type="button" class="btn btn-soft btn-sm" data-action="wrong-retrain-all">重练未掌握</button>
        </div>
        ${latestWrong ? `<div class="mini-wrong-q">${chapterBadge(latestWrong.q.chapter, true)}<span>${esc(firstLine(latestWrong.q.stem))}</span></div>` : ""}
        <button type="button" class="btn btn-ghost btn-block" data-action="nav" data-view="wrong">查看全部错题 ${icon("chevronRight")}</button>`;
    }

    return `
      <section class="hero card">
        <div class="hero-copy">
          <div class="hero-kicker">${icon("bank")} SQL Server 2019 · 课后题专项</div>
          <h1>${heroTitle}</h1>
          <p>${heroDesc}</p>
          <div class="hero-actions">
            <button type="button" class="btn btn-primary btn-lg" data-action="continue-practice">${primaryLabel} ${icon("arrowRight")}</button>
            <button type="button" class="btn btn-secondary btn-lg" data-action="hero-exam">${examBtnLabel}</button>
          </div>
          <div class="hero-tags">
            <span>${total} 道题</span><span>${CHAPTERS.length} 个章节</span><span>${originalCount} 道原题</span><span>${adaptedCount} 道改编</span>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <svg viewBox="0 0 420 300" fill="none">
            <defs>
              <linearGradient id="heroCyl" x1="110" y1="60" x2="330" y2="250" gradientUnits="userSpaceOnUse">
                <stop stop-color="#5B9BFF"/><stop offset="1" stop-color="#1D4ED8"/>
              </linearGradient>
              <linearGradient id="heroCylSide" x1="120" y1="100" x2="320" y2="250" gradientUnits="userSpaceOnUse">
                <stop stop-color="#3B82F6"/><stop offset="1" stop-color="#1E3A8A"/>
              </linearGradient>
              <filter id="heroShadow" x="-30%" y="-30%" width="160%" height="180%">
                <feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#1E3A8A" flood-opacity=".22"/>
              </filter>
              <filter id="chipShadow" x="-30%" y="-30%" width="160%" height="180%">
                <feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#1E3A8A" flood-opacity=".14"/>
              </filter>
            </defs>
            <circle cx="295" cy="130" r="112" fill="#EAF1FF"/>
            <circle cx="90" cy="60" r="26" fill="#DDE9FF"/>
            <circle cx="372" cy="242" r="10" fill="#FDE68A"/>
            <circle cx="62" cy="222" r="7" fill="#A7F3D0"/>
            <g filter="url(#heroShadow)">
              <ellipse cx="228" cy="78" rx="98" ry="32" fill="#DBEAFE"/>
              <path d="M130 78v118c0 17.7 43.9 32 98 32s98-14.3 98-32V78" fill="url(#heroCylSide)"/>
              <ellipse cx="228" cy="78" rx="98" ry="32" fill="url(#heroCyl)"/>
              <path d="M130 118c0 17.7 43.9 32 98 32s98-14.3 98-32" stroke="#93C5FD" stroke-width="3" stroke-opacity=".7"/>
              <path d="M130 158c0 17.7 43.9 32 98 32s98-14.3 98-32" stroke="#93C5FD" stroke-width="3" stroke-opacity=".5"/>
              <ellipse cx="228" cy="78" rx="66" ry="19" fill="#FFFFFF" fill-opacity=".13"/>
              <path d="M236 54l-24 33h19l-5 25 27-37h-20l3-21Z" fill="#FDE68A"/>
            </g>
            <g filter="url(#chipShadow)">
              <rect x="18" y="54" width="128" height="46" rx="14" fill="#fff"/>
              <circle cx="40" cy="77" r="7" fill="#DBEAFE"/><text x="40" y="81" text-anchor="middle" font-size="10" font-weight="700" fill="#2563EB">1</text>
              <text x="56" y="82" font-size="14" font-weight="700" fill="#1E293B" font-family="Consolas, monospace">SELECT</text>
            </g>
            <g filter="url(#chipShadow)">
              <rect x="286" y="34" width="118" height="48" rx="14" fill="#fff"/>
              <circle cx="307" cy="58" r="7" fill="#D1FAE5"/><text x="307" y="62" text-anchor="middle" font-size="10" font-weight="700" fill="#059669">2</text>
              <text x="322" y="55" font-size="12" font-weight="700" fill="#1E293B" font-family="Consolas, monospace">WHERE</text>
              <text x="322" y="71" font-size="10.5" fill="#64748B" font-family="Consolas, monospace">score &gt; 60</text>
            </g>
            <g filter="url(#chipShadow)">
              <rect x="12" y="178" width="142" height="48" rx="14" fill="#fff"/>
              <circle cx="34" cy="202" r="7" fill="#EDE9FE"/><text x="34" y="206" text-anchor="middle" font-size="10" font-weight="700" fill="#7C3AED">3</text>
              <text x="50" y="199" font-size="12" font-weight="700" fill="#1E293B" font-family="Consolas, monospace">GROUP BY</text>
              <text x="50" y="215" font-size="10.5" fill="#64748B" font-family="Consolas, monospace">customerID</text>
            </g>
            <g filter="url(#chipShadow)">
              <rect x="292" y="196" width="104" height="46" rx="14" fill="#0F172A"/>
              <circle cx="313" cy="219" r="7" fill="#FDE68A"/><text x="313" y="223" text-anchor="middle" font-size="10" font-weight="700" fill="#78350F">4</text>
              <text x="328" y="224" font-size="13" font-weight="700" fill="#fff" font-family="Consolas, monospace">EXISTS</text>
            </g>
            <g filter="url(#chipShadow)">
              <rect x="306" y="128" width="86" height="36" rx="12" fill="#ECFDF5"/>
              <path d="m322 147 5 5 9-10" stroke="#059669" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
              <text x="343" y="151" font-size="12" font-weight="700" fill="#047857">已提交</text>
            </g>
          </svg>
        </div>
      </section>

      <section class="stat-grid" aria-label="学习数据">
        <div class="stat-card card">
          <div class="stat-top"><span class="stat-icon tone-blue">${icon("bank")}</span><span class="stat-label">题库总量</span></div>
          <div class="stat-value">${total}<small>题</small></div>
          <div class="stat-sub">${originalCount} 道原题 · ${adaptedCount} 道改编</div>
        </div>
        <div class="stat-card card">
          <div class="stat-top"><span class="stat-icon tone-violet">${icon("practice")}</span><span class="stat-label">顺序练习</span></div>
          <div class="stat-value">${ps.answered}<small>/${total}</small></div>
          <div class="bar bar-sm"><i style="width:${ps.total ? Math.round((ps.answered / ps.total) * 100) : 0}%"></i></div>
          <div class="stat-sub">${ps.remaining > 0 ? `还剩 ${ps.remaining} 题未做` : "全部题目已完成"}</div>
        </div>
        <div class="stat-card card">
          <div class="stat-top"><span class="stat-icon tone-teal">${icon("target")}</span><span class="stat-label">练习正确率</span></div>
          <div class="stat-value">${ps.answered ? ps.accuracy : "—"}<small>${ps.answered ? "%" : ""}</small></div>
          <div class="stat-sub">${ps.answered ? `答对 ${ps.correct} 题 · 答错 ${ps.wrong} 题` : "完成第一题后开始统计"}</div>
        </div>
        <div class="stat-card card">
          <div class="stat-top"><span class="stat-icon tone-rose">${icon("wrong")}</span><span class="stat-label">待攻克错题</span></div>
          <div class="stat-value">${unmasteredCount}<small>题</small></div>
          <div class="stat-sub">${wrongEntries.length ? `错题本共 ${wrongEntries.length} 题 · 已掌握 ${masteredCount} 题` : "答错的题目会自动收录"}</div>
        </div>
      </section>

      <section class="home-grid">
        <div class="card chapter-card">
          <div class="card-head">
            <div>
              <h2>章节进度</h2>
              <p>按章节查看完成情况，点击右侧直接跳到该章未做的第一题。</p>
            </div>
            <span class="pill-soft">共 ${total} 题</span>
          </div>
          <div class="chapter-list">${chapterRows}</div>
        </div>

        <div class="home-side">
          <div class="card teaser-card">${examCard}</div>
          <div class="card teaser-card">${wrongCard}</div>
        </div>
      </section>

      <div class="home-foot">
        <span>${icon("info")} 学习数据仅保存在当前浏览器中，换设备或清理浏览器前请先导出备份。</span>
        <button type="button" class="link-btn" data-action="open-settings">设置与数据 ${icon("chevronRight")}</button>
      </div>`;
  }

  /* ------------------------------ 顺序刷题 / 错题重练 ------------------------------ */
  function renderSessionView() {
    const isRetrain = ui.view === "retrain";
    if (isRetrain) {
      if (!ui.retrain) return renderWrong();
      const s0 = getRetrainSession();
      if (!s0) return renderWrong();
      if (ui.retrain.report) return renderRetrainReport(s0);
    } else if (ui.practiceReport) {
      return renderPracticeReport();
    }

    const session = activeSession();
    if (!session || !session.q) {
      return renderEmpty("题库里还没有题目", "请先在 data/questions.js 中添加题目。");
    }

    const { mode, list, idx, q, record } = session;
    const stats = sessionStats(session);
    const answered = !!record;
    const selected = answered ? record.selected : draftFor(q.id);
    const isLast = idx === list.length - 1;
    let allDoneActionLabel = "";
    if (stats.allDone) allDoneActionLabel = mode === "retrain" ? "完成重练" : "查看练习报告";

    /* 页头 */
    const head = mode === "practice"
      ? `<div class="page-head">
          <div>
            <div class="eyebrow">SEQUENTIAL PRACTICE</div>
            <h1>顺序刷题</h1>
            <p>按题库顺序作答，提交后立即查看答案解析；每答一题自动保存进度。</p>
          </div>
          <div class="head-actions">
            ${stats.allDone ? `<button type="button" class="btn btn-soft" data-action="session-report">查看练习报告</button>` : ""}
            <button type="button" class="btn btn-ghost" data-action="practice-restart">${icon("refresh")} 重新开始</button>
          </div>
        </div>`
      : `<div class="page-head">
          <div>
            <div class="eyebrow">WRONG REVIEW</div>
            <h1>错题重练</h1>
            <p>共 ${list.length} 题 · 答对后标记为「已掌握」，再次答错会累计错误次数。</p>
          </div>
          <div class="head-actions">
            ${stats.allDone ? `<button type="button" class="btn btn-soft" data-action="session-report">完成重练</button>` : ""}
            <button type="button" class="btn btn-ghost" data-action="retrain-exit">${icon("x")} 退出重练</button>
          </div>
        </div>`;

    /* 进度条 */
    const pct = list.length ? Math.round((stats.done / list.length) * 100) : 0;
    const progress = `
      <div class="session-progress-row">
        <div class="session-progress-main">
          <div class="session-progress-text"><span>${mode === "retrain" ? "重练进度" : "练习进度"}</span><strong>${stats.done}<small> / ${list.length}</small></strong></div>
          <div class="bar"><i style="width:${pct}%"></i></div>
        </div>
        <div class="shortcut-hint">快捷键：<kbd>A</kbd>–<kbd>D</kbd> 选择 · <kbd>Enter</kbd> 提交/下一题 · <kbd>←</kbd><kbd>→</kbd> 切题</div>
      </div>`;

    /* 底部操作 */
    const prevBtn = `<button type="button" class="btn btn-ghost" data-action="q-prev" ${idx === 0 ? "disabled" : ""}>${icon("arrowLeft")} 上一题</button>`;
    let nextArea = "";
    if (!answered) {
      nextArea = `<button type="button" class="btn btn-primary btn-lg" data-action="q-submit" ${selected.length ? "" : "disabled"}>提交答案 ${icon("check")}</button>`;
    } else if (!isLast) {
      nextArea = `<button type="button" class="btn btn-primary" data-action="q-next">下一题 ${icon("arrowRight")}</button>`;
    } else if (stats.allDone) {
      nextArea = `<button type="button" class="btn btn-primary" data-action="session-report">${allDoneActionLabel} ${icon("arrowRight")}</button>`;
    } else {
      nextArea = `<button type="button" class="btn btn-primary" data-action="q-next">还有 ${list.length - stats.done} 题未做，继续 ${icon("arrowRight")}</button>`;
    }

    /* 题卡 */
    const qCard = `
      <div class="q-card-head">
        <div class="q-index">第 <strong>${idx + 1}</strong> 题 <span>/ 共 ${list.length} 题</span></div>
        ${metaHTML(q)}
      </div>
      <div class="q-stem">${esc(q.stem)}</div>
      ${q.type === "multiple" ? `<div class="multi-hint">${icon("info")} 多选题：选出所有正确选项，全部选对才算答对。</div>` : ""}
      ${optionsReviewHTML(q, selected, { submitted: answered, action: "q-select" })}
      ${answered ? `<div class="answer-reveal">${resultBanner(record.correct, q, mode)}${explainPanel(q)}</div>` : ""}
      <div class="q-footer">
        ${prevBtn}
        <div class="q-footer-right">${nextArea}</div>
      </div>`;

    /* 答题卡 */
    const palette = renderPalette(session, stats, mode);

    return `${head}${progress}
      <div class="practice-layout">
        <section class="card q-card" aria-live="polite">${qCard}</section>
        ${palette}
      </div>`;
  }

  function renderPalette(session, stats, mode) {
    const buttons = session.list.map((q, i) => {
      const a = session.answers[q.id];
      const cls = ["p-btn"];
      if (a) cls.push(a.correct ? "ok" : "bad");
      if (i === session.idx) cls.push("current");
      return `<button type="button" class="${cls.join(" ")}" data-action="q-jump" data-index="${i}" title="第 ${i + 1} 题${a ? (a.correct ? " · 答对" : " · 答错") : " · 未做"}" ${i === session.idx ? 'aria-current="true"' : ""}>${i + 1}</button>`;
    }).join("");
    return `<aside class="card palette" aria-label="答题卡">
      <div class="palette-head">
        <h3>答题卡</h3>
        <span class="palette-count">${stats.done}<small> / ${stats.total}</small></span>
      </div>
      <div class="palette-legend">
        <span><i class="dot ok"></i>答对</span>
        <span><i class="dot bad"></i>答错</span>
        <span><i class="dot current"></i>当前</span>
        <span><i class="dot empty"></i>未做</span>
      </div>
      <div class="palette-grid">${buttons}</div>
      <p class="palette-tip">${mode === "retrain" ? "重练答对后，该题会标记为已掌握。" : "点击题号可跳转；已答题目可随时回看解析。"}</p>
    </aside>`;
  }

  function renderPracticeReport() {
    const ps = practiceStats();
    const wrongItems = QUESTIONS.map((q, i) => ({ q: q, no: i + 1, a: state.practice.answers[q.id] }))
      .filter((x) => x.a && !x.a.correct);
    const incomplete = QUESTIONS.map((q, i) => ({ q: q, no: i + 1 })).filter((x) => !state.practice.answers[x.q.id]);
    const allDone = ps.allDone;
    let title = allDone ? "练习完成，做个小结。" : "练习进行中，先看看当前进度。";
    let sub = allDone
      ? `你已经完成全部 ${ps.total} 道顺序练习，正确率 ${ps.accuracy}%。把错题弄懂，比单纯刷新题更有价值。`
      : `目前完成 ${ps.answered} / ${ps.total} 题，还有 ${ps.remaining} 题未做。可以返回继续作答，或先回看已经答错的题。`;

    return `
      <div class="page-head">
        <div>
          <div class="eyebrow">PRACTICE REPORT</div>
          <h1>练习报告</h1>
          <p>${sub}</p>
        </div>
        <div class="head-actions">
          <button type="button" class="btn btn-ghost" data-action="practice-back">返回题目</button>
        </div>
      </div>

      <div class="report-grid">
        <section class="card report-hero">
          <div class="report-ring-wrap">
            <div class="score-dial big ${scoreToneClass(ps.accuracy)}" style="--p:${ps.answered ? ps.accuracy : 0}">
              <div class="score-dial-inner"><strong>${ps.answered ? ps.accuracy : "—"}</strong><span>${ps.answered ? "分" : "未作答"}</span></div>
            </div>
            <p class="muted small">${allDone ? "全部完成" : "已完成 " + ps.answered + " / " + ps.total}</p>
          </div>
          <div class="report-main">
            <h2>${title}</h2>
            <div class="report-stats">
              <div><strong>${ps.answered}</strong><span>已作答</span></div>
              <div><strong class="ok-text">${ps.correct}</strong><span>答对</span></div>
              <div><strong class="bad-text">${ps.wrong}</strong><span>答错</span></div>
              <div><strong>${ps.remaining}</strong><span>未作答</span></div>
            </div>
            <div class="bar"><i style="width:${ps.total ? Math.round((ps.answered / ps.total) * 100) : 0}%"></i></div>
            <div class="report-actions">
              ${ps.remaining > 0 ? `<button type="button" class="btn btn-primary" data-action="practice-continue-unfinished">继续未完成题目 ${icon("arrowRight")}</button>` : ""}
              ${wrongItems.length ? `<button type="button" class="btn ${ps.remaining > 0 ? "btn-secondary" : "btn-primary"}" data-action="practice-retry-wrong">${icon("refresh")} 重练本次错题（${wrongItems.length}）</button>` : ""}
              <button type="button" class="btn btn-ghost" data-action="practice-restart">重新开始练习</button>
            </div>
          </div>
        </section>

        <section class="card report-list-card">
          <div class="card-head">
            <div><h2>本次错题</h2><p>${wrongItems.length ? "点击“回看解析”可直接跳回对应题目。" : "没有错题，状态不错。"}</p></div>
            <span class="pill-soft">${wrongItems.length} 题</span>
          </div>
          ${wrongItems.length ? `<div class="report-wrong-list">
            ${wrongItems.map((x) => `
              <div class="report-wrong-item">
                <span class="rw-no">${x.no}</span>
                <div class="rw-main">
                  ${metaHTML(x.q, { shortChapter: true, hideOrigin: true, hideSource: true })}
                  <p>${esc(firstLine(x.q.stem))}</p>
                  <div class="rw-ans"><span class="bad-text">你的答案 ${formatAnswer(x.q, x.a.selected)}</span><span class="ok-text">正确答案 ${formatAnswer(x.q)}</span></div>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-action="q-jump-report" data-qid="${esc(x.q.id)}">回看解析</button>
              </div>`).join("")}
          </div>` : `<div class="empty-mini">${icon("check")}<strong>本次练习没有错题</strong><span>${incomplete.length ? `还有 ${incomplete.length} 题未做，完成后会更新报告。` : "全部答对，可以挑战一套模拟考试。"}</span></div>`}
        </section>
      </div>`;
  }

  function renderRetrainReport(session) {
    const stats = sessionStats(session);
    const wrongItems = session.list.map((q) => ({ q: q, a: session.answers[q.id] })).filter((x) => x.a && !x.a.correct);
    const remainingUnmastered = session.list.filter((q) => state.wrong[q.id] && !state.wrong[q.id].mastered);
    return `
      <div class="page-head">
        <div>
          <div class="eyebrow">WRONG REVIEW REPORT</div>
          <h1>重练完成</h1>
          <p>本次重练 ${stats.total} 题，答对 ${stats.ok} 题。答对的题目已标记为「已掌握」，答错的题目仍在错题本中等待下一次攻克。</p>
        </div>
        <div class="head-actions">
          <button type="button" class="btn btn-ghost" data-action="retrain-exit">返回错题本</button>
        </div>
      </div>

      <div class="report-grid">
        <section class="card report-hero">
          <div class="report-ring-wrap">
            <div class="score-dial big ${scoreToneClass(stats.total ? Math.round((stats.ok / stats.total) * 100) : 0)}" style="--p:${stats.total ? Math.round((stats.ok / stats.total) * 100) : 0}">
              <div class="score-dial-inner"><strong>${stats.total ? Math.round((stats.ok / stats.total) * 100) : 0}</strong><span>分</span></div>
            </div>
            <p class="muted small">本次重练正确率</p>
          </div>
          <div class="report-main">
            <h2>${stats.no === 0 ? "全部答对，这些题已经拿下。" : "还有 " + stats.no + " 道题需要再看一遍。"}</h2>
            <div class="report-stats">
              <div><strong>${stats.total}</strong><span>重练题数</span></div>
              <div><strong class="ok-text">${stats.ok}</strong><span>答对 · 已掌握</span></div>
              <div><strong class="bad-text">${stats.no}</strong><span>仍答错</span></div>
              <div><strong>${remainingUnmastered.length}</strong><span>本次仍未掌握</span></div>
            </div>
            <div class="bar"><i style="width:${stats.total ? Math.round((stats.ok / stats.total) * 100) : 0}%"></i></div>
            <div class="report-actions">
              <button type="button" class="btn btn-primary" data-action="retrain-exit">返回错题本 ${icon("arrowRight")}</button>
              ${remainingUnmastered.length ? `<button type="button" class="btn btn-secondary" data-action="retrain-unmastered">${icon("refresh")} 重练未掌握的 ${remainingUnmastered.length} 题</button>` : ""}
              <button type="button" class="btn btn-ghost" data-action="retrain-again">再练一遍（${stats.total} 题）</button>
            </div>
          </div>
        </section>

        <section class="card report-list-card">
          <div class="card-head">
            <div><h2>本次仍答错的题</h2><p>${wrongItems.length ? "建议对照解析，再回看题目想一想。" : "没有仍答错的题，做得不错。"}</p></div>
            <span class="pill-soft">${wrongItems.length} 题</span>
          </div>
          ${wrongItems.length ? `<div class="report-wrong-list">
            ${wrongItems.map((x) => `
              <div class="report-wrong-item">
                <span class="rw-no">${QINDEX.get(x.q.id) || "·"}</span>
                <div class="rw-main">
                  ${metaHTML(x.q, { shortChapter: true, hideOrigin: true, hideSource: true })}
                  <p>${esc(firstLine(x.q.stem))}</p>
                  <div class="rw-ans"><span class="bad-text">你的答案 ${formatAnswer(x.q, x.a.selected)}</span><span class="ok-text">正确答案 ${formatAnswer(x.q)}</span></div>
                </div>
              </div>`).join("")}
          </div>` : `<div class="empty-mini">${icon("check")}<strong>本次重练全部答对</strong><span>这些题已经标记为已掌握，可以回到错题本继续筛选其他题目。</span></div>`}
        </section>
      </div>`;
  }

  function renderEmpty(title, desc) {
    return `<div class="card empty-state">
      <div class="empty-icon">${icon("bank")}</div>
      <h2>${esc(title)}</h2>
      <p>${esc(desc)}</p>
      <button type="button" class="btn btn-primary" data-action="nav" data-view="home">返回首页</button>
    </div>`;
  }

  /* ------------------------------ 模拟考试 ------------------------------ */
  function buildExamPaper() {
    const total = Math.min(EXAM_COUNT, QUESTIONS.length);
    if (QUESTIONS.length <= total) return shuffle(QUESTIONS.map((q) => q.id));

    const groups = {};
    CHAPTERS.forEach((ch) => {
      const pool = QUESTIONS.filter((q) => q.chapter === ch.id);
      if (pool.length) groups[ch.id] = pool;
    });
    const known = new Set(CHAPTERS.map((c) => c.id));
    const extras = QUESTIONS.filter((q) => !known.has(q.chapter));
    const ids = Object.keys(groups).map(Number);

    const alloc = {};
    const limit = {};
    ids.forEach((id) => {
      const ch = CMAP.get(id);
      alloc[id] = 0;
      limit[id] = Math.min(groups[id].length, Math.max(1, Number(ch && ch.examQuota) || 1));
    });

    let slots = total;
    /* 每个有题的章节先保底 1 题，保证试卷覆盖各章 */
    const reserveOrder = ids.slice().sort((a, b) => limit[b] - limit[a]);
    for (const id of reserveOrder) {
      if (slots > 0) {
        alloc[id] += 1;
        slots -= 1;
      }
    }
    /* 剩余名额按各章配额权重分配 */
    if (slots > 0) {
      const caps = {};
      let weightSum = 0;
      ids.forEach((id) => {
        caps[id] = Math.max(0, limit[id] - alloc[id]);
        weightSum += caps[id];
      });
      if (weightSum > 0) {
        const frac = {};
        let used = 0;
        ids.forEach((id) => {
          const raw = (slots * caps[id]) / weightSum;
          const base = Math.min(caps[id], Math.floor(raw));
          alloc[id] += base;
          used += base;
          frac[id] = raw - base;
        });
        let left = slots - used;
        const order = ids.slice().sort((a, b) => frac[b] - frac[a]);
        let progressed = true;
        while (left > 0 && progressed) {
          progressed = false;
          for (const id of order) {
            if (left > 0 && alloc[id] < limit[id]) {
              alloc[id] += 1;
              left -= 1;
              progressed = true;
            }
          }
        }
      }
    }

    const chosen = [];
    ids.forEach((id) => {
      const pool = shuffle(groups[id]);
      chosen.push(...pool.slice(0, Math.min(alloc[id], pool.length)));
    });
    const chosenSet = new Set(chosen.map((q) => q.id));
    const rest = shuffle(QUESTIONS.filter((q) => !chosenSet.has(q.id) && !extras.includes(q)));
    while (chosen.length < total && rest.length) chosen.push(rest.pop());
    if (chosen.length < total) {
      shuffle(extras).forEach((q) => {
        if (chosen.length < total) chosen.push(q);
      });
    }
    return shuffle(chosen.slice(0, total).map((q) => q.id));
  }

  function startExam() {
    const ids = buildExamPaper();
    if (!ids.length) {
      toast("题库为空，无法生成试卷", "warn");
      return;
    }
    const minutes = MINUTE_OPTIONS.includes(Number(state.settings.examMinutes)) ? Number(state.settings.examMinutes) : DEFAULT_EXAM_MINUTES;
    const now = Date.now();
    state.exam.active = {
      id: uid("exam-"),
      questionIds: ids,
      answers: {},
      currentIdx: 0,
      startedAt: now,
      durationLimitSec: minutes * 60,
      deadline: now + minutes * 60 * 1000,
      status: "active",
      result: null
    };
    ui.examFilter = "all";
    saveState();
    setView("exam");
    toast(`试卷已生成，共 ${ids.length} 题，限时 ${minutes} 分钟`, "info");
  }

  function getExamList(active) {
    return active.questionIds.map((id) => QMAP.get(id)).filter(Boolean);
  }

  function renderExam() {
    const a = state.exam.active;
    if (a && a.status === "active") return renderExamActive(a);
    if (a && a.status === "result" && a.result) return renderExamResult(a);
    return renderExamIntro();
  }

  function scoreToneClass(score) {
    if (score >= 85) return "tone-good";
    if (score >= 60) return "tone-pass";
    return "tone-low";
  }

  function examVerdict(score) {
    if (score >= 85) return { short: "掌握得很扎实", long: "掌握得很扎实" };
    if (score >= 60) return { short: "基础不错，再补补错题", long: "基础不错，再补补错题" };
    return { short: "还需要重点复习", long: "这部分还需要重点复习" };
  }

  function renderExamIntro() {
    const history = state.exam.history || [];
    const minutes = state.settings.examMinutes;
    const quotas = CHAPTERS.map((ch) => {
      const count = QUESTIONS.filter((q) => q.chapter === ch.id).length;
      const q = Math.min(count, ch.examQuota || 0);
      return `<span class="coverage-pill tone-${esc(ch.tone)}"><b>${esc(ch.code)}</b> ${esc(ch.name)} <i>${q} 题</i></span>`;
    }).join("");
    const historyHTML = history.length
      ? `<div class="history-list">${history.slice(0, 8).map((h, i) => `
          <div class="history-item">
            <div class="history-rank">${i === 0 ? "最近" : "#" + (i + 1)}</div>
            <div class="history-main">
              <strong>${h.score} 分</strong>
              <span>${fmtDateTime(h.submittedAt)}</span>
            </div>
            <div class="history-meta">答对 ${h.correctCount}/${h.total}${h.auto ? " · 超时交卷" : ""}</div>
          </div>`).join("")}</div>`
      : `<div class="empty-mini">${icon("exam")}<strong>还没有考试记录</strong><span>完成第一套试卷后，成绩会保存在这里。</span></div>`;

    return `
      <div class="page-head">
        <div>
          <div class="eyebrow">MOCK EXAM</div>
          <h1>模拟考试</h1>
          <p>每次生成一份全新的 ${EXAM_COUNT} 题试卷，覆盖五个章节，交卷后立即出分并逐题解析。</p>
        </div>
      </div>
      <div class="exam-intro-grid">
        <section class="card exam-rules">
          <div class="exam-intro-badge">${icon("exam")} 随机组卷 · 限时作答</div>
          <h2>${EXAM_COUNT} 道题，一次完整的自测</h2>
          <p class="exam-lead">试卷按章节配额随机抽取：第 1 章打底，第 4、5 章重点覆盖，第 6、7 章各保底 1 题。每次生成的题目和顺序都不同。</p>
          <ul class="rule-list">
            <li><span class="rule-ic tone-blue">${icon("target")}</span><div><strong>题量与计分</strong><p>共 ${EXAM_COUNT} 题，满分 100 分，按答对题数比例折算；多选题全部选对才计分，漏选、错选不得分。</p></div></li>
            <li><span class="rule-ic tone-amber">${icon("clock")}</span><div><strong>考试时长</strong><p>限时 ${minutes} 分钟，开始后倒计时不会暂停；时间到会自动交卷。</p></div></li>
            <li><span class="rule-ic tone-teal">${icon("check")}</span><div><strong>答题与交卷</strong><p>作答过程中不显示对错，答案自动保存。交卷后显示成绩、章节表现和逐题解析。</p></div></li>
            <li><span class="rule-ic tone-rose">${icon("wrong")}</span><div><strong>错题自动收录</strong><p>答错的题会自动进入错题本；未作答的题不得分，但不会记入错题本。</p></div></li>
          </ul>
          <div class="exam-coverage">${quotas}</div>
          <button type="button" class="btn btn-primary btn-lg btn-block" data-action="exam-start">${icon("play")} 生成试卷并开始</button>
          <p class="tiny-note">考试时长可在「设置与数据」中调整为 15 / 20 / 30 分钟。</p>
        </section>

        <section class="card exam-history-card">
          <div class="card-head">
            <div><h2>考试记录</h2><p>最近 8 次模拟考试的成绩。</p></div>
            <span class="pill-soft">${history.length} 次</span>
          </div>
          ${historyHTML}
        </section>
      </div>`;
  }

  function renderExamActive(active) {
    const list = getExamList(active);
    if (!list.length) return renderExamIntro();
    const idx = Math.min(Math.max(0, active.currentIdx || 0), list.length - 1);
    const q = list[idx];
    const selected = (active.answers[q.id] && active.answers[q.id].selected) || [];
    const answeredCount = list.filter((item) => active.answers[item.id] && active.answers[item.id].selected && active.answers[item.id].selected.length).length;
    const leftSec = Math.max(0, Math.ceil((active.deadline - Date.now()) / 1000));
    const isLast = idx === list.length - 1;
    const pct = list.length ? Math.round((answeredCount / list.length) * 100) : 0;

    const paletteButtons = list.map((item, i) => {
      const a = active.answers[item.id];
      const cls = ["p-btn"];
      if (a && a.selected && a.selected.length) cls.push("answered");
      if (i === idx) cls.push("current");
      return `<button type="button" class="${cls.join(" ")}" data-action="exam-jump" data-index="${i}" title="第 ${i + 1} 题${a && a.selected && a.selected.length ? " · 已答" : " · 未答"}" ${i === idx ? 'aria-current="true"' : ""}>${i + 1}</button>`;
    }).join("");

    return `
      <div class="page-head">
        <div>
          <div class="eyebrow">MOCK EXAM · IN PROGRESS</div>
          <h1>模拟考试</h1>
          <p>共 ${list.length} 题 · 已答 ${answeredCount} 题 · 答案会自动保存，交卷后统一判分。</p>
        </div>
        <div class="head-actions">
          <button type="button" class="btn btn-primary" data-action="exam-submit-request">${icon("flag")} 交卷</button>
        </div>
      </div>

      <div class="exam-bar card">
        <div class="exam-timer-wrap">
          <span class="exam-timer-label">${icon("clock")} 剩余时间</span>
          <span id="exam-timer" class="exam-timer mono ${leftSec <= 300 ? "urgent" : ""}">${fmtClock(leftSec)}</span>
        </div>
        <div class="exam-bar-main">
          <div class="session-progress-text"><span>答题进度</span><strong>${answeredCount}<small> / ${list.length}</small></strong></div>
          <div class="bar"><i style="width:${pct}%"></i></div>
        </div>
        <button type="button" class="btn btn-ghost" data-action="exam-submit-request">提前交卷</button>
      </div>

      <div class="practice-layout">
        <section class="card q-card" aria-live="polite">
          <div class="q-card-head">
            <div class="q-index">第 <strong>${idx + 1}</strong> 题 <span>/ 共 ${list.length} 题</span></div>
            ${metaHTML(q)}
          </div>
          <div class="q-stem">${esc(q.stem)}</div>
          ${q.type === "multiple" ? `<div class="multi-hint">${icon("info")} 多选题：选出所有正确选项，全部选对才得分。</div>` : ""}
          ${optionsReviewHTML(q, selected, { submitted: false, action: "exam-select" })}
          <div class="q-footer">
            <button type="button" class="btn btn-ghost" data-action="exam-prev" ${idx === 0 ? "disabled" : ""}>${icon("arrowLeft")} 上一题</button>
            <div class="q-footer-right">
              ${isLast
                ? `<button type="button" class="btn btn-primary" data-action="exam-submit-request">${icon("flag")} 检查并交卷</button>`
                : `<button type="button" class="btn btn-primary" data-action="exam-next">下一题 ${icon("arrowRight")}</button>`}
            </div>
          </div>
        </section>

        <aside class="card palette" aria-label="考试答题卡">
          <div class="palette-head">
            <h3>答题卡</h3>
            <span class="palette-count">${answeredCount}<small> / ${list.length}</small></span>
          </div>
          <div class="palette-legend">
            <span><i class="dot answered"></i>已答</span>
            <span><i class="dot current"></i>当前</span>
            <span><i class="dot empty"></i>未答</span>
          </div>
          <div class="palette-grid">${paletteButtons}</div>
          <p class="palette-tip">点击题号可跳转；考试中不显示对错，交卷后统一查看解析。</p>
        </aside>
      </div>`;
  }

  function renderExamResult(active) {
    const result = active.result;
    const list = getExamList(active);
    const detailMap = new Map();
    result.details.forEach((d) => detailMap.set(d.qid, d));
    const filter = ui.examFilter || "all";
    const count = {
      all: result.details.length,
      correct: result.details.filter((d) => d.correct).length,
      wrong: result.details.filter((d) => !d.correct && d.selected.length > 0).length,
      unanswered: result.details.filter((d) => !d.selected.length).length
    };
    const verdict = examVerdict(result.score);
    const ringR = 52;
    const ringC = 2 * Math.PI * ringR;
    const ringOffset = ringC * (1 - Math.max(0, Math.min(100, result.score)) / 100);

    const chapterStats = {};
    result.details.forEach((d) => {
      const q = QMAP.get(d.qid);
      if (!q) return;
      if (!chapterStats[q.chapter]) chapterStats[q.chapter] = { total: 0, ok: 0 };
      chapterStats[q.chapter].total += 1;
      if (d.correct) chapterStats[q.chapter].ok += 1;
    });
    const chapterRows = CHAPTERS.filter((ch) => chapterStats[ch.id]).map((ch) => {
      const s = chapterStats[ch.id];
      const pct = s.total ? Math.round((s.ok / s.total) * 100) : 0;
      return `<div class="breakdown-row">
        <span class="breakdown-name">${esc(ch.code)} ${esc(ch.name)}</span>
        <div class="bar bar-sm"><i class="tone-${esc(ch.tone)}-bg" style="width:${pct}%"></i></div>
        <span class="breakdown-val">${s.ok}/${s.total}</span>
      </div>`;
    }).join("");

    const tabs = [
      { key: "all", label: "全部", n: count.all },
      { key: "wrong", label: "错题", n: count.wrong },
      { key: "correct", label: "正确", n: count.correct },
      { key: "unanswered", label: "未答", n: count.unanswered }
    ].map((t) => `<button type="button" class="tab ${filter === t.key ? "active" : ""}" data-action="exam-review-filter" data-filter="${t.key}">${t.label} <span>${t.n}</span></button>`).join("");

    const filtered = result.details.filter((d) => {
      if (filter === "correct") return d.correct;
      if (filter === "wrong") return !d.correct && d.selected.length > 0;
      if (filter === "unanswered") return !d.selected.length;
      return true;
    });

    const reviewCards = filtered.map((d) => {
      const q = QMAP.get(d.qid);
      if (!q) return "";
      const globalNo = (QINDEX.get(q.id) || 0);
      const examNo = result.details.findIndex((x) => x.qid === d.qid) + 1;
      const status = d.correct ? "ok" : d.selected.length ? "bad" : "skip";
      const statusLabel = d.correct ? "回答正确" : d.selected.length ? "回答错误" : "未作答";
      return `<article class="card review-card status-${status}">
        <div class="review-top">
          <div class="q-meta">
            <span class="review-no">第 ${examNo} 题 <small>题库 #${globalNo}</small></span>
            ${chapterBadge(q.chapter, true)}
            ${typeBadge(q)}
            <span class="q-source">课后题 · ${esc(q.source)}</span>
          </div>
          <span class="status-badge ${status}">${d.correct ? icon("check") : status === "skip" ? icon("info") : icon("x")} ${statusLabel}</span>
        </div>
        <div class="q-stem">${esc(q.stem)}</div>
        ${optionsReviewHTML(q, d.selected, { submitted: true, keyMode: false })}
        <div class="review-answer-line">
          <span>你的答案：<b class="${d.correct ? "ok-text" : d.selected.length ? "bad-text" : "muted"}">${d.selected.length ? formatAnswer(q, d.selected) : "未作答"}</b></span>
          <span>正确答案：<b class="ok-text">${formatAnswer(q)}</b></span>
          ${!d.correct && d.selected.length ? `<span class="wrong-added">${icon("check")} 已收入错题本</span>` : ""}
          ${!d.selected.length ? `<span class="muted small">未作答不记入错题本</span>` : ""}
        </div>
        ${explainPanel(q)}
      </article>`;
    }).join("");

    const subText = result.correctCount === result.total
      ? "全部答对，状态很好。可以再考一套，检验一下稳定性。"
      : `答错的题已自动进入错题本${result.unansweredCount ? "（未作答的题不计入）" : ""}。把错题弄懂，比多刷一套更有效。`;

    return `
      <div class="page-head">
        <div>
          <div class="eyebrow">EXAM REPORT</div>
          <h1>考试结果</h1>
          <p>${fmtDateTime(result.submittedAt)} 交卷${result.auto ? "（倒计时结束自动交卷）" : ""} · 共 ${result.total} 题</p>
        </div>
        <div class="head-actions">
          <button type="button" class="btn btn-primary" data-action="exam-start">${icon("refresh")} 再考一套</button>
          <button type="button" class="btn btn-ghost" data-action="exam-back-home">返回首页</button>
        </div>
      </div>

      <section class="card result-hero">
        <div class="score-ring-wrap">
          <svg class="score-ring ${scoreToneClass(result.score)}" viewBox="0 0 120 120" role="img" aria-label="考试成绩 ${result.score} 分">
            <circle class="ring-track" cx="60" cy="60" r="${ringR}"/>
            <circle class="ring-value" cx="60" cy="60" r="${ringR}" stroke-dasharray="${ringC.toFixed(2)}" stroke-dashoffset="${ringOffset.toFixed(2)}" transform="rotate(-90 60 60)"/>
          </svg>
          <div class="score-ring-center"><strong>${result.score}</strong><span>分</span></div>
        </div>
        <div class="result-summary">
          <div class="result-verdict">
            <span class="verdict-tag ${scoreToneClass(result.score)}">${result.score >= 85 ? "优秀" : result.score >= 60 ? "及格" : "需加强"}</span>
            <h2>${esc(verdict.long)}</h2>
            <p>${esc(subText)}</p>
          </div>
          <div class="result-stats">
            <div><strong>${result.correctCount}</strong><span>答对</span></div>
            <div><strong class="bad-text">${result.wrongCount}</strong><span>答错</span></div>
            <div><strong>${result.unansweredCount}</strong><span>未答</span></div>
            <div><strong>${fmtDuration(result.durationSec)}</strong><span>用时 / 限时 ${fmtDuration(active.durationLimitSec)}</span></div>
          </div>
          <div class="chapter-breakdown">
            <div class="breakdown-title">章节表现</div>
            ${chapterRows}
          </div>
        </div>
      </section>

      <section class="review-section">
        <div class="review-head">
          <div>
            <h2>逐题解析</h2>
            <p>对照你的答案和正确答案，把每一道错题弄懂。</p>
          </div>
          <div class="review-tabs" role="tablist" aria-label="解析筛选">${tabs}</div>
        </div>
        ${reviewCards || `<div class="card empty-mini">${icon("check")}<strong>这个分类下没有题目</strong><span>切换上方的筛选条件查看其他题目。</span></div>`}
      </section>`;
  }

  function finalizeExam(auto, opts) {
    const options = opts || {};
    const a = state.exam.active;
    if (!a || a.status !== "active") return;
    const list = getExamList(a);
    if (!list.length) {
      state.exam.active = null;
      saveState();
      if (!options.noRender) render();
      return;
    }
    const details = list.map((q) => {
      const sel = (a.answers[q.id] && Array.isArray(a.answers[q.id].selected) ? a.answers[q.id].selected : []).slice().sort();
      const answered = sel.length > 0;
      return { qid: q.id, selected: sel, correct: answered && sameSet(sel, q.answer) };
    });
    details.forEach((d) => {
      if (d.selected.length > 0 && !d.correct) recordWrong(d.qid, d.selected, "exam");
    });
    const total = details.length;
    const correctCount = details.filter((d) => d.correct).length;
    const unansweredCount = details.filter((d) => !d.selected.length).length;
    const wrongCount = total - correctCount - unansweredCount;
    const score = total ? Math.round((correctCount / total) * 100) : 0;
    const now = Date.now();
    const limit = a.durationLimitSec || state.settings.examMinutes * 60;
    const elapsed = Math.max(0, Math.round((now - a.startedAt) / 1000));
    const durationSec = auto ? limit : Math.min(limit, elapsed);
    const result = {
      id: a.id,
      submittedAt: now,
      auto: !!auto,
      score: score,
      correctCount: correctCount,
      wrongCount: wrongCount,
      unansweredCount: unansweredCount,
      total: total,
      durationSec: durationSec,
      details: details
    };
    a.status = "result";
    a.result = result;
    a.submittedAt = now;
    state.exam.history.unshift({
      id: a.id,
      submittedAt: now,
      score: score,
      correctCount: correctCount,
      total: total,
      durationSec: durationSec,
      auto: !!auto
    });
    state.exam.history = state.exam.history.slice(0, 12);
    ui.examFilter = "all";
    saveState();
    const onExamView = ui.view === "exam";
    if (modal && onExamView) {
      modal = null;
      renderModal();
    }
    if (!options.noRender) {
      render();
      if (onExamView) scrollTop();
      toast(auto ? "考试时间到，已自动交卷" : "已交卷，成绩和解析已生成", auto ? "warn" : "ok");
    }
  }

  function tickExamTimer() {
    const a = state.exam.active;
    if (!a || a.status !== "active") return;
    const left = Math.ceil((a.deadline - Date.now()) / 1000);
    if (left <= 0) {
      finalizeExam(true);
      return;
    }
    const el = $("#exam-timer");
    if (el) {
      el.textContent = fmtClock(left);
      el.classList.toggle("urgent", left <= 300);
    }
  }

  /* ------------------------------ 错题本 ------------------------------ */
  function renderWrong() {
    const all = getWrongEntries();
    const unmastered = all.filter((e) => !e.mastered).length;
    const mastered = all.length - unmastered;
    const list = getFilteredWrongEntries();
    const f = ui.wrongFilter;
    const chapterCounts = {};
    all.forEach((e) => {
      chapterCounts[e.q.chapter] = (chapterCounts[e.q.chapter] || 0) + 1;
    });
    const hasFilter = f.chapter !== "all" || f.status !== "all" || f.type !== "all";
    const retrainIds = list.map((e) => e.qid);

    const chapterChips = [`<button type="button" class="chip ${f.chapter === "all" ? "active" : ""}" data-action="wrong-filter-chapter" data-value="all">全部 <span>${all.length}</span></button>`]
      .concat(CHAPTERS.map((ch) => `<button type="button" class="chip ${String(f.chapter) === String(ch.id) ? "active" : ""}" data-action="wrong-filter-chapter" data-value="${ch.id}">${esc(ch.code)} <span>${chapterCounts[ch.id] || 0}</span></button>`))
      .join("");
    const statusChips = [
      { key: "all", label: "全部", n: all.length },
      { key: "unmastered", label: "未掌握", n: unmastered },
      { key: "mastered", label: "已掌握", n: mastered }
    ].map((s) => `<button type="button" class="chip ${f.status === s.key ? "active" : ""}" data-action="wrong-filter-status" data-value="${s.key}">${s.label} <span>${s.n}</span></button>`).join("");
    const typeChips = [
      { key: "all", label: "全部题型" },
      { key: "single", label: "单选" },
      { key: "multiple", label: "多选" }
    ].map((t) => `<button type="button" class="chip ${f.type === t.key ? "active" : ""}" data-action="wrong-filter-type" data-value="${t.key}">${t.label}</button>`).join("");

    const sourceLabel = { practice: "顺序练习", exam: "模拟考试", retrain: "错题重练" };

    let body;
    if (!all.length) {
      body = `<div class="card empty-state">
        <div class="empty-icon tone-rose">${icon("wrong")}</div>
        <h2>错题本还是空的</h2>
        <p>去顺序刷题或参加一场模拟考试，答错的题目会自动出现在这里，并支持按章节、题型筛选后重练。</p>
        <button type="button" class="btn btn-primary" data-action="nav" data-view="practice">去顺序刷题 ${icon("arrowRight")}</button>
      </div>`;
    } else if (!list.length) {
      body = `<div class="card empty-state compact">
        <div class="empty-icon">${icon("filter")}</div>
        <h2>当前筛选条件下没有错题</h2>
        <p>换一个章节、状态或题型看看，或者重置筛选条件。</p>
        <button type="button" class="btn btn-secondary" data-action="wrong-reset-filters">重置筛选</button>
      </div>`;
    } else {
      body = `<div class="wrong-list">${list.map((e) => {
        const q = e.q;
        const open = ui.wrongOpen.has(e.qid);
        return `<article class="card wrong-card">
          <div class="wrong-top">
            <div class="q-meta">
              ${chapterBadge(q.chapter)}
              ${typeBadge(q)}
              ${originBadge(q)}
              <span class="q-source">课后题 · ${esc(q.source)}</span>
            </div>
            <span class="wrong-time">${fmtDateTime(e.lastWrongAt)}</span>
          </div>
          <div class="wrong-stem">${esc(q.stem)}</div>
          <div class="wrong-answers">
            <span class="wa-item"><small>你的答案</small><b class="ans-bad">${e.lastAnswer && e.lastAnswer.length ? formatAnswer(q, e.lastAnswer) : "未作答"}</b></span>
            <span class="wa-item"><small>正确答案</small><b class="ans-ok">${formatAnswer(q)}</b></span>
            <span class="wa-item"><small>答错次数</small><b>${e.wrongCount} 次</b></span>
            <span class="wa-item"><small>最近来源</small><b>${sourceLabel[e.source] || "练习"}</b></span>
          </div>
          <div class="wrong-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-action="wrong-toggle-explain" data-qid="${esc(e.qid)}">${icon("bulb")} ${open ? "收起解析" : "查看解析"}</button>
            <button type="button" class="btn btn-soft btn-sm" data-action="wrong-retrain-one" data-qid="${esc(e.qid)}">${icon("refresh")} 重练本题</button>
            <span class="spacer"></span>
            <span class="status-pill ${e.mastered ? "mastered" : "unmastered"}">${e.mastered ? icon("check") + " 已掌握" : "未掌握"}</span>
            <button type="button" class="btn btn-ghost btn-sm danger-text" data-action="wrong-remove" data-qid="${esc(e.qid)}">${icon("trash")} 移出</button>
          </div>
          ${open ? `<div class="wrong-detail">
            ${optionsReviewHTML(q, q.answer, { submitted: true, keyMode: true })}
            ${explainPanel(q)}
          </div>` : ""}
        </article>`;
      }).join("")}</div>`;
    }

    return `
      <div class="page-head">
        <div>
          <div class="eyebrow">WRONG BOOK</div>
          <h1>错题本</h1>
          <p>答错的题会自动收进来；重练答对后标记为「已掌握」，再次答错会累计错误次数。</p>
        </div>
        <div class="head-actions">
          ${mastered > 0 ? `<button type="button" class="btn btn-ghost" data-action="wrong-clear-mastered">${icon("trash")} 清空已掌握</button>` : ""}
          <button type="button" class="btn btn-primary" data-action="wrong-retrain-filtered" ${list.length ? "" : "disabled"}>${icon("refresh")} 重练当前列表（${retrainIds.length}）</button>
        </div>
      </div>

      <div class="mini-stats">
        <div class="mini-stat card"><span class="mini-ic tone-rose">${icon("wrong")}</span><div><strong>${all.length}</strong><span>错题总数</span></div></div>
        <div class="mini-stat card"><span class="mini-ic tone-amber">${icon("alert")}</span><div><strong>${unmastered}</strong><span>未掌握</span></div></div>
        <div class="mini-stat card"><span class="mini-ic tone-teal">${icon("check")}</span><div><strong>${mastered}</strong><span>已掌握</span></div></div>
        <div class="mini-stat card"><span class="mini-ic tone-blue">${icon("filter")}</span><div><strong>${list.length}</strong><span>当前筛选结果</span></div></div>
      </div>

      <section class="card filter-card">
        <div class="filter-row">
          <span class="filter-label">${icon("layers")} 章节</span>
          <div class="chip-row">${chapterChips}</div>
        </div>
        <div class="filter-row">
          <span class="filter-label">${icon("target")} 掌握状态</span>
          <div class="chip-row">${statusChips}</div>
        </div>
        <div class="filter-row">
          <span class="filter-label">${icon("list")} 题型</span>
          <div class="chip-row">${typeChips}
            <span class="filter-sep"></span>
            <label class="sort-label" for="wrong-sort">排序</label>
            <select id="wrong-sort" class="select" aria-label="错题排序方式">
              <option value="recent" ${f.sort === "recent" ? "selected" : ""}>最近答错优先</option>
              <option value="count" ${f.sort === "count" ? "selected" : ""}>答错次数优先</option>
            </select>
            ${hasFilter ? `<button type="button" class="link-btn" data-action="wrong-reset-filters">重置筛选</button>` : ""}
          </div>
        </div>
      </section>

      ${all.length ? `<div class="list-summary"><span>共 ${list.length} 道错题${hasFilter ? "（已筛选）" : ""}</span><span>点击「重练当前列表」会按当前筛选结果组卷重练。</span></div>` : ""}
      ${body}`;
  }

  /* ------------------------------ 题库总览 ------------------------------ */
  function renderBank() {
    const total = QUESTIONS.length;
    const originalCount = QUESTIONS.filter((q) => q.origin === "original").length;
    const multiCount = QUESTIONS.filter((q) => q.type === "multiple").length;
    const summary = practiceStats();
    const filter = ui.bankChapter;
    const chapterCounts = {};
    QUESTIONS.forEach((q) => {
      chapterCounts[q.chapter] = (chapterCounts[q.chapter] || 0) + 1;
    });
    const list = filter === "all" ? QUESTIONS : QUESTIONS.filter((q) => String(q.chapter) === String(filter));
    const chips = [`<button type="button" class="chip ${filter === "all" ? "active" : ""}" data-action="bank-filter-chapter" data-value="all">全部章节 <span>${total}</span></button>`]
      .concat(CHAPTERS.map((ch) => `<button type="button" class="chip ${String(filter) === String(ch.id) ? "active" : ""}" data-action="bank-filter-chapter" data-value="${ch.id}">${esc(ch.code)} ${esc(ch.name)} <span>${chapterCounts[ch.id] || 0}</span></button>`))
      .join("");

    const items = list.map((q) => {
      const no = QINDEX.get(q.id) || 0;
      return `<details class="bank-item">
        <summary>
          <span class="bank-no">${pad2(no)}</span>
          <span class="bank-sum">
            <span class="q-meta">
              ${chapterBadge(q.chapter, true)}
              ${typeBadge(q)}
              ${originBadge(q)}
              <span class="q-source">${esc(q.source)}</span>
            </span>
            <span class="bank-stem">${esc(firstLine(q.stem))}</span>
          </span>
          <span class="bank-answer">答案 <b>${formatAnswer(q)}</b></span>
          <span class="bank-chev">${icon("chevronDown")}</span>
        </summary>
        <div class="bank-body">
          <div class="q-stem">${esc(q.stem)}</div>
          ${optionsReviewHTML(q, q.answer, { submitted: true, keyMode: true })}
          ${explainPanel(q)}
          <div class="bank-foot">
            <span>题目 ID：<code>${esc(q.id)}</code></span>
            <span>来源：${esc(getChapter(q.chapter).code)} 课后题 · ${esc(q.source)}（${q.origin === "original" ? "教材原题" : "改编题"}）</span>
          </div>
        </div>
      </details>`;
    }).join("");

    return `
      <div class="page-head">
        <div>
          <div class="eyebrow">QUESTION BANK</div>
          <h1>题库总览</h1>
          <p>这里可以按章节浏览题库、核对答案与解析。题库数据独立存放在 <code>data/questions.js</code>，方便后续增删和维护。</p>
        </div>
        <div class="head-actions">
          <button type="button" class="btn btn-ghost" data-action="open-settings">${icon("settings")} 设置与数据</button>
        </div>
      </div>

      <div class="mini-stats">
        <div class="mini-stat card"><span class="mini-ic tone-blue">${icon("bank")}</span><div><strong>${total}</strong><span>题目总数</span></div></div>
        <div class="mini-stat card"><span class="mini-ic tone-teal">${icon("check")}</span><div><strong>${originalCount}</strong><span>教材原题（选择题）</span></div></div>
        <div class="mini-stat card"><span class="mini-ic tone-violet">${icon("practice")}</span><div><strong>${total - originalCount}</strong><span>改编题（非选择）</span></div></div>
        <div class="mini-stat card"><span class="mini-ic tone-amber">${icon("list")}</span><div><strong>${multiCount}</strong><span>多选题</span></div></div>
      </div>

      <details class="card maint-card">
        <summary>
          <span class="maint-sum"><span class="maint-ic">${icon("settings")}</span><span><strong>如何增删或修改题目？</strong><small>编辑 data/questions.js，保存后刷新页面；用校验脚本检查格式。</small></span></span>
          <span class="bank-chev">${icon("chevronDown")}</span>
        </summary>
        <div class="maint-body">
          <div class="maint-grid">
            <div>
              <h4>维护步骤</h4>
              <ol class="maint-steps">
                <li>打开 <code>data/questions.js</code>，在 <code>questions</code> 数组里找到对应题目。</li>
                <li><b>删除</b>：删掉整个 <code>{ ... }</code> 对象；<b>新增</b>：复制一道同题型题目，修改 <code>id</code>、<code>chapter</code>、<code>source</code>、题干、选项、答案和解析。</li>
                <li><code>id</code> 必须全库唯一；<code>chapter</code> 填章节 id（1、4、5、6、7）；<code>type</code> 为 <code>"single"</code> 或 <code>"multiple"</code>。</li>
                <li>在项目目录运行校验：<code>node tools/validate_questions.js</code>，通过后刷新 <code>index.html</code> 即可。</li>
              </ol>
              <p class="maint-note">${icon("info")} 学习进度按题目 <code>id</code> 保存。删除题目后，相关练习记录和错题会自动失效清理，不影响其他题目；修改答案后，练习记录的对错会按新答案重新判定。</p>
            </div>
            <div>
              <h4>一道题的数据结构</h4>
              <pre class="code-sample">{
  id: "ch1-26",              // 唯一编号，建议 "章节-序号"
  chapter: 1,               // 章节 id：1 / 4 / 5 / 6 / 7
  type: "single",           // "single" 单选 | "multiple" 多选
  origin: "original",       // "original" 原题 | "adapted" 改编
  source: "选择题第6题",     // 课后题中的出处
  stem: "题干文字……",
  options: [
    { key: "A", text: "选项 A" },
    { key: "B", text: "选项 B" },
    { key: "C", text: "选项 C" },
    { key: "D", text: "选项 D" }
  ],
  answer: ["A"],            // 多选写 ["A","C"]
  explanation: "答案解析……"
}</pre>
            </div>
          </div>
          <div class="maint-meta">
            <span>题库版本：v${esc((BANK.meta && BANK.meta.version) || "1.0.0")}</span>
            <span>范围：${esc((BANK.meta && BANK.meta.scope) || "—")}</span>
            <span>答案说明：${esc((BANK.meta && BANK.meta.answerNote) || "—")}</span>
          </div>
        </div>
      </details>

      <section class="card filter-card bank-filter">
        <div class="filter-row">
          <span class="filter-label">${icon("layers")} 章节筛选</span>
          <div class="chip-row">${chips}</div>
        </div>
      </section>

      <div class="list-summary"><span>当前显示 ${list.length} / ${total} 题</span><span>点击任意题目展开选项、答案与解析。</span></div>
      <div class="bank-list">${items || `<div class="card empty-mini">${icon("bank")}<strong>这个章节还没有题目</strong><span>切换其他章节，或在 data/questions.js 中新增题目。</span></div>`}</div>`;
  }

  /* ------------------------------ 弹窗与提示 ------------------------------ */
  function openModal(config) {
    modal = config;
    renderModal();
  }

  function closeModal() {
    modal = null;
    renderModal();
  }

  function openConfirm(config) {
    openModal({
      title: config.title,
      html: `<p class="modal-text">${config.html || esc(config.message || "")}</p>`,
      confirmText: config.confirmText || "确定",
      cancelText: config.cancelText || "取消",
      danger: !!config.danger,
      onConfirm: config.onConfirm
    });
  }

  function renderModal() {
    const root = $("#modal-root");
    if (!root) return;
    if (!modal) {
      root.innerHTML = "";
      document.body.classList.remove("modal-open");
      return;
    }
    document.body.classList.add("modal-open");
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal ${modal.wide ? "modal-wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(modal.title || "对话框")}">
          <div class="modal-head">
            <h3>${esc(modal.title || "")}</h3>
            <button type="button" class="icon-btn" data-action="modal-cancel" aria-label="关闭">${icon("x")}</button>
          </div>
          <div class="modal-body">${modal.html || ""}</div>
          <div class="modal-foot">
            ${modal.hideCancel ? "" : `<button type="button" class="btn btn-ghost" data-action="modal-cancel">${esc(modal.cancelText || "取消")}</button>`}
            ${modal.confirmText ? `<button type="button" class="btn ${modal.danger ? "btn-danger" : "btn-primary"}" data-action="modal-confirm">${esc(modal.confirmText)}</button>` : ""}
          </div>
        </div>
      </div>`;
  }

  function toast(message, kind) {
    const root = $("#toast-root");
    if (!root) return;
    const el = document.createElement("div");
    const k = kind || "info";
    el.className = "toast toast-" + k;
    const iconName = k === "ok" ? "check" : k === "warn" ? "alert" : "info";
    el.innerHTML = `${icon(iconName)}<span>${esc(message)}</span>`;
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  function openSettings() {
    const current = state.settings.examMinutes;
    const mins = MINUTE_OPTIONS.map((m) => `<button type="button" class="seg-btn ${current === m ? "active" : ""}" data-action="set-exam-minutes" data-minutes="${m}">${m} 分钟</button>`).join("");
    openModal({
      title: "设置与数据",
      html: `
        <div class="settings-block">
          <h4>模拟考试时长</h4>
          <p>只影响之后新生成的试卷；当前进行中的考试不受影响。</p>
          <div class="seg">${mins}</div>
        </div>
        <div class="settings-block">
          <h4>学习数据备份</h4>
          <p>顺序练习进度、错题本、考试记录和设置保存在当前浏览器。换电脑或清理浏览器前，建议先导出备份。</p>
          <div class="btn-row">
            <button type="button" class="btn btn-secondary btn-sm" data-action="export-data">${icon("download")} 导出学习数据</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="trigger-import">${icon("upload")} 导入学习数据</button>
          </div>
          <input type="file" id="import-file" accept=".json,application/json" hidden>
        </div>
        <div class="settings-block danger-block">
          <h4>重置学习进度</h4>
          <p>清空顺序练习记录、错题本、模拟考试记录与当前成绩。题库文件不会被修改。</p>
          <button type="button" class="btn btn-danger-soft btn-sm" data-action="reset-all">${icon("trash")} 重置全部学习进度</button>
        </div>
        <div class="about-note">
          <strong>题库 v${esc((BANK.meta && BANK.meta.version) || "1.0.0")}</strong>
          <span>${esc((BANK.meta && BANK.meta.scope) || "")}</span>
        </div>`,
      confirmText: "",
      hideCancel: true
    });
  }

  function exportData() {
    const payload = {
      app: "sql2019-quiz",
      exportedAt: new Date().toISOString(),
      bankVersion: (BANK.meta && BANK.meta.version) || "1.0.0",
      state: state
    };
    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const d = new Date();
      a.href = url;
      a.download = `SQL刷题-学习数据-${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast("学习数据已导出", "ok");
    } catch (e) {
      toast("导出失败，请检查浏览器下载权限", "warn");
    }
  }

  let pendingImport = null;

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const raw = parsed && parsed.state ? parsed.state : parsed;
        if (!raw || typeof raw !== "object" || (!raw.practice && !raw.wrong && !raw.exam)) {
          toast("文件内容不是有效的学习数据", "warn");
          return;
        }
        pendingImport = sanitizeState(raw);
        openConfirm({
          title: "导入学习数据",
          message: "导入后将覆盖当前浏览器中的顺序练习进度、错题本和考试记录，确定继续吗？",
          confirmText: "确认导入",
          danger: true,
          onConfirm: () => {
            const keep = pendingImport || defaultState();
            pendingImport = null;
            state = keep;
            ui.practiceReport = false;
            ui.retrain = null;
            ui.draft = null;
            ui.examFilter = "all";
            ui.wrongOpen = new Set();
            ui.wrongFilter = { chapter: "all", status: "all", type: "all", sort: "recent" };
            ui.bankChapter = "all";
            const active = state.exam.active;
            if (active && active.status === "active") ui.view = "exam";
            else ui.view = "home";
            saveState();
            rememberView(ui.view);
            render();
            scrollTop();
            toast("学习数据已导入", "ok");
          }
        });
      } catch (e) {
        toast("导入失败：不是有效的 JSON 文件", "warn");
      }
    };
    reader.onerror = () => toast("读取文件失败，请重试", "warn");
    reader.readAsText(file, "utf-8");
  }

  /* ------------------------------ 业务动作 ------------------------------ */
  function startPracticeAt(qid) {
    if (!QMAP.has(qid)) return;
    state.practice.currentId = qid;
    ui.practiceReport = false;
    saveState();
    setView("practice");
  }

  function continuePractice() {
    const idx = getPracticeIndex();
    const q = QUESTIONS[idx];
    if (!q) return;
    startPracticeAt(q.id);
  }

  function chapterPractice(chapterId) {
    const list = QUESTIONS.filter((q) => String(q.chapter) === String(chapterId));
    if (!list.length) return;
    const target = list.find((q) => !state.practice.answers[q.id]) || list[0];
    startPracticeAt(target.id);
  }

  function startRetrain(ids) {
    const clean = Array.from(new Set((ids || []).filter((id) => QMAP.has(id))));
    if (!clean.length) {
      toast("没有可重练的错题", "info");
      return;
    }
    const firstUnmastered = clean.find((id) => state.wrong[id] && !state.wrong[id].mastered);
    ui.retrain = {
      ids: clean,
      idx: Math.max(0, firstUnmastered ? clean.indexOf(firstUnmastered) : 0),
      answers: {},
      startedAt: Date.now(),
      report: false
    };
    ui.practiceReport = false;
    ui.view = "retrain";
    clearTransient();
    if (modal) closeModal();
    render();
    scrollTop();
  }

  function toggleDraft(key) {
    const s = activeSession();
    if (!s || !s.q || s.record) return;
    const q = s.q;
    if (!q.options.some((o) => o.key === key)) return;
    let sel = draftFor(q.id);
    if (q.type === "single") {
      sel = [key];
    } else {
      sel = sel.includes(key) ? sel.filter((k) => k !== key) : sel.concat(key).sort();
    }
    ui.draft = { qid: q.id, selected: sel };
    render();
  }

  function revealAnswer() {
    requestAnimationFrame(() => {
      const el = $(".answer-reveal");
      if (el && el.scrollIntoView) {
        try {
          el.scrollIntoView({ behavior: "smooth", block: "nearest" });
        } catch (e) {
          /* 忽略 */
        }
      }
    });
  }

  function submitCurrent() {
    const s = activeSession();
    if (!s || !s.q) return;
    if (s.record) return;
    const q = s.q;
    const sel = draftFor(q.id);
    if (!sel.length) {
      toast("请先选择答案", "warn");
      return;
    }
    const correct = sameSet(sel, q.answer);
    const now = Date.now();
    const rec = { selected: sel.slice().sort(), correct: correct, at: now };
    ui.draft = null;

    if (s.mode === "practice") {
      state.practice.answers[q.id] = rec;
      state.practice.currentId = q.id;
      if (!state.practice.startedAt) state.practice.startedAt = now;
      state.practice.updatedAt = now;
      if (!correct) recordWrong(q.id, rec.selected, "practice");
      saveState();
      render();
      revealAnswer();
      toast(correct ? "回答正确" : "回答错误，已自动收入错题本", correct ? "ok" : "warn");
    } else {
      const r = ui.retrain;
      if (!r) return;
      r.answers[q.id] = rec;
      r.idx = s.idx;
      if (correct) {
        markMastered(q.id);
        saveState();
        render();
        revealAnswer();
        toast("回答正确，已标记为已掌握", "ok");
      } else {
        recordWrong(q.id, rec.selected, "retrain");
        saveState();
        render();
        revealAnswer();
        toast("又答错了，错误次数 +1", "warn");
      }
    }
  }

  function goSession(index) {
    const s = activeSession();
    if (!s) return;
    const next = Math.min(Math.max(0, index), s.list.length - 1);
    if (s.mode === "practice") {
      state.practice.currentId = s.list[next].id;
      saveState();
    } else if (ui.retrain) {
      ui.retrain.idx = next;
      ui.retrain.report = false;
    }
    clearTransient();
    render();
    scrollTop();
  }

  function nextSession() {
    const s = activeSession();
    if (!s) return;
    const stats = sessionStats(s);
    if (s.idx < s.list.length - 1) {
      goSession(s.idx + 1);
      return;
    }
    if (s.record) {
      if (stats.allDone) {
        finishSession();
      } else {
        const firstUnanswered = s.list.findIndex((q) => !s.answers[q.id]);
        if (firstUnanswered >= 0) goSession(firstUnanswered);
      }
    }
  }

  function prevSession() {
    const s = activeSession();
    if (!s) return;
    if (s.idx > 0) goSession(s.idx - 1);
  }

  function finishSession() {
    const s = activeSession();
    if (!s) return;
    if (s.mode === "practice") {
      ui.practiceReport = true;
    } else if (ui.retrain) {
      ui.retrain.report = true;
      ui.retrain.idx = 0;
    }
    clearTransient();
    render();
    scrollTop();
  }

  function confirmResetPractice() {
    openConfirm({
      title: "重新开始顺序练习？",
      message: "将清空顺序练习的全部作答记录并回到第 1 题。错题本和模拟考试记录不会受影响。",
      confirmText: "重新开始",
      danger: true,
      onConfirm: () => {
        state.practice = { currentId: null, answers: {}, startedAt: null, updatedAt: null };
        ui.practiceReport = false;
        clearTransient();
        saveState();
        setView("practice");
        toast("顺序练习已重新开始", "ok");
      }
    });
  }

  /* ----- 模拟考试动作 ----- */
  function examSelect(key) {
    const a = state.exam.active;
    if (!a || a.status !== "active") return;
    const list = getExamList(a);
    const q = list[Math.min(Math.max(0, a.currentIdx || 0), list.length - 1)];
    if (!q || !q.options.some((o) => o.key === key)) return;
    const cur = (a.answers[q.id] && a.answers[q.id].selected) || [];
    let sel;
    if (q.type === "single") {
      sel = [key];
    } else {
      sel = cur.includes(key) ? cur.filter((k) => k !== key) : cur.concat(key).sort();
    }
    if (sel.length) a.answers[q.id] = { selected: sel, at: Date.now() };
    else delete a.answers[q.id];
    saveState();
    render();
  }

  function examGo(index) {
    const a = state.exam.active;
    if (!a || a.status !== "active") return;
    const len = getExamList(a).length;
    a.currentIdx = Math.min(Math.max(0, index), len - 1);
    saveState();
    render();
    scrollTop();
  }

  function requestExamSubmit() {
    const a = state.exam.active;
    if (!a || a.status !== "active") return;
    const list = getExamList(a);
    const answered = list.filter((q) => a.answers[q.id] && a.answers[q.id].selected && a.answers[q.id].selected.length).length;
    const unanswered = list.length - answered;
    const msg = unanswered > 0
      ? `还有 <b>${unanswered}</b> 题未作答。未作答的题目不得分，也不会记入错题本；交卷后不能再修改答案。`
      : `全部 <b>${answered}</b> 道题已作答。交卷后将立即出分并生成逐题解析，不能再修改答案。`;
    openConfirm({
      title: "确认交卷？",
      html: msg,
      confirmText: "确认交卷",
      cancelText: "继续作答",
      onConfirm: () => finalizeExam(false)
    });
  }

  /* ----- 错题本动作 ----- */
  function removeWrong(qid) {
    const q = QMAP.get(qid);
    if (!q) return;
    openConfirm({
      title: "移出错题本？",
      message: "移出后，这道题不再出现在错题本和错题重练中；题库中的题目本身不受影响。",
      confirmText: "移出错题本",
      danger: true,
      onConfirm: () => {
        delete state.wrong[qid];
        ui.wrongOpen.delete(qid);
        saveState();
        render();
        toast("已移出错题本", "ok");
      }
    });
  }

  function clearMastered() {
    const count = getWrongEntries().filter((e) => e.mastered).length;
    if (!count) return;
    openConfirm({
      title: "清空已掌握的错题？",
      message: `将把 ${count} 道已掌握的题目移出错题本，未掌握的题目会保留。`,
      confirmText: "清空已掌握",
      danger: true,
      onConfirm: () => {
        Object.keys(state.wrong).forEach((qid) => {
          if (state.wrong[qid] && state.wrong[qid].mastered) delete state.wrong[qid];
        });
        saveState();
        render();
        toast("已清空已掌握的错题", "ok");
      }
    });
  }

  function retrainFiltered() {
    const list = getFilteredWrongEntries();
    if (!list.length) {
      toast("当前列表没有可重练的错题", "info");
      return;
    }
    startRetrain(list.map((e) => e.qid));
  }

  /* ------------------------------ 事件处理 ------------------------------ */
  function handleAction(action, el) {
    const data = el.dataset;
    switch (action) {
      case "nav":
        setView(data.view || "home");
        break;
      case "open-settings":
        openSettings();
        break;
      case "modal-backdrop":
        if (el === el.ownerDocument.querySelector(".modal-backdrop") && el.dataset.action === "modal-backdrop") closeModal();
        break;
      case "modal-cancel":
        if (pendingImport) pendingImport = null;
        closeModal();
        break;
      case "modal-confirm": {
        if (!modal || !modal.onConfirm) {
          closeModal();
          break;
        }
        const cb = modal.onConfirm;
        modal = null;
        renderModal();
        cb();
        break;
      }

      /* 首页 */
      case "continue-practice":
        continuePractice();
        break;
      case "chapter-practice":
        chapterPractice(data.chapter);
        break;
      case "hero-exam":
        setView("exam");
        break;

      /* 顺序练习 / 错题重练 */
      case "q-select":
        toggleDraft(data.key);
        break;
      case "q-submit":
        submitCurrent();
        break;
      case "q-next":
        nextSession();
        break;
      case "q-prev":
        prevSession();
        break;
      case "q-jump":
        goSession(Number(data.index) || 0);
        break;
      case "session-report":
        finishSession();
        break;
      case "practice-back":
        ui.practiceReport = false;
        render();
        scrollTop();
        break;
      case "practice-continue-unfinished": {
        const firstUnanswered = QUESTIONS.findIndex((q) => !state.practice.answers[q.id]);
        if (firstUnanswered >= 0) startPracticeAt(QUESTIONS[firstUnanswered].id);
        break;
      }
      case "practice-retry-wrong": {
        const ids = QUESTIONS.filter((q) => state.practice.answers[q.id] && !state.practice.answers[q.id].correct).map((q) => q.id);
        startRetrain(ids);
        break;
      }
      case "practice-restart":
        confirmResetPractice();
        break;
      case "q-jump-report": {
        const qid = data.qid;
        if (!QMAP.has(qid)) break;
        state.practice.currentId = qid;
        ui.practiceReport = false;
        saveState();
        clearTransient();
        render();
        scrollTop();
        break;
      }
      case "retrain-exit":
        ui.retrain = null;
        ui.practiceReport = false;
        ui.view = "wrong";
        clearTransient();
        rememberView("wrong");
        render();
        scrollTop();
        break;
      case "retrain-again": {
        if (!ui.retrain) break;
        startRetrain(ui.retrain.ids.slice());
        break;
      }
      case "retrain-unmastered": {
        if (!ui.retrain) break;
        const ids = ui.retrain.ids.filter((id) => state.wrong[id] && !state.wrong[id].mastered);
        startRetrain(ids);
        break;
      }

      /* 模拟考试 */
      case "exam-start":
        startExam();
        break;
      case "exam-select":
        examSelect(data.key);
        break;
      case "exam-next":
        if (state.exam.active) examGo((state.exam.active.currentIdx || 0) + 1);
        break;
      case "exam-prev":
        if (state.exam.active) examGo((state.exam.active.currentIdx || 0) - 1);
        break;
      case "exam-jump":
        examGo(Number(data.index) || 0);
        break;
      case "exam-submit-request":
        requestExamSubmit();
        break;
      case "exam-review-filter":
        ui.examFilter = data.filter || "all";
        render();
        break;
      case "exam-back-home":
        setView("home");
        break;

      /* 错题本 */
      case "wrong-filter-chapter":
        ui.wrongFilter.chapter = data.value || "all";
        render();
        break;
      case "wrong-filter-status":
        ui.wrongFilter.status = data.value || "all";
        render();
        break;
      case "wrong-filter-type":
        ui.wrongFilter.type = data.value || "all";
        render();
        break;
      case "wrong-reset-filters":
        ui.wrongFilter = { chapter: "all", status: "all", type: "all", sort: ui.wrongFilter.sort };
        render();
        break;
      case "wrong-toggle-explain": {
        const qid = data.qid;
        if (ui.wrongOpen.has(qid)) ui.wrongOpen.delete(qid);
        else ui.wrongOpen.add(qid);
        render();
        break;
      }
      case "wrong-retrain-one":
        startRetrain([data.qid]);
        break;
      case "wrong-retrain-filtered":
        retrainFiltered();
        break;
      case "wrong-retrain-all": {
        const ids = getWrongEntries().filter((e) => !e.mastered).map((e) => e.qid);
        startRetrain(ids.length ? ids : getWrongEntries().map((e) => e.qid));
        break;
      }
      case "wrong-remove":
        removeWrong(data.qid);
        break;
      case "wrong-clear-mastered":
        clearMastered();
        break;

      /* 题库总览 */
      case "bank-filter-chapter":
        ui.bankChapter = data.value || "all";
        render();
        break;

      /* 设置与数据 */
      case "set-exam-minutes": {
        const m = Number(data.minutes);
        if (MINUTE_OPTIONS.includes(m)) {
          state.settings.examMinutes = m;
          saveState();
          openSettings();
          toast(`模拟考试时长已设为 ${m} 分钟`, "ok");
        }
        break;
      }
      case "export-data":
        exportData();
        break;
      case "trigger-import": {
        const input = $("#import-file");
        if (input) input.click();
        break;
      }
      case "reset-all":
        openConfirm({
          title: "重置全部学习进度？",
          message: "将清空顺序练习记录、错题本、模拟考试记录和当前成绩，且无法撤销。题库文件不会受影响，但建议先导出备份。",
          confirmText: "确认重置",
          danger: true,
          onConfirm: () => {
            const keepMinutes = state.settings.examMinutes;
            state = defaultState();
            state.settings.examMinutes = keepMinutes;
            ui.practiceReport = false;
            ui.retrain = null;
            ui.draft = null;
            ui.examFilter = "all";
            ui.wrongOpen = new Set();
            ui.wrongFilter = { chapter: "all", status: "all", type: "all", sort: "recent" };
            ui.bankChapter = "all";
            saveState();
            setView("home");
            toast("学习进度已重置", "ok");
          }
        });
        break;
      default:
        break;
    }
  }

  function handleKeydown(e) {
    if (e.key === "Escape") {
      if (modal) {
        if (pendingImport) pendingImport = null;
        closeModal();
      }
      return;
    }
    if (modal) return;
    const target = e.target;
    if (target && target.closest && target.closest("input, textarea, select, button, a, summary")) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const view = ui.view;
    const isExamActive = view === "exam" && state.exam.active && state.exam.active.status === "active";
    const isSession = view === "practice" || view === "retrain";
    if (!isExamActive && !isSession) return;
    /* 报告页不响应答题快捷键 */
    if (view === "practice" && ui.practiceReport) return;
    if (view === "retrain" && ui.retrain && ui.retrain.report) return;

    const key = e.key;
    const upper = key.length === 1 ? key.toUpperCase() : "";
    let letter = null;
    if (/^[A-H]$/.test(upper)) letter = upper;
    else if (/^[1-8]$/.test(key)) letter = String.fromCharCode(64 + Number(key));

    if (letter && letter <= "H") {
      if (isExamActive) {
        const list = getExamList(state.exam.active);
        const q = list[Math.min(Math.max(0, state.exam.active.currentIdx || 0), list.length - 1)];
        if (q && q.options.some((o) => o.key === letter)) {
          e.preventDefault();
          examSelect(letter);
        }
      } else if (isSession) {
        const s = activeSession();
        if (s && s.q && !s.record && s.q.options.some((o) => o.key === letter)) {
          e.preventDefault();
          toggleDraft(letter);
        }
      }
      return;
    }

    if (key === "Enter") {
      if (isExamActive) return;
      const s = activeSession();
      if (!s) return;
      e.preventDefault();
      if (!s.record) submitCurrent();
      else nextSession();
      return;
    }
    if (key === "ArrowLeft" || key === "ArrowRight") {
      e.preventDefault();
      const dir = key === "ArrowLeft" ? -1 : 1;
      if (isExamActive) examGo((state.exam.active.currentIdx || 0) + dir);
      else if (isSession) {
        const s = activeSession();
        if (s) goSession(s.idx + dir);
      }
    }
  }

  /* ------------------------------ 初始化 ------------------------------ */
  function restoreView() {
    let saved = null;
    try {
      saved = sessionStorage.getItem(VIEW_KEY);
    } catch (e) {
      saved = null;
    }
    ui.view = VIEWS.includes(saved) ? saved : "home";
    if (ui.view === "exam" && !state.exam.active) ui.view = "home";
    if (ui.view === "practice" && !QUESTIONS.length) ui.view = "home";
  }

  function init() {
    restoreView();
    /* 页面打开时若考试已超时，立即自动交卷 */
    const a = state.exam.active;
    if (a && a.status === "active" && Date.now() >= a.deadline) {
      finalizeExam(true, { noRender: true });
      ui.view = "exam";
      rememberView("exam");
    }
    document.addEventListener("click", (e) => {
      if (e.target && e.target.classList && e.target.classList.contains("modal-backdrop")) {
        if (pendingImport) pendingImport = null;
        closeModal();
        return;
      }
      const el = e.target.closest ? e.target.closest("[data-action]") : null;
      if (!el) return;
      handleAction(el.dataset.action, el);
    });
    document.addEventListener("change", (e) => {
      const t = e.target;
      if (!t) return;
      if (t.id === "wrong-sort") {
        ui.wrongFilter.sort = t.value === "count" ? "count" : "recent";
        render();
      } else if (t.id === "import-file") {
        const file = t.files && t.files[0];
        handleImportFile(file);
        t.value = "";
      }
    });
    document.addEventListener("keydown", handleKeydown);
    render();
    setInterval(tickExamTimer, 500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
