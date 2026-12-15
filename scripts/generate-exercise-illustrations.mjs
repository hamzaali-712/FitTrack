import { mkdir, writeFile } from "node:fs/promises";
import { exerciseSeed } from "../server/src/catalog/exerciseSeed.js";
import { motionPoses } from "./exercise-motion-poses.mjs";

const output = new URL("../client/public/assets/exercise-illustrations/", import.meta.url);
const motionOutput = new URL("../client/public/assets/exercise-motion/", import.meta.url);
const dataDir = new URL("../client/src/data/", import.meta.url);

const path = (style, points) => points ? `<path class="${style}" d="${points}"/>` : "";
const dumbbell = (x, y, angle = 0) => (
  `<path class="weight" transform="translate(${x} ${y}) rotate(${angle})" d="M-9 0H9 M-8-4v8 M8-4v8"/>`
);
const bar = (x1, x2, y) => (
  `<path class="weight" d="M${x1} ${y}H${x2} M${x1 + 5} ${y - 8}v16 M${x2 - 5} ${y - 8}v16"/>`
);
const wheel = (x, y, radius) => `<circle class="machine" cx="${x}" cy="${y}" r="${radius}"/>`;
const xmlText = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const standing = {
  head: [120, 40],
  body: "M120 53V88",
  farLeg: "M116 86l-9 22-1 21h8",
  nearLeg: "M124 86l9 22 1 21h8",
};

