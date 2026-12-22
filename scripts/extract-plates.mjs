// Maintenance only. Recut when replacing an approved 1536×1024 source sheet.
// Do not run in a page request, weekly generation or a deployment.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { seasons, sheetTitle } from "../lib/illustrations.mjs";
import { stamp, verify } from "./credit-webp.mjs";

mkdirSync("public/almanac/plates", { recursive: true });
for (const { season, entries } of seasons) {
  const src = "public/almanac/" + season.toLowerCase() + ".webp";
  const plain = verify(readFileSync(src), sheetTitle(season));
  if (plain.readUInt16LE(26) !== 1536 || plain.readUInt16LE(28) !== 1024)
    throw Error("Review the new sheet geometry first");
  for (const { slot, width, height, subject, src: dst } of entries) {
    const x = slot % 3 * width;
    const y = [1, 342, 683][Math.floor(slot / 3)];
    const crop = execFileSync("convert", [src, "-crop", width + "x" + height + "+" + x + "+" + y, "+repage", "-strip", "-quality", "92", "webp:-"]);
    writeFileSync("public" + dst, stamp(crop, subject));
  }
}
