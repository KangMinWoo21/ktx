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
  const logger = await createLogger();
  let context;

  try {
    const config = await loadConfig();
    const state = new WaitlistState();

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
    await logger.error("run failed", { message });
    process.exitCode = 1;
  } finally {
    await context?.close();
  }
}

run();
