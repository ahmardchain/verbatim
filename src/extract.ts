import type { ExtractedPromise, LedgerState, PromiseRow } from "./types.js";

const MONTHS: Record<string, number> = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

export function isoDate(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function parseFlexibleDate(raw: string, fallbackYear = 2026): string | null {
  const s = raw.trim().replace(/\.$/, "").replace(/,/g, " ").replace(/\s+/g, " ");
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return iso[0];
  const long = s.match(
    /(?:(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+)?(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})/i,
  );
  if (long) {
    return isoDate(Number(long[3]), MONTHS[long[2].toLowerCase()], Number(long[1]));
  }
  const long2 = s.match(
    /(?:(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+)?(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})\s+(\d{4})/i,
  );
  if (long2) {
    return isoDate(Number(long2[3]), MONTHS[long2[1].toLowerCase()], Number(long2[2]));
  }
  const noYear = s.match(
    /(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)/i,
  );
  if (noYear) {
    return isoDate(fallbackYear, MONTHS[noYear[2].toLowerCase()], Number(noYear[1]));
  }
  return null;
}

function cleanWhat(text: string): string {
  return text
    .replace(/^(to|that they would|that they will)\s+/i, "")
    .replace(/\s+/g, " ")
    .replace(/[.,;]+$/g, "")
    .trim();
}

export function extractDeterministic(text: string): ExtractedPromise[] {
  const out: ExtractedPromise[] = [];
  const normalized = text.replace(/\s+/g, " ").trim();

  const promised = [
    ...text.matchAll(
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+promised to\s+(.+?)\s+by\s+([^.;\n]+)/g,
    ),
  ];
  for (const m of promised) {
    out.push({
      who: m[1].trim(),
      what: cleanWhat(m[2]),
      due: parseFlexibleDate(m[3]),
      source: m[0].trim(),
      action: "add",
    });
  }

  const willBy = [
    ...text.matchAll(
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+will\s+(.+?)\s+by\s+([^.;\n]+)/g,
    ),
  ];
  for (const m of willBy) {
    if (/promised to/i.test(m[0])) continue;
    out.push({
      who: m[1].trim(),
      what: cleanWhat(m[2]),
      due: parseFlexibleDate(m[3]),
      source: m[0].trim(),
      action: "add",
    });
  }

  const moved = [
    ...text.matchAll(
      /(?:the\s+)?(.+?)\s+due date for\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+has moved to\s+([^.;\n]+)/gi,
    ),
  ];
  for (const m of moved) {
    out.push({
      who: m[2].trim(),
      what: cleanWhat(m[1]),
      due: parseFlexibleDate(m[3]),
      source: m[0].trim(),
      action: "update",
    });
  }

  const moved2 = [
    ...text.matchAll(
      /due date for\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(?:for\s+(.+?)\s+)?has moved to\s+([^.;\n]+)/gi,
    ),
  ];
  for (const m of moved2) {
    if (out.some((p) => p.source === m[0].trim())) continue;
    out.push({
      who: m[1].trim(),
      what: cleanWhat(m[2] || "the same task"),
      due: parseFlexibleDate(m[3]),
      source: m[0].trim(),
      action: "update",
    });
  }

  // "The README due date for Jordan has moved to Monday, 30 November 2026"
  // handled by first moved regex if "README" is captured as m[1].
  if (out.length === 0 && /moved to/i.test(normalized)) {
    const who = normalized.match(/for\s+([A-Z][a-z]+)/);
    const due = parseFlexibleDate(normalized.split(/moved to/i)[1] || "");
    const whatMatch = normalized.match(/the\s+([A-Za-z0-9 ._-]+?)\s+due date/i);
    if (who && due) {
      out.push({
        who: who[1],
        what: whatMatch ? cleanWhat(whatMatch[1]) : "the same task",
        due,
        source: normalized.slice(0, 180),
        action: "update",
      });
    }
  }

  return dedupeExtracted(out);
}

function dedupeExtracted(items: ExtractedPromise[]): ExtractedPromise[] {
  const seen = new Set<string>();
  const out: ExtractedPromise[] = [];
  for (const item of items) {
    const key = `${item.action}|${norm(item.who)}|${norm(item.what)}|${item.due}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

export function norm(s: string): string {
  return s.toLowerCase().replace(/^(the|a|an)\s+/, "").replace(/[^a-z0-9]+/g, " ").trim();
}

export function similarWhat(a: string, b: string): boolean {
  const na = norm(a);
  const nb = norm(b);
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;
  const tokens = (s: string) => new Set(s.split(" ").filter((w) => w.length > 2));
  const A = tokens(na);
  const B = tokens(nb);
  if (A.size === 0 || B.size === 0) return false;
  let hit = 0;
  for (const t of A) if (B.has(t)) hit++;
  return hit / Math.min(A.size, B.size) >= 0.5;
}

export function findMatch(rows: PromiseRow[], who: string, what: string): PromiseRow | undefined {
  const candidates = rows.filter((r) => norm(r.who) === norm(who) && r.status === "open");
  return candidates.find((r) => similarWhat(r.what, what)) || candidates[0];
}

type LlmResult = { promises: ExtractedPromise[]; note: string };

async function extractLlm(text: string): Promise<LlmResult | null> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return null;
  const body = {
    model: process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini",
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          'Extract personal commitments from a meeting recap. Return JSON {"promises":[{"who":"","what":"","due":"YYYY-MM-DD or null","action":"add or update","source":"short quote"}]}. "update" if the text changes an existing due date. Only promises people made, not vague ideas. Neutral, concise "what".',
      },
      { role: "user", content: text },
    ],
  };
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 12_000);
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://verbatim.local",
        "X-Title": "Verbatim",
      },
      body: JSON.stringify(body),
      signal: ac.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) return null;
    const parsed = JSON.parse(content) as { promises?: Array<Record<string, string>> };
    const promises: ExtractedPromise[] = (parsed.promises || []).map((p) => {
      const item: ExtractedPromise = {
        who: String(p.who || "").trim(),
        what: String(p.what || "").trim(),
        due: p.due ? parseFlexibleDate(String(p.due)) : null,
        source: String(p.source || text.slice(0, 140)).trim(),
        action: p.action === "update" ? "update" : "add",
      };
      return item;
    }).filter((p) => p.who && p.what);
    return { promises, note: "OpenRouter JSON extract" };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export async function extractPromises(text: string): Promise<{
  promises: ExtractedPromise[];
  engine: "llm" | "fallback";
  note: string;
}> {
  const fallback = extractDeterministic(text);
  const llm = await extractLlm(text);
  if (llm && llm.promises.length > 0) {
    return { promises: llm.promises, engine: "llm", note: llm.note };
  }
  return {
    promises: fallback,
    engine: "fallback",
    note: llm
      ? "LLM returned nothing; used the deterministic parser"
      : "Deterministic parser (no LLM key, or the model timed out)",
  };
}

export function applyExtract(
  state: LedgerState,
  extracted: ExtractedPromise[],
  now = new Date().toISOString(),
): { added: number; updated: number } {
  let added = 0;
  let updated = 0;
  for (const item of extracted) {
    const existing = findMatch(state.promises, item.who, item.what);
    if (existing && (item.action === "update" || item.due || item.action === "add")) {
      if (item.action === "update" || existing) {
        if (item.due && item.due !== existing.due) {
          existing.due = item.due;
          existing.source = item.source;
          existing.updatedAt = now;
          updated++;
          continue;
        }
        if (item.action === "update") {
          existing.source = item.source;
          existing.updatedAt = now;
          updated++;
          continue;
        }
      }
    }
    if (existing && item.action === "add") {
      // already have this promise; skip duplicate
      continue;
    }
    const row: PromiseRow = {
      id: `p_${Math.random().toString(36).slice(2, 10)}`,
      who: item.who,
      what: item.what === "the same task" ? item.what : item.what,
      due: item.due,
      status: "open",
      source: item.source,
      createdAt: now,
      updatedAt: now,
    };
    state.promises.push(row);
    added++;
  }
  return { added, updated };
}
