// The API paints the illustration. The writing and prompts live with the
// almanac, so no second model call can invent a sighting or a first-person visit.
const winter = [12, 1, 2];
const seasons = [winter, [3, 4, 5], [6, 7, 8], [9, 10, 11]];
const editions = {
  "wild-turkey": {
    months: winter,
    scene:
      "One hen wild turkey in side view stepping from a fresh dusting of snow onto dry oak leaves beneath a low pine bough. Natural small grayish head, bronze-brown barred feathers, closed tail trailing behind, two anatomically correct legs. Tracks stop at the edge of bare leaves.",
    title: "Where the tracks end",
    paragraphs: [
      "A turkey can disappear under a pine without the least assistance from its wings.",
      "After a light snow, follow a line of tracks with your eye. Where the snow gives out, try reading the oak leaves. Which ones have been turned damp side up?",
    ],
    closer: "Perhaps the trail goes on in brown.",
    revisit:
      "After the next snowfall, look under the same pine. How far into the old blank space can you read today?",
  },
  "white-breasted-nuthatch": {
    scene:
      "A white-breasted nuthatch, head down on the furrowed trunk of a deciduous tree, testing a crevice with its bill. Show the pale cheek, black crown and blue-gray back.",
    title: "Down the up staircase",
    paragraphs: [
      "A woodpecker can go a long way up an oak and leave a good breakfast behind.",
      "Watch a nuthatch come down. From above, the lower lip of a crack in the bark makes a useful little shelf. How many of those shelves could you see from below?",
    ],
    closer: "An oak is worth reading both ways.",
    revisit: "Which strip of bark does the next bird examine twice?",
  },
  "dark-eyed-junco": {
    months: winter,
    scene:
      "One slate-colored dark-eyed junco with pale pink bill and white belly, foraging in light snow below the spent seed heads of goldenrod.",
    title: "Below the goldenrod",
    paragraphs: [
      "There are two ways of finding out what the goldenrod has left to offer in winter. Shake a dry head over your mitten, or watch a junco beneath it.",
      "The mitten will tell you in a moment. The junco is likely to have further business with the next stalk.",
    ],
    closer: "Which stalk would you choose?",
    revisit:
      "After a wind, look on the downwind side of the same patch for seeds on the snow.",
  },
  "long-tailed-duck": {
    months: winter,
    scene:
      "A single male long-tailed duck in winter plumage on open Great Lakes water, low waterline, pale head, dusky cheek patch, dark breast, two fine long central tail feathers.",
    title: "A little arithmetic on the lake",
    paragraphs: [
      "Count the ducks from a place on shore where the waves will let you see them. Put the number down. Wait half a minute and count again.",
      "A long-tailed duck makes a poor subject for arithmetic. There is a considerable piece of its day that has to be counted underwater.",
    ],
    closer: "How many heads come up between two waves?",
    revisit:
      "Keep one bird in sight as long as you can. How much of a minute does it spend below the surface?",
  },
  "black-capped-chickadee": {
    scene:
      "One black-capped chickadee with white cheeks and a black bib, holding a single seed against a fine branch with its feet, in a northern Michigan wood.",
    title: "A table for one seed",
    paragraphs: [
      "The chickadee that leaves with one seed seems in a hurry. The same bird, once settled on a twig, can take a great deal of trouble over its lunch.",
      "Watch its feet. Does it choose the same little workbench a second time?",
    ],
    closer: "A feeder tells only half the story.",
    revisit: "Try looking for the empty hulls underneath an often-used twig.",
  },
};
export function seasonMonths(day) {
  return seasons[Math.floor((Number(day.slice(5, 7)) % 12) / 3)];
}
export function special(r, today) {
  const entry = Object.hasOwn(editions, r.id) ? editions[r.id] : null;
  return entry &&
    r.phase === "county-birds" &&
    (!entry.months || entry.months.includes(Number(today.slice(5, 7))))
    ? entry
    : null;
}
const questions = {
  "county-birds": [
    "Where did the bird go when you looked away?",
    "Choose a landmark beside the bird and lower the glasses. See how much of the landscape you need to remember to find it again.",
    "What did you notice the second time that you missed the first?",
  ],
  "bird-calls": [
    "How much country can one voice occupy?",
    "Listen for the first call and mark its direction. Stay long enough to hear whether an answer comes from another quarter.",
    "Which voice starts up first tomorrow?",
  ],
  flowering: [
    "How many flowers are still folded?",
    "Choose a patch small enough to count from the path. Save a line in the notebook for the buds beside the open flowers.",
    "How many of those buds have opened since the last visit?",
  ],
  fruiting: [
    "Who gets the last fruit?",
    "Choose a stem you can recognize again. Count the fruit from where you stand and make a little drawing of the fork in the stem.",
    "How much fruit is there on the same stem now?",
  ],
  "leaf-buds": [
    "Where will spring begin on this tree?",
    "Find a low branch with one end turned to the sun. Draw the bud at the tip and the nearest one below it, leaving room for tomorrow’s drawing.",
    "Which of the two has given up a scale?",
  ],
  "leaf-color": [
    "Where did the first color take hold?",
    "Pick a branch that reaches into the sun. Find its partner in the shade and give each a line in the notebook.",
    "Has the shady branch caught up?",
  ],
  "leaf-fall": [
    "How much sky has come through since yesterday?",
    "Stand where two branches frame a little patch of sky. Sketch the light between the leaves.",
    "Which opening grew the most since your last sketch?",
  ],
  "adult-insects": [
    "Where would you look for the next one?",
    "When the insect moves on, stay with the patch it left. Take a minute to see what else finds a use for the same few inches.",
    "At another hour, who has the use of the patch?",
  ],
};
// For a newly encountered subject the drawing stays with its own dated
// report. Keep the full local opening until there is a bespoke essay for it.
export function noteFor(r, today) {
  const months = seasonMonths(today);
  const alt = "Watercolor study of " + r.subject + " in Michigan.";
  const entry = special(r, today);
  if (entry) {
    const { scene, ...note } = entry;
    return { months, alt, ...note };
  }
  const [title, paragraph, revisit] = questions[r.phase];
  return { months, alt, title, paragraphs: [paragraph], revisit };
}
