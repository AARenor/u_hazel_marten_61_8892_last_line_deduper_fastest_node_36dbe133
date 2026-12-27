const fs = require('node:fs');

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inputDir)[0];
const bytes = fs.readFileSync(inputDir + '/' + name);
const n = bytes.length;

let capacity = 2;
while (capacity < n / 8) capacity *= 2;
let mask = capacity - 1;
let hashes = new Int32Array(capacity);
let positions = new Int32Array(capacity);
let lengths = new Int32Array(capacity);
let count = 0;

let end = n - 1;
let writeEnd = n;
while (end > 0) {
  let i = end - 1;
  let hash = -2128831035;
  while (i >= 0 && bytes[i] !== 10) {
    hash = Math.imul(hash ^ bytes[i], 16777619);
    i--;
  }
  const start = i + 1;
  const length = end - start;
  let slot = hash & mask;
  let seen = false;
  while (positions[slot] !== 0) {
    const other = positions[slot] - 1;
    if (hashes[slot] === hash && lengths[slot] === length) {
      let same = true;
      for (let k = 0; k < length; k++) {
        if (bytes[other + k] !== bytes[start + k]) {
          same = false;
          break;
        }
      }
      if (same) {
        seen = true;
        break;
      }
    }
    slot = (slot + 1) & mask;
  }
  if (!seen) {
    if ((count + 1) * 4 > capacity * 3) {
      const oldHashes = hashes;
      const oldPositions = positions;
      const oldLengths = lengths;
      capacity *= 2;
      mask = capacity - 1;
      hashes = new Int32Array(capacity);
      positions = new Int32Array(capacity);
      lengths = new Int32Array(capacity);
      for (let j = 0; j < oldPositions.length; j++) {
        const position = oldPositions[j];
        if (position !== 0) {
          let newSlot = oldHashes[j] & mask;
          while (positions[newSlot] !== 0) newSlot = (newSlot + 1) & mask;
          hashes[newSlot] = oldHashes[j];
          positions[newSlot] = position;
          lengths[newSlot] = oldLengths[j];
        }
      }
      slot = hash & mask;
      while (positions[slot] !== 0) slot = (slot + 1) & mask;
    }
    const destination = writeEnd - length - 1;
    bytes.copyWithin(destination, start, end + 1);
    writeEnd = destination;
    hashes[slot] = hash;
    positions[slot] = destination + 1;
    lengths[slot] = length;
    count++;
  }
  end = i;
}

fs.writeFileSync(outputDir + '/' + name.slice(0, -2) + 'out', bytes.subarray(writeEnd));
