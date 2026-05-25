import test from "node:test";
import assert from "node:assert/strict";
import { WaitlistState } from "../src/waitlist-state.js";

test("WaitlistState tracks attempted candidate ids", () => {
  const state = new WaitlistState();
  assert.equal(state.hasAttempted("KTX-123-03:15"), false);
  state.markAttempted("KTX-123-03:15");
  assert.equal(state.hasAttempted("KTX-123-03:15"), true);
});

test("WaitlistState tracks completed candidate ids", () => {
  const state = new WaitlistState();
  state.markCompleted("KTX-123-03:15");
  assert.equal(state.hasCompleted("KTX-123-03:15"), true);
  assert.deepEqual(state.summary(), { attempted: 1, completed: 1 });
});
