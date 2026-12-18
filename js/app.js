/* Page behaviour. Clinical rules live in rules.js. */
(function () {
  "use strict";
  var R = window.PreopRules, PROCS = window.PREOP_PROCEDURES, KEY = "preop-test-prices-v1";
  var $ = function (id) { return document.getElementById(id); };

  function h(tag, props) {
    var e = document.createElement(tag), kids = [].slice.call(arguments, 2);
    Object.keys(props || {}).forEach(function (k) {
      if (k in e) e[k] = props[k]; else e.setAttribute(k, props[k]);
    });
    kids.forEach(function (c) { if (c) e.append(c); });
    return e;
  }

  var GRADES = {
    minor: ["Minor", "Skin lesion excision, breast abscess drainage"],
    intermediate: ["Intermediate", "Inguinal hernia, varicose veins, tonsillectomy, knee arthroscopy"],
    major: ["Major or Complex", "Hysterectomy, TURP, thyroidectomy, joint replacement"]
  };
  var ASAS = {
    1: ["ASA 1", "Healthy"], 2: ["ASA 2", "Mild systemic disease"],
    3: ["ASA 3", "Severe systemic disease"], 4: ["ASA 4", "Severe disease that is a constant threat to life"]
  };
  var CHECKS = {
    conditions: [
      ["hypertension", "Hypertension"],
      ["heart", "Other cardiovascular disease", "Ischaemic, valve, rhythm, stroke or vascular"],
      ["hf", "Heart failure"], ["diabetes", "Diabetes"],
      ["renal", "Kidney disease", "Including eGFR below 60"], ["liver", "Chronic liver disease"],
      ["respiratory", "Respiratory disease"], ["thyroid", "Thyroid disease"], ["obesity", "Obesity", "BMI 30 or more"], ["smoker", "Current smoker"]],
    medicines: [
      ["warfarin", "Warfarin"], ["doac", "DOAC", "Such as rivaroxaban, apixaban or dabigatran"],
      ["nephrotoxic", "Medicines that can harm the kidneys", "NSAID, ACE inhibitor, ARB, diuretic or aminoglycoside"]],
    findings: [
      ["cardiacSymptoms", "Cardiac symptoms", "Breathlessness, chest pain, blackouts or near-blackouts"],
      ["murmur", "Heart murmur"], ["valve", "Suspected moderate or severe valve disease"], ["hfSigns", "Signs or symptoms of heart failure"],
      ["wheeze", "Active wheeze", "Or poor exercise tolerance that is not explained"],
      ["anaemia", "Clinical anaemia"], ["bleeding", "Bleeding or blood disorder"],
      ["chest", "Chest findings", "Lung signs with reduced function, coughing blood or recent chest injury"],
      ["pulmHtn", "Suspected pulmonary hypertension"],
      ["uti", "Suspected urinary infection", "If it would change the decision to operate"]]
  };

  var proc = null;

  /* Build the form */
  document.querySelectorAll("[data-radio]").forEach(function (box) {
    box.dataset.options.split("|").forEach(function (o) {
      var p = o.split(":");
      box.append(h("label", {}, h("input", { type: "radio", name: box.dataset.radio, value: p[0] }), h("span", {}, p[1])));
    });
  });
  function cards(id, name, map) {
    Object.keys(map).forEach(function (k) {
      $(id).append(h("label", {}, h("input", { type: "radio", name: name, value: k }), h("span", {}, h("b", {}, map[k][0]), map[k][1])));
    });
  }
  cards("grades", "grade", GRADES); cards("asas", "asa", ASAS);
  Object.keys(CHECKS).forEach(function (g) {
    CHECKS[g].forEach(function (c) {
      $(g).append(h("label", { className: "check" }, h("input", { type: "checkbox", name: g, value: c[0] }),
        h("span", {}, c[1], c[2] && h("small", {}, c[2]))));
    });
  });
  /* Existing results: one tap for age, one for the finding */
  var AGES = {
    3: ["1 Month", "6 Weeks", "3 Months"],
    6: ["1 Week", "1 Month", "6 Months"],
    12: ["1 Month", "6 Months", "1 Year"]
  };
  var OVER = { 3: "Over 3 Months", 6: "Over 6 Months", 12: "Over 1 Year" };
  var FINDINGS = [["normal", "Normal"], ["baseline", "Known Abnormal"], ["new", "New Abnormal"]];
  var resultTests = [{ key: "vbg", name: "Venous Blood Gas (VBG)", note: "Covers U&E and Hb, not platelets",
    groups: [["ue", "U&E", FINDINGS], ["hb", "Hb", [["normal", "Normal"], ["low", "Low"]]]] }]
    .concat(R.TESTS.filter(function (t) { return t.hasResult; }).map(function (t) {
      return { key: t.key, name: t.name, groups: [["finding", "Finding", t.key === "hba1c" ? [["normal", "At Target"]].concat(FINDINGS.slice(1)) : FINDINGS]] };
    }));
  var picked = {};

  function chipRow(t, field, label, options) {
    var row = h("div", { className: "chips", role: "group", "aria-label": t.name + ", " + label }, h("span", {}, label));
    options.forEach(function (o) {
      var b = h("button", { type: "button", className: "chip" + (o[2] ? " late" : ""), "aria-pressed": "false" }, o[1]);
      b.dataset.value = o[0];
      b.addEventListener("click", function () {
        var r = picked[t.key];
        r[field] = r[field] === o[0] ? "" : o[0];
        if (field === "age" && r.age !== "date") $("d-" + t.key).value = "";
        update();
        if (field === "age" && r.age === "date") $("d-" + t.key).focus();
      });
      row.append(b);
    });
    row.dataset.field = field;
    return row;
  }
  resultTests.forEach(function (t) {
    picked[t.key] = {};
    var m = R.monthsFor(t.key);
    var age = chipRow(t, "age", "Within", AGES[m].map(function (a) { return [a, a]; })
      .concat([["over", OVER[m], true], ["date", "Date"], ["none", "No Result", true]]));
    age.append(h("input", { type: "date", id: "d-" + t.key, "aria-label": t.name + " date", "aria-describedby": "e-" + t.key, hidden: true }));
    var row = h("div", { className: "res", id: "r-" + t.key }, h("h3", {}, t.name, t.note && h("small", {}, t.note)), age,
      h("p", { className: "err", id: "e-" + t.key, hidden: true }));
    t.groups.forEach(function (g) { row.append(chipRow(t, g[0], g[1], g[2])); });
    $("results").append(row);
  });
  PROCS.map(function (p) { return p.discipline; }).filter(function (d, i, a) { return a.indexOf(d) === i; })
    .forEach(function (d) { $("discipline").append(h("option", { value: d }, d)); });

  /* Procedure search */
  var input = $("proc"), list = $("proc-list"), shown = [], active = -1;
  function search() {
    var words = input.value.toLowerCase().split(/\s+/).filter(Boolean), d = $("discipline").value, seen = {};
    shown = PROCS.filter(function (p) {
      var text = (p.name + " " + p.discipline).toLowerCase();
      if ((d && p.discipline !== d) || !words.every(function (w) { return text.indexOf(w) !== -1; }) || seen[p.name]) return false;
      return (seen[p.name] = true);
    });
    active = -1;
    list.replaceChildren.apply(list, shown.map(function (p, i) {
      var li = h("li", { role: "option", id: "opt-" + i, "aria-selected": "false" }, p.name,
        h("small", {}, GRADES[p.grade][0] + (d ? "" : ", " + p.discipline)));
      li.addEventListener("mousedown", function (e) { e.preventDefault(); choose(p); });
      return li;
    }));
    if (!shown.length) list.append(h("li", { className: "none" }, "Not listed. Choose a surgery grade below."));
    list.hidden = false; input.setAttribute("aria-expanded", "true"); input.removeAttribute("aria-activedescendant");
  }
  function closeList() { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); }
  function choose(p) {
    proc = p; input.value = p.name; closeList();
    document.querySelector('[name=grade][value="' + p.grade + '"]').checked = true;
    $("intra").checked = p.intraperitoneal;
    update();
  }
  function dropProc() {
    if (!proc) return;
    proc = null; $("intra").checked = false;
    document.querySelectorAll("[name=grade]").forEach(function (r) { r.checked = false; });
    update();
  }
  input.addEventListener("focus", search);
  input.addEventListener("click", function () { if (list.hidden) search(); });
  input.addEventListener("input", function () { dropProc(); search(); });
  input.addEventListener("blur", closeList);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeList(); return; }
    if (e.key === "Enter") { e.preventDefault(); if (!list.hidden && shown.length && (active >= 0 || shown.length === 1)) choose(shown[Math.max(active, 0)]); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (list.hidden) search();
    if (!shown.length) return;
    if (active >= 0) list.children[active].setAttribute("aria-selected", "false");
    active = e.key === "ArrowDown" ? (active + 1) % shown.length : (active <= 0 ? shown.length : active) - 1;
    var li = list.children[active];
    li.setAttribute("aria-selected", "true"); li.scrollIntoView({ block: "nearest" });
    input.setAttribute("aria-activedescendant", li.id);
  });
  $("discipline").addEventListener("change", function () {
    if (proc && this.value && proc.discipline !== this.value) { input.value = ""; dropProc(); }
  });

  /* Read the form */
  function radio(n) { var r = document.querySelector("[name=" + n + "]:checked"); return r ? r.value : ""; }
  function ticks(n) { return [].map.call(document.querySelectorAll("[name=" + n + "]:checked"), function (c) { return c.value; }); }
  function isoToday() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }

  function read() {
    var a = $("age"), v = a.value.trim(), n = Number(v), bad = a.validity.badInput || (v !== "" && (!Number.isInteger(n) || n < 0 || n > 120));
    $("age-err").hidden = !bad; a.setAttribute("aria-invalid", bad);
    var sd = $("surgery-date"), early = !!sd.value && sd.value < isoToday();
    $("sd-err").hidden = !early; sd.setAttribute("aria-invalid", early);
    return {
      day: !early && R.parseDate(sd.value) || new Date(), dateProblem: early,
      patient: {
        age: v === "" || bad ? undefined : n, pregnancy: radio("pregnancy"), urgency: radio("urgency"),
        grade: radio("grade"), asa: Number(radio("asa")) || 0, intraperitoneal: $("intra").checked,
        conditions: ticks("conditions"), medicines: ticks("medicines"), findings: ticks("findings")
      }
    };
  }

  /* Shows only the results that matter for this patient, and reads them. */
  function readResults(first) {
    var show = {}, results = {}, problems = [], any = false, today = isoToday();
    if (first.state === "ready") {
      first.items.forEach(function (i) { show[i.key] = i.wanted; });
      show.vbg = first.vbgUseful;
    }
    var blank = [];
    resultTests.forEach(function (t) {
      var r = picked[t.key], row = $("r-" + t.key), d = $("d-" + t.key), err = $("e-" + t.key), msg = "", entry = null;
      row.hidden = !show[t.key];
      d.hidden = r.age !== "date";
      if (show[t.key] && !r.age && t.key !== "vbg") blank.push(t.key);
      if (show[t.key] && r.age === "none") results[t.key] = { none: true };
      else if (show[t.key] && r.age) {
        any = true;
        if (r.age !== "date") entry = { inDate: r.age !== "over" };
        else if (!d.value) problems.push(t.name + " date");
        else if (d.value > today || d.value < "1900") { msg = "Check the date. It must be today or earlier."; problems.push(t.name + " date"); }
        else entry = { date: d.value };
        t.groups.forEach(function (g) {
          if (entry && r[g[0]]) entry[g[0]] = r[g[0]];
          else if (entry && entry.inDate !== false) problems.push(t.name + (t.key === "vbg" ? " " + g[1] : "") + " finding");
        });
        if (entry) results[t.key] = entry;
      }
      err.textContent = msg; err.hidden = !msg; d.setAttribute("aria-invalid", !!msg);
      row.classList.toggle("blank", !!show[t.key] && !r.age);
      row.querySelectorAll(".chips").forEach(function (c) {
        if (c.dataset.field !== "age") c.hidden = !r.age || r.age === "none";
        c.querySelectorAll(".chip").forEach(function (b) { b.setAttribute("aria-pressed", String(r[c.dataset.field] === b.dataset.value)); });
      });
    });
    $("changed-row").hidden = !any; if (!any) $("changed").checked = false;
    var rows = Object.keys(show).some(function (k) { return show[k] && picked[k]; }), note = $("results-note");
    if (first.state !== "ready") note.textContent = "Complete the sections above to see which results are relevant.";
    else if (!rows) note.textContent = "No existing results are needed for this patient.";
    else note.replaceChildren("Choose how old each result will be on the day of surgery. ",
      h("b", {}, "If a test has not been done, choose No Result."), " The advice below then shows exactly what to order.");
    return { results: results, problems: problems, blank: blank };
  }

  /* Prices */
  function loadPrices() {
    var base = window.PREOP_PRICES, p = { source: base.source, prices: Object.assign({}, base.prices), usual: base.usual.slice() };
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.prices && Array.isArray(s.usual)) {
        Object.keys(p.prices).forEach(function (k) { p.prices[k] = typeof s.prices[k] === "number" ? s.prices[k] : null; });
        p.usual = s.usual; p.source = String(s.source || "");
      }
    } catch (e) { /* storage unavailable: use the shared prices */ }
    return p;
  }
  var pricing = loadPrices();
  function rand(n) { return "R " + n.toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function nameOf(k) { return k === "vbg" ? "Venous Blood Gas (VBG)" : R.TESTS.filter(function (t) { return t.key === k; })[0].name; }

  function openPrices() {
    $("price-rows").replaceChildren.apply($("price-rows"), Object.keys(pricing.prices).map(function (k) {
      var v = pricing.prices[k], n = nameOf(k);
      return h("tr", {}, h("td", {}, n),
        h("td", {}, h("input", { type: "number", min: "0", step: "0.01", inputMode: "decimal", id: "p-" + k, "aria-label": n + " price in rand", value: v === null ? "" : String(v) })),
        h("td", {}, k !== "vbg" && h("input", { type: "checkbox", id: "u-" + k, "aria-label": n + " usually ordered", checked: pricing.usual.indexOf(k) !== -1 })));
    }));
    $("price-source").value = pricing.source; $("price-err").hidden = true;
    $("price-dialog").showModal();
  }
  $("price-cancel").addEventListener("click", function () { $("price-dialog").close(); });
  $("price-form").noValidate = true;
  $("price-form").addEventListener("submit", function (e) {
    var keys = Object.keys(pricing.prices);
    if (keys.some(function (k) { var i = $("p-" + k); return i.validity.badInput || Number(i.value) < 0; })) { e.preventDefault(); $("price-err").hidden = false; return; }
    var next = { source: $("price-source").value.trim(), prices: {}, usual: keys.filter(function (k) { return $("u-" + k) && $("u-" + k).checked; }) };
    keys.forEach(function (k) { var v = $("p-" + k).value; next.prices[k] = v === "" ? null : Number(v); });
    pricing = next;
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (err) { /* kept for this visit only */ }
    update();
  });

  /* Show the answer */
  var GROUPS = [["review", "Abnormal Results to Review", "review"], ["need", "Tests to Order", "need"], ["consider", "Tests to Consider", "consider"],
    ["done", "No Repeat Needed", "quiet"], ["no", "Tests Not Needed", "quiet"]];

  var NICE_WORDS = { need: "offer", consider: "consider", no: "not routine" };

  function costPanel(items, vbgHelped) {
    var c = R.costAvoided(items, pricing.usual, pricing.prices);
    var names = function (a) { return a.map(function (i) { return i.name; }).join(", "); };
    var box = h("div", { className: "cost" }, h("h3", {}, "Estimated Cost Avoided"));
    if (!c.avoided.length) box.append(h("p", {}, "None of the usually ordered tests can be left out."));
    else {
      var gas = pricing.prices.vbg, less = vbgHelped && typeof gas === "number" ? gas : 0, net = c.total - less;
      if (c.pricedCount) box.append(h("p", { className: "sum" }, rand(net)));
      if (c.pricedCount && less) box.append(h("p", {}, rand(c.total) + " avoided, less " + rand(less) + " for the VBG."));
      if (c.pricedCount && vbgHelped && gas === null) box.append(h("p", {}, "The VBG price has not been entered, so it is not subtracted."));
      box.append(h("p", {}, "Usually ordered but not needed here: " + names(c.avoided) + "."));
      if (c.unpriced.length) box.append(h("p", {}, c.pricedCount ? "No price entered for: " + names(c.unpriced) + "." : "Add test prices to see the amount."));
      if (c.pricedCount && pricing.source) box.append(h("p", { className: "note" }, pricing.source));
    }
    var b = h("button", { type: "button", className: "btn", id: "edit-prices" }, "Edit Prices");
    b.addEventListener("click", openPrices); box.append(b);
    return box;
  }

  function update() {
    var f = read(), got = readResults(R.assess(f.patient, f.day));
    f.patient.results = got.results; f.patient.changed = $("changed").checked;
    f.problems = got.problems.concat(f.dateProblem ? ["Surgery Date"] : []);
    var a = R.assess(f.patient, f.day), out = $("out"), jump = $("jump"), parts = [];
    var g = f.patient.grade, note = "";
    if (proc && g !== proc.grade) note = "You changed the grade. The list has " + proc.name + " as " + GRADES[proc.grade][0].toLowerCase() + ".";
    else if (proc) note = proc.nice ? "This procedure is a NICE example for this grade." : "Proposed grade, awaiting local review. Change it if you disagree.";
    $("grade-note").textContent = note;
    $("asa-warn").hidden = !(f.patient.asa === 1 && f.patient.conditions.length);

    if (a.state === "scope") {
      parts.push(h("div", { className: "stop" }, h("h3", {}, "Outside This Guide"), h("p", {}, a.message), h("p", {}, "Discuss the workup with anaesthetics.")));
      jump.textContent = "Outside This Guide";
    } else if (a.state === "incomplete" || f.problems.length) {
      var todo = (a.missing || []).concat(f.problems);
      parts.push(h("div", { className: "empty" }, h("p", {}, "Still needed:"), h("ul", {}, ...todo.map(function (m) { return h("li", {}, m); }))));
      jump.textContent = "";
    } else {
      if (a.asaMismatch) parts.push(h("p", { className: "warn" }, "ASA 1 was chosen with a condition ticked. Check the ASA class before using this list."));
      var blank = a.items.filter(function (i) { return got.blank.indexOf(i.key) !== -1 && (i.status === "need" || i.status === "consider") && i.source.indexOf("VBG") === -1; })
        .map(function (i) { return i.name; });
      if (blank.length) parts.push(h("p", { className: "pending" }, h("b", {}, "Results not entered: "), blank.join(", ") + ". ",
        "Choose how old each one is, or No Result, under Existing Results to settle the advice."));
      GROUPS.forEach(function (gr) {
        if (gr[0] === "no") a.advice.forEach(function (d) {
          parts.push(h("div", { className: "advice" }, h("h3", {}, d.title), h("p", {}, d.text), h("cite", {}, d.source)));
        });
        if (gr[0] === "no") parts.push(costPanel(a.items, a.vbgHelped));
        var its = a.items.filter(function (i) { return i.status === gr[0]; });
        if (!its.length) {
          if (gr[0] === "need") parts.push(h("div", { className: "group need" }, h("h3", {}, gr[1]), h("p", {}, "None.")));
          return;
        }
        parts.push(h("div", { className: "group " + gr[2] }, h("h3", {}, gr[1], h("span", {}, String(its.length))),
          h("ul", {}, ...its.map(function (i) {
            return h("li", {}, h("b", {}, i.name, i.missing && h("span", { className: "tag" }, "No Result")), h("p", {}, i.reason),
              i.orderIf && h("p", { className: "if" }, h("b", {}, "Order if "), i.orderIf + "."),
              i.skipIf && h("p", { className: "hint" }, i.skipIf),
              i.hint && h("p", { className: "hint" }, i.hint), h("cite", {}, i.source),
              i.differs && h("p", { className: "nice" }, h("b", {}, "NICE differs: " + NICE_WORDS[i.nice.level] + "."), i.nice.reason && " " + i.nice.reason),
              ...(i.others || []).map(function (o) { return h("p", { className: "nice" }, h("b", {}, o.source + " differs."), " " + o.text); }));
          }))));
      });
      var n = function (s) { return a.items.filter(function (i) { return i.status === s; }).length; };
      jump.textContent = "See Tests: " + ([["need", "to order"], ["consider", "to consider"], ["review", "to review"]]
        .filter(function (x) { return n(x[0]); }).map(function (x) { return n(x[0]) + " " + x[1]; }).join(", ") || "none to order");
    }
    out.replaceChildren.apply(out, parts);
    jump.hidden = !jump.textContent;
  }

  function clearForm() {
    $("form").reset(); $("surgery-date").value = $("surgery-date").min = isoToday();
    Object.keys(picked).forEach(function (k) { picked[k] = {}; });
  }
  $("form").addEventListener("input", update);
  $("form").addEventListener("change", update);
  $("form").addEventListener("submit", function (e) { e.preventDefault(); });
  $("jump").addEventListener("click", function (e) {
    e.preventDefault(); $("output").scrollIntoView(); $("output").focus({ preventScroll: true });
  });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (en) {
    $("jump").style.visibility = en[0].isIntersecting ? "hidden" : "";
  }).observe($("output"));
  $("reset").addEventListener("click", function () {
    clearForm(); proc = null; closeList(); update(); window.scrollTo(0, 0); $("age").focus();
  });
  /* Temporary: example patients, from js/demo.js. */
  function isoIn(days) { var d = new Date(); d.setDate(d.getDate() + days); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function setRadio(n, v) { var r = document.querySelector("[name=" + n + '][value="' + v + '"]'); if (r) r.checked = true; }
  function loadDemo(d) {
    clearForm(); closeList();
    $("age").value = String(d.age); setRadio("pregnancy", d.pregnancy); setRadio("urgency", "elective");
    $("surgery-date").value = isoIn(d.inDays || 14);
    proc = PROCS.filter(function (p) { return p.name === d.procedure; })[0] || null;
    if (proc) { input.value = proc.name; setRadio("grade", proc.grade); $("intra").checked = proc.intraperitoneal; }
    setRadio("asa", d.asa);
    ["conditions", "medicines", "findings"].forEach(function (g) {
      (d[g] || []).forEach(function (v) { var c = document.querySelector("[name=" + g + '][value="' + v + '"]'); if (c) c.checked = true; });
    });
    Object.keys(d.results || {}).forEach(function (k) { if (picked[k]) picked[k] = Object.assign({}, d.results[k]); });
    update();
  }
  if (window.PREOP_DEMOS && $("demo")) {
    window.PREOP_DEMOS.forEach(function (d) {
      var b = h("button", { type: "button", className: "chip", title: d.title }, d.label);
      b.addEventListener("click", function () { loadDemo(d); });
      $("demo").insertBefore(b, $("demo").querySelector("p"));
    });
    $("demo").hidden = false;
  }

  clearForm(); update();
})();
