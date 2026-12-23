# Pre-Operative Test Guide

> **DRAFT: not clinically validated. Do not use it to make decisions about patients.**

A web page that shows which tests an adult needs before elective surgery, and which can be left out. It is written for surgeons and interns, including anaesthetic interns, in General Surgery, Urology, Orthopaedics, ENT and Gynaecology.

It covers elective surgery in adults aged 18 and over who are not pregnant.

## What It Does

- Takes the patient's age, ASA class, conditions, medicines, symptoms and planned surgery.
- Sets the surgery grade from a list of procedures, or lets the user choose it.
- Asks only for existing results that matter for that patient, with quick options for their age, or **No Result** if the test has not been done.
- Lists tests to order, to consider, and not needed, each with a reason and source. Every test to consider says exactly when to order it.
- When a needed result is missing or out of date, moves the test from "consider" to "order".
- Shows NICE, ESC and EHRA advice where it differs from SASA, the main source.
- Has four made-up example patients for demonstrations (temporary).
- Estimates the cost avoided, once test prices are added.

It works on phones, tablets and computers.

## Pages

| Page | What it is |
| --- | --- |
| `index.html` | The Pre-Operative Test Guide (the app). |
| `guidelines.html` | A comparison of UCT 2020, SASA 2022, NICE NG45, the CAS Guidelines 2026 and Choosing Wisely Canada. Will be updated when SASA 2026–27 is released. |
| `mmed.html` | An outline of the proposed MMed (Anaesthesia) study: what is known, the three phases and a To Do list. |

All three share `styles.css` and the page links at the top.

## Put It Online with GitHub Pages

1. Create a public repository on GitHub, for example `preop-test-guide`.
2. Choose **Add file**, then **Upload files**. Drag in everything from this folder, so that `index.html` sits at the top level.
3. Open **Settings**, then **Pages**. Set the source to **Deploy from a branch**, the branch to **main** and the folder to **/ (root)**. Save.
4. After a minute or two the page is live at `https://YOUR-USERNAME.github.io/preop-test-guide/`.

There is nothing to install or build. You can also open `index.html` directly on a computer.

## Where to Make Changes

| To change | Edit |
| --- | --- |
| Test prices for every user | `js/prices.js` |
| Procedures and their surgery grades | `js/procedures.js` |
| Guideline rules and how long results count | `js/rules.js` |
| Colour theme | `data-theme` in the second line of `index.html`: `slate`, `green`, `blue` or `plum` |
| Wording and layout | `index.html`, `js/app.js`, `styles.css` |

After changing a rule, run `node tests/rules.test.js`. It checks the rules against the UCT 2020 table and NICE NG45 Tables 1 to 3. Then run `node tests/triggers.js` to rebuild [`docs/test-triggers.md`](docs/test-triggers.md), a table of what each condition, medicine and finding triggers on its own when no earlier result is available.

### Example Patients (Temporary)

Four made-up patients appear above the form for demonstrations. To remove them, delete `js/demo.js`, its `<script>` tag and the block marked "Temporary" in `index.html`.

## TODO

- [ ] **Surgery grades:** review each grade marked `nice: false` in `js/procedures.js`.
- [ ] **NHLS prices:** add prices, including the VBG, and the price list year in `js/prices.js`.
- [ ] **NICE content permission:** check the terms for use outside the UK.
- [ ] **VBG rules:** have the department review them, and check what the hospital's analyser reports.
- [ ] **New order rules:** review the rules added for missing results, DOACs, thyroid disease, known heart failure and suspected pulmonary hypertension (see below).
- [ ] **ESC 2022 wording:** check the ESC notes against the full guideline text. They were written from a summary.
- [ ] **Example patients:** remove them before clinical use.
- [ ] **SASA 2026–27:** update `guidelines.html` and the rules when the new SASA guidelines are released.

## How Decisions Are Made

