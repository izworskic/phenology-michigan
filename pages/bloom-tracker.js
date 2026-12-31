import { useFieldImage } from "../components/useFieldImage";
import AlmanacLink from "../components/AlmanacLink";
import Head from 'next/head';
import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, Clock3, Flower2, LocateFixed, MapPin, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { BLOOM_DESTINATIONS } from '../lib/bloom/destinations.mjs';
import ARCHIVED_BLOOM_OBSERVATIONS from '../data/bloom-observation-history.json';
import { buildBloomHistoryDesk } from '../lib/bloom/field-history.mjs';
import { getBloomVisitGuide, BLOOM_FAQS } from '../lib/bloom/visit-guides.mjs';
import { BLOOM_VISIT_MONTHS, matchesPlanningMonth, isAutumnMumsPlanningView, summarizeVisitMonths } from '../lib/bloom/visit-months.mjs';
import { getBloomExperience, photoFitLabel } from '../lib/bloom/experience-layer.mjs';
import { buildBloomSeasonContext, BLOOM_SEASON_STATES, seasonalItemFor } from '../lib/bloom/seasonal-context.mjs';
import { editorialItemFor } from '../lib/bloom/editorial.mjs';
import { selectWeekendForecast, sortPublicDestinations, stageLabel, stageRangeLabel } from '../lib/bloom/public-presentation.mjs';
import { decisionCounts, evidenceStrength, freshnessLabel, goBeforeWindow, humanDecisionLabel, shortDecisionLabel } from '../lib/bloom/tracker-product.mjs';

const SITE = 'https://phenology.chrisizworski.com';
const PAGE_URL = `${SITE}/bloom-tracker`;
const DESTINATION_BY_ID = Object.freeze(Object.fromEntries(BLOOM_DESTINATIONS.map((d) => [d.id, d])));

const BLOOM_TYPES = [
  ['all','All flowers'],['orchard','Orchard blossoms'],['tulip','Tulips'],['garden','Gardens'],
  ['lavender','Lavender'],['sunflower','Sunflowers & zinnias'],['wildflower','Wildflowers'],['lilac','Lilacs'],['petunia','Petunias'],['mum','Autumn mums']
];
function bloomKind(entry) {
  if (entry?.bloomKind) return entry.bloomKind;
  if (DESTINATION_BY_ID[entry?.id]?.bloomKind) return DESTINATION_BY_ID[entry.id].bloomKind;
  const id=entry?.id || '';
  if (id.includes('cherries')) return 'cherry';
  if (id.includes('tulip')) return 'tulip';
  if (id.includes('peony')) return 'peony';
  if (id.includes('lilacs')) return 'lilac';
  if (id.includes('lavender')) return 'lavender';
  if (id.includes('sunflower')) return 'sunflower';
  return 'garden';
}
function matchesBloomType(entry, filter) {
  const kind=bloomKind(entry);
  if(filter==='all')return true;
  if(filter==='orchard')return ['apple','cherry'].includes(kind);
  if(filter==='garden')return ['garden','peony'].includes(kind);
  if(filter==='mum')return entry?.id==='meijer-gardens-cherries';
  if(filter==='sunflower')return kind==='sunflower';
  return kind===filter;
}
function areaFor(entry) {
  const {lat=0,lon=0}=DESTINATION_BY_ID[entry.id]?.coordinates || {};
  if(lat>=44.5)return 'north';
  if(lon<=-85.3)return 'west';
  if(lon>=-84.1 && lat<43.2)return 'southeast';
  return 'central';
}

const DECISION_TONE = {
  GO_BEFORE: { fg: '#8b3d16', bg: '#fff0e7', border: '#e6a37d', dot: '#bd5520' },
  GO: { fg: '#245934', bg: '#eaf6ed', border: '#9fcbaa', dot: '#3f8a55' },
  WAIT: { fg: '#705315', bg: '#fbf4df', border: '#d9c27e', dot: '#aa8427' },
  LIMITED: { fg: '#73513f', bg: '#f5ede8', border: '#d3b2a2', dot: '#95634c' },
  UNKNOWN: { fg: '#5b615d', bg: '#f1f3f1', border: '#c7ccc8', dot: '#848b86' },
};

const SEASON_TONE = {
  OFF_SEASON: { fg: '#59635b', bg: '#eef0ec', border: '#c8cec7', dot: '#7f897f' },
  WATCHING: { fg: '#665923', bg: '#f8f2dd', border: '#d8c984', dot: '#a5913e' },
  APPROACHING: { fg: '#526431', bg: '#f0f4e4', border: '#bdca8d', dot: '#789044' },
  ACTIVE: { fg: '#245934', bg: '#eaf6ed', border: '#9fcbaa', dot: '#3f8a55' },
  FADING: { fg: '#73513f', bg: '#f5ede8', border: '#d3b2a2', dot: '#95634c' },
  DONE: { fg: '#646864', bg: '#f0f1ef', border: '#ced1cc', dot: '#8a8f8a' },
};

const STAGE_TONE = {
  EMERGING: '#9e8b49',
  BUILDING: '#718b4f',
  NEAR_PEAK: '#4e8952',
  PEAK: '#247a4c',
  FADING: '#9a6b50',
  DONE: '#777d78',
  DORMANT: '#777d78',
};

const MAP = Object.freeze({
  west: -90.7,
  east: -82.05,
  south: 41.55,
  north: 48.2,
  width: 1000,
  height: 760,
  pad: 26,
});

const MAP_SEASON_LABEL_OFFSET = Object.freeze({
  'meijer-gardens-cherries': [22, -18],
  'holland-tulips': [-118, 33],
  'traverse-city-cherries': [22, -16],
  'um-peony-garden': [-130, 34],
  'mackinac-lilacs': [22, -18],
});

function mercatorY(lat) {
  const radians = (Math.max(-85, Math.min(85, Number(lat))) * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + radians / 2));
}

function projectCoordinate(lon, lat) {
  const innerWidth = MAP.width - MAP.pad * 2;
  const innerHeight = MAP.height - MAP.pad * 2;
  const x = MAP.pad + ((Number(lon) - MAP.west) / (MAP.east - MAP.west)) * innerWidth;
  const northY = mercatorY(MAP.north);
  const southY = mercatorY(MAP.south);
  const y = MAP.pad + ((northY - mercatorY(lat)) / (northY - southY)) * innerHeight;
  return [x, y];
}

