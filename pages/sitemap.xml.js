import { imageMap } from "../lib/illustrations.mjs";
const SITE = "https://phenology.chrisizworski.com";
function xml() {
  // Bump lastmod only on actual content edits; do not claim every request changed every page.
  const HOME_LASTMOD='2027-01-02';
  const MICHIGAN_LASTMOD='2026-12-26';
  const WISCONSIN_TOOL_LASTMOD='2026-12-26';
  const WISCONSIN_LASTMOD='2026-10-14';
  const FIREFLY_LASTMOD='2026-12-26';
  const SALAMANDER_LASTMOD='2026-12-26';
  const HUMMINGBIRD_LASTMOD='2026-12-26';
  const TRILLIUM_LASTMOD='2026-12-26';
  const WOODCOCK_LASTMOD='2026-12-26';
  const LAKE_SMOKE_LASTMOD='2026-12-26';
  const FROST_LASTMOD='2026-12-26';
  const FROG_LASTMOD='2026-12-26';
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url><loc>${SITE}/</loc><lastmod>${HOME_LASTMOD}</lastmod><changefreq>daily</changefreq><priority>1.0</priority><image:image><image:loc>${SITE}/og-card.png</image:loc></image:image></url>
  <url>
    <loc>${SITE}/bloom-tracker</loc>
    <lastmod>${MICHIGAN_LASTMOD}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
    <image:image><image:loc>${SITE}/bloom-tracker-social.png</image:loc></image:image>
  </url>
  <url><loc>${SITE}/michigan-trillium</loc><lastmod>${TRILLIUM_LASTMOD}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>
  <url><loc>${SITE}/hummingbird-tracker</loc><lastmod>${HUMMINGBIRD_LASTMOD}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>
  <url><loc>${SITE}/frosty-mornings</loc><lastmod>${FROST_LASTMOD}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>
  <url><loc>${SITE}/lake-smoke</loc><lastmod>${LAKE_SMOKE_LASTMOD}</lastmod><changefreq>daily</changefreq><priority>0.9</priority><image:image><image:loc>${SITE}/lake-smoke/lake-smoke-hero.jpg</image:loc></image:image></url>
  <url><loc>${SITE}/frog-chorus</loc><lastmod>${FROG_LASTMOD}</lastmod><changefreq>daily</changefreq><priority>0.9</priority><image:image><image:loc>${SITE}/frog-media/photos/peeper.webp</image:loc></image:image></url>
  <url><loc>${SITE}/woodcock-sky-dance</loc><lastmod>${WOODCOCK_LASTMOD}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority><image:image><image:loc>${SITE}/woodcock-media/woodcock-ground.webp</image:loc></image:image></url>
  <url><loc>${SITE}/firefly-tracker</loc><lastmod>${FIREFLY_LASTMOD}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority><image:image><image:loc>${SITE}/almanac/plates/detroit-summer-a-meadow-at-dusk.webp</image:loc></image:image></url>
  <url><loc>${SITE}/salamander-migration</loc><lastmod>${SALAMANDER_LASTMOD}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>
  <url><loc>${SITE}/wisconsin-bloom-tracker</loc><lastmod>${WISCONSIN_TOOL_LASTMOD}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>
  <url><loc>${SITE}/wisconsin-bloom-tracker/door-county-cherries</loc><lastmod>${WISCONSIN_LASTMOD}</lastmod><changefreq>weekly</changefreq><priority>0.85</priority></url>
  <url><loc>${SITE}/wisconsin-bloom-tracker/uw-arboretum</loc><lastmod>${WISCONSIN_LASTMOD}</lastmod><changefreq>weekly</changefreq><priority>0.85</priority></url>
  <url><loc>${SITE}/chris-izworski</loc><lastmod>2027-01-02</lastmod><image:image><image:loc>https://chrisizworski.com/assets/outdoor-journal/chris-izworski-summer-flower-border.webp</image:loc></image:image></url>
  ${imageMap}
</urlset>`;
}
export async function getServerSideProps({ res }) {
  res.setHeader("Content-Type", "text/xml");
  res.write(xml());
  res.end();
  return { props: {} };
}
export default function Sitemap() { return null; }
