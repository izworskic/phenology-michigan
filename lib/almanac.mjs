// Original seasonal essays. These are invitations to look, never feed observations.
// Each seasonal sheet has nine numbered illustrations, independent of map order.
export const places = [
  "saginaw-bay",
  "detroit",
  "houghton",
  "kalamazoo",
  "grand-rapids",
  "lansing",
  "traverse-city",
  "gaylord",
  "marquette",
];
export const seasonNames = ["Winter", "Spring", "Summer", "Autumn"];
const entry = (title, illustration, paragraphs, closer, chapter, action) => ({
  title,
  illustration,
  paragraphs,
  closer,
  chapter,
  action,
});

const winter = [
  entry(
    "Where the Kawkawlin ends",
    "Open water between two low, ice-edged banks",
    [
      "A mapmaker has to decide where the Kawkawlin River ends and Saginaw Bay begins. December is allowed to change its mind.",
      "When the first skim of ice comes to the bay, look from shore. Does a tongue of open water carry the river a little farther out? If it does, draw its outline on the back of an envelope.",
    ],
    "Leave room for tomorrow.",
    "freeze",
    "Follow the first freeze on the bay",
  ),
  entry(
    "A short history of a berry",
    "Scarlet winterberries on a bare twig",
    [
      "Turn to December 13, 14, 15 and 16 in the 2026 Detroit and Ann Arbor records. There is the winterberry on all four pages. Read the date beside it. December 11, every time.",
      "Our almanac has gained three days. Our knowledge of the winterberry has gained none.",
    ],
    "Were the berries still there? That would take another visit.",
    "berry",
    "Find the winterberry in the archive",
  ),
  entry(
    "Where the duck went",
    "A goldeneye afloat in widening rings",
    [
      "When a goldeneye dives, the widening ring is a temptation. Keep an eye on the water well beyond it. How far from the ring does the duck come up?",
      "On the Keweenaw, a point of land across the water makes a good mark to measure by.",
    ],
    "There is a surprising amount of travel in a flock that appears to have spent the morning in one place.",
    "birds",
    "See Houghton County birds",
  ),
  entry(
    "The last red on the hill",
    "Two snowy heads of sumac",
    [
      "Along the edges of the old fields outside Kalamazoo, the sumac has two autumns. The first belongs to the leaves. The second stands up in red spires long after the leaves are down.",
      "Pick one spire you can see on your usual walk. How much of it will be left when the snow goes?",
    ],
    "A bird may have a shorter winter in mind.",
    "reports",
    "Read the southwest field notes",
  ),
  entry(
    "A green December",
    "Partridgeberry leaves and fruit among fallen oak leaves",
    [
      "In the woods of West Michigan it pays to be short. From the height of a walking man there may be a mile of brown leaves. From the height of a chipmunk there may be a good deal of green.",
      "Where a little snow has gone out, look for the paired leaves of partridgeberry.",
    ],
    "Let the rest of the leaves lie.",
    "reports",
    "Read the West Michigan notes",
  ),
  entry(
    "The length of a tree",
    "A long blue shadow crossing a snowy field",
    [
      "A tree beside a Lansing field grows two ways. The slow growth, upwards, takes a lifetime. The other goes halfway across the field on a bright winter afternoon.",
      "Take the length of its noon shadow in paces. Try again at the same hour next month.",
    ],
    "One of the two trees will have shrunk.",
    "reports",
    "See what Mid-Michigan recorded",
  ),
  entry(
    "Between the rows",
    "A line of tracks crossing a snowy orchard",
    [
      "The orchardist has laid out the country above Grand Traverse Bay in straight lines. A fresh snow gives the night shift a chance to submit a different plan.",
      "From the road, follow one set of tracks with your eyes. Where did the traveler abandon the row?",
    ],
    "A detour around an empty spot is worth a second look.",
    "reports",
    "Read the Grand Traverse notes",
  ),
  entry(
    "Where the snow waits",
    "Pine boughs holding fresh snow",
    [
      "In the pine country around Gaylord, some of a snowfall may take a day or two to reach the ground.",
      "After a storm, compare the snow beneath a low bough with the smooth sheet in a clearing. Listen, too. On a still day the tree may let go of a whole armful at once.",
    ],
    "It can snow under a pine in bright sunshine.",
    "reports",
    "Read the northern Lower Peninsula notes",
  ),
  entry(
    "The reach of a wave",
    "Spray over a red rock ledge on Lake Superior",
    [
      "On the Marquette shore, a wave has two ways of leaving its signature. The wet mark fades. In a hard freeze a rim of spray may still be written in ice the next morning.",
      "From well back on land, look for the highest white line on a distant ledge.",
    ],
    "Which wave put it there?",
    "lake-smoke",
    "Check the Marquette shore forecast",
  ),
];

