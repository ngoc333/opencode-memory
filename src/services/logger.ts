import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

import { CONFIG } from "../config.js";

export function log(message: string, details?: unknown): void {
  try {
    mkdirSync(dirname(CONFIG.logFile), { recursive: true });
    const line = `${new Date().toISOString()} ${message}${details ? ` ${JSON.stringify(details)}` : ""}\n`;
    appendFileSync(CONFIG.logFile, line, "utf-8");
  } catch {
    // ignore logging failures
  }
}
