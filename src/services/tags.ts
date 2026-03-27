import { createHash } from "node:crypto";
import { homedir, userInfo } from "node:os";

import { CONFIG } from "../config.js";
import type { PluginTags } from "../types.js";

function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

function tryGitEmail(directory: string): string | null {
  try {
    const proc = Bun.spawnSync(["git", "config", "user.email"], {
      cwd: directory,
      stdout: "pipe",
      stderr: "ignore",
    });
    if (proc.exitCode !== 0) return null;
    const email = new TextDecoder().decode(proc.stdout).trim();
    return email || null;
  } catch {
    return null;
  }
}

export function getTags(directory: string): PluginTags {
  const userTag = CONFIG.userContainerTag
    || `opencode_user_${hash(tryGitEmail(directory) || `${userInfo().username}:${homedir()}`)}`;
  const projectTag = CONFIG.projectContainerTag || `opencode_project_${hash(directory)}`;

  return { user: userTag, project: projectTag };
}
