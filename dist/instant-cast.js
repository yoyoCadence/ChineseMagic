import { turnsPerCast, yarrowProgress, yarrowTurn } from "./yarrow.js";

export function randomBelow(limit) {
  const range = 0x100000000;
  if (!Number.isInteger(limit) || limit < 1 || limit > range) throw new RangeError("Invalid random range");
  const upper = range - range % limit;
  const sample = new Uint32Array(1);
  do { crypto.getRandomValues(sample); } while (sample[0] >= upper);
  return sample[0] % limit;
}

export function simulateYarrowTurns(recorded, draw = randomBelow) {
  const turns = [...recorded];
  while (turns.length < turnsPerCast) {
    const { total } = yarrowProgress(turns);
    // Four equiprobable left remainder classes reproduce the conventional model.
    const leftRemainder = draw(4) + 1;
    const choices = Math.floor((total - 2 - leftRemainder) / 4) + 1;
    const left = leftRemainder + draw(choices) * 4;
    turns.push(yarrowTurn(total, left));
  }
  return turns;
}

export function instantObservations(numbers, draw = randomBelow) {
  // 24 is divisible by 6 and 8, giving balanced inputs to both modulus rules.
  const generated = [];
  const values = numbers.map((value, index) => {
    if (value !== null) return value;
    generated.push(index + 1);
    return draw(24) + 1;
  });
  return { values, generated };
}

export function instantDescription(data) {
  if (!data) return "";
  const parts = [];
  if (data.simulatedTurns) parts.push(`程式模擬 ${data.simulatedTurns} 變（每輪四種餘數等機率）`);
  if (data.simulatedThrows) parts.push(`一鍵完成剩餘 ${data.simulatedThrows} 擲`);
  if (data.defaultedTime) parts.push("時間取按鈕觸發當刻");
  if (data.generated?.length) parts.push("隨機補入第 " + data.generated.join("、") + " 個數（1–24）");
  return parts.join("。");
}
