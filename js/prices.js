/*
 * Unit prices in rand, shared by everyone who opens the site.
 * Replace null with a number, for example fbc: 85.50. Leave null if unknown.
 * vbg: venous blood gas. Its price is subtracted when a VBG replaces a lab test.
 * usual: the tests ordered by habit, used to work out the cost avoided.
 */
window.PREOP_PRICES = {
  source: "",  // for example "NHLS State Price List 2026/27"
  prices: { fbc: null, ue: null, inr: null, ecg: null, cxr: null, hba1c: null, vbg: null },
  usual: ["fbc", "ue", "inr", "ecg", "cxr"]
};
