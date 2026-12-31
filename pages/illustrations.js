import Head from "next/head";
import { artist, profile, credit, gallery, site } from "../lib/art-credits.mjs";
import { field, seasons, structured } from "../lib/illustrations.mjs";
import styles from "../styles/Illustrations.module.css";

const notes = [
  "Read the snow around the trees. In the orchard it holds tracks. Out in the open, a single oak casts a blue shadow across an entire field.",
  "Start at the water’s edge with the blackbird. Follow the thaw into the woods, where a spotted salamander and a white trillium share the damp leaf litter.",
  "Look for the red in this set. It runs from a robin’s breast to a cluster of cherries and the flowers that draw a hummingbird.",
  "Where does the color linger? Follow a half-red maple across the state to the golden tamarack among the dark green conifers."
];

function Plate({ work, lead }) {
  return <figure id={work.id} className={lead ? styles.lead : styles.print}>
    <a href={work.src} aria-label={"Open illustration of " + work.subject}>
      <img src={work.src} width={work.width || 1536} height={work.height || 1024} alt={work.alt}
        loading={lead ? "eager" : "lazy"} decoding="async" />
    </a>
    <figcaption>
      <span className={styles.label}>{work.label}</span>
      <h3>{work.subject}</h3>
      <p>{work.alt}</p>
      {work.closer && <p><em>{work.closer}</em></p>}
      <small>{credit}</small>
      <a className={styles.read} href={work.href}>{work.added ? "Visit the regional almanac" : work.title} →</a>
    </figcaption>
  </figure>;
}

export default function Illustrations() {
  const hero = field.at(-1);
  return <>
    <Head>
      <title>Michigan in Four Seasons | Art direction by Chris Izworski</title>
      <meta name="description" content="Explore AI-generated nature illustrations from the Michigan almanac. Follow nine places through the seasons with art direction by Chris Izworski." />
      <link rel="canonical" href={gallery} />
      <meta name="robots" content="index,follow,max-image-preview:large" />
      <meta property="og:title" content="Michigan in Four Seasons | Art direction by Chris Izworski" />
      <meta property="og:description" content="Explore AI-generated nature illustrations of nine Michigan places through the seasons, with art direction by Chris Izworski." />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="Michigan in Four Seasons | Art direction by Chris Izworski" />
      <meta name="twitter:description" content="Explore AI-generated nature illustrations of nine Michigan places through the seasons, with art direction by Chris Izworski." />
      <meta name="twitter:image" content={site + hero.src} />
      <meta property="og:url" content={gallery} />
      <meta property="og:image" content={site + hero.src} />
      <meta property="og:image:alt" content={hero.alt} />
      <meta property="og:image:type" content="image/webp" />
      <meta property="og:image:width" content={String(hero.width || 1536)} />
      <meta property="og:image:height" content={String(hero.height || 1024)} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:image" content={site + hero.src} />
      <meta name="twitter:image:alt" content={hero.alt} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replaceAll("<", "\\u003c") }} />
    </Head>
    <main className={styles.book}>
      <header id="contents">
        <a className={styles.label} href="/">← Michigan Phenology</a>
        <h1>Michigan in four seasons</h1>
        <p>From the Kawkawlin River to the shore of Lake Superior, nine places appear once in each season. Open a picture for the full view or follow its title to the field note.</p>
        <p>Art direction by <a href={profile}>{artist}</a>. These AI-generated illustrations imagine scenes from the almanac. Sightings and dates are reported separately in the field notes.</p>
        <nav aria-label="Illustration collections">
          <a href="#field">Field studies</a>
          {seasons.map(s => <a key={s.season} href={"#" + s.season.toLowerCase()}>{s.season}</a>)}
          <a href="#garden">Garden</a>
        </nav>
      </header>
      <section id="field">
        <h2>Field studies</h2>
        <Plate work={hero} lead />
        {field.length > 1 && <div className={styles.grid}>{field.slice(0, -1).reverse().map(w => <Plate key={w.id} work={w} />)}</div>}
      </section>
      {seasons.map(({ season, entries }, i) => <section key={season} id={season.toLowerCase()}>
        <h2>{season}</h2><p>{notes[i]}</p>
        <div className={styles.grid}>{entries.map(w => <Plate key={w.id} work={w} />)}</div>
        <a href="#contents">↑ All seasons</a>
      </section>)}
      <section id="garden">
        <h2>From the garden</h2>
        <p>At Freighter View Farms on Saginaw Bay, another season begins under a grow light. Follow a seed tray from the capillary mat to the first leaves in <a href="https://chrisizworski.com/chris-izworski-photos/#studies">seven garden illustrations directed by Chris Izworski</a>.</p>
        <a href="#contents">↑ All seasons</a>
      </section>
    </main>
  </>;
}
