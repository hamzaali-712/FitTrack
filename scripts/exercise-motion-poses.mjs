// Opposite phases for the original FitTrack SVGs. Unlisted geometry stays fixed.
// Weight offsets follow the grips, and machine guides and support surfaces stay put.
export const motionPoses = {
  "barbell-bench-press": {
    farArm: "M147 88l-21 5 9-16", nearArm: "M151 89l14 3V77", weights: [[0, 30]],
  },
  "incline-dumbbell-press": {
    farArm: "M138 67l-24 8 1-12", nearArm: "M144 68l20 9 4-13", weights: [[-5, 23], [7, 25]],
  },
  "push-up": {
    head: [168, 105], body: "M98 108l55-2",
    farLeg: "M94 108l-29 4-30 5-3 11", nearLeg: "M102 109l-29 5-30 6-3 9",
    farArm: "M145 106l-24 7 13 16h8", nearArm: "M156 107l-7 12 18 10h10",
  },
  "chest-press-machine": {
    farArm: "M113 62l8 20 22-12", nearArm: "M115 64l10 20 27-15",
    equipment: "M89 129V42h19 M98 60v40h33 M112 100v29 M162 129h31V48l-41 21m-9-5v14",
  },
  "lat-pulldown": {
    farArm: "M115 75l-19 17-4-19", nearArm: "M125 75l19 17 4-19",
    equipment: "M158 130h23V20h-61v51 M97 105h47m-25 0v25", weights: [[0, 27]],
  },
  "pull-up": {
    head: [120, 65], body: "M120 77v32",
    farLeg: "M116 107l-9 13 10 8", nearLeg: "M124 107l8 13-11 8",
    farArm: "M114 78l-21-23V29", nearArm: "M126 78l21-23V29",
  },
  "seated-cable-row": {
    farArm: "M84 70l31 5 28 15", nearArm: "M89 72l33 9 29 14",
    equipment: "M62 114h97m-84 0v17m72-1h44V48h-16v82 M144 121l14-16 M149 95l26 18",
    weights: [[38, 8]],
  },
  "one-arm-dumbbell-row": {
    nearArm: "M140 61l-8 26-6 28", weights: [[-6, 13]],
  },
  "overhead-press": {
    farArm: "M114 55l-14 20 4-18", nearArm: "M126 55l14 20-4-18", weights: [[0, 32]],
  },
  "lateral-raise": {
    farArm: "M114 55L107 76 105 96", nearArm: "M126 55l7 21 2 20", weights: [[32, 42], [-32, 42]],
  },
  "rear-delt-fly": {
    farArm: "M121 67L112 84 116 98", nearArm: "M129 68l8 17-2 16", weights: [[39, 36], [-35, 33]],
  },
  "face-pull": {
    farArm: "M98 63l20-6 23-10", nearArm: "M107 64l20-7 20-5",
    equipment: "M173 130h17V35h-17v95 M153 50l20 2", weights: [[21, 2]],
  },
  "barbell-curl": {
    farArm: "M114 55l-16 24 2 21", nearArm: "M126 55l16 24-2 21", weights: [[0, 37]],
  },
  "dumbbell-curl": {
    farArm: "M115 55l-10 16 5-16", nearArm: "M125 55l12 17 0 29", weights: [[2, -46], [5, 47]],
  },
  "hammer-curl": {
    farArm: "M112 55l-14 22 3 22", nearArm: "M128 55l14 22-3 22", weights: [[0, 42], [0, 42]],
  },
  "preacher-curl": {
    farArm: "M92 63l31 24 19 3", nearArm: "M100 62l29 27 28 1", weights: [[12, 27]],
  },
  "cable-triceps-pushdown": {
    farArm: "M100 58l4 19 20-12", nearArm: "M108 58l3 21 22-10",
    equipment: "M157 130h24V28h-24v102 M157 34L130 67", weights: [[6, -28]],
  },
  "overhead-triceps-extension": {
    farArm: "M117 57l1-24 8-14", nearArm: "M123 56l4-25 1-12", weights: [[-7, -25]],
  },
  "skull-crusher": {
    farArm: "M137 88l-9-29 0-18", nearArm: "M144 89l-7-28 0-20", weights: [[-18, -13]],
  },
  "close-grip-push-up": {
    head: [169, 108], body: "M104 111l50-2",
    farLeg: "M100 111l-30 5-31 3-1 9", nearLeg: "M108 112l-30 8-29 1-1 8",
    farArm: "M147 109l-13 8 18 12h4", nearArm: "M155 109l-13 9 19 11h5",
  },
  "squat": {
    head: [120, 35], body: "M119 84l1-37",
    farLeg: "M115 82l-11 21-4 26h11", nearLeg: "M123 82l11 21 7 26h11",
    farArm: "M114 49l-19 9-4-10", nearArm: "M126 49l19 9 4-10", weights: [[0, -13]],
  },
  "leg-press": {
    farLeg: "M112 106l24-17 34-14", nearLeg: "M118 108l28-16 32-12",
    equipment: "M67 88l41 27h25m-53-18-6 33h107 M132 129l46-67 M165 68l21 19 M178 62l13 11",
  },
  "romanian-deadlift": {
    head: [125, 35], body: "M116 82l7-34",
    farLeg: "M112 81l-6 26-5 22h10", nearLeg: "M120 81l5 26-1 22h11",
    farArm: "M119 51l-7 16-3 18", nearArm: "M127 51l9 16 1 18", weights: [[-19, -9]],
  },
  "walking-lunge": {
    head: [131, 35], body: "M122 79l7-31",
    farLeg: "M119 78l15 22 10 18-1 9", nearLeg: "M126 80l14 23 14 26h13",
    farArm: "M125 49l-9 16-12 9", nearArm: "M133 49l10 15 9 8", seconds: 2.4,
  },
  "plank": {
    // A held position varies subtly with breathing while contacts stay planted.
    body: "M104 97l55-9",
    farArm: "M153 89l-6 38h30", nearArm: "M163 90l-2 39h29", seconds: 4,
  },
  "crunch": {
    head: [167, 110], body: "M111 124q25 0 43-9",
    farArm: "M152 114l-27-1 14-9", nearArm: "M155 113l-16 8 12-12",
  },
  "dead-bug": {
    nearLeg: "M110 122l-12-34-24 0", farArm: "M151 121l2-26 1-19",
  },
  "hanging-knee-raise": {
    farLeg: "M112 101l-7 14 1 13", nearLeg: "M119 103l5 14 2 12",
  },
  "brisk-walking": {
    farLeg: "M116 87l20 21 16 21h11", nearLeg: "M122 88l-20 18-24 18h-8",
    farArm: "M125 58l-17 15-4 17", nearArm: "M124 61l15 16 15-7", seconds: 1.55,
  },
  "running": {
    head: [147, 39], body: "M123 81l17-30",
    farLeg: "M121 80l27 7 9 23 9 1", nearLeg: "M125 82l-19 25-25-16-5 6",
    farArm: "M136 53l13 16 18-10", nearArm: "M143 53l-18 16-14-7", seconds: 1.05,
  },
  "cycling": {
    farLeg: "M105 80l30 13 15 19", nearLeg: "M107 81l12 17 7 14h8", seconds: 1.4,
    additional: [
      { farLeg: "M105 80l16 24 17 20", nearLeg: "M107 81l26 6 5 13h8" },
      { farLeg: "M105 80l12 18 9 14", nearLeg: "M107 81l29 11 14 20h8" },
    ],
  },
  "rowing-machine": {
    head: [124, 64], body: "M129 103L123 77",
    farLeg: "M125 103l18-18 19 25", nearLeg: "M132 105l18-15 18 24",
    farArm: "M122 79l22 0 18 9", nearArm: "M128 78l20 4 22 8",
    equipment: "M62 114h107m-96 0v15m87-15v15 M159 122l13-19 M166 89l21 13m-14 25h20",
    weights: [[39, -2]], seconds: 2.8,
  },
};