const spring = [
  entry(
    "Last year’s cattail",
    "A red-winged blackbird calling from a dry cattail",
    [
      "A brown stalk left over from last summer can have an excellent spring. In the marshes of Saginaw Bay, watch for a redwing to take possession of the top.",
      "When he leaves it to sing two stems over, see how long the first perch stays vacant.",
    ],
    "There is some virtue in an untidy marsh.",
    "birds",
    "See Bay County birds",
  ),
  entry(
    "One branch ahead",
    "Apple buds and open blossoms on a single twig",
    [
      "An apple tree in an Ann Arbor yard has a sunny side and a shady side, each entitled to its own first day of spring.",
      "Mark the first open blossom in a sketch. Walk around the trunk before you put a date down for the whole tree.",
    ],
    "How far apart are the two springs?",
    "blooms",
    "Check the Michigan bloom reports",
  ),
  entry(
    "Winter by the square foot",
    "A maple sapling beside the last snow under cedars",
    [
      "In the Keweenaw a patch of old snow under a cedar can be small enough to step over and still have another week to live.",
      "Notice which edge retreats first. Then look for the nearest bud that has begun to loosen its scales.",
    ],
    "How close can two seasons get?",
    "reports",
    "Read the Keweenaw field notes",
  ),
  entry(
    "One voice in a pond",
    "A spring peeper at the edge of a pool",
    [
      "On a mild evening in the Kalamazoo country, listen until you can follow just one high whistle in a whole pondful of them.",
      "Hold that voice through three or four calls. When it drops out, how long does it take to find it again?",
    ],
    "A mile of chorus can come down to one small silence.",
    "frogs",
    "Hear a spring peeper",
  ),
  entry(
    "The flowers still folded",
    "An open white trillium and a bud in leaf litter",
    [
      "A person looking for the first trillium in the hardwoods above the Grand River is likely to see just what they came for.",
      "Having found the first open flower, it takes a little discipline to count the closed ones. Try it on one stretch of trail.",
    ],
    "That second count tells you when to come back.",
    "trillium",
    "Follow the trillium bloom",
  ),
  entry(
    "A table set for one",
    "A hummingbird visiting wild columbine",
    [
      "A Lansing gardener can hang a feeder in five minutes. A columbine has been getting ready for its guest since last year.",
      "Keep two dates this spring. When did the first red bell open? When did the first hummingbird look in?",
    ],
    "Which kept the other waiting?",
    "hummingbirds",
    "Follow the hummingbirds north",
  ),
  entry(
    "A hillside in installments",
    "An orchard in blossom above blue water",
    [
      "An orchard above Grand Traverse Bay is a steep calendar. Read it from the foot of the hill to the top.",
      "From a public overlook, see whether the white goes all the way up. A line of pink buds may tell you where to look again in a few days.",
    ],
    "The same drive is seldom the same drive twice.",
    "blooms",
    "Read the Michigan bloom guide",
  ),
  entry(
    "A rainy appointment",
    "A spotted salamander on wet leaves",
    [
      "By daylight a woodland pool near Gaylord can look as though it has had no callers. Much of its spring business is transacted in the rain, after dark.",
      "Mark the first mild wet night after the thaw. See how it compares with the first regional reports.",
    ],
    "Leave the crossing to the travelers.",
    "salamanders",
    "Check the spring rain and thaw",
  ),
  entry(
    "The ground note",
    "A woodcock in a clearing at dusk",
    [
      "A woodcock evening outside Marquette begins underfoot. Learn the little nasal peent before you go looking up.",
      "When the note stops, listen high over the clearing for the thin twitter of wings. Keep the old patch of grass in sight.",
    ],
    "Where will the next peent come from?",
    "woodcock",
    "Listen to the woodcock",
  ),
];

