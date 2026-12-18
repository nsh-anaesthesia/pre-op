/* Run with: node tests/rules.test.js */
"use strict";
const assert = require("assert"), R = require("../js/rules.js");
const day = new Date(2026, 11, 18);
const base = { age: 40, pregnancy: "none", urgency: "elective", grade: "minor", asa: 1, conditions: [], medicines: [], findings: [], results: {} };
const run = (o) => { const a = R.assess({ ...base, ...o }, day); const m = { state: a.state, a }; (a.items || []).forEach(i => m[i.key] = i); return m; };
let n = 0; const is = (got, want, msg) => { n++; assert.strictEqual(got, want, msg); };
const W = { n: "no", y: "need", c: "consider" };

/* NICE NG45 Tables 1 to 3, ASA 1 to 4. n = not routinely, y = offer, c = consider when the condition is met. */
const NICE = {
  minor:        { fbc: "nnnn", inr: "nnnn", ue: "nncc", ecg: "nncc", lung: "nnnn" },
  intermediate: { fbc: "nncc", inr: "nncc", ue: "ncyy", ecg: "ncyy", lung: "nncc" },
  major:        { fbc: "yyyy", inr: "nncc", ue: "cyyy", ecg: "cyyy", lung: "nncc" }
};
const sick = { age: 70, conditions: ["heart", "renal", "liver", "diabetes", "respiratory"] };
for (const g in NICE) for (const k in NICE[g]) for (let asa = 1; asa <= 4; asa++) {
  const cell = NICE[g][k][asa - 1], id = `NICE ${g} ${k} ASA ${asa}`;
  is(run({ grade: g, asa, ...sick })[k].nice.level, W[cell], id);
  is(run({ grade: g, asa })[k].nice.level, cell === "y" ? "need" : g === "minor" && k === "ecg" && asa > 2 ? "consider" : "no", id + ", no condition");
}

