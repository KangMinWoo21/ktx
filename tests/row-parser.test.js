import test from "node:test";
import assert from "node:assert/strict";
import { parseCandidateFromText } from "../src/korail/row-parser.js";

test("parseCandidateFromText extracts train type, number, departure time, and waitlist availability", () => {
  const candidate = parseCandidateFromText("KTX 123 서울 03:15 부산 05:50 매진 예약대기");
  assert.deepEqual(candidate, {
    id: "KTX-123-03:15",
    trainType: "KTX",
    trainNumber: "123",
    departureTime: "03:15",
    hasWaitlist: true,
    rawText: "KTX 123 서울 03:15 부산 05:50 매진 예약대기"
  });
});

test("parseCandidateFromText marks rows without waitlist as unavailable", () => {
  const candidate = parseCandidateFromText("KTX 456 서울 04:20 부산 07:00 매진");
  assert.equal(candidate.hasWaitlist, false);
  assert.equal(candidate.id, "KTX-456-04:20");
});

test("parseCandidateFromText returns null when a row does not contain a departure time", () => {
  assert.equal(parseCandidateFromText("광고 또는 안내 문구"), null);
});
