const CSS = `
:root {
  --bg: #ffffff;
  --ink: #161616;
  --muted: #555555;
  --line: #d2d2d2;
  --fill: #f3f3f3;
  --green: #0b7a43;
  --green-fill: #e7f5ee;
  --danger: #8a1515;
  --danger-fill: #f8ecec;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: var(--bg); color: var(--ink); }
body {
  font-family: "IBM Plex Sans", "Helvetica Neue", Helvetica, Arial, sans-serif;
  font-size: 17px;
  line-height: 1.5;
}
h1, h2, h3, .wordmark {
  font-family: "IBM Plex Serif", Georgia, "Times New Roman", serif;
  font-weight: 500;
  letter-spacing: -0.02em;
}
a { color: var(--green); text-underline-offset: 3px; }
.wrap { max-width: 760px; margin: 0 auto; padding: 28px 20px 80px; }
header.top { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; border-bottom: 1px solid var(--line); padding-bottom: 16px; margin-bottom: 28px; }
.wordmark { font-size: 22px; margin: 0; }
.wordmark a { color: inherit; text-decoration: none; }
nav { display: flex; gap: 16px; font-size: 14px; }
nav a { color: var(--ink); text-decoration: none; }
nav a[aria-current="page"] { text-decoration: underline; text-underline-offset: 4px; }
.kicker { font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); margin: 0 0 8px; }
h1 { font-size: 34px; line-height: 1.2; margin: 0 0 12px; }
h2 { font-size: 22px; margin: 36px 0 12px; }
p.lead { font-size: 19px; margin: 0 0 24px; }
.judge {
  border: 1px solid var(--ink);
  padding: 16px 18px;
  margin: 0 0 28px;
  background: var(--bg);
}
.judge h2 { margin: 0 0 8px; font-size: 18px; }
.judge ol { margin: 8px 0 0; padding-left: 20px; }
.judge li { margin: 0 0 4px; }
.row { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0; }
button, .btn {
  appearance: none;
  border: 1px solid var(--ink);
  background: var(--ink);
  color: #fff;
  font: inherit;
  font-size: 15px;
  padding: 8px 14px;
  cursor: pointer;
  text-decoration: none;
  display: inline-block;
}
button.secondary, a.btn.secondary { background: var(--bg); color: var(--ink); }
button.danger { background: var(--bg); color: var(--danger); border-color: var(--danger); }
button:disabled { opacity: 0.5; cursor: default; }
textarea {
  width: 100%;
  min-height: 140px;
  border: 1px solid var(--line);
  font: inherit;
  padding: 10px 12px;
  background: var(--bg);
  color: var(--ink);
  resize: vertical;
}
.card {
  border: 1px solid var(--line);
  padding: 14px 16px;
  margin: 0 0 10px;
  background: var(--bg);
}
.card .meta { color: var(--muted); font-size: 14px; }
.due { font-variant-numeric: tabular-nums; }
.tag {
  display: inline-block;
  font-size: 12px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  border: 1px solid var(--line);
  padding: 1px 6px;
  margin-right: 6px;
}
.tag.open { border-color: var(--green); color: var(--green); }
.tag.removed, .tag.dropped { border-color: var(--danger); color: var(--danger); }
.notice { padding: 12px 14px; margin: 0 0 16px; border: 1px solid var(--line); }
.notice.ok { border-color: var(--green); background: var(--green-fill); }
.notice.bad { border-color: var(--danger); background: var(--danger-fill); }
.notice.quiet { background: var(--fill); }
table { width: 100%; border-collapse: collapse; font-size: 15px; }
th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid var(--line); vertical-align: top; }
th { font-weight: 600; font-size: 13px; color: var(--muted); }
code, .mono { font-family: "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace; font-size: 13px; }
pre.log {
  background: var(--fill);
  border: 1px solid var(--line);
  padding: 12px 14px;
  white-space: pre-wrap;
  font-family: "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace;
  font-size: 13px;
  line-height: 1.45;
}
.empty { color: var(--muted); }
footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid var(--line); color: var(--muted); font-size: 14px; }
`;

