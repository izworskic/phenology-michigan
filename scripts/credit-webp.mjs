// Only for the art-directed, generated almanac series. Accept one opaque VP8
// bitstream. Preserve it byte for byte and allow exactly one public XMP packet.
import assert from "node:assert/strict";
import { artist, credit, gallery } from "../lib/art-credits.mjs";

function chunk(name, bytes) {
  const tag = Buffer.alloc(8);
  tag.write(name);
  tag.writeUInt32LE(bytes.length, 4);
  return Buffer.concat([tag, bytes, Buffer.alloc(bytes.length % 2)]);
}

export function stamp(data, title) {
  assert.equal(data.toString("latin1", 0, 4), "RIFF");
  assert.equal(data.readUInt32LE(4) + 8, data.length);
  assert.equal(data.toString("latin1", 8, 16), "WEBPVP8 ");
  const n = data.readUInt32LE(16);
  assert.equal(20 + n + n % 2, data.length);
  assert.equal(data.toString("hex", 23, 26), "9d012a");
  const header = Buffer.alloc(10);
  header[0] = 4;
  header.writeUIntLE((data.readUInt16LE(26) & 16383) - 1, 4, 3);
  header.writeUIntLE((data.readUInt16LE(28) & 16383) - 1, 7, 3);
  const escaped = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const packet = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
    '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/">' +
    '<dc:title><rdf:Alt><rdf:li xml:lang="x-default">' + escaped + '</rdf:li></rdf:Alt></dc:title>' +
    '<dc:contributor><rdf:Bag><rdf:li>' + artist + '</rdf:li></rdf:Bag></dc:contributor>' +
    '<photoshop:Credit>' + credit + '</photoshop:Credit><dc:source>' + gallery + '</dc:source>' +
    '<Iptc4xmpExt:DigitalSourceType>http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia</Iptc4xmpExt:DigitalSourceType>' +
    '</rdf:Description></rdf:RDF></x:xmpmeta>';
  return chunk("RIFF", Buffer.concat([Buffer.from("WEBP"), chunk("VP8X", header), data.subarray(12), chunk("XMP ", Buffer.from(packet))]));
}

export function verify(data, title) {
  assert.equal(data.toString("latin1", 12, 16), "VP8X");
  const n = data.readUInt32LE(34);
  const plain = chunk("RIFF", Buffer.concat([Buffer.from("WEBP"), data.subarray(30, 38 + n + n % 2)]));
  assert.ok(stamp(plain, title).equals(data), "Missing, altered or unexpected almanac metadata");
  return plain;
}
