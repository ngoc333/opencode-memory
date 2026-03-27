import type { Plugin, PluginInput } from "@opencode-ai/plugin";
import { tool } from "@opencode-ai/plugin";
import type { Part } from "@opencode-ai/sdk";

import { CONFIG } from "./config.js";
import { runMigrations } from "./db/migrate.js";
import { formatContextForPrompt } from "./services/context.js";
import { hasMemoryKeyword, MEMORY_NUDGE_MESSAGE } from "./services/keywords.js";
import { log } from "./services/logger.js";
import { buildProfile } from "./services/profile.js";
import { containsSecret, isFullyPrivate, stripPrivateContent } from "./services/privacy.js";
import { addMemory, forgetMemory, listMemories, searchMemories } from "./services/search.js";
import { summarizeContent } from "./services/normalize.js";
import { getTags } from "./services/tags.js";
import type { MemoryScope, MemoryType } from "./types.js";

runMigrations();

function helpResponse(): string {
  return JSON.stringify({
    success: true,
    commands: [
      { mode: "add", args: ["content", "type?", "scope?", "metadata?"] },
      { mode: "search", args: ["query", "scope?", "limit?"] },
      { mode: "list", args: ["scope?", "limit?"] },
      { mode: "forget", args: ["memoryId"] },
      { mode: "profile", args: ["query?"] },
    ],
  });
}

export const OpenCodeMemoryPlugin: Plugin = async (ctx: PluginInput) => {
  const injectedSessions = new Set<string>();
  const tags = getTags(ctx.directory);
  log("plugin-init", { directory: ctx.directory, tags });

  return {
    "chat.message": async (input, output) => {
      try {
        const textParts = output.parts.filter((part): part is Part & { type: "text"; text: string } => part.type === "text");
        if (textParts.length === 0) return;
        const userMessage = textParts.map((part) => part.text).join("\n").trim();
        if (!userMessage) return;

        if (CONFIG.enableKeywordNudge && hasMemoryKeyword(userMessage)) {
          output.parts.push({
            id: `prt_memory-nudge-${Date.now()}`,
            sessionID: input.sessionID,
            messageID: output.message.id,
            type: "text",
            text: MEMORY_NUDGE_MESSAGE,
            synthetic: true,
          });
        }

        if (!CONFIG.enableFirstMessageInjection || injectedSessions.has(input.sessionID)) return;
        injectedSessions.add(input.sessionID);

        const profile = buildProfile(tags.user, tags.project);
        const projectMemories = listMemories("project", tags.project, CONFIG.maxProjectMemories).map((memory) => ({ ...memory, score: 1 }));
        const relevantMemories = searchMemories({
          query: userMessage,
          userTag: tags.user,
          projectTag: tags.project,
          limit: CONFIG.maxMemories,
        });
        const context = formatContextForPrompt(profile, projectMemories, relevantMemories);
        if (!context) return;

        output.parts.unshift({
          id: `prt_memory-context-${Date.now()}`,
          sessionID: input.sessionID,
          messageID: output.message.id,
          type: "text",
          text: context,
          synthetic: true,
        });
      } catch (error) {
        log("chat.message-error", { error: String(error) });
      }
    },
    tool: {
      memory: tool({
        description: "Local persistent memory for OpenCode backed by SQLite.",
        args: {
          mode: tool.schema.enum(["help", "add", "search", "list", "forget", "profile"]).optional(),
          content: tool.schema.string().optional(),
          query: tool.schema.string().optional(),
          type: tool.schema.enum(["project-config", "architecture", "error-solution", "preference", "learned-pattern", "conversation"]).optional(),
          scope: tool.schema.enum(["user", "project"]).optional(),
          memoryId: tool.schema.string().optional(),
          limit: tool.schema.number().optional(),
        },
        async execute(args: {
          mode?: string;
          content?: string;
          query?: string;
          type?: MemoryType;
          scope?: MemoryScope;
          memoryId?: string;
          limit?: number;
        }) {
          try {
            const mode = args.mode || "help";
            if (mode === "help") return helpResponse();

            if (mode === "add") {
              if (!args.content) return JSON.stringify({ success: false, error: "content is required" });
              if (containsSecret(args.content)) return JSON.stringify({ success: false, error: "content appears to contain a secret" });
              if (isFullyPrivate(args.content)) return JSON.stringify({ success: false, error: "content is fully private" });

              const content = stripPrivateContent(args.content);
              const scope = args.scope || "project";
              const memory = addMemory({
                id: crypto.randomUUID(),
                scope,
                type: args.type,
                content,
                summary: summarizeContent(content),
                projectTag: tags.project,
                userTag: tags.user,
              });
              return JSON.stringify({ success: true, memory });
            }

            if (mode === "search") {
              if (!args.query) return JSON.stringify({ success: false, error: "query is required" });
              const results = searchMemories({
                query: args.query,
                scope: args.scope,
                userTag: tags.user,
                projectTag: tags.project,
                limit: args.limit,
              });
              return JSON.stringify({ success: true, query: args.query, count: results.length, results });
            }

            if (mode === "list") {
              const scope = args.scope || "project";
              const list = listMemories(scope, scope === "user" ? tags.user : tags.project, args.limit || 20);
              return JSON.stringify({ success: true, scope, count: list.length, memories: list });
            }

            if (mode === "forget") {
              if (!args.memoryId) return JSON.stringify({ success: false, error: "memoryId is required" });
              const ok = forgetMemory(args.memoryId);
              return JSON.stringify({ success: ok, memoryId: args.memoryId, removed: ok });
            }

            if (mode === "profile") {
              const profile = buildProfile(tags.user, tags.project);
              const related = args.query
                ? searchMemories({ query: args.query, userTag: tags.user, projectTag: tags.project, limit: args.limit || 5 })
                : [];
              return JSON.stringify({ success: true, profile, related });
            }

            return JSON.stringify({ success: false, error: `unknown mode: ${mode}` });
          } catch (error) {
            log("tool-error", { error: String(error) });
            return JSON.stringify({ success: false, error: error instanceof Error ? error.message : String(error) });
          }
        },
      }),
    },
  };
};

export default OpenCodeMemoryPlugin;
