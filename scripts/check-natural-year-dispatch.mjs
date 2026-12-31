import assert from "node:assert/strict";
import fs from "node:fs";
import CATALOG from "../data/natural-year-connections.json" with {type:"json"};
import DISPATCH from "../data/natural-year-dispatch.json" with {type:"json"};
import { validateNaturalYearDispatch } from "../lib/natural-year-dispatch.mjs";

assert.equal(CATALOG.schema, "natural-year-connections-v1");
assert.equal(CATALOG.regions.length, 7);
assert.ok(CATALOG.experiences.length >= 8);
assert.equal(new Set(CATALOG.experiences.map(x=>x.id)).size, CATALOG.experiences.length);

for(const e of CATALOG.experiences) {
  if(e.url.startsWith("/")){
    assert.ok(fs.existsSync(new URL("../pages" + e.url + ".js",import.meta.url)),e.url+" must resolve to an existing specialist route");
  }else if(e.url.startsWith("#")){
    assert.equal(e.url,"#turning-year","External anchors must be deliberately approved");
  }else{
    assert.equal(e.url,"https://michiganbirdingreport.com");
  }
  assert.ok(Number.isInteger(e.startDoy) && e.startDoy >= 1 && e.startDoy <= 365);
  assert.ok(Number.isInteger(e.endDoy) && e.endDoy >= 1 && e.endDoy <= 365);
  assert.ok(e.what?.length >= 35 && e.caution?.length >= 35,"Visitor copy and uncertainty must be meaningful");
}
assert.equal(DISPATCH.schema,"natural-year-dispatch-v1");
assert.ok(validateNaturalYearDispatch(DISPATCH,new Date(DISPATCH.asOfDate+"T16:00:00Z")),"Dated version must pass schema and source gates");
assert.equal(validateNaturalYearDispatch(DISPATCH,new Date(Date.parse(DISPATCH.asOfDate+"T16:00:00Z")+20*86400000)),null,"Outdated dispatch must never be shown as current");
assert.equal(validateNaturalYearDispatch({...DISPATCH,asOfDate:"2099-01-01"},new Date(DISPATCH.asOfDate+"T16:00:00Z")),null,"Future reports must not be published");
assert.equal(validateNaturalYearDispatch({...DISPATCH,active:[{...DISPATCH.active[0],url:"https://evil.example/"}]},new Date(DISPATCH.asOfDate+"T16:00:00Z")),null,"Never accept unapproved navigation links");
// The winter feed can legitimately contain no observations. Always run
// both rejection checks with a valid current report as the positive control.
const observation = DISPATCH.reports[0] ?? {
  date: DISPATCH.asOfDate, evidence: "statewide-reported-phenophase",
  source: "USA-NPN Nature's Notebook", sourceUrl: "https://www.usanpn.org/data",
  name: "Test species", phase: "Test phase"
};
const referenceDate = new Date(DISPATCH.asOfDate+"T16:00:00Z");
const withReport = {...DISPATCH, reportsState:"recent-statewide-reports", reports:[observation]};
assert.ok(validateNaturalYearDispatch(withReport,referenceDate),"Valid current report must pass");
assert.equal(validateNaturalYearDispatch({...withReport,reports:[{...observation,sourceUrl:"https://fake.example"}]},referenceDate),null,"Only exact USA-NPN evidence link is allowed");
assert.equal(validateNaturalYearDispatch({...withReport,reportsState:"archive-only"},referenceDate),null,"Stale mode must not keep reporting current notes");
assert.ok(validateNaturalYearDispatch({...DISPATCH,reportsState:"archive-only",reports:[]},referenceDate),"Archive-only is valid when there are no current reports");

const page=fs.readFileSync(new URL("../pages/index.js",import.meta.url),"utf8");
const component=fs.readFileSync(new URL("../components/NaturalYearDispatch.js",import.meta.url),"utf8");
const css=fs.readFileSync(new URL("../public/natural-year-dispatch.css",import.meta.url),"utf8");
const worker=fs.readFileSync(new URL("./build-natural-year-dispatch.py",import.meta.url),"utf8");
assert.ok(page.includes('<NaturalYearDispatch read={naturalYear} geography={geographyEvidence} />'), 'Preserve original dispatch and add regional observations without replacing the visitor journey');
assert.ok(page.includes("readNaturalYearDispatch()"));
assert.ok(page.includes('id="turning-year"'));
assert.ok(page.includes("<SpeciesTrialObservatory data={speciesTrials} />"),"Preserve complete scientific observatory");
assert.ok(page.includes("<SeasonalFieldRead read={fieldRead} />"),"Preserve dated Python field evidence");
assert.ok(page.includes('<link rel="canonical" href={SITE + "/"} />'));
assert.ok(component.includes("Right now") && component.includes("Across Michigan") && component.includes("Next on the calendar") && component.includes("Compare regions"), "Preserve every visitor lens while adding reported geographic science");
assert.ok(component.includes("/michigan-trillium#tri-site-science"),"Historical spring evidence should connect directly to the verified field research program");
assert.ok(component.includes("What observers actually reported") && component.includes("statewide") && component.includes("This overview never"));
assert.ok(component.includes("not a local first-flower or first-bird prediction"),"The region-view explanation must explicitly disclose the modeling limit");
assert.ok(css.includes("@media(max-width:520px)"));
assert.ok(worker.includes("observed_reports")&&worker.includes("historical_regions")&&worker.includes("MAX_SIGNALS_AGE_DAYS"));
console.log("Natural-year dispatch: confirmed specialist routes, archive freshness, regional historical scope, statewide observations, source trust, existing homepage preservation and mobile styling passed.");
