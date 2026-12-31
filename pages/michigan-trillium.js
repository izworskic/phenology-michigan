import { primaryPicture, toolAuthor } from "../lib/tool-picture.mjs";
import { useFieldImage } from "../components/useFieldImage";
import AlmanacLink from "../components/AlmanacLink";
import { currentRegionalEnvelope } from "../lib/spring-response-admission.mjs";
import Head from 'next/head';
import Script from 'next/script';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ArrowRight,BookOpen,CalendarDays,ExternalLink,Flower2,MapPin,RefreshCcw,ShieldCheck,Sun,Thermometer,TreePine,Wind,Info} from 'lucide-react';
import {REGIONS,STOPS} from '../lib/trillium.mjs';
import TrilliumHistory from '../components/TrilliumHistory';
import TrilliumThermal from '../components/TrilliumThermal';
import TrilliumLocalConditions,{LocalWeatherNote} from '../components/TrilliumLocalConditions';
import TrilliumReportProgram,{SiteReportHistory} from '../components/TrilliumFieldReports';
import TrilliumSiteScience from '../components/TrilliumSiteScience';
import SITE_HISTORY_ARCHIVE from '../data/trillium-site-history.json';
import {readArchive,summarizeSiteEvidence} from '../lib/trillium-site-history.mjs';
import HISTORICAL_ARCHIVE from '../data/trillium-flowering-history.json';
import TEMPERATURE_ARCHIVE from '../data/trillium-thermal-history.json';
import {fitThermalModel} from '../lib/trillium-thermal.mjs';
import {buildBenchmark,targetBloomYear} from '../lib/trillium-history.mjs';
const preferredPicture = {
  creditText: "Cody Hough · Wikimedia Commons", license: "https://creativecommons.org/licenses/by-sa/3.0/",
  "@type": "ImageObject", url: "https://upload.wikimedia.org/wikipedia/commons/0/06/Large_Flowered_Trillium.jpg",
  width: 600, height: 800,
  caption: "White large-flowered trillium growing in Michigan woodland, photographed at Al Sabo Preserve"
};