const illustrations = {
  "barbell-bench-press": {
    alt: "Figure lying on a flat bench with a barbell held above the chest.",
    head: [166, 88], body: "M117 94Q139 86 153 90",
    farLeg: "M118 93L93 99l-6 30H75", nearLeg: "M118 94L105 103l-3 26H90",
    farArm: "M147 88l-16-16 4-25", nearArm: "M151 89l4-19V47",
    equipment: "M95 101H172 M114 101v28m47-28v28 M184 129V39h-13",
    weights: bar(117, 174, 47),
  },
  "incline-dumbbell-press": {
    alt: "Figure on an angled bench holding a dumbbell in each hand.",
    head: [151, 55], body: "M112 95l30-30",
    farLeg: "M111 95l-24 7-1 27H74", nearLeg: "M113 96l-9 10-6 23H87",
    farArm: "M138 67l-20-8 2-19", nearArm: "M144 68l12-10 5-19",
    equipment: "M96 101h27l33-33 M118 102v27m24-46 18 46",
    weights: dumbbell(120, 39, -15) + dumbbell(161, 38, 12),
  },
  // The eight adapted entries carry over the pose of the named FitTrack
  // exercise study, with static framing and equipment or contact cues.
  "push-up": {
    // push-up.svg, opening pose
    alt: "Side view of a figure supported on straight arms and toes.",
    head: [170, 82], body: "M100 91l54-8",
    farLeg: "M96 91l-31 12-30 14-3 11", nearLeg: "M104 92l-31 14-30 14-3 9",
    farArm: "M145 84l-4 21-7 24h8", nearArm: "M157 84l7 22 3 23h10",
  },
  "chest-press-machine": {
    alt: "Seated figure pushing the handles of an upright chest press machine.",
    head: [115, 45], body: "M109 97l5-38",
    farLeg: "M107 97l30 3 6 29h10", nearLeg: "M111 97l35 3 6 29h12",
    farArm: "M113 62l20 10 30-6", nearArm: "M115 64l24-1 33-1",
    equipment: "M89 129V42h19 M98 60v40h33 M112 100v29 M162 129h31V48l-21 14m-9-3v14",
  },
  "lat-pulldown": {
    alt: "Seated figure holding a wide bar suspended from a cable overhead.",
    head: [120, 61], body: "M119 100V74",
    farLeg: "M115 100l-20 9v20h-8", nearLeg: "M123 100l20 9v20h9",
    farArm: "M115 75l-17-13-6-16", nearArm: "M125 75l17-13 6-16",
    equipment: "M158 130h23V20h-61v24 M97 105h47m-25 0v25",
    weights: path("weight", "M84 51l10-7h52l10 7"),
  },
  "pull-up": {
    alt: "Figure hanging below a fixed pull-up bar with elbows bent.",
    head: [120, 43], body: "M120 55v36",
    farLeg: "M116 89l-8 24 11 10", nearLeg: "M124 89l8 24-11 13",
    farArm: "M114 56l-21 2V29", nearArm: "M126 56l21 2V29",
    equipment: "M61 129V29h118v100", weights: path("weight", "M80 29h80"),
  },
  "seated-cable-row": {
    alt: "Figure seated at a low cable pulley, drawing the handle toward the torso.",
    head: [83, 56], body: "M82 105V70",
    farLeg: "M78 105l30-8 39 16", nearLeg: "M86 105l29-6 39 17",
    farArm: "M84 70l-10 24 31-8", nearArm: "M89 72l-10 25 34-10",
    equipment: "M62 114h97m-84 0v17m72-1h44V48h-16v82 M144 121l14-16 M111 87l64 26",
    weights: path("weight", "M106 82l9 10"),
  },
  "one-arm-dumbbell-row": {
    alt: "Figure supported by a bench with one hand and knee while holding a dumbbell in the other hand.",
    head: [161, 50], body: "M91 75l55-17",
    farLeg: "M93 76l19 24H87", nearLeg: "M89 76l-15 28-8 25H53",
    farArm: "M147 60l12 19 5 21", nearArm: "M140 61l-19 23 11 15",
    equipment: "M83 106h91m-72 0v24m55-24v24", weights: dumbbell(132, 102),
  },
  "overhead-press": {
    // overhead-press.svg, raised pose
    ...standing,
    alt: "Standing figure holding a barbell overhead.",
    farArm: "M114 55l-6-15-4-15", nearArm: "M126 55l6-15 4-15",
    weights: bar(84, 156, 25),
  },
  "lateral-raise": {
    // lateral-raise.svg, raised pose
    ...standing,
    alt: "Standing figure holding a pair of dumbbells out to the sides.",
    farArm: "M114 55L91 56 73 54", nearArm: "M126 55l23 1 18-2",
    weights: dumbbell(73, 54, 90) + dumbbell(167, 54, 90),
  },
  "rear-delt-fly": {
    alt: "Forward-leaning figure holding two dumbbells out to the sides.",
    head: [132, 54], body: "M116 89l9-23",
    farLeg: "M112 87l-8 19-4 23h12", nearLeg: "M120 88l17 17 3 24h11",
    farArm: "M121 67L97 70 77 62", nearArm: "M129 68l24 6 17-6",
    weights: dumbbell(77, 62, 75) + dumbbell(170, 68, 75),
  },
  "face-pull": {
    alt: "Standing figure drawing the ends of a cable rope toward the face.",
    head: [102, 49], body: "M100 91l2-28",
    farLeg: "M98 90l-16 18-7 21h-8", nearLeg: "M104 91l10 18 4 20h11",
    farArm: "M98 63l-9-11 13-8", nearArm: "M107 64l18-2-1-15",
    equipment: "M173 130h17V35h-17v95 M135 50l38 2",
    weights: path("weight", "M103 44l32 6-11-3"),
  },
  "barbell-curl": {
    ...standing,
    alt: "Standing figure holding one barbell in front with bent elbows.",
    farArm: "M114 55l-16 26 2-18", nearArm: "M126 55l16 26-2-18",
    weights: bar(86, 154, 63),
  },
  "dumbbell-curl": {
    // bicep-curl.svg, curled pose, with one arm lowered for the still.
    ...standing,
    alt: "Standing figure with one dumbbell curled across the front and one held low.",
    farArm: "M115 55l-10 16 3 29", nearArm: "M125 55l12 17-7-18",
    weights: dumbbell(108, 101) + dumbbell(132, 54),
  },
  "hammer-curl": {
    // hammer-curl.svg, curled pose
    ...standing,
    alt: "Standing figure with both dumbbells upright in a neutral grip.",
    farArm: "M112 55l-14 22 3-19", nearArm: "M128 55l14 22-3-19",
    weights: dumbbell(101, 57, 90) + dumbbell(139, 57, 90),
  },
  "preacher-curl": {
    alt: "Seated figure curling a bar with upper arms supported on an angled pad.",
    head: [95, 49], body: "M88 99l7-37",
    farLeg: "M84 99l24 6 4 24h9", nearLeg: "M91 99l32 6 5 24h11",
    farArm: "M92 63l31 24 7-24", nearArm: "M100 62l29 27 16-23",
    equipment: "M78 106h22m-10 0v24 M109 73l30 23m-7-5 13 39",
    weights: bar(122, 155, 63),
  },
  "cable-triceps-pushdown": {
    alt: "Standing figure holding a cable attachment low in front of a pulley tower.",
    head: [103, 44], body: "M100 90l3-32",
    farLeg: "M97 89l-8 19-5 21h10", nearLeg: "M104 89l10 19v21h12",
    farArm: "M100 58l4 19 16 17", nearArm: "M108 58l3 21 16 18",
    equipment: "M157 130h24V28h-24v102 M157 34L123 94",
    weights: path("weight", "M116 94l14 4"),
  },
  "overhead-triceps-extension": {
    // overhead-tricep-extension.svg, bent-elbow pose
    ...standing,
    alt: "Standing figure holding a single dumbbell with both hands behind the head.",
    head: [115, 44],
    farArm: "M117 57l1-24 14 9", nearArm: "M123 56l4-25 7 11",
    weights: dumbbell(135, 44, 90),
  },
  "skull-crusher": {
    alt: "Figure on a flat bench with elbows bent and a bar above the head.",
    head: [157, 88], body: "M104 95l39-6",
    farLeg: "M103 95L84 106l-3 23H70", nearLeg: "M109 95l-8 12-6 22H83",
    farArm: "M137 88l-9-29 22-4", nearArm: "M144 89l-7-28 25-7",
    equipment: "M85 103h81m-68 0v26m55-26v26",
    weights: bar(141, 173, 54),
  },
  "close-grip-push-up": {
    alt: "Figure supported on toes and closely spaced hands under the chest.",
    head: [171, 87], body: "M105 94l50-5",
    farLeg: "M101 94l-31 11-31 14-1 9", nearLeg: "M109 95l-31 13-29 13-1 8",
    farArm: "M148 89l-6 17 10 23h4", nearArm: "M156 89l-6 19 11 21h5",
  },
  "squat": {
    // squat.svg, lowered pose
    alt: "Figure in a squat with a barbell across the upper back.",
    head: [120, 48], body: "M118 98l2-38",
    farLeg: "M115 96l-17 15 2 18h11", nearLeg: "M123 96l19 15-1 18h11",
    farArm: "M114 62l-19 9-4-10", nearArm: "M126 62l19 9 4-10",
    weights: bar(76, 164, 61),
  },
  "leg-press": {
    alt: "Figure in a reclined leg press machine with feet against an angled platform.",
    head: [75, 79], body: "M115 108L84 88",
    farLeg: "M112 106l13-30 34 4", nearLeg: "M118 108l17-24 32 4",
    farArm: "M89 92l5 17 20 7", nearArm: "M93 94l12 19 20 3",
    equipment: "M67 88l41 27h25m-53-18-6 33h107 M132 129l46-67 M154 73l21 19 M178 62l13 11",
  },
  "romanian-deadlift": {
    // romanian-deadlift.svg, hinged pose
    alt: "Figure hinged forward at the hips with a barbell held below the torso.",
    head: [144, 48], body: "M111 91l28-31",
    farLeg: "M107 90l-7 20 1 19h10", nearLeg: "M115 90l8 20 1 19h11",
    farArm: "M135 62l-1 14-6 18", nearArm: "M143 62l6 14 7 18",
    weights: bar(115, 169, 94),
  },
  "walking-lunge": {
    alt: "Side view of a figure in a long forward step with both knees bent.",
    head: [126, 45], body: "M119 88l5-30",
    farLeg: "M115 87l-21 29-26-2-6 15", nearLeg: "M124 89l33 6-3 34h13",
    farArm: "M120 59l-13 16-9 10", nearArm: "M128 59l7 17 4 12",
  },
  "plank": {
    alt: "Side view of a figure holding a plank on forearms and toes.",
    head: [176, 89], body: "M104 97l55-7",
    farLeg: "M100 97l-31 12-34 11-2 8", nearLeg: "M107 99l-31 13-32 10-2 7",
    farArm: "M153 91l-6 36h30", nearArm: "M163 92l-2 37h29",
  },
  "crunch": {
    alt: "Figure on a mat with bent knees and shoulders curled up from the floor.",
    head: [155, 86], body: "M111 124q20-1 35-26",
    farLeg: "M109 123L86 98l-17 31H56", nearLeg: "M113 123l-19-26-17 32H63",
    farArm: "M143 101l-16-6 10-10", nearArm: "M147 100l-14 7 9-13",
    equipment: "M46 134h143",
  },
  "dead-bug": {
    alt: "Figure lying on the back with opposite arm and leg extended.",
    head: [172, 117], body: "M107 123h51",
    farLeg: "M109 121l-10-33H76", nearLeg: "M110 122l-35-10-26-11",
    farArm: "M151 121l21-16 20-7", nearArm: "M153 121l3-28 2-15",
    equipment: "M43 134h157",
  },
  "hanging-knee-raise": {
    alt: "Figure hanging from a bar with both knees drawn upward.",
    head: [122, 56], body: "M121 69l-5 34",
    farLeg: "M112 101l24-7 3 20", nearLeg: "M119 103l26-8 3 20",
    farArm: "M117 69l-16-18-3-22", nearArm: "M127 69l10-18 5-22",
    equipment: "M61 129V29h118v100", weights: path("weight", "M83 29h75"),
  },
  "brisk-walking": {
    alt: "Walking figure shown mid-stride with a foot in contact with the ground.",
    head: [131, 44], body: "M119 88l9-31",
    farLeg: "M116 87l-21 19-24 18h-8", nearLeg: "M122 88l20 20 15 21h11",
    farArm: "M125 58l13 19 15-6", nearArm: "M124 61l-16 15-3 16",
  },
  "running": {
    alt: "Running figure in mid-stride, with both feet above the ground.",
    head: [146, 43], body: "M122 83l17-28",
    farLeg: "M120 82l-19 25-26-15-4 7", nearLeg: "M124 84l28 6 9 23 9 1",
    farArm: "M135 57l-18 14-14-7", nearArm: "M142 57l11 16 18-10",
    equipment: "M58 78h21 M51 87h13",
  },
  "cycling": {
    alt: "Figure pedaling a stationary exercise bike with a fixed base.",
    head: [142, 43], body: "M106 79l27-24",
    farLeg: "M105 80l27 7 6 13", nearLeg: "M107 81l13 24 18 19h8",
    farArm: "M131 56l11 14 21-2", nearArm: "M135 57l15 17 19-5",
    equipment: "M72 129h107 M92 128l16-39 25 23 34-44v61 M96 88h18",
    accessories: wheel(138, 112, 15),
  },
  "rowing-machine": {
    alt: "Figure seated on a rowing machine with feet braced and a handle near the torso.",
    head: [97, 63], body: "M109 103L99 76",
    farLeg: "M105 103l29-6 28 13", nearLeg: "M112 105l27-3 29 12",
    farArm: "M98 78l-12 18 37-6", nearArm: "M104 77l-10 24 37-9",
    equipment: "M62 114h107m-96 0v15m87-15v15 M159 122l13-19 M127 91l60 11m-14 25h20",
    accessories: wheel(182, 110, 14),
    weights: path("weight", "M121 86l13 6"),
  },
};

