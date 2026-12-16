import assert from "node:assert/strict";
import {regions} from "../lib/field-week.mjs";
import {birdArea, countySample} from "../lib/bird-areas.mjs";
import {readRegionBirds} from "../lib/region-birds.mjs";
const codes = {
  detroit:"163",kalamazoo:"077","grand-rapids":"081",lansing:"065","saginaw-bay":"017",
  "traverse-city":"055",gaylord:"137",marquette:"103",houghton:"061"
};
assert.deepEqual(regions.map(r=>r.id).sort(), Object.keys(codes).sort());
for(const [id, code] of Object.entries({...codes,"fish-point":"157",ferguson:"145"})){
  assert.equal(birdArea(id).code, "US-MI-"+code);
  assert.ok(birdArea(id).link.endsWith("/US-MI-"+code+"/recent"));
}
for(const id of [undefined,"","toString","__proto__",["detroit"],"US-MI-061","../houghton"]){
  assert.equal(birdArea(id),null);
  assert.equal(await readRegionBirds(id),null);
}
const today="2026-12-16";
const entry={comName:"Example bird",obsValid:true,obsDt:today+" 08:42",lat:42,lng:-80,locName:"hidden",subId:"hidden",subnational2Code:"US-MI-061"};
const records=[{...entry,obsDt:"2026-12-13"},entry,...[
  {obsDt:"2026-12-05"},{obsDt:"2026-12-17"},{obsDt:"2026-11-31"},{obsDt:"invalid"},
  {locationPrivate:true},{subnational2Code:"US-MI-017"},{obsValid:false}
].map(patch=>({...entry,comName:"Drop me",...patch})),null];
const expected={id:"houghton",asOf:today,state:"ready",birds:[{name:entry.comName,date:today}]};
assert.deepEqual(countySample("houghton",records,today),expected);
assert.equal(countySample("detroit",records,today).state,"empty");
assert.equal(countySample("detroit",{},today),null);
assert.equal(countySample("detroit",[],today).state,"empty");
const now=new Date("2026-12-17T02:00:00Z"); // Still Dec 16 in Michigan.
const oldToken=process.env.EBIRD_API_TOKEN, oldFetch=global.fetch;
try {
  delete process.env.EBIRD_API_TOKEN;
  assert.equal((await readRegionBirds("houghton",now)).state,"unavailable");
  process.env.EBIRD_API_TOKEN="fixture";
  let req;
  global.fetch=async(url,opts)=>{ req={url,opts};return Response.json(records); };
  assert.deepEqual(await readRegionBirds("houghton",now),expected);
  assert.match(req.url,/^https:\/\/api\.ebird\.org\/v2\/data\/obs\/US-MI-061\/recent\?/);
  assert.equal(req.opts.headers["X-eBirdApiToken"],"fixture");
  for(const response of [()=>Response.json({}),()=>new Response("",{status:503}),()=>{throw Error("timeout")}]){
    global.fetch=response;
    assert.deepEqual(await readRegionBirds("detroit",now),{id:"detroit",asOf:today,state:"unavailable",birds:[]});
  }
} finally {
  global.fetch=oldFetch;
  if(oldToken===undefined)delete process.env.EBIRD_API_TOKEN;
  else process.env.EBIRD_API_TOKEN=oldToken;
}
console.log("PASS county routing, dates, privacy, provenance and unavailable vs empty bird reports");
