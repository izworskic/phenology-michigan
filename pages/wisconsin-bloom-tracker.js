import { primaryPicture, toolAuthor } from "../lib/tool-picture.mjs";
import { wisconsinPhotoFor } from "../lib/bloom/wisconsin-visuals.mjs";
import AlmanacLink from "../components/AlmanacLink";
import Head from 'next/head';
import Script from 'next/script';
import {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowUpRight, MapPin, Flower2, RefreshCcw, ExternalLink, ArrowRight, ShieldCheck} from 'lucide-react';
import WISCONSIN from '../data/wisconsin-bloom.json';
import WisconsinPhoto from '../components/WisconsinPhoto';
import {trackWisconsinEvent,trackWisconsinClick} from '../lib/bloom/wisconsin-analytics.mjs';

const lilacs = wisconsinPhotoFor('uw-arboretum');
const preferredPicture = {
  "@type": "ImageObject", url: lilacs.imageUrl,
  width: lilacs.width, height: lilacs.height, caption: lilacs.alt,
  creditText: lilacs.creator + " · " + lilacs.license, license: lilacs.licenseUrl
};

const SITE = 'https://phenology.chrisizworski.com';
const URL = SITE + '/wisconsin-bloom-tracker';
const OBSERVATION_MAX_AGE_MS = 5 * 86400000;
const TILE = 'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=cb1_2y8f_1_1ee5e3a872c91d0ebf5d7b88';
const REGION_NAMES = ['all', 'Door Peninsula', 'Madison and South Central', 'Milwaukee and Southeast', 'Driftless Southwest'];
const FLOWER_NAMES = [['all','All flowers'],['orchards','Orchard blossoms'],['gardens','Botanical gardens'],['lavender','Lavender'],['sunflowers','Sunflower fields']];
const FAQ = WISCONSIN.faqs.map(([question,answer])=>({question,answer}));
function d(month,day,year){return new Date(year,month-1,day,12,0,0).getTime();}
function localWisconsinDay(now) {
  const parts = new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(now);
  const get = key => Number(parts.find(p=>p.type===key)?.value || 0);
  return {year:get('year'),month:get('month'),day:get('day')};
}
function seasonState(stop, now) {
  const day=localWisconsinDay(now),today=d(day.month,day.day,day.year),start=d(stop.start[0],stop.start[1],day.year),end=d(stop.end[0],stop.end[1],day.year);
  if(today>=start && today<=end)return {label:'Within typical season',kind:'window',detail:'Seasonal planning only; the bloom itself is not verified'};
  if(today<start && start-today<=28*86400000)return {label:'Season approaching',kind:'soon',detail:'Watch the operator for the first dated field report'};
  if(today>end)return {label:'Usual window passed',kind:'passed',detail:'Do not infer lingering blossoms without a dated observation'};
  return {label:'Outside typical season',kind:'outside',detail:'Future planning, not a live flowering claim'};
}
function verifiedObservation(stop, notes, now) {
  const valid = (notes || []).filter(item => {
    if(item.destinationId !== stop.id || !item.stage || !item.observedAt || !item.sourceUrl || !item.sourceName)return false;
    if(!['BUDDING','BUILDING','NEAR_PEAK','PEAK','FADING','DONE'].includes(item.stage))return false;
    if(![stop.sourceUrl,...(stop.links||[]).map(link=>link[1])].includes(item.sourceUrl))return false;
    const time=Date.parse(item.observedAt),age=now.getTime()-time;
    return Number.isFinite(time)&&age>=0&&age<=OBSERVATION_MAX_AGE_MS;
  });
  return valid.sort((a,b)=>Date.parse(b.observedAt)-Date.parse(a.observedAt))[0]||null;
}
function practicalVerdict(stop, observation, phase) {
  if(observation?.stage==='PEAK'||observation?.stage==='NEAR_PEAK')return {kind:'confirmed',label:'Recent evidence: worth checking today',explain:'Dated observation supports bloom, but verify admission and weather before departure.'};
  if(observation?.stage==='BUILDING'||observation?.stage==='BUDDING')return {kind:'watch',label:'Building: verify before departure',explain:'Dated evidence is early; a peak visit may need more time.'};
  if(observation?.stage==='FADING'||observation?.stage==='DONE')return {kind:'passed',label:'Bloom fading or finished',explain:'A dated source reports past-prime conditions.'};
  return {kind:'uncertain',label:'No verified bloom call',explain:phase.detail};
}
function anchor(id){return 'wi-' + id;}
function FormatDate({iso}){
  return new Date(iso).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'America/Chicago'});
}
function WisconsinMap({destinations,activeId,onSelect}) {
  const elementRef=useRef(null),mapRef=useRef(null),layerRef=useRef(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    if(!ready||!elementRef.current||mapRef.current||typeof window==='undefined'||!window.L)return;
    const L=window.L;
    const map=L.map(elementRef.current,{scrollWheelZoom:false,zoomControl:true,preferCanvas:true});
    L.tileLayer(TILE,{maxZoom:18,attribution:'© OpenStreetMap contributors · © CARTO'}).addTo(map);
    map.setView([44.1,-89.4],7);
    mapRef.current=map;
    layerRef.current=L.layerGroup().addTo(map);
    requestAnimationFrame(()=>map.invalidateSize());
    return ()=>{
      if(mapRef.current){mapRef.current.remove();mapRef.current=null;layerRef.current=null;}
    };
  },[ready]);
  useEffect(()=>{
    const L=typeof window!=='undefined' ? window.L : null,map=mapRef.current,layer=layerRef.current;
    if(!map||!layer||!L)return;
    layer.clearLayers();
    const bounds=[];
    destinations.forEach(stop=>{
      const selected=activeId===stop.id;
      const flowerColor={orchards:'#cf7796',gardens:'#628b6d',lavender:'#9375b5',sunflowers:'#d4a53f'}[stop.category]||'#68896c';
      const marker=L.circleMarker([stop.lat,stop.lon],{radius:selected?11:8,weight:selected?4:3,color:'#ffffff',fillColor:selected?'#2b543f':flowerColor,fillOpacity:1});
      marker.bindTooltip(stop.name,{direction:'top',opacity:0.97});
      marker.on('click',()=>onSelect(stop.id));
      marker.addTo(layer);
      bounds.push([stop.lat,stop.lon]);
    });
    if(bounds.length)map.fitBounds(bounds,{padding:[25,25],maxZoom:8});
  },[destinations,activeId,onSelect,ready]);
  return <div className="wi-map-wrap">
    <Script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" strategy="afterInteractive" onReady={()=>setReady(true)}/>
    <div ref={elementRef} id="wisconsin-flower-map" className="wi-map-canvas" role="region" aria-label="Interactive map of Wisconsin flower destinations"/>
    {!ready&&<div className="wi-map-loading">Loading the Wisconsin destination map. The complete destination list remains available below.</div>}
    <div className="wi-map-legend"><span className="wi-map-legend-title">Flower type, not live status</span>{[['orchards','Orchards'],['gardens','Gardens'],['lavender','Lavender'],['sunflowers','Sunflowers']].map(([kind,label])=><span className={'wi-legend-item wi-'+kind} key={kind}><i aria-hidden="true"/>{label}</span>)}<small>Tap a marker to open its guide · two fingers to move on mobile</small></div>
  </div>;
}
function WisconsinStop({stop,now,observations,index}){
  const phase=seasonState(stop,now), observation=verifiedObservation(stop,observations,now),verdict=practicalVerdict(stop,observation,phase);
  return <article className="wi-stop" id={anchor(stop.id)}>
    <WisconsinPhoto id={stop.id} variant="card" />
    <div className="wi-stop-top">
      <div><span className="wi-kicker">{String(index+1).padStart(2,'0')} · {stop.region} · {stop.kind}</span><h3>{stop.name}</h3></div>
      <span className={'wi-phase wi-'+phase.kind}>{phase.label}</span>
    </div>
    <p className="wi-stop-intro">{stop.experience}</p>
    <div className="wi-timing"><div><small>Usual planning window</small><strong>{stop.window}</strong></div><div><small>Current bloom evidence</small><strong>{observation?<><span className="wi-stage">{observation.stage.replaceAll('_',' ').toLowerCase()}</span> · <FormatDate iso={observation.observedAt}/></>:'No recent verified report'}</strong></div></div>
    <div className={'wi-verdict wi-'+verdict.kind}><ShieldCheck size={17}/><div><strong>{verdict.label}</strong><span>{verdict.explain}</span></div></div>
    <p><b>What to look for:</b> {stop.lookFor}</p>
    <p><b>Make the visit work:</b> {stop.plan}</p>
    <details className="wi-logistics"><summary>Tickets, hours, parking and crowds</summary><div className="wi-logistics-grid">{[['Tickets & fees',stop.tickets],['Hours & season',stop.hours],['Parking & arrival',stop.parking],['Crowds & timing',stop.crowds]].map(([label,copy])=><div key={label}><b>{label}</b><p>{copy}</p></div>)}</div></details>
    <div className="wi-links"><a href={stop.sourceUrl} data-wi-action="wi_official_source" data-wi-destination={stop.id} data-wi-surface="card" target="_blank" rel="noopener noreferrer">Official bloom / visitor source <ExternalLink size={13}/></a><a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(stop.address)} data-wi-action="wi_directions" data-wi-destination={stop.id} data-wi-surface="card" target="_blank" rel="noopener noreferrer">Directions <MapPin size={13}/></a>{stop.guide&&<a className="wi-link-strong" data-wi-action="wi_guide_open" data-wi-destination={stop.id} data-wi-surface="card" href={'/wisconsin-bloom-tracker/'+stop.id}>Read full destination guide <ArrowRight size={13}/></a>}</div>
    {observation&&<p className="wi-source-citation">Current observation from <a href={observation.sourceUrl} target="_blank" rel="noopener noreferrer">{observation.sourceName}</a> · observed <FormatDate iso={observation.observedAt}/>. Not a statewide prediction.</p>}
  </article>;
}
export default function WisconsinBloomTracker(){
  const [filters,setFilters]=useState({flower:'all',region:'all'}),[selected,setSelected]=useState(null),[now]=useState(()=>new Date()),[observations,setObservations]=useState([]),[loading,setLoading]=useState(false),[checkedAt,setCheckedAt]=useState(null);
  const update=async()=>{
    setLoading(true);
    try{const response=await fetch('/api/wisconsin-bloom',{cache:'no-store'});if(!response.ok)throw Error('Update unavailable');const data=await response.json();setObservations(Array.isArray(data.observations)?data.observations:[]);setCheckedAt(new Date().toISOString());}catch{setObservations([]);setCheckedAt(null);}finally{setLoading(false);}
  };
  useEffect(()=>{update();},[]);
  const visible=useMemo(()=>WISCONSIN.destinations.filter(d=>(filters.flower==='all'||filters.flower===d.category)&&(filters.region==='all'||filters.region===d.region)),[filters]);
  const onSelect=id=>{trackWisconsinEvent('wi_map_select',{destination_id:id,surface:'map'});setSelected(id);document.getElementById(anchor(id))?.scrollIntoView({behavior:'smooth',block:'start'});};
  const anyVerified=WISCONSIN.destinations.some(stop=>verifiedObservation(stop,observations,now));
  const latestSources=WISCONSIN.destinations.map(stop=>verifiedObservation(stop,observations,now)).filter(Boolean);
  const schema={'@context':'https://schema.org','@graph':[
    toolAuthor,
    {'@type':'WebApplication',image:{'@id':preferredPicture.url},'@id':URL+'#app',name:'Wisconsin Bloom Tracker 2027',url:URL,description:'Wisconsin cherry blossoms, lilacs, lavender and sunflower trip planning with official source links and no unsourced peak claims.',applicationCategory:'TravelApplication',operatingSystem:'Any',isAccessibleForFree:true,author:{'@id':'https://chrisizworski.com/#person'}},
    {'@type':'WebPage','@id':URL+'#webpage',url:URL,name:'Wisconsin Bloom Tracker 2027: Cherry Blossoms & Map',mainEntity:{'@id':URL+'#app'},author:{'@id':'https://chrisizworski.com/#person'},primaryImageOfPage:primaryPicture(preferredPicture),image:{'@id':preferredPicture.url}},
    {'@type':'ItemList','@id':URL+'#destinations',numberOfItems:WISCONSIN.destinations.length,itemListElement:WISCONSIN.destinations.map((d,i)=>({'@type':'ListItem',position:i+1,name:d.name,url:d.guide?URL+'/'+d.id:URL+'#wi-'+d.id}))},
    {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Phenology',item:SITE+'/'},{'@type':'ListItem',position:2,name:'Wisconsin Bloom Tracker',item:URL}]},
    {'@type':'FAQPage',mainEntity:FAQ.map(x=>({'@type':'Question',name:x.question,acceptedAnswer:{'@type':'Answer',text:x.answer}}))}
  ]};
  return <>
    <Head>
      <title>Wisconsin Bloom Tracker 2027: Cherry Blossoms &amp; Map | Chris Izworski</title>
      <meta name="description" content="Where and when do Wisconsin flowers bloom? Map Door County cherry blossoms, Madison lilacs, island lavender and sunflowers. Find timing, parking and official updates. By Chris Izworski."/>
      <link rel="canonical" href={URL}/>
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
      <meta name="robots" content="index,follow,max-image-preview:large"/>
      <meta name="author" content="Chris Izworski"/>
      <meta property="og:type" content="website"/><meta property="og:url" content={URL}/><meta property="og:site_name" content="Great Lakes Phenology | Chris Izworski"/>
      <meta property="og:title" content="Wisconsin Bloom Tracker 2027 — When to See Flowers | Chris Izworski"/>
      <meta property="og:description" content="Nine Wisconsin bloom experiences with map, source checks, tickets, parking and seasonal planning. By Chris Izworski."/>
      <meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content="Wisconsin Bloom Tracker 2027: Blossoms, Lilacs & Map | Chris Izworski"/><meta name="twitter:description" content="Find Door County cherry blossoms, UW lilacs, island lavender and sunflower fields. Compare nine places, access rules and official bloom reports. By Chris Izworski."/><meta property="og:image" content={preferredPicture.url}/><meta property="og:image:width" content={String(preferredPicture.width)}/><meta property="og:image:height" content={String(preferredPicture.height)}/><meta property="og:image:type" content="image/jpeg"/><meta property="og:image:alt" content="Historical reference photo of UW Arboretum lilac gardens, not live"/><meta name="twitter:image" content={"https://chrisizworski.com/assets/x-cards/wisconsin-bloom-tracker-2027-blossoms-lilacs-f84a9166-chris-izworski.jpg"} /><meta name="twitter:image:alt" content={"Wisconsin Bloom Tracker 2027: Blossoms, Lilacs & Map. Page by Chris Izworski."} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema)}}/>
    </Head>
    <main className="wisconsin-bloom" onClickCapture={trackWisconsinClick}>
      <nav className="wi-top" aria-label="Bloom trackers"><AlmanacLink>Phenology</AlmanacLink><span>/</span><a href="/bloom-tracker">Michigan Bloom Tracker</a><span>/</span><strong>Wisconsin</strong></nav>
      <section className="wi-hero">
        <div className="wi-hero-grid">
          <div className="wi-hero-copy">
            <div className="wi-kicker"><Flower2 size={14}/> Wisconsin Bloom Tracker · 2027</div>
            <h1>When will Wisconsin bloom?</h1>
            <p className="wi-lead">An orchard above Green Bay and a lilac in Madison keep different calendars. Choose a Wisconsin garden or orchard and look for the date of the last visit before setting yours.</p>
            <div className="wi-hero-actions"><a href="#wi-map" data-wi-action="wi_map_jump" data-wi-surface="hero" className="wi-main-action">Explore the flower map <ArrowRight size={15}/></a><a href="#wi-destinations" data-wi-action="wi_map_jump" data-wi-surface="hero">Compare 9 destinations</a></div>
            <div className="wi-hero-bottom"><span className="wi-neutral-dot"/> <strong>{anyVerified?'Recent verified reports available':'Season planning · no current bloom claim'}</strong><span> · {now.toLocaleDateString('en-US',{timeZone:'America/Chicago',month:'long',day:'numeric',year:'numeric'})}</span></div>
          </div>
          <WisconsinPhoto id="uw-arboretum" variant="hero" priority />
        </div>
      </section>
      <section className="wi-season-banner" aria-label="Wisconsin bloom season status">
        <div>
          <span className="wi-kicker">Wisconsin · seasonal outlook</span>
          <h2>{localWisconsinDay(now).month>=10||localWisconsinDay(now).month<=3?'Where will the first flowers open?':'Which flowers are taking their turn?'}</h2>
          <p>{localWisconsinDay(now).month>=10||localWisconsinDay(now).month<=3?'Watch Madison’s early garden flowers first, then May orchard blossoms and summer fields. No archived 2026 report is treated as a current 2027 observation.':'Use the seasonal windows below to pick a likely week. A dated operator report decides whether the trip is actually worthwhile.'}</p>
        </div>
        <div className="wi-next-watch"><span>Next seasonal chapter</span><strong>Madison spring blossoms</strong><small>April · UW–Madison & Olbrich Gardens</small></div>
      </section>
      <section className="wi-season-timeline" aria-label="Typical bloom sequence, not live flowering">
        {[
          ['APR','Early garden flowers','uw-arboretum'],
          ['MAY','Cherry orchards','door-county-cherries'],
          ['JUL','Island lavender','fragrant-isle-lavender'],
          ['AUG','Summer flower fields','eugsters-sunflowers']
        ].map(([month,label,id],i)=><a key={id} href={'#'+anchor(id)} data-wi-action="wi_timeline_jump" data-wi-destination={id} data-wi-surface="timeline"><span className="wi-season-month">{month}</span><strong>{label}</strong><span className="wi-season-arrow" aria-hidden="true">{i<3?'→':''}</span></a>)}
        <small>Typical months only · no live bloom implied</small>
      </section>
      <section className="wi-map-section" id="wi-map">
        <div className="wi-heading"><span className="wi-kicker">Interactive seasonal map</span><h2>How Wisconsin’s flower season unfolds</h2><p>Follow the progression from spring gardens to Door County orchards and midsummer fields. Colors identify flower types, never verified bloom stage.</p></div>
        <div className="wi-filter" aria-label="Wisconsin bloom filters">
          <div><span>Flower experience</span><div className="wi-pills">{FLOWER_NAMES.map(([value,label])=><button type="button" className={filters.flower===value?'active':''} aria-pressed={filters.flower===value} onClick={()=>{trackWisconsinEvent('wi_filter',{selection:value,surface:'flower'});setFilters(old=>({...old,flower:value}));}} key={value}>{label}</button>)}</div></div>
          <div><span>Region</span><div className="wi-pills">{REGION_NAMES.map(value=><button type="button" className={filters.region===value?'active':''} aria-pressed={filters.region===value} onClick={()=>{trackWisconsinEvent('wi_filter',{selection:value==='all'?'all':value==='Door Peninsula'?'door':value==='Madison and South Central'?'madison':value==='Milwaukee and Southeast'?'milwaukee':'driftless',surface:'region'});setFilters(old=>({...old,region:value}));}} key={value}>{value==='all'?'All Wisconsin':value}</button>)}</div></div>
          <div className="wi-result-count">{visible.length} matching destinations <button type="button" onClick={()=>{trackWisconsinEvent('wi_filter',{selection:'clear',surface:'all'});setFilters({flower:'all',region:'all'});}}>Clear filters</button></div>
        </div>
        {visible.length?<WisconsinMap destinations={visible} activeId={selected} onSelect={onSelect}/>:<div className="wi-empty">No destinations match both filters. Select another region or show all flowers.</div>}
      </section>
      <section className="wi-search-guidance" aria-label="Wisconsin cherry blossoms and lilacs">
        <div className="wi-heading"><span className="wi-kicker">Wisconsin spring flower planning</span><h2>Where are the best places to see cherry blossoms and lilacs in Wisconsin?</h2><p>Two different spring trips. Choose the flowers you want, then read a recent dated operator observation before driving.</p></div>
        <div className="wi-compare-choices">
          <article><span className="wi-kicker">Door County · May orchard landscape</span><h3>Where to see Wisconsin cherry blossoms</h3><p>Door County offers orchard scenery along the Highway 42 corridor near Egg Harbor, Fish Creek and Sister Bay. Cherry flowering typically falls in May, not on a guaranteed festival date. Farms are private: use legal roadside locations and visitor businesses that are open.</p><a data-wi-action="wi_guide_open" data-wi-destination="door-county-cherries" data-wi-surface="comparison" href="/wisconsin-bloom-tracker/door-county-cherries">Plan the Door County blossom drive →</a></article>
          <article><span className="wi-kicker">Madison · April–May garden collections</span><h3>Where to find lilacs, crabapples and magnolias</h3><p>UW–Madison Arboretum is the species-specific garden trip. Its dated 2026 bulletins recorded crabapples around late April and lilacs progressing in May. Those are <strong>historical observations, not a 2027 forecast</strong>.</p><a data-wi-action="wi_guide_open" data-wi-destination="uw-arboretum" data-wi-surface="comparison" href="/wisconsin-bloom-tracker/uw-arboretum">Check the UW spring bloom guide →</a></article>
        </div>
        <p className="wi-small">Primary sources: <a data-wi-action="wi_official_source" data-wi-destination="door-county-cherries" data-wi-surface="comparison" href="https://www.doorcounty.com/experience/cherries/">Destination Door County’s cherry report</a> and <a data-wi-action="wi_official_source" data-wi-destination="uw-arboretum" data-wi-surface="comparison" href="https://arboretum.wisc.edu/news/arboretum-news/whats-in-bloom/">UW’s dated garden bloom bulletin</a>.</p>
      </section>
      <section className="wi-destinations" id="wi-destinations">
        <div className="wi-heading"><span className="wi-kicker">Destination field guides</span><h2>Compare the places before you go</h2><p>Before you choose a road, check what was flowering on the last visit. Where the date is missing, the state of the flowers is unknown.</p></div>
        <div className="wi-stop-list">{visible.map((stop,index)=><WisconsinStop stop={stop} index={index} key={stop.id} now={now} observations={observations}/>)}</div>
      </section>
      <section className="wi-notes" id="wi-notes"><div className="wi-heading"><span className="wi-kicker">Dated Wisconsin bloom notes · April–September</span><h2>What changed this week?</h2><p>An opening day is a promise made by a gardener. For the flowers, look for a dated report from someone who has seen them.</p></div>
        {latestSources.length?<ul>{latestSources.map(note=><li key={note.destinationId+note.observedAt}><strong>{WISCONSIN.destinations.find(d=>d.id===note.destinationId)?.name}</strong> · {note.stage} on <FormatDate iso={note.observedAt}/> · <a href={note.sourceUrl}>Source</a></li>)}</ul>:<div className="wi-empty"><strong>No recent verified Wisconsin field notes.</strong> The Arboretum’s 2026 notes are a record of that spring. A new season needs a fresh visit.</div>}
        <div className="wi-source-bar"><div><b>Field notes</b><span>{checkedAt?'We checked the latest notes on file.':'We haven’t been able to check the latest notes yet.'}</span></div><button type="button" onClick={()=>{trackWisconsinEvent('wi_source_refresh',{surface:'notes'});update();}} disabled={loading}><RefreshCcw size={14}/>{loading?'Checking':'Check for newer notes'}</button></div>
        <p className="wi-small">For an immediate decision, open the original <a href="https://www.doorcounty.com/experience/cherries/">Door County cherry-stage report</a> or <a href="https://arboretum.wisc.edu/news/arboretum-news/whats-in-bloom/">UW Arboretum dated bloom bulletin</a>. This button checks the reports already reviewed here. Visit the garden or orchard links above for their latest news.</p>
      </section>
      <section className="wi-faq"><div className="wi-heading"><span className="wi-kicker">Wisconsin bloom questions</span><h2>When does Wisconsin bloom?</h2></div>{FAQ.map(({question,answer})=><details key={question}><summary onClick={()=>trackWisconsinEvent('wi_faq_open',{surface:'state_faq'})}>{question}</summary><p>{answer}</p></details>)}</section>
      <section className="wi-more"><div><span className="wi-kicker">Across Lake Michigan</span><h2>Has spring crossed the lake?</h2><p>An orchard in Door County can be white with blossom and tell you very little about an orchard above Grand Traverse Bay. Put the two reports side by side.</p></div><a href="/bloom-tracker" data-wi-action="wi_state_handoff" data-wi-selection="michigan" data-wi-surface="footer">Explore Michigan’s 19 flower destinations <ArrowUpRight size={16}/></a></section>
      <footer className="wi-footer"><span>Wisconsin Bloom Tracker · Seasonal planning and sourced field reports · Not affiliated with venue operators</span><a href="https://chrisizworski.com/chris-izworski/">Built by Chris Izworski</a></footer>
    </main>
  </>;
}
