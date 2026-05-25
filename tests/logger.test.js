import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { createLogger } from "../src/logger.js";

let tempDir;

afterEach(async () => {
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
  }
});

test("createLogger writes timestamped log lines", async () => {
  tempDir = await mkdtemp(join(tmpdir(), "ktx-logs-"));
  const logger = await createLogger({
    logDir: tempDir,
    now: () => new Date("2026-05-25T18:00:00.000Z")
  });
  await logger.info("search started", { attempt: 1 });

  const text = await readFile(logger.filePath, "utf8");
  assert.match(text, /2026-05-25T18:00:00.000Z INFO search started/);
  assert.match(text, /"attempt":1/);
});