function layout(opts: { title: string; path: string; body: string }): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(opts.title)}</title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' fill='%23ffffff'/%3E%3Crect x='3' y='3' width='10' height='10' fill='%23161616'/%3E%3C/svg%3E">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Serif:wght@500&display=swap" rel="stylesheet">
  <style>${CSS}</style>
</head>
<body>
  <div class="wrap">
    <header class="top">
      <p class="wordmark"><a href="/">Verbatim</a></p>
      <nav>
        <a href="/" ${opts.path === "/" ? 'aria-current="page"' : ""}>Docket</a>
        <a href="/proof" ${opts.path === "/proof" ? 'aria-current="page"' : ""}>Proof</a>
      </nav>
    </header>
    ${opts.body}
    <footer>
      Built for Fly.io Hacksgiving 2026 by Ahmad Aminu (<a href="https://x.com/Ahmardchain">@Ahmardchain</a>).
      A Sprite checkpoint is taken after every ledger write. Keys never belong in the page, and they are not printed on /proof.
    </footer>
  </div>
  <script src="/app.js"></script>
</body>
</html>`;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

export function homePage(): string {
  return layout({
    title: "Verbatim — a rewindable promise ledger",
    path: "/",
    body: `
      <p class="kicker">A personal agent on a Fly.io Sprite</p>
      <h1>Models quietly rewrite what you promised. Verbatim doesn’t.</h1>
      <p class="lead">Forward a recap, or paste it below. Each promise is written to a ledger on disk, then the Sprite takes a checkpoint. If an extract goes wrong, <a href="/proof">/proof</a> diffs the live ledger against that checkpoint and one click restores it.</p>

      <section class="judge" id="judges">
        <h2>For judges — about a minute, no account</h2>
        <p>This is the scripted path. It uses two fixed recaps, so the deterministic parser is enough even if no model key is set.</p>
        <ol>
          <li>Click <strong>Run the demo</strong>. Two recaps are ingested; the second moves a due date; a bad extract then deletes the promise.</li>
          <li>You land on <a href="/proof">/proof</a>. The diff should show the promise missing against the last checkpoint.</li>
          <li>Click <strong>Restore</strong>, then <strong>Send the briefing</strong>.</li>
        </ol>
        <div class="row">
          <button type="button" id="run-demo">Run the demo</button>
          <a class="btn secondary" href="/proof">Skip to /proof</a>
        </div>
        <pre class="log" id="demo-log" hidden></pre>
      </section>

      <h2>Open promises</h2>
      <div id="docket"><p class="empty">Loading…</p></div>

      <h2>Add a recap</h2>
      <p class="meta empty">Paste a note, or forward mail to <span class="mono">verbatim@agentmail.to</span> and pull it in.</p>
      <textarea id="recap" placeholder="Jordan promised to ship the README by Friday, 27 November 2026."></textarea>
      <div class="row">
        <button type="button" id="ingest">Write to the ledger</button>
        <button type="button" class="secondary" id="pull-mail">Pull from AgentMail</button>
        <button type="button" class="secondary" id="reset">Reset the ledger</button>
      </div>
      <div id="flash"></div>
    `,
  });
}

export function proofPage(): string {
  return layout({
    title: "Proof — Verbatim",
    path: "/proof",
    body: `
      <p class="kicker">Proof</p>
      <h1>What changed since the last checkpoint</h1>
      <p class="lead">A checkpoint is a snapshot of the ledger after each honest write. A bad extract does not get a checkpoint, so the previous snapshot is the record of what you actually promised.</p>
      <div class="row">
        <button type="button" id="restore">Restore</button>
        <button type="button" class="secondary" id="briefing">Send the briefing</button>
        <a class="btn secondary" href="/">Back to the docket</a>
      </div>
      <div id="flash"></div>
      <div id="proof"><p class="empty">Loading…</p></div>
    `,
  });
}

export const APP_JS = `
async function api(path, opts) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    ...opts,
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { error: text || res.statusText }; }
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

function fmtDue(due) {
  if (!due) return "no date";
  const [y, m, d] = due.split("-");
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return (months[Number(m) - 1] || m) + " " + Number(d) + ", " + y;
}

function flash(el, kind, msg) {
  if (!el) return;
  el.innerHTML = '<div class="notice ' + kind + '">' + msg + '</div>';
}

