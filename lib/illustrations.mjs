import { essayFor, places, seasonNames } from "./almanac.mjs";
import { months, regions } from "./field-week.mjs";
import { subjectKey } from "./field-illustrations.mjs";
import library from "../data/field-illustrations/library.json" with { type: "json" };
import { artist, credit, gallery, person, site } from "./art-credits.mjs";

const area = id => regions.find(r => r.id === id).name;
export const sheetTitle = season => "Michigan almanac · " + season + " · Nine regional studies";
export const seasons = seasonNames.map((season, i) => {
  const month = [12, 4, 7, 10][i];
  return {
    season,
    entries: places.map(region => {
      const { slot, caption, illustration, title } = essayFor(region, month);
      const id = [region, season.toLowerCase(), subjectKey(caption)].join("-");
      return { id, slot, label: area(region), title, subject: caption, alt: illustration,
        src: "/almanac/plates/" + id + ".webp", width: 512, height: 340,
        href: "/?region=" + region + "&period=" + months[month-1] + "#field-week" };
    })
  };
});
export const field = library.map(({ subject, title, alt, region, closer, origin }) => {
  const id = subjectKey(subject);
  return { id, subject, label: area(region), title, alt, closer, added: origin.added,
    src: "/almanac/field/" + id + ".webp", href: "/?region=" + region + "#field-week" };
});
export const works = [...field, ...seasons.flatMap(s => s.entries)];
export const structured = { "@context": "https://schema.org", "@graph": [
  { "@type": "Person", "@id": person, name: artist, url: "https://chrisizworski.com/" },
  { "@type": "ImageGallery", "@id": gallery + "#collection", url: gallery,
    name: "Michigan in four seasons", contributor: { "@id": person },
    primaryImageOfPage: { "@id": site + field.at(-1).src },
    image: works.map(w => ({
      width: w.width || 1536, height: w.height || 1024,
      "@type": "ImageObject", "@id": site + w.src, contentUrl: site + w.src,
      url: gallery + "#" + w.id, name: w.subject, caption: w.alt, creditText: credit,
      contributor: { "@id": person }, encodingFormat: "image/webp"
    }))
  }
]};
export const imageMap = '<url><loc>' + gallery + '</loc><lastmod>' +
  ["2026-12-22", ...field.map(w => w.added)].sort().at(-1) + '</lastmod>' +
  works.map(w => '<image:image><image:loc>' + site + w.src + '</image:loc></image:image>').join("") + '</url>';
