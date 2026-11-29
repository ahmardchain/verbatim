# Verbatim

Models quietly rewrite what you promised. Verbatim doesn’t.

A personal agent that keeps an auditable docket of every promise you made, on a [Fly.io Sprite](https://sprites.dev) you can diff and rewind if an extract step deletes or invents history.

Built for [Hacksgiving 2026](https://fly.io/hacksgiving/). It is meant to run on a Sprite and talk to [AgentMail](https://www.agentmail.to) through a [Sprites connector](https://docs.fly.io/sprites/concepts/connectors), so the mail key never enters the box.

## The headline finding

Semantic memory is mutable. A Sprite checkpoint is not. After each honest write, Verbatim snapshots the ledger (`sprite checkpoint create`, or a local snapshot that uses the same format when you are not on a Sprite). `/proof` diffs the live ledger against `/.sprite/checkpoints` (or the local copy) without rolling back. One click restores the promise the model just deleted.

## How it works

1. **Ingest.** Forward a meeting recap to `verbatim@agentmail.to`, or paste it on the docket.
2. **Extract.** An LLM (OpenRouter, or Ollama Cloud when configured) pulls out who, what, and the due date. Two fixed demo recaps also parse with a deterministic fallback, so the judge path never depends on a model.
3. **Record.** Promises live in a JSON ledger on the Sprite disk. A named checkpoint is taken after every successful write.
4. **Proof.** `/proof` shows the diff, environment *names* only (no values), and a restore button. A briefing of open promises can be emailed through AgentMail.

## For judges

Live demo (Vercel fallback, until it is deployed to a Sprite): https://verbatim-six-kappa.vercel.app — no account, no wallet, about one minute.

1. Open the site and click **Run the demo**.
2. Recap 1 writes “Jordan promised to ship the README by 27 November 2026.” Recap 2 moves that date to 30 November. A bad extract then deletes the row *without* a checkpoint.
3. You land on `/proof`. The diff should show the promise missing against the last checkpoint.
4. Click **Restore**. The README promise returns with the 30 November date.
5. Click **Send the briefing**. If AgentMail is configured, the message goes to `ahmardchain@gmail.com`; otherwise the page still shows the exact briefing text and why it was not sent.

## Setup

```bash
npm install
cp .env.example .env
# optional: OPENROUTER_API_KEY, AGENTMAIL_API_KEY, SPRITES_GATEWAY
npm start   # listens on 8080, which a Sprite URL expects
```

On a Sprite, set `SPRITES_GATEWAY` to the AgentMail connector URL (`https://api.sprites.dev/v1/gateway/agentmail/<connection_id>`) and do **not** set `AGENTMAIL_API_KEY`. The gateway injects the credential. Grant the Sprite access to the connector in the Fly dashboard (deny-by-default).

```bash
# end-to-end parser + checkpoint test, no server required
npm run demo
```

## Stack

TypeScript · Hono · Fly.io Sprites checkpoints · AgentMail (Sprites connector when available) · OpenRouter for extraction, with a deterministic fallback

## Limitations

- Native `sprite checkpoint` / `/.sprite/checkpoints` only exist when the process runs on a Sprite. Off-Sprite deploys take the same ledger snapshots to `data/checkpoints` so the demo path still diffs and restores. This fallback is clearly labelled on `/proof`.
- One-click restore rewinds the ledger from the checkpoint snapshot. It does not run a full `sprite restore`, which would restart the environment mid-request. A full VM restore remains available at the CLI.
- Checkpoints capture disk, not messages already sent. Restoring the ledger does not unsend a briefing.
- Pulling mail and sending a briefing need an AgentMail connector (on a Sprite) or `AGENTMAIL_API_KEY` (elsewhere). Without them, paste-ingest and the briefing preview still work.
- This is a personal docket, not a legal instrument.

## License

MIT
