# KTX Waitlist Automation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Windows Node.js Playwright tool that opens LetsKorail in Chrome, searches a configured time range, and applies for every available waitlist entry.

**Architecture:** Keep testable logic separate from browser automation. Config validation, time filtering, row parsing, and attempt tracking are pure modules with unit tests; LetsKorail page operations are isolated behind a small browser adapter that can be refined after live-site inspection.

**Tech Stack:** Node.js, Playwright, Vitest, JavaScript ES modules, Windows PowerShell.

---

## File Structure

- `package.json`: npm scripts and dependencies.
- `README.md`: setup, config, run, and safety notes.
- `config.example.json`: documented starter configuration.
- `src/main.js`: CLI entrypoint and orchestration.
- `src/config.js`: load, validate, and normalize `config.json`.
- `src/time.js`: parse and compare `HH:mm` times.
- `src/logger.js`: log to console and timestamped log file.
- `src/waitlist-state.js`: track attempted rows in the current run.
- `src/korail/selectors.js`: all LetsKorail selectors and visible Korean labels in one place.
- `src/korail/row-parser.js`: parse visible train rows into normalized candidates.
- `src/korail/page.js`: browser actions for login check, search, row scan, and waitlist application.
- `src/browser.js`: launch persistent Chrome context.
- `tests/*.test.js`: unit tests for config, time filtering, row parsing, and attempt state.
- `logs/.gitkeep`: keep log directory.
- `screenshots/.gitkeep`: keep screenshot directory.

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `README.md`
- Create: `config.example.json`
- Create: `logs/.gitkeep`
- Create: `screenshots/.gitkeep`

- [ ] **Step 1: Create package metadata**

Create `package.json`:

```json
{
  "name": "ktx-waitlist-automation",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "start": "node src/main.js",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "playwright": "^1.45.0"
  },
  "devDependencies": {
    "vitest": "^1.6.0"
  }
}
```

- [ ] **Step 2: Create ignore rules**

Create `.gitignore`:

```gitignore
node_modules/
config.json
logs/*.log
screenshots/*.png
playwright-report/
test-results/
```

- [ ] **Step 3: Create config example**

Create `config.example.json`:

```json
{
  "korailUrl": "https://www.korail.com/ticket/search/general",
  "chromeProfilePath": "",
  "trip": {
    "departureStation": "서울",
    "arrivalStation": "부산",
    "date": "2026-06-01",
    "departureTimeFrom": "03:00",
    "departureTimeTo": "06:00",
    "passengers": 1,
    "trainTypes": ["KTX"],
    "seatType": "일반실"
  },
  "polling": {
    "intervalSeconds": 30,
    "jitterSeconds": 5,
    "runFrom": "02:55",
    "runUntil": "03:30",
    "maxAttempts": 100
  }
}
```

- [ ] **Step 4: Create README**

Create `README.md`:

```markdown
# KTX Waitlist Automation

Windows desktop automation for applying to available KTX waitlist entries on the PC web LetsKorail site.

## Setup

```powershell
npm install
Copy-Item config.example.json config.json
```

Edit `config.json` with your route, date, time range, and run window.

## Run

```powershell
npm start
```

The tool uses Chrome saved login/autofill. It stops if manual verification, CAPTCHA, or a security challenge appears.

## Scope

This applies for waitlist reservations only. It does not pay, issue tickets, bypass verification, or inspect saved Chrome passwords or cookies.
```

- [ ] **Step 5: Create keep files**

Create empty files:

```text
logs/.gitkeep
screenshots/.gitkeep
```

- [ ] **Step 6: Install dependencies**

Run: `npm install`

Expected: `package-lock.json` is created and npm exits with code 0.

- [ ] **Step 7: Commit scaffold**

Run:

```powershell
git add package.json package-lock.json .gitignore README.md config.example.json logs/.gitkeep screenshots/.gitkeep
git commit -m "chore: scaffold waitlist automation"
```

Expected: commit succeeds after repository Git identity is configured.

## Task 2: Time Utilities

**Files:**
- Create: `src/time.js`
- Create: `tests/time.test.js`

- [ ] **Step 1: Write failing tests**

Create `tests/time.test.js`:

