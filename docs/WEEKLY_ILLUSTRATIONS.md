# A drawing for the Michigan almanac

A reader who saw last week's chickadee should be able to find the county, date and report behind it. The watercolor is an interpretation. Only the report is evidence. The library keeps a drawing even when the bird has left the page.

## Editorial rules

- Use recent dated eBird, iNaturalist or USA-NPN evidence from the guide. The seven-day window includes today in Michigan. Skip pending notable birds, stale county samples, wrong regions and future records. Use the actual phase of a plant, insect or bird call.
- Give places without a recent illustration a turn. Prefer a subject with its own essay. Exclude the original seasonal subjects and the permanent collection by normalized name. Check alternate common names during review.
- Show a drawing only for the matching region, season and fresh report. A full essay may open the guide. A shorter exercise is offered beside the usual essay. The reader can switch back, and planning months keep their regular illustrations. If an image fails, the seasonal page stays readable.
- Check the bird's bill, legs, markings, habitat and scale. Compare the plate to its prose and write descriptive alt text. Use one small relationship a reader can look for outdoors. Avoid inventing a field visit or implying that a drawing depicts the reported individual.
- The library stores only the subject, region, phase, allowable months, source, dates, image model and writing. The image prompt uses species, coarse geography, month, phase and art direction. Leave coordinates, observer details, free-text reports and private locations out of the prompt and repository.

## Operation

The **Weekly almanac illustration** workflow runs on Mondays at 18:27 UTC. A manual dispatch on main uses the same rules. The read-only job tests pull requests without using an API secret. The generation job requires this repository's main branch and the repository Actions secret `ALMANAC_OPENAI_API_KEY`. Only the image step receives the key. The public site serves checked-in WebP files. Page visits, region changes and Vercel builds never invoke the image model.

There is at most one scheduled Images API attempt per Michigan Monday–Sunday week across the whole state. A successful addition that week, no eligible new subject or a pending illustration pull request skips the call. A lightweight Git tag named `almanac-request-<week>` reserves an attempt before the paid request. Keep the tag after an error or timeout. Rerunning the job cannot repeat that week's charge. A missed week is acceptable. No automatic retries or backfill.

The worker requests one landscape image and discards input metadata and inserts the approved IPTC/XMP credit while encoding a 3:2 WebP under 512 KiB. The illustration and library change are saved together as a workflow artifact for 30 days. The job pushes only to `illustrations/week-<week>` and requests editorial review. If repository policy blocks automatic pull requests, open the comparison link in the run summary. If the push fails, recover both files from the artifact. No automatic merge. Check the preview, run browser and data checks, and obtain owner approval before publishing.

## Checks without paid calls

- `npm run illustrations:plan` reads public reports and prints the selection decision without drawing.
- `node scripts/weekly-illustrations.mjs check` checks the library against the actual WebP files.
- `node scripts/check-field-illustrations.mjs` uses fixtures, including mock API errors and a local encode when ImageMagick is available. It requires no network key.
- `npm test` and `npm run build` cover the wider site. The First Freeze browser workflow exercises the dated illustration, list, region change, blocked image and 36 seasonal pages at phone and desktop widths.

Use the scheduled workflow as the sole production writer. Local runs of the paid command have a checkout-local reservation only. They cannot see a reservation in another checkout. Never put the API key in a prompt, commit, client variable, action input or Vercel setting.

## Publication credits and archive

Chris Izworski directs the AI-generated almanac series. Keep its visible art direction, AI disclosure, canonical contributor ID, IPTC Digital Source Type and credit in agreement. The art interprets the notes. It is never evidence for a dated record or an on-site photograph. Do not apply these defaults to photographs, third-party art, or other series. If direction or generation changes, separate the credit before accepting the new work.

- Keep one stable, subject-specific WebP per new field drawing. Describe the scene in alt text. Keep names and production details in the credit. Select a public title free of prompts, personal details and sensitive location data.
- The checked library feeds the archive at /illustrations and its image sitemap even after a sighting expires. Preserve the local missing-image fallback on the live page. The validator reconstructs the exact allowed XMP and rejects extra data. The 512 KiB budget includes metadata.
- The four seasonal sheets retain their original compressed pixels. Use scripts/credit-webp.mjs on a newly approved plain VP8 sheet with sheetTitle, then run node scripts/extract-plates.mjs with ImageMagick to cut the 3×3 layouts only when replacing a sheet. Inspect every crop. Keep old published URLs when editing text.
- Run node scripts/check-field-illustrations.mjs, node scripts/check-field-week.mjs and the regional browser suite on a production build. Verify the canonical link, all image URLs, keyboard access, mobile width and no-JS captions. Review the real image and series direction on each publication PR.
