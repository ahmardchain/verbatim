# Verbatim

Models quietly rewrite what you promised. Verbatim doesn’t.

A personal agent that keeps an auditable docket of every promise you made, on a [Fly.io Sprite](https://sprites.dev) you can diff and rewind if an extract step deletes or invents history.

Built for [Hacksgiving 2026](https://fly.io/hacksgiving/). It is meant to run on a Sprite and talk to [AgentMail](https://www.agentmail.to) through a [Sprites connector](https://docs.fly.io/sprites/concepts/connectors), so the mail key never enters the box.

[Watch the 60-second demo](docs/demo/verbatim-demo.mp4)

## The headline finding

Semantic memory is mutable. A Sprite checkpoint is not. After each honest write, Verbatim snapshots the ledger (`sprite checkpoint create`, or a local snapshot that uses the same format when you are not on a Sprite). `/proof` diffs the live ledger against `/.sprite/checkpoints` (or the local copy) without rolling back. One click restores the promise the model just deleted.

## How it works

1. **Ingest.** Forward a meeting recap to `verbatim@agentmail.to`, or paste it on the docket.
2. **Extract.** An LLM (OpenRouter, or Ollama Cloud when configured) pulls out who, what, and the due date. Two fixed demo recaps also parse with a deterministic fallback, so the judge path never depends on a model.
3. **Record.** Promises live in a JSON ledger on the Sprite disk. A named checkpoint is taken after every successful write.
4. **Proof.** `/proof` shows the diff, the Sprite checkpoint list, environment *names* only (no values), and a restore button. A briefing of open promises is emailed through the AgentMail Sprites connector, so the mail key never enters the Sprite.

## For judges

Live demo, running on a Fly.io Sprite: https://verbatim-b66h5.sprites.app — no account, no wallet, about one minute. [Watch the 60-second demo](docs/demo/verbatim-demo.mp4). Vercel backup (local snapshots, not Sprite checkpoints): https://verbatim-six-kappa.vercel.app

1. Open the site and click **Run the demo**.
2. Recap 1 writes “Jordan promised to ship the README by 27 November 2026.” Recap 2 moves that date to 30 November. A bad extract then deletes the row *without* a checkpoint.
3. You land on `/proof`. The diff should show the promise missing against the last checkpoint.

   ![The /proof page after a bad extract: Jordan — ship the README is marked REMOVED against the Sprite checkpoint](docs/screens/verbatim-proof-missing.png)

4. Click **Restore**. The README promise returns with the 30 November date.

   ![The /proof page after restore: the live ledger matches the Sprite checkpoint again](docs/screens/verbatim-proof-restored.png)

5. Click **Send the briefing**. On the Sprite, the message is sent to `ahmardchain@gmail.com` through the AgentMail connector (no mail key on the box).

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

- On the Sprite, each honest write calls `sprite-env checkpoints create`. `/proof` lists those real Sprite checkpoint IDs and comments. The one-click restore rewinds the ledger to the snapshot taken at that checkpoint; it does not run a full `sprite restore`, which would restart the environment mid-request. A full VM restore remains available at the CLI (`sprite restore v6`).
- The documented browse mount at `/.sprite/checkpoints` is empty on this Sprite, so the ledger diff uses the snapshot written at the same moment as the Sprite checkpoint (the IDs match). Off-Sprite deploys (including the Vercel backup) use local snapshots only, and `/proof` labels that clearly.
- Checkpoints capture disk, not messages already sent. Restoring the ledger does not unsend a briefing.
- Pulling mail and sending a briefing need an AgentMail connector (on a Sprite) or `AGENTMAIL_API_KEY` (elsewhere). Without them, paste-ingest and the briefing preview still work.
- This is a personal docket, not a legal instrument.

## License

MIT
