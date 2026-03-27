import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

import { Database } from "bun:sqlite";

import { CONFIG } from "../config.js";

mkdirSync(dirname(CONFIG.dbPath), { recursive: true });

export const db = new Database(CONFIG.dbPath, { create: true, strict: true });

db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");
