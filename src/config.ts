import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import type { MemoryConfig } from "./types.js";

const CONFIG_DIR = join(homedir(), ".config", "opencode");
const CONFIG_PATH = join(CONFIG_DIR, "memory.jsonc");

function stripJsoncComments(input: string): string {
  return input
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

function parseConfig(): Partial<MemoryConfig> {
  if (!existsSync(CONFIG_PATH)) return {};
  try {
    return JSON.parse(stripJsoncComments(readFileSync(CONFIG_PATH, "utf-8"))) as Partial<MemoryConfig>;
  } catch {
    return {};
  }
}

mkdirSync(CONFIG_DIR, { recursive: true });

const fileConfig = parseConfig();

export const CONFIG: MemoryConfig = {
  dbPath: fileConfig.dbPath || join(CONFIG_DIR, "memory.db"),
  logFile: fileConfig.logFile || join(CONFIG_DIR, "opencode-memory.log"),
  maxMemories: fileConfig.maxMemories || 8,
  maxProjectMemories: fileConfig.maxProjectMemories || 8,
  maxProfileItems: fileConfig.maxProfileItems || 5,
  recentDaysForDynamicProfile: fileConfig.recentDaysForDynamicProfile || 14,
  enableFirstMessageInjection: fileConfig.enableFirstMessageInjection ?? true,
  enableKeywordNudge: fileConfig.enableKeywordNudge ?? true,
  keywordPatterns: fileConfig.keywordPatterns || [
    "remember",
    "save\\s+this",
    "don't\\s+forget",
    "ghi\\s+nh[oơ]",
    "nh[oơ]\\s+l[aà]",
    "đừng\\s+quên",
    "lưu\\s+lại"
  ],
  userContainerTag: fileConfig.userContainerTag,
  projectContainerTag: fileConfig.projectContainerTag,
};

export const CONFIG_PATHNAME = CONFIG_PATH;
export const CONFIG_DIRNAME = CONFIG_DIR;
