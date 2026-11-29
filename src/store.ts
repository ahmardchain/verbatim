import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { gunzipSync, gzipSync } from "node:zlib";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import type { CheckpointMeta, DiffEntry, LedgerState, PromiseRow, Proof } from "./types.js";
import { emptyState } from "./types.js";

const execFileAsync = promisify(execFile);

export function dataDir(): string {
  return resolve(process.env.DATA_DIR || join(process.cwd(), "data"));
}

export function onSprite(): boolean {
  return existsSync("/.sprite") || process.env.VERBATIM_FORCE_SPRITE === "1";
}

export function spriteMount(): string | null {
  const p = "/.sprite/checkpoints";
  return existsSync(p) ? p : null;
}

function statePath(): string {
  return join(dataDir(), "ledger.json");
}

function snapDir(id: string): string {
  return join(dataDir(), "checkpoints", id);
}

export function hashState(state: LedgerState): string {
  const body = {
    promises: state.promises
      .slice()
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((p) => ({
        id: p.id,
        who: p.who,
        what: p.what,
        due: p.due,
        status: p.status,
      })),
  };
  return createHash("sha256").update(JSON.stringify(body)).digest("hex").slice(0, 16);
}

function ensureDir(p: string) {
  mkdirSync(p, { recursive: true });
}

export function loadState(): LedgerState {
  const fromDb = loadSqlite();
  if (fromDb) return fromDb;
  const p = statePath();
  if (!existsSync(p)) return emptyState();
  try {
    const raw = JSON.parse(readFileSync(p, "utf8")) as LedgerState;
    return {
      ...emptyState(),
      ...raw,
      promises: raw.promises || [],
      checkpoints: raw.checkpoints || [],
      snapshots: raw.snapshots || {},
      nextCheckpoint: raw.nextCheckpoint || 1,
    };
  } catch {
    return emptyState();
  }
}

function dbPath(): string {
  return join(dataDir(), "verbatim.db");
}

function saveSqlite(state: LedgerState) {
  try {
    ensureDir(dataDir());
    const db = new DatabaseSync(dbPath());
    db.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
    db.prepare("INSERT OR REPLACE INTO kv(k, v) VALUES (?, ?)").run("ledger", JSON.stringify(state));
    db.close();
  } catch (err) {
    // JSON file remains the portable fallback (e.g. some serverless runtimes).
    console.warn("sqlite save skipped:", err instanceof Error ? err.message : err);
  }
}

function loadSqlite(): LedgerState | null {
  try {
    if (!existsSync(dbPath())) return null;
    const db = new DatabaseSync(dbPath(), { readOnly: true });
    const row = db.prepare("SELECT v FROM kv WHERE k = ?").get("ledger") as { v?: string } | undefined;
    db.close();
    if (!row?.v) return null;
    const raw = JSON.parse(row.v) as LedgerState;
    return {
      ...emptyState(),
      ...raw,
      promises: raw.promises || [],
      checkpoints: raw.checkpoints || [],
      snapshots: raw.snapshots || {},
      nextCheckpoint: raw.nextCheckpoint || 1,
    };
  } catch {
    return null;
  }
}

export function saveState(state: LedgerState) {
  ensureDir(dirname(statePath()));
  writeFileSync(statePath(), JSON.stringify(state, null, 2));
  saveSqlite(state);
}

export function resetState(): LedgerState {
  const dir = dataDir();
  if (existsSync(join(dir, "checkpoints"))) {
    rmSync(join(dir, "checkpoints"), { recursive: true, force: true });
  }
  if (existsSync(join(dir, "ledger.json"))) rmSync(join(dir, "ledger.json"), { force: true });
  if (existsSync(join(dir, "verbatim.db"))) rmSync(join(dir, "verbatim.db"), { force: true });
  const state = emptyState();
  saveState(state);
  return state;
}

async function tryCmd(command: string, args: string[]): Promise<boolean> {
  try {
    await execFileAsync(command, args, { timeout: 20_000 });
    return true;
  } catch {
    return false;
  }
}

async function trySpriteCheckpoint(comment: string): Promise<boolean> {
  if (!onSprite()) return false;
  if (await tryCmd("sprite-env", ["checkpoints", "create", "--comment", comment])) return true;
  if (await tryCmd("sprite", ["checkpoint", "create", "--comment", comment])) return true;
  try {
    const sock = "/.sprite/api.sock";
    if (!existsSync(sock)) return false;
    await execFileAsync(
      "curl",
      [
        "--unix-socket", sock,
        "-sS",
        "-X", "POST",
        "-H", "Content-Type: application/json",
        "-d", JSON.stringify({ comment }),
        "http://sprite/v1/checkpoint",
      ],
      { timeout: 20_000 },
    );
    return true;
  } catch {
    return false;
  }
}

export async function checkpoint(
  state: LedgerState,
  comment: string,
): Promise<CheckpointMeta> {
  const id = `v${state.nextCheckpoint}`;
  const backend = (await trySpriteCheckpoint(comment)) ? "sprite" : "local";
  const meta: CheckpointMeta = {
    id,
    comment,
    createdAt: new Date().toISOString(),
    hash: hashState(state),
    backend,
  };
  state.snapshots = state.snapshots || {};
  state.snapshots[id] = state.promises.map((row) => ({ ...row }));
  const dir = snapDir(id);
  ensureDir(dir);
  writeFileSync(join(dir, "meta.json"), JSON.stringify(meta, null, 2));
  state.checkpoints.push(meta);
  state.nextCheckpoint += 1;
  saveState(state);
  writeFileSync(join(dir, "ledger.json"), JSON.stringify(state, null, 2));
  return meta;
}

