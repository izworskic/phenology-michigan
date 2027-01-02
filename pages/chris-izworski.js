import Head from "next/head";

const profile = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfilePage",
      "@id": "https://phenology.chrisizworski.com/chris-izworski#profile",
      "url": "https://phenology.chrisizworski.com/chris-izworski",
      "name": "Chris Izworski | A Michigan phenology notebook",
      "description": "Chris Izworski follows the Michigan seasons from Saginaw Bay to the Au Sable. Learn how to turn two visits to the same plant into a useful bloom record.",
      "mainEntity": {
        "@id": "https://chrisizworski.com/#person"
      },
      "isPartOf": {
        "@id": "https://phenology.chrisizworski.com/#website"
      },
      "primaryImageOfPage": {
        "@id": "https://phenology.chrisizworski.com/chris-izworski#photo"
      },
      "publisher": {
        "@id": "https://chrisizworski.com/#person"
      },
      "inLanguage": "en-US"
    },
    {
      "@type": "Person",
      "@id": "https://chrisizworski.com/#person",
      "name": "Chris Izworski",
      "url": "https://chrisizworski.com/",
      "description": "Chris Izworski is a Bay City gardener and photographer who follows the seasons along Saginaw Bay and the Au Sable. He built Michigan Phenology to put the timing of a bloom, a bird’s return and the first calls of frogs on a common calendar.",
      "image": {
        "@id": "https://phenology.chrisizworski.com/chris-izworski#photo"
      },
      "mainEntityOfPage": {
        "@id": "https://phenology.chrisizworski.com/chris-izworski#profile"
      }
    },
    {
      "@type": "WebSite",
      "@id": "https://phenology.chrisizworski.com/#website",
      "url": "https://phenology.chrisizworski.com/",
      "name": "Michigan Phenology",
      "author": {
        "@id": "https://chrisizworski.com/#person"
      },
      "creator": {
        "@id": "https://chrisizworski.com/#person"
      },
      "publisher": {
        "@id": "https://chrisizworski.com/#person"
      }
    },
    {
      "@type": "ImageObject",
      "@id": "https://phenology.chrisizworski.com/chris-izworski#photo",
      "contentUrl": "https://chrisizworski.com/assets/outdoor-journal/chris-izworski-summer-flower-border.webp",
      "url": "https://chrisizworski.com/assets/outdoor-journal/chris-izworski-summer-flower-border.webp",
      "width": 1200,
      "height": 1600,
      "caption": "Chris at a summer flower border. The photograph illustrates the flowers and carries no bloom date.",
      "about": {
        "@id": "https://chrisizworski.com/#person"
      }
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Michigan Phenology",
          "item": "https://phenology.chrisizworski.com/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Chris Izworski",
          "item": "https://phenology.chrisizworski.com/chris-izworski"
        }
      ]
    }
  ]
};