function renderDocket(state) {
  const root = document.getElementById("docket");
  if (!root) return;
  const open = (state.promises || []).filter((p) => p.status === "open");
  if (!open.length) {
    root.innerHTML = '<p class="empty">No open promises yet.</p>';
    return;
  }
  root.innerHTML = open.map((p) => (
    '<article class="card">' +
      '<div><span class="tag open">Open</span> <strong>' + escapeHtml(p.who) + '</strong> — ' + escapeHtml(p.what) + '</div>' +
      '<div class="meta due">Due ' + escapeHtml(fmtDue(p.due)) + (p.source ? ' · “' + escapeHtml(p.source) + '”' : '') + '</div>' +
    '</article>'
  )).join("");
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function renderProof(proof, briefing) {
  const root = document.getElementById("proof");
  if (!root) return;
  const envRows = proof.env.map((e) =>
    '<tr><td class="mono">' + escapeHtml(e.name) + '</td><td>' + (e.set ? "set" : "not set") + "</td></tr>"
  ).join("");
  const platform = (proof.spriteCheckpoints || []).map((c) =>
    '<tr><td class="mono">' + escapeHtml(c.id) + '</td><td>' + escapeHtml(c.comment || "") + '</td><td>' + escapeHtml(c.createdAt || "") + "</td></tr>"
  ).join("");
  const cps = (proof.checkpoints || []).map((c) =>
    '<tr><td class="mono">' + escapeHtml(c.id) + '</td><td>' + escapeHtml(c.comment) + '</td><td class="mono">' + escapeHtml(c.hash) + '</td><td>' + escapeHtml(c.backend) + "</td></tr>"
  ).join("") || '<tr><td colspan="4" class="empty">No checkpoints yet.</td></tr>';
  const diffs = (proof.entries || []).map((d) =>
    '<tr><td><span class="tag ' + d.kind + '">' + escapeHtml(d.kind) + '</span></td><td>' +
    escapeHtml(d.who || "") + (d.what ? " — " + escapeHtml(d.what) : "") +
    (d.field ? " · " + escapeHtml(d.field) : "") +
    '</td><td class="mono">' + escapeHtml(d.before == null ? "—" : String(d.before)) +
    '</td><td class="mono">' + escapeHtml(d.after == null ? "—" : String(d.after)) + "</td></tr>"
  ).join("");
  const diffBlock = proof.entries && proof.entries.length
    ? '<table><thead><tr><th>Change</th><th>Promise</th><th>Checkpoint</th><th>Now</th></tr></thead><tbody>' + diffs + "</tbody></table>"
    : '<p class="empty">The live ledger matches the compared checkpoint.</p>';
  const where = proof.onSprite
    ? "Running on a Sprite" + (proof.spriteMount ? " · mount " + proof.spriteMount : "")
    : "Not on a Sprite — checkpoints are local snapshots that use the same ledger format. Deploy to a Sprite to take native <span class=mono>sprite checkpoint</span> snapshots.";
  const brief = briefing
    ? '<div class="notice ' + (briefing.sent ? "ok" : "quiet") + '"><strong>Briefing</strong> to ' + escapeHtml(briefing.to) +
      (briefing.sent ? " · sent" : " · not sent") +
      (briefing.messageId ? ' · <span class="mono">' + escapeHtml(briefing.messageId) + "</span>" : "") +
      (briefing.error ? " · " + escapeHtml(briefing.error) : "") +
      '</div><pre class="log">' + escapeHtml(briefing.preview) + "</pre>"
    : "";
  root.innerHTML =
    '<div class="notice quiet">' + where + "<br>Current hash <span class=mono>" + escapeHtml(proof.currentHash) +
    "</span> · compared to <span class=mono>" + escapeHtml(proof.comparedTo || "none") +
    "</span> · ledger now has " + proof.currentCount + " promise(s)" +
    (proof.checkpointCount != null ? ", checkpoint had " + proof.checkpointCount : "") + ".</div>" +
    brief +
    "<h2>Diff</h2>" + diffBlock +
    "<h2>Sprite checkpoints</h2>" + (platform ? "<table><thead><tr><th>ID</th><th>Comment</th><th>Created</th></tr></thead><tbody>" + platform + "</tbody></table>" : '<p class="empty">Not running on a Sprite, or the checkpoint CLI is unavailable.</p>') + "<h2>Ledger checkpoints</h2><table><thead><tr><th>ID</th><th>Comment</th><th>Hash</th><th>Backend</th></tr></thead><tbody>" + cps + "</tbody></table>" +
    "<h2>Environment (names only)</h2><table><thead><tr><th>Name</th><th>Present</th></tr></thead><tbody>" + envRows + "</tbody></table>";
}

async function refreshDocket() {
  const state = await api("/api/state");
  renderDocket(state);
}

async function refreshProof() {
  const data = await api("/api/proof");
  renderProof(data.proof, data.state && data.state.lastBriefing);
}

function logLine(el, line) {
  el.hidden = false;
  el.textContent = (el.textContent ? el.textContent + "\\n" : "") + line;
}

document.addEventListener("DOMContentLoaded", () => {
  const flashEl = document.getElementById("flash");
  if (document.getElementById("docket")) {
    refreshDocket().catch((e) => flash(flashEl, "bad", e.message));
  }
  if (document.getElementById("proof")) {
    refreshProof().catch((e) => flash(flashEl, "bad", e.message));
  }
  const ingest = document.getElementById("ingest");
  if (ingest) ingest.addEventListener("click", async () => {
    try {
      const text = document.getElementById("recap").value.trim();
      if (!text) return flash(flashEl, "bad", "Paste a recap first.");
      const data = await api("/api/ingest", { method: "POST", body: JSON.stringify({ text }) });
      flash(flashEl, "ok", "Wrote the ledger and took " + data.checkpoint.id + " (“" + data.checkpoint.comment + "”). Engine: " + data.engine + ".");
      renderDocket(data.state);
    } catch (e) { flash(flashEl, "bad", e.message); }
  });
  const pull = document.getElementById("pull-mail");
  if (pull) pull.addEventListener("click", async () => {
    try {
      const data = await api("/api/mail/pull", { method: "POST", body: "{}" });
      flash(flashEl, data.ingested ? "ok" : "quiet", data.message);
      renderDocket(data.state);
    } catch (e) { flash(flashEl, "bad", e.message); }
  });
  const reset = document.getElementById("reset");
  if (reset) reset.addEventListener("click", async () => {
    if (!confirm("Clear the ledger and local checkpoints?")) return;
    try {
      const data = await api("/api/reset", { method: "POST", body: "{}" });
      flash(flashEl, "quiet", "Ledger cleared.");
      renderDocket(data.state);
    } catch (e) { flash(flashEl, "bad", e.message); }
  });
  const run = document.getElementById("run-demo");
  if (run) run.addEventListener("click", async () => {
    const log = document.getElementById("demo-log");
    log.textContent = "";
    run.disabled = true;
    try {
      logLine(log, "Resetting the ledger…");
      const data = await api("/api/demo", { method: "POST", body: "{}" });
      for (const line of data.log) logLine(log, line);
      flash(flashEl, "ok", "Demo is at the bad-extract step. Opening /proof…");
      setTimeout(() => { window.location.href = "/proof?demo=1"; }, 700);
    } catch (e) {
      flash(flashEl, "bad", e.message);
      run.disabled = false;
    }
  });
  const restore = document.getElementById("restore");
  if (restore) restore.addEventListener("click", async () => {
    try {
      const data = await api("/api/restore", { method: "POST", body: "{}" });
      flash(flashEl, "ok", "Restored " + data.restored + ". The promise is back.");
      renderProof(data.proof, data.state.lastBriefing);
    } catch (e) { flash(flashEl, "bad", e.message); }
  });
  const briefing = document.getElementById("briefing");
  if (briefing) briefing.addEventListener("click", async () => {
    try {
      const data = await api("/api/briefing", { method: "POST", body: "{}" });
      const b = data.state.lastBriefing;
      flash(flashEl, b && b.sent ? "ok" : "quiet", b && b.sent ? "Briefing sent." : (b && b.error) || "Briefing prepared, not sent.");
      renderProof(data.proof, b);
    } catch (e) { flash(flashEl, "bad", e.message); }
  });
});
`;