function readSnapshot(id: string, current?: LedgerState): LedgerState | null {
  if (current?.snapshots?.[id]) {
    return {
      ...emptyState(),
      promises: current.snapshots[id].map((row) => ({ ...row })),
    };
  }
  const mount = spriteMount();
  const relative = statePath().replace(/^\//, "");
  const candidates = [
    mount ? join(mount, id, statePath()) : "",
    mount ? join(mount, id, relative) : "",
    mount ? join(mount, id, "data", "ledger.json") : "",
    mount ? join(mount, id, dbPath()) : "",
    mount ? join(mount, id, "data", "verbatim.db") : "",
    join(snapDir(id), "ledger.json"),
  ].filter(Boolean);
  for (const p of candidates) {
    if (existsSync(p)) {
      try {
        if (p.endsWith(".db")) {
          const db = new DatabaseSync(p, { readOnly: true });
          const row = db.prepare("SELECT v FROM kv WHERE k = ?").get("ledger") as { v?: string } | undefined;
          db.close();
          if (row?.v) return JSON.parse(row.v) as LedgerState;
          continue;
        }
        return JSON.parse(readFileSync(p, "utf8")) as LedgerState;
      } catch {
        continue;
      }
    }
  }
  return null;
}

export function lastCheckpoint(state: LedgerState): CheckpointMeta | null {
  return state.checkpoints.at(-1) || null;
}

export function diffAgainst(state: LedgerState, id: string): DiffEntry[] {
  const snap = readSnapshot(id, state);
  if (!snap) return [];
  const entries: DiffEntry[] = [];
  const now = new Map(state.promises.map((p) => [p.id, p]));
  const then = new Map((snap.promises || []).map((p) => [p.id, p]));
  for (const [id_, prev] of then) {
    const cur = now.get(id_);
    if (!cur) {
      entries.push({
        id: id_,
        kind: "removed",
        who: prev.who,
        what: prev.what,
        before: `${prev.who} — ${prev.what}${prev.due ? ` (due ${prev.due})` : ""}`,
        after: null,
      });
      continue;
    }
    for (const field of ["who", "what", "due", "status"] as const) {
      if (cur[field] !== prev[field]) {
        entries.push({
          id: id_,
          kind: "changed",
          field,
          who: cur.who,
          what: cur.what,
          before: prev[field],
          after: cur[field],
        });
      }
    }
  }
  for (const [id_, cur] of now) {
    if (!then.has(id_)) {
      entries.push({
        id: id_,
        kind: "added",
        who: cur.who,
        what: cur.what,
        before: null,
        after: `${cur.who} — ${cur.what}${cur.due ? ` (due ${cur.due})` : ""}`,
      });
    }
  }
  return entries;
}

export function restore(state: LedgerState, id: string): LedgerState {
  const snap = readSnapshot(id, state);
  if (!snap) throw new Error(`Checkpoint ${id} was not found`);
  // Keep the checkpoint list (history of the running agent) but rewind promises.
  const next: LedgerState = {
    ...state,
    promises: (snap.promises || []).map((p) => ({ ...p })),
    lastExtract: state.lastExtract,
    lastBriefing: state.lastBriefing,
  };
  saveState(next);
  return next;
}

export function envProof(): { name: string; set: boolean }[] {
  const names = [
    "OPENROUTER_API_KEY",
    "AGENTMAIL_API_KEY",
    "AGENTMAIL_INBOX",
    "BRIEFING_TO",
    "SPRITES_GATEWAY",
    "SPRITES_TOKEN",
    "DATA_DIR",
    "PORT",
  ];
  return names.map((name) => ({ name, set: Boolean(process.env[name]) }));
}

export function buildProof(state: LedgerState, compareId?: string | null): Proof {
  const last = compareId || lastCheckpoint(state)?.id || null;
  const snap = last ? readSnapshot(last, state) : null;
  return {
    onSprite: onSprite(),
    checkpointBackend: onSprite() && spriteMount() ? "sprite" : "local",
    spriteMount: spriteMount(),
    env: envProof(),
    checkpoints: state.checkpoints,
    currentHash: hashState(state),
    comparedTo: last,
    entries: last ? diffAgainst(state, last) : [],
    currentCount: state.promises.length,
    checkpointCount: snap ? snap.promises.length : null,
  };
}

export function serializeState(state: LedgerState): string {
  return gzipSync(Buffer.from(JSON.stringify(state), "utf8")).toString("base64url");
}

export function deserializeState(raw: string): LedgerState | null {
  try {
    const json = gunzipSync(Buffer.from(raw, "base64url")).toString("utf8");
    const parsed = JSON.parse(json) as LedgerState;
    return {
      ...emptyState(),
      ...parsed,
      promises: parsed.promises || [],
      checkpoints: parsed.checkpoints || [],
      snapshots: parsed.snapshots || {},
      nextCheckpoint: parsed.nextCheckpoint || 1,
    };
  } catch {
    return null;
  }
}