function pathSignature(value) {
  return value.match(/[a-z]|-?(?:\d*\.?\d+)/gi).map((token) => (
    /^[a-z]$/i.test(token) ? token : "#"
  )).join("");
}

function renderFigure(figure, motion) {
  const [headX, headY] = figure.head;
  const { seconds = 2.6, weights: offsets = [], additional = [], ...pose } = motion ?? {};
  const frames = motion ? [pose, ...additional] : [];
  const easing = seconds >= 1.8 && frames.length === 1
    ? ' calcMode="spline" keyTimes="0;0.5;1" keySplines="0.42 0 0.58 1;0.42 0 0.58 1"'
    : "";
  function animate(attribute, values) {
    if (values.every((value) => value === values[0])) return "";
    return `<animate attributeName="${attribute}" values="${[...values, values[0]].join(";")}" dur="${seconds}s" repeatCount="indefinite"${easing}/>`;
  }
  function movingPath(style, part) {
    const start = figure[part];
    if (!start) return "";
    const values = [start, ...frames.map((frame) => frame[part] ?? start)];
    if (values.some((value) => pathSignature(value) !== pathSignature(start))) {
      throw new Error(`Mismatched animation geometry for ${figure.alt} (${part})`);
    }
    const animation = animate("d", values);
    return animation ? `<path class="${style}" d="${start}">${animation}</path>` : path(style, start);
  }
  const headMotion = animate("cx", [headX, ...frames.map((frame) => frame.head?.[0] ?? headX)])
    + animate("cy", [headY, ...frames.map((frame) => frame.head?.[1] ?? headY)]);
  const weights = offsets.length ? [...figure.weights.matchAll(/<path\b[^>]*\/>/g)].map(([shape], index) => {
    const [x, y] = offsets[index];
    return `<g>${shape}<animateTransform attributeName="transform" type="translate" values="0 0;${x} ${y};0 0" dur="${seconds}s" repeatCount="indefinite"${easing}/></g>`;
  }).join("") : figure.weights;
  return [
    movingPath("machine", "equipment"),
    figure.accessories,
    movingPath("far", "farLeg"),
    movingPath("far", "farArm"),
    movingPath("body", "body"),
    movingPath("near", "nearLeg"),
    movingPath("near", "nearArm"),
    `<circle class="head" cx="${headX}" cy="${headY}" r="9"${headMotion ? `>${headMotion}</circle>` : "/>"}`,
    weights,
  ].filter(Boolean).join("\n  ");
}

