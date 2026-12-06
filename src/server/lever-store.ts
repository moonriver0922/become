import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { LeverExploration } from "../domain/lever";

export class LeverStore {
  readonly db: DatabaseSync;

  constructor(path = ".data/become.sqlite") {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 5000;
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS lever_explorations (
        id TEXT PRIMARY KEY,
        owner TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        payload TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_lever_explorations_owner_updated
        ON lever_explorations (owner, updated_at DESC);
    `);
  }

  list(owner: string): LeverExploration[] {
    const rows = this.db
      .prepare(
        "SELECT payload FROM lever_explorations WHERE owner = ? ORDER BY updated_at DESC, created_at DESC",
      )
      .all(owner) as { payload: string }[];
    return rows.map((r) => JSON.parse(r.payload) as LeverExploration);
  }

  get(id: string, owner: string): LeverExploration | null {
    const row = this.db
      .prepare("SELECT payload FROM lever_explorations WHERE id = ? AND owner = ?")
      .get(id, owner) as { payload: string } | undefined;
    return row ? (JSON.parse(row.payload) as LeverExploration) : null;
  }

  save(exploration: LeverExploration): LeverExploration {
    const stamped: LeverExploration = {
      ...exploration,
      updatedAt: Math.max(exploration.updatedAt, exploration.createdAt),
    };
    this.db
      .prepare(
        `INSERT INTO lever_explorations (id, owner, created_at, updated_at, payload)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           updated_at = excluded.updated_at,
           payload = excluded.payload
         WHERE lever_explorations.owner = excluded.owner`,
      )
      .run(
        stamped.id,
        stamped.owner,
        stamped.createdAt,
        stamped.updatedAt,
        JSON.stringify(stamped),
      );
    return stamped;
  }

  /**
   * Atomically re-reads the latest persisted exploration inside an IMMEDIATE
   * SQLite transaction, applies a synchronous field merge, and persists it so
   * concurrent async requests cannot overwrite each other with stale snapshots.
   */
  update(
    id: string,
    owner: string,
    updater: (current: LeverExploration) => LeverExploration,
  ): LeverExploration {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const current = this.get(id, owner);
      if (!current) {
        this.db.exec("ROLLBACK");
        throw Error("找不到这条问题记录。");
      }
      const next = updater(current);
      const saved = this.save(next);
      this.db.exec("COMMIT");
      return saved;
    } catch (err) {
      try {
        this.db.exec("ROLLBACK");
      } catch {}
      throw err;
    }
  }

  remove(id: string, owner: string): boolean {
    const res = this.db
      .prepare("DELETE FROM lever_explorations WHERE id = ? AND owner = ?")
      .run(id, owner);
    return Number(res.changes || 0) > 0;
  }

  close() {
    this.db.close();
  }
}