const URL='https://phenology.chrisizworski.com/michigan-trillium';
const TITLE='Michigan Trillium Bloom Tracker 2027: When & Where to See Trilliums';
const DESC='When do trilliums bloom in Michigan? Explore spring heat buildup, 2019–2026 flowering reports, regional timing, a 7-day forecast and 10 documented public trails.';
const PHOTO='https://upload.wikimedia.org/wikipedia/commons/0/06/Large_Flowered_Trillium.jpg';
const CARTO='https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=cb1_2y8f_1_1ee5e3a872c91d0ebf5d7b88';
const OSM='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const FAQs=[
 ['When do trilliums bloom in Michigan?','Large-flowered white trilliums generally appear in spring. April to May is common in southern Michigan, with northern Michigan and the Upper Peninsula often later in May and occasionally early June. A site-specific bloom requires a recent observation.'],
 ['Where can I see white trilliums in Michigan?','Look in mature moist-to-dry deciduous forests. Documented public-viewing destinations include Trillium Trail Nature Sanctuary near Memphis, Warren Dunes wooded natural area, Portage Point Woods near Onekama, and Hoogland Family Nature Preserve near Harbor Springs.'],
 ['Is trillium bloom at its peak right now?','This planner does not claim peak from calendar dates or warm temperatures. A regional flowering-annotated observation can support that flowers are open somewhere in that region, but it cannot confirm a specific trail or statewide peak.'],
 ['What conditions encourage trillium flowering?','A warming forest floor after winter helps spring ephemerals emerge. Several mild days may speed seasonal development while extended cold slows it. Elevation, canopy shading, aspect and lake influence make nearby trails different. This forecast does not use a species-validated degree-day threshold.'],
 ['Can I pick or transplant Michigan trilliums?','Do not pick or dig trilliums on public trails and preserves. Removal is often prohibited by land managers; even when legal elsewhere, damage can prevent or delay future flowering. Remain on marked paths and leave plants in place.'],
 ['Are the map pins exact flower locations?','No. Pins identify general destination areas, not individual plants, private property, or exact trailhead coordinates. Follow the linked manager map and access information for the actual entrance.'],
 ['Does a nearby iNaturalist record prove a preserve is blooming?','No. A flowering report within 5 km of an approximate destination point is only regional or nearby context. A site-confirmed status requires a dated, source-linked report explicitly tied to the preserve and independently reviewed.'],
 ['What does the historical trillium bloom timing show?','It shows when qualified past spring flowering observations were reported, summarized with equal weight across years. It does not identify the first bloom, the actual biological peak, or on-site flowering at any preserve. Weak years are excluded.'],
 ['Can accumulated heat predict when Michigan trilliums open?','Spring warmth is a useful environmental signal, but a base-40°F air-temperature index does not establish a species-calibrated flowering threshold. We test historical prediction errors against calendar timing and withhold heat-based dates unless the regional historical test improves. No heat milestone verifies blooms at a specific preserve.'],
 ['Why might trilliums bloom later near the Great Lakes or in shaded woods?','Lake winds can moderate spring temperatures, while dense canopy, slope aspect, snow cover and forest-floor moisture can make nearby sites develop differently. We compare forecast grids near preserves with regional temperatures and show modeled snow, but these are not measurements of woodland soil or a validated day-by-day bloom adjustment.'],
 ['How do I report trilliums blooming at a Michigan preserve?','Use the field report link for a documented public preserve. You need a free GitHub account and a dated public observation or land-manager link, plus evidence naming the preserve. An editor reviews all reports before publication. Do not share sensitive plant GPS coordinates.']
];
const format=(iso,weekday=false)=>new Date(iso+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',...(weekday?{weekday:'short'}:{})});
const windowLabel=(r)=>format('2027-'+r.start)+' – '+format('2027-'+r.end);
const statusTone=(s)=>['sighting','window','watch','late','off'].includes(s)?s:'off';
const seonow=()=>new Date().toLocaleDateString('en-US',{timeZone:'America/Detroit',month:'long',day:'numeric',year:'numeric'});
function WeatherGraph({days}){
 if(!days?.length)return <div className='tri-chart-empty'>The seven-day weather graph returns during the spring tracking period. There is no fall bloom forecast.</div>;
 const width=640,height=180,top=24,left=25,right=25,bottom=35;
 const vals=days.flatMap(d=>[d.maxF,d.minF]),min=Math.floor((Math.min(...vals)-5)/10)*10,max=Math.ceil((Math.max(...vals)+5)/10)*10;
 const y=n=>top+(max-n)/(max-min||1)*(height-top-bottom),x=i=>left+i*(width-left-right)/Math.max(1,days.length-1);
 const pts=key=>days.map((d,i)=>x(i).toFixed(1)+','+y(d[key]).toFixed(1)).join(' ');
 return <div className='tri-chart'><svg viewBox={'0 0 '+width+' '+height} role='img' aria-label='Seven-day forecast chart comparing daily high and low temperatures in Fahrenheit' preserveAspectRatio='xMidYMid meet'>
   {[0,.5,1].map(f=><g key={f}><line x1={left} x2={width-right} y1={top+f*(height-top-bottom)} y2={top+f*(height-top-bottom)} stroke='#dce8df' strokeDasharray='3 6'/><text x='0' y={top+f*(height-top-bottom)+4} fill='#688076' fontSize='11'>{Math.round(max-f*(max-min))}°</text></g>)}
   <polyline points={pts('maxF')} fill='none' stroke='#bd7b42' strokeWidth='3.4' strokeLinejoin='round' strokeLinecap='round'/>
   <polyline points={pts('minF')} fill='none' stroke='#477c82' strokeWidth='3.4' strokeLinejoin='round' strokeLinecap='round'/>
   {days.map((d,i)=><g key={d.date}><circle cx={x(i)} cy={y(d.maxF)} r='3.7' fill='#bd7b42'/><circle cx={x(i)} cy={y(d.minF)} r='3.7' fill='#477c82'/><text x={x(i)} y={height-10} textAnchor='middle' fill='#53675d' fontSize='12'>{format(d.date,true).split(',')[0]}</text></g>)}
 </svg><div className='tri-legend'><span><i className='tri-dot-high'/> Daytime high</span><span><i className='tri-dot-low'/> Nighttime low</span><span>Forecast, not bloom temperature</span></div></div>;
}
function TrilliumMap({onSelect,selectedRegion,siteEvidence}){
 const node=useRef(null),map=useRef(null),markers=useRef({}),[loaded,setLoaded]=useState(false),fallback=useRef(false);
 useEffect(()=>{
  if(!loaded||!node.current||map.current||!window.L)return;
  const L=window.L,m=L.map(node.current,{scrollWheelZoom:false,preferCanvas:true,zoomControl:true});
  map.current=m;
  const tile=L.tileLayer(CARTO,{maxZoom:18,attribution:'© OpenStreetMap contributors · © CARTO'});
  let errs=0;
  tile.on('tileerror',()=>{if(++errs>=2&&!fallback.current){fallback.current=true;m.removeLayer(tile);L.tileLayer(OSM,{maxZoom:18,attribution:'© OpenStreetMap contributors'}).addTo(m);}});
  tile.addTo(m);
  const bounds=[];
  STOPS.forEach(s=>{
   const c=L.circleMarker([s.lat,s.lon],{radius:8,weight:2,color:'#f5f0e2',fillColor:'#547b55',fillOpacity:1});
   c.bindTooltip(s.name,{direction:'top',opacity:.98});
   c.on('click',()=>onSelect(s.region,s.id));
   c.addTo(m);markers.current[s.id]=c;bounds.push([s.lat,s.lon]);
  });
  m.fitBounds(bounds,{padding:[30,30],maxZoom:7});
  setTimeout(()=>m.invalidateSize(),200);
  return ()=>{m.remove();map.current=null;markers.current={};};
 },[loaded,onSelect]);
 useEffect(()=>{Object.keys(markers.current).forEach(id=>{
   const on=!selectedRegion||STOPS.find(s=>s.id===id)?.region===selectedRegion;
   const state=siteEvidence?.[id]?.state;
   const color=state==='confirmed'?'#24784b':state==='nearby'?'#c18a45':state==='budding'?'#88ad68':state==='fading'?'#ab9b80':'#778b7e';
   markers.current[id].setStyle({fillColor:on?color:'#9aa79a',fillOpacity:on?1:.55,radius:on?9:6});
  });},[selectedRegion,siteEvidence]);
 return <div className='tri-map-wrap'><Script src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js' strategy='afterInteractive' onReady={()=>setLoaded(true)}/><div ref={node} className='tri-map' role='region' aria-label='Michigan map of approximate public trillium destinations'/>{!loaded&&<div className='tri-map-pending'>Preparing the destination map… destinations and source links are listed below.</div>}<div className='tri-map-key'>Public-viewing destinations · approximate area pins, not trailheads or flower locations</div></div>;
}
function DateBand({selected}){
 return <div className='tri-bands' role='list' aria-label='Usual Michigan regional trillium planning windows'>
 {REGIONS.map(r=><div role='listitem' className={'tri-band '+(selected===r.id?'selected':'')} key={r.id}>
 <span>{r.short}</span><div className='tri-band-track'><i style={{left:((Date.parse('2027-'+r.start+'T12:00:00Z')-Date.parse('2027-04-01T12:00:00Z'))/86400000/75*100)+'%',width:((Date.parse('2027-'+r.end+'T12:00:00Z')-Date.parse('2027-'+r.start+'T12:00:00Z'))/86400000/75*100)+'%'}}/></div><small>{format('2027-'+r.start)} – {format('2027-'+r.end)}</small></div>)}
 <div className='tri-band-months'><span>April 1</span><span>May 1</span><span>June 1</span><span>June 15</span></div><p className='tri-fine'>These ranges are regional planning estimates, not independently measured historical site-level flowering dates.</p></div>;
}
// Render trustworthy historical dates into HTML, without waiting on client-side fetch.
// Daily ISR keeps the coming-season year current without per-view server work.
export async function getStaticProps(){
 const targetYear=targetBloomYear(new Date());
 const initialHistory=Object.fromEntries(REGIONS.map(region=>[
  region.id,buildBenchmark(HISTORICAL_ARCHIVE,region.id,targetYear)
 ]));
 const initialThermalModels=Object.fromEntries(REGIONS.map(region=>[
  region.id,fitThermalModel(HISTORICAL_ARCHIVE,TEMPERATURE_ARCHIVE,region.id,targetYear)
 ]));
 const siteEvidenceSummary=summarizeSiteEvidence(STOPS,readArchive(SITE_HISTORY_ARCHIVE,STOPS));
 return {props:{initialHistory,initialThermalModels,siteEvidenceSummary},revalidate:86400};
}
export default function MichiganTrillium({initialHistory={},initialThermalModels={},siteEvidenceSummary={sites:[],totalReports:0,sitesWithReports:0,multiYearSites:0}}){
 const [selected,setSelected]=useState('north'),[all,setAll]=useState(true),[pendingStop,setPendingStop]=useState(null),[payload,setPayload]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[stamp,setStamp]=useState('');
 const [localData,setLocalData]=useState(null);
 const {ref:photoRef,unavailable:missingPhoto,onError}=useFieldImage(PHOTO);
 const [autoData,setAutoData]=useState({counts:{sourceChecked:0,linkOnly:0},records:[]});
 useEffect(()=>{
   const id=new URLSearchParams(window.location.search).get("region");
   if(REGIONS.some(r=>r.id===id)){setSelected(id);setAll(false);}
 },[]);
 const fetchLatest=async(signal)=>{setLoading(true);setError('');try{const r=await fetch('/api/trillium',{signal,cache:'no-store'});if(!r.ok)throw new Error('Feed unavailable');const d=await r.json();if(!currentRegionalEnvelope(d,REGIONS,13,'updatedAt'))throw Error('Expired or mismatched bloom evidence');if(!signal?.aborted){setPayload(d);setStamp(seonow());}}catch(e){if(e.name!=='AbortError'&&!signal?.aborted){setPayload(null);setStamp('');setError('Live data could not be loaded. Seasonal windows and official trail links are still available.');}}finally{if(!signal?.aborted)setLoading(false);}};
 useEffect(()=>{const c=new AbortController();fetchLatest(c.signal);
   fetch('/api/trillium-local',{signal:c.signal}).then(r=>{if(!r.ok)throw Error('Local forecast feed');return r.json();})
     .then(data=>{if(!c.signal.aborted)setLocalData(data);})
     .catch(()=>{if(!c.signal.aborted)setLocalData({state:'unavailable',sites:[]});});
   fetch('/api/trillium-auto-reports',{signal:c.signal}).then(r=>{if(!r.ok)throw Error('Auto evidence feed');return r.json();})
     .then(data=>{if(!c.signal.aborted)setAutoData(data);}).catch(()=>{});
   return()=>c.abort();},[]);
 const byId=useMemo(()=>Object.fromEntries((payload?.regions||[]).map(r=>[r.id,r])),[payload]);
 const focus=REGIONS.find(r=>r.id===selected)||REGIONS[0],detail=byId[selected],stops=all?STOPS:STOPS.filter(s=>s.region===selected);
 const evidence=(payload?.regions||[]).reduce((n,r)=>n+r.floweringCount,0);
 const siteEvidence=useMemo(()=>Object.fromEntries((payload?.sites||[]).map(s=>[s.siteId,s])),[payload]);
 const localConditions=useMemo(()=>Object.fromEntries((localData?.sites||[]).map(s=>[s.siteId,s])),[localData]);
 const archiveBySite=useMemo(()=>Object.fromEntries((siteEvidenceSummary.sites||[]).map(s=>[s.siteId,s])),[siteEvidenceSummary]);
 const automatedBySite=useMemo(()=>{const grouped={};for(const r of autoData.records||[]){(grouped[r.siteId] ||= []).push(r);}return grouped;},[autoData]);
 const siteVerifiedCount=(payload?.sites||[]).filter(s=>s.state==='confirmed').length;
 const nearbySiteCount=(payload?.sites||[]).filter(s=>s.state==='nearby').length;
 useEffect(()=>{if(!pendingStop)return;const el=document.getElementById('tri-stop-'+pendingStop);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});setPendingStop(null);}},[selected,all,pendingStop]);
 const selectStop=useCallback((region,id)=>{setPendingStop(id);setSelected(region);setAll(false);},[]);
 const structured={'@context':'https://schema.org','@graph':[
 toolAuthor,
 {'@type':'WebApplication',image:{'@id':preferredPicture.url},'@id':URL+'#app',name:'Michigan Trillium Bloom Tracker',url:URL,description:DESC,applicationCategory:'TravelApplication',operatingSystem:'Any',isAccessibleForFree:true,creator:{'@id':'https://chrisizworski.com/#person'}},
 {'@type':'WebPage',primaryImageOfPage:primaryPicture(preferredPicture),image:{'@id':preferredPicture.url},'@id':URL+'#webpage',url:URL,name:TITLE,description:DESC,mainEntity:{'@id':URL+'#app'},breadcrumb:{'@id':URL+'#breadcrumb'},author:{'@id':'https://chrisizworski.com/#person'}},
 {'@type':'BreadcrumbList','@id':URL+'#breadcrumb',itemListElement:[{'@type':'ListItem',position:1,name:'Michigan Phenology',item:'https://phenology.chrisizworski.com/'},{'@type':'ListItem',position:2,name:'Michigan Trillium Bloom Tracker',item:URL}]},
 {'@type':'FAQPage',mainEntity:FAQs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}]};
 return <div className='tri-site'><Head><title>{`${TITLE} | Chris Izworski`}</title><meta name='description' content={`${DESC} By Chris Izworski.`}/><meta name='robots' content='index,follow,max-image-preview:large'/><meta name='author' content='Chris Izworski'/><link rel='canonical' href={URL}/><link rel='stylesheet' href='/trillium.css'/><link rel='stylesheet' href='/trillium-site-science.css'/><link rel='stylesheet' href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'/><meta property='og:type' content='website'/><meta property='og:title' content={`${TITLE} | Chris Izworski`}/><meta property='og:description' content={`${DESC} By Chris Izworski.`}/><meta property='og:url' content={URL}/><meta property='og:image' content={PHOTO}/><meta name='twitter:card' content='summary_large_image'/><script type='application/ld+json' dangerouslySetInnerHTML={{__html:JSON.stringify(structured)}}/>
      <meta property="og:image:alt" content={preferredPicture.caption} />
      <meta property="og:image:width" content={String(preferredPicture.width)} />
      <meta property="og:image:height" content={String(preferredPicture.height)} />
      <meta name="twitter:image" content={"https://chrisizworski.com/assets/x-cards/michigan-trillium-bloom-tracker-2027-when-whe-9226e9cb-chris-izworski.jpg"} />
      <meta name="twitter:image:alt" content={"Michigan Trillium Bloom Tracker 2027: When & Where to See Trilliums. Page by Chris Izworski."} />
      <meta name="twitter:title" content={`${TITLE} | Chris Izworski`} />
      <meta name="twitter:description" content={`${DESC} By Chris Izworski.`} />
    </Head>
 <header className='tri-top'><div className='tri-container tri-top-inner'><AlmanacLink className='tri-brand'><Flower2 size={22}/> MICHIGAN PHENOLOGY <span>/ TRILLIUMS</span></AlmanacLink><nav aria-label='Related trackers'><a href='/bloom-tracker'>Bloom tracker</a><a href='/firefly-tracker'>Fireflies</a><a href='/hummingbird-tracker'>Hummingbirds</a></nav></div></header>
 <main><section className='tri-hero'><div className='tri-container tri-hero-inner'><div className='tri-hero-copy'><div className='tri-eyebrow'><span className='tri-live-dot'/> A LIVING SPRING WILDFLOWER CALENDAR</div><h1>When will Michigan’s <em>trilliums</em> bloom?</h1><p className='tri-lead'>Having found the first open flower, it takes a little discipline to count the closed ones. Those buds are good company for anyone wondering whether to come back next week.</p><div className='tri-hero-pills'><span><CalendarDays size={16}/> April–June</span><span><MapPin size={16}/> 7 regions</span><span><TreePine size={16}/> 10 documented trails</span></div><a className='tri-cta' href='#tri-regions'>Choose a woodland <ArrowRight size={17}/></a><a className='tri-site-science-hero-link' href='#tri-site-science'><Flower2 size={15}/> Join the first-flower field study</a></div>{missingPhoto?<aside className="tri-leaf-note"><strong>Before the first flower</strong><p>Look for a little company of threes. Three broad leaves to a stem, and, when the bud opens, three white petals above them.</p><a href={PHOTO}>See Cody Hough’s photograph from Al Sabo Preserve ↗</a></aside>:<figure className='tri-hero-figure'><img width={preferredPicture.width} height={preferredPicture.height} ref={photoRef} onError={onError} src={PHOTO} alt='White large-flowered trillium growing in Michigan woodland, photographed at Al Sabo Preserve' loading='eager'/><figcaption>Large-flowered trillium · Photo: Cody Hough / <a href='https://commons.wikimedia.org/wiki/File:Large_Flowered_Trillium.jpg' target='_blank' rel='noopener noreferrer'>Wikimedia Commons, CC BY-SA 3.0</a></figcaption></figure>}</div></section>
 <section className='tri-container tri-content' id='tri-regions'><div className='tri-section-heading'><div><span className='tri-kicker'>01 / THE BLOOM BOARD</span><h2>Spring, region by region</h2><p>First find your area. Then decide whether it’s time to go—or time to keep watching.</p></div><button className='tri-refresh' type='button' onClick={()=>fetchLatest()} disabled={loading}><RefreshCcw size={15} className={loading?'tri-spinning':''}/> {loading?'Checking…':'Refresh evidence'}</button></div>
 <div className='tri-disclosure'><ShieldCheck size={21}/><div><b>{payload?evidence>0?'Recent regional flower evidence is available':'No recent annotated flowers confirmed on the board':'Seasonal planning remains available'}</b><span>{payload?payload.observationStatus+'. Recent regional records do not confirm flowering at a specific trail.':'The bloom board will clearly separate seasonal estimates from actual observed flowering.'} {error}</span></div></div>
 <div className='tri-region-grid'>{REGIONS.map(r=>{const row=byId[r.id],history=row?.historical||initialHistory[r.id];return <button key={r.id} type='button' className={'tri-region '+(selected===r.id?'selected':'')} onClick={()=>{setSelected(r.id);setAll(false);}} aria-pressed={selected===r.id}><div className='tri-region-top'><b>{r.short}</b><span className={'tri-status '+statusTone(row?.state)}>{row?.label||'Seasonal window'}</span></div><strong>{windowLabel(r)}</strong><small>{row?.floweringCount?row.floweringCount+' recent annotated flower '+(row.floweringCount===1?'record':'records'):'No recent flowering confirmation'}</small>
 <small className='tri-region-history'>{history?.state==='available'?'Reported flowering center: '+history.centerLabel+' · '+history.eligibleYears+' years':history?.state==='limited'?'Historical coverage too thin':'Historical archive unavailable'}</small></button>;})}</div>
 <div className='tri-insight-grid'><article className='tri-focus-panel'><div className='tri-kicker'>IN THESE WOODS</div><h3>{focus.name}</h3><div className='tri-focus-date'>{windowLabel(focus)}</div><span className={'tri-status '+statusTone(detail?.state)}>{detail?.label||'Typical window only'}</span><p>{detail?.explain||focus.note}</p><p className='tri-muted'>{focus.note}</p><div className='tri-rule'/><div className='tri-kicker'>WHAT THE NEXT WEEK SUGGESTS</div><p><Thermometer size={16} className='tri-inline-icon'/> {detail?.nudge||'Weather comparison is available during the spring monitoring period.'}</p><p className='tri-fine'>No temperature score guarantees buds or open blooms. Each preserve has its own understory microclimate.</p></article>
 <article className='tri-forecast-panel'><div className='tri-kicker'>7-DAY LOCAL FORECAST</div><h3>{focus.short} temperature trend</h3><WeatherGraph days={detail?.weather?.days}/><div className='tri-forecast-row'>{detail?.weather?.days?.length?<><span><Sun size={17}/> {detail.weather.days.filter(d=>d.maxF>=60).length} days forecast ≥60°F</span><span><Wind size={17}/> {detail.weather.days.filter(d=>d.minF<=32).length} freezing nights</span></>:<span><Info size={16}/> Weather feed is seasonal. No autumn “bloom now” claim.</span>}</div><p className='tri-fine'>Source: <a href='https://open-meteo.com/' target='_blank' rel='noopener noreferrer'>Open-Meteo</a> · nearest regional representative coordinate, not trailhead weather. Forecast is a weather context signal, not a species-specific bloom forecast.</p></article></div>
 <div className='tri-section-heading tri-spacing'><div><span className='tri-kicker'>02 / THE SEASON’S PROGRESSION</span><h2>How spring moves north</h2><p>Broad historical planning ranges, from southwest woodlands to the Upper Peninsula.</p></div></div><DateBand selected={selected}/>
 <TrilliumThermal regionId={selected} initialModels={initialThermalModels}/>
 <TrilliumHistory regionId={selected} initialBenchmark={initialHistory[selected]} archiveRetrievedAt={HISTORICAL_ARCHIVE.retrievedAt}/>
 <div className='tri-section-heading tri-spacing' id='tri-destinations'><div><span className='tri-kicker'>05 / FIND YOUR TRAIL</span><h2>Where to see Michigan trilliums</h2><p>Ten public viewing areas documented by land managers. Each destination has its own evidence status. Tap a map marker to jump to its guide; a nearby report is not proof of flowers inside that preserve.</p></div><button className='tri-refresh' type='button' onClick={()=>setAll(!all)}>{all?'Show selected region':'Show all destinations'}</button></div>
 <TrilliumLocalConditions visibleSites={stops} conditions={localConditions} state={localData?.state||'loading'} onSelect={selectStop}/>
 <TrilliumSiteScience onOpenStop={selectStop}/>
 <TrilliumReportProgram total={siteEvidenceSummary.totalReports} sitesWithReports={siteEvidenceSummary.sitesWithReports} multiYearSites={siteEvidenceSummary.multiYearSites} autoCounts={autoData.counts}/>
 <div className='tri-site-summary' aria-live='polite'><div><ShieldCheck size={19}/><b>{siteVerifiedCount} sites with recent verified flowering reports</b></div><div><Flower2 size={19}/><b>{nearbySiteCount} sites with nearby flowering observations</b></div><span>{payload?.sites?'Site evidence checked '+new Date(payload.updatedAt).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/Detroit'})+'.':'Checking site evidence…'} Nearby means within 5 km of an approximate map pin; it never verifies bloom at the destination.</span></div>
 <TrilliumMap onSelect={selectStop} selectedRegion={all?null:selected} siteEvidence={siteEvidence}/>
 <div className='tri-map-legend'><span><i className='tri-legend-confirmed'/> Site report</span><span><i className='tri-legend-nearby'/> Nearby flowers</span><span><i className='tri-legend-unknown'/> Unverified or off season</span></div>
 <div className='tri-stops'>{stops.length?stops.map((s,i)=>{const ev=siteEvidence[s.id];return <article className='tri-stop' key={s.id} id={'tri-stop-'+s.id}><div className='tri-stop-count'>{String(i+1).padStart(2,'0')}</div><div><div className='tri-kicker'>{s.type} · {s.town}</div><h3>{s.name}</h3><strong className='tri-site-label'><Flower2 size={15}/>{s.highlight}</strong>
 <div className={'tri-site-evidence '+(ev?.state||'unverified')}><strong><ShieldCheck size={16}/>{ev?.label||'Site evidence not loaded'}</strong><p>{ev?.explanation||'No destination-specific report loaded. Regional dates are not on-site confirmation.'}</p>
 {ev?.report&&<div className='tri-evidence-links'><span>Observed {format(ev.report.observedAt)} · reviewed {format(ev.report.reviewedAt)}</span><a href={ev.report.sourceUrl} target='_blank' rel='noopener noreferrer'>View site report <ExternalLink size={14}/></a></div>}
 {!!ev?.nearbyExamples?.length&&<div className='tri-evidence-links'><span>Nearby annotated flowers {ev.nearbyCount} · {ev.nearbyStatus}</span>{ev.nearbyExamples.map((item,j)=><a href={item.url} key={item.id} target='_blank' rel='noopener noreferrer'>Nearby observation {j+1} · {format(item.observedOn)} <ExternalLink size={13}/></a>)}</div>}
 {ev?.nearbyStatus==='Nearby observations unavailable'&&<small>We couldn’t check nearby sightings. Flowers may still be out.</small>}
 </div>
 <LocalWeatherNote stop={s} conditions={localConditions} active={localData?.state==='available'}/>
 <SiteReportHistory site={s} history={archiveBySite[s.id]} autoReports={automatedBySite[s.id]||[]}/>
 <p>{s.trail}</p><p className='tri-stop-access'><ShieldCheck size={15}/>{s.access}</p><div className='tri-stop-links'><a href={s.url} target='_blank' rel='noopener noreferrer'>Official visitor page and directions <ExternalLink size={15}/></a><a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.name+' '+s.town+' Michigan')} target='_blank' rel='noopener noreferrer'>Search in Maps <MapPin size={15}/></a></div></div></article>;}):<p>No stops in this region yet. Choose “Show all destinations” for documented public-access alternatives. A blank region is not evidence that trillium does not grow there.</p>}</div>
 <section className='tri-explain' id='tri-method'><div><span className='tri-kicker'>06 / HOW TO USE THIS TOOL</span><h2>Seven signals. Different levels of certainty.</h2></div><div className='tri-explain-grid'><article><span className='tri-index'>01</span><h3>Calendar timing</h3><p>Regional windows show when to begin looking. They are generalized planning estimates, not measured peak dates for an individual preserve.</p></article><article><span className='tri-index'>02</span><h3>Weather direction</h3><p>Upcoming warm or freezing days suggest whether spring development might move faster or slower. No species-calibrated trillium heat threshold is implied.</p></article><article><span className='tri-index'>03</span><h3>Flowering observations</h3><p>Only recent, research-grade <a href='https://www.inaturalist.org/observations?place_id=29&taxon_name=Trillium%20grandiflorum&term_id=12&term_value_id=13' target='_blank' rel='noopener noreferrer'>iNaturalist records with a flowering annotation</a> count as regional evidence of open flowers. They do not certify any trail or a peak.</p></article><article><span className='tri-index'>04</span><h3>Site verification</h3><p>A recent on-site confirmation requires editorial review of a dated, source-linked report for that specific preserve. A research-grade observation within 5 km is only labeled “nearby,” even with precise public coordinates. Missing reports mean unknown, not bloom absent.</p></article><article><span className='tri-index'>05</span><h3>Historical reporting context</h3><p>Eight archived spring seasons provide past reporting windows where coverage is sufficient. Years with few observations are excluded, and early/late comparisons wait until the current reporting season is mature.</p></article><article><span className='tri-index'>06</span><h3>Spring heat buildup</h3><p>ERA5 past-spring air temperatures and the coming seven days show whether spring warmth is accumulating ahead or behind. A forecast-style heat reference is displayed only after a year-held-out comparison beats calendar-only timing. It is not flower confirmation.</p></article><article><span className='tri-index'>07</span><h3>Destination microclimate context</h3><p>Near-site forecast grids, regional temperature differences, modeled snow and woodland habitat clues distinguish local conditions. No habitat type or temperature difference is translated into an invented bloom-date adjustment.</p></article></div><p className='tri-fine'>Refreshed: {payload?.updatedAt?new Date(payload.updatedAt).toLocaleString('en-US',{timeZone:'America/Detroit',dateStyle:'medium',timeStyle:'short'})+' ET':loading?'Loading…':'No live refresh yet'}. Observation API and weather may be temporarily unavailable; the board keeps planning facts separate from live data.</p></section>
 <section className='tri-guide'><div><span className='tri-kicker'>FIELD NOTES</span><h2>White petals, three leaves, and a very short show</h2><p><em>Trillium grandiflorum</em> grows in deciduous woodland understory. Its flowers are bright white when fresh and often turn pinkish with age. Stay on trails, avoid trampling colonies and never pick or dig preserve plants. Distinguish it from other Michigan trilliums before assuming an identification.</p><p>Michigan DNR lists the large-flowered trillium’s season broadly as April–June. Individual conditions decide the actual start and finish, especially along cooler Great Lakes shorelines and in the UP.</p><div className='tri-source-links'><a href='https://www2.dnr.state.mi.us/publications/pdfs/huntingwildlifehabitat/Landowners_Guide/Resource_Dir/Acrobat/Wildflowers.PDF' target='_blank' rel='noopener noreferrer'>Michigan DNR wildflower guide <ExternalLink size={15}/></a><a href='https://www.nature.org/en-us/about-us/where-we-work/united-states/michigan/stories-in-michigan/wildflowers-where-when-to-view/' target='_blank' rel='noopener noreferrer'>The Nature Conservancy’s trillium guide <ExternalLink size={15}/></a></div></div></section>
 <section className='tri-faq'><span className='tri-kicker'>COMMON QUESTIONS</span><h2>Trillium bloom FAQs</h2>{FAQs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
 </section></main><footer className='tri-footer'><div className='tri-container'><span>Michigan Trillium Bloom Tracker · A <AlmanacLink>Michigan Phenology</AlmanacLink> field guide</span><span>Built by <a href='https://chrisizworski.com/chris-izworski/'>Chris Izworski</a> · <a href='/bloom-tracker'>Michigan Bloom Tracker</a></span></div></footer>
 </div>;
}
