import {essayFor} from "../lib/almanac.mjs";
import {FieldSelection} from "./FieldSelection";
import {useContext,useEffect,useMemo,useRef,useState} from 'react';
import Script from 'next/script';
import {Leaf,Flower2,Bug,Bird,Info,AlertCircle} from 'lucide-react';
import RegionalReports from "./RegionalReports";
import {regions as centers} from "../lib/field-week.mjs";

// CARTO is already the site-wide Michigan mapping standard. This public,
// domain-restricted key is shared with FrogMap, FireflyCartoMap and Trillium.
const CARTO='cb1_2y8f_1_1ee5e3a872c91d0ebf5d7b88';
const ATTR='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>';
const BOUNDS=[[41.68,-90.5],[48.26,-82.12]];
const FILTERS=[['all','All'],['plants','Plants'],['insects','Insects'],['birds','Birds']];
const ICONS={plants:Flower2,insects:Bug,birds:Bird};
const dateLabel=x=>x?new Date(x+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'}):'Date unavailable';
// City labels point at the same nine broad reference areas, never a site or count.
const labels={
  detroit:"Detroit",kalamazoo:"Kalamazoo","grand-rapids":"Grand Rapids",
  lansing:"Lansing","saginaw-bay":"Bay City","traverse-city":"Traverse City",
  gaylord:"Gaylord",marquette:"Marquette",houghton:"Keweenaw",
};
const west=new Set(["traverse-city","grand-rapids","kalamazoo","houghton"]);
function regionIcon(L,id,selected){
  const side=west.has(id)?"west":"east";
  return L.divIcon({className:"nygeo-marker-wrap",iconSize:[24,24],iconAnchor:[12,12],
    html:'<span class="nygeo-pin '+side+(selected?' selected':'')+'"><b>'+labels[id]+'</b></span>'});
}
export default function MichiganPhenophaseMap({data,historical=false,region,onRegion}){
 const result=useRef(null);
 const node=useRef(null),leaflet=useRef(null),tile=useRef(null),points=useRef(new Map()),selection=useRef(null);
 const [ready,setReady]=useState(false),[error,setError]=useState(''),[phaseFilter,setPhaseFilter]=useState('all');
 const [tileMode,setTileMode]=useState('voyager');
 const valid=data?.schema==='michigan-phenophase-geography-v1'&&data?.regions?.length===9;
 const regions=valid?data.regions:centers;
 const sourceState=data?.sourceStatus;
 const isHistorical=historical||data?.status==='historical';
 const shared=useContext(FieldSelection);
 const selected=isHistorical?region:shared.area;
 const setSelected=isHistorical?onRegion:shared.setArea;
 const essay=!isHistorical && (shared.feature || essayFor(selected,Number(shared.reports.today.slice(5,7))));
 const active=regions.find(r=>r.id===selected)||regions[0];
 const phases=useMemo(()=>((active?.phases)||[]).filter(p=>phaseFilter==='all'||p.group===phaseFilter),[active,phaseFilter]);
 const archiveStale=!isHistorical&&data?.status==='stale';
 const sourcePending=!valid||sourceState?.usaNpn==='pending';
 selection.current=(id)=>{
  setSelected(id);
  requestAnimationFrame(()=>{
   const el=result.current;
   if(el&&el.getBoundingClientRect().top>window.innerHeight-180)
     window.scrollBy({top:el.getBoundingClientRect().top-window.innerHeight+220,behavior:"instant"});
  });
 };
 useEffect(()=>{
  if(!ready||!window.L||!node.current||leaflet.current||!regions.length)return;
  node.current.style.backgroundColor='#f0eddf';
  // Two quick taps on different places can count as a double tap on touchscreens.
  // Keep the nine choices in place. Pinch and the explicit zoom controls still work.
  const L=window.L,m=L.map(node.current,{zoomControl:false,doubleClickZoom:false,scrollWheelZoom:false,minZoom:5,maxZoom:11,zoomSnap:.25,tap:false});
  leaflet.current=m;
  L.control.zoom({position:'topright'}).addTo(m);
  m.fitBounds(BOUNDS,{padding:[18,18],animate:false});
  // Use shoreline polygons under the tile pane. State boundaries alone extend
  // into the lakes and cannot show where the land ends during a tile outage.
  m.createPane('nygeo-water').style.zIndex='180';
  let alive=true;
  import('../lib/lakeSmokeGeography.mjs').then(({GREAT_LAKES})=>{
    if (!alive) return;
    for (const lake of GREAT_LAKES) {
      L.geoJSON({type:'Polygon',coordinates:lake.rings},{pane:'nygeo-water',interactive:false,
        style:{color:'#618f98',weight:1,fillColor:'#a3cbd6',fillOpacity:1}}).addTo(m);
    }
  }).catch(()=>{});
  regions.forEach(r=>{
   const marker=L.marker([r.lat,r.lon],{
     icon:regionIcon(L,r.id,r.id===selected),title:r.name,keyboard:true,riseOnHover:true,
   }).addTo(m);
   marker.on("click",()=>selection.current(r.id));
   const element=marker.getElement();
   element.setAttribute("aria-label",r.name.includes(labels[r.id]) ? r.name : labels[r.id]+" · "+r.name);
   element.dataset.region=r.id;
   element.addEventListener("keydown",event=>{
     if(event.key===" "||event.key==="Enter"){event.preventDefault();selection.current(r.id);}
   });
   points.current.set(r.id,marker);
  });
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>m.invalidateSize({pan:false})):null;
  observer?.observe(node.current);
  const frame=requestAnimationFrame(()=>m.invalidateSize({pan:false}));
  return ()=>{alive=false;cancelAnimationFrame(frame);observer?.disconnect();points.current.clear();m.remove();leaflet.current=null;tile.current=null;};
 },[ready,valid]);
 useEffect(()=>{
  if(!ready||!leaflet.current||!window.L)return;
  if(tile.current)leaflet.current.removeLayer(tile.current);
  const L=window.L;
  let success=0,errors=0;
  const layer=L.tileLayer('https://basemaps.cartocdn.com/rastertiles/'+tileMode+'/{z}/{x}/{y}.png?key='+encodeURIComponent(CARTO),
   {attribution:ATTR,maxZoom:19,updateWhenIdle:true,keepBuffer:1});
  layer.on('tileload',()=>{success++;setError('');});
  layer.on('tileerror',()=>errors++);
  layer.on('load',()=>{if(errors&&!success)setError('Map tiles unavailable. Choose a region on the outline or from the list.');});
  layer.addTo(leaflet.current);tile.current=layer;
  return ()=>{layer.off();};
 },[ready,tileMode,valid]);
 useEffect(()=>{
  if(!ready||!window.L)return;
  regions.forEach(r=>{
   const mark=points.current.get(r.id);
   const el=mark?.getElement();
   if(!el)return;
   const chosen=r.id===selected;
   el.querySelector(".nygeo-pin")?.classList.toggle("selected",chosen);
   el.setAttribute("aria-pressed",String(chosen));
   mark.setZIndexOffset(chosen?400:0);
   // A dropdown can choose a place outside a manually zoomed or panned map.
   if(chosen && leaflet.current){
     const box=node.current.getBoundingClientRect(),label=el.querySelector("b")?.getBoundingClientRect();
     if(label && (label.left<box.left || label.right>box.right || label.top<box.top || label.bottom>box.bottom))
       leaflet.current.panTo(mark.getLatLng(),{animate:false});
   }
  });
 },[ready,selected,regions,valid]);
 return <div className="nygeo-root">
   {isHistorical&&<p className="rg-historical">Archive · {dateLabel(data.windowStart)} – {dateLabel(data.windowEnd)} · {data.asOfDate.slice(0,4)}</p>}
   {archiveStale?<div className="nygeo-source-warning" role="status"><AlertCircle size={17}/> The local notes are late. Older seasonal reports are hidden.</div>:sourcePending?<div className="nygeo-source-warning" role="status"><Info size={17}/> Seasonal reports are unavailable. You can still choose a region.</div>:null}
   {sourceState?.iNaturalist==='partial'||sourceState?.iNaturalist==='unavailable'?<div className="nygeo-source-warning"><AlertCircle size={16}/> Some iNaturalist reports are unavailable.</div>:null}
   <div className="nygeo-layout">
    <div className="nygeo-map-column">
     <Script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" strategy="afterInteractive" onReady={()=>setReady(true)} onError={()=>setError('Map library unavailable. The region selector still works.')}/>
     <div className="nygeo-map-actions" role="group" aria-label="Map display">
      <button type="button" aria-pressed={tileMode==='voyager'} onClick={()=>setTileMode('voyager')}>Day</button>
      <button type="button" aria-pressed={tileMode==='dark_all'} onClick={()=>setTileMode('dark_all')}>Night</button>
      <button type="button" onClick={()=>leaflet.current?.fitBounds(BOUNDS,{padding:[18,18]})}>All Michigan</button>
     </div>
     <div ref={node} className="nygeo-map" role="region" aria-label="Map with nine approximate Michigan regional reporting centers, not actual observation locations"/>
     {!ready&&!error&&<div className="nygeo-map-message">Preparing the Michigan regional map…</div>}
     {error&&<div className="nygeo-map-message" role="status">{error}</div>}
     <div className="nygeo-map-caption">Choose a place to read its field notes. Each mark stands for a region, with no individual field-site coordinates.</div>
    </div>
    <div className="nygeo-evidence" ref={result}>
     <div className="nygeo-summary" aria-live="polite" aria-atomic="true">
       <small>{isHistorical?"Archived reports":"Selected region"}</small>
       {isHistorical?<h4>{active.name}</h4>:<h3>{active.name}</h3>}
     </div>
     <div className="nygeo-pickers">
      <label>Region
       <select id="nygeo-region" value={selected} onChange={e=>setSelected(e.target.value)}>
        {regions.map(r=><option value={r.id} key={r.id}>{r.name}</option>)}
       </select>
      </label>
      <label>Show
       <select id="nygeo-filter" value={phaseFilter} onChange={e=>setPhaseFilter(e.target.value)}>
        {FILTERS.map(([id,label])=><option key={id} value={id}>{label}</option>)}
       </select>
      </label>
     </div>
     {!isHistorical && <RegionalReports reports={shared.reports} group={phaseFilter} compact/>}
     {essay && phaseFilter==="all" && <p className="al-map-note"><strong>On your next visit · {essay.caption}</strong> {essay.revisit}</p>}
     {isHistorical && <div key={selected+data.asOfDate+phaseFilter}>
     {phases.length? <div className="nygeo-phases">
       {phases.map(p=>{
        const I=ICONS[p.group]||Leaf;
        return <article className="nygeo-phase" key={p.id}>
         <div className="nygeo-phase-heading"><span className="nygeo-phase-icon"><I size={17}/></span><div><h5>{p.name}</h5><small>{p.coverage==='multiple-reporters-or-sites'?'Multiple reporting sites or observers':'Limited reporting sample'} · latest {dateLabel(p.latest)}</small></div></div>
         <ul className="rg-records">{p.species.map((x,i)=><li key={i}>{x.name} · <time dateTime={x.date}>{dateLabel(x.date)}</time> · {x.source==="usa-npn"?"USA-NPN":"iNaturalist"}</li>)}</ul>
         <p className="nygeo-phase-sources">USA-NPN: {p.sourceReports['usa-npn']} submissions from {p.reportingSites} sites · iNaturalist: {p.sourceReports.inaturalist} annotated records from {p.reportingObservers} observers</p>
        </article>;
       })}</div>:<p className="nygeo-empty">No eligible reports in this archived sample for {active.name} {phaseFilter==="all"?"":"· "+phaseFilter}. A blank day in the notebook needn’t mean a quiet day outdoors.</p>}
       <div className="nygeo-evidence-footer">Below, follow {active.name} through the year. The chart includes every group on this page.</div>
      </div>}
    </div>
   </div>
   <details className="rg-method">
    <summary>Where the reports come from</summary>
    {!isHistorical&&<p>eBird shows a sample from the named county. A county sighting can be anywhere in that county.</p>}
    <p><a href="https://data.usanpn.org/observations/">USA-NPN</a> volunteers report specific seasonal changes. <a href="https://www.inaturalist.org/observations?place_id=29">iNaturalist</a> records need a matching annotation and research-grade identification. Reporting varies by region. No visitor reporting or verification is needed here.</p>
   </details>
 </div>;
}
