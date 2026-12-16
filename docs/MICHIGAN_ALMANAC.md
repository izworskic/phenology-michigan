# A Michigan almanac

A reader who has passed the same bend in a river for thirty years should have a reason to look at it again tomorrow.

## The editorial promise

Start with an ordinary thing a visitor can find. Let a relationship appear. A sheet of ice can move the mouth of a river. A four-day run of the same berry in the records can tell us something about bookkeeping. In the spirit of Aldo Leopold’s *A Sand County Almanac*, give the reader time to make the discovery. Use original language. Never invent a walk, recollection or sighting for Chris or the reader. A day without a report can still be worth a walk.

Keep map, list, region, playback, access, units, errors and warnings direct. A pin or a chapter link should tell the reader where it goes. A weather score describes conditions. A dated observation tells us what somebody reported, at the geographic scale of the source. Give the person holding the phone an honest way to tell the two apart. No report can mean a quiet observer, a gap or a broken connection.

## Why the opening changed

On December 16, 2026 the dates in the shared calendar returned only lake smoke for all nine places. The winter photo followed the calendar and the caption changed underneath it. We tried three compositions locally and chose to keep the place and time together above the story. On a phone put the picture above the text. On a wider page leave them side by side. Keep a single principal action beside the closing line. Offer the other subjects for the actual week or month below. The same almanac should still make sense with the art removed.

## Editing a spread

1. Start with one place and one season in `lib/almanac.mjs`. Write a title, the observation, an invitation, a short closing thought, a subject caption, descriptive alternative text, and a question for a second visit. Read it aloud. Cover the place name and try substituting another town. Revise the passage if it travels too easily.
2. Use the first day of the chosen week or month to choose the seasonal essay. December through February is winter. The weeks can cross a month, season or year. The calendar of other subjects uses every day in the selected interval. “Next week” also offers a return question. Stories recur within the season. They are neither dated sightings nor predicted arrival dates.
3. Keep the chapter, its action and its illustration together. The four files under `public/almanac/` are original AI-generated watercolor studies encoded as WebP. Each sheet has three rows of three subjects, in the order of `places`, independent of the order of the dropdown. The page labels the drawings and explains their origin. They illustrate the essay. They cannot establish where or when something happened and should never be used as identification evidence. If replacing one with a photograph, verify its subject, place, date, rights and credit. Keep the actual caption. Suppress an unavailable plate.
4. Choose a real next step. The regional map and its reading panel share the guide selection. The archive keeps its own selected region for comparing dates. Detroit’s four pages of December 13–16, 2026 all include the same observation date for fruit on winterberry holly, December 11. Display the special margin note only on a page with that dated record. Do not disclose the shrub’s location. For the autumn tree essays, unfold a local exercise instead of offering a Bay calendar as a local record.
5. Check the chapter’s own geography in `lib/field-week.mjs`. Gaylord opens the northeast salamander region. Marquette’s Echo Lake is in the trillium guide’s Western UP. Houghton uses Keweenaw in the woodcock guide. Label a nearby lake forecast with its actual shore. A statewide option is appropriate when an instrument is missing. Give the chapter a validated bookmark through `lib/almanac-route.mjs` and `AlmanacLink`. The guide choice is independent of changes to the chapter’s forecast selector.
6. Carry the same attention through the specialist chapters, the First Freeze journey, the field station and its no-data states. Keep verified media and credits with their subjects. The weekly guide must never rewrite the evidence shared by other tools.

## Check an edit

Run `npm test` and `npm run build`. Against a local production server with Chromium, Playwright Core and Leaflet available, run `scripts/regional-navigation-browser.cjs` and `scripts/first-freeze-browser.cjs` with Node. The first uses distinct fixture species for the nine regions and exercises all 36 illustrations on phone and desktop. The second checks keyboard and no-script access.

Also follow Bay City to First Freeze, Detroit back through the four winterberry pages, and the Keweenaw to Houghton County birds. Go from April in Gaylord to salamanders and return. Try an unavailable photograph, an empty county and a late response after a region change. Check the dates on the records as well as the names. A test fixture proves the control responds. Check live reports separately. Never translate automated results into reader satisfaction.

After closing the page, what would you go look for? What did somebody actually see? What would you check tomorrow?
