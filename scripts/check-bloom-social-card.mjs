import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const png = readFileSync(new URL('../public/bloom-tracker-social.png', import.meta.url));
const home = readFileSync(new URL('../public/og-card.png', import.meta.url));
assert.ok(!png.equals(home), 'the bloom tracker needs its own image');
assert.ok(png.length > 20_000, 'social card must remain a nontrivial image');
assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'social card must decode to PNG');
assert.equal(png.readUInt32BE(16), 1200, 'social card must remain 1200px wide');
assert.equal(png.readUInt32BE(20), 630, 'social card must remain 630px high');

// A valid header alone is insufficient. Validate the actual image stream.
const payload = [];
let complete = false;
for (let i = 8; i + 12 <= png.length;) {
  const end = i + 8 + png.readUInt32BE(i);
  assert.ok(end + 4 <= png.length, 'truncated PNG chunk');
  const type = png.toString('ascii', i + 4, i + 8);
  if (type === 'IDAT') payload.push(png.subarray(i + 8, end));
  if (type === 'IEND') complete = true;
  i = end + 4;
}
assert.ok(complete && inflateSync(Buffer.concat(payload)).length > 1200 * 630);
console.log('Bloom social card checks passed.');
