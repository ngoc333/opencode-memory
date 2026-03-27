CREATE TABLE IF NOT EXISTS migrations (
  version TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  type TEXT,
  content TEXT NOT NULL,
  summary TEXT NOT NULL,
  project_tag TEXT,
  user_tag TEXT,
  session_id TEXT,
  metadata_json TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE VIRTUAL TABLE IF NOT EXISTS memory_fts USING fts5(
  id UNINDEXED,
  content,
  summary,
  tokenize = 'unicode61'
);

CREATE TABLE IF NOT EXISTS profiles (
  scope_key TEXT PRIMARY KEY,
  static_facts_json TEXT NOT NULL,
  dynamic_facts_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_memories_scope_created_at ON memories(scope, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_memories_project_tag ON memories(project_tag);
CREATE INDEX IF NOT EXISTS idx_memories_user_tag ON memories(user_tag);
