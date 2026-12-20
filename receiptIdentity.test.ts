import { test } from "node:test";
import assert from "node:assert/strict";
import { receiptFingerprint } from "./receiptIdentity.ts";

const now = new Date("2026-12-20T12:00:00Z");

test("same receipt read differently by two engines gives one identity", () => {
  const gemini = receiptFingerprint({ date: "19/12/2026", time: "10:05", ticket: "0777-21" }, now);
  const tesseract = receiptFingerprint({ date: "19.12.26", time: "10:05:33", ticket: "N 077721" }, now);
  assert.ok(gemini);
  assert.equal(gemini, tesseract);
  assert.equal(
    receiptFingerprint({ date: "19/12/2026", time: "10:05", ticket: "777-21" }, now),
    gemini
  );
});

test("missing ticket, impossible date, stale or future receipts are not counted", () => {
  assert.equal(receiptFingerprint({ date: "19/12/2026", time: "10:05", ticket: "" }, now), null);
  assert.equal(receiptFingerprint({ date: "31/02/2026", time: "10:05", ticket: "123" }, now), null);
  assert.equal(receiptFingerprint({ date: "01/01/2026", time: "10:05", ticket: "123" }, now), null);
  assert.equal(receiptFingerprint({ date: "25/12/2026", time: "10:05", ticket: "123" }, now), null);
  assert.equal(receiptFingerprint({ date: "19/12/2026", time: "25:05", ticket: "123" }, now), null);
});
