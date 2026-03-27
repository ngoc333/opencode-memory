# opencode-memory

Local-first persistent memory plugin for OpenCode using Bun and SQLite.

## Features

- Local SQLite storage via `bun:sqlite`
- `memory` tool with `add`, `search`, `list`, `forget`, `profile`, `help`
- First-message context injection
- Keyword nudges for "remember" / "ghi nho" style prompts
- `/memory-init` command for codebase onboarding

## Install

```bash
bun install
bun run build
bunx opencode-memory install
```

Restart OpenCode after installation.

## Config

Create `~/.config/opencode/memory.jsonc`:

```jsonc
{
  "dbPath": "~/.config/opencode/memory.db",
  "maxMemories": 8,
  "maxProjectMemories": 8,
  "maxProfileItems": 5,
  "recentDaysForDynamicProfile": 14,
  "enableFirstMessageInjection": true,
  "enableKeywordNudge": true
}
```

## Commands

- `memory(mode: "add", content: "...")`
- `memory(mode: "search", query: "...")`
- `memory(mode: "list")`
- `memory(mode: "forget", memoryId: "...")`
- `memory(mode: "profile")`

## Development

```bash
bun install
bun run typecheck
bun run build
```
