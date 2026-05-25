import { readFile } from "node:fs/promises";
import { parseHm } from "./time.js";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function assertString(value, name) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${name} is required`);
  }
}

function assertTime(value, name) {
  try {
    parseHm(value);
  } catch {
    throw new Error(`${name} must be HH:mm`);
  }
}

export async function loadConfig(path = "config.json") {
  const raw = await readFile(path, "utf8");
  return validateConfig(JSON.parse(raw));
}

export function validateConfig(config) {
  if (!config || typeof config !== "object") {
    throw new Error("config must be an object");
  }

  assertString(config.korailUrl, "korailUrl");

  const trip = config.trip ?? {};
  assertString(trip.departureStation, "trip.departureStation");
  assertString(trip.arrivalStation, "trip.arrivalStation");
  if (!DATE_PATTERN.test(trip.date)) {
    throw new Error("trip.date must be YYYY-MM-DD");
  }
  assertTime(trip.departureTimeFrom, "trip.departureTimeFrom");
  assertTime(trip.departureTimeTo, "trip.departureTimeTo");
  if (parseHm(trip.departureTimeFrom) > parseHm(trip.departureTimeTo)) {
    throw new Error("trip.departureTimeFrom must be before or equal to trip.departureTimeTo");
  }
  if (!Number.isInteger(trip.passengers) || trip.passengers < 1) {
    throw new Error("trip.passengers must be a positive integer");
  }
  if (!Array.isArray(trip.trainTypes) || trip.trainTypes.length === 0) {
    throw new Error("trip.trainTypes must contain at least one train type");
  }
  assertString(trip.seatType, "trip.seatType");

  const polling = config.polling ?? {};
  if (!Number.isInteger(polling.intervalSeconds) || polling.intervalSeconds < 10) {
    throw new Error("polling.intervalSeconds must be at least 10");
  }
  if (!Number.isInteger(polling.jitterSeconds) || polling.jitterSeconds < 0) {
    throw new Error("polling.jitterSeconds must be zero or greater");
  }
  assertTime(polling.runFrom, "polling.runFrom");
  assertTime(polling.runUntil, "polling.runUntil");
  if (!Number.isInteger(polling.maxAttempts) || polling.maxAttempts < 1) {
    throw new Error("polling.maxAttempts must be a positive integer");
  }

  return config;
}