```js
import { describe, expect, it } from "vitest";
import { isTimeInRange, parseHm } from "../src/time.js";

describe("parseHm", () => {
  it("parses HH:mm into minutes after midnight", () => {
    expect(parseHm("00:00")).toBe(0);
    expect(parseHm("03:05")).toBe(185);
    expect(parseHm("23:59")).toBe(1439);
  });

  it("rejects invalid time strings", () => {
    expect(() => parseHm("24:00")).toThrow("Invalid HH:mm time");
    expect(() => parseHm("3:00")).toThrow("Invalid HH:mm time");
    expect(() => parseHm("03:60")).toThrow("Invalid HH:mm time");
  });
});

describe("isTimeInRange", () => {
  it("includes boundary times", () => {
    expect(isTimeInRange("03:00", "03:00", "06:00")).toBe(true);
    expect(isTimeInRange("06:00", "03:00", "06:00")).toBe(true);
  });

  it("excludes times outside the range", () => {
    expect(isTimeInRange("02:59", "03:00", "06:00")).toBe(false);
    expect(isTimeInRange("06:01", "03:00", "06:00")).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm test -- tests/time.test.js`

Expected: FAIL because `src/time.js` does not exist.

- [ ] **Step 3: Implement time utilities**

Create `src/time.js`:

```js
const HM_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseHm(value) {
  if (typeof value !== "string") {
    throw new Error("Invalid HH:mm time");
  }

  const match = HM_PATTERN.exec(value);
  if (!match) {
    throw new Error("Invalid HH:mm time");
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

export function isTimeInRange(value, from, to) {
  const minutes = parseHm(value);
  return minutes >= parseHm(from) && minutes <= parseHm(to);
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- tests/time.test.js`

Expected: PASS.

- [ ] **Step 5: Commit time utilities**

Run:

```powershell
git add src/time.js tests/time.test.js
git commit -m "feat: add time range utilities"
```

## Task 3: Config Validation

**Files:**
- Create: `src/config.js`
- Create: `tests/config.test.js`

- [ ] **Step 1: Write failing tests**

Create `tests/config.test.js`:

```js
import { describe, expect, it } from "vitest";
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

describe("validateConfig", () => {
  it("accepts a valid config", () => {
    expect(validateConfig(validConfig)).toEqual(validConfig);
  });

  it("requires station names", () => {
    const config = structuredClone(validConfig);
    config.trip.departureStation = "";
    expect(() => validateConfig(config)).toThrow("trip.departureStation is required");
  });

  it("requires date as YYYY-MM-DD", () => {
    const config = structuredClone(validConfig);
    config.trip.date = "2026/06/01";
    expect(() => validateConfig(config)).toThrow("trip.date must be YYYY-MM-DD");
  });

  it("requires departure time from to be before or equal to departure time to", () => {
    const config = structuredClone(validConfig);
    config.trip.departureTimeFrom = "07:00";
    config.trip.departureTimeTo = "06:00";
    expect(() => validateConfig(config)).toThrow("trip.departureTimeFrom must be before or equal to trip.departureTimeTo");
  });

  it("requires conservative polling interval", () => {
    const config = structuredClone(validConfig);
    config.polling.intervalSeconds = 1;
    expect(() => validateConfig(config)).toThrow("polling.intervalSeconds must be at least 10");
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm test -- tests/config.test.js`

Expected: FAIL because `src/config.js` does not exist.

- [ ] **Step 3: Implement config validation**

Create `src/config.js`:

```js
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
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- tests/config.test.js tests/time.test.js`

Expected: PASS.

- [ ] **Step 5: Commit config validation**

Run:

```powershell
git add src/config.js tests/config.test.js
git commit -m "feat: validate automation config"
```

## Task 4: Row Parsing And Attempt State

**Files:**
- Create: `src/korail/row-parser.js`
- Create: `src/waitlist-state.js`
- Create: `tests/row-parser.test.js`
- Create: `tests/waitlist-state.test.js`

- [ ] **Step 1: Write row parser tests**

Create `tests/row-parser.test.js`:

```js
import { describe, expect, it } from "vitest";
import { parseCandidateFromText } from "../src/korail/row-parser.js";

describe("parseCandidateFromText", () => {
  it("extracts train type, number, departure time, and waitlist availability", () => {
    const candidate = parseCandidateFromText("KTX 123 서울 03:15 부산 05:50 매진 예약대기");
    expect(candidate).toEqual({
      id: "KTX-123-03:15",
      trainType: "KTX",
      trainNumber: "123",
      departureTime: "03:15",
      hasWaitlist: true,
      rawText: "KTX 123 서울 03:15 부산 05:50 매진 예약대기"
    });
  });

  it("marks rows without waitlist as unavailable", () => {
    const candidate = parseCandidateFromText("KTX 456 서울 04:20 부산 07:00 매진");
    expect(candidate.hasWaitlist).toBe(false);
    expect(candidate.id).toBe("KTX-456-04:20");
  });

  it("returns null when a row does not contain a departure time", () => {
    expect(parseCandidateFromText("광고 또는 안내 문구")).toBeNull();
  });
});
```