function ringToPath(ring = []) {
  if (!Array.isArray(ring) || ring.length < 2) return '';
  return ring.map(([lon, lat], index) => {
    const [x, y] = projectCoordinate(lon, lat);
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ') + ' Z';
}

function geometryPaths(geometry) {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return [geometry.coordinates.map(ringToPath).join(' ')];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.map((polygon) => polygon.map(ringToPath).join(' '));
  return [];
}

function formatUpdated(dateLike) {
  const date = new Date(dateLike);
  if (!Number.isFinite(date.getTime())) return 'waiting for first live snapshot';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Detroit',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

function friendlyConfidence(value) {
  if (value === 'HIGH') return 'High confidence';
  if (value === 'MEDIUM') return 'Medium confidence';
  return 'Low confidence';
}

function weekendCopy(decision, generatedAt) {
  const state = decision?.decision || 'UNKNOWN';
  const goBefore = goBeforeWindow(decision, generatedAt);
  if (goBefore) return goBefore;
  const window = selectWeekendForecast(decision?.forecast, generatedAt);
  if (!window) return state === 'UNKNOWN' ? 'No trustworthy weekend call yet' : 'Weekend outlook is not available yet';
  const range = stageRangeLabel(window.stageLow, window.stageHigh);
  const risk = window.durabilityRisk && window.durabilityRisk !== 'low' ? ` · ${window.durabilityRisk} weather risk` : '';
  return `Weekend: ${range}${risk}`;
}

function DecisionPill({ value, compact = false }) {
  const tone = DECISION_TONE[value] || DECISION_TONE.UNKNOWN;
  return (
    <span className={`decision-pill ${compact ? 'compact' : ''}`} style={{ color: tone.fg, background: tone.bg, borderColor: tone.border }}>
      <span className="decision-dot" style={{ background: tone.dot }} />
      {compact ? shortDecisionLabel(value) : humanDecisionLabel(value)}
    </span>
  );
}

function SeasonPill({ item, compact = true }) {
  const state = item?.state || BLOOM_SEASON_STATES.OFF_SEASON;
  const tone = SEASON_TONE[state] || SEASON_TONE.OFF_SEASON;
  const label = item?.shortLabel || (state === BLOOM_SEASON_STATES.WATCHING ? 'WATCHING' : 'OFF SEASON');
  return (
    <span className={`season-pill ${compact ? 'compact' : ''}`} style={{ color: tone.fg, background: tone.bg, borderColor: tone.border }}>
      <span className="season-dot" style={{ background: tone.dot }} />{label}
    </span>
  );
}

function EvidenceFreshness({ decision }) {
  const strength = evidenceStrength(decision);
  return <span className={`freshness freshness-${strength}`}>{freshnessLabel(decision)}</span>;
}

function preferredPhoto(experience) {
  const photos = experience?.photos || [];
  return photos.find((photo) => photo.kind === 'exact-bloom')
    || photos.find((photo) => photo.kind === 'location-setting')
    || photos[0]
    || null;
}

function ExperienceThumbnail({ photo, eager = false }) {
  const {ref, unavailable, onError} = useFieldImage(photo?.imageUrl);
  if (!photo || unavailable) return null;
  return (
    <figure className="opportunity-thumb" title={`${photoFitLabel(photo.kind)} · file photo, not live`}>
      <img ref={ref} onError={onError} src={photo.imageUrl} alt={photo.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" />
      <figcaption>File photo</figcaption>
    </figure>
  );
}

function FeaturedPhoto({featuredPhoto}) {
  const {ref, unavailable, onError} = useFieldImage(featuredPhoto.imageUrl);
  if (unavailable) return null;
  return <figure className="featured-photo"><img ref={ref} onError={onError} src={featuredPhoto.imageUrl} alt={featuredPhoto.alt} loading="eager" decoding="async" referrerPolicy="no-referrer" /><figcaption>{photoFitLabel(featuredPhoto.kind)} · file photo</figcaption></figure>;
}

function GalleryPhoto({photo}) {
  const {ref, unavailable, onError} = useFieldImage(photo.imageUrl);
  return (
        <figure className="trip-photo">
          {!unavailable && <div className="trip-photo-frame">
            <img ref={ref} onError={onError} src={photo.imageUrl} alt={photo.alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
            <span>{photoFitLabel(photo.kind)}</span>
          </div>}
          <figcaption>
            <strong>File photo — not live.</strong> {photo.caption}
            <a href={photo.sourceUrl} target="_blank" rel="noreferrer">{photo.creator} · {photo.license} <ArrowUpRight size={11} /></a>
          </figcaption>
        </figure>
  );
}

function ExperienceGallery({ experience }) {
  const photos = experience?.photos || [];
  if (!photos.length) return null;
  return (
    <div className={`trip-gallery trip-gallery-${photos.length}`}>
      {photos.map((photo) => (
        <GalleryPhoto key={photo.sourceUrl} photo={photo} />
      ))}
    </div>
  );
}

function SeasonBanner({ seasonContext }) {
  const copy = seasonContext?.copy;
  if (!copy) return null;
  return (
    <section className={`season-banner season-banner-${String(seasonContext.phase || '').toLowerCase()}`} aria-label="Bloom season status">
      <div className="season-banner-copy">
        <span className="eyebrow">{copy.eyebrow}</span>
        <h2>{copy.title}</h2>
        <p>{copy.text}</p>
        <span className="season-note">{copy.note}</span>
      </div>
      {seasonContext.next?.name && (
        <div className="season-next">
          <span>Next place to watch</span>
          <strong>{seasonContext.next.name}</strong>
          <em>{seasonContext.next.windowLabel}</em>
        </div>
      )}
    </section>
  );
}

function SeasonRouteStrip({ seasonContext }) {
  const items = seasonContext?.items || [];
  if (!items.length) return null;
  return (
    <section className="season-route" aria-label="Typical Michigan flower-season sequence">
      <div className="season-route-label">Typical flower-season sequence <span>planning context, not live bloom</span></div>
      <div className="season-route-track">
        {items.map((item, index) => (
          <div className="season-route-stop" key={item.destinationId}>
            <span className="season-route-month">{item.shortLabel}</span>
            <strong>{item.name?.replace('University of Michigan ', 'U-M ').replace(' Cherry Blossoms', '')}</strong>
            {index < items.length - 1 && <i aria-hidden="true">→</i>}
          </div>
        ))}
      </div>
    </section>
  );
}

function HistoricalBloomRecord({ history, isAutumnMums = false }) {
  const records = isAutumnMums ? [] : history?.records || [];
  return (
    <section className="bloom-history-record" aria-label="Archived source-linked stages">
      <span className="eyebrow">What the historical record actually says</span>
      {records.length ? (
        <>
          <p><strong>{history.count} archived stage {history.count === 1 ? 'record' : 'records'}</strong> from {history.years.join(', ')}. These are dates of source reports, not first flower or a confirmed peak.</p>
          <ol>{records.map((report) => (
            <li key={report.sourceUrl + report.observedAt + report.stage}>
              <time dateTime={report.observedAt}>{new Date(report.observedAt).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/Detroit'})}</time>
              <strong>{stageLabel(report.stage)}</strong>
              <span>{report.evidenceType}. {report.zone || report.scope}.</span>
              <a href={report.sourceUrl} target="_blank" rel="noopener noreferrer">{report.sourceName} <ArrowUpRight size={12} /></a>
            </li>
          ))}</ol>
        </>
      ) : (
        <p>{isAutumnMums ? 'No archived October mum stage report is available here. Spring cherry records are not evidence for this separate display.' : 'No source-linked historical stage report has been archived for this destination yet. A normal season calendar does not fill that gap.'}</p>
      )}
    </section>
  );
}

function OpportunityCard({ entry, rank, generatedAt, seasonContext, editorial, seasonalMode, mumView = false, history = null }) {
  const decision = entry?.decision || {};
  const state = decision.decision || 'UNKNOWN';
  const experience = getBloomExperience(entry.id);
  const photo = mumView ? null : preferredPhoto(experience);
  const weekend = selectWeekendForecast(decision.forecast, generatedAt);
  const source = decision.source || entry?.observation?.source || null;
  const seasonItem = seasonalItemFor(seasonContext, entry.id);
  const editorialItem = editorialItemFor(editorial, entry.id);
  const visit = getBloomVisitGuide(entry.id);

  return (
    <article className="opportunity-card" id={`destination-${entry.id}`} data-state={mumView ? 'UNKNOWN' : seasonalMode ? seasonItem?.state : state}
      data-lat={DESTINATION_BY_ID[entry.id]?.coordinates?.lat}
      data-lon={DESTINATION_BY_ID[entry.id]?.coordinates?.lon}
      data-kind={mumView ? 'mum' : bloomKind(entry)}
      data-season-label={mumView ? 'October mums (event timing; bloom unverified)' : seasonItem?.windowLabel || ''}
      data-source-url={mumView ? 'https://www.meijergardens.org/autumn/' : seasonItem?.sourceUrl || ''}
      data-order={seasonItem?.order || 99}>
      <div className={"opportunity-card-summary"+(!photo?" is-photo-free":"")}>
        <div className="rank" aria-hidden="true">{rank}</div>
        <div className="opportunity-main">
          <div className="opportunity-titleline">
            <div>
              <span className="region">{entry.region}</span>
              <h3>{mumView ? 'Meijer Gardens October Mums' : entry.name}</h3>
            </div>
            {mumView ? <span className="season-pill">October planning · not live</span> : seasonalMode ? <SeasonPill item={seasonItem} /> : <DecisionPill value={state} compact />}
          </div>
          {mumView ? <p className="opportunity-experience">More than 8,000 chrysanthemums in a separate autumn garden display. Not related to the spring cherry bloom signal.</p> : experience?.headline && <p className="opportunity-experience">{experience.headline}</p>}
          {mumView ? <><p className="opportunity-reason">Operator exhibition: <strong>October</strong>. A scheduled chrysanthemum display is not a dated bloom-stage observation. Check the official visitor page before traveling.</p><div className="opportunity-meta"><span>Autumn planning</span><span>·</span><span>No current bloom claim</span></div></> : seasonalMode ? (
            <>
              <p className="opportunity-reason">Typical window: <strong>{seasonItem?.windowLabel || 'spring'}</strong>. The calendar tells us when to watch; fresh observations decide when to go.</p>
              <div className="opportunity-meta"><span>Season planning</span><span>·</span><span>No current bloom claim</span></div>
            </>
          ) : (
            <>
              <p className="opportunity-reason">{decision.reason || 'A trustworthy current trip call is not available yet.'}</p>
              <div className="opportunity-meta">
                <strong>{stageLabel(decision.currentStage)} now</strong><span>·</span><span>{weekendCopy(decision, generatedAt)}</span><span>·</span><EvidenceFreshness decision={decision} />
              </div>
            </>
          )}
        </div>
        <ExperienceThumbnail photo={photo} eager={rank <= 2} />
      </div>

      <details className="opportunity-more" id={`details-${entry.id}`}>
        <summary>
          <span>{mumView ? 'Plan an October visit' : seasonalMode ? 'Picture the place' : 'See the place + evidence'}</span>
          <ChevronDown className="opportunity-chevron" size={16} />
        </summary>
        <div className="opportunity-expanded">
          {editorialItem?.text && !mumView && (
            <div className="editorial-read">
              <span className="eyebrow">{seasonalMode ? 'The seasonal read' : 'Why this place now'}</span>
              <p>{editorialItem.text}</p>
            </div>
          )}
          {mumView && <p className="bloom-autumn-note">Meijer Gardens’ autumn chrysanthemum display includes seasonal planting and visitor experiences distinct from spring cherry blossoms. Follow the <a href="https://www.meijergardens.org/autumn/" target="_blank" rel="noopener noreferrer">official autumn visitor guide</a> for admission and dates. Flower stages are not provided as live evidence by this tracker.</p>}
          {experience && !mumView && (
            <div className="trip-story">
              <ExperienceGallery experience={experience} />
              <div className="trip-copy">
                <span className="eyebrow">What the trip feels like</span>
                <p>{experience.whatYouWillSee}</p>
                <p><strong>Best move:</strong> {experience.bestExperience}</p>
                <p className="trip-look"><strong>Look for:</strong> {experience.lookFor}</p>
              </div>
            </div>
          )}


          {visit && !mumView && (
            <section className="bloom-logistics" aria-label={"2027 visit logistics for " + entry.name}>
              <span className="eyebrow">2027 visitor field guide</span>
              <h4>Tickets, hours, parking &amp; crowds</h4>
              <dl className="bloom-logistics-grid">
                <div><dt>Tickets and costs</dt><dd>{visit.tickets}</dd></div>
                <div><dt>Hours and access</dt><dd>{visit.hours}</dd></div>
                <div><dt>Parking and arrival</dt><dd>{visit.parking}</dd></div>
                <div><dt>Crowd expectations</dt><dd>{visit.crowds}</dd></div>
              </dl>
              <p><strong>Make the trip count:</strong> {visit.tip}</p>
              <a href={visit.link} target="_blank" rel="noopener noreferrer">Official visitor information <ArrowUpRight size={13} /></a>
              <p className="bloom-logistics-caveat">2027 schedules, prices and individual event dates may not yet be published. Confirm details with the operator before setting out.</p>
              {entry.id==='meijer-gardens-cherries' && <p className="bloom-autumn-note"><strong>Second flower season: October mums.</strong> Meijer Gardens advertises more than 8,000 chrysanthemums in its October exhibition. This is a separate display from spring cherries. <a href="https://www.meijergardens.org/autumn/" target="_blank" rel="noopener noreferrer">Meijer Gardens official autumn details ↗</a>. October event scheduling is not proof of a dated current flower-stage observation.</p>}
            </section>
          )}

          {mumView ? <div className="seasonal-evidence-note"><strong>October exhibition.</strong><span>Official event information only. The spring cherry stage and the October mum stage are independent.</span></div> : seasonalMode ? (
            <div className="seasonal-evidence-note">
              <strong>Typical timing: {seasonItem?.windowLabel || 'spring'}.</strong>
              <span>This is a planning window, not a forecast or current bloom observation.</span>
            </div>
          ) : (
            <>
              <dl className="detail-grid">
                <div><dt>Now</dt><dd>{stageLabel(decision.currentStage)}</dd></div>
                <div><dt>This weekend</dt><dd>{weekend ? stageRangeLabel(weekend.stageLow, weekend.stageHigh) : 'No reliable forecast'}</dd></div>
                <div><dt>Confidence</dt><dd>{friendlyConfidence(decision.confidence)}</dd></div>
                <div><dt>Evidence</dt><dd><EvidenceFreshness decision={decision} /></dd></div>
              </dl>
              {decision.decision === 'GO_BEFORE' && <div className="weather-callout"><Clock3 size={16} /> {weekendCopy(decision, generatedAt)}</div>}
              {Array.isArray(entry.zoneStatus) && (
                <div className="zone-progress">
                  <span className="eyebrow">Geographic progression</span>
                  {entry.zoneStatus.map((zone) => (
                    <div className="zone-row" key={zone.name}><span>{zone.name}</span><strong>{stageLabel(zone.stage)}</strong></div>
                  ))}
                </div>
              )}
            </>
          )}

          <HistoricalBloomRecord history={history} isAutumnMums={mumView} />
          <div className="trip-links">
            {experience?.experienceSource?.url && <a href={experience.experienceSource.url} target="_blank" rel="noreferrer">Visitor context: {experience.experienceSource.label} <ArrowUpRight size={13} /></a>}
            {seasonItem?.sourceUrl && seasonalMode && <a href={seasonItem.sourceUrl} target="_blank" rel="noreferrer">Season timing source <ArrowUpRight size={13} /></a>}
            {source?.url && !seasonalMode && <a href={source.url} target="_blank" rel="noreferrer">Live bloom evidence <ArrowUpRight size={13} /></a>}
          </div>
          <p className="photo-truth"><ShieldCheck size={13} /> Photos help you picture the place. They are not used as current bloom evidence.</p>
        </div>
      </details>
    </article>
  );
}

function MapSelectedPanel({ entry, generatedAt, onClose, seasonContext, editorial, seasonalMode, mumView = false }) {
  if (!entry) return null;
  const decision = entry.decision || {};
  const seasonItem = seasonalItemFor(seasonContext, entry.id);
  const experience = getBloomExperience(entry.id);
  const editorialItem = editorialItemFor(editorial, entry.id);
  return (
    <div className="map-selected-panel" aria-live="polite">
      <button type="button" className="map-panel-close" onClick={onClose} aria-label="Close map detail"><X size={17} /></button>
      <div className="map-panel-top">
        <div><span className="region">{entry.region}</span><strong>{mumView ? 'Meijer Gardens October Mums' : entry.name}</strong></div>
        {mumView ? <span className="season-pill">October planning · not live</span> : seasonalMode ? <SeasonPill item={seasonItem} /> : <DecisionPill value={decision.decision || 'UNKNOWN'} compact />}
      </div>
      {mumView ? (
        <>
          <p>Meijer Gardens advertises an October chrysanthemum exhibition. It is separate from the tracked spring cherry blossom display, and no live mum bloom stage is available here.</p>
          <div className="map-panel-meta"><span>October event planning</span><span>·</span><span>not a current bloom report</span></div>
          <a href="https://www.meijergardens.org/autumn/" target="_blank" rel="noopener noreferrer">Official autumn visitor information</a>
        </>
      ) : seasonalMode ? (
        <>
          <p>{editorialItem?.text || experience?.headline || `Typical planning window: ${seasonItem?.windowLabel || 'spring'}.`}</p>
          <div className="map-panel-meta"><span>Typical {seasonItem?.windowLabel || 'spring'}</span><span>·</span><span>not a current bloom claim</span></div>
        </>
      ) : (
        <>
          <p>{decision.reason || humanDecisionLabel(decision.decision || 'UNKNOWN')}</p>
          <div className="map-panel-meta"><span>{stageLabel(decision.currentStage)} now</span><span>·</span><span>{weekendCopy(decision, generatedAt)}</span></div>
          <EvidenceFreshness decision={decision} />
        </>
      )}
    </div>
  );
}

function MichiganBloomMap({ destinations, generatedAt, seasonContext, editorial, seasonalMode, planningMonth, flowerFilter }) {
  const [selectedId, setSelectedId] = useState(null);
  const [geography, setGeography] = useState(null);
  const [mapState, setMapState] = useState('loading');
  const selected = destinations.find((entry) => entry.id === selectedId) || null;
  const waveEntry = !seasonalMode ? destinations.find((entry) => Array.isArray(entry.zoneStatus) && entry.zoneStatus.length > 1) || null : null;

  useEffect(() => {
    let cancelled = false;
    fetch('/maps/great-lakes-context.geojson', { cache: 'force-cache' })
      .then((response) => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); })
      .then((data) => { if (!cancelled) { setGeography(data); setMapState('ready'); } })
      .catch(() => { if (!cancelled) setMapState('error'); });
    return () => { cancelled = true; };
  }, []);

  const mapTitle = planningMonth === '10' ? 'Where can I see October flowers?' : seasonContext?.map?.title || 'Where is the bloom happening?';
  const mapIntro = planningMonth === '10' ? 'These are typical October display destinations, not live bloom observations or confirmed 2027 event dates.' : seasonContext?.map?.intro || 'Use geography to compare current bloom opportunities.';

  return (
    <section className="map-section" aria-labelledby="map-title">
      <div className="section-heading">
        <div><span className="eyebrow">{seasonalMode ? 'Seasonal map' : 'Geographic interpretation'}</span><h2 id="map-title">{mapTitle}</h2></div>
        <span className="map-hint"><MapPin size={14} /> Tap one marker</span>
      </div>
      <p className="section-intro">{mapIntro}</p>
      <div className="map-frame census-map-frame">
        {mapState === 'loading' && <div className="map-loading">Loading Michigan geography…</div>}
        {mapState === 'error' && <div className="map-fallback"><MapPin size={22} /><strong>Map unavailable.</strong><span>The trip and seasonal reads above remain usable.</span></div>}
        {mapState === 'ready' && geography && (
          <svg className="census-map" viewBox={`0 0 ${MAP.width} ${MAP.height}`} role="img" aria-label={seasonalMode ? 'Michigan flower destinations labeled by typical April-to-October timing' : 'Michigan and neighboring states with current bloom destinations'}>
            <rect width={MAP.width} height={MAP.height} fill="#dbe8e5" />
            <g aria-hidden="true">
              {geography.features?.flatMap((feature) => geometryPaths(feature.geometry).map((path, index) => (
                <path key={`${feature.properties?.geoid || feature.properties?.name}-${index}`} d={path} fill={feature.properties?.geoid === '26' ? '#f3efe2' : '#e7e2d6'} stroke={feature.properties?.geoid === '26' ? '#72877b' : '#a8afa8'} strokeWidth={feature.properties?.geoid === '26' ? '2.2' : '1.3'} vectorEffect="non-scaling-stroke" />
              )))}
              <text x={projectCoordinate(-87.25, 46.65)[0]} y={projectCoordinate(-87.25, 46.65)[1]} className="map-region-label">UPPER PENINSULA</text>
              <text x={projectCoordinate(-84.65, 44.15)[0]} y={projectCoordinate(-84.65, 44.15)[1]} className="map-region-label">LOWER PENINSULA</text>
            </g>

            {waveEntry && (
              <g aria-label="Traverse City regional bloom progression">
                {waveEntry.zoneStatus.map((zone) => {
                  const [x, y] = projectCoordinate(zone.coordinates.lon, zone.coordinates.lat);
                  return <g key={zone.name} transform={`translate(${x} ${y})`}><circle r="12" fill="#fffdf8" stroke="#ffffff" strokeWidth="4" /><circle r="8" fill={STAGE_TONE[zone.stage] || '#777d78'} /><title>{zone.name}: {stageLabel(zone.stage)}</title></g>;
                })}
              </g>
            )}

            {destinations.map((entry) => {
              const destination = DESTINATION_BY_ID[entry.id];
              if (!destination?.coordinates) return null;
              const [x, y] = projectCoordinate(destination.coordinates.lon, destination.coordinates.lat);
              const decisionState = entry?.decision?.decision || 'UNKNOWN';
              const seasonItem = seasonalItemFor(seasonContext, entry.id);
              const mumView = isAutumnMumsPlanningView(entry.id, planningMonth, flowerFilter);
              const tone = mumView ? SEASON_TONE.OFF_SEASON : seasonalMode ? (SEASON_TONE[seasonItem?.state] || SEASON_TONE.OFF_SEASON) : (DECISION_TONE[decisionState] || DECISION_TONE.UNKNOWN);
              const markerLabel = mumView ? 'Meijer Gardens October Mums: event planning, not a live bloom report' : seasonalMode ? `${entry.name}: typical ${seasonItem?.windowLabel || 'spring'}` : `${entry.name}: ${humanDecisionLabel(decisionState)}`;
              const selectedMarker = selectedId === entry.id;
              const activate = () => setSelectedId(entry.id);
              const offset = MAP_SEASON_LABEL_OFFSET[entry.id] || [20, -14];
              return (
                <g key={entry.id}>
                  <g transform={`translate(${x} ${y})`} role="button" tabIndex="0" aria-label={markerLabel} onClick={activate} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); } }} style={{ cursor: 'pointer', outline: 'none' }}>
                    <circle r="28" fill="transparent" />
                    <circle r={selectedMarker ? '19' : '17'} fill="#fffdf8" stroke={selectedMarker ? '#263b2c' : tone.border} strokeWidth={selectedMarker ? '4' : '3'} />
                    <circle r="9" fill={tone.dot} />
                    <title>{markerLabel}</title>
                  </g>
                  {seasonalMode && (mumView || seasonItem?.shortLabel) && <text x={x + offset[0]} y={y + offset[1]} className="map-season-label">{mumView ? 'Oct' : seasonItem.shortLabel}</text>}
                </g>
              );
            })}
          </svg>
        )}
        <MapSelectedPanel entry={selected} generatedAt={generatedAt} onClose={() => setSelectedId(null)} seasonContext={seasonContext} editorial={editorial} seasonalMode={seasonalMode} mumView={selected ? isAutumnMumsPlanningView(selected.id, planningMonth, flowerFilter) : false} />
      </div>

      {seasonalMode ? (
        <div className="map-season-read" aria-label="How to read the seasonal bloom map">
          <strong>Read the year across the map:</strong>
          <span><b>April</b> garden cherries + Holland tulips</span>
          <span><b>May</b> Traverse orchard bloom</span>
          <span><b>Late May–June</b> peonies</span>
          <span><b>June</b> Mackinac lilacs</span>
          <span><b>Late June–August</b> Milan lavender</span>
          <span><b>Late July–August</b> Frankenmuth + Gull Meadow sunflowers</span>
          <span><b>Late August–September</b> Blake’s sunflowers</span>
        </div>
      ) : (
        <div className="map-legend" aria-label="Map decision legend">
          {Object.entries({ GO: 'Worth the drive', GO_BEFORE: 'Go soon', WAIT: 'Wait', LIMITED: 'Limited', UNKNOWN: 'Uncertain' }).map(([state, label]) => <span key={state}><i style={{ background: DECISION_TONE[state].dot }} />{label}</span>)}
        </div>
      )}

      {waveEntry && (
        <div className="wave-legend" aria-label="Bloom wave stage legend">
          <span className="wave-note"><LocateFixed size={14} /> Traverse City wave:</span>
          {waveEntry.zoneStatus.map((zone) => <span key={zone.name}><i style={{ background: STAGE_TONE[zone.stage] || '#777d78' }} />{zone.name.replace('Northern Leelanau / ', '')}: {stageLabel(zone.stage)}</span>)}
        </div>
      )}
      <p className="map-source">Geography: U.S. Census Bureau TIGERweb. Great Lakes shoreline: Natural Earth, public domain. {seasonalMode ? 'Month labels are broad planning windows from destination sources, not current bloom observations.' : 'Markers use destination coordinates from the bloom model.'}</p>
    </section>
  );
}

