#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

const OPENCODE_CONFIG_DIR = join(homedir(), ".config", "opencode");
const OPENCODE_COMMAND_DIR = join(OPENCODE_CONFIG_DIR, "command");
const PUBLISHED_PLUGIN_NAME = "opencode-memory@latest";
const LOCAL_PLUGIN_NAME = `file://${dirname(dirname(fileURLToPath(import.meta.url)))}`;

const MEMORY_INIT_COMMAND = `---
description: Initialize local SQLite memory for this codebase
---

# Initialize Memory

You are initializing persistent local memory for this codebase.

Goals:
- Learn the stack, folder structure, and key commands
- Save durable project-specific knowledge with the \`memory\` tool
- Save user-wide preferences only if explicitly stated

Checklist:
1. Inspect package manifests and config files
2. Find build, dev, test, and lint commands
3. Identify architecture and conventions
4. Save each durable insight with \`memory(mode: "add", ...)\`
5. Keep memories concise and searchable

Suggested memory types:
- \`project-config\` for commands and tooling
- \`architecture\` for structure and data flow
- \`learned-pattern\` for conventions
- \`error-solution\` for recurring gotchas
`;

function stripJsoncComments(input: string): string {
  return input.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

function findOpencodeConfig(): string | null {
  const candidates = [join(OPENCODE_CONFIG_DIR, "opencode.jsonc"), join(OPENCODE_CONFIG_DIR, "opencode.json")];
  return candidates.find((path) => existsSync(path)) || null;
}

function addPluginToConfig(configPath: string, pluginRef: string): void {
  const content = readFileSync(configPath, "utf-8");
  const parsed = JSON.parse(stripJsoncComments(content)) as Record<string, unknown>;
  const plugin = Array.isArray(parsed.plugin) ? parsed.plugin as string[] : [];
  const filtered = plugin.filter((entry) => !String(entry).includes("opencode-memory") && !String(entry).includes("LocalMemory"));
  parsed.plugin = [...filtered, pluginRef];
  if (configPath.endsWith(".jsonc")) {
    writeFileSync(configPath, JSON.stringify(parsed, null, 2));
    return;
  }
  writeFileSync(configPath, JSON.stringify(parsed, null, 2));
}

function createConfig(pluginRef: string): void {
  mkdirSync(OPENCODE_CONFIG_DIR, { recursive: true });
  writeFileSync(join(OPENCODE_CONFIG_DIR, "opencode.jsonc"), JSON.stringify({ plugin: [pluginRef] }, null, 2));
}

function createCommand(): void {
  mkdirSync(OPENCODE_COMMAND_DIR, { recursive: true });
  writeFileSync(join(OPENCODE_COMMAND_DIR, "memory-init.md"), MEMORY_INIT_COMMAND);
}

function install(pluginRef: string): void {
  const configPath = findOpencodeConfig();
  if (configPath) addPluginToConfig(configPath, pluginRef);
  else createConfig(pluginRef);
  createCommand();
  console.log(`Installed opencode-memory with plugin ref: ${pluginRef}`);
  console.log("Restart OpenCode to load the plugin.");
}

function help(): void {
  console.log(`opencode-memory\n\nCommands:\n  install [--local]   Register the plugin and create /memory-init\n  setup [--local]     Alias for install\n  help                Show this message`);
}

const args = process.argv.slice(2);
const [command] = args;
const pluginRef = args.includes("--local") ? LOCAL_PLUGIN_NAME : PUBLISHED_PLUGIN_NAME;

if (!command || command === "help" || command === "--help" || command === "-h") {
  help();
} else if (command === "install" || command === "setup") {
  install(pluginRef);
} else {
  console.error(`Unknown command: ${command}`);
  help();
  process.exit(1);
}
