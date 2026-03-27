import { db } from "../db/client.js";
import { CONFIG } from "../config.js";
import type { MemoryRecord, MemoryScope, MemoryType, SearchResult } from "../types.js";

function escapeFtsQuery(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => `"${token.replace(/"/g, "")}"`)
    .join(" OR ");
}

function rowToMemory(row: Record<string, unknown>): MemoryRecord {
  return {
    id: String(row.id),
    scope: row.scope as MemoryScope,
    type: (row.type as MemoryType | null) || null,
    content: String(row.content),
    summary: String(row.summary),
    projectTag: row.project_tag ? String(row.project_tag) : null,
    userTag: row.user_tag ? String(row.user_tag) : null,
    sessionID: row.session_id ? String(row.session_id) : null,
    metadata: row.metadata_json ? JSON.parse(String(row.metadata_json)) as Record<string, unknown> : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    deletedAt: row.deleted_at ? String(row.deleted_at) : null,
  };
}

export function addMemory(params: {
  id: string;
  scope: MemoryScope;
  type?: MemoryType;
  content: string;
  summary: string;
  projectTag: string;
  userTag: string;
  sessionID?: string;
  metadata?: Record<string, unknown>;
}): MemoryRecord {
  const now = new Date().toISOString();
  db.query(
    `INSERT INTO memories(id, scope, type, content, summary, project_tag, user_tag, session_id, metadata_json, created_at, updated_at, deleted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
  ).run(
    params.id,
    params.scope,
    params.type ?? null,
    params.content,
    params.summary,
    params.projectTag,
    params.userTag,
    params.sessionID ?? null,
    params.metadata ? JSON.stringify(params.metadata) : null,
    now,
    now,
  );
  db.query("INSERT INTO memory_fts(id, content, summary) VALUES (?, ?, ?)").run(params.id, params.content, params.summary);
  return getMemoryById(params.id)!;
}

export function getMemoryById(id: string): MemoryRecord | null {
  const row = db.query("SELECT * FROM memories WHERE id = ? AND deleted_at IS NULL").get(id) as Record<string, unknown> | null;
  return row ? rowToMemory(row) : null;
}

export function listMemories(scope: MemoryScope, tag: string, limit = 20): MemoryRecord[] {
  const column = scope === "user" ? "user_tag" : "project_tag";
  const rows = db.query(
    `SELECT * FROM memories WHERE scope = ? AND ${column} = ? AND deleted_at IS NULL ORDER BY datetime(created_at) DESC LIMIT ?`
  ).all(scope, tag, limit) as Record<string, unknown>[];
  return rows.map(rowToMemory);
}

export function forgetMemory(id: string): boolean {
  const now = new Date().toISOString();
  const result = db.query("UPDATE memories SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL").run(now, now, id);
  db.query("DELETE FROM memory_fts WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

export function searchMemories(params: {
  query: string;
  userTag: string;
  projectTag: string;
  scope?: MemoryScope;
  limit?: number;
}): SearchResult[] {
  const matchQuery = escapeFtsQuery(params.query);
  if (!matchQuery) return [];
  const rows = db.query(
    `SELECT m.*, bm25(memory_fts, 10.0, 4.0) AS rank
     FROM memory_fts
     JOIN memories m ON m.id = memory_fts.id
     WHERE memory_fts MATCH ? AND m.deleted_at IS NULL`
  ).all(matchQuery) as Array<Record<string, unknown>>;

  const scored = rows
    .filter((row) => {
      if (!params.scope) return row.user_tag === params.userTag || row.project_tag === params.projectTag;
      return params.scope === "user" ? row.user_tag === params.userTag : row.project_tag === params.projectTag;
    })
    .map((row) => {
      const memory = rowToMemory(row);
      let score = Math.abs(Number(row.rank) || 0);
      if (memory.projectTag === params.projectTag) score += 2;
      if (memory.userTag === params.userTag) score += 1;
      const ageMs = Date.now() - Date.parse(memory.createdAt);
      const ageDays = Math.max(ageMs / 86400000, 0);
      score += Math.max(0, 2 - ageDays / 14);
      return { ...memory, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, params.limit || CONFIG.maxMemories);
}

export function rebuildProfileSnapshot(scopeKey: string, snapshot: { static: string[]; dynamic: string[] }): void {
  const now = new Date().toISOString();
  db.query(
    `INSERT INTO profiles(scope_key, static_facts_json, dynamic_facts_json, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(scope_key) DO UPDATE SET static_facts_json = excluded.static_facts_json, dynamic_facts_json = excluded.dynamic_facts_json, updated_at = excluded.updated_at`
  ).run(scopeKey, JSON.stringify(snapshot.static), JSON.stringify(snapshot.dynamic), now);
}

export function getProfileSnapshot(scopeKey: string): { static: string[]; dynamic: string[]; updatedAt: string } | null {
  const row = db.query("SELECT * FROM profiles WHERE scope_key = ?").get(scopeKey) as Record<string, unknown> | null;
  if (!row) return null;
  return {
    static: JSON.parse(String(row.static_facts_json)) as string[],
    dynamic: JSON.parse(String(row.dynamic_facts_json)) as string[],
    updatedAt: String(row.updated_at),
  };
}

export function listAllForProfile(userTag: string, projectTag?: string): MemoryRecord[] {
  const rows = db.query(
    `SELECT * FROM memories
     WHERE deleted_at IS NULL
       AND (user_tag = ? OR project_tag = ?)
     ORDER BY datetime(created_at) DESC`
  ).all(userTag, projectTag ?? "") as Record<string, unknown>[];
  return rows.map(rowToMemory);
}
