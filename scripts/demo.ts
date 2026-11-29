import { RECAP_ONE, RECAP_TWO } from "../src/demo.js";
import { applyExtract, extractPromises } from "../src/extract.js";
import { buildProof, checkpoint, resetState, restore, saveState } from "../src/store.js";

const state = resetState();
const first = await extractPromises(RECAP_ONE);
applyExtract(state, first.promises);
state.lastExtract = { at: new Date().toISOString(), engine: first.engine, note: first.note };
const c1 = await checkpoint(state, "after recap 1");
console.log("1.", state.promises, c1.id, first.engine);

const second = await extractPromises(RECAP_TWO);
applyExtract(state, second.promises);
const c2 = await checkpoint(state, "after recap 2 (due date moved)");
console.log("2.", state.promises, c2.id, second.engine);

const removed = state.promises[0];
state.promises = [];
saveState(state);
console.log("3. deleted", removed.id, "proof", buildProof(state).entries);

const back = restore(state, c2.id);
console.log("4. restored", back.promises);
if (!back.promises.some((p) => p.id === removed.id && p.due === "2026-11-30")) {
  console.error("DEMO FAILED");
  process.exit(1);
}
console.log("DEMO OK");
