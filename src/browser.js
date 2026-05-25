import { createRequire } from "node:module";
import { join } from "node:path";
import { homedir } from "node:os";

const require = createRequire(import.meta.url);

function loadPlaywright() {
  try {
    return require("playwright");
  } catch (error) {
    try {
      return require("playwright-core");
    } catch {
      const nodeModules = process.env.KTX_NODE_MODULES;
      if (nodeModules) {
        try {
          return require(join(nodeModules, "playwright"));
        } catch {
          return require(join(nodeModules, ".pnpm", "playwright-core@1.60.0", "node_modules", "playwright-core"));
        }
      }
      throw error;
    }
  }
}

export function defaultChromeProfilePath() {
  return join(homedir(), "AppData", "Local", "Google", "Chrome", "User Data");
}

export async function launchChromeContext(config, logger) {
  const { chromium } = loadPlaywright();
  const userDataDir = config.chromeProfilePath?.trim() || defaultChromeProfilePath();
  await logger.info("launching chrome", { userDataDir });

  return chromium.launchPersistentContext(userDataDir, {
    channel: "chrome",
    headless: false,
    viewport: { width: 1400, height: 900 }
  });
}
