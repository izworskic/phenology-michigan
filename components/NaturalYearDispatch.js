import {fromGuide} from "../lib/almanac-route.mjs";
import { FieldSelection } from "./FieldSelection";
import RegionalReports from "./RegionalReports";
import {routeFor} from "../lib/field-week.mjs";
import { useContext, useState } from "react";
import dynamic from "next/dynamic";
const MichiganPhenophaseMap = dynamic(() => import("./MichiganPhenophaseMap"), {ssr:false});
const PhenophaseTimeMachine = dynamic(() => import("./PhenophaseTimeMachine"), {ssr:false});
import { Leaf, Flower2, Bird, Waves, CloudSun, MapPin, ArrowRight, CalendarDays, Microscope, Clock3, PawPrint } from "lucide-react";

const ICONS = {plants: Flower2, birds: Bird, wildlife: PawPrint, weather: CloudSun, water: Waves};
const LABEL = {plants:"Plants",birds:"Birds",wildlife:"Wildlife",weather:"Weather",water:"Water"};
const labelDate = s => {
  if (!s) return "Date unavailable";
  return new Date(s+"T12:00:00Z").toLocaleDateString("en-US",{timeZone:"UTC",month:"short",day:"numeric"});
};
const springDate = mmdd => mmdd ? labelDate("2027-"+mmdd) : "Not supported";
const dayFromSpring = mmdd => mmdd ? Math.floor((Date.parse("2027-"+mmdd+"T12:00:00Z")-Date.parse("2027-01-01T12:00:00Z"))/86400000)+1 : null;
const percent = mmdd => Math.max(0,Math.min(100,100*(dayFromSpring(mmdd)-90)/92));
const nextMonth = day => new Date(Date.UTC(2027,0,day)).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});
const DETAIL = {
  next:{title:"Next on the calendar"},
  regions:{title:"Spring timing by region"},
  history:{title:"Turn back the calendar"},
};
function WatchLink({row, next=false}) {
  const {area}=useContext(FieldSelection);
  const {href,action,scope}=routeFor(row,area);
  const Icon=ICONS[row.category]||Leaf;
  return <article className="ny-watch">
    <div className="ny-watch-top">
      <span className="ny-watch-icon"><Icon size={18}/></span>
      <div className="ny-watch-copy">
        <span className="ny-watch-category">{LABEL[row.category]||"Nature"} · {next ? "Usual start" : "Usual seasonal window"}</span>
        <h4>{row.title}</h4>
      </div>
      {next && <span className="ny-watch-start">{nextMonth(row.windowStartDoy)}</span>}
    </div>
    <p>{row.what}</p>
    <a href={fromGuide(href,area)} className="ny-watch-link">{action} <ArrowRight size={15}/></a>
    <details className="ny-watch-caution">
      <summary>How to read these dates</summary>
      <p>{row.caution} <span>{scope} · {row.scope}.</span></p>
    </details>
  </article>;
}

function Report({entry}) {
  const Icon=ICONS[entry.category]||Leaf;
  return <div className="ny-report">
    <div className="ny-report-icon"><Icon size={19}/></div>
    <div className="ny-report-body">
      <div className="ny-report-name">{entry.name}</div>
      <div className="ny-report-phase">{entry.phase}</div>
    </div>
    <time dateTime={entry.date} className="ny-report-date">{labelDate(entry.date)}</time>
  </div>;
}

function HistoricalBand({name, entry, note, href}) {
  return <article className="ny-history-row">
    <div className="ny-history-head"><div><h4>{name}</h4><p>{note}</p></div><a href={href}>Read the field guide <ArrowRight size={14}/></a></div>
    {entry ? <>
      <div className="ny-range-wrap" aria-label={`Historical reporting window ${springDate(entry.start)} to ${springDate(entry.end)}, reporting center ${springDate(entry.center)}`}>
        <div className="ny-range-rail">
          <span className="ny-range-window" style={{left:percent(entry.start)+"%",width:Math.max(1,percent(entry.end)-percent(entry.start))+"%"}}/>
          <span className="ny-range-center" style={{left:percent(entry.center)+"%"}}/>
        </div>
        <div className="ny-range-dates"><span>Apr 1</span><span>May 1</span><span>Jun 1</span></div>
      </div>
      <p className="ny-history-explain"><strong>{springDate(entry.start)} – {springDate(entry.end)}</strong>, historical reporting center near {springDate(entry.center)} · {entry.years} qualifying years. These are not locally confirmed first events.</p>
    </> : <p className="ny-history-unavailable">Not enough independently supported reporting history for this region. No date is inferred.</p>}
  </article>;
}

