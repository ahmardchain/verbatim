import type { LedgerState, PromiseRow } from "./types.js";

function gatewayBase(): string | null {
  const g = process.env.SPRITES_GATEWAY?.replace(/\/$/, "");
  return g || null;
}

function mailBase(): string {
  return gatewayBase() || "https://api.agentmail.to";
}

function inboxId(): string {
  return process.env.AGENTMAIL_INBOX || "verbatim@agentmail.to";
}

function briefingTo(): string {
  return process.env.BRIEFING_TO || "ahmardchain@gmail.com";
}

export function mailConfigured(): boolean {
  return Boolean(process.env.AGENTMAIL_API_KEY || gatewayBase());
}

function headers(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  // When using the Sprites gateway the credential is injected and must not
  // be present in the Sprite. When running elsewhere, a bearer key is used.
  if (!gatewayBase() && process.env.AGENTMAIL_API_KEY) {
    h.Authorization = `Bearer ${process.env.AGENTMAIL_API_KEY}`;
  }
  return h;
}

export function formatBriefing(open: PromiseRow[]): string {
  const lines = [
    "Open promises",
    "=============",
    "",
  ];
  if (open.length === 0) {
    lines.push("Nothing is open.");
  } else {
    for (const p of open) {
      lines.push(`- ${p.who}: ${p.what}${p.due ? ` (due ${p.due})` : ""}`);
    }
  }
  lines.push("", "This briefing was written from the Verbatim ledger.");
  return lines.join("\n");
}

export async function sendBriefing(state: LedgerState): Promise<LedgerState> {
  const open = state.promises.filter((p) => p.status === "open");
  const preview = formatBriefing(open);
  const to = briefingTo();
  const at = new Date().toISOString();
  if (!mailConfigured()) {
    state.lastBriefing = {
      at,
      to,
      messageId: null,
      preview,
      sent: false,
      error: "AgentMail is not configured (no connector gateway or API key)",
    };
    return state;
  }
  const url = `${mailBase()}/v0/inboxes/${encodeURIComponent(inboxId())}/messages/send`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        to: [to],
        subject: `Verbatim briefing — ${open.length} open promise${open.length === 1 ? "" : "s"}`,
        text: preview,
      }),
    });
    const body = await res.text();
    let messageId: string | null = null;
    try {
      const json = JSON.parse(body) as { messageId?: string; id?: string };
      messageId = json.messageId || json.id || null;
    } catch {
      messageId = null;
    }
    if (!res.ok) {
      state.lastBriefing = {
        at,
        to,
        messageId: null,
        preview,
        sent: false,
        error: `AgentMail ${res.status}: ${body.slice(0, 180)}`,
      };
      return state;
    }
    state.lastBriefing = { at, to, messageId, preview, sent: true };
    return state;
  } catch (err) {
    state.lastBriefing = {
      at,
      to,
      messageId: null,
      preview,
      sent: false,
      error: err instanceof Error ? err.message : "send failed",
    };
    return state;
  }
}

export type InboundMessage = { id: string; subject: string; text: string; from: string };

export async function listNewMessages(): Promise<InboundMessage[]> {
  if (!mailConfigured()) return [];
  const url = `${mailBase()}/v0/inboxes/${encodeURIComponent(inboxId())}/messages/send`;
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) return [];
  const json = (await res.json()) as {
    messages?: Array<{
      messageId?: string;
      id?: string;
      subject?: string;
      preview?: string;
      text?: string;
      from?: string | { address?: string };
    }>;
  };
  const messages = json.messages || [];
  return messages.map((m) => ({
    id: m.messageId || m.id || "",
    subject: m.subject || "(no subject)",
    text: m.text || m.preview || "",
    from: typeof m.from === "string" ? m.from : m.from?.address || "",
  }));
}