function EmptyState() {
  return <div className="data-empty"><Flower2 size={22} /><div><strong>Bloom status is loading.</strong><p>The tracker will not substitute a calendar guess for missing live evidence.</p></div></div>;
}

function planningFallbackDestinations() {
  return BLOOM_DESTINATIONS.map((destination) => ({
    ...destination,
    usable: false,
    decision: {
      destinationId: destination.id,
      destinationName: destination.name,
      decision: 'UNKNOWN',
      confidence: 'LOW',
      currentStage: null,
      reason: 'No current bloom observation is being claimed.',
      forecast: [],
    },
  }));
}


function BloomWeeklyNotes({ snapshot, referenceDate }) {
  const today = new Date(referenceDate);
  const month = Number(new Intl.DateTimeFormat('en-US', {month:'numeric',timeZone:'America/Detroit'}).format(today));
  const inSeason = month >= 4 && month <= 10;
  const observed = (snapshot?.destinations || []).filter((entry) => {
    const value = entry?.observation?.observedAt;
    const age = today.getTime() - new Date(value).getTime();
    return entry?.usable && value && Number.isFinite(age) && age >= 0 &&
      age <= 7 * 24 * 60 * 60 * 1000 && entry?.observation?.source?.url;
  });
  return (
    <section className="bloom-notes" aria-labelledby="bloom-notes-title">
      <span className="eyebrow">Weekly field notes · April–October</span>
      <h2 id="bloom-notes-title">What changed in Michigan’s bloom season this week?</h2>
      <p>Only dated, attributable observations appear as current field notes. A calendar date, refreshed webpage or archived photograph never becomes evidence that flowers are open.</p>
      {!inSeason ? (
        <div className="bloom-note-empty"><strong>Off-season planning for 2027.</strong> The outdoor flower season is beyond its normal major displays. The 19 planning windows above are typical timing, not a claim about what is flowering now. Weekly observation notes resume when credible spring evidence becomes available.</div>
      ) : observed.length ? (
        <ul className="bloom-note-list">{observed.map((entry) => (
          <li key={entry.id}><strong>{entry.name}</strong>
            <span>Observed {new Date(entry.observation.observedAt).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}: {stageLabel(entry.observation.stage || entry.decision?.currentStage)}. </span>
            <a href={entry.observation.source.url} target="_blank" rel="noopener noreferrer">View dated observation</a>
          </li>
        ))}</ul>
      ) : <div className="bloom-note-empty">No verified flower observation from the last seven days is available. No weekly peak claim is being inferred. Use the official links for a fresh report.</div>}
    </section>
  );
}

