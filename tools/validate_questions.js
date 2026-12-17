#!/usr/bin/env node
/*
 * 题库校验脚本：node tools/validate_questions.js
 * 检查字段完整性、ID 唯一性、章节引用、选项与答案是否匹配，并输出统计。
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const dataPath = path.join(__dirname, "..", "data", "questions.js");
const code = fs.readFileSync(dataPath, "utf8");
const sandbox = { window: {} };
vm.createContext(sandbox);
try {
  vm.runInContext(code, sandbox, { filename: dataPath });
} catch (err) {
  console.error("题库文件存在语法错误：", err.message);
  process.exit(1);
}

const bank = sandbox.window.QUIZ_BANK;
if (!bank || !Array.isArray(bank.questions)) {
  console.error("未找到 window.QUIZ_BANK.questions");
  process.exit(1);
}

const errors = [];
const warnings = [];
const chapterIds = new Set((bank.chapters || []).map((c) => c.id));
const ids = new Set();
const stems = new Map();

if (!bank.chapters || !bank.chapters.length) errors.push("chapters 不能为空");

bank.questions.forEach((q, i) => {
  const at = `第 ${i + 1} 题（${q && q.id ? q.id : "无 id"}）`;
  if (!q || typeof q !== "object") {
    errors.push(`${at} 不是对象`);
    return;
  }
  if (!q.id || typeof q.id !== "string") errors.push(`${at} 缺少字符串类型的 id`);
  else if (ids.has(q.id)) errors.push(`${at} id 重复`);
  else ids.add(q.id);

  if (!chapterIds.has(q.chapter)) errors.push(`${at} chapter=${q.chapter} 不在 chapters 中`);
  if (!["single", "multiple"].includes(q.type)) errors.push(`${at} type 必须是 single 或 multiple`);
  if (!["original", "adapted"].includes(q.origin)) errors.push(`${at} origin 必须是 original 或 adapted`);
  if (!q.source || typeof q.source !== "string") errors.push(`${at} 缺少 source`);
  if (!q.stem || typeof q.stem !== "string" || !q.stem.trim()) errors.push(`${at} 缺少题干 stem`);
  if (!q.explanation || typeof q.explanation !== "string" || q.explanation.trim().length < 8)
    errors.push(`${at} 缺少解析 explanation`);

  if (!Array.isArray(q.options) || q.options.length < 2) {
    errors.push(`${at} 至少需要 2 个选项`);
  } else {
    const keys = q.options.map((o) => o.key);
    const keySet = new Set(keys);
    if (keySet.size !== keys.length) errors.push(`${at} 选项 key 有重复`);
    keys.forEach((k) => {
      if (!/^[A-H]$/.test(k)) errors.push(`${at} 选项 key "${k}" 不合法（应为 A-H）`);
    });
    q.options.forEach((o) => {
      if (!o.text || typeof o.text !== "string" || !o.text.trim()) errors.push(`${at} 选项 ${o.key} 文本为空`);
    });

    if (!Array.isArray(q.answer) || q.answer.length === 0) {
      errors.push(`${at} answer 必须是非空数组`);
    } else {
      q.answer.forEach((a) => {
        if (!keySet.has(a)) errors.push(`${at} 答案 ${a} 不在选项 key 中`);
      });
      if (new Set(q.answer).size !== q.answer.length) errors.push(`${at} answer 中有重复项`);
      if (q.type === "single" && q.answer.length !== 1) errors.push(`${at} 单选题答案必须恰好 1 个`);
      if (q.type === "multiple" && q.answer.length < 2)
        warnings.push(`${at} 多选题答案只有 1 个（若原题注明“有一个或多个答案”可正常保留，请确认）`);
      if (q.type === "multiple" && q.answer.length === q.options.length)
        warnings.push(`${at} 多选题答案为全选，请确认是否符合原题`);
    }
  }

  if (q.stem) {
    const normalized = q.stem.replace(/\s+/g, " ").trim();
    if (stems.has(normalized)) warnings.push(`${at} 题干与 ${stems.get(normalized)} 完全相同`);
    else stems.set(normalized, q.id);
  }
});

if (bank.exam) {
  if (!Number.isInteger(bank.exam.count) || bank.exam.count < 1) errors.push("exam.count 必须是正整数");
  if (!Number.isFinite(bank.exam.minutes) || bank.exam.minutes < 1) errors.push("exam.minutes 必须大于 0");
  if (bank.exam.count > bank.questions.length)
    errors.push(`exam.count=${bank.exam.count} 大于题库总数 ${bank.questions.length}`);
}

const byChapter = {};
bank.questions.forEach((q) => {
  byChapter[q.chapter] = byChapter[q.chapter] || { total: 0, single: 0, multiple: 0, original: 0, adapted: 0 };
  const c = byChapter[q.chapter];
  c.total += 1;
  if (q.type === "single") c.single += 1;
  if (q.type === "multiple") c.multiple += 1;
  if (q.origin === "original") c.original += 1;
  if (q.origin === "adapted") c.adapted += 1;
});

console.log(`题库：${bank.meta ? bank.meta.title : "(未命名)"}`);
console.log(`共 ${bank.questions.length} 题`);
(bank.chapters || []).forEach((ch) => {
  const c = byChapter[ch.id] || { total: 0, single: 0, multiple: 0, original: 0, adapted: 0 };
  console.log(
    `  ${ch.code} ${ch.name}：${c.total} 题（单选 ${c.single} / 多选 ${c.multiple}；原题 ${c.original} / 改编 ${c.adapted}）`
  );
});
const totalMultiple = bank.questions.filter((q) => q.type === "multiple").length;
const totalOriginal = bank.questions.filter((q) => q.origin === "original").length;
console.log(`合计：单选 ${bank.questions.length - totalMultiple}，多选 ${totalMultiple}；原题 ${totalOriginal}，改编 ${bank.questions.length - totalOriginal}`);

if (warnings.length) {
  console.log("\n提示：");
  warnings.forEach((w) => console.log("  - " + w));
}
if (errors.length) {
  console.error("\n校验未通过：");
  errors.forEach((e) => console.error("  - " + e));
  process.exit(1);
}
console.log("\n校验通过：字段、选项、答案、章节引用均有效。");