/* UCT 2020 table. ASA 1 to 4 without, then ASA 2 with, cardiovascular disease, kidney disease or diabetes. */
const UCT = {
  minor:        { fbc: "nnnn", ue: "nncc", ecg: "nnnn" },
  intermediate: { fbc: "nnnn", ue: "nccc", ecg: "nnnn" },
  major:        { fbc: "yyyy", ue: "cccc", ecg: "nnnn" }
};
for (const g in UCT) for (const k in UCT[g]) for (let asa = 1; asa <= 4; asa++) is(run({ grade: g, asa })[k].status, W[UCT[g][k][asa - 1]], `UCT ${g} ${k} ASA ${asa}`);
for (const c of ["hypertension", "heart", "hf", "renal", "diabetes"]) {
  is(run({ grade: "intermediate", asa: 2, conditions: [c] }).ecg.status, "need", c);
  for (const k of ["fbc", "ue", "ecg"]) is(run({ grade: "major", asa: 2, conditions: [c] })[k].status, "need", c + k);
}
is(run({ grade: "major", age: 65 }).ecg.status, "no"); is(run({ grade: "major", age: 66 }).ecg.status, "consider"); is(run({ age: 80 }).ecg.status, "no");
// SASA lists
for (const c of ["hypertension", "heart", "diabetes", "respiratory"]) { const r = run({ asa: 2, conditions: [c] }).ecg; is(r.status, "consider"); is(r.differs, true); is(/UCT advises against/.test(r.reason), true); }
for (const f of ["cardiacSymptoms", "hfSigns", "valve"]) is(run({ findings: [f] }).ecg.status, "need");
is(run({ findings: ["anaemia"] }).fbc.status, "need"); is(run({ findings: ["bleeding"] }).fbc.status, "consider");
is(run({ findings: ["chest"] }).cxr.status, "need"); is(run({ findings: ["chest"] }).cxr.differs, true);
is(run({ findings: ["cardiacSymptoms"] }).cxr.status, "consider"); is(run({ grade: "major", asa: 4 }).cxr.status, "no");
// Smoking: no X-ray by itself, ASA 1 queried, advice to stop
let s = run({ conditions: ["smoker"] });
is(s.cxr.status, "no"); is(/Smoking alone/.test(s.cxr.reason), true); is(s.a.asaMismatch, true); is(s.a.advice.length, 1); is(run({}).a.advice.length, 0);
is(run({ asa: 2, conditions: ["smoker"], findings: ["chest"] }).cxr.status, "need");
for (const k of ["fbc", "ue", "inr", "ecg", "lung"]) for (const grade of ["minor", "intermediate", "major"]) is(run({ asa: 2, grade, conditions: ["smoker"] })[k].status, run({ asa: 2, grade })[k].status, "smoking alone adds no test");
// UCT echo, lung, thyroid, HbA1c
is(run({ findings: ["murmur"] }).echo.status, "no"); is(run({ findings: ["valve"] }).echo.status, "need"); is(run({ findings: ["hfSigns"] }).echo.status, "consider");
is(run({ findings: ["wheeze"] }).lung.status, "need"); is(run({ asa: 2, conditions: ["respiratory"] }).lung.status, "consider");
is(run({ asa: 2, conditions: ["thyroid"] }).tft.status, "need"); is(run({ asa: 2, conditions: ["diabetes"] }).hba1c.status, "need");
is(run({ medicines: ["warfarin"] }).inr.status, "need"); is(run({ medicines: ["doac"] }).inr.status, "no"); is(run({ asa: 2, conditions: ["liver"] }).inr.status, "consider");
is(run({ findings: ["uti"] }).urine.status, "need"); is(run({ pregnancy: "possible" }).preg.status, "consider");
// NICE is labelled only where it differs
is(run({ grade: "major", asa: 2 }).fbc.differs, false); is(run({ grade: "major", asa: 3 }).ue.differs, true); is(run({}).tft.differs, false);
// Result age, on the day of surgery
const res = (k, r, o) => run({ grade: "major", asa: 2, conditions: ["diabetes", "respiratory"], findings: ["valve"], results: { [k]: r }, ...o })[k];
for (const [k, ok, old] of [["fbc", "2026-06-18", "2026-06-17"], ["ecg", "2026-06-18", "2026-06-17"], ["hba1c", "2026-09-18", "2026-09-17"], ["echo", "2025-12-18", "2025-12-17"], ["lung", "2025-12-18", "2025-12-17"]]) {
  is(res(k, { date: ok, finding: "normal" }).status, "done", k); is(["need", "consider"].includes(res(k, { date: old, finding: "normal" }).status), true, k);
  is(res(k, { inDate: true, finding: "baseline" }).status, "done"); is(res(k, { inDate: false }).status, "need", k + " old");
  is(res(k, { inDate: true, finding: "new" }).status, "review"); is(res(k, { inDate: true, finding: "normal" }, { changed: true }).status, "need", k + " changed");
}
is(/UCT and NICE accept an ECG from the last 12 months/.test(run({ grade: "major", age: 70, results: { ecg: { inDate: false } } }).ecg.reason), true);
// VBG
const v = (vbg, o) => run({ grade: "major", results: { vbg: { inDate: true, ue: "normal", hb: "normal", ...vbg } }, ...o });
is(v().ue.status, "done"); is(v().fbc.status, "consider"); is(v().a.vbgHelped, true);
is(v({ ue: "baseline" }).ue.status, "done"); is(v({ ue: "new" }).ue.status, "need"); is(v({ hb: "low" }).fbc.status, "need");
is(v({}, { findings: ["bleeding"] }).fbc.status, "need"); is(/platelet/.test(v({}, { asa: 2, conditions: ["liver"] }).fbc.reason), true);
is(v({}, { grade: "minor", findings: ["anaemia"] }).fbc.status, "done"); is(v({}, { grade: "minor", findings: ["bleeding"] }).fbc.status, "consider");
is(v({ hb: "low" }, { grade: "intermediate", asa: 2 }).fbc.status, "need", "low Hb is never hidden");
is(v({ inDate: false }).ue.status, "consider"); is(v({}, { changed: true }).ue.status, "consider"); is(!!run({ grade: "major" }).ue.hint, true);
is(run({ grade: "major", results: { vbg: { inDate: true, ue: "normal", hb: "normal" }, fbc: { inDate: true, finding: "normal" } } }).fbc.status, "done");
// Definitive advice: every "consider" says exactly when to order
for (const o of [{ asa: 2, conditions: ["liver"] }, { grade: "major" }, { asa: 2, conditions: ["hypertension"] }, { findings: ["wheeze"] },
  { pregnancy: "possible" }, { asa: 2, conditions: ["respiratory"] }, { findings: ["hfSigns"] }, { grade: "major", age: 70 }])
  for (const i of run(o).a.items) if (i.status === "consider") is(i.orderIf.length > 0, true, "orderIf " + i.key + " " + JSON.stringify(o));
