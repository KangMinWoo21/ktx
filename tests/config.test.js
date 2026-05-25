import test from "node:test";
import assert from "node:assert/strict";
import { validateConfig } from "../src/config.js";

const validConfig = {
  korailUrl: "https://www.korail.com/ticket/search/general",
  chromeProfilePath: "",
  trip: {
    departureStation: "서울",
    arrivalStation: "부산",
    date: "2026-06-01",
    departureTimeFrom: "03:00",
    departureTimeTo: "06:00",
    passengers: 1,
    trainTypes: ["KTX"],
    seatType: "일반실"
  },
  polling: {
    intervalSeconds: 30,
    jitterSeconds: 5,
    runFrom: "02:55",
    runUntil: "03:30",
    maxAttempts: 100
  }
};

test("validateConfig accepts a valid config", () => {
  assert.deepEqual(validateConfig(validConfig), validConfig);
});

test("validateConfig requires station names", () => {
  const config = structuredClone(validConfig);
  config.trip.departureStation = "";
  assert.throws(() => validateConfig(config), /trip.departureStation is required/);
});

test("validateConfig requires date as YYYY-MM-DD", () => {
  const config = structuredClone(validConfig);
  config.trip.date = "2026/06/01";
  assert.throws(() => validateConfig(config), /trip.date must be YYYY-MM-DD/);
});

test("validateConfig requires departure time from to be before or equal to departure time to", () => {
  const config = structuredClone(validConfig);
  config.trip.departureTimeFrom = "07:00";
  config.trip.departureTimeTo = "06:00";
  assert.throws(
    () => validateConfig(config),
    /trip.departureTimeFrom must be before or equal to trip.departureTimeTo/
  );
});

test("validateConfig requires conservative polling interval", () => {
  const config = structuredClone(validConfig);
  config.polling.intervalSeconds = 1;
  assert.throws(() => validateConfig(config), /polling.intervalSeconds must be at least 10/);
});