- [ ] **Step 2: Write attempt state tests**

Create `tests/waitlist-state.test.js`:

```js
import { describe, expect, it } from "vitest";
import { WaitlistState } from "../src/waitlist-state.js";

describe("WaitlistState", () => {
  it("tracks attempted candidate ids", () => {
    const state = new WaitlistState();
    expect(state.hasAttempted("KTX-123-03:15")).toBe(false);
    state.markAttempted("KTX-123-03:15");
    expect(state.hasAttempted("KTX-123-03:15")).toBe(true);
  });

  it("tracks completed candidate ids", () => {
    const state = new WaitlistState();
    state.markCompleted("KTX-123-03:15");
    expect(state.hasCompleted("KTX-123-03:15")).toBe(true);
    expect(state.summary()).toEqual({ attempted: 1, completed: 1 });
  });
});
```

- [ ] **Step 3: Run tests to verify failure**

Run: `npm test -- tests/row-parser.test.js tests/waitlist-state.test.js`

Expected: FAIL because modules do not exist.

- [ ] **Step 4: Implement row parser**

Create `src/korail/row-parser.js`:

```js
const TIME_PATTERN = /\b([01]\d|2[0-3]):([0-5]\d)\b/;
const TRAIN_PATTERN = /\b(KTX|KTX-산천|ITX|새마을|무궁화)\s*-?\s*(\d+)?/;

export function parseCandidateFromText(rawText) {
  const normalized = String(rawText ?? "").replace(/\s+/g, " ").trim();
  const timeMatch = TIME_PATTERN.exec(normalized);
  if (!timeMatch) {
    return null;
  }

  const trainMatch = TRAIN_PATTERN.exec(normalized);
  const trainType = trainMatch?.[1] ?? "UNKNOWN";
  const trainNumber = trainMatch?.[2] ?? "UNKNOWN";
  const departureTime = timeMatch[0];

  return {
    id: `${trainType}-${trainNumber}-${departureTime}`,
    trainType,
    trainNumber,
    departureTime,
    hasWaitlist: normalized.includes("예약대기"),
    rawText: normalized
  };
}
```

- [ ] **Step 5: Implement attempt state**

Create `src/waitlist-state.js`:

```js
export class WaitlistState {
  #attempted = new Set();
  #completed = new Set();

  hasAttempted(id) {
    return this.#attempted.has(id);
  }

  markAttempted(id) {
    this.#attempted.add(id);
  }

  hasCompleted(id) {
    return this.#completed.has(id);
  }

  markCompleted(id) {
    this.#attempted.add(id);
    this.#completed.add(id);
  }

  summary() {
    return {
      attempted: this.#attempted.size,
      completed: this.#completed.size
    };
  }
}
```

- [ ] **Step 6: Run tests to verify pass**

Run: `npm test -- tests/row-parser.test.js tests/waitlist-state.test.js`

Expected: PASS.

- [ ] **Step 7: Commit parser and state**

Run:

```powershell
git add src/korail/row-parser.js src/waitlist-state.js tests/row-parser.test.js tests/waitlist-state.test.js
git commit -m "feat: parse waitlist candidates"
```

## Task 5: Logging And Browser Launch

**Files:**
- Create: `src/logger.js`
- Create: `src/browser.js`
- Create: `tests/logger.test.js`

- [ ] **Step 1: Write logger tests**

Create `tests/logger.test.js`:

```js
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createLogger } from "../src/logger.js";

let tempDir;

afterEach(async () => {
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
  }
});

describe("createLogger", () => {
  it("writes timestamped log lines", async () => {
    tempDir = await mkdtemp(join(tmpdir(), "ktx-logs-"));
    const logger = await createLogger({ logDir: tempDir, now: () => new Date("2026-05-25T18:00:00.000Z") });
    await logger.info("search started", { attempt: 1 });

    const text = await readFile(logger.filePath, "utf8");
    expect(text).toContain("2026-05-25T18:00:00.000Z INFO search started");
    expect(text).toContain("\"attempt\":1");
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npm test -- tests/logger.test.js`

