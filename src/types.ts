export type PromiseStatus = "open" | "kept" | "dropped";

export type PromiseRow = {
  id: string;
  who: string;
  what: string;
  due: string | null;
  status: PromiseStatus;
  source: string;
  createdAt: string;
  updatedAt: string;
};

export type CheckpointMeta = {
  id: string;
  comment: string;
  createdAt: string;
  hash: string;
  backend: "sprite" | "local";
};

export type ExtractedPromise = {
  who: string;
  what: string;
  due: string | null;
  source: string;
  action: "add" | "update";
};

export type LedgerState = {
  promises: PromiseRow[];
  checkpoints: CheckpointMeta[];
  snapshots: Record<string, PromiseRow[]>;
  nextCheckpoint: number;
  lastBriefing: {
    at: string;
    to: string;
    messageId: string | null;
    preview: string;
    sent: boolean;
    error?: string;
  } | null;
  lastExtract: {
    at: string;
    engine: "llm" | "fallback";
    note: string;
  } | null;
};

export type DiffEntry = {
  id: string;
  kind: "added" | "removed" | "changed";
  field?: string;
  before?: string | null;
  after?: string | null;
  who?: string;
  what?: string;
};

export type Proof = {
  onSprite: boolean;
  checkpointBackend: "sprite" | "local";
  spriteMount: string | null;
  env: { name: string; set: boolean }[];
  checkpoints: CheckpointMeta[];
  currentHash: string;
  comparedTo: string | null;
  entries: DiffEntry[];
  currentCount: number;
  checkpointCount: number | null;
  spriteCheckpoints: { id: string; comment?: string; createdAt?: string }[];
};

export const emptyState = (): LedgerState => ({
  promises: [],
  checkpoints: [],
  snapshots: {},
  nextCheckpoint: 1,
  lastBriefing: null,
  lastExtract: null,
});
