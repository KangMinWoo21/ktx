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
    const { trip } = this.config;
    await this.page.locator(selectors.departureStation).fill(trip.departureStation);
    await this.page.locator(selectors.arrivalStation).fill(trip.arrivalStation);
    await this.page.locator(selectors.date).fill(trip.date);
    await this.page.locator(selectors.departureTime).selectOption(trip.departureTimeFrom);
    await this.page.locator(selectors.passengers).selectOption(String(trip.passengers));
    await this.page.locator(selectors.searchButton).click();
    await this.page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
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