const summer = [
  entry(
    "The deed to a reed",
    "A dragonfly perched on a reed beside the bay",
    [
      "In a whole acre of reeds at Tobico Marsh, a dragonfly may have business with just one.",
      "From the boardwalk, watch the tip it leaves. Count the other perfectly serviceable perches it passes on the way back.",
    ],
    "How many trips before you can pick out its reed?",
    "reports",
    "Read the notes from Saginaw Bay",
  ),
  entry(
    "A small piece of darkness",
    "Firefly lights along a meadow at dusk",
    [
      "On a summer evening in southeast Michigan, stand where the light from a porch gives out and the long grass begins.",
      "Switch off the light if it is yours. Give your eyes a few minutes. Try to follow a single firefly across the dark.",
    ],
    "How much of the yard had the porch light taken away?",
    "fireflies",
    "Find an evening for fireflies",
  ),
  entry(
    "A lake in rings",
    "A loon on a sheltered lake among spruce trees",
    [
      "On a still inland lake in the Keweenaw, you can sometimes read a loon’s journey backwards. Find the bird, then the widening circles behind it.",
      "Watch from a distance. A second ring may open in an altogether unexpected quarter.",
    ],
    "The blank stretch between the two is worth imagining.",
    "birds",
    "See Houghton County birds",
  ),
  entry(
    "The loose string",
    "A green frog among lily pads",
    [
      "Somewhere along the lily pads of a southwest Michigan pond, somebody has been plucking a loose banjo string.",
      "Learn the green frog’s one emphatic note. Listen for an answer from the other end of the pond.",
    ],
    "If they trade places in the dark, could you tell?",
    "frogs",
    "Hear the green frog",
  ),
  entry(
    "An hour on the milkweed",
    "A monarch at a cluster of milkweed flowers",
    [
      "A monarch gives a patch of milkweed along the Grand River a fine advertisement. Stay after the butterfly goes.",
      "Keep a tally of the smaller visitors to one flower head. How many would you have missed by following the orange wings?",
    ],
    "A milkweed is a busy place to stand still.",
    "reports",
    "Read West Michigan’s field notes",
  ),
  entry(
    "The robin’s workday",
    "A robin drawing a worm from the grass",
    [
      "The robin in a Lansing yard has a curious way of measuring a lawn. A rush of three or four steps, a dead stop, another rush.",
      "Watch the edge of the shade after a shower. Where does the bird spend the larger part of its morning?",
    ],
    "Try the same lawn when it dries.",
    "birds",
    "See Ingham County birds",
  ),
  entry(
    "A second cherry crop",
    "Ripe cherries on a sunlit branch",
    [
      "The cherries around Traverse City have more than one set of customers. Watch a fruit tree from a public path for ten quiet minutes.",
      "Keep a list of the birds that land. Then make a shorter list of the ones you actually see take fruit.",
    ],
    "An excellent perch can be mistaken for a meal.",
    "birds",
    "See Grand Traverse County birds",
  ),
  entry(
    "The next red flower",
    "A hummingbird hovering over bee balm",
    [
      "When the bee balm opens in a northern garden, try drawing the route of one hummingbird among the flower heads.",
      "Put a pencil dot where it stops. On its next round, watch for the flower it passed over the first time.",
    ],
    "Does it keep a better map of the garden than you do?",
    "birds",
    "See Otsego County birds",
  ),
  entry(
    "The quiet side of a stone",
    "A shaded stream flowing around a pink boulder",
    [
      "In a little stream bound for Superior, a stone no bigger than a loaf of bread can make a very large difference to a fallen leaf.",
      "From the bank, watch two leaves pass opposite sides of the stone. Which one is still there when the other goes around the bend?",
    ],
    "A stream has its small back roads.",
    "reports",
    "Read the Marquette notes",
  ),
];