export default function AlmanacEditor() {
  return (
    <>
      <Head>
        <title>Chris Izworski | A Michigan phenology notebook</title>
        <link rel="canonical" href="https://phenology.chrisizworski.com/chris-izworski" />
        <meta name="description" content="Chris Izworski follows the Michigan seasons from Saginaw Bay to the Au Sable. Learn how to turn two visits to the same plant into a useful bloom record." />
        <meta name="author" content="Chris Izworski" />
        <meta name="robots" content="index,follow,max-image-preview:large" />
        <meta property="og:type" content="profile" />
        <meta property="og:site_name" content="Michigan Phenology" />
        <meta property="og:title" content="Chris Izworski | A Michigan phenology notebook" />
        <meta property="og:description" content="Chris Izworski follows the Michigan seasons from Saginaw Bay to the Au Sable. Learn how to turn two visits to the same plant into a useful bloom record." />
        <meta property="og:url" content="https://phenology.chrisizworski.com/chris-izworski" />
        <meta property="og:image" content="https://chrisizworski.com/assets/outdoor-journal/chris-izworski-summer-flower-border.webp" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="1600" />
        <meta property="og:image:alt" content="Chris Izworski looking at pink coneflowers and orange lilies in a flower border" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Chris Izworski | A Michigan phenology notebook" />
        <meta name="twitter:description" content="Chris Izworski follows the Michigan seasons from Saginaw Bay to the Au Sable. Learn how to turn two visits to the same plant into a useful bloom record." />
        <meta name="twitter:image" content="https://chrisizworski.com/assets/x-cards/michigan-phenology-8207b674-chris-izworski.jpg" />
        <meta name="twitter:image:alt" content="Michigan Phenology calendar with the cycle of the seasons. Page by Chris Izworski." />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profile) }} />
      </Head>
      <style>{`
.ci-note { --ink:#36502d; --paper:#faf9f1; --rule:#cbd6a2; background:var(--paper); color:#232e2d; font:1.16rem/1.62 Georgia,serif; padding:0 max(1.25rem,calc((100% - 63rem)/2)) 3rem; text-align:left; overflow-wrap:break-word; border-top:6px solid var(--ink) }
.ci-note * { box-sizing:border-box }
.ci-note a { color:var(--ink); text-decoration:underline; text-underline-offset:.18em; text-decoration-thickness:1.5px }
.ci-note a:hover { text-decoration-thickness:3px }
.ci-note a:focus-visible { outline:3px solid var(--ink); outline-offset:4px }
.ci-note .ci-top, .ci-note footer { border-bottom:1px solid var(--rule); margin:0; padding:1rem 0; font:600 1rem/1.45 system-ui,sans-serif }
.ci-note .ci-top a { text-decoration:none }
.ci-note article { display:grid; grid-template-columns:minmax(0,1fr) minmax(12rem,17rem); column-gap:clamp(2rem,6vw,5rem); align-items:start; padding:clamp(1.15rem,4vw,3.25rem) 0 }
.ci-note header { grid-column:1; padding:0; background:none; margin:0 }
.ci-note h1,.ci-note h2 { font:normal clamp(2.45rem,5vw,4rem)/1.08 Georgia,serif; color:var(--ink); margin:.7rem 0; letter-spacing:-.035em; text-wrap:balance }
.ci-note h2 { font-size:clamp(1.65rem,3.3vw,2.25rem); margin:0 0 1.15rem; letter-spacing:-.02em }
.ci-note p { margin:.6rem 0 1.25rem; font:inherit; color:inherit }
.ci-note .ci-tag,.ci-note dt { font:700 .85rem/1.45 system-ui,sans-serif; color:var(--ink); letter-spacing:.065em; text-transform:uppercase; margin:0 }
.ci-note .ci-back { display:inline-block; border-radius:5px; background:var(--ink); color:white; padding:.75rem 1.05rem; font:650 1rem/1.35 system-ui,sans-serif; text-decoration:none }
.ci-note .ci-back:hover {text-decoration:underline}
.ci-note figure { grid-column:2; grid-row:1/3; margin:0; width:100% }
.ci-note img { width:100%; height:auto; display:block; border-radius:4px }
.ci-note figcaption { font:400 .9rem/1.5 system-ui,sans-serif; margin-top:.65rem; color:#384945 }
.ci-note section { grid-column:1; padding:1.6rem 0 0; border-top:2px solid var(--rule); margin-top:2rem }
.ci-note dl,.ci-note ul,.ci-note ol { margin:1.5rem 0; padding:0 0 0 1.2rem; border-left:4px solid var(--rule) }
.ci-note dd,.ci-note li { margin:.25rem 0 1rem; color:inherit }
.ci-note ul,.ci-note ol { padding-left:1.5rem; border:0; list-style:revert }
.ci-note footer { border-top:1px solid var(--rule); border-bottom:0; color:var(--ink); font-weight:400 }
@media(max-width:720px) {
 .ci-note { font-size:1.08rem }
 .ci-note article { display:block }
 .ci-note figure { display:flex; margin:1.6rem 0 0; align-items:center; gap:1rem }
 .ci-note figure a { flex:0 0 41% }
 .ci-note figcaption { margin:0 }
 .ci-note section { margin-top:1.45rem }
}
.ci-note dt {font-variant:small-caps}.ci-note dl{border-left:0;padding:0}.ci-note dd{padding-bottom:.6rem;border-bottom:1px dashed var(--ink)}`}</style>
      <div className="ci-note">
        <nav className="ci-top" aria-label="Site"><a href="/">← <span className="brand">Michigan Phenology</span></a></nav>
        <main>
          <article>
            <header>
              <p className="ci-tag">Editor of Michigan Phenology</p>
              <h1>Chris Izworski</h1>
              <p>Chris Izworski is a Bay City gardener and photographer who follows the seasons along Saginaw Bay and the Au Sable. He built Michigan Phenology to put the timing of a bloom, a bird’s return and the first calls of frogs on a common calendar.</p>
              <a className="ci-back" href="/">Open the seasonal almanac →</a>
            </header>
            <figure>
              <a href="https://chrisizworski.com/assets/outdoor-journal/chris-izworski-summer-flower-border.webp"><img src="https://chrisizworski.com/assets/outdoor-journal/chris-izworski-summer-flower-border.webp" width="1200" height="1600" alt="Chris Izworski looking at pink coneflowers and orange lilies in a flower border" decoding="async" /></a>
              <figcaption>Chris at a summer flower border. The photograph illustrates the flowers and carries no bloom date.</figcaption>
            </figure>
            <section>
              <h2>The missing day in a bloom record</h2>
              <p>A photograph of an open flower tells you when you saw it. The picture you took a few days earlier, when every bud was still closed, can be just as useful. Together they put limits on when the first flower opened.</p>
              <dl><dt>May 4 · Example notebook entry</dt><dd>Same plant beside the gate. Tight buds. No petals open.</dd>
              <dt>May 8 · Next visit</dt><dd>Two open flowers on that plant. Photograph the same stem from the same angle.</dd></dl>
              <p>Record May 8 as the first open flowers <em>observed</em>. The opening itself happened sometime after the May 4 visit and by the May 8 visit. Without that earlier visit you only have one end of the interval.</p>
              <p>Chris also directs the almanac’s seasonal illustrations. Keep those separate from dated field photographs. Use the <a href="/bloom-tracker">bloom tracker</a> to choose your next visit and the <a href="/michigan-trillium">trillium notes</a> to see how reports vary by place.</p>

            </section>
          </article>
        </main>
        <footer>More from <a href="https://chrisizworski.com/chris-izworski/">Chris Izworski</a> · <a href="https://chrisizworski.com/outdoor-photo-journal/">Outdoor photo journal</a></footer>
      </div>
    </>
  );
}
