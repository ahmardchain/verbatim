# Hacksgiving 2026 — submission draft

Do not post or submit until Ahmard confirms. Deadline: midnight PST Sunday 29 Nov 2026, which is Monday 30 Nov 2026, 9:00 AM WAT.

## Status before submit

- Live Sprite demo (public, port 8080): https://verbatim-b66h5.sprites.app
- Vercel backup (local snapshots, not Sprite checkpoints): https://verbatim-six-kappa.vercel.app
- Repo: https://github.com/ahmardchain/verbatim
- Demo video (about 60 seconds): https://github.com/ahmardchain/verbatim/blob/main/docs/demo/verbatim-demo.mp4
- Runs on the Fly.io Sprite `verbatim` (org `ahmard`). Real Sprite checkpoints are taken after each write. The AgentMail Sprites connector is wired through the gateway; no mail key is on the Sprite. A test briefing was sent to ahmardchain@gmail.com.
- Inbox: verbatim@agentmail.to
- Screenshots of `/proof` (missing, then restored): `docs/screens/`

## Form answers

- **Name:** Verbatim
- **What the agent does (1–2 sentences):** Verbatim keeps a rewindable record of every promise you made. It writes each one to a ledger on a Fly.io Sprite, takes a checkpoint after every honest write, and lets you diff and restore on /proof if an extract step rewrites history. Briefings go out through AgentMail.
- **Link to code:** https://github.com/ahmardchain/verbatim (after the private/local repo is published)
- **Demo:** https://verbatim-b66h5.sprites.app (Vercel backup: https://verbatim-six-kappa.vercel.app)
- **Demo video:** https://github.com/ahmardchain/verbatim/blob/main/docs/demo/verbatim-demo.mp4
- **Contact:** ahmardchain@gmail.com
- **X:** @Ahmardchain

## Draft X post

Tag @flydotio. Do not post until confirmed.

Models quietly rewrite what you promised. Verbatim doesn’t.

A personal agent for @flydotio #Hacksgiving: each promise is written to a ledger, then a Sprite checkpoint is taken. If an extract deletes a row, /proof diffs it against the snapshot and one click restores it.

Demo (no signup): https://verbatim-b66h5.sprites.app

## Judge path (for the post or README)

[Watch the 60-second demo](https://github.com/ahmardchain/verbatim/blob/main/docs/demo/verbatim-demo.mp4).

1. Open the demo and click Run the demo.
2. Land on /proof — the README promise is missing against the last checkpoint.
3. Click Restore, then Send the briefing.

Proof screenshots: [missing](screens/verbatim-proof-missing.png), [restored](screens/verbatim-proof-restored.png).
