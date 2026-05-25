import test from "node:test";
import assert from "node:assert/strict";
import { isTimeInRange, parseHm } from "../src/time.js";

test("parseHm parses HH:mm into minutes after midnight", () => {
  assert.equal(parseHm("00:00"), 0);
  assert.equal(parseHm("03:05"), 185);
  assert.equal(parseHm("23:59"), 1439);
});

test("parseHm rejects invalid time strings", () => {
  assert.throws(() => parseHm("24:00"), /Invalid HH:mm time/);
  assert.throws(() => parseHm("3:00"), /Invalid HH:mm time/);
  assert.throws(() => parseHm("03:60"), /Invalid HH:mm time/);
});

test("isTimeInRange includes boundary times", () => {
  assert.equal(isTimeInRange("03:00", "03:00", "06:00"), true);
  assert.equal(isTimeInRange("06:00", "03:00", "06:00"), true);
});

test("isTimeInRange excludes times outside the range", () => {
  assert.equal(isTimeInRange("02:59", "03:00", "06:00"), false);
  assert.equal(isTimeInRange("06:01", "03:00", "06:00"), false);
});
