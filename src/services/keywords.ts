import { CONFIG } from "../config.js";

const CODE_BLOCK_PATTERN = /```[\s\S]*?```/g;
const INLINE_CODE_PATTERN = /`[^`]+`/g;
const MEMORY_KEYWORD_PATTERN = new RegExp(`\\b(${CONFIG.keywordPatterns.join("|")})\\b`, "i");

function stripCode(input: string): string {
  return input.replace(CODE_BLOCK_PATTERN, " ").replace(INLINE_CODE_PATTERN, " ");
}

export function hasMemoryKeyword(input: string): boolean {
  return MEMORY_KEYWORD_PATTERN.test(stripCode(input));
}

export const MEMORY_NUDGE_MESSAGE = `[MEMORY TRIGGER DETECTED]\nThe user wants this saved. You MUST call the \`memory\` tool with \`mode: "add"\`.\n\nStore only the durable, useful fact. Use scope \`project\` for repo-specific knowledge and scope \`user\` for cross-project preferences.`;