Expected: FAIL because `src/logger.js` does not exist.

- [ ] **Step 3: Implement logger**

Create `src/logger.js`:

```js
import { mkdir, appendFile } from "node:fs/promises";
import { join } from "node:path";

function stampForFile(date) {
  return date.toISOString().replace(/[:.]/g, "-");
}

export async function createLogger({ logDir = "logs", now = () => new Date() } = {}) {
  await mkdir(logDir, { recursive: true });
  const filePath = join(logDir, `run-${stampForFile(now())}.log`);

  async function write(level, message, meta) {
    const suffix = meta ? ` ${JSON.stringify(meta)}` : "";
    const line = `${now().toISOString()} ${level} ${message}${suffix}\n`;
    process.stdout.write(line);
    await appendFile(filePath, line, "utf8");
  }

  return {
    filePath,
    info: (message, meta) => write("INFO", message, meta),
    warn: (message, meta) => write("WARN", message, meta),
    error: (message, meta) => write("ERROR", message, meta)
  };
}
```

- [ ] **Step 4: Implement browser launcher**

Create `src/browser.js`:

```js
import { chromium } from "playwright";
import { join } from "node:path";
import { homedir } from "node:os";

export function defaultChromeProfilePath() {
  return join(homedir(), "AppData", "Local", "Google", "Chrome", "User Data");
}

export async function launchChromeContext(config, logger) {
  const userDataDir = config.chromeProfilePath?.trim() || defaultChromeProfilePath();
  await logger.info("launching chrome", { userDataDir });

  return chromium.launchPersistentContext(userDataDir, {
    channel: "chrome",
    headless: false,
    viewport: { width: 1400, height: 900 }
  });
}
```

- [ ] **Step 5: Run tests**

Run: `npm test -- tests/logger.test.js`

Expected: PASS.

- [ ] **Step 6: Commit logging and browser launch**

Run:

```powershell
git add src/logger.js src/browser.js tests/logger.test.js
git commit -m "feat: add logging and chrome launcher"
```

## Task 6: LetsKorail Page Adapter

**Files:**
- Create: `src/korail/selectors.js`
- Create: `src/korail/page.js`

- [ ] **Step 1: Create selector definitions**

Create `src/korail/selectors.js`:

```js
export const labels = {
  login: "로그인",
  logout: "로그아웃",
  waitlist: "예약대기",
  soldOut: "매진",
  complete: "완료",
  confirm: "확인",
  apply: "신청"
};

export const selectors = {
  body: "body",
  trainRows: "table tbody tr",
  waitlistAction: `text=${labels.waitlist}`,
  confirmButtons: [
    `role=button[name="${labels.confirm}"]`,
    `role=button[name="${labels.apply}"]`,
    `text=${labels.confirm}`,
    `text=${labels.apply}`
  ]
};
```

- [ ] **Step 2: Implement page adapter**

Create `src/korail/page.js`:

```js
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { isTimeInRange } from "../time.js";
import { parseCandidateFromText } from "./row-parser.js";
import { labels, selectors } from "./selectors.js";

export class KorailPage {
  constructor(page, config, logger) {
    this.page = page;
    this.config = config;
    this.logger = logger;
  }

  async open() {
    await this.page.goto(this.config.korailUrl, { waitUntil: "domcontentloaded" });
    await this.page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  }

  async ensureLoggedIn() {
    const bodyText = await this.page.locator(selectors.body).innerText({ timeout: 10000 });
    if (bodyText.includes(labels.logout)) {
      await this.logger.info("already logged in");
      return true;
    }

    if (!bodyText.includes(labels.login)) {
      await this.capture("login-state-unknown");
      throw new Error("Cannot determine login state");
    }

    await this.logger.info("login required; waiting for Chrome saved login/autofill");
    await this.page.getByText(labels.login).first().click({ timeout: 10000 }).catch(() => {});
    await this.page.waitForTimeout(3000);

    const afterText = await this.page.locator(selectors.body).innerText({ timeout: 10000 });
    if (!afterText.includes(labels.logout)) {
      await this.capture("login-required");
      throw new Error("Login was not completed through Chrome saved login/autofill");
    }

    return true;
  }

  async searchTrains() {
    await this.logger.info("manual selector calibration required before live search");
    await this.capture("search-calibration-required");
    throw new Error("Search form selectors must be calibrated against the live LetsKorail page");
  }

  async scanCandidates() {
    const rows = await this.page.locator(selectors.trainRows).all();
    const candidates = [];

    for (let index = 0; index < rows.length; index += 1) {
      const rawText = await rows[index].innerText().catch(() => "");
      const candidate = parseCandidateFromText(rawText);
      if (!candidate) {
        continue;
      }

      if (!isTimeInRange(candidate.departureTime, this.config.trip.departureTimeFrom, this.config.trip.departureTimeTo)) {
        continue;
      }

      candidates.push({ ...candidate, rowIndex: index });
    }

    return candidates;
  }

  async applyWaitlist(candidate) {
    const rows = await this.page.locator(selectors.trainRows).all();
    const row = rows[candidate.rowIndex];
    if (!row) {
      throw new Error(`Candidate row disappeared: ${candidate.id}`);
    }

    const waitlist = row.getByText(labels.waitlist, { exact: false }).first();
    await waitlist.click({ timeout: 10000 });

    for (const selector of selectors.confirmButtons) {
      const target = this.page.locator(selector).first();
      if (await target.isVisible().catch(() => false)) {
        await target.click({ timeout: 10000 });
        await this.page.waitForTimeout(1000);
      }
    }

    const bodyText = await this.page.locator(selectors.body).innerText({ timeout: 10000 });
    if (!bodyText.includes(labels.complete) && !bodyText.includes(labels.waitlist)) {
      await this.capture(`waitlist-result-${candidate.id}`);
      throw new Error(`Could not confirm waitlist result for ${candidate.id}`);
    }
  }

  async capture(name) {
    await mkdir("screenshots", { recursive: true });
    const filePath = join("screenshots", `${Date.now()}-${name}.png`);
    await this.page.screenshot({ path: filePath, fullPage: true });
    await this.logger.warn("screenshot captured", { filePath });
    return filePath;
  }
}
```

- [ ] **Step 3: Commit page adapter**

Run:

```powershell
git add src/korail/selectors.js src/korail/page.js
git commit -m "feat: add korail page adapter"
```

## Task 7: Main Orchestration

**Files:**
- Create: `src/main.js`

- [ ] **Step 1: Implement CLI orchestration**

Create `src/main.js`:

```js
import { loadConfig } from "./config.js";
import { createLogger } from "./logger.js";
import { launchChromeContext } from "./browser.js";
import { WaitlistState } from "./waitlist-state.js";
import { KorailPage } from "./korail/page.js";
import { isTimeInRange } from "./time.js";

function currentHm() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nextDelayMs(polling) {
  const jitter = polling.jitterSeconds ? Math.floor(Math.random() * polling.jitterSeconds * 1000) : 0;
  return polling.intervalSeconds * 1000 + jitter;
}

async function run() {
  const config = await loadConfig();
  const logger = await createLogger();
  const state = new WaitlistState();
  let context;

  try {
    await logger.info("run started", {
      route: `${config.trip.departureStation}-${config.trip.arrivalStation}`,
      date: config.trip.date,
      from: config.trip.departureTimeFrom,
      to: config.trip.departureTimeTo
    });

    context = await launchChromeContext(config, logger);
    const page = context.pages()[0] ?? await context.newPage();
    const korail = new KorailPage(page, config, logger);

    await korail.open();
    await korail.ensureLoggedIn();

    for (let attempt = 1; attempt <= config.polling.maxAttempts; attempt += 1) {
      if (!isTimeInRange(currentHm(), config.polling.runFrom, config.polling.runUntil)) {
        await logger.info("outside run window; stopping", { now: currentHm() });
        break;
      }

      await logger.info("search attempt", { attempt });
      await korail.searchTrains();
      const candidates = await korail.scanCandidates();
      await logger.info("candidates scanned", { count: candidates.length });

      for (const candidate of candidates) {
        if (!candidate.hasWaitlist || state.hasAttempted(candidate.id)) {
          continue;
        }

        state.markAttempted(candidate.id);
        await logger.info("applying waitlist", candidate);
        await korail.applyWaitlist(candidate);
        state.markCompleted(candidate.id);
        await logger.info("waitlist completed", candidate);
      }

      await sleep(nextDelayMs(config.polling));
    }

    await logger.info("run finished", state.summary());
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const logger = await createLogger();
    await logger.error("run failed", { message });
    process.exitCode = 1;
  } finally {
    await context?.close();
  }
}

run();
```

