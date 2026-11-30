import assert from "node:assert/strict";
import { instantObservations, simulateYarrowTurns } from "../dist/instant-cast.js";
import { castYarrow, yarrowTurn } from "../dist/yarrow.js";

assert.deepEqual(instantObservations([5, null], () => 23), {values:[5,24],generated:[2]});
assert.deepEqual(instantObservations([1, 5], () => { throw Error("Observed values were replaced"); }), {values:[1,5],generated:[]});
const prior = [yarrowTurn(49, 4)];
const simulated = simulateYarrowTurns(prior, () => 0);
assert.equal(simulated.length, 18);
assert.equal(simulated[0], prior[0]);
assert.equal(prior.length, 1);
assert.equal(castYarrow(simulated).values.length, 6);

// Enumerate the 64 equally likely remainder-class paths for one line.
const count = {};
for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) {
  const draws = [a, 0, b, 0, c, 0];
  const turns = simulateYarrowTurns([], () => draws.shift() ?? 0);
  const value = turns[2].remaining / 4;
  count[value] = (count[value] ?? 0) + 1;
}
assert.deepEqual(count, {6:4,7:20,8:28,9:12});
console.log("Instant casting preserves recorded inputs and the 1:5:7:3 yarrow model.");
