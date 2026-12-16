import {useContext} from "react";
import {FieldSelection} from "./FieldSelection";
import {shortDate} from "../lib/field-week.mjs";
import {Bird, Leaf} from "lucide-react";

function Entry({name,date,detail}){
 return <li className="rg-row"><div><strong>{name}</strong>{detail&&<small>{detail}</small>}</div>
  <time dateTime={date} title={date}>{shortDate(date)}</time></li>;
}

export function BirdList({sample,Heading}){
 const {county,birds,state,notable,link,reload}=sample;
 const record=useContext(FieldSelection)?.feature?.record;
 // Keep date order and expose the illustrated report without another click.
 const featured=record?.region===sample.id && record.source==="eBird"
   ? birds.findIndex(b=>b.name===record.subject && b.date===record.day) : -1;
 const limit=Math.max(3,featured+1);
 return <section className="rg-birds" key={sample.id} aria-label={"Birds in "+county}>
  <Heading><Bird size={18} aria-hidden="true"/>{notable?"Notable birds":"Birds"} · {county}</Heading>
  <div aria-live="polite">
   {state==="loading" ? <p>Checking {county} sightings…<noscript> Open eBird below to check reports without JavaScript.</noscript></p> :
   state==="unavailable" ? <p>We couldn’t reach the {county} bird reports. <button type="button" onClick={reload}>Try again</button></p> :
   birds.length ? <>
     <ul>{birds.slice(0,limit).map(b=><Entry key={b.name} {...b} detail={notable&&!b.reviewed?"Review pending":null}/>)}</ul>
     {birds.length>limit&&<details><summary>Show {birds.length-limit} more {birds.length===limit+1?"bird":"birds"}</summary>
      <ul>{birds.slice(limit).map(b=><Entry key={b.name} {...b} detail={notable&&!b.reviewed?"Review pending":null}/>)}</ul></details>}
    </> : <p>No {county} bird reports reached this page in the past ten days.</p>}
  </div>
  <footer><a href={link} target="_blank" rel="noreferrer">{county} on eBird ↗</a> · Sightings from the past 10 days</footer>
 </section>
}

export default function RegionalReports({reports,group="all",compact=false}){
 const Heading=compact?"h4":"h3";
 const {sample,rows,note,place}=reports;
 const visible=rows.filter(r=>group==="all"||group===r.group);
 const label={birds:"Bird activity",plants:"Plants",insects:"Insects",all:"Seasonal changes"}[group];
 const birds=group==="all"||group==="birds";
 return <div className={"rg-results"+(compact?" rg-stack":"")} key={sample.id+group}>
  {birds&&<BirdList sample={sample} Heading={Heading}/>}
  <section className="rg-observations">
   <Heading><Leaf size={18} aria-hidden="true"/>{label}</Heading>
   {visible.length ? <ul>{visible.map((r,i)=><Entry key={i} {...r} detail={<>{r.detail} · <a href={r.link} target="_blank" rel="noreferrer">{r.source} ↗</a></>}/>)}</ul> :
    !note && <p>The {place} page has no fresh {group==="all"?"field notes":label.toLowerCase()+" notes"} from these two sources. A quiet page leaves plenty to look for.</p>}
   {note&&<p>{place} · {note}</p>}
   {reports.window&&<footer>{reports.window} · USA-NPN and iNaturalist</footer>}
  </section>
 </div>
}
