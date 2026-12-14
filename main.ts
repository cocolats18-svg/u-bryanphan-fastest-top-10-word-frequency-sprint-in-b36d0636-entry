// Fastest Top-10 Word Frequency Sprint — Node 22, standard library only.
//
// Reads the single /input/<id>.in file (lowercase a-z words separated by
// whitespace) and writes the ten most frequent words to /output/<id>.out,
// one "<word> <count>" per line, count descending then word ascending.
//
// Approach: one pass over the raw bytes. Each word is hashed as it is
// scanned and counted in a custom open-addressing table held in typed
// arrays (start offset, length, count per slot). Probing compares the
// actual bytes, so hash collisions — including the crafted equal-hash
// word pairs — never merge distinct words, and words of any length
// (the hidden tests go to 3,000 letters) are handled exactly, and
// one-/two-letter words count directly in a small array. No string is
// allocated per occurrence; the top-10 selection compares raw bytes
// and only the surviving ten words are materialised.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;

// Table capacity: a power of two comfortably above the distinct-word
// count a file this size can hold, so probing stays near one step.
let cap = 1024;
while (cap < n / 4) cap <<= 1;
const mask = cap - 1;
const starts = new Int32Array(cap);
const lens = new Int32Array(cap);
const counts = new Int32Array(cap); // a zero count marks an empty slot
// Occupied slots in insertion order, so the final selection sweep
// visits distinct words only instead of scanning the whole table.
const occupied = new Int32Array(cap);
let distinct = 0;
// One- and two-letter words (702 of them) bypass the table entirely
// and count directly in a small array indexed by their letters.
const smallCounts = new Int32Array(27 * 27);

let start = -1;
let hash = 0;
for (let i = 0; i <= n; i++) {
  const b = i < n ? buf[i] : 32; // sentinel whitespace flushes a trailing word
  if (b >= 97 && b <= 122) {
    if (start < 0) {
      start = i;
      hash = 0;
    }
    hash = (Math.imul(hash, 257) + (b - 96)) | 0;
  } else if (start >= 0) {
    const len = i - start;
    if (len <= 2) {
      smallCounts[(buf[start] - 96) * 27 + (len === 2 ? buf[start + 1] - 96 : 0)]++;
    } else {
      let idx = (hash ^ (hash >>> 16)) & mask;
      for (;;) {
        const c = counts[idx];
        if (c === 0) {
          starts[idx] = start;
          lens[idx] = len;
          counts[idx] = 1;
          occupied[distinct++] = idx;
          break;
        }
        if (lens[idx] === len) {
          const st = starts[idx];
          let eq = true;
          for (let j = 0; j < len; j++) {
            if (buf[st + j] !== buf[start + j]) {
              eq = false;
              break;
            }
          }
          if (eq) {
            counts[idx] = c + 1;
            break;
          }
        }
        idx = (idx + 1) & mask;
      }
    }
    start = -1;
  }
}

// Keep the best ten table words in sorted order, comparing candidates
// byte by byte against the current entries. This matters when tens of
// thousands of words tie at the tenth count: most are rejected by their
// first letter, with no string materialised for any of them.
const topCounts = [];
const topStarts = [];
const topLens = [];
const cmpWord = (cs, cl, ts, tl) => {
  const m = cl < tl ? cl : tl;
  for (let j = 0; j < m; j++) {
    const d = buf[cs + j] - buf[ts + j];
    if (d !== 0) return d;
  }
  return cl - tl;
};
for (let i = 0; i < distinct; i++) {
  const idx = occupied[i];
  const c = counts[idx];
  if (topCounts.length === 10) {
    if (c < topCounts[9]) continue;
    if (c === topCounts[9] && cmpWord(starts[idx], lens[idx], topStarts[9], topLens[9]) > 0) {
      continue;
    }
  }
  let pos = topCounts.length < 10 ? topCounts.length : 9;
  while (
    pos > 0 &&
    (topCounts[pos - 1] < c ||
      (topCounts[pos - 1] === c &&
        cmpWord(starts[idx], lens[idx], topStarts[pos - 1], topLens[pos - 1]) < 0))
  ) {
    topCounts[pos] = topCounts[pos - 1];
    topStarts[pos] = topStarts[pos - 1];
    topLens[pos] = topLens[pos - 1];
    pos--;
  }
  topCounts[pos] = c;
  topStarts[pos] = starts[idx];
  topLens[pos] = lens[idx];
}

// Materialise the (at most ten) surviving words, then merge in the
// one- and two-letter words counted outside the table.
const topWords = topStarts.map((s, i) => buf.toString('latin1', s, s + topLens[i]));
for (let k = 0; k < smallCounts.length; k++) {
  const c = smallCounts[k];
  if (c === 0) continue;
  const a = (k / 27) | 0;
  const b = k % 27;
  const w = String.fromCharCode(96 + a) + (b ? String.fromCharCode(96 + b) : '');
  if (topCounts.length === 10 && (c < topCounts[9] || (c === topCounts[9] && w > topWords[9]))) {
    continue;
  }
  let pos = topWords.length < 10 ? topWords.length : 9;
  while (
    pos > 0 &&
    (topCounts[pos - 1] < c || (topCounts[pos - 1] === c && topWords[pos - 1] > w))
  ) {
    topWords[pos] = topWords[pos - 1];
    topCounts[pos] = topCounts[pos - 1];
    pos--;
  }
  topWords[pos] = w;
  topCounts[pos] = c;
}

let out = '';
for (let i = 0; i < topWords.length; i++) out += topWords[i] + ' ' + topCounts[i] + '\n';
writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out);
