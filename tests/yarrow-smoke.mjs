import assert from "node:assert/strict";
import { castYarrow, yarrowProgress, yarrowTrace, yarrowTurn } from "../dist/yarrow.js";

function rounds(leftPiles) {
  const turns = [];
  for (const left of leftPiles) {
    turns.push(yarrowTurn(yarrowProgress(turns).total, left));
  }
  return turns;
}

assert.deepEqual(rounds([4, 4, 4]).map(turn => turn.remaining), [40, 32, 24]);
assert.deepEqual(rounds([1, 1, 1]).map(turn => turn.remaining), [44, 40, 36]);
assert.deepEqual(rounds([4, 4, 1]).map(turn => turn.remaining), [40, 32, 28]);
assert.deepEqual(rounds([1, 1, 4]).map(turn => turn.remaining), [44, 40, 32]);

const thirdRoundCounts = new Set();
for (let a = 1; a <= 47; a++) {
  const first = yarrowTurn(49, a);
  assert.ok([40, 44].includes(first.remaining));
  for (let b = 1; b <= first.remaining - 2; b++) {
    const second = yarrowTurn(first.remaining, b);
    assert.ok([32, 36, 40].includes(second.remaining));
    for (let c = 1; c <= second.remaining - 2; c++) {
      thirdRoundCounts.add(yarrowTurn(second.remaining, c).remaining);
    }
  }
}
assert.deepEqual([...thirdRoundCounts].sort(), [24, 28, 32, 36]);
assert.throws(() => yarrowTurn(49, 48), /右堆至少兩策/);
assert.throws(() => yarrowTurn(49, 2.5), /左堆/);
assert.throws(() => castYarrow(rounds([1, 1, 1])), /十八變/);

const upper = castYarrow(rounds(Array(18).fill(1)));
assert.equal(upper.method, "yarrow-shiyi-physical-v1");
assert.deepEqual(upper.values, [9, 9, 9, 9, 9, 9]);
assert.deepEqual([upper.primary.number, upper.changed.number], [1, 2]);
assert.equal(upper.yarrow.turns.length, 18);
assert.match(yarrowTrace(upper), /上爻 · 9 老陽/);
const lower = castYarrow(rounds(Array(18).fill(4)));
assert.deepEqual([lower.primary.number, lower.changed.number], [2, 1]);
assert.deepEqual(yarrowProgress(rounds([4, 4, 4])), { line: 1, round: 0, total: 49 });
console.log("Yarrow: all legal split paths, all four line values, and complete 18-turn casts passed.");
