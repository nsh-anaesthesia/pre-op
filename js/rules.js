/*
 * Guideline rules. No page code here, so this file can be reviewed and tested alone.
 *
 * MAIN_RULES  SASA 2022 leads, with detail from the UCT refresher course chapter (Nejthardt 2020).
 *             Strong recommendation = order. Weak recommendation or SASA indication = consider,
 *             and every "consider" names exactly when to order:
 *               - escalate: order when no result is in date (No Result, too old, or condition changed)
 *               - orderIf:  a clinical condition the page cannot check
 *             Where SASA is silent: BSH 2016 (INR on warfarin), EHRA 2021 (kidney function on a DOAC),
 *             Palace 2017 (TSH in thyroid disease), NICE (urine, pregnancy, sickle cell).
 * NICE_RULES  NICE NG45. Shown beside the main advice only where it differs.
 * escNotes    ESC 2022. Shown beside the main advice only where it differs.
 *
 * Edit a rule here, then run: node tests/rules.test.js and node tests/triggers.js
 */
(function (root) {
  "use strict";

  /* How old a result may be on the day of surgery, in months.
     Default: SASA 2022. HbA1c, echocardiogram and lung function: UCT 2020. */
  var RESULT_MONTHS = { default: 6, hba1c: 3, echo: 12, lung: 12 };

  var TESTS = [
    { key: "fbc", name: "Full Blood Count", hasResult: true },
    { key: "ue", name: "Urea, Creatinine and Electrolytes", hasResult: true },
    { key: "inr", name: "Clotting (INR)", hasResult: true },
    { key: "ecg", name: "ECG", hasResult: true },
    { key: "cxr", name: "Chest X-Ray", hasResult: true },
    { key: "hba1c", name: "HbA1c", hasResult: true },
    { key: "echo", name: "Echocardiogram", hasResult: true },
    { key: "lung", name: "Lung Function Test", hasResult: true },
    { key: "tft", name: "Thyroid Function", hasResult: true },
    { key: "urine", name: "Urine Test", hasResult: false },
    { key: "preg", name: "Pregnancy Test", hasResult: false },
    { key: "sickle", name: "Sickle Cell Test", hasResult: false }
  ];

  var NICE = "NICE NG45", SASA = "SASA 2022", UCT = "UCT 2020", BOTH = "SASA 2022 and UCT 2020";
  var BSH = "BSH 2016", THY = "UCT 2020 and Palace 2017", EHRA = "EHRA 2021";
  var VBG = "Proposed VBG rule, awaiting review";
  var GRADE = { minor: "minor", intermediate: "intermediate", major: "major or complex" };

  /* Each rule gives a level, a reason and a source. Two optional extras make the advice definitive:
     orderIf   the exact condition that turns "consider" into "order", shown to the user.
     escalate  a "consider" that becomes "order" when there is no result in date
               (No Result chosen, the result is too old, or the condition has changed).
     fresh     existing results never cancel it (INR on warfarin is timed to the operation). */
  function make(level) {
    return function (reason, source, extra) {
      var r = { level: level, reason: reason, source: source };
      Object.keys(extra || {}).forEach(function (k) { r[k] = extra[k]; });
      return r;
    };
  }
  var need = make("need"), consider = make("consider"), no = make("no");
  var UNLESS_RECENT = { escalate: true };
  function has(list, key) { return (list || []).indexOf(key) !== -1; }
  function join(a) { a = a.filter(Boolean); return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* Risk factors for acute kidney injury in adults having surgery (NICE NG148, 1.1.13). */
  function akiRisks(p) {
    var r = [];
    if (p.age >= 65) r.push("age 65 or over");
    if (has(p.conditions, "renal")) r.push("kidney disease");
    if (has(p.conditions, "diabetes")) r.push("diabetes");
    if (has(p.conditions, "hf") || has(p.findings, "hfSigns")) r.push("heart failure");
    if (has(p.conditions, "liver")) r.push("liver disease");
    if (has(p.medicines, "nephrotoxic")) r.push("medicines that can harm the kidneys");
    if (p.intraperitoneal) r.push("intraperitoneal surgery");
    return r;
  }

  var MAIN_RULES = {
    fbc: function (p, c) {
      if (p.grade === "major") return need("Advised for every patient having major surgery.", BOTH);
      if (has(p.findings, "anaemia")) return need("Clinical anaemia. SASA lists this as a reason to check haemoglobin. If anaemic, UCT allows 3 to 4 weeks to treat it before surgery.", SASA);
      var why = join([has(p.findings, "bleeding") && "bleeding or a blood disorder",
        c.renal && "kidney disease", c.liver && "liver disease"]);
      if (why) return consider("SASA lists " + why + " as a reason to check haemoglobin.", SASA, UNLESS_RECENT);
      return no("No reason to check haemoglobin was entered for " + GRADE[p.grade] + " surgery.", BOTH);
    },
    ue: function (p, c) {
      if (p.grade === "major" && c.uctRisk) return need("Major surgery with " + c.uctRisk + ".", UCT);
      if (has(p.medicines, "doac")) return need("Takes a DOAC. How long before surgery to stop it depends on kidney function (creatinine clearance).", EHRA);
      if (c.renal) return need("Kidney disease. UCT advises knowing the baseline kidney function, and operating when it is back to baseline.", UCT);
      if (has(p.medicines, "nephrotoxic")) return consider("Takes medicines that can harm the kidneys. SASA advises urea, creatinine and electrolytes in the light of the assessment, and NICE asks that medicines are taken into account.", SASA, UNLESS_RECENT);
      if (p.grade === "major" || c.high || (p.grade === "intermediate" && p.asa === 2)) {
        var risk = akiRisks(p);
        if (risk.length) return consider("Weak recommendation for " + c.label + ". At risk of acute kidney injury: " + join(risk) + ".", UCT, UNLESS_RECENT);
        return consider("Weak recommendation for " + c.label + ". No risk factor for acute kidney injury was entered.", UCT,
          { orderIf: "a risk factor for acute kidney injury applies (NICE NG148), such as expected major blood loss or fluid shifts. Otherwise leave it out" });
      }
      return no("Not advised for " + c.label + ".", UCT);
    },
    inr: function (p, c) {
      if (has(p.medicines, "warfarin")) return need("Takes warfarin. Check the INR the day before surgery, so vitamin K can be given if it is 1.5 or more. Agree the stopping and bridging plan first.", BSH, { fresh: true });
      var why = join([c.liver && "liver disease", has(p.findings, "bleeding") && "bleeding or a blood disorder"]);
      if (why) return consider("Clotting may be affected by " + why + ".", SASA, UNLESS_RECENT);
      if (has(p.medicines, "doac")) return no("Routine clotting tests do not measure the effect of a DOAC. Agree an individual plan for stopping it.", NICE);
      return no("Only when the history or examination suggests a clotting problem.", SASA);
    },
    ecg: function (p, c) {
      if (c.cardiacSigns) return need("Cardiac symptoms or signs.", SASA);
      var sasa = join([(has(p.conditions, "heart") || has(p.conditions, "hf")) && "heart or vascular disease",
        has(p.conditions, "hypertension") && "long-standing hypertension",
        c.diabetes && "poorly controlled diabetes", has(p.conditions, "respiratory") && "chronic respiratory disease"]);
      if (p.grade !== "minor" && c.uctRisk)
        return need(cap(GRADE[p.grade]) + " surgery with " + c.uctRisk + ".", sasa ? BOTH : UCT);
      /* SASA leads: a condition it lists means an ECG is ordered when there is none in date.
         UCT advises against for minor surgery without symptoms, and NICE is shown where it differs. */
      if (sasa) return consider("SASA lists " + sasa + "." + (p.grade === "minor" ? " UCT advises against an ECG for minor surgery without symptoms." : ""), SASA, UNLESS_RECENT);
      if (has(p.findings, "murmur")) return consider("Heart murmur. SASA lists any heart disease as a reason for an ECG.", SASA, UNLESS_RECENT);
      if (p.grade === "major" && p.age > 65) return consider("Over 65 and having major surgery.", BOTH, UNLESS_RECENT);
      return no("No clinical risk factor was entered.", BOTH);
    },
    cxr: function (p, c) {
      if (has(p.findings, "chest")) return need("Chest findings entered. SASA advises having an X-ray available.", SASA);
      if (has(p.findings, "pulmHtn")) return need("Suspected pulmonary hypertension. SASA advises having an X-ray available.", SASA);
      if (c.cardiacSigns || has(p.findings, "wheeze"))
        return consider("Heart or lung symptoms or signs were entered.", UCT, { orderIf: "they are new or getting worse. Otherwise leave it out" });
      if (has(p.conditions, "respiratory") && p.grade !== "minor")
        return consider("Respiratory disease raises the risk of lung complications after surgery.", UCT,
          { orderIf: "the result would change the plan, such as postponing surgery. UCT advises against using it only to predict risk. Otherwise leave it out" });
      return no((has(p.conditions, "smoker") ? "Smoking alone is not a reason for a chest X-ray." : "Not routine.") + " Only for new or unstable heart or lung signs.", BOTH);
    },
    hba1c: function (p, c) {
      if (c.diabetes) return need("Has diabetes. A result from the last 3 months is needed. UCT aims for below 8.5%, though below 10% may be more realistic.", UCT);
      return no("Not needed without diagnosed diabetes.", UCT);
    },
    echo: function (p) {
      if (has(p.findings, "valve")) return need("Suspected moderate or severe valve disease.", UCT);
      if (has(p.findings, "hfSigns")) return consider("Signs or symptoms of heart failure. Do an ECG first and discuss it with an anaesthetist.", BOTH, UNLESS_RECENT);
      if (has(p.findings, "murmur") && has(p.findings, "cardiacSymptoms")) return consider("Heart murmur with cardiac symptoms. Do an ECG first and discuss it with an anaesthetist.", BOTH, UNLESS_RECENT);
      if (has(p.findings, "pulmHtn")) return consider("Suspected pulmonary hypertension. SASA lists echocardiography among tests guided by the assessment. Discuss with an anaesthetist.", SASA, UNLESS_RECENT);
      if (has(p.conditions, "hf") && p.grade === "major") return consider("Known heart failure having major surgery. UCT advises against an echocardiogram only for patients without symptoms having minor or intermediate surgery.", UCT, UNLESS_RECENT);
      return no("Not advised without symptoms or suspected valve disease.", UCT);
    },
    lung: function (p, c) {
      if (has(p.findings, "wheeze")) return need("Active wheeze, or poor exercise tolerance that is not explained.", UCT);
      if (has(p.conditions, "respiratory")) {
        if (c.high && p.grade !== "minor") return consider("ASA " + p.asa + " with respiratory disease having " + GRADE[p.grade] + " surgery. Ask a senior anaesthetist early.", UCT, UNLESS_RECENT);
        return consider("Respiratory disease. UCT finds it reasonable for asthma, COPD with symptoms, or scoliosis with restricted breathing, if not tested in the last 12 months.", UCT, UNLESS_RECENT);
      }
      return no("Only for wheeze, poor exercise tolerance or respiratory disease.", UCT);
    },
    tft: function (p) {
      if (has(p.conditions, "thyroid")) return need("Known thyroid disease. UCT advises clinical and biochemical assessment. Postpone elective surgery until thyroid function is normal: about 2 to 3 months after starting treatment for an underactive thyroid, and 3 to 8 weeks for an overactive one.", THY);
      return no("Not needed without thyroid disease, unless symptoms or signs suggest it.", THY);
    },
    urine: function (p) {
      if (has(p.findings, "uti")) return need("Suspected urinary infection that would change the decision to operate. Send a midstream sample for microscopy and culture, not a dipstick.", NICE);
      return no("Dipstick is not routine. Culture only if an infection would change the decision to operate.", NICE);
    },
    preg: function (p) {
      if (p.pregnancy === "possible") return consider("Ask about pregnancy on the day of surgery and record the answer.", NICE,
        { orderIf: "there is any doubt that she could be pregnant. Test with her consent" });
      return no("Pregnancy entered as not possible.", NICE);
    },
    sickle: function () { return no("Not routine. Ask about personal and family history. If sickle cell disease is known, contact the team that manages it.", NICE); }
  };

  /* NICE NG45, Tables 1 to 3 and section 1. */
  var NICE_RULES = {
    fbc: function (p, c) {
      if (p.grade === "major") return need("Major or complex surgery.");
      if (p.grade === "intermediate" && c.high && (c.cardio || c.renal)) return consider("Only for symptoms not investigated recently.");
      return no();
    },
    ue: function (p, c) {
      if ((p.grade === "major" && p.asa >= 2) || (p.grade === "intermediate" && c.high)) return need(c.label + ".");
      var asks = p.grade === "major" || (p.grade === "intermediate" && p.asa === 2) || (p.grade === "minor" && c.high);
      var risk = akiRisks(p);
      if (asks && risk.length) return consider("At risk of acute kidney injury: " + join(risk) + ".");
      return no(asks ? "No risk factor for acute kidney injury entered." : "");
    },
    inr: function (p, c) {
      if (has(p.medicines, "warfarin")) return consider("If clotting must be checked, use a point-of-care test.");
      if (c.liver && c.high && p.grade !== "minor") return consider("Chronic liver disease.");
      return no();
    },
    ecg: function (p, c) {
      if (NICE_RULES.echo(p).level !== "no") return need("Before an echocardiogram.");
      if ((p.grade === "major" && p.asa >= 2) || (p.grade === "intermediate" && c.high)) return need(c.label + ".");
      if (p.grade === "major" && p.age > 65) return consider("Over 65, if none in the last 12 months.");
      if (p.grade === "intermediate" && p.asa === 2 && c.uctRisk) return consider("ASA 2 with " + c.uctRisk + ".");
      if (p.grade === "minor" && c.high) return consider("If none in the last 12 months.");
      return no();
    },
    cxr: function () { return no(); },
    hba1c: function (p, c) { return c.diabetes ? need("If none in the last 3 months.") : no(); },
    echo: function (p) {
      if (has(p.findings, "hfSigns") || (has(p.findings, "murmur") && has(p.findings, "cardiacSymptoms"))) return consider("After an ECG, discussed with an anaesthetist.");
      return no();
    },
    lung: function (p, c) {
      if (has(p.conditions, "respiratory") && c.high && p.grade !== "minor") return consider("Ask a senior anaesthetist first.");
      return no();
    }
  };

  /* ESC 2022 (non-cardiac surgery). Shown beside the main advice only where it differs.
     ESC grades surgery by cardiac risk, not by NICE grade, so the wording says so. */
  var ESC = "ESC 2022";
  function escNotes(key, item, p, c) {
    var open = item.status === "need" || item.status === "consider";
    var risk = p.age >= 65 || c.cardio || c.renal || c.diabetes || has(p.conditions, "smoker") || has(p.conditions, "obesity");
    if (key === "ecg" && p.grade !== "minor" && risk && item.status !== "need" && item.status !== "done" && item.status !== "review")
      return "Advises an ECG before intermediate- or high-risk surgery for people aged 65 or over, or with cardiovascular disease or risk factors. ESC sets surgical risk by procedure type, not by NICE grade.";
    if (key === "echo" && open && (has(p.findings, "hfSigns") || has(p.findings, "cardiacSymptoms")))
      return "For new breathlessness or swelling, advises an ECG and NT-proBNP first, and an echocardiogram if NT-proBNP is raised.";
    return "";
  }

  function addMonths(date, n) {
    var d = new Date(date.getFullYear(), date.getMonth() + n, 1);
    var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(date.getDate(), last));
    return d;
  }
  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function dayOnly(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function monthsFor(key) { return RESULT_MONTHS[key] || RESULT_MONTHS.default; }
  function monthsText(n) { return n === 12 ? "12 months" : n + " months"; }

  /* A result is { none: true } when no result is available, or { date } or { inDate: true or false },
     plus its findings. Returns "none", "current", "old", or "" when nothing was entered. */
  function ageOf(result, key, day) {
    if (!result) return "";
    if (result.none) return "none";
    if (typeof result.inDate === "boolean") return result.inDate ? "current" : "old";
    var taken = parseDate(result.date);
    if (!taken || taken > day) return "";
    return addMonths(taken, monthsFor(key)) >= day ? "current" : "old";
  }

  function applyResult(key, base, result, changed, day, hasRow) {
    var out = { level: base.level, status: base.level, reason: base.reason, source: base.source, orderIf: base.orderIf || "", fresh: !!base.fresh };
    if (base.level === "no") return out;
    var months = monthsText(monthsFor(key)), age = ageOf(result, key, day);
    if (base.fresh) return out;
    if (!age) {
      if (base.escalate) out.orderIf = "there is no result from the last " + months + ", or the patient's condition has changed. Otherwise no repeat is needed";
      else if (base.level === "need" && hasRow) out.skipIf = "Not needed if a result from the last " + months + " is normal and the patient's condition has not changed.";
      return out;
    }
    if (age === "current" && !changed && !result.finding) return out;
    var isNew = result.finding === "new", src = monthsFor(key) === 6 ? SASA : UCT;
    if (age === "none" || age === "old" || changed) {
      var why = age === "none" ? "No result is available" : changed ? "The patient's condition has changed since the last result"
        : "The last result is more than " + months + " old";
      if (base.level === "consider" && base.escalate) {
        out.status = "need"; out.orderIf = "";
        out.reason = base.reason + " " + why + ", so order it.";
      } else out.reason = base.reason + " " + why + ".";
      if (isNew && age !== "none") out.reason += " That result was newly abnormal, so review it too.";
      out.stale = age === "old" && !changed;
      out.missing = age === "none";
    } else if (isNew) {
      out.status = "review"; out.orderIf = "";
      out.reason = "Newly abnormal. Review before surgery, and repeat only if it would change management.";
      out.source = "App safety check";
    } else {
      out.status = "done"; out.orderIf = "";
      out.reason = (result.finding === "baseline" ? "Abnormal, but at the patient's known baseline," : "Normal") + " and within " + months + ".";
      out.source = src;
    }
    return out;
  }

  /* VBG: gives urea, creatinine, electrolytes and haemoglobin, but no platelet count.
     These rules are a proposal. They do not come from SASA, UCT or NICE. */
  function applyVbg(items, vbg, p, c, day) {
    var open = function (i) { return i.status === "need" || i.status === "consider"; };
    var usable = ageOf(vbg, "vbg", day) === "current" && !p.changed;
    var ue = items.ue, fbc = items.fbc;
    if (!usable) {
      if (open(ue)) ue.hint = "A VBG could cover this.";
      if (open(fbc)) fbc.hint = "A VBG gives haemoglobin, but not platelets.";
      return false;
    }
    var helped = false;
    if (open(ue) && vbg.ue === "new") {
      ue.status = "need"; ue.reason = "Newly abnormal on VBG. Send a formal sample to confirm."; ue.source = VBG;
    } else if (open(ue) && vbg.ue) {
      ue.status = "done"; ue.source = VBG; helped = true;
      ue.reason = "Covered by the VBG, which was " + (vbg.ue === "normal" ? "normal." : "at the patient's known baseline.");
    }
    if (vbg.hb === "low" && (open(fbc) || fbc.status === "no")) {
      fbc.status = "need"; fbc.reason = "Low haemoglobin on VBG. Send a full blood count to investigate."; fbc.source = VBG;
    } else if (vbg.hb === "normal" && open(fbc)) {
      var why = join([has(p.findings, "bleeding") && "bleeding or a blood disorder", c.liver && "liver disease"]);
      if (why) fbc.reason += " The VBG has no platelet count, which matters here because of " + why + ".";
      else if (p.grade === "major") {
        fbc.status = "consider"; fbc.source = VBG;
        fbc.reason = "Haemoglobin is normal on VBG, which gives no platelet count.";
        fbc.orderIf = "platelets matter, such as for a planned spinal or epidural, or expected major blood loss. Otherwise leave it out";
      } else {
        fbc.status = "done"; fbc.source = VBG; helped = true;
        fbc.reason = "Haemoglobin is normal on VBG, and no reason to check platelets was entered.";
      }
    }
    return helped;
  }

  function missing(p) {
    var m = [];
    if (typeof p.age !== "number" || isNaN(p.age)) m.push("Age");
    if (!p.pregnancy) m.push("Pregnancy");
    if (!p.urgency) m.push("Urgency");
    if (!p.grade) m.push("Surgery Grade");
    if (!p.asa) m.push("ASA Class");
    return m;
  }

  function outOfScope(p) {
    if (typeof p.age === "number" && p.age < 18) return "This guide covers adults aged 18 and over.";
    if (p.pregnancy === "pregnant") return "This guide does not cover pregnant patients.";
    if (p.urgency === "emergency") return "This guide covers elective surgery only. Do not delay emergency surgery to use it.";
    return "";
  }

  /* day: the day of surgery, because results must be in date then. */
  function assess(p, day) {
    day = dayOnly(day || new Date());
    var scope = outOfScope(p);
    if (scope) return { state: "scope", message: scope };
    var m = missing(p);
    if (m.length) return { state: "incomplete", missing: m };

    var c = {
      high: p.asa >= 3,
      cardio: has(p.conditions, "hypertension") || has(p.conditions, "heart") || has(p.conditions, "hf"),
      renal: has(p.conditions, "renal"), diabetes: has(p.conditions, "diabetes"), liver: has(p.conditions, "liver"),
      cardiacSigns: has(p.findings, "cardiacSymptoms") || has(p.findings, "hfSigns") || has(p.findings, "valve") || has(p.findings, "pulmHtn"),
      label: "ASA " + p.asa + " having " + GRADE[p.grade] + " surgery"
    };
    c.uctRisk = join([c.cardio && "cardiovascular disease", c.renal && "kidney disease", c.diabetes && "diabetes"]);

    var results = p.results || {}, items = {};
    TESTS.forEach(function (t) {
      var i = applyResult(t.key, MAIN_RULES[t.key](p, c), results[t.key], p.changed, day, t.hasResult);
      var n = NICE_RULES[t.key] ? NICE_RULES[t.key](p, c) : null;
      i.key = t.key; i.name = t.name; i.nice = n && { level: n.level, reason: n.reason || "" };
      i.wanted = i.level !== "no" && !i.fresh;
      items[t.key] = i;
    });
    var e = items.ecg;
    if (e.stale && e.nice.level === "consider" && p.grade !== "intermediate") e.reason += " UCT and NICE accept an ECG from the last 12 months here.";
    var vbgHelped = applyVbg(items, results.vbg, p, c, day);
    ["ue", "fbc"].forEach(function (k) {
      var i = items[k];
      if (i.source === VBG && i.status !== "consider") { i.orderIf = ""; i.skipIf = ""; i.missing = false; }
      if (i.source === VBG) i.skipIf = "";
    });
    TESTS.forEach(function (t) {
      var i = items[t.key];
      i.differs = !!i.nice && i.nice.level !== i.status && i.status !== "done" && i.status !== "review" && i.source !== VBG;
      var esc = escNotes(t.key, i, p, c);
      i.others = esc ? [{ source: ESC, text: esc }] : [];
    });
    return {
      state: "ready", vbgHelped: vbgHelped, vbgUseful: items.ue.wanted || items.fbc.wanted,
      advice: [
        has(p.conditions, "smoker") && { title: "Stop Smoking", source: "WHO 2020",
          text: "Advise stopping now and offer support. Stopping 4 weeks or more before surgery lowers the risk of complications." },
        (has(p.conditions, "heart") || has(p.conditions, "hf")) && { title: "When to Postpone Elective Surgery", source: UCT,
          text: "Postpone and discuss with anaesthetics for: unstable angina; within 6 weeks of a heart attack, angioplasty, bare metal stent or bypass graft; within 6 months of a drug-eluting stent; decompensated heart failure; symptomatic arrhythmia or heart rate over 100 in AF; severe aortic stenosis or symptomatic mitral stenosis; within 3 months of a stroke or TIA." },
        has(p.conditions, "obesity") && { title: "Obesity", source: UCT,
          text: "If BMI is over 40, the patient is not suitable for day case surgery, and obstructive sleep apnoea should be excluded." }
      ].filter(Boolean),
      asaMismatch: p.asa === 1 && (p.conditions || []).length > 0,
      items: TESTS.map(function (t) { return items[t.key]; })
    };
  }

  /* Money not spent: tests in the usual set that are not needed, or need no repeat. */
  function costAvoided(items, usual, prices) {
    var avoided = items.filter(function (i) { return has(usual, i.key) && (i.status === "no" || i.status === "done"); });
    var known = function (i) { return typeof prices[i.key] === "number"; };
    var priced = avoided.filter(known);
    return {
      avoided: avoided, unpriced: avoided.filter(function (i) { return !known(i); }),
      total: priced.reduce(function (s, i) { return s + prices[i.key]; }, 0), pricedCount: priced.length
    };
  }

  var api = { TESTS: TESTS, assess: assess, costAvoided: costAvoided, monthsFor: monthsFor, parseDate: parseDate };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.PreopRules = api;
})(this);
