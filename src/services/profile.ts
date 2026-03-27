import { CONFIG } from "../config.js";
import type { MemoryRecord } from "../types.js";
import { normalizeText } from "./normalize.js";
import { listAllForProfile, rebuildProfileSnapshot } from "./search.js";

function unique(strings: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of strings) {
    const key = normalizeText(value);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(value.trim());
  }
  return result;
}

function isRecent(memory: MemoryRecord): boolean {
  const ageMs = Date.now() - Date.parse(memory.createdAt);
  return ageMs <= CONFIG.recentDaysForDynamicProfile * 86400000;
}

export function buildProfile(userTag: string, projectTag: string): { static: string[]; dynamic: string[] } {
  const all = listAllForProfile(userTag, projectTag);
  const staticFacts = unique(
    all
      .filter((memory) => memory.scope === "user" && (memory.type === "preference" || memory.type === "learned-pattern" || memory.type === "project-config"))
      .map((memory) => memory.summary)
  ).slice(0, CONFIG.maxProfileItems);

  const dynamicFacts = unique(
    all
      .filter((memory) => isRecent(memory) && (memory.type === "conversation" || memory.type === "project-config" || memory.type === "architecture" || memory.type === "learned-pattern"))
      .map((memory) => memory.summary)
  ).slice(0, CONFIG.maxProfileItems);

  rebuildProfileSnapshot(userTag, { static: staticFacts, dynamic: dynamicFacts });
  return { static: staticFacts, dynamic: dynamicFacts };
}
