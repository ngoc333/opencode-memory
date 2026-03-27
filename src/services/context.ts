import { CONFIG } from "../config.js";
import type { SearchResult } from "../types.js";

export function formatContextForPrompt(profile: { static: string[]; dynamic: string[] }, projectMemories: SearchResult[], relevantMemories: SearchResult[]): string {
  const staticItems = profile.static.slice(0, CONFIG.maxProfileItems).map((item) => `- ${item}`);
  const dynamicItems = profile.dynamic.slice(0, CONFIG.maxProfileItems).map((item) => `- ${item}`);
  const projectItems = projectMemories.slice(0, CONFIG.maxProjectMemories).map((memory) => `- [${memory.type || "memory"}] ${memory.summary}`);
  const relevantItems = relevantMemories.slice(0, CONFIG.maxMemories).map((memory) => `- [${memory.type || "memory"}] ${memory.summary}`);

  if (staticItems.length === 0 && dynamicItems.length === 0 && projectItems.length === 0 && relevantItems.length === 0) {
    return "";
  }

  return [
    "[OPENCODE MEMORY]",
    "",
    "User Profile:",
    ...(staticItems.length ? staticItems : ["- None yet"]),
    ...(dynamicItems.length ? ["", "Recent Context:", ...dynamicItems] : []),
    ...(projectItems.length ? ["", "Project Knowledge:", ...projectItems] : []),
    ...(relevantItems.length ? ["", "Relevant Memories:", ...relevantItems] : []),
  ].join("\n");
}