const autumn = [
  entry(
    "The last turn",
    "Mallards descending into a golden marsh",
    [
      "A flock crossing Saginaw Bay is easily counted against the sky. Try keeping the count when the birds turn into the marsh.",
      "From a public overlook, mark the opening where they came down. How many can you find a minute later?",
    ],
    "The reeds can put away a remarkable number of ducks.",
    "birds",
    "See Bay County birds",
  ),
  entry(
    "One maple, two dates",
    "A street maple with a green crown turning red on one side",
    [
      "A city maple on the walk to school can keep a better record of autumn than a whole hillside glimpsed through a windshield.",
      "In Detroit or Ann Arbor, choose one you pass every day. Which branch turns first? Which one hangs on until the last wind?",
    ],
    "Give them both a date.",
    "leaf-change",
    "Keep a maple calendar",
  ),
  entry(
    "A hillside in green",
    "Autumn hardwoods and conifers on a Lake Superior ridge",
    [
      "The most useful color on a Keweenaw hillside may be green. Pick out the dark spires among the maples and remember the shape of the group.",
      "Come back after the leaves fall. See how much of the ridge you can still recognize.",
    ],
    "A good landmark lasts past the color.",
    "leaf-change",
    "Sketch the ridge in two visits",
  ),
  entry(
    "The field after harvest",
    "Two sandhill cranes among cut corn stalks",
    [
      "A harvested field in southwest Michigan looks finished. A pair of cranes, pacing deliberately down the stubble, may come to another conclusion.",
      "Watch from a distance. How many steps do they take between stops? Which bird lifts its head first?",
    ],
    "There is still a living to be made here.",
    "birds",
    "See Kalamazoo County birds",
  ),
  entry(
    "The first passenger",
    "A milkweed pod opening to release its seeds",
    [
      "On a dry West Michigan afternoon a milkweed pod may stand wide open and send nobody anywhere.",
      "Wait for the first tuft of silk to get clear. See how much wind it takes to cross a path, and how little grass it takes to stop the journey.",
    ],
    "Leave the next departure to the weather.",
    "reports",
    "See West Michigan field notes",
  ),
  entry(
    "Ten minutes of sunshine",
    "Frosted grass beside sunlit drops of dew",
    [
      "Two patches of grass, a step apart. One has had ten minutes of sunshine. The other is still keeping last night.",
      "On a clear morning in Mid-Michigan, follow the edge of the shed’s shadow across the lawn. Time the last white blade.",
    ],
    "What hour would you put down for the end of the frost?",
    "frost",
    "Check the next three mornings",
  ),
  entry(
    "The apple left behind",
    "A red apple among yellowing leaves",
    [
      "When the picking is over in the Grand Traverse country, look for a single apple high in a tree.",
      "Remember its place against a fork in the branch. The next time you pass, look for that apple before you look at the rest of the tree.",
    ],
    "There are several ways to finish a harvest.",
    "reports",
    "Read the Grand Traverse notes",
  ),
  entry(
    "A tree changes company",
    "A golden tamarack standing among green conifers",
    [
      "All summer a tamarack in the wet country around Gaylord can keep company with the evergreens without attracting much attention.",
      "Watch for the first gold among the dark spires. Find the same tree again when the needles are down.",
    ],
    "Where will you look for it next summer?",
    "leaf-change",
    "Follow one tamarack",
  ),
  entry(
    "Which side faces Superior?",
    "A yellow birch crown above a rocky shoreline",
    [
      "Take a good look at a birch on the Marquette shore before the next wind. Try to remember which half of the crown holds the most yellow.",
      "After the wind, look again. Can you tell from the remaining leaves which way the lake lies?",
    ],
    "Give a sheltered tree the same examination.",
    "leaf-change",
    "Compare the two birches",
  ),
];