export default function NaturalYearDispatch({read,geography}) {
  const {area,lens:view,setLens:setView,reports}=useContext(FieldSelection);
  const [historical,setHistorical]=useState(null);
  const linked={"saginaw-bay":"saginaw-bay",detroit:"southeast",kalamazoo:"southwest","grand-rapids":"west",gaylord:"north",houghton:"westup"}[area];
  const region=historical?.area===area?historical.id:linked;
  const chosen=read?.historicalRegions?.find(r=>r.id===region);
  const recent=read?.reports||[];
  const current=read?.active||[];
  const future=read?.upcoming||[];
  const local=view==="now"||view==="map";
  const switchTo=(id)=>{
    setView(id);
    requestAnimationFrame(()=>{
      const top=document.getElementById("living-season");
      if(top && (top.getBoundingClientRect().top>120 || top.getBoundingClientRect().top<0))
        top.scrollIntoView({block:"start"});
    });
  };
  return <section className="ny-dispatch rg-dispatch" id="living-season" aria-labelledby="ny-dispatch-heading">
    <header className="rg-head">
      <div>
        <span className="rg-caption">{local?"Recent field reports":"Explore Michigan"}</span>
        <h2 id="ny-dispatch-heading">{local?reports.place:DETAIL[view].title}</h2>
      </div>
      <div className="rg-switch" role="group" aria-label="Local reports">
        <button type="button" aria-pressed={view==="now"} onClick={()=>switchTo("now")}>List</button>
        <button type="button" className="fw-map" aria-pressed={view==="map"} onClick={()=>switchTo("map")}><MapPin size={16}/>Region map</button>
      </div>
    </header>
    {view==="now" && <RegionalReports reports={reports}/>}
    {(view==="map"||view==="history") && <noscript><p>The interactive map needs JavaScript. <a href={"?region="+area+"#living-season"}>Read the local reports</a></p></noscript>}
    {view==="map" && <div id="field-map">
       <MichiganPhenophaseMap data={geography} />
       <a className="fw-back" href="#field-week" onClick={()=>setView("now")}>↑ Back to the field guide</a>
    </div>}
    {view==="now" && read && <details className="rg-whole" key={area}>
      <summary>Statewide reports &amp; seasonal watches · {labelDate(read.asOfDate)}</summary>
      <div className="ny-columns">
       <article className="ny-notebook">
        <div className="ny-section-title"><Leaf size={19}/><h4>What observers actually reported</h4></div>
        <p className="ny-scope">Across Michigan · USA-NPN Nature’s Notebook · statewide sample</p>
        {recent.length ? <div className="ny-reports">{recent.map((o,i)=><Report entry={o} key={i}/>)}</div> :
         <p>There are no current statewide reports to show.</p>}
        <a href="https://www.usanpn.org/data" target="_blank" rel="noreferrer">Visit USA-NPN ↗</a>
       </article>
       <div className="ny-watches"><div className="ny-section-title"><Clock3 size={19}/><h4>Right now on the calendar</h4></div>
        {current.length ? current.map(w=><WatchLink row={w} key={w.id}/>) : <p>There’s a pause between chapters on the calendar.</p>}
       </div>
      </div>
      <p>This overview never treats a statewide report as a local sighting. A seasonal window describes usual timing.</p>
    </details>}
    <div className="rg-more" role="group" aria-label="Other ways to explore">
      {[["history","Turn back the calendar"],["next","Next on the calendar"],["regions","Compare regions"]].map(([id,label])=>
        <button key={id} type="button" aria-pressed={view===id} onClick={()=>switchTo(view===id?"now":id)}>{label}</button>)}
    </div>
    {!local && <div className="ny-inner">
      {view==="history" && <PhenophaseTimeMachine />}
      {view!=="history"&&!read&&<p>Spring history and upcoming windows are temporarily unavailable. The field guide still has seasonal suggestions.</p>}
      {view==="next" && read && <div className="ny-next-grid">
        {future.length?future.map(w=><WatchLink row={w} key={w.id} next/>):<p className="ny-empty">The next dates haven’t come through. You can still read the year by month below.</p>}
        <div className="ny-next-note"><CalendarDays size={19}/><p>A date in this column is a good time to start looking. The trilliums will have the last word. Check the local guide before making a trip.</p></div>
      </div>}
      {view==="regions" && read && <div className="ny-regional">
        <div className="ny-region-picker"><MapPin size={18}/><label htmlFor="ny-regions">Spring history area</label>
          <select id="ny-regions" value={chosen?.id||""} onChange={e=>setHistorical({area,id:e.target.value})}>
            {!linked && <option value="">Choose a comparison area</option>}
            {read.historicalRegions.map(r=><option value={r.id} key={r.id}>{r.name}</option>)}
          </select>
        </div>
        {!chosen ? <p>We don’t have a spring record that fits {reports.place}. Choose one of the seven areas above for a comparison.</p> : <>
        <p className="ny-region-scope">{chosen.scopeNote}. These histories describe spring reporting patterns. Local weather instruments appear separately below.</p>
        <div className="ny-history-grid">
          <HistoricalBand name="Large-flowered trillium" entry={chosen.trillium} note={"Flowering-annotated public reports · "+chosen.trilliumSampleRegion} href="/michigan-trillium"/>
          <HistoricalBand name="Ruby-throated hummingbird" entry={chosen.hummingbird} note={"First public spring reports"+(chosen.birdSampleRegion?" · "+chosen.birdSampleRegion:"")} href="/hummingbird-tracker"/>
        </div>
        </>}
        <div className="ny-region-fine"><Microscope size={17}/><div>These windows come from the independently tested historical species archives, not a local first-flower or first-bird prediction. Where history is insufficient, the date is withheld.<p><a href="/michigan-trillium#tri-site-science">See how first-flower research is evaluated <ArrowRight size={13}/></a></p></div></div>
      </div>}
      <button type="button" className="rg-return" onClick={()=>switchTo("now")}>← Return to {reports.place}</button>
    </div>}
  </section>;
}
