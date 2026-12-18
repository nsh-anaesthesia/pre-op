# Pre-Operative Test Guide

> **DRAFT: not clinically validated. Do not use it to make decisions about patients.**

A web page that shows which tests an adult needs before elective surgery, and which can be left out. It is written for surgeons and interns, including anaesthetic interns, in General Surgery, Urology, Orthopaedics, ENT and Gynaecology.

It covers elective surgery in adults aged 18 and over who are not pregnant.

## What It Does

- Takes the patient's age, ASA class, conditions, medicines, symptoms and planned surgery.
- Sets the surgery grade from a list of procedures, or lets the user choose it.
- Asks only for existing results that matter for that patient, with quick options for their age.
- Lists tests to order, to consider, and not needed, each with a reason and source.
- Shows NICE advice where it differs from the main South African sources.
- Estimates the cost avoided, once test prices are added.

It works on phones, tablets and computers.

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

After changing a rule, run `node tests/rules.test.js`. It checks the rules against the UCT 2020 table and NICE NG45 Tables 1 to 3.

## TODO

- [ ] **Surgery grades:** review each grade marked `nice: false` in `js/procedures.js`.
- [ ] **NHLS prices:** add prices, including the VBG, and the price list year in `js/prices.js`.
- [ ] **NICE content permission:** check the terms for use outside the UK.
- [ ] **VBG rules:** have the department review them, and check what the hospital's analyser reports.

## How Decisions Are Made

- SASA 2022 is the main source. UCT 2020 (Nejthardt, Part II Anaesthesia Refresher Course) adds detail by ASA class and surgery grade. Strong recommendations become tests to order, and weak ones become tests to consider.
- Where UCT advises against a test that SASA lists, the test is shown as one to consider. This affects ECG for minor surgery, and full blood count for kidney or liver disease in smaller operations.
- SASA gives "older age" as a reason for an ECG without a cut-off. The app uses over 65, for major surgery only, from UCT.
- UCT's major surgery row for ASA 2 has no patient label. The app reads it as ASA 2 with cardiovascular disease, kidney disease or diabetes, like the row above it.
- Smoking alone adds no test. It prompts an ASA class check and advice to stop (WHO 2020).
- NICE NG45 appears beside a test only where its advice differs.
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
- Nejthardt MB. Preoperative Screening: Who, When and How? Part II Anaesthesia Refresher Course, University of Cape Town, 2020.
- NICE. [Routine Preoperative Tests for Elective Surgery (NG45)](https://www.nice.org.uk/guidance/ng45), 2016.
- NICE. [Acute Kidney Injury (NG148)](https://www.nice.org.uk/guidance/ng148).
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
