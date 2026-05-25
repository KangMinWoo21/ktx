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
