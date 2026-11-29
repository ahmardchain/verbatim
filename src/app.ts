import { Hono } from "hono";
import { applyExtract, extractPromises } from "./extract.js";
import { sendBriefing, listNewMessages, mailConfigured, formatBriefing } from "./mail.js";
import { RECAP_ONE, RECAP_TWO } from "./demo.js";
import { APP_JS, homePage, proofPage } from "./pages.js";
import { getCookie, setCookie } from "hono/cookie";
import {
  buildProof,
  checkpoint,
  deserializeState,
  lastCheckpoint,
  loadState,
  resetState,
  restore,
  saveState,
  serializeState,
  listSpriteCheckpoints,
} from "./store.js";
import type { LedgerState } from "./types.js";

if (process.env.VERCEL && !process.env.DATA_DIR) {
  process.env.DATA_DIR = "/tmp/verbatim";
}

type Vars = { ledger: LedgerState };
export const app = new Hono<{ Variables: Vars }>();

const COOKIE = "verbatim";

app.use("*", async (c, next) => {
  const raw = getCookie(c, COOKIE);
  const fromCookie = raw ? deserializeState(raw) : null;
  c.set("ledger", fromCookie || loadState());
  await next();
  const latest = c.get("ledger");
  if (!latest) return;
  saveState(latest);
  const packed = serializeState(latest);
  if (packed.length < 3500) {
    setCookie(c, COOKIE, packed, {
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
      secure: Boolean(process.env.VERCEL),
      maxAge: 60 * 60 * 24 * 7,
    });
  }
});

app.get("/", (c) => c.html(homePage()));
app.get("/proof", (c) => c.html(proofPage()));
app.get("/app.js", (c) =>
  c.body(APP_JS, 200, {
    "Content-Type": "application/javascript; charset=utf-8",
    "Cache-Control": "no-store",
  }),
);
app.get("/health", (c) => c.json({ ok: true, name: "verbatim" }));

app.get("/api/state", (c) => c.json(c.get("ledger")));

app.get("/api/proof", async (c) => {
  const state = c.get("ledger");
  const id = c.req.query("id") || lastCheckpoint(state)?.id || null;
  const proof = buildProof(state, id);
  proof.spriteCheckpoints = await listSpriteCheckpoints();
  return c.json({ state, proof });
});

async function ingestText(state: LedgerState, text: string, comment: string) {
  const extracted = await extractPromises(text);
  const counts = applyExtract(state, extracted.promises);
  state.lastExtract = {
    at: new Date().toISOString(),
    engine: extracted.engine,
    note: extracted.note,
  };
  if (counts.added === 0 && counts.updated === 0) {
    saveState(state);
    return { state, extracted, counts, checkpoint: null as null };
  }
  const cp = await checkpoint(
    state,
    comment ||
      (counts.updated && !counts.added
        ? `after date change (${counts.updated})`
        : `after recap (${counts.added} added, ${counts.updated} updated)`),
  );
  return { state, extracted, counts, checkpoint: cp };
}

app.post("/api/ingest", async (c) => {
  const body = await c.req.json().catch(() => ({})) as { text?: string; comment?: string };
  const text = (body.text || "").trim();
  if (!text) return c.json({ error: "Paste a recap first." }, 400);
  const result = await ingestText(c.get("ledger"), text, body.comment || "");
  c.set("ledger", result.state);
  if (!result.checkpoint) {
    return c.json({
      error: "No promises could be extracted from that text.",
      engine: result.extracted.engine,
      note: result.extracted.note,
      state: result.state,
    }, 422);
  }
  return c.json({
    state: result.state,
    checkpoint: result.checkpoint,
    engine: result.extracted.engine,
    note: result.extracted.note,
    added: result.counts.added,
    updated: result.counts.updated,
  });
});

app.post("/api/mail/pull", async (c) => {
  const state = c.get("ledger");
  if (!mailConfigured()) {
    return c.json({
      ingested: false,
      message: "AgentMail is not configured. Paste a recap, or set the connector gateway / API key.",
      state,
    });
  }
  const messages = await listNewMessages();
  if (!messages.length) {
    return c.json({ ingested: false, message: "No messages in the inbox.", state });
  }
  const latest = messages[0];
  const text = [latest.subject, latest.text].filter(Boolean).join("\n\n");
  const result = await ingestText(state, text, `after mail ${latest.id || "message"}`);
  c.set("ledger", result.state);
  if (!result.checkpoint) {
    return c.json({
      ingested: false,
      message: "The latest message had no extractable promises.",
      state: result.state,
    });
  }
  return c.json({
    ingested: true,
    message: `Ingested “${latest.subject}” and took ${result.checkpoint.id}.`,
    state: result.state,
    checkpoint: result.checkpoint,
  });
});

app.post("/api/reset", (c) => {
  const state = resetState();
  c.set("ledger", state);
  return c.json({ state });
});

app.post("/api/demo", async (c) => {
  const log: string[] = [];
  let state = resetState();
  c.set("ledger", state);
  log.push("Ledger cleared.");

  const first = await ingestText(state, RECAP_ONE, "after recap 1");
  state = first.state;
  if (!first.checkpoint) {
    return c.json({ error: "Recap 1 did not produce a promise. Parser needs a look.", log }, 500);
  }
  const p1 = state.promises[0];
  log.push(`Recap 1 written. ${p1.who} promised to ${p1.what} by ${p1.due}. Checkpoint ${first.checkpoint.id}.`);

  const second = await ingestText(state, RECAP_TWO, "after recap 2 (due date moved)");
  state = second.state;
  if (!second.checkpoint) {
    return c.json({ error: "Recap 2 did not update the due date.", log, state }, 500);
  }
  const p2 = state.promises[0];
  log.push(`Recap 2 written. Due date is now ${p2.due}. Checkpoint ${second.checkpoint.id}.`);

  if (state.promises.length === 0) {
    return c.json({ error: "The ledger was empty before the bad extract.", log, state }, 500);
  }
  const removed = state.promises[0];
  state.promises = state.promises.filter((p) => p.id !== removed.id);
  saveState(state);
  log.push(`Bad extract deleted “${removed.who} — ${removed.what}” without taking a checkpoint.`);
  log.push("Open /proof to see the diff, then restore.");
  c.set("ledger", state);

  const proof = buildProof(state);
  proof.spriteCheckpoints = await listSpriteCheckpoints();
  return c.json({
    log,
    state,
    removed,
    proof,
  });
});

app.post("/api/restore", async (c) => {
  const body = await c.req.json().catch(() => ({})) as { id?: string };
  const state = c.get("ledger");
  const id = body.id || lastCheckpoint(state)?.id;
  if (!id) return c.json({ error: "There is no checkpoint to restore." }, 400);
  const next = restore(state, id);
  c.set("ledger", next);
  const proof = buildProof(next, id);
  proof.spriteCheckpoints = await listSpriteCheckpoints();
  return c.json({
    restored: id,
    state: next,
    proof,
  });
});

app.post("/api/briefing", async (c) => {
  const state = await sendBriefing(c.get("ledger"));
  c.set("ledger", state);
  const proof = buildProof(state);
  proof.spriteCheckpoints = await listSpriteCheckpoints();
  return c.json({
    state,
    proof,
    preview: state.lastBriefing?.preview || formatBriefing(state.promises.filter((p) => p.status === "open")),
  });
});

app.notFound((c) => {
  if (c.req.path.startsWith("/api/")) return c.json({ error: "Not found" }, 404);
  return c.html(homePage(), 404);
});

export default app;