function BloomFAQs() {
  return <section className="bloom-faq" aria-labelledby="bloom-faq-title">
    <span className="eyebrow">2027 Michigan flower-season questions</span>
    <h2 id="bloom-faq-title">When will Michigan flowers peak?</h2>
    <p>Choose a likely week from the seasonal calendar, then verify the live observation and the operator’s visitor information before traveling.</p>
    {BLOOM_FAQS.map(({question,answer}) => (
      <details key={question}><summary>{question}</summary><p>{answer}</p></details>
    ))}
  </section>;
}

export default function BloomTracker({ initialSnapshot = null, fixtureName = null }) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [refreshing, setRefreshing] = useState(false);
  const [flowerFilter, setFlowerFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [planningMonth, setPlanningMonth] = useState('all');
  const [pageLoadedAt] = useState(() => new Date().toISOString());
  const [historyDesk, setHistoryDesk] = useState(() => buildBloomHistoryDesk(ARCHIVED_BLOOM_OBSERVATIONS));
  const generatedAt = snapshot?.generatedAt || pageLoadedAt;
  const liveDestinations = useMemo(() => {
    const clock = new Date(fixtureName ? generatedAt : pageLoadedAt).getTime();
    return sortPublicDestinations((snapshot?.destinations || []).map(entry => {
      const moment = new Date(entry?.observation?.observedAt || '').getTime();
      const age = clock - moment;
      if (!Number.isFinite(moment) || !Number.isFinite(age) || age < -86400000 || age > 5 * 86400000) {
        return { ...entry, usable:false, observation:null,
          decision:{ ...(entry?.decision || {}), decision:'UNKNOWN', currentStage:null, source:null,
            forecast:[], confidence:'LOW', observationAgeDays:null,
            reason:'No verified current bloom observation is available; older records are not a live trip call.' },
        };
      }
      return entry;
    }), generatedAt);
  }, [snapshot, generatedAt, fixtureName, pageLoadedAt]);
  // A stored snapshot can predate new destination registry entries. Append only
  // UNKNOWN planning records; never fabricate observations or erase live snapshots.
  const seasonBase = useMemo(() => {
    const records = liveDestinations.length ? liveDestinations : [];
    const byId = new Map(records.map(e => [e.id, e]));
    return [...records, ...planningFallbackDestinations().filter(e => !byId.has(e.id))];
  }, [liveDestinations]);
  const seasonReference = fixtureName ? generatedAt : pageLoadedAt;
  const seasonContext = useMemo(() => buildBloomSeasonContext(seasonBase, new Date(seasonReference)), [seasonBase, seasonReference]);
  const seasonalMode = seasonContext?.map?.mode === 'SEASONAL_SEQUENCE';
  const destinations = useMemo(() => {
    if (!seasonalMode) return sortPublicDestinations(seasonBase, generatedAt);
    const byId = new Map(seasonBase.map((entry) => [entry.id, entry]));
    return (seasonContext.items || []).map((item) => byId.get(item.destinationId)).filter(Boolean);
  }, [seasonalMode, liveDestinations, seasonBase, seasonContext, generatedAt]);
  const visibleDestinations = destinations.filter(e=>matchesBloomType(e,flowerFilter) &&
    (regionFilter==='all' || areaFor(e)===regionFilter) &&
    (matchesPlanningMonth(e.id, planningMonth, { autumnMums: flowerFilter === 'mum' }) ||
      isAutumnMumsPlanningView(e.id, planningMonth, flowerFilter)));
  // The season rail counts candidate visit windows, not flowering reports.
  // Use the same type, region and October-mums contract as the map and cards.
  const candidateWaveDestinations = destinations.filter(entry =>
    matchesBloomType(entry, flowerFilter) &&
    (regionFilter === 'all' || areaFor(entry) === regionFilter));
  const monthWave = summarizeVisitMonths(candidateWaveDestinations, { flowerFilter });
  const monthLabel = BLOOM_VISIT_MONTHS.find(([value]) => value === planningMonth)?.[1] || 'Any month';
  const monthExamples = visibleDestinations.slice(0, 3).map(entry => ({
    id: entry.id,
    name: isAutumnMumsPlanningView(entry.id, planningMonth, flowerFilter) ? 'Meijer Gardens October mums' : entry.name,
  }));
  const counts = decisionCounts(liveDestinations);
  const currentVisible = visibleDestinations.filter((entry) => !isAutumnMumsPlanningView(entry.id, planningMonth, flowerFilter));
  const useful = currentVisible.filter((entry) => ['GO', 'GO_BEFORE'].includes(entry?.decision?.decision));
  const featured = useful[0] || currentVisible.find((entry) => entry?.decision?.decision === 'WAIT') || currentVisible[0] || null;
  const allWeak = currentVisible.length > 0 && currentVisible.every((entry) => ['UNKNOWN', 'LIMITED'].includes(entry?.decision?.decision));
  const featuredExperience = featured ? getBloomExperience(featured.id) : null;
  const featuredPhoto = preferredPhoto(featuredExperience);
  const editorial = snapshot?.editorial || null;

  async function refresh() {
    if (fixtureName) return;
    setRefreshing(true);
    try {
      const response = await fetch('/api/bloom-latest', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setSnapshot(await response.json());
    } catch {
      // Preserve the last trustworthy snapshot rather than replacing evidence with an error state.
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (fixtureName) return undefined;
    if (!initialSnapshot) refresh();
    const timer = setInterval(refresh, 5 * 60 * 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/bloom-history', { cache: 'no-store' })
      .then((response) => { if (!response.ok) throw new Error('History unavailable'); return response.json(); })
      .then((desk) => { if (active && desk?.schemaVersion === 1) setHistoryDesk(desk); })
      .catch(() => { /* Keep the committed archive and mark no extra records. */ });
    return () => { active = false; };
  }, []);

  const structuredData = {
    '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebApplication', name: 'Michigan Bloom Tracker', url: PAGE_URL, applicationCategory: 'TravelApplication', operatingSystem: 'Any', description: 'Nineteen Michigan flower destinations, 2027 peak-week planning and observation-grounded visit decisions.' },
      { '@type': 'FAQPage', mainEntity: BLOOM_FAQS.map(({question,answer}) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })) },
    ],
  };

  return (
    <>
      <Head>
        <title>Michigan Bloom Tracker 2027 — What&apos;s Blooming &amp; When to Go | Chris Izworski</title>
        <meta name="description" content="Michigan Bloom Tracker 2027: compare 19 Michigan flower destinations from apple and cherry blossoms to tulips, lavender, sunflowers and autumn gardens, with maps and visitor tips. By Chris Izworski." />
        <link rel="canonical" href={PAGE_URL} />
        <meta property="og:title" content="Michigan Bloom Tracker 2027 — What’s Blooming & When to Go | Chris Izworski" />
        <meta property="og:description" content="See which tracked Michigan flower display is strongest now, what is worth the drive, and how Michigan blooms move from spring orchard flowers to lavender, sunflowers and October gardens. By Chris Izworski." />
        <meta property="og:url" content={PAGE_URL} /><meta property="og:type" content="website" /><meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      </Head>

      <main className="page-shell">
        <header className="topbar">
          <AlmanacLink className="brand">Michigan Phenology</AlmanacLink><span className="brand-divider">/</span><strong>Bloom Tracker</strong>
          {fixtureName && <span className="fixture-badge">TEST · {fixtureName}</span>}
          <button type="button" className="refresh" onClick={refresh} disabled={refreshing || Boolean(fixtureName)} aria-label="Refresh bloom status"><RefreshCw size={15} className={refreshing ? 'spin' : ''} /><span>{refreshing ? 'Refreshing' : 'Refresh'}</span></button>
        </header>

        <section className="intro-block">
          <div className="kicker"><Flower2 size={15} /> Michigan Bloom Tracker</div>
          <h1>What is worth the drive, and when?</h1>
          <p>A flower festival is obliged to keep its date. A cherry tree has a little more latitude. Explore 19 Michigan bloom destinations and read the latest report before making a drive.</p>
          <div className="updated"><span className={seasonalMode ? "bloom-idle-dot" : "live-dot"} />{seasonalMode ? 'Season planning view · no current bloom is being inferred from the calendar' : ` Updated ${formatUpdated(snapshot?.generatedAt)} · ${snapshot?.delivery === 'persisted' ? 'banked live snapshot' : fixtureName ? 'product test fixture' : snapshot ? 'live check' : 'checking live sources'}`}</div>
        </section>

        <SeasonBanner seasonContext={seasonContext} />
        {([9,10].includes(Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/Detroit',month:'numeric'}).format(new Date(pageLoadedAt))))) && <section className="bloom-autumn-banner" aria-label="Autumn mums planning">
          <span className="eyebrow">October · distinct display at an existing stop</span>
          <h2>Meijer Gardens: 8,000+ autumn mums</h2>
          <p>Michigan’s flower calendar does not end with sunflowers. Meijer Gardens advertises its October chrysanthemum display, a separate garden experience from the spring cherry trees. This is <strong>operator-confirmed event information, not a live flower-stage observation</strong>.</p>
          <a href="https://www.meijergardens.org/autumn/" target="_blank" rel="noopener noreferrer">Check official Mums at Meijer Gardens schedule and tickets ↗</a>
        </section>}
        {seasonalMode && <SeasonRouteStrip seasonContext={seasonContext} />}

        <div className="bloom-filters" aria-label="Filter Michigan bloom destinations">
          <section className="bloom-month-wave" aria-labelledby="bloom-wave-title">
            <div className="bloom-wave-head">
              <div><span className="eyebrow">The flower year</span><h2 id="bloom-wave-title">Follow the color, month by month</h2></div>
              <span className="bloom-wave-legend">Typical visit windows only</span>
            </div>
            <div className="bloom-wave-track" role="group" aria-label="Choose a month to update the destinations and map">
              {monthWave.map(({value, label, count}) => (
                <button key={value} type="button" className={planningMonth===value?'active':''} aria-pressed={planningMonth===value}
                  aria-label={`${label}: ${count} matching planned ${count===1?'destination':'destinations'}`}
                  onClick={()=>setPlanningMonth(planningMonth===value?'all':value)}>
                  <span>{label.slice(0,3)}</span><strong>{count}</strong>
                </button>
              ))}
            </div>
            <div className="bloom-wave-read" role="status" aria-live="polite">
              <div><strong>{planningMonth==='all' ? 'Start with a month' : `${monthLabel}: ${visibleDestinations.length} matching ${visibleDestinations.length===1?'stop':'stops'}`}</strong>
              <p>{planningMonth==='all' ? 'Select a month to reveal its possible flowers across Michigan. The counts reflect the flower type and region filters below.' :
                visibleDestinations.length ? 'Choose a garden or an orchard below. The calendar tells you when to start looking. A recent report and today’s opening hours will tell you whether to go.' :
                'No tracked display matches this month with your current flower and region choices. Select a different month or clear a filter.'}</p></div>
              <a href="#where-title">View matching places <ArrowUpRight size={14}/></a>
            </div>
            {planningMonth!=='all' && monthExamples.length>0 && <nav className="bloom-wave-stops" aria-label="Jump to matching destination cards">
              {monthExamples.map(entry=><a key={entry.id} href={`#destination-${entry.id}`}>{entry.name} <ArrowUpRight size={12}/></a>)}
            </nav>}
          </section>
                <div className="bloom-month-planner">
                  <label htmlFor="bloom-planning-month"><strong>When would you like to visit?</strong></label>
                  <select id="bloom-planning-month" value={planningMonth} onChange={(event)=>setPlanningMonth(event.target.value)}>
                    {BLOOM_VISIT_MONTHS.map(([value,label])=><option key={value} value={value}>{label}</option>)}
                  </select>
                  <p>Select a month to see destinations with a typical seasonal window then use the live evidence and official visitor information before choosing a date. A planning window never confirms bloom.</p>
                </div>
                <div><strong>Flower type</strong><div className="bloom-filter-chips">
                  {BLOOM_TYPES.map(([value,label])=><button type="button" key={value} className={flowerFilter===value?'selected':''} aria-pressed={flowerFilter===value} onClick={()=>setFlowerFilter(value)}>{label}</button>)}
                </div></div>
                <div><strong>Michigan region</strong><div className="bloom-filter-chips">
                  {[['all','All regions'],['west','West Michigan'],['north','Northern Michigan'],['central','Central'],['southeast','Southeast']].map(([value,label])=><button type="button" key={value} className={regionFilter===value?'selected':''} aria-pressed={regionFilter===value} onClick={()=>setRegionFilter(value)}>{label}</button>)}
                </div></div>
              </div>
              <p className="bloom-filter-count" aria-live="polite">Showing {visibleDestinations.length} of {destinations.length} destinations{planningMonth !== 'all' ? ` with a typical ${BLOOM_VISIT_MONTHS.find(([id])=>id===planningMonth)?.[1] || 'selected-month'} window` : ''}. The map follows these filters. Current bloom decisions are not changed by the month selection.</p>


        {!destinations.length ? <EmptyState /> : (
          <>
            {!seasonalMode && (allWeak ? (
              <section className="featured featured-quiet"><span className="featured-label">Best this weekend</span><h2>No statewide bloom trip is justified by fresh evidence yet.</h2><p>That is a valid answer. Stale evidence is not promoted into a recommendation.</p></section>
            ) : featured && (
              <section className="featured">
                <div className="featured-topline"><span className="featured-label">Best this weekend</span><DecisionPill value={featured.decision?.decision || 'UNKNOWN'} /></div>
                <div className="featured-grid">
                  <div className="featured-copy">
                    <div className="featured-place">{featured.name}</div>
                    <h2>{featured.decision?.reason || humanDecisionLabel(featured.decision?.decision || 'UNKNOWN')}</h2>
                    {featuredExperience?.headline && <p className="featured-experience">{featuredExperience.headline}</p>}
                    <div className="featured-bottom"><span><strong>{stageLabel(featured.decision?.currentStage)}</strong> now</span><span>·</span><span>{weekendCopy(featured.decision, generatedAt)}</span><span>·</span><EvidenceFreshness decision={featured.decision} /></div>
                  </div>
                  {featuredPhoto && <FeaturedPhoto featuredPhoto={featuredPhoto} />}
                </div>
              </section>
            ))}

            {!seasonalMode && (
              <section className="status-strip" aria-label="Statewide bloom summary">
                <div><strong>{counts.GO + counts.GO_BEFORE}</strong><span>Worth considering</span></div><div><strong>{counts.WAIT}</strong><span>Wait</span></div><div><strong>{counts.LIMITED}</strong><span>Past best</span></div><div><strong>{counts.UNKNOWN}</strong><span>Uncertain</span></div>
              </section>
            )}

            <section className="opportunity-section" aria-labelledby="where-title">
              <div className="section-heading"><div><span className="eyebrow">{seasonalMode ? 'Michigan flower season, place by place' : 'Statewide opportunity desk'}</span><h2 id="where-title">{seasonalMode ? 'What does each stop feel like?' : 'Where should I go?'}</h2></div><span className="count">{destinations.length} tracked displays</span></div>
              <p className="bloom-history-summary">Historical field record: {historyDesk.totalRecords} source-linked stage {historyDesk.totalRecords === 1 ? 'entry' : 'entries'} across {historyDesk.destinationsWithRecords} of {historyDesk.destinationsTracked} destinations. The archive does not measure first bloom or peak; missing reports are not evidence of no flowers.</p>
              <p className="opportunity-intro">{seasonalMode ? 'The season has a geography as well as a calendar. Compare 19 locations from spring orchard blossoms and woodland wildflowers to summer flower fields and late garden color; filters update both the destinations and map.' : 'The live decision stays primary. Each place gets just enough visual context to show what you are driving toward; expand only the destinations you care about.'}</p>
              {visibleDestinations.length ? <div className="opportunity-list">{visibleDestinations.map((entry, index) => <OpportunityCard key={entry.id} entry={entry} rank={index + 1} generatedAt={generatedAt} seasonContext={seasonContext} editorial={editorial} seasonalMode={seasonalMode} mumView={isAutumnMumsPlanningView(entry.id, planningMonth, flowerFilter)} history={historyDesk.byDestination?.[entry.id]} />)}</div>
              : <p className="bloom-filter-empty">No tracked destinations match both filters. Choose another flower type or region.</p>}
            </section>

            <MichiganBloomMap destinations={visibleDestinations} generatedAt={generatedAt} seasonContext={seasonContext} editorial={editorial} seasonalMode={seasonalMode} planningMonth={planningMonth} flowerFilter={flowerFilter} />

            <BloomWeeklyNotes snapshot={snapshot} referenceDate={pageLoadedAt} />
            <BloomFAQs />

            <section className="trust-block"><div className="trust-icon"><ShieldCheck size={21} /></div><div><h2>{seasonalMode ? 'Why the calendar never becomes a bloom claim' : 'Why the tracker can say “not enough evidence”'}</h2><p>{seasonalMode ? 'The April-to-October sequence is a planning frame built from destination guidance and broad seasonal order. It helps explain what tends to come next, but only fresh observations can switch a destination into GO, WAIT, GO_BEFORE or LIMITED. File photos are never treated as current evidence.' : 'Observations anchor the forecast. Weather can change development or shorten a display, but it cannot create bloom that has not been observed. Stale observations lower confidence, abnormal-year evidence overrides normal timing, and long-range output stays a range rather than a fake peak date.'}</p></div></section>
          </>
        )}

        <footer><span>Michigan Bloom Tracker</span><AlmanacLink>Explore the natural year in Michigan Phenology</AlmanacLink><span>Built by <a href="https://chrisizworski.com/chris-izworski/">Chris Izworski</a></span></footer>
      </main>

      <style jsx>{`
        :global(*){box-sizing:border-box}:global(html){scroll-behavior:smooth}:global(body){margin:0;background:#f4f1e8;color:#202a21;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}:global(a){color:inherit}
        .page-shell{width:min(100%,1040px);margin:0 auto;padding:0 16px 56px}.topbar{min-height:52px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #d8d3c4;font-size:13px;color:#657065}.brand{text-decoration:none}.brand:hover{text-decoration:underline}.brand-divider{color:#b5ae9f}.topbar strong{color:#29362b}.fixture-badge{font-size:9px;font-weight:900;letter-spacing:.08em;color:#725713;background:#fff4c9;border:1px solid #dbc675;border-radius:999px;padding:4px 7px}.refresh{margin-left:auto;border:1px solid #c8c9be;background:#fbfaf5;color:#425045;border-radius:999px;padding:7px 10px;display:flex;align-items:center;gap:6px;font:inherit;font-weight:700;cursor:pointer}.refresh:disabled{opacity:.55}.spin{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
        .intro-block{padding:20px 2px 13px}.kicker{display:flex;align-items:center;gap:7px;color:#5a744f;font-size:11px;font-weight:850;letter-spacing:.08em;text-transform:uppercase}.intro-block h1{font-family:Georgia,"Times New Roman",serif;font-size:clamp(30px,6.5vw,48px);line-height:1.01;letter-spacing:-.03em;margin:8px 0 8px;max-width:760px;color:#1f2e22}.intro-block p{font-size:14px;line-height:1.45;color:#626b61;margin:0;max-width:720px}.updated{margin-top:10px;display:flex;align-items:center;gap:7px;color:#777f76;font-size:11.5px}.live-dot{width:7px;height:7px;border-radius:50%;background:#4c8a5b;box-shadow:0 0 0 3px rgba(76,138,91,.12);flex:0 0 auto}
        .featured{border:1px solid #abcaae;border-radius:15px;background:#f8fbf6;padding:15px 16px;margin:4px 0 10px}.featured-quiet{border-color:#d2ccbf;background:#faf8f2}.featured-topline{display:flex;align-items:center;justify-content:space-between;gap:10px}.featured-label,.eyebrow{display:block;font-size:10px;font-weight:850;letter-spacing:.09em;text-transform:uppercase;color:#7c8679;margin-bottom:4px}.featured-place{font-size:13px;font-weight:850;color:#3b5941;margin:7px 0 3px}.featured h2{font-family:Georgia,"Times New Roman",serif;font-size:20px;line-height:1.25;margin:0;color:#273229}.featured p{font-size:13px;color:#667066;margin:8px 0 0}.featured-bottom{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;color:#657064;font-size:12px}
        .status-strip{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid #d5d2c7;border-radius:12px;background:#fbfaf5;margin-bottom:17px;overflow:hidden}.status-strip div{padding:9px 7px;text-align:center;border-right:1px solid #e2ded3}.status-strip div:last-child{border-right:0}.status-strip strong{display:block;font:700 19px Georgia,"Times New Roman",serif;color:#2e3b31}.status-strip span{display:block;font-size:9px;line-height:1.15;color:#777f76;margin-top:2px}
        .section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin-bottom:7px}.section-heading h2{font-family:Georgia,"Times New Roman",serif;margin:0;font-size:23px;color:#263329}.count{font-size:11px;color:#778078;white-space:nowrap}.opportunity-section{margin:0 0 22px}.opportunity-intro{font-size:12.5px;line-height:1.45;color:#697269;margin:0 0 10px;max-width:760px}.opportunity-list{display:grid;gap:9px}
        .trust-block{display:flex;gap:12px;margin:25px 0 10px;border-top:1px solid #d9d4c8;padding-top:20px}.trust-icon{width:38px;height:38px;border-radius:10px;background:#e8efe7;color:#476149;display:grid;place-items:center;flex:0 0 auto}.trust-block h2{font-family:Georgia,"Times New Roman",serif;font-size:18px;margin:0 0 5px}.trust-block p{margin:0;color:#667066;font-size:12.5px;line-height:1.5;max-width:760px}footer{margin-top:30px;padding-top:16px;border-top:1px solid #d9d4c8;display:flex;flex-direction:column;gap:7px;font-size:11.5px;color:#7c837a}footer a{color:#506552}
        @media(min-width:720px){.page-shell{padding-left:24px;padding-right:24px}.intro-block{padding-top:28px}.featured{padding:17px 19px}.featured h2{font-size:22px}}@media(max-width:430px){.topbar .brand-divider,.topbar .brand{display:none}.intro-block h1{font-size:31px}.status-strip span{font-size:8.5px}.fixture-badge{display:none}}@media(prefers-reduced-motion:reduce){:global(html){scroll-behavior:auto}.spin{animation:none}}
      `}</style>

      <style jsx global>{`
        .season-banner{display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:18px;border:1px solid #b9c4b6;border-radius:16px;background:linear-gradient(135deg,#f8f7ef 0%,#edf2e9 100%);padding:17px 18px;margin:2px 0 12px}.season-banner h2{font:700 24px/1.12 Georgia,"Times New Roman",serif;color:#263529;margin:0 0 7px;letter-spacing:-.015em}.season-banner p{font-size:13px;line-height:1.55;color:#556158;margin:0;max-width:700px}.season-note{display:block;margin-top:9px;color:#788078;font-size:10.5px;line-height:1.35}.season-next{align-self:center;border-left:1px solid #ccd3c8;padding:3px 0 3px 16px}.season-next span{display:block;font-size:9px;font-weight:850;text-transform:uppercase;letter-spacing:.08em;color:#7b847b}.season-next strong{display:block;font:700 15px/1.2 Georgia,"Times New Roman",serif;color:#35483a;margin-top:5px}.season-next em{display:block;font-style:normal;color:#667169;font-size:11px;margin-top:4px}.season-route{margin:0 0 18px;border:1px solid #d6d2c5;background:#fbfaf5;border-radius:13px;padding:10px 11px}.season-route-label{font-size:9px;font-weight:850;text-transform:uppercase;letter-spacing:.08em;color:#647067;margin-bottom:8px}.season-route-label span{font-weight:600;text-transform:none;letter-spacing:0;color:#899087;margin-left:5px}.season-route-track{display:flex;align-items:stretch;gap:5px;overflow-x:auto;scrollbar-width:none}.season-route-track::-webkit-scrollbar{display:none}.season-route-stop{position:relative;min-width:145px;flex:1;padding:8px 22px 8px 9px;border-radius:9px;background:#f0f2eb}.season-route-stop:last-child{padding-right:9px}.season-route-stop i{position:absolute;right:5px;top:50%;transform:translateY(-50%);font-style:normal;color:#9ca39a}.season-route-month{display:block;color:#6d775f;font-size:8px;font-weight:900;letter-spacing:.06em}.season-route-stop strong{display:block;margin-top:3px;color:#354139;font-size:10.5px;line-height:1.2}
        .season-pill{display:inline-flex;align-items:center;gap:5px;width:max-content;border:1px solid;border-radius:999px;padding:5px 8px;font-size:8.5px;font-weight:900;line-height:1;letter-spacing:.035em;white-space:nowrap}.season-dot{width:6px;height:6px;border-radius:50%;flex:0 0 auto}.editorial-read{margin:0 0 11px;padding:10px 11px;border:1px solid #d8ddcf;border-radius:10px;background:#f5f7f0}.editorial-read p{font:600 13px/1.48 Georgia,"Times New Roman",serif;color:#3f5143;margin:0}.seasonal-evidence-note{display:flex;flex-direction:column;gap:3px;margin-top:10px;padding:9px 10px;border-radius:9px;background:#f1f1eb;color:#677068;font-size:10.5px;line-height:1.35}.seasonal-evidence-note strong{color:#49574d}
        .featured-grid{display:grid;grid-template-columns:minmax(0,1fr) 104px;gap:12px;align-items:start}.featured-copy{min-width:0}.featured-experience{font:600 12.5px/1.38 Georgia,"Times New Roman",serif!important;color:#4b5a4d!important;margin-top:7px!important}.featured-photo{margin:7px 0 0;border:1px solid #d2d8cf;border-radius:10px;overflow:hidden;background:#eef1eb}.featured-photo img{display:block;width:100%;height:86px;object-fit:cover}.featured-photo figcaption{padding:5px 6px;color:#7b837b;font-size:8px;line-height:1.2;background:#fbfaf5}
        .opportunity-card{border:1px solid #d7d3c7;border-radius:14px;background:#fbfaf5;overflow:hidden}.opportunity-card[data-state="GO"],.opportunity-card[data-state="GO_BEFORE"],.opportunity-card[data-state="ACTIVE"]{border-color:#b8cdbb;background:#fcfdf9}.opportunity-card-summary{display:grid;grid-template-columns:27px minmax(0,1fr) 92px;gap:9px;align-items:start;padding:11px}.opportunity-card .rank{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:#e7ece4;color:#536052;font-size:11px;font-weight:850;margin-top:1px}.opportunity-card .region{display:block;font-size:9.5px;font-weight:850;text-transform:uppercase;letter-spacing:.075em;color:#858a82}.opportunity-card h3{font-family:Georgia,"Times New Roman",serif;font-size:17px;line-height:1.14;margin:2px 0 0;color:#29342b}.opportunity-titleline{display:flex;align-items:flex-start;gap:8px}.opportunity-titleline>div{min-width:0}.opportunity-titleline .decision-pill,.opportunity-titleline .season-pill{margin-left:auto}.opportunity-experience{font:600 12.5px/1.35 Georgia,"Times New Roman",serif;color:#516052;margin:6px 0 4px}.opportunity-reason{font-size:12px;line-height:1.38;color:#4f5951;margin:0 0 5px}.opportunity-meta{display:flex;flex-wrap:wrap;gap:4px;color:#727b72;font-size:10px;line-height:1.35}.opportunity-meta strong{color:#4d5b4f}.opportunity-thumb{position:relative;margin:0;border-radius:9px;overflow:hidden;border:1px solid #d1d4cc;background:#e5e8e1;aspect-ratio:1/1}.opportunity-thumb img{display:block;width:100%;height:100%;object-fit:cover}.opportunity-thumb figcaption{position:absolute;left:5px;bottom:5px;background:rgba(33,43,35,.78);color:#fff;border-radius:999px;padding:3px 5px;font-size:7.5px;font-weight:800;line-height:1;backdrop-filter:blur(4px)}
        .opportunity-more{border-top:1px solid #e0ddd3}.opportunity-more>summary{list-style:none;display:flex;align-items:center;justify-content:flex-end;gap:5px;padding:8px 11px;color:#526554;font-size:10.5px;font-weight:800;cursor:pointer}.opportunity-more>summary::-webkit-details-marker{display:none}.opportunity-chevron{transition:transform .16s ease}.opportunity-more[open] .opportunity-chevron{transform:rotate(180deg)}.opportunity-expanded{padding:2px 11px 13px}.trip-story{display:grid;gap:11px}.trip-gallery{display:grid;gap:5px}.trip-gallery-2{grid-template-columns:1fr 1fr}.trip-photo{margin:0;min-width:0;border:1px solid #dedbd1;border-radius:10px;overflow:hidden;background:#fffdf8}.trip-photo-frame{position:relative;aspect-ratio:4/3;overflow:hidden;background:#e8e7e0}.trip-photo-frame img{display:block;width:100%;height:100%;object-fit:cover}.trip-photo-frame>span{position:absolute;left:6px;top:6px;background:rgba(31,42,34,.82);color:#fff;border-radius:999px;padding:4px 6px;font-size:8px;font-weight:850;line-height:1.1}.trip-photo figcaption{padding:7px 8px;color:#717971;font-size:9px;line-height:1.35}.trip-photo figcaption strong{color:#566158}.trip-photo figcaption a{display:flex;align-items:center;gap:3px;margin-top:4px;width:max-content;max-width:100%;color:#536756;font-weight:750;text-decoration:none}.trip-copy{padding:2px 1px}.trip-copy .eyebrow{display:block;font-size:9px;font-weight:850;letter-spacing:.08em;text-transform:uppercase;color:#7c8679;margin-bottom:4px}.trip-copy p{font-size:12px;line-height:1.48;color:#4d584f;margin:0 0 8px}.trip-copy strong{color:#35463a}.trip-look{padding-top:7px;border-top:1px dotted #d7d3c8}.trip-links{display:flex;flex-wrap:wrap;gap:7px 14px;margin-top:10px}.trip-links a{display:inline-flex;align-items:center;gap:4px;color:#4e6652;font-size:10.5px;font-weight:800;text-decoration:none}.photo-truth{display:flex;align-items:flex-start;gap:6px;color:#7c837b;font-size:9.5px;line-height:1.35;margin:9px 0 0}.photo-truth svg{flex:0 0 auto;margin-top:1px}
        .map-season-label{font:900 15px Inter,ui-sans-serif,system-ui,sans-serif;fill:#3e4d43;paint-order:stroke;stroke:#f8f6ee;stroke-width:5px;stroke-linejoin:round;letter-spacing:.02em}.map-season-read{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:9px;padding:10px 11px;border-radius:10px;background:#f0f2eb;color:#59645c;font-size:10.5px;line-height:1.3}.map-season-read strong{width:100%;color:#3d4c41;font-size:11px}.map-season-read b{color:#425646}.map-selected-panel .season-pill{margin-right:22px}
        @media(min-width:720px){.season-banner{grid-template-columns:minmax(0,1fr) 220px;padding:20px 21px}.season-banner h2{font-size:27px}.season-banner p{font-size:13.5px}.featured-grid{grid-template-columns:minmax(0,1fr) 178px;gap:18px}.featured-photo img{height:118px}.opportunity-card-summary{grid-template-columns:32px minmax(0,1fr) 132px;gap:12px;padding:13px 14px}.opportunity-thumb{aspect-ratio:4/3}.opportunity-card h3{font-size:18px}.opportunity-experience{font-size:13px}.opportunity-reason{font-size:12.5px}.opportunity-more>summary{padding:8px 14px}.opportunity-expanded{padding:4px 14px 15px}.trip-story{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);align-items:start}.trip-copy{padding:2px 5px}.trip-copy p{font-size:12.5px}}
        @media(max-width:600px){.season-banner{grid-template-columns:1fr;gap:12px;padding:15px}.season-banner h2{font-size:22px}.season-next{border-left:0;border-top:1px solid #ccd3c8;padding:10px 0 0}.season-route-stop{min-width:138px}}
        @media(max-width:430px){.featured-grid{grid-template-columns:minmax(0,1fr) 96px;gap:10px}.featured-photo img{height:82px}.featured-photo figcaption{font-size:7.5px}.opportunity-card-summary{grid-template-columns:24px minmax(0,1fr) 82px;gap:8px;padding:10px}.opportunity-titleline{display:block}.opportunity-titleline .decision-pill,.opportunity-titleline .season-pill{margin-top:5px;margin-left:0}.opportunity-card h3{font-size:16px}.opportunity-experience{font-size:12px}.opportunity-reason{font-size:11.5px}.opportunity-meta{font-size:9.5px}.trip-gallery-2{grid-template-columns:1fr 1fr}.trip-photo figcaption{font-size:8.5px}.trip-photo-frame>span{font-size:7px}.trip-copy p{font-size:11.5px}.opportunity-more>summary{justify-content:flex-start;padding-left:42px}.map-season-label{font-size:12px;stroke-width:4px}}
        @media(prefers-reduced-motion:reduce){.opportunity-chevron{transition:none}}
      `}</style>
    </>
  );
}

export async function getServerSideProps(context) {
  const fixtureName = typeof context?.query?.fixture === 'string' ? context.query.fixture : null;
  if (fixtureName && process.env.VERCEL_ENV !== 'production') {
    const { getBloomTrackerFixture } = await import('../lib/bloom/tracker-fixtures.mjs');
    const fixture = getBloomTrackerFixture(fixtureName);
    if (fixture) return { props: { initialSnapshot: fixture, fixtureName } };
  }

  try {
    const { readBloomLatest } = await import('../lib/bloom/history-store.mjs');
    const stored = await readBloomLatest({ fetchImpl: fetch });
    if (stored.ok && stored.value) return { props: { initialSnapshot: { ...stored.value, delivery: 'persisted' }, fixtureName: null } };
  } catch {
    // SSR should never block the public product on live source acquisition.
  }
  return { props: { initialSnapshot: null, fixtureName: null } };
}