// No result available: tests that depend on a recent result move to "order"
const thy = (r) => run({ asa: 2, conditions: ["thyroid"], results: { tft: r } }).tft;
is(thy({ none: true }).status, "need"); is(thy({ none: true }).missing, true); is(/No result is available/.test(thy({ none: true }).reason), true);
is(thy({ inDate: true, finding: "normal" }).status, "done"); is(thy({ inDate: false }).status, "need"); is(/Not needed if/.test(thy(undefined).skipIf), true);
const liv = (r, o) => run({ asa: 2, conditions: ["liver"], results: r, ...o });
is(liv({}).fbc.status, "consider"); is(liv({ fbc: { none: true } }).fbc.status, "need"); is(liv({ fbc: { inDate: false } }).fbc.status, "need");
is(liv({ fbc: { inDate: true, finding: "normal" } }).fbc.status, "done"); is(liv({ fbc: { inDate: true, finding: "normal" } }, { changed: true }).fbc.status, "need");
is(liv({ inr: { none: true } }).inr.status, "need"); is(liv({ ue: { none: true } }, { grade: "major" }).ue.status, "need", "major with liver disease is at AKI risk");
is(run({ grade: "major", results: { ue: { none: true } } }).ue.status, "consider", "no AKI risk: stays consider");
is(run({ grade: "major", age: 70, results: { ecg: { none: true } } }).ecg.status, "need");
is(run({ grade: "major", age: 70, results: { ecg: { none: true } } }).ecg.differs, true, "NICE consider shown");
is(run({ asa: 2, conditions: ["hypertension"], results: { ecg: { none: true } } }).ecg.status, "need", "SASA leads: listed condition, no ECG on file");
is(run({ asa: 2, conditions: ["hypertension"], results: { ecg: { none: true } } }).ecg.differs, true, "NICE difference still shown");
// ESC shown only where it differs
is(run({ grade: "intermediate", asa: 2, age: 70 }).ecg.others.length, 1, "ESC: ECG for 65+ before intermediate surgery");
is(run({ grade: "intermediate", asa: 2, conditions: ["hypertension"] }).ecg.others.length, 0, "ECG already ordered");
is(run({ findings: ["hfSigns"] }).echo.others[0].source, "ESC 2022"); is(run({}).echo.others.length, 0);
is(run({ asa: 3, conditions: ["hypertension"], results: { ecg: { none: true } } }).ecg.status, "need", "minor ASA 3: NICE 12 months");
is(run({ findings: ["hfSigns"], results: { echo: { none: true } } }).echo.status, "need");
is(run({ findings: ["cardiacSymptoms"], results: { cxr: { none: true } } }).cxr.status, "consider", "CXR needs new or worse signs");
is(run({ asa: 2, conditions: ["renal"] }).ue.status, "need", "UCT: know baseline kidney function"); is(run({ asa: 2, medicines: ["nephrotoxic"], results: { ue: { none: true } } }).ue.status, "need");
is(run({ medicines: ["warfarin"], results: { inr: { inDate: true, finding: "normal" } } }).inr.status, "need", "warfarin INR is timed to surgery");
is(run({ asa: 2, conditions: ["diabetes"], results: { hba1c: { none: true } } }).hba1c.status, "need");
is(v({}, { results: { ue: { none: true }, vbg: { inDate: true, ue: "normal", hb: "normal" } } }).ue.status, "done", "VBG covers missing U&E");
// Gaps found by the review of every condition, medicine and finding
is(run({ medicines: ["doac"] }).ue.status, "need", "DOAC: kidney function sets the stopping time");
is(run({ medicines: ["doac"], results: { ue: { inDate: true, finding: "normal" } } }).ue.status, "done");
for (const k of ["cxr", "ecg"]) is(run({ asa: 3, findings: ["pulmHtn"] })[k].status, "need", "pulmonary hypertension " + k);
is(run({ asa: 3, findings: ["pulmHtn"], results: { echo: { none: true } } }).echo.status, "need");
is(run({ asa: 3, grade: "major", conditions: ["hf"], results: { echo: { none: true } } }).echo.status, "need", "known HF, major, no echo on file");
is(run({ asa: 3, grade: "intermediate", conditions: ["hf"], results: { echo: { none: true } } }).echo.status, "no", "UCT: no echo without symptoms for intermediate surgery");
is(run({ asa: 3, grade: "major", conditions: ["hf"], results: { echo: { inDate: true, finding: "baseline" } } }).echo.status, "done");
is(run({ asa: 3, conditions: ["hf"] }).echo.status, "no", "known HF, minor surgery");
is(run({ asa: 3, grade: "minor", findings: ["hfSigns"] }).ue.status, "consider", "HF signs count as an AKI risk");
// UCT 2020 chapter details
is(run({ asa: 2, conditions: ["respiratory"], results: { lung: { none: true } } }).lung.status, "need", "UCT: reasonable if not tested in 12 months");
is(run({ asa: 2, grade: "intermediate", conditions: ["respiratory"] }).cxr.status, "consider"); is(run({ asa: 2, conditions: ["respiratory"] }).cxr.status, "no");
is(run({ asa: 2, conditions: ["heart"] }).a.advice[0].title, "When to Postpone Elective Surgery"); is(run({ asa: 2, conditions: ["obesity"] }).a.advice.length, 1);
// Scope and completeness
is(run({ age: 17 }).state, "scope"); is(run({ age: 18 }).state, "ready"); is(run({ pregnancy: "pregnant" }).state, "scope"); is(run({ urgency: "emergency" }).state, "scope");
is(run({ asa: 0 }).state, "incomplete"); is(run({ age: undefined }).state, "incomplete"); is(run({ conditions: ["obesity"] }).a.asaMismatch, true);
// Cost
const c = R.costAvoided(run({ grade: "major" }).a.items, ["fbc", "ue", "inr", "ecg", "cxr"], { fbc: 1, ue: 10, inr: 100, ecg: null, cxr: 1000 });
is(c.total, 1100); is(c.unpriced.length, 1);
console.log(n + " checks passed");