- SASA 2022 is the main source. UCT 2020 (Nejthardt, Part II Anaesthesia Refresher Course) adds detail by ASA class and surgery grade. Strong recommendations become tests to order, and weak ones become tests to consider.
- Every test to consider says exactly when to order it. Either the page settles it from the results (below), or it names the clinical condition, such as "Order if the symptoms are new or getting worse".
- **Missing results.** Where SASA lists a condition as a reason for a test, the test is ordered when there is no result in date: **No Result** chosen, a result older than its limit, or a change in the patient's condition. A normal result in date means no repeat. This covers full blood count (kidney or liver disease, bleeding), U&E (medicines that harm the kidneys, risk of acute kidney injury), INR (liver disease, bleeding), ECG (heart disease, long-standing hypertension, poorly controlled diabetes, chronic respiratory disease, murmur, over 65 with major surgery), echocardiogram (heart failure signs, murmur with symptoms, suspected pulmonary hypertension, known heart failure before major surgery) and lung function (respiratory disease with no test in 12 months, UCT).
- Where UCT or NICE advises against a test that SASA lists, SASA leads, and the difference is shown. This affects ECG for minor surgery.
- Where SASA is silent, the page uses: BSH 2016 for INR on warfarin (the day before surgery, whatever earlier results show), EHRA 2021 for kidney function on a DOAC (it sets when to stop), UCT 2020 and Palace 2017 for TSH in known thyroid disease, and NICE for urine, pregnancy and sickle cell tests.
- Kidney disease always needs a U&E unless one is in date, because UCT advises knowing the baseline kidney function.
- UCT advises against an echocardiogram for patients without symptoms having minor or intermediate surgery, so known heart failure without signs adds one only before major surgery.
- A chest X-ray is a test to consider for respiratory disease before intermediate or major surgery, only if the result would change the plan (UCT).
- Advice cards, from UCT 2020: when to postpone elective surgery for heart disease (recent heart attack, stent or stroke, unstable angina, decompensated heart failure, symptomatic arrhythmia, severe aortic stenosis), and day case and sleep apnoea advice for BMI over 40. Treatment times for anaemia and thyroid disease, and the HbA1c target, are in the test reasons.
- Clinical anaemia, suspected urinary infection that would change the decision to operate, and suspected pulmonary hypertension (chest X-ray, SASA) are orders, because the condition for the test is already met.
- Obesity and smoking alone add no test.
- SASA gives "older age" as a reason for an ECG without a cut-off. The app uses over 65, for major surgery only, from UCT.
- UCT's major surgery row for ASA 2 has no patient label. The app reads it as ASA 2 with cardiovascular disease, kidney disease or diabetes, like the row above it.
- Smoking alone adds no test. It prompts an ASA class check and advice to stop (WHO 2020).
- NICE NG45 and ESC 2022 appear beside a test only where their advice differs.
- Results count for 6 months (SASA). HbA1c counts for 3 months, and echocardiogram and lung function for 12 months (UCT).

## VBG Rules (Proposed)

| VBG finding | Effect |
| --- | --- |
| Normal or known abnormal U&E | Formal U&E not needed |
| New abnormal U&E | Order a formal U&E |
| Normal Hb, major surgery | Full blood count becomes a test to consider, if platelets matter |
| Normal Hb, smaller surgery | Full blood count not needed |
| Normal Hb, with bleeding, a blood disorder or liver disease | Full blood count advice stays, because a VBG has no platelet count |
| Low Hb | Order a full blood count |

## Sources

- South African Society of Anaesthesiologists. [SASA Practice Guidelines 2022, Section 4](https://sasaweb.com/wp-content/uploads/2022/09/SAJAAV28N4-2851-4-The-preanaesthesia-period.pdf). South Afr J Anaesth Analg. 2022;28(4 Suppl 1).
- Nejthardt MB. Preoperative Screening: Who, When and How? Part II Anaesthesia Refresher Course, chapter 19, Department of Anaesthesia and Perioperative Medicine, Groote Schuur Hospital, University of Cape Town, 2020.
- NICE. [Routine Preoperative Tests for Elective Surgery (NG45)](https://www.nice.org.uk/guidance/ng45), 2016.
- NICE. [Acute Kidney Injury (NG148)](https://www.nice.org.uk/guidance/ng148).
- Keeling D, Tait RC, Watson H. Peri-operative management of anticoagulation and antiplatelet therapy. Br J Haematol. 2016;175:602–13 (BSH 2016).
- Steffel J, et al. 2021 European Heart Rhythm Association Practical Guide on the use of non-vitamin K antagonist oral anticoagulants. Europace. 2021;23:1612–76 (EHRA 2021).
- Halvorsen S, et al. 2022 ESC Guidelines on cardiovascular assessment and management of patients undergoing non-cardiac surgery. Eur Heart J. 2022;43:3826–924 (ESC 2022).
- Palace MR. [Perioperative Management of Thyroid Dysfunction](https://pmc.ncbi.nlm.nih.gov/articles/PMC5398303/). Health Serv Insights. 2017;10:1178632916689677.
- World Health Organization. [Smoking Greatly Increases Risk of Complications After Surgery](https://www.who.int/news-room/detail/20-01-2020-smoking-greatly-increases-risk-of-complications-after-surgery), 2020.
- [Comparison of blood gas analyser and laboratory results](https://pubmed.ncbi.nlm.nih.gov/23982441/) in 207 emergency patients.

This project is independent. None of these organisations has endorsed it.

## Privacy

Patient details are not sent or saved. Only test prices are saved, in the user's own browser.

## Author

Michael-Jon Rosslee, Cape Town, South Africa.

## License

The code is released under the [MIT License](LICENSE).

The license does not cover the guidelines, which belong to their publishers. The Atkinson Hyperlegible Next font has its own license, the SIL Open Font License, in `fonts/LICENSE.txt`.