// A question for a return visit, in the same order as the illustrations.
const secondLook = [
  [
    "Bring the sketch back to shore. Which bank would you draw differently today?",
    "If you know a winterberry, count the fruit on one twig. What would it take to know who took the missing berries?",
    "Forget the flock for a minute. How long is one goldeneye in sight, and how long out of it?",
    "Which side of the sumac head has been picked clean first?",
    "Try finding that green patch from the other end of the trail. What gives it away?",
    "Put a stick’s shadow beside the tree’s. Which makes the handier clock?",
    "After the next snow, does the new line of tracks turn at the same tree?",
    "Where did the first opening appear in the snow on the bough?",
    "Look again from shore. Can you still trace the old white line after a day of calm?",
  ],
  [
    "Did a new green shoot inherit the redwing’s singing post?",
    "Which side of the apple tree lets go of its petals first?",
    "When the snow goes, how long can you pick out the spot by its darker earth?",
    "Try the same pond an hour earlier. Can you pick out the first whistle?",
    "Count the folded buds in that same patch. Have the open flowers caught up?",
    "Which bells get a second visit before noon?",
    "Try the same overlook. Where was the first bare stretch among the blossoms?",
    "Compare two warm evenings. Which one left rain in the old leaves?",
    "Listen at the same hour by the clock. Is it the same hour by the light?",
  ],
  [
    "When the wind changes, is the old reed still a good lookout?",
    "How far down the block can you follow that light with the porch lamp off?",
    "Keep the opposite pines in view. Where does the loon surface against them?",
    "Listen from the same bank. Is the far end of the pond still answering?",
    "Return to the same flower head an hour earlier. Whose shift is it?",
    "How far does the robin walk between stops after a rain?",
    "Watch the bill as the bird leaves the cherry tree. What, if anything, goes with it?",
    "Which flower gets passed over on the second circuit?",
    "After a rain, can you find the eddy again from the bank?",
  ],
  [
    "When the wind shifts, do the ducks make their last turn over the same opening?",
    "Leave a little drawing of the crown in the margin. Shade the part that still holds leaves, then date the drawing and try again from the same spot.",
    "Sketch the skyline in green alone. After a wind, see which parts of the ridge you left out. Give the second drawing its own date.",
    "Are the cranes working the same rows this time?",
    "Which seeds have gone farther, the ones in the open or the ones along the fence?",
    "Which board of the shed does the last strip of frost point to this morning?",
    "Has the apple gone, or have the leaves gone and brought a second one into view?",
    "Draw three trees side by side. Mark the day you can first pick out the tamarack by color, then the day you can pick it out by the sky between its twigs.",
    "Draw a line down the crown of each birch. Date your sketch, mark the lake side and shade the half with more leaves. Return after the next wind.",
  ],
];

const chapters = [winter, spring, summer, autumn];
const captions = [
  [
    "A river mouth",
    "Winterberry",
    "Common goldeneye",
    "Sumac",
    "Partridgeberry",
    "A winter shadow",
    "Orchard tracks",
    "Pine boughs",
    "Spray and ice",
  ],
  [
    "Red-winged blackbird",
    "Apple blossom",
    "Spring thaw",
    "Spring peeper",
    "Trillium",
    "Wild columbine",
    "Cherry blossom",
    "Spotted salamander",
    "American woodcock",
  ],
  [
    "Dragonfly",
    "A meadow at dusk",
    "Common loon",
    "Green frog",
    "Monarch on milkweed",
    "American robin",
    "Cherries",
    "Bee balm",
    "A woodland stream",
  ],
  [
    "Mallards",
    "Street maple",
    "Autumn ridges",
    "Sandhill cranes",
    "Milkweed",
    "Grass at dawn",
    "Apples",
    "Tamarack",
    "Birch by the lake",
  ],
];
export function essayFor(id, month) {
  const slot = places.indexOf(id);
  if (slot < 0 || !Number.isInteger(month) || month < 1 || month > 12)
    return null;
  const season = Math.floor((month % 12) / 3);
  const essay = chapters[season][slot];
  const result = {
    ...essay,
    slot,
    caption: captions[season][slot],
    revisit: secondLook[season][slot],
    season: seasonNames[season],
  };
  if (season === 0 && month !== 12 && slot === 0) {
    result.paragraphs = [
      "On the map the Kawkawlin comes to an end at Saginaw Bay. On a winter morning the line can take a little more finding.",
      "Look from shore for the dark run of water between two shelves of ice. Sketch the shape of it. How much of yesterday’s drawing would have to be rubbed out?",
    ];
  }
  if (season === 0 && month !== 12 && slot === 4)
    result.title = "A little green underfoot";
  return result;
}