function renderSvg(name, figure, motion) {
  const still = renderFigure(figure);
  const shapes = motion ? `<g class="motion">${renderFigure(figure, motion)}</g>
  <g class="still">${still}</g>` : still;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 156" role="img" aria-labelledby="title description">
  <title id="title">${xmlText(name)} ${motion ? "movement study" : "concept illustration"}</title>
  <desc id="description">${xmlText(figure.alt)} Unreviewed concept art.</desc>
  <style>
    .ground,.machine,.weight,.far,.near,.body{fill:none;stroke-linecap:round;stroke-linejoin:round}
    .ground{stroke:#31515b;stroke-width:1.5}
    .machine{stroke:#579499;stroke-width:3.5}
    .far{stroke:#50a7ac;stroke-width:5}
    .near{stroke:#9bd8df;stroke-width:6}
    .body{stroke:#ede7e3;stroke-width:8}
    .weight{stroke:#ffa62b;stroke-width:3}
    .head{fill:#82c0cc;stroke:#ede7e3;stroke-width:2.5}${motion ? `
    .still{display:none}
    @media(prefers-reduced-motion:reduce){.motion{display:none}.still{display:inline}}` : ""}
  </style>
  <defs>
    <radialGradient id="halo" gradientTransform="translate(.5 .5) scale(1 .8) translate(-.5 -.5)">
      <stop stop-color="#25535b"/>
      <stop offset="1" stop-color="#10252e"/>
    </radialGradient>
  </defs>
  <rect width="240" height="156" fill="url(#halo)"/>
  <path class="ground" d="M20 132H220"/>
  ${shapes}
</svg>
`;
}

if ([illustrations, motionPoses].some((set) => Object.keys(set).length !== exerciseSeed.length)) {
  throw new Error("Each seeded exercise needs a static illustration and a movement study.");
}

await mkdir(output, { recursive: true });
await mkdir(motionOutput, { recursive: true });
await mkdir(dataDir, { recursive: true });
const descriptions = {};
for (const exercise of exerciseSeed) {
  const { slug } = exercise;
  if (!Object.hasOwn(illustrations, slug) || !Object.hasOwn(motionPoses, slug)) {
    throw new Error(`Missing artwork for ${slug}`);
  }
  const figure = illustrations[slug];
  descriptions[slug] = figure.alt;
  await writeFile(new URL(`${slug}.svg`, output), renderSvg(exercise.name, figure));
  await writeFile(new URL(`${slug}.svg`, motionOutput), renderSvg(exercise.name, figure, motionPoses[slug]));
}
await writeFile(new URL("exerciseIllustrations.json", dataDir), `${JSON.stringify(descriptions, null, 2)}\n`);
console.log(`Generated ${exerciseSeed.length} static illustrations and movement studies.`);
