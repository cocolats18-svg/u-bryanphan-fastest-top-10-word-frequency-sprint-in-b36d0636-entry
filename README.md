# Fastest Top-10 Word Frequency Sprint

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/cocolats18-svg/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636-entry/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/cocolats18-svg/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636-entry/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

`main.ts` (Node 22, standard library only) reads the single
`/input/<id>.in` file — lowercase `a-z` words separated by whitespace —
and writes the ten most frequent words to `/output/<id>.out`, one
`<word> <count>` per line, sorted by count descending and then word
lexicographically ascending (all words when fewer than ten distinct).

## Approach

One pass over the raw input bytes. Each word is hashed (multiply-257)
as it is scanned and counted in a custom open-addressing hash table
held in typed arrays: start offset, length and count per slot, sized
to a power of two comfortably above the distinct-word count the file
can hold. Probing compares the actual bytes, so hash collisions —
including crafted equal-hash word pairs — never merge distinct words,
and words of any length (up to 3,000 letters in the hidden tests,
sharing long prefixes) are counted exactly. Counts live in an
`Int32Array`, so frequencies past 65,535 are fine, and there is no
plain-object counter for the word `constructor` to break. One- and
two-letter words bypass the table and count directly in a 729-entry
array. No string is allocated per occurrence: the final selection
sweep visits only occupied slots, keeps the best ten in sorted order,
and compares candidates byte by byte against the current tenth entry
— so when tens of thousands of words tie at the tenth count, most are
rejected by their first letter with nothing materialised. Only the
surviving ten words are turned into strings, then merged with the
short-word counts.

## Local timing

All four kit examples (including the 1.37 MB practice test) reproduce
the reference output byte for byte, and 49 randomized/edge cases match
a brute-force reference. In-process solve time (best of repeated runs,
excluding Node start-up) on synthetic inputs shaped like the hidden
tests: about 13 ms on the practice test, 11 ms on 38,400 distinct
words all tied at count 3, 7 ms on 88,000 mostly-singleton distinct
words, 12 ms on 430,082 words over 7 distinct words, and 15 ms on a
3.9 MB file of long shared-prefix words — well inside the 1.5 s
per-case cap.
