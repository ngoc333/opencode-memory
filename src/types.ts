export type MemoryScope = "user" | "project";

export type MemoryType =
  | "project-config"
  | "architecture"
  | "error-solution"
  | "preference"
  | "learned-pattern"
  | "conversation";

export interface MemoryRecord {
  id: string;
  scope: MemoryScope;
  type: MemoryType | null;
  content: string;
  summary: string;
  projectTag: string | null;
  userTag: string | null;
  sessionID: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface SearchResult extends MemoryRecord {
  score: number;
}

export interface ProfileSnapshot {
  static: string[];
  dynamic: string[];
  updatedAt: string;
}

export interface PluginTags {
  user: string;
  project: string;
}

export interface MemoryConfig {
  dbPath: string;
  logFile: string;
  maxMemories: number;
  maxProjectMemories: number;
  maxProfileItems: number;
  recentDaysForDynamicProfile: number;
  enableFirstMessageInjection: boolean;
  enableKeywordNudge: boolean;
  keywordPatterns: string[];
  userContainerTag?: string;
  projectContainerTag?: string;
}
