/*
 * Temporary: four made-up example patients to demonstrate the site.
 * To remove them, delete this file, its script tag and the "demo" block in index.html.
 * results: the chips to press under Existing Results. age is a chip label, "over" or "none" (No Result).
 */
window.PREOP_DEMOS = [
  {
    label: "1. Thyroid disease, no TFT",
    title: "58-year-old with hypothyroidism and hypertension, on an ACE inhibitor, having a laparoscopic cholecystectomy. No thyroid function or U&E on file.",
    age: 58, pregnancy: "none", procedure: "Cholecystectomy, Laparoscopic", asa: 2, inDays: 14,
    conditions: ["hypertension", "thyroid"], medicines: ["nephrotoxic"], findings: [],
    results: { fbc: { age: "1 Month", finding: "normal" }, ue: { age: "none" }, ecg: { age: "over" }, tft: { age: "none" } }
  },
  {
    label: "2. Diabetes, kidney disease, VBG",
    title: "72-year-old with diabetes, kidney disease and hypertension having a TURP. A recent VBG and ECG, but an old HbA1c.",
    age: 72, pregnancy: "none", procedure: "Resection of Prostate (TURP)", asa: 3, inDays: 10,
    conditions: ["hypertension", "diabetes", "renal"], medicines: ["nephrotoxic"], findings: [],
    results: { vbg: { age: "1 Week", ue: "baseline", hb: "normal" }, hba1c: { age: "over" }, ecg: { age: "1 Month", finding: "baseline" } }
  },
  {
    label: "3. Healthy, minor surgery",
    title: "34-year-old with no medical problems having a lipoma excised. Pregnancy possible.",
    age: 34, pregnancy: "possible", procedure: "Excision of Lipoma", asa: 1, inDays: 7,
    conditions: [], medicines: [], findings: [], results: {}
  },
  {
    label: "4. Heart failure, COPD, warfarin",
    title: "67-year-old smoker with COPD and heart failure, on warfarin, having a total hip replacement. No echocardiogram on file.",
    age: 67, pregnancy: "none", procedure: "Total Hip Replacement", asa: 3, inDays: 21,
    conditions: ["heart", "hf", "respiratory", "smoker"], medicines: ["warfarin"], findings: ["hfSigns"],
    results: { fbc: { age: "1 Week", finding: "baseline" }, ecg: { age: "1 Month", finding: "new" }, echo: { age: "none" }, lung: { age: "over" } }
  }
];
