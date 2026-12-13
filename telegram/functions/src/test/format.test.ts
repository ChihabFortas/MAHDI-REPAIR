/** Unit tests for the shared helpers: `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { money, normPhone, norm, estimateRange, algiersYYMMDD } from "../lib/format";
import { formatOrderNumber } from "../lib/orderNumber";
import { PRODUCTS, CATEGORIES, BRANDS, REPAIR_ISSUES } from "../seed/data";

test("money", () => {
  assert.equal(money(6500), "6 500 DA");
  assert.equal(money(500), "500 DA");
  assert.equal(money(1234567), "1 234 567 DA");
});

test("Algerian phone numbers", () => {
  assert.equal(normPhone("0555 12 34 56"), "0555123456");
  assert.equal(normPhone("+213 555123456"), "0555123456");
  assert.equal(normPhone("00213661234567"), "0661234567");
  assert.equal(normPhone("0412345678"), null);   // landline prefix 04
  assert.equal(normPhone("055512345"), null);    // too short
});

test("search normalisation ignores accents and Arabic variants", () => {
  assert.equal(norm("Écran"), "ecran");
  assert.equal(norm("أجهزة"), "اجهزه");
});

test("repair estimate", () => {
  assert.deepEqual(estimateRange(5000, 1), [4500, 5800]);   // screen, Infinix
  assert.deepEqual(estimateRange(2500, 0.85), [1900, 2400]); // battery, itel
  assert.equal(estimateRange(0, 1), null);                   // other issue
});

test("order number and Algiers date", () => {
  assert.equal(formatOrderNumber("251213", 1), "MR-251213-001");
  assert.equal(formatOrderNumber("251213", 42), "MR-251213-042");
  // 23:30 UTC on 13 Dec = 00:30 on 14 Dec in Algiers (UTC+1)
  assert.equal(algiersYYMMDD(new Date("2026-12-13T23:30:00Z")), "261214");
  assert.equal(algiersYYMMDD(new Date("2026-12-13T22:30:00Z")), "261213");
});

test("seed data matches the Mini App", () => {
  assert.equal(Object.keys(CATEGORIES).length, 6); // + the built-in "all" chip = 7
  assert.equal(Object.keys(PRODUCTS).length, 12);
  assert.equal(Object.keys(BRANDS).length, 11);
  assert.equal(Object.keys(REPAIR_ISSUES).length, 8);
  for (const p of Object.values(PRODUCTS)) assert.ok(CATEGORIES[p.cat], p.fr);
});
