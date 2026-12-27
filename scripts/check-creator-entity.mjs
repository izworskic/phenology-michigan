import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("pages/index.js", "utf8");
const bloom = readFileSync("pages/_app.js", "utf8");
const tracker = readFileSync("pages/bloom-tracker.js", "utf8");
const person = "https://chrisizworski.com/#person";
const profile = "https://chrisizworski.com/chris-izworski/";

assert.ok(page.includes(person), "canonical Person ID missing");
assert.match(page, /"@type": "Person", "@id": "https:\/\/chrisizworski\.com\/#person", name: "Chris Izworski", url: "https:\/\/chrisizworski\.com\/",/s, "Person url must identify the creator homepage");
assert.ok(page.includes(`href="${profile}">Chris Izworski</a>`), "homepage visible credit must link to the creator profile");
assert.ok(!page.includes('SITE + "/#person"'), "local Phenology Person ID must not be minted");
assert.ok(bloom.includes(`rel="author" href="${profile}"`), "site-wide canonical author link missing");
assert.ok(bloom.includes(`"@id": CHRIS_PERSON,\n      name: "Chris Izworski",\n      url: "https://chrisizworski.com/",`), "Bloom structured data must define the canonical Person");
assert.ok(bloom.includes("publisher: { \"@id\": CHRIS_PERSON }"), "Bloom publisher references must resolve to the canonical Person");
assert.ok(tracker.includes(`Built by <a href="${profile}">Chris Izworski</a>`), "Bloom Tracker needs visible profile credit");

console.log("Phenology creator entity checks passed.");

const { toolAuthor, primaryPicture } = await import("../lib/tool-picture.mjs");
assert.deepEqual(toolAuthor, { "@type":"Person", "@id":person, name:"Chris Izworski", url:"https://chrisizworski.com/" });
const subject = { "@type":"ImageObject", url:"https://example.org/photo.jpg", caption:"Spring", width:240, height:160, creditText:"Photographer" };
const primary = primaryPicture(subject);
assert.equal(primary.contentUrl, subject.url);
assert.equal(primary["@id"], subject.url);
assert.equal(primary.creditText, subject.creditText);
assert.ok(!primary.creator && !primary.contributor);
assert.throws(() => primaryPicture({...subject,creditText:""}), /Incomplete/);
for (const slug of ["michigan-trillium","salamander-migration","lake-smoke","frog-chorus","firefly-tracker","hummingbird-tracker","woodcock-sky-dance","frosty-mornings","wisconsin-bloom-tracker"]) {
  const html = readFileSync("pages/"+slug+".js", "utf8");
  assert.ok(html.includes("primaryImageOfPage:primaryPicture(preferredPicture)"), slug);
  assert.equal(html.split("image:{'@id':preferredPicture.url}").length, 3, slug);
  if (slug !== "frosty-mornings") assert.match(html, /'@graph':\[\s*toolAuthor,/, slug);
}