- [ ] **Step 2: Run unit tests**

Run: `npm test`

Expected: PASS.

- [ ] **Step 3: Run dry live startup**

Run: `npm start`

Expected: Chrome opens, LetsKorail loads, login state is detected, and the run stops at "Search form selectors must be calibrated against the live LetsKorail page" with a screenshot. This is expected until Task 8 calibrates selectors.

- [ ] **Step 4: Commit orchestration**

Run:

```powershell
git add src/main.js
git commit -m "feat: orchestrate waitlist automation"
```

## Task 8: Live LetsKorail Selector Calibration

**Files:**
- Modify: `src/korail/selectors.js`
- Modify: `src/korail/page.js`
- Optional Modify: `config.example.json`

- [ ] **Step 1: Inspect the live search page**

Run: `npm start`

Use the opened Chrome page to inspect the current LetsKorail search form. Identify selectors or labels for:

```text
departure station input
arrival station input
date input
time selector
passenger count selector
train type selector
search button
result rows
예약대기 action
confirmation buttons
completion text
```

- [ ] **Step 2: Replace calibration search implementation**

Modify `KorailPage.searchTrains()` in `src/korail/page.js` with calibrated selectors. The shape should remain:

```js
async searchTrains() {
  const { trip } = this.config;
  await this.page.locator(selectors.departureStation).fill(trip.departureStation);
  await this.page.locator(selectors.arrivalStation).fill(trip.arrivalStation);
  await this.page.locator(selectors.date).fill(trip.date);
  await this.page.locator(selectors.departureTime).selectOption(trip.departureTimeFrom);
  await this.page.locator(selectors.passengers).selectOption(String(trip.passengers));
  await this.page.locator(selectors.searchButton).click();
  await this.page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
}
```

Update `src/korail/selectors.js` to include the selector strings discovered in Step 1. For example, if the live page exposes stable `name` attributes, prefer those over positional CSS selectors:

```js
export const selectors = {
  body: "body",
  departureStation: "input[name='departureStation']",
  arrivalStation: "input[name='arrivalStation']",
  date: "input[name='departureDate']",
  departureTime: "select[name='departureTime']",
  passengers: "select[name='passengerCount']",
  searchButton: "button[type='submit']",
  trainRows: "table tbody tr",
  waitlistAction: `text=${labels.waitlist}`,
  confirmButtons: [
    `role=button[name="${labels.confirm}"]`,
    `role=button[name="${labels.apply}"]`,
    `text=${labels.confirm}`,
    `text=${labels.apply}`
  ]
};
```

These example selectors are a concrete starting point, not an assumption about the current LetsKorail DOM. They must be verified against the live page during Step 3. If any selector fails, replace it with the stable selector found in Step 1 before committing.

- [ ] **Step 3: Verify live search**

Run: `npm start`

Expected:

```text
INFO search attempt
INFO candidates scanned
```

No "Search form selectors must be calibrated" error should appear.

- [ ] **Step 4: Commit calibrated selectors**

Run:

```powershell
git add src/korail/selectors.js src/korail/page.js config.example.json
git commit -m "feat: calibrate letskorail selectors"
```

## Task 9: Final Verification

**Files:**
- Modify only if verification finds defects.

- [ ] **Step 1: Run all tests**

Run: `npm test`

Expected: PASS.

- [ ] **Step 2: Verify config example parses**

Run:

```powershell
Copy-Item config.example.json config.json -Force
npm start
```

Expected: Config loads. Chrome launches. If the real site requires manual verification or selectors are stale, the tool logs the reason and captures a screenshot.

- [ ] **Step 3: Review logs and screenshots**

Check the latest files under:

```text
logs/
screenshots/
```

Expected: logs include run start, login state, search attempts, candidate counts, waitlist attempts, and stop reason.

- [ ] **Step 4: Commit verification fixes**

If files changed during verification:

```powershell
git add <changed-files>
git commit -m "fix: finalize waitlist automation"
```

If no files changed, no commit is needed.

## Self-Review

- Spec coverage: The plan covers config input, Chrome profile launch, login/autofill handling, time-range scanning, all available waitlist applications, logging, screenshots, conservative polling, stop conditions, and tests.
- Placeholder scan: No placeholder tokens remain. Task 8 includes concrete example selectors and explicitly requires replacing any that fail live verification.
- Type consistency: Config fields, candidate fields, logger methods, and state methods are consistent across tasks.
