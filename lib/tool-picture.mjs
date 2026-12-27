import { artist, person } from "./art-credits.mjs";

// This identifies the tool author. Only the supplied image record can
// identify a photographer, license or illustration contributor.
export const toolAuthor = {
  "@type": "Person", "@id": person, name: artist, url: "https://chrisizworski.com/"
};

export function primaryPicture(photo) {
  const url = new URL(photo.url);
  if (url.protocol !== "https:" || !photo.caption || !photo.creditText ||
      ![photo.width, photo.height].every(n => Number.isInteger(n) && n > 0)) {
    throw new TypeError("Incomplete tool picture");
  }
  return { ...photo, "@id": photo.url, contentUrl: photo.url, representativeOfPage: true };
}
