// Draws a person signing. The hand is a small 3D model (palm, thumb, four
// fingers that bend separately) flattened onto the screen as SVG.
//
// Hand space: wrist at 0,0,0. +y runs to the fingertips, +x to the thumb side,
// +z out of the palm. This is a right hand seen from the palm side.
// Screen space: x right, y down, z toward the viewer.

const HAND_SCALE = 0.5; // keeps the hand shorter than the face
const FINGERS = [ // knuckle position, bone lengths, radius
  { at: [29, 91], bones: [39, 25, 17], r: 10.6 },   // index
  { at: [10, 96], bones: [43, 28, 18], r: 10.8 },    // middle
  { at: [-9, 92], bones: [39, 26, 17], r: 10.4 },   // ring
  { at: [-27, 82], bones: [31, 20, 15], r: 9.4 },  // pinky
];
const PALM = [[-9, 4], [-20, 40], [-22, 76], [-9, 88], [10, 91], [23, 84], [23, 44], [9, 4]]; // the middle
const PALM_BONES = [ // from the wrist to each knuckle; these shape the sides of the palm
  { from: [13, 10], r: 14 }, { from: [4, 10], r: 13 }, { from: [-5, 10], r: 13 },
];
// The little finger side is one long curve: x, y, radius, from the wrist up to the knuckle.
const PALM_SIDE = [[-12, 2, 13.5], [-20, 28, 14.5], [-25, 56, 12.8], [-27, 82, 9.8]];

const STRAIGHT = [2, 3, 2];
const CURLED = [78, 98, 14];
const ROUND = [50, 62, 36]; // curved so the fingertip meets the thumb
const DRAPED = [72, 92, 20]; // folded over the thumb
const TUCKED = [[20, 16, 10], [44, 38, 28], [30, 54, 50], [4, 59, 57]]; // thumb held over folded fingers

// bend: three joint angles per finger, index to pinky. spread: sideways angle.
// thumb: base, knuckle, joint, tip.
// thumbUnder: how many fingers, from the index, lie over the thumb.
// gap: there is a hole to see through.
// crossed: the index finger is drawn in front of the middle finger.
const SHAPES = {
  A: {
    bend: [CURLED, CURLED, CURLED, CURLED], spread: [-7, -2, 4, 11],
    thumb: [[20, 16, 8], [49, 46, 14], [55, 80, 24], [51, 113, 28]],
  },
  B: {
    bend: [STRAIGHT, STRAIGHT, STRAIGHT, STRAIGHT], spread: [-1, 0, 1, 2],
    thumb: [[20, 16, 8], [36, 44, 18], [17, 61, 26], [-8, 63, 24]],
  },
  L: {
    bend: [STRAIGHT, CURLED, CURLED, CURLED], spread: [0, -2, 4, 11],
    thumb: [[20, 16, 6], [47, 40, 8], [73, 50, 8], [98, 52, 8]],
  },
  S: {
    bend: [CURLED, CURLED, CURLED, CURLED], spread: [-7, -2, 4, 11],
    thumb: [[20, 16, 10], [46, 38, 30], [34, 57, 54], [2, 61, 58]],
  },
  C: {
    bend: [[35, 40, 25], [35, 40, 25], [35, 40, 25], [38, 42, 28]], spread: [0, 0, 0, 0],
    thumb: [[20, 16, 10], [36, 30, 36], [36, 44, 60], [30, 56, 78]],
  },
  D: {
    bend: [STRAIGHT, [58, 58, 30], [62, 60, 32], [66, 62, 34]], spread: [0, 0, 0, 0], gap: true,
    thumb: [[20, 16, 10], [46, 34, 34], [40, 58, 60], [15, 82, 74]],
  },
  E: {
    bend: [[38, 104, 40], [38, 104, 40], [38, 104, 40], [38, 104, 40]], spread: [0, 0, 0, 0],
    thumb: [[20, 16, 12], [42, 38, 26], [26, 54, 38], [-6, 56, 40]],
  },
  F: {
    bend: [ROUND, STRAIGHT, STRAIGHT, STRAIGHT], spread: [0, -2, 5, 13], gap: true,
    thumb: [[20, 16, 10], [46, 36, 28], [46, 62, 48], [32, 82, 62]],
  },
  G: {
    bend: [STRAIGHT, CURLED, CURLED, CURLED], spread: [0, -2, 4, 11],
    thumb: [[20, 16, 6], [48, 42, 12], [59, 70, 14], [60, 97, 14]],
  },
  H: { bend: [STRAIGHT, STRAIGHT, CURLED, CURLED], spread: [0, 0, 4, 11], thumb: TUCKED },
  I: { bend: [CURLED, CURLED, CURLED, STRAIGHT], spread: [-7, -2, 4, 4], thumb: TUCKED },
  K: {
    bend: [STRAIGHT, [44, 4, 3], CURLED, CURLED], spread: [-7, 14, 4, 11],
    thumb: [[20, 16, 10], [40, 42, 26], [30, 72, 36], [16, 98, 42]],
  },
  M: {
    bend: [DRAPED, DRAPED, DRAPED, CURLED], spread: [-7, -2, 4, 11], thumbUnder: 3,
    thumb: [[20, 16, 10], [38, 42, 26], [10, 62, 34], [-25, 82, 44]],
  },
  N: {
    bend: [DRAPED, DRAPED, CURLED, CURLED], spread: [-7, -2, 4, 11], thumbUnder: 2,
    thumb: [[20, 16, 10], [40, 42, 26], [20, 66, 34], [-6, 92, 44]],
  },
  O: {
    bend: [ROUND, ROUND, ROUND, ROUND], spread: [0, 0, 0, 0], gap: true,
    thumb: [[20, 16, 10], [40, 36, 34], [34, 60, 56], [22, 82, 68]],
  },
  R: { bend: [[6, 3, 2], [0, 3, 2], CURLED, CURLED], spread: [12, -10, 4, 11], thumb: TUCKED, crossed: true },
  T: {
    bend: [DRAPED, CURLED, CURLED, CURLED], spread: [-7, -2, 4, 11], thumbUnder: 1,
    thumb: [[20, 16, 10], [44, 44, 24], [34, 72, 32], [13, 101, 40]],
  },
  V: { bend: [STRAIGHT, STRAIGHT, CURLED, CURLED], spread: [-9, 8, 4, 11], thumb: TUCKED },
  W: {
    bend: [STRAIGHT, STRAIGHT, STRAIGHT, CURLED], spread: [-10, 0, 10, 11],
    thumb: [[20, 16, 10], [38, 42, 32], [12, 56, 50], [-15, 66, 54]],
  },
  X: { bend: [[4, 53, 74], CURLED, CURLED, CURLED], spread: [0, -2, 4, 11], thumb: TUCKED },
  Y: {
    bend: [CURLED, CURLED, CURLED, STRAIGHT], spread: [-7, -2, 4, 24],
    thumb: [[20, 16, 6], [48, 38, 8], [73, 56, 8], [94, 76, 8]],
  },
  Z: { bend: [STRAIGHT, CURLED, CURLED, CURLED], spread: [0, -2, 4, 11], thumb: TUCKED },
  // Two straight fingers above the thumb, then closed onto it, for NO.
  beakOpen: {
    bend: [[46, 12, 8], [46, 12, 8], CURLED, CURLED], spread: [0, 0, 4, 11],
    thumb: [[20, 16, 10], [40, 32, 36], [44, 48, 64], [38, 62, 90]],
  },
  beakShut: {
    bend: [[74, 26, 14], [74, 26, 14], CURLED, CURLED], spread: [0, 0, 4, 11],
    thumb: [[20, 16, 10], [38, 36, 36], [36, 62, 62], [22, 82, 80]],
  },
  flatO: { // fingertips and thumb pressed together
    bend: [[76, 22, 12], [76, 22, 12], [76, 22, 12], [78, 24, 14]], spread: [0, 0, 0, 0],
    thumb: [[20, 16, 10], [38, 36, 36], [34, 62, 62], [14, 82, 80]],
  },
  thumbUp: { // letter A with the thumb loose
    bend: [CURLED, CURLED, CURLED, CURLED], spread: [-7, -2, 4, 11],
    thumb: [[20, 16, 8], [47, 40, 10], [67, 58, 12], [84, 74, 14]],
  },
  hook: { bend: [[8, 50, 44], CURLED, CURLED, CURLED], spread: [0, -2, 4, 11], thumb: TUCKED },
  // Open hand with the fingers apart.
  five: {
    bend: [STRAIGHT, STRAIGHT, STRAIGHT, STRAIGHT], spread: [-14, -4, 7, 19],
    thumb: [[20, 16, 6], [46, 42, 8], [68, 62, 8], [89, 80, 8]],
  },
  loose: { // open hand, relaxed
    bend: [[14, 14, 10], [12, 12, 8], [14, 14, 10], [18, 16, 12]], spread: [-9, -2, 5, 13],
    thumb: [[20, 16, 8], [46, 42, 12], [66, 64, 14], [82, 86, 16]],
  },
  claw: {
    bend: [[14, 50, 34], [14, 50, 34], [14, 50, 34], [16, 50, 34]], spread: [-14, -4, 7, 19],
    thumb: [[20, 16, 8], [46, 40, 14], [66, 58, 24], [76, 80, 34]],
  },
  bent: { // fingers together, bent at the big knuckles
    bend: [[58, 14, 8], [58, 14, 8], [58, 14, 8], [60, 14, 8]], spread: [0, 0, 0, 0],
    thumb: [[20, 16, 8], [46, 42, 10], [58, 68, 12], [62, 94, 14]],
  },
  cupped: {
    bend: [[40, 44, 26], [40, 44, 26], [40, 44, 26], [42, 44, 26]], spread: [0, 0, 0, 0],
    thumb: [[20, 16, 8], [46, 42, 14], [54, 68, 20], [52, 94, 28]],
  },
  middleIn: { // open hand with the middle finger bent in
    bend: [STRAIGHT, [58, 10, 6], STRAIGHT, STRAIGHT], spread: [-14, -4, 7, 19],
    thumb: [[20, 16, 6], [46, 42, 8], [68, 62, 8], [89, 80, 8]],
  },
  whoUp: {
    bend: [[18, 26, 14], CURLED, CURLED, CURLED], spread: [0, -2, 4, 11],
    thumb: [[20, 16, 10], [47, 40, 16], [64, 62, 22], [76, 84, 28]],
  },
  whoBent: {
    bend: [[20, 70, 46], CURLED, CURLED, CURLED], spread: [0, -2, 4, 11],
    thumb: [[20, 16, 10], [47, 40, 16], [64, 62, 22], [76, 84, 28]],
  },
  pinch: { // two fingers and the thumb holding a slice
    bend: [[34, 14, 8], [34, 14, 8], CURLED, CURLED], spread: [0, 0, 4, 11],
    thumb: [[20, 16, 10], [40, 40, 34], [40, 68, 48], [30, 96, 56]],
  },
  flat: {
    bend: [STRAIGHT, STRAIGHT, STRAIGHT, STRAIGHT], spread: [-1, 0, 1, 2],
    thumb: [[20, 16, 4], [43, 47, 5], [52, 74, 5], [54, 98, 5]],
  },
};

// frames: at = seconds, wrist = screen position, turn = [tilt, twist, lean] degrees.
// tilt +: fingertips lean out of the palm side. twist 180: palm faces the signer.
// lean +: hand rotates clockwise on screen.
// view: a fixed close-up (centre x, centre y, size) for letters that are drawn in the air.
// fit: size the close-up so both hands stay in it for the whole sign.
// own: where the signer's eyes are for the "your POV" picture, if not the usual place.
// other: the second hand, stored as if it were a right hand and mirrored across the body.
// face: which of FACES she makes. A smile if left out.
// flow: keep moving at one speed into this frame, for curved paths.
const UP = { wrist: [82, 254, 70], turn: [0, 0, 0] }; // palm to the viewer, fingers up
const ANGLED = { wrist: [82, 254, 70], turn: [0, 52, 0] }; // turned so a curve shows from the side
const SIDEWAYS = { wrist: [112, 262, 110], turn: [0, 164, 82] }; // pointing across the body
const letter = (name, how, { wrist, turn } = UP, shape = name) => ({
  name, kind: 'letter', how, still: 0, length: 2,
  frames: [{ at: 0, wrist, turn, shape }],
});
// A circle in front of the chest, clockwise as the viewer sees it.
const circle = ([x, y, z], size, seconds, turn, shape) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ({
  at: seconds * i / 8, turn, shape, flow: true,
  wrist: [x + size * Math.sin(i * Math.PI / 4), y - size * Math.cos(i * Math.PI / 4), z],
}));
const SIGNS = {
  A: letter('A', 'Make a fist. Rest your thumb against the side of your index finger.'),
  B: letter('B', 'Hold four fingers up and together. Fold your thumb across your palm.'),
  C: letter('C', 'Curve your fingers together. Curve your thumb below them to make the shape of a C.', ANGLED),
  D: letter('D', 'Point your index finger up. Touch your middle fingertip to your thumb and curve the other two fingers beside it.', { ...UP, turn: [0, 14, 0] }),
  E: letter('E', 'Bend all four fingers down. Tuck your thumb across, under your fingertips.'),
  F: letter('F', 'Touch your index fingertip to your thumb to make a loop. Spread the other three fingers up.', { ...UP, turn: [0, 18, 0] }),
  G: letter('G', 'Point your index finger to the side. Hold your thumb above it, pointing the same way. Curl the rest.', SIDEWAYS),
  H: letter('H', 'Point your index and middle fingers to the side, held together. Curl the rest and tuck in your thumb.', SIDEWAYS),
  I: letter('I', 'Hold your little finger up. Curl the other fingers and fold your thumb over them.'),
  J: {
    name: 'J', kind: 'letter', still: 0, length: 2.8, view: [128, 204, 190],
    how: 'Start with the letter I. Turn your wrist so your little finger draws the curve of a J.',
    frames: [
      { at: 0, wrist: [82, 240, 80], turn: [0, 0, 0], shape: 'I' },
      { at: 0.5, wrist: [82, 240, 80], turn: [0, 0, 0], shape: 'I' },
      { at: 0.8, wrist: [83, 252, 80], turn: [40, 3, 0], shape: 'I', flow: true },
      { at: 1.05, wrist: [86, 260, 80], turn: [68, 25, 0], shape: 'I', flow: true },
      { at: 1.3, wrist: [90, 260, 80], turn: [74, 65, -6], shape: 'I', flow: true },
      { at: 1.6, wrist: [94, 256, 80], turn: [68, 102, -18], shape: 'I', flow: true },
      { at: 2.1, wrist: [94, 256, 80], turn: [68, 102, -18], shape: 'I' },
      { at: 2.8, wrist: [82, 240, 80], turn: [0, 0, 0], shape: 'I' },
    ],
  },
  K: letter('K', 'Point your index finger up and your middle finger forward. Put your thumb against the side of your middle finger.', { ...UP, turn: [0, -8, 0] }),
  L: letter('L', 'Point your index finger up and your thumb out to the side. Curl the rest.'),
  M: letter('M', 'Tuck your thumb under your first three fingers. The tip shows beside your little finger.'),
  N: letter('N', 'Tuck your thumb under your first two fingers. The tip shows beside your ring finger.'),
  O: letter('O', 'Curve your fingers together until they touch your thumb. Leave a round gap in the middle.', ANGLED),
  P: letter('P', 'Make the letter K, then tip your hand down so your middle finger points to the floor.', { wrist: [92, 236, 90], turn: [88, 52, 0] }, 'K'),
  Q: letter('Q', 'Make the letter G, then point your finger and thumb down.', { wrist: [92, 226, 100], turn: [160, 0, 0] }, 'G'),
  R: letter('R', 'Hold up your index and middle fingers and cross them. Curl the rest.'),
  S: letter('S', 'Make a fist. Fold your thumb across the front of your fingers.'),
  T: letter('T', 'Make a fist with your thumb tucked under your index finger. The tip shows beside your middle finger.'),
  U: letter('U', 'Hold your index and middle fingers up and together. Curl the rest.', UP, 'H'),
  V: letter('V', 'Hold your index and middle fingers up and apart. Curl the rest.'),
  W: letter('W', 'Hold up your first three fingers, spread apart. Hold your little finger down with your thumb.'),
  X: letter('X', 'Make a fist, then raise your index finger and bend it like a hook.', { ...UP, turn: [0, 62, 0] }),
  Y: letter('Y', 'Stretch your thumb and little finger out wide. Curl the rest.'),
  Z: {
    name: 'Z', kind: 'letter', still: 0, length: 3.4, view: [104, 212, 190],
    how: 'Point your index finger and draw a Z in the air, as if you were writing on a wall in front of you.',
    // The signer draws the Z from their own side, so it looks reversed to anyone facing a right hand.
    frames: [
      { at: 0, wrist: [106, 236, 90], turn: [24, 0, 0], shape: 'Z' },
      { at: 0.5, wrist: [106, 236, 90], turn: [24, 0, 0], shape: 'Z' },
      { at: 1.05, wrist: [62, 236, 90], turn: [24, 0, 0], shape: 'Z' },
      { at: 1.6, wrist: [106, 280, 90], turn: [24, 0, 0], shape: 'Z' },
      { at: 2.15, wrist: [62, 280, 90], turn: [24, 0, 0], shape: 'Z' },
      { at: 2.7, wrist: [62, 280, 90], turn: [24, 0, 0], shape: 'Z' },
      { at: 3.4, wrist: [106, 236, 90], turn: [24, 0, 0], shape: 'Z' },
    ],
  },
  HELLO: {
    name: 'Hello', kind: 'sign', still: 0.2, length: 2.4,
    how: 'Start with a flat hand near your forehead. Move it out and away, like a small salute.',
    frames: [
      { at: 0, wrist: [92, 182, 50], turn: [14, 0, 40], shape: 'flat' },
      { at: 0.5, wrist: [92, 182, 50], turn: [14, 0, 40], shape: 'flat' },
      { at: 1.2, wrist: [58, 194, 95], turn: [14, 0, 12], shape: 'flat' },
      { at: 1.9, wrist: [58, 194, 95], turn: [14, 0, 12], shape: 'flat' },
      { at: 2.4, wrist: [92, 182, 50], turn: [14, 0, 40], shape: 'flat' },
    ],
  },
  THANKYOU: {
    name: 'Thank you', kind: 'sign', still: 0.2, length: 2.6,
    how: 'Touch your fingertips near your lips. Move your hand forward and a little down.',
    frames: [
      { at: 0, wrist: [176, 267, 105], turn: [22, 180, 14], shape: 'flat' },
      { at: 0.5, wrist: [176, 267, 105], turn: [22, 180, 14], shape: 'flat' },
      { at: 1.3, wrist: [160, 306, 165], turn: [-38, 180, 4], shape: 'flat' },
      { at: 2, wrist: [160, 306, 165], turn: [-38, 180, 4], shape: 'flat' },
      { at: 2.6, wrist: [176, 267, 105], turn: [22, 180, 14], shape: 'flat' },
    ],
  },
  YES: {
    name: 'Yes', kind: 'sign', still: 0, length: 2,
    how: 'Make a fist with your thumb across the front. Bend at the wrist so the fist nods.',
    frames: [
      { at: 0, wrist: [82, 254, 70], turn: [-8, 0, 0], shape: 'S' },
      { at: 0.35, wrist: [82, 256, 70], turn: [58, 0, 0], shape: 'S' },
      { at: 0.7, wrist: [82, 254, 70], turn: [-8, 0, 0], shape: 'S' },
      { at: 1.05, wrist: [82, 256, 70], turn: [58, 0, 0], shape: 'S' },
      { at: 1.4, wrist: [82, 254, 70], turn: [-8, 0, 0], shape: 'S' },
      { at: 2, wrist: [82, 254, 70], turn: [-8, 0, 0], shape: 'S' },
    ],
  },
  // -- begin generated words
  PLEASE: {
    name: 'Please', kind: 'sign', still: 0, length: 1.6, own: [180, 58],
    how: 'Lay your flat hand on the middle of your chest. Rub it in a circle a few times.',
    frames: circle([170, 325, 40], 13, 1.6, [0, 180, 78], 'flat'),
  },
  SORRY: {
    name: 'Sorry', kind: 'sign', still: 0, length: 1.6, own: [180, 58], face: 'sorry',
    how: 'Make the letter A and hold it against your chest. Rub it in a circle and look sorry.',
    frames: circle([176, 331, 56], 13, 1.6, [0, 180, 66], 'A'),
  },
  NO: {
    name: 'No', kind: 'sign', still: 0.2, length: 2, face: 'firm',
    how: 'Hold out your index and middle fingers with your thumb below. Tap them shut on your thumb twice and shake your head a little.',
    frames: [
      { at: 0, wrist: [82, 254, 70], turn: [0, 58, 6], shape: 'beakOpen' },
      { at: 0.35, wrist: [82, 254, 70], turn: [0, 58, 6], shape: 'beakOpen' },
      { at: 0.6, wrist: [82, 254, 70], turn: [0, 58, 6], shape: 'beakShut' },
      { at: 0.85, wrist: [82, 254, 70], turn: [0, 58, 6], shape: 'beakOpen' },
      { at: 1.1, wrist: [82, 254, 70], turn: [0, 58, 6], shape: 'beakShut' },
      { at: 1.4, wrist: [82, 254, 70], turn: [0, 58, 6], shape: 'beakShut' },
      { at: 2, wrist: [82, 254, 70], turn: [0, 58, 6], shape: 'beakOpen' },
    ],
  },
  HELP: {
    name: 'Help', kind: 'sign', still: 0.2, length: 2.2, view: [200, 292, 190], own: [180, 42],
    how: 'Hold one hand flat with the palm up. Set your other hand on it in a loose letter A, then lift both hands together.',
    frames: [
      { at: 0, wrist: [171, 297, 96], turn: [0, 180, 86, -48, 0], shape: 'thumbUp', other: { wrist: [180, 327, 89], turn: [0, 270, 80, -32, 10], shape: 'flat' } },
      { at: 0.5, wrist: [171, 297, 96], turn: [0, 180, 86, -48, 0], shape: 'thumbUp', other: { wrist: [180, 327, 89], turn: [0, 270, 80, -32, 10], shape: 'flat' } },
      { at: 1.1, wrist: [171, 261, 96], turn: [0, 180, 86, -48, 0], shape: 'thumbUp', other: { wrist: [180, 291, 89], turn: [0, 270, 80, -32, 10], shape: 'flat' } },
      { at: 1.6, wrist: [171, 261, 96], turn: [0, 180, 86, -48, 0], shape: 'thumbUp', other: { wrist: [180, 291, 89], turn: [0, 270, 80, -32, 10], shape: 'flat' } },
      { at: 2.2, wrist: [171, 297, 96], turn: [0, 180, 86, -48, 0], shape: 'thumbUp', other: { wrist: [180, 327, 89], turn: [0, 270, 80, -32, 10], shape: 'flat' } },
    ],
  },
  NAME: {
    name: 'Name', kind: 'sign', still: 0.2, length: 2, view: [200, 296, 200], own: [180, 40],
    how: 'Hold out two fingers on each hand, like the letter H. Cross them and tap the top fingers on the bottom ones twice.',
    frames: [
      { at: 0, wrist: [144, 281, 76], turn: [0, 180, 90, -38, 0], shape: 'H', other: { wrist: [144, 317, 76], turn: [0, 180, 90, -38, 0], shape: 'H' } },
      { at: 0.35, wrist: [144, 281, 76], turn: [0, 180, 90, -38, 0], shape: 'H', other: { wrist: [144, 317, 76], turn: [0, 180, 90, -38, 0], shape: 'H' } },
      { at: 0.6, wrist: [144, 297, 76], turn: [0, 180, 90, -38, 0], shape: 'H', other: { wrist: [144, 317, 76], turn: [0, 180, 90, -38, 0], shape: 'H' } },
      { at: 0.85, wrist: [144, 281, 76], turn: [0, 180, 90, -38, 0], shape: 'H', other: { wrist: [144, 317, 76], turn: [0, 180, 90, -38, 0], shape: 'H' } },
      { at: 1.1, wrist: [144, 297, 76], turn: [0, 180, 90, -38, 0], shape: 'H', other: { wrist: [144, 317, 76], turn: [0, 180, 90, -38, 0], shape: 'H' } },
      { at: 1.5, wrist: [144, 297, 76], turn: [0, 180, 90, -38, 0], shape: 'H', other: { wrist: [144, 317, 76], turn: [0, 180, 90, -38, 0], shape: 'H' } },
      { at: 2, wrist: [144, 281, 76], turn: [0, 180, 90, -38, 0], shape: 'H', other: { wrist: [144, 317, 76], turn: [0, 180, 90, -38, 0], shape: 'H' } },
    ],
  },
  FRIEND: {
    name: 'Friend', kind: 'sign', still: 0.2, length: 2.8, view: [200, 298, 200], own: [180, 40],
    how: 'Hook your index fingers together. Then switch so the other hand is on top, and hook them again.',
    frames: [
      { at: 0, wrist: [135, 290, 108], turn: [0, 90, 86, -16, 0], shape: 'hook', other: { wrist: [143, 318, 84], turn: [0, 270, 86, -16, 0], shape: 'hook' } },
      { at: 0.6, wrist: [135, 290, 108], turn: [0, 90, 86, -16, 0], shape: 'hook', other: { wrist: [143, 318, 84], turn: [0, 270, 86, -16, 0], shape: 'hook' } },
      { at: 0.9, wrist: [109, 290, 108], turn: [0, 90, 86, -16, 0], shape: 'hook', other: { wrist: [117, 318, 84], turn: [0, 270, 86, -16, 0], shape: 'hook' } },
      { at: 1.3, wrist: [117, 318, 84], turn: [0, 270, 86, -16, 0], shape: 'hook', other: { wrist: [109, 290, 108], turn: [0, 90, 86, -16, 0], shape: 'hook', onTop: true } },
      { at: 1.6, wrist: [143, 318, 84], turn: [0, 270, 86, -16, 0], shape: 'hook', other: { wrist: [135, 290, 108], turn: [0, 90, 86, -16, 0], shape: 'hook', onTop: true } },
      { at: 2.1, wrist: [143, 318, 84], turn: [0, 270, 86, -16, 0], shape: 'hook', other: { wrist: [135, 290, 108], turn: [0, 90, 86, -16, 0], shape: 'hook', onTop: true } },
      { at: 2.4, wrist: [117, 318, 84], turn: [0, 270, 86, -16, 0], shape: 'hook', other: { wrist: [109, 290, 108], turn: [0, 90, 86, -16, 0], shape: 'hook', onTop: true } },
      { at: 2.8, wrist: [111, 290, 108], turn: [0, 90, 86, -16, 0], shape: 'hook', other: { wrist: [119, 318, 84], turn: [0, 270, 86, -16, 0], shape: 'hook' } },
    ],
  },
  EAT: {
    name: 'Eat', kind: 'sign', still: 0.2, length: 2, own: [190, 30], face: 'closed',
    how: 'Press your fingertips and thumb together, as if holding a bite of food. Bring them to your mouth once.',
    frames: [
      { at: 0, wrist: [112, 224, 94], turn: [0, 128, 22], shape: 'flatO' },
      { at: 0.4, wrist: [112, 224, 94], turn: [0, 128, 22], shape: 'flatO' },
      { at: 0.9, wrist: [148, 199, 72], turn: [0, 128, 22], shape: 'flatO' },
      { at: 1.4, wrist: [148, 199, 72], turn: [0, 128, 22], shape: 'flatO' },
      { at: 2, wrist: [112, 224, 94], turn: [0, 128, 22], shape: 'flatO' },
    ],
  },
  DRINK: {
    name: 'Drink', kind: 'sign', still: 0.2, length: 2.2, own: [190, 30], face: 'closed',
    how: 'Make the letter C, as if holding a cup. Bring it to your mouth and tip it up.',
    frames: [
      { at: 0, wrist: [143, 226, 24], turn: [0, 180, 86, -64, 12], shape: 'C' },
      { at: 0.4, wrist: [143, 226, 24], turn: [0, 180, 86, -64, 12], shape: 'C' },
      { at: 1, wrist: [143, 202, 33], turn: [0, 180, 86, -64, -24], shape: 'C' },
      { at: 1.5, wrist: [143, 202, 33], turn: [0, 180, 86, -64, -24], shape: 'C' },
      { at: 2.2, wrist: [143, 226, 24], turn: [0, 180, 86, -64, 12], shape: 'C' },
    ],
  },
  MORE: {
    name: 'More', kind: 'sign', still: 0.2, length: 2, view: [200, 300, 190], own: [180, 36],
    how: 'Press your fingertips and thumb together on both hands. Tap the fingertips of both hands together twice.',
    frames: [
      { at: 0, wrist: [122, 321, 137], turn: [0, 112, 20], shape: 'flatO', other: { wrist: [122, 321, 137], turn: [0, 112, 20], shape: 'flatO' } },
      { at: 0.35, wrist: [122, 321, 137], turn: [0, 112, 20], shape: 'flatO', other: { wrist: [122, 321, 137], turn: [0, 112, 20], shape: 'flatO' } },
      { at: 0.6, wrist: [146, 321, 137], turn: [0, 112, 20], shape: 'flatO', other: { wrist: [146, 321, 137], turn: [0, 112, 20], shape: 'flatO' } },
      { at: 0.85, wrist: [122, 321, 137], turn: [0, 112, 20], shape: 'flatO', other: { wrist: [122, 321, 137], turn: [0, 112, 20], shape: 'flatO' } },
      { at: 1.1, wrist: [146, 321, 137], turn: [0, 112, 20], shape: 'flatO', other: { wrist: [146, 321, 137], turn: [0, 112, 20], shape: 'flatO' } },
      { at: 1.5, wrist: [146, 321, 137], turn: [0, 112, 20], shape: 'flatO', other: { wrist: [146, 321, 137], turn: [0, 112, 20], shape: 'flatO' } },
      { at: 2, wrist: [122, 321, 137], turn: [0, 112, 20], shape: 'flatO', other: { wrist: [122, 321, 137], turn: [0, 112, 20], shape: 'flatO' } },
    ],
  },
  BATHROOM: {
    name: 'Bathroom', kind: 'sign', still: 0.2, length: 1.9, view: [92, 212, 150],
    how: 'Make the letter T with your palm facing out. Shake it side to side a couple of times.',
    frames: [
      { at: 0, wrist: [73, 250, 80], turn: [0, 0, -7], shape: 'T' },
      { at: 0.3, wrist: [91, 250, 80], turn: [0, 0, 7], shape: 'T' },
      { at: 0.6, wrist: [73, 250, 80], turn: [0, 0, -7], shape: 'T' },
      { at: 0.9, wrist: [91, 250, 80], turn: [0, 0, 7], shape: 'T' },
      { at: 1.2, wrist: [73, 250, 80], turn: [0, 0, -7], shape: 'T' },
      { at: 1.9, wrist: [73, 250, 80], turn: [0, 0, -7], shape: 'T' },
    ],
  },
  // -- end generated words
  // -- begin topic signs
  WHO: {
    name: 'Who', kind: 'sign', still: 0.2, length: 1.9, face: 'ask', own: [190, 30],
    how: 'Touch your chin with the tip of your thumb and point your index finger up. Bend the index finger twice. Pull your eyebrows down as you ask.',
    frames: [
      { at: 0, wrist: [188, 239, 79], turn: [-20.2, 109.9, 29.2], shape: 'whoUp' },
      { at: 0.35, wrist: [188, 239, 79], turn: [-20.2, 109.9, 29.2], shape: 'whoUp' },
      { at: 0.6, wrist: [188, 239, 79], turn: [-20.2, 109.9, 29.2], shape: 'whoBent' },
      { at: 0.85, wrist: [188, 239, 79], turn: [-20.2, 109.9, 29.2], shape: 'whoUp' },
      { at: 1.1, wrist: [188, 239, 79], turn: [-20.2, 109.9, 29.2], shape: 'whoBent' },
      { at: 1.4, wrist: [188, 239, 79], turn: [-20.2, 109.9, 29.2], shape: 'whoUp' },
      { at: 1.9, wrist: [188, 239, 79], turn: [-20.2, 109.9, 29.2], shape: 'whoUp' },
    ],
  },
  WHAT: {
    name: 'What', kind: 'sign', still: 0.2, length: 1.8, face: 'ask', view: [200, 310, 356], own: [180, 40], fit: true,
    how: 'Hold both hands out with your palms up. Move them out and in a little, and pull your eyebrows down as you ask.',
    frames: [
      { at: 0, wrist: [109, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose', other: { wrist: [109, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose' } },
      { at: 0.35, wrist: [97, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose', other: { wrist: [97, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose' } },
      { at: 0.7, wrist: [109, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose', other: { wrist: [109, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose' } },
      { at: 1.05, wrist: [97, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose', other: { wrist: [97, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose' } },
      { at: 1.4, wrist: [109, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose', other: { wrist: [109, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose' } },
      { at: 1.8, wrist: [109, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose', other: { wrist: [109, 326, 76], turn: [-92.3, 149.9, 19.4], shape: 'loose' } },
    ],
  },
  WHERE: {
    name: 'Where', kind: 'sign', still: 0.2, length: 1.8, face: 'ask', view: [104, 216, 160], own: [190, 30],
    how: 'Hold up your index finger with your palm facing out. Tip your hand side to side a couple of times, and pull your eyebrows down as you ask.',
    frames: [
      { at: 0, wrist: [96, 267, 80], turn: [2.9, 0.0, -15.0], shape: 'Z' },
      { at: 0.3, wrist: [104, 267, 80], turn: [2.9, 0.0, 15.0], shape: 'Z' },
      { at: 0.6, wrist: [96, 267, 80], turn: [2.9, 0.0, -15.0], shape: 'Z' },
      { at: 0.9, wrist: [104, 267, 80], turn: [2.9, 0.0, 15.0], shape: 'Z' },
      { at: 1.2, wrist: [96, 267, 80], turn: [2.9, 0.0, -15.0], shape: 'Z' },
      { at: 1.8, wrist: [96, 267, 80], turn: [2.9, 0.0, -15.0], shape: 'Z' },
    ],
  },
  WHEN: {
    name: 'When', kind: 'sign', still: 0.2, length: 2.4, face: 'ask', view: [197, 293, 184], own: [180, 40], fit: true,
    how: 'Hold up one index finger. Circle it once with the tip of your other index finger, then touch the two tips together. Pull your eyebrows down as you ask.',
    frames: [
      { at: 0, wrist: [143, 281, 91], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 0.3, wrist: [143, 281, 91], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 0.42, flow: true, wrist: [158, 281, 90], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 0.54, flow: true, wrist: [170, 286, 98], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 0.66, flow: true, wrist: [175, 296, 111], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 0.78, flow: true, wrist: [172, 307, 125], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 0.9, flow: true, wrist: [162, 314, 135], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 1.02, flow: true, wrist: [147, 316, 137], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 1.14, flow: true, wrist: [135, 311, 130], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 1.26, flow: true, wrist: [128, 301, 118], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 1.5, wrist: [149, 299, 115], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 2, wrist: [149, 299, 115], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
      { at: 2.4, wrist: [143, 281, 91], turn: [-13.3, 126.7, 79.0], shape: 'Z', other: { wrist: [134, 342, 102], turn: [83.3, 75.4, -61.9], shape: 'Z' } },
    ],
  },
  WHY: {
    name: 'Why', kind: 'sign', still: 0.2, length: 2, face: 'ask', own: [190, 30],
    how: 'Touch your forehead with your fingertips, palm facing you. Bring your hand forward and down as it changes to the letter Y. Pull your eyebrows down as you ask.',
    frames: [
      { at: 0, wrist: [108, 158, 60], turn: [6.1, 162.3, 44.8], shape: 'flat' },
      { at: 0.4, wrist: [108, 158, 60], turn: [6.1, 162.3, 44.8], shape: 'flat' },
      { at: 1, wrist: [107, 232, 119], turn: [-2.9, 171.5, -6.4], shape: 'Y' },
      { at: 1.6, wrist: [107, 232, 119], turn: [-2.9, 171.5, -6.4], shape: 'Y' },
      { at: 2, wrist: [108, 158, 60], turn: [6.1, 162.3, 44.8], shape: 'flat' },
    ],
  },
  HOW: {
    name: 'How', kind: 'sign', still: 0.2, length: 2.2, face: 'ask', view: [200, 298, 178], own: [180, 40], fit: true,
    how: 'Curve both hands and put your knuckles together, palms down. Roll your hands forward until your palms face up. Pull your eyebrows down as you ask.',
    frames: [
      { at: 0, wrist: [143, 306, 108], turn: [0.0, 128.7, 51.5], shape: 'cupped', other: { wrist: [143, 306, 108], turn: [0.0, 128.7, 51.5], shape: 'cupped' } },
      { at: 0.4, wrist: [143, 306, 108], turn: [0.0, 128.7, 51.5], shape: 'cupped', other: { wrist: [143, 306, 108], turn: [0.0, 128.7, 51.5], shape: 'cupped' } },
      { at: 0.75, wrist: [137, 313, 106], turn: [-2.9, 172.9, 72.8], shape: 'cupped', other: { wrist: [137, 313, 106], turn: [-2.9, 172.9, 72.8], shape: 'cupped' } },
      { at: 1.1, wrist: [134, 319, 78], turn: [-30.6, 232.8, 71.0], shape: 'cupped', other: { wrist: [134, 319, 78], turn: [-30.6, 232.8, 71.0], shape: 'cupped' } },
      { at: 1.7, wrist: [134, 319, 78], turn: [-30.6, 232.8, 71.0], shape: 'cupped', other: { wrist: [134, 319, 78], turn: [-30.6, 232.8, 71.0], shape: 'cupped' } },
      { at: 2, wrist: [137, 313, 106], turn: [-2.9, 172.9, 72.8], shape: 'cupped', other: { wrist: [137, 313, 106], turn: [-2.9, 172.9, 72.8], shape: 'cupped' } },
      { at: 2.2, wrist: [143, 306, 108], turn: [0.0, 128.7, 51.5], shape: 'cupped', other: { wrist: [143, 306, 108], turn: [0.0, 128.7, 51.5], shape: 'cupped' } },
    ],
  },
  MOM: {
    name: 'Mom', kind: 'sign', still: 0.2, length: 1.9, own: [190, 30],
    how: 'Open your hand with your fingers apart. Tap the tip of your thumb on your chin.',
    frames: [
      { at: 0, wrist: [160, 238, 92], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.3, wrist: [160, 238, 92], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.55, wrist: [172, 233, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.8, wrist: [162, 237, 90], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.05, wrist: [172, 233, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.5, wrist: [172, 233, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.9, wrist: [160, 238, 92], turn: [12.2, 56.1, -17.0], shape: 'five' },
    ],
  },
  DAD: {
    name: 'Dad', kind: 'sign', still: 0.2, length: 1.9, own: [190, 30],
    how: 'Open your hand with your fingers apart. Tap the tip of your thumb on your forehead.',
    frames: [
      { at: 0, wrist: [152, 144, 92], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.3, wrist: [152, 144, 92], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.55, wrist: [164, 139, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.8, wrist: [154, 143, 90], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.05, wrist: [164, 139, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.5, wrist: [164, 139, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.9, wrist: [152, 144, 92], turn: [12.2, 56.1, -17.0], shape: 'five' },
    ],
  },
  GRANDMA: {
    name: 'Grandma', kind: 'sign', still: 0.2, length: 2.2, view: [158, 176, 190], own: [190, 30],
    how: 'Start like Mom, with your thumb on your chin and your hand open. Move your hand forward in two small arcs.',
    frames: [
      { at: 0, wrist: [172, 233, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.4, wrist: [172, 233, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.51, flow: true, wrist: [167, 223, 90], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.62, flow: true, wrist: [163, 221, 104], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.73, flow: true, wrist: [159, 231, 117], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.84, flow: true, wrist: [155, 250, 131], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.95, flow: true, wrist: [150, 240, 145], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.06, flow: true, wrist: [146, 238, 159], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.17, flow: true, wrist: [142, 248, 172], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.28, flow: true, wrist: [138, 267, 186], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.7, wrist: [138, 267, 186], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 2.2, wrist: [172, 233, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
    ],
  },
  GRANDPA: {
    name: 'Grandpa', kind: 'sign', still: 0.2, length: 2.2, view: [150, 94, 190], own: [190, 30],
    how: 'Start like Dad, with your thumb on your forehead and your hand open. Move your hand forward in two small arcs.',
    frames: [
      { at: 0, wrist: [164, 139, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.4, wrist: [164, 139, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.51, flow: true, wrist: [159, 129, 90], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.62, flow: true, wrist: [155, 127, 104], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.73, flow: true, wrist: [151, 137, 117], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.84, flow: true, wrist: [147, 156, 131], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 0.95, flow: true, wrist: [142, 146, 145], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.06, flow: true, wrist: [138, 144, 159], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.17, flow: true, wrist: [134, 154, 172], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.28, flow: true, wrist: [130, 173, 186], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 1.7, wrist: [130, 173, 186], turn: [12.2, 56.1, -17.0], shape: 'five' },
      { at: 2.2, wrist: [164, 139, 76], turn: [12.2, 56.1, -17.0], shape: 'five' },
    ],
  },
  SISTER: {
    name: 'Sister', kind: 'sign', still: 0.2, length: 2, view: [218, 260, 202], own: [180, 40], fit: true,
    how: 'Make the letter L and put your thumb on your chin. Bring that hand down to rest on your other hand, with both index fingers pointing out.',
    frames: [
      { at: 0, wrist: [173, 233, 51], turn: [-14.7, 173.0, 84.6], shape: 'L', other: { wrist: [138, 321, 78], turn: [-33.4, 157.1, 105.7], shape: 'Z' } },
      { at: 0.45, wrist: [173, 233, 51], turn: [-14.7, 173.0, 84.6], shape: 'L', other: { wrist: [138, 321, 78], turn: [-33.4, 157.1, 105.7], shape: 'Z' } },
      { at: 1, wrist: [182, 299, 106], turn: [-17.7, 169.0, 65.6], shape: 'Z', other: { wrist: [138, 321, 78], turn: [-33.4, 157.1, 105.7], shape: 'Z' } },
      { at: 1.5, wrist: [182, 299, 106], turn: [-17.7, 169.0, 65.6], shape: 'Z', other: { wrist: [138, 321, 78], turn: [-33.4, 157.1, 105.7], shape: 'Z' } },
      { at: 2, wrist: [173, 233, 51], turn: [-14.7, 173.0, 84.6], shape: 'L', other: { wrist: [138, 321, 78], turn: [-33.4, 157.1, 105.7], shape: 'Z' } },
    ],
  },
  BROTHER: {
    name: 'Brother', kind: 'sign', still: 0.2, length: 2, view: [210, 209, 304], own: [180, 40], fit: true,
    how: 'Make the letter L and put your thumb on your forehead. Bring that hand down to rest on your other hand, with both index fingers pointing out.',
    frames: [
      { at: 0, wrist: [159, 131, 51], turn: [-14.7, 173.0, 84.6], shape: 'L', other: { wrist: [138, 321, 78], turn: [-33.4, 157.1, 105.7], shape: 'Z' } },
      { at: 0.45, wrist: [159, 131, 51], turn: [-14.7, 173.0, 84.6], shape: 'L', other: { wrist: [138, 321, 78], turn: [-33.4, 157.1, 105.7], shape: 'Z' } },
      { at: 1, wrist: [182, 299, 106], turn: [-17.7, 169.0, 65.6], shape: 'Z', other: { wrist: [138, 321, 78], turn: [-33.4, 157.1, 105.7], shape: 'Z' } },
      { at: 1.5, wrist: [182, 299, 106], turn: [-17.7, 169.0, 65.6], shape: 'Z', other: { wrist: [138, 321, 78], turn: [-33.4, 157.1, 105.7], shape: 'Z' } },
      { at: 2, wrist: [159, 131, 51], turn: [-14.7, 173.0, 84.6], shape: 'L', other: { wrist: [138, 321, 78], turn: [-33.4, 157.1, 105.7], shape: 'Z' } },
    ],
  },
  HAPPY: {
    name: 'Happy', kind: 'sign', still: 0, length: 1.6, view: [200, 286, 176], own: [180, 40], fit: true,
    how: 'Hold both hands flat in front of your chest, palms facing you. Circle them up, out and down at the same time. Smile.',
    frames: [
      { at: 0.0, flow: true, wrist: [136, 275, 73], turn: [-3.0, 180.0, 62.1], shape: 'flat', other: { wrist: [136, 315, 73], turn: [-3.1, 180.0, 74.5], shape: 'flat' } },
      { at: 0.2, flow: true, wrist: [136, 280, 85], turn: [-3.0, 180.0, 62.1], shape: 'flat', other: { wrist: [136, 321, 85], turn: [-3.1, 180.0, 74.5], shape: 'flat' } },
      { at: 0.4, flow: true, wrist: [136, 293, 91], turn: [-3.0, 180.0, 62.1], shape: 'flat', other: { wrist: [136, 333, 91], turn: [-3.1, 180.0, 74.5], shape: 'flat' } },
      { at: 0.6, flow: true, wrist: [136, 306, 85], turn: [-3.0, 180.0, 62.1], shape: 'flat', other: { wrist: [136, 346, 85], turn: [-3.1, 180.0, 74.5], shape: 'flat' } },
      { at: 0.8, flow: true, wrist: [136, 311, 73], turn: [-3.0, 180.0, 62.1], shape: 'flat', other: { wrist: [136, 351, 73], turn: [-3.1, 180.0, 74.5], shape: 'flat' } },
      { at: 1.0, flow: true, wrist: [136, 306, 60], turn: [-3.0, 180.0, 62.1], shape: 'flat', other: { wrist: [136, 346, 60], turn: [-3.1, 180.0, 74.5], shape: 'flat' } },
      { at: 1.2, flow: true, wrist: [136, 293, 55], turn: [-3.0, 180.0, 62.1], shape: 'flat', other: { wrist: [136, 333, 55], turn: [-3.1, 180.0, 74.5], shape: 'flat' } },
      { at: 1.4, flow: true, wrist: [136, 280, 60], turn: [-3.0, 180.0, 62.1], shape: 'flat', other: { wrist: [136, 321, 60], turn: [-3.1, 180.0, 74.5], shape: 'flat' } },
      { at: 1.6, flow: true, wrist: [136, 275, 73], turn: [-3.0, 180.0, 62.1], shape: 'flat', other: { wrist: [136, 315, 73], turn: [-3.1, 180.0, 74.5], shape: 'flat' } },
    ],
  },
  SAD: {
    name: 'Sad', kind: 'sign', still: 0.2, length: 2.2, face: 'sad', view: [200, 171, 243], own: [180, 40], fit: true,
    how: 'Hold both open hands in front of your face, palms facing you. Bring them straight down and look sad.',
    frames: [
      { at: 0, wrist: [143, 177, 89], turn: [-5.8, 171.5, 3.7], shape: 'five', other: { wrist: [143, 177, 89], turn: [-5.8, 171.5, 3.7], shape: 'five' } },
      { at: 0.4, wrist: [143, 177, 89], turn: [-5.8, 171.5, 3.7], shape: 'five', other: { wrist: [143, 177, 89], turn: [-5.8, 171.5, 3.7], shape: 'five' } },
      { at: 1.2, wrist: [143, 257, 89], turn: [-5.8, 171.5, 3.7], shape: 'five', other: { wrist: [143, 257, 89], turn: [-5.8, 171.5, 3.7], shape: 'five' } },
      { at: 1.7, wrist: [143, 257, 89], turn: [-5.8, 171.5, 3.7], shape: 'five', other: { wrist: [143, 257, 89], turn: [-5.8, 171.5, 3.7], shape: 'five' } },
      { at: 2.2, wrist: [143, 177, 89], turn: [-5.8, 171.5, 3.7], shape: 'five', other: { wrist: [143, 177, 89], turn: [-5.8, 171.5, 3.7], shape: 'five' } },
    ],
  },
  TIRED: {
    name: 'Tired', kind: 'sign', still: 0.2, length: 2.2, face: 'tired', view: [200, 318, 270], own: [180, 40], fit: true,
    how: 'Bend your hands and rest your fingertips on your chest. Let your hands drop while your fingertips stay in place. Look tired.',
    frames: [
      { at: 0, wrist: [88, 314, 56], turn: [-22.2, 160.7, 68.3], shape: 'bent', other: { wrist: [88, 314, 56], turn: [-22.2, 160.7, 68.3], shape: 'bent' } },
      { at: 0.5, wrist: [88, 314, 56], turn: [-22.2, 160.7, 68.3], shape: 'bent', other: { wrist: [88, 314, 56], turn: [-22.2, 160.7, 68.3], shape: 'bent' } },
      { at: 1.1, wrist: [143, 369, 62], turn: [-17.0, 172.7, 13.9], shape: 'bent', other: { wrist: [143, 369, 62], turn: [-17.0, 172.7, 13.9], shape: 'bent' } },
      { at: 1.7, wrist: [143, 369, 62], turn: [-17.0, 172.7, 13.9], shape: 'bent', other: { wrist: [143, 369, 62], turn: [-17.0, 172.7, 13.9], shape: 'bent' } },
      { at: 2.2, wrist: [88, 314, 56], turn: [-22.2, 160.7, 68.3], shape: 'bent', other: { wrist: [88, 314, 56], turn: [-22.2, 160.7, 68.3], shape: 'bent' } },
    ],
  },
  ANGRY: {
    name: 'Angry', kind: 'sign', still: 0.2, length: 2, face: 'angry', view: [200, 289, 277], own: [180, 40], fit: true,
    how: 'Curve your fingers like claws and put your fingertips on your stomach. Pull both hands up and out hard, and look angry.',
    frames: [
      { at: 0, wrist: [104, 360, 71], turn: [-3.2, 179.2, 82.4], shape: 'claw', other: { wrist: [104, 360, 71], turn: [-3.2, 179.2, 82.4], shape: 'claw' } },
      { at: 0.45, wrist: [104, 360, 71], turn: [-3.2, 179.2, 82.4], shape: 'claw', other: { wrist: [104, 360, 71], turn: [-3.2, 179.2, 82.4], shape: 'claw' } },
      { at: 0.85, wrist: [109, 280, 108], turn: [-3.0, 161.8, 9.5], shape: 'claw', other: { wrist: [109, 280, 108], turn: [-3.0, 161.8, 9.5], shape: 'claw' } },
      { at: 1.5, wrist: [109, 280, 108], turn: [-3.0, 161.8, 9.5], shape: 'claw', other: { wrist: [109, 280, 108], turn: [-3.0, 161.8, 9.5], shape: 'claw' } },
      { at: 2, wrist: [104, 360, 71], turn: [-3.2, 179.2, 82.4], shape: 'claw', other: { wrist: [104, 360, 71], turn: [-3.2, 179.2, 82.4], shape: 'claw' } },
    ],
  },
  EXCITED: {
    name: 'Excited', kind: 'sign', still: 0, length: 1.04, view: [200, 289, 228], own: [180, 40], fit: true,
    how: 'Open both hands and bend your middle fingers in toward your chest. Circle your hands up and out, one after the other. Look excited.',
    frames: [
      { at: 0.0, flow: true, wrist: [109, 307, 99], turn: [-5.9, 174.3, 48.5], shape: 'middleIn', other: { wrist: [109, 347, 99], turn: [-5.9, 174.3, 48.5], shape: 'middleIn' } },
      { at: 0.13, flow: true, wrist: [109, 313, 112], turn: [-5.9, 174.3, 48.5], shape: 'middleIn', other: { wrist: [109, 341, 86], turn: [-5.9, 174.3, 48.5], shape: 'middleIn' } },
      { at: 0.26, flow: true, wrist: [109, 327, 117], turn: [-5.9, 174.3, 48.5], shape: 'middleIn', other: { wrist: [109, 327, 81], turn: [-5.9, 174.3, 48.5], shape: 'middleIn' } },
      { at: 0.39, flow: true, wrist: [109, 341, 112], turn: [-5.9, 174.3, 48.5], shape: 'middleIn', other: { wrist: [109, 313, 86], turn: [-5.9, 174.3, 48.5], shape: 'middleIn' } },
      { at: 0.52, flow: true, wrist: [109, 347, 99], turn: [-5.9, 174.3, 48.5], shape: 'middleIn', other: { wrist: [109, 307, 99], turn: [-5.9, 174.3, 48.5], shape: 'middleIn' } },
      { at: 0.65, flow: true, wrist: [109, 341, 86], turn: [-5.9, 174.3, 48.5], shape: 'middleIn', other: { wrist: [109, 313, 112], turn: [-5.9, 174.3, 48.5], shape: 'middleIn' } },
      { at: 0.78, flow: true, wrist: [109, 327, 81], turn: [-5.9, 174.3, 48.5], shape: 'middleIn', other: { wrist: [109, 327, 117], turn: [-5.9, 174.3, 48.5], shape: 'middleIn' } },
      { at: 0.91, flow: true, wrist: [109, 313, 86], turn: [-5.9, 174.3, 48.5], shape: 'middleIn', other: { wrist: [109, 341, 112], turn: [-5.9, 174.3, 48.5], shape: 'middleIn' } },
      { at: 1.04, flow: true, wrist: [109, 307, 99], turn: [-5.9, 174.3, 48.5], shape: 'middleIn', other: { wrist: [109, 347, 99], turn: [-5.9, 174.3, 48.5], shape: 'middleIn' } },
    ],
  },
  SCARED: {
    name: 'Scared', kind: 'sign', still: 0.2, length: 2, face: 'scared', view: [200, 284, 276], own: [180, 40], fit: true,
    how: 'Start with a fist on each side of your chest. Quickly open both hands in front of your chest, palms facing you. Look scared.',
    frames: [
      { at: 0, wrist: [85, 308, 64], turn: [-13.9, 151.0, 22.3], shape: 'S', other: { wrist: [85, 326, 64], turn: [-13.9, 151.0, 22.3], shape: 'S' } },
      { at: 0.4, wrist: [85, 308, 64], turn: [-13.9, 151.0, 22.3], shape: 'S', other: { wrist: [85, 326, 64], turn: [-13.9, 151.0, 22.3], shape: 'S' } },
      { at: 0.7, wrist: [146, 281, 83], turn: [-3.0, 180.0, 71.6], shape: 'five', other: { wrist: [145, 330, 83], turn: [-3.0, 180.0, 80.8], shape: 'five' } },
      { at: 0.85, wrist: [138, 281, 83], turn: [-3.0, 180.0, 71.6], shape: 'five', other: { wrist: [137, 330, 83], turn: [-3.0, 180.0, 80.8], shape: 'five' } },
      { at: 1, wrist: [146, 281, 83], turn: [-3.0, 180.0, 71.6], shape: 'five', other: { wrist: [145, 330, 83], turn: [-3.0, 180.0, 80.8], shape: 'five' } },
      { at: 1.15, wrist: [141, 281, 83], turn: [-3.0, 180.0, 71.6], shape: 'five', other: { wrist: [140, 330, 83], turn: [-3.0, 180.0, 80.8], shape: 'five' } },
      { at: 1.6, wrist: [141, 281, 83], turn: [-3.0, 180.0, 71.6], shape: 'five', other: { wrist: [140, 330, 83], turn: [-3.0, 180.0, 80.8], shape: 'five' } },
      { at: 2, wrist: [85, 308, 64], turn: [-13.9, 151.0, 22.3], shape: 'S', other: { wrist: [85, 326, 64], turn: [-13.9, 151.0, 22.3], shape: 'S' } },
    ],
  },
  TEACHER: {
    name: 'Teacher', kind: 'sign', still: 0.2, length: 2.6, view: [200, 219, 280], own: [180, 40], fit: true,
    how: 'Pinch your fingertips together beside your head on both sides, then move both hands forward. Then hold your hands flat, palms facing each other, and move them straight down.',
    frames: [
      { at: 0, wrist: [102, 147, 51], turn: [-25.1, 96.7, 31.8], shape: 'flatO', other: { wrist: [102, 147, 51], turn: [-25.1, 96.7, 31.8], shape: 'flatO' } },
      { at: 0.35, wrist: [102, 147, 51], turn: [-25.1, 96.7, 31.8], shape: 'flatO', other: { wrist: [102, 147, 51], turn: [-25.1, 96.7, 31.8], shape: 'flatO' } },
      { at: 0.75, wrist: [89, 154, 67], turn: [4.0, 44.9, 4.0], shape: 'flatO', other: { wrist: [89, 154, 67], turn: [4.0, 44.9, 4.0], shape: 'flatO' } },
      { at: 1.25, wrist: [138, 260, 96], turn: [72.6, 58.0, -65.7], shape: 'flat', other: { wrist: [138, 260, 96], turn: [72.6, 58.0, -65.7], shape: 'flat' } },
      { at: 1.7, wrist: [138, 336, 96], turn: [72.6, 58.0, -65.7], shape: 'flat', other: { wrist: [138, 336, 96], turn: [72.6, 58.0, -65.7], shape: 'flat' } },
      { at: 2.1, wrist: [138, 336, 96], turn: [72.6, 58.0, -65.7], shape: 'flat', other: { wrist: [138, 336, 96], turn: [72.6, 58.0, -65.7], shape: 'flat' } },
      { at: 2.6, wrist: [102, 147, 51], turn: [154.9, 83.3, -148.2], shape: 'flatO', other: { wrist: [102, 147, 51], turn: [154.9, 83.3, -148.2], shape: 'flatO' } },
    ],
  },
  LEARN: {
    name: 'Learn', kind: 'sign', still: 0.2, length: 2.1, view: [188, 213, 300], own: [180, 40], fit: true,
    how: 'Hold one hand flat with the palm up. Pick something up from it with your other hand, and bring it to your forehead.',
    frames: [
      { at: 0, wrist: [136, 299, 102], turn: [-37.5, 117.2, 134.3], shape: 'loose', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
      { at: 0.4, wrist: [136, 299, 102], turn: [-37.5, 117.2, 134.3], shape: 'loose', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
      { at: 0.7, wrist: [177, 273, 123], turn: [-37.5, 117.2, 134.3], shape: 'flatO', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
      { at: 1.3, wrist: [122, 127, 75], turn: [-4.9, 125.7, 29.0], shape: 'flatO', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
      { at: 1.7, wrist: [122, 127, 75], turn: [-4.9, 125.7, 29.0], shape: 'flatO', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
      { at: 2.1, wrist: [136, 299, 102], turn: [-37.5, 117.2, 134.3], shape: 'loose', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
    ],
  },
  STUDENT: {
    name: 'Student', kind: 'sign', still: 0.2, length: 3, view: [196, 213, 300], own: [180, 40], fit: true,
    how: 'Sign Learn first. Then hold both hands flat, palms facing each other, and move them straight down.',
    frames: [
      { at: 0, wrist: [136, 299, 102], turn: [-37.5, 117.2, 134.3], shape: 'loose', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
      { at: 0.35, wrist: [136, 299, 102], turn: [-37.5, 117.2, 134.3], shape: 'loose', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
      { at: 0.6, wrist: [177, 273, 123], turn: [-37.5, 117.2, 134.3], shape: 'flatO', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
      { at: 1.1, wrist: [122, 127, 75], turn: [-4.9, 125.7, 29.0], shape: 'flatO', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
      { at: 1.3, wrist: [122, 127, 75], turn: [-4.9, 125.7, 29.0], shape: 'flatO', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
      { at: 1.55, wrist: [137, 216, 83], turn: [56.8, 72.4, -49.5], shape: 'flat', other: { wrist: [130, 289, 94], turn: [-45.6, 156.4, 59.1], shape: 'flat' } },
      { at: 1.85, wrist: [138, 260, 96], turn: [72.6, 58.0, -65.7], shape: 'flat', other: { wrist: [138, 260, 96], turn: [-107.4, 122.0, 114.3], shape: 'flat' } },
      { at: 2.2, wrist: [138, 336, 96], turn: [72.6, 58.0, -65.7], shape: 'flat', other: { wrist: [138, 336, 96], turn: [-107.4, 122.0, 114.3], shape: 'flat' } },
      { at: 2.55, wrist: [138, 336, 96], turn: [72.6, 58.0, -65.7], shape: 'flat', other: { wrist: [138, 336, 96], turn: [-107.4, 122.0, 114.3], shape: 'flat' } },
      { at: 3, wrist: [136, 299, 102], turn: [142.5, 62.8, -45.7], shape: 'loose', other: { wrist: [146, 333, 96], turn: [-111.5, 229.9, -23.7], shape: 'flat' } },
    ],
  },
  BOOK: {
    name: 'Book', kind: 'sign', still: 0.2, length: 2, view: [200, 314, 170], own: [180, 40], fit: true,
    how: 'Put your flat hands together. Open them like a book, keeping your little fingers together. Do it twice.',
    frames: [
      { at: 0, wrist: [195, 334, 67], turn: [90.0, 25.0, -90.0], shape: 'flat', other: { wrist: [195, 334, 67], turn: [90.0, 25.0, -90.0], shape: 'flat' } },
      { at: 0.3, wrist: [195, 334, 67], turn: [90.0, 25.0, -90.0], shape: 'flat', other: { wrist: [195, 334, 67], turn: [90.0, 25.0, -90.0], shape: 'flat' } },
      { at: 0.65, wrist: [182, 344, 71], turn: [112.8, 10.6, -156.4], shape: 'flat', other: { wrist: [182, 344, 71], turn: [112.8, 10.6, -156.4], shape: 'flat' } },
      { at: 0.95, wrist: [195, 334, 67], turn: [90.0, 25.0, -90.0], shape: 'flat', other: { wrist: [195, 334, 67], turn: [90.0, 25.0, -90.0], shape: 'flat' } },
      { at: 1.3, wrist: [182, 344, 71], turn: [112.8, 10.6, -156.4], shape: 'flat', other: { wrist: [182, 344, 71], turn: [112.8, 10.6, -156.4], shape: 'flat' } },
      { at: 1.65, wrist: [182, 344, 71], turn: [112.8, 10.6, -156.4], shape: 'flat', other: { wrist: [182, 344, 71], turn: [112.8, 10.6, -156.4], shape: 'flat' } },
      { at: 2, wrist: [195, 334, 67], turn: [90.0, 25.0, -90.0], shape: 'flat', other: { wrist: [195, 334, 67], turn: [90.0, 25.0, -90.0], shape: 'flat' } },
    ],
  },
  HOMEWORK: {
    name: 'Homework', kind: 'sign', still: 0.2, length: 2.1, view: [172, 251, 252], own: [180, 40], fit: true,
    how: 'Touch your cheek near your mouth with your fingertips pinched together. Then make a fist and tap it once on top of your other fist.',
    frames: [
      { at: 0, wrist: [109, 189, 71], turn: [-5.5, 122.2, 28.6], shape: 'flatO', other: { wrist: [164, 338, 83], turn: [49.6, 36.8, 32.3], shape: 'S' } },
      { at: 0.4, wrist: [109, 189, 71], turn: [-5.5, 122.2, 28.6], shape: 'flatO', other: { wrist: [164, 338, 83], turn: [49.6, 36.8, 32.3], shape: 'S' } },
      { at: 0.85, wrist: [204, 280, 115], turn: [30.4, 6.0, 4.5], shape: 'S', other: { wrist: [164, 338, 83], turn: [49.6, 36.8, 32.3], shape: 'S' } },
      { at: 1.1, wrist: [204, 306, 115], turn: [30.4, 6.0, 4.5], shape: 'S', other: { wrist: [164, 338, 83], turn: [49.6, 36.8, 32.3], shape: 'S' } },
      { at: 1.6, wrist: [204, 306, 115], turn: [30.4, 6.0, 4.5], shape: 'S', other: { wrist: [164, 338, 83], turn: [49.6, 36.8, 32.3], shape: 'S' } },
      { at: 2.1, wrist: [109, 189, 71], turn: [-5.5, 122.2, 28.6], shape: 'flatO', other: { wrist: [164, 338, 83], turn: [49.6, 36.8, 32.3], shape: 'S' } },
    ],
  },
  CLASS: {
    name: 'Class', kind: 'sign', still: 0.2, length: 2, view: [200, 273, 170], own: [180, 40], fit: true,
    how: 'Make the letter C with both hands, palms facing out. Circle them out and around until your palms face you.',
    frames: [
      { at: 0, wrist: [161, 295, 83], turn: [4.6, 53.0, 10.3], shape: 'C', other: { wrist: [161, 295, 83], turn: [4.6, 53.0, 10.3], shape: 'C' } },
      { at: 0.4, wrist: [161, 295, 83], turn: [4.6, 53.0, 10.3], shape: 'C', other: { wrist: [161, 295, 83], turn: [4.6, 53.0, 10.3], shape: 'C' } },
      { at: 0.75, wrist: [155, 299, 127], turn: [-24.3, 103.7, 35.0], shape: 'C', other: { wrist: [155, 299, 127], turn: [-24.3, 103.7, 35.0], shape: 'C' } },
      { at: 1.1, wrist: [171, 309, 119], turn: [-5.7, 172.3, 7.6], shape: 'C', other: { wrist: [171, 309, 119], turn: [-5.7, 172.3, 7.6], shape: 'C' } },
      { at: 1.6, wrist: [171, 309, 119], turn: [-5.7, 172.3, 7.6], shape: 'C', other: { wrist: [171, 309, 119], turn: [-5.7, 172.3, 7.6], shape: 'C' } },
      { at: 2, wrist: [161, 295, 83], turn: [4.6, 53.0, 10.3], shape: 'C', other: { wrist: [161, 295, 83], turn: [4.6, 53.0, 10.3], shape: 'C' } },
    ],
  },
  WATER: {
    name: 'Water', kind: 'sign', still: 0.2, length: 1.8, face: 'closed', own: [190, 30],
    how: 'Make the letter W. Tap the side of your index finger on your mouth twice.',
    frames: [
      { at: 0, wrist: [166, 253, 83], turn: [-5.6, 59.4, 10.5], shape: 'W' },
      { at: 0.3, wrist: [166, 253, 83], turn: [-5.6, 59.4, 10.5], shape: 'W' },
      { at: 0.55, wrist: [174, 249, 69], turn: [-5.6, 59.4, 10.5], shape: 'W' },
      { at: 0.8, wrist: [166, 253, 83], turn: [-5.6, 59.4, 10.5], shape: 'W' },
      { at: 1.05, wrist: [174, 249, 69], turn: [-5.6, 59.4, 10.5], shape: 'W' },
      { at: 1.4, wrist: [174, 249, 69], turn: [-5.6, 59.4, 10.5], shape: 'W' },
      { at: 1.8, wrist: [166, 253, 83], turn: [-5.6, 59.4, 10.5], shape: 'W' },
    ],
  },
  MILK: {
    name: 'Milk', kind: 'sign', still: 0.2, length: 1.8, own: [190, 30],
    how: 'Make the letter C, then squeeze it shut into a fist. Do it twice.',
    frames: [
      { at: 0, wrist: [102, 241, 81], turn: [9.5, 53.1, -3.1], shape: 'C' },
      { at: 0.3, wrist: [102, 241, 81], turn: [9.5, 53.1, -3.1], shape: 'C' },
      { at: 0.6, wrist: [102, 241, 81], turn: [9.5, 53.1, -3.1], shape: 'S' },
      { at: 0.9, wrist: [102, 241, 81], turn: [9.5, 53.1, -3.1], shape: 'C' },
      { at: 1.2, wrist: [102, 241, 81], turn: [9.5, 53.1, -3.1], shape: 'S' },
      { at: 1.45, wrist: [102, 241, 81], turn: [9.5, 53.1, -3.1], shape: 'S' },
      { at: 1.8, wrist: [102, 241, 81], turn: [9.5, 53.1, -3.1], shape: 'C' },
    ],
  },
  PIZZA: {
    name: 'Pizza', kind: 'sign', still: 0.2, length: 1.8, face: 'closed', own: [190, 30],
    how: 'Hold your fingers and thumb as if holding a slice. Bring it to your mouth twice. This sign changes from place to place.',
    frames: [
      { at: 0, wrist: [84, 164, 94], turn: [27.9, 116.3, 51.2], shape: 'pinch' },
      { at: 0.3, wrist: [84, 164, 94], turn: [27.9, 116.3, 51.2], shape: 'pinch' },
      { at: 0.55, wrist: [109, 159, 83], turn: [27.9, 116.3, 51.2], shape: 'pinch' },
      { at: 0.8, wrist: [84, 164, 94], turn: [27.9, 116.3, 51.2], shape: 'pinch' },
      { at: 1.05, wrist: [109, 159, 83], turn: [27.9, 116.3, 51.2], shape: 'pinch' },
      { at: 1.4, wrist: [109, 159, 83], turn: [27.9, 116.3, 51.2], shape: 'pinch' },
      { at: 1.8, wrist: [84, 164, 94], turn: [27.9, 116.3, 51.2], shape: 'pinch' },
    ],
  },
  APPLE: {
    name: 'Apple', kind: 'sign', still: 0.2, length: 1.7, face: 'closed', own: [190, 30],
    how: 'Make the letter X and put the knuckle of your index finger on your cheek. Twist your hand back and forth.',
    frames: [
      { at: 0, wrist: [98, 179, 61], turn: [-1.6, 42.8, 60.6], shape: 'X' },
      { at: 0.3, wrist: [98, 179, 61], turn: [-1.6, 42.8, 60.6], shape: 'X' },
      { at: 0.6, wrist: [109, 198, 64], turn: [1.5, 143.0, 58.7], shape: 'X' },
      { at: 0.9, wrist: [98, 179, 61], turn: [-1.6, 42.8, 60.6], shape: 'X' },
      { at: 1.2, wrist: [109, 198, 64], turn: [1.5, 143.0, 58.7], shape: 'X' },
      { at: 1.7, wrist: [98, 179, 61], turn: [-1.6, 42.8, 60.6], shape: 'X' },
    ],
  },
  HUNGRY: {
    name: 'Hungry', kind: 'sign', still: 0.2, length: 2, face: 'closed', view: [172, 304, 180], own: [180, 42],
    how: 'Make the letter C with your palm facing you. Move it down the middle of your chest once.',
    frames: [
      { at: 0, wrist: [133, 298, 70], turn: [-9.3, 173.4, 61.7], shape: 'C' },
      { at: 0.4, wrist: [133, 298, 70], turn: [-9.3, 173.4, 61.7], shape: 'C' },
      { at: 1.1, wrist: [133, 366, 70], turn: [-9.3, 173.4, 61.7], shape: 'C' },
      { at: 1.5, wrist: [133, 366, 70], turn: [-9.3, 173.4, 61.7], shape: 'C' },
      { at: 2, wrist: [133, 298, 70], turn: [-9.3, 173.4, 61.7], shape: 'C' },
    ],
  },
  FULL: {
    name: 'Full', kind: 'sign', still: 0.2, length: 2, face: 'closed', view: [212, 313, 223], own: [180, 40], fit: true,
    how: 'Hold one hand in a fist. Slide your other flat hand, palm down, across the top of it once.',
    frames: [
      { at: 0, wrist: [123, 307, 94], turn: [-21.4, 123.8, 102.1], shape: 'flat', other: { wrist: [111, 330, 86], turn: [-20.9, 174.0, 89.2], shape: 'S' } },
      { at: 0.4, wrist: [123, 307, 94], turn: [-21.4, 123.8, 102.1], shape: 'flat', other: { wrist: [111, 330, 86], turn: [-20.9, 174.0, 89.2], shape: 'S' } },
      { at: 1, wrist: [209, 303, 94], turn: [-21.4, 123.8, 102.1], shape: 'flat', other: { wrist: [111, 330, 86], turn: [-20.9, 174.0, 89.2], shape: 'S' } },
      { at: 1.5, wrist: [209, 303, 94], turn: [-21.4, 123.8, 102.1], shape: 'flat', other: { wrist: [111, 330, 86], turn: [-20.9, 174.0, 89.2], shape: 'S' } },
      { at: 2, wrist: [123, 307, 94], turn: [-21.4, 123.8, 102.1], shape: 'flat', other: { wrist: [111, 330, 86], turn: [-20.9, 174.0, 89.2], shape: 'S' } },
    ],
  },
  GAME: {
    name: 'Game', kind: 'sign', still: 0.2, length: 1.8, view: [200, 290, 208], own: [180, 40], fit: true,
    how: 'Make the letter A with both hands, palms facing you. Bring your knuckles together twice.',
    frames: [
      { at: 0, wrist: [119, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp', other: { wrist: [119, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp' } },
      { at: 0.3, wrist: [119, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp', other: { wrist: [119, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp' } },
      { at: 0.55, wrist: [145, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp', other: { wrist: [145, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp' } },
      { at: 0.8, wrist: [123, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp', other: { wrist: [123, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp' } },
      { at: 1.05, wrist: [145, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp', other: { wrist: [145, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp' } },
      { at: 1.4, wrist: [145, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp', other: { wrist: [145, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp' } },
      { at: 1.8, wrist: [119, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp', other: { wrist: [119, 316, 89], turn: [-8.9, 175.3, 69.5], shape: 'thumbUp' } },
    ],
  },
  MUSIC: {
    name: 'Music', kind: 'sign', still: 0, length: 1.8, view: [217, 287, 170], own: [180, 40], fit: true,
    how: 'Hold one arm out with the palm up. Swing your other flat hand back and forth above it.',
    frames: [
      { at: 0, wrist: [160, 306, 105], turn: [-19.4, 136.8, 49.6], shape: 'flat', other: { wrist: [133, 341, 78], turn: [-107.5, 227.0, -32.4], shape: 'flat' } },
      { at: 0.45, wrist: [192, 295, 105], turn: [-18.1, 141.5, 77.5], shape: 'flat', other: { wrist: [133, 341, 78], turn: [-107.5, 227.0, -32.4], shape: 'flat' } },
      { at: 0.9, wrist: [160, 306, 105], turn: [-19.4, 136.8, 49.6], shape: 'flat', other: { wrist: [133, 341, 78], turn: [-107.5, 227.0, -32.4], shape: 'flat' } },
      { at: 1.35, wrist: [192, 295, 105], turn: [-18.1, 141.5, 77.5], shape: 'flat', other: { wrist: [133, 341, 78], turn: [-107.5, 227.0, -32.4], shape: 'flat' } },
      { at: 1.8, wrist: [160, 306, 105], turn: [-19.4, 136.8, 49.6], shape: 'flat', other: { wrist: [133, 341, 78], turn: [-107.5, 227.0, -32.4], shape: 'flat' } },
    ],
  },
  MOVIE: {
    name: 'Movie', kind: 'sign', still: 0.2, length: 1.6, view: [198, 268, 170], own: [180, 40], fit: true,
    how: 'Hold one hand flat with the palm facing you. Rest the heel of your other open hand against it and shake your fingers side to side.',
    frames: [
      { at: 0, wrist: [197, 313, 92], turn: [2.9, 8.4, -8.4], shape: 'five', other: { wrist: [161, 309, 115], turn: [-5.8, 179.3, 83.1], shape: 'flat', onTop: true } },
      { at: 0.25, wrist: [195, 313, 92], turn: [2.9, 8.3, 13.6], shape: 'five', other: { wrist: [161, 309, 115], turn: [-5.8, 179.3, 83.1], shape: 'flat', onTop: true } },
      { at: 0.5, wrist: [197, 313, 92], turn: [2.9, 8.4, -8.4], shape: 'five', other: { wrist: [161, 309, 115], turn: [-5.8, 179.3, 83.1], shape: 'flat', onTop: true } },
      { at: 0.75, wrist: [195, 313, 92], turn: [2.9, 8.3, 13.6], shape: 'five', other: { wrist: [161, 309, 115], turn: [-5.8, 179.3, 83.1], shape: 'flat', onTop: true } },
      { at: 1, wrist: [197, 313, 92], turn: [2.9, 8.4, -8.4], shape: 'five', other: { wrist: [161, 309, 115], turn: [-5.8, 179.3, 83.1], shape: 'flat', onTop: true } },
      { at: 1.6, wrist: [197, 313, 92], turn: [2.9, 8.4, -8.4], shape: 'five', other: { wrist: [161, 309, 115], turn: [-5.8, 179.3, 83.1], shape: 'flat', onTop: true } },
    ],
  },
  PHONE: {
    name: 'Phone', kind: 'sign', still: 0.2, length: 1.8, own: [190, 30],
    how: 'Make the letter Y. Hold your thumb by your ear and your little finger by your mouth, like a phone. Tap it toward your face twice.',
    frames: [
      { at: 0, wrist: [91, 151, 71], turn: [3.5, 177.0, 81.3], shape: 'Y' },
      { at: 0.3, wrist: [91, 151, 71], turn: [3.5, 177.0, 81.3], shape: 'Y' },
      { at: 0.55, wrist: [103, 149, 61], turn: [3.5, 177.0, 81.3], shape: 'Y' },
      { at: 0.8, wrist: [91, 151, 71], turn: [3.5, 177.0, 81.3], shape: 'Y' },
      { at: 1.05, wrist: [103, 149, 61], turn: [3.5, 177.0, 81.3], shape: 'Y' },
      { at: 1.4, wrist: [103, 149, 61], turn: [3.5, 177.0, 81.3], shape: 'Y' },
      { at: 1.8, wrist: [91, 151, 71], turn: [3.5, 177.0, 81.3], shape: 'Y' },
    ],
  },
  PLAY: {
    name: 'Play', kind: 'sign', still: 0.2, length: 1.6, view: [200, 269, 296], own: [180, 40], fit: true,
    how: 'Make the letter Y with both hands. Twist your wrists to shake them back and forth.',
    frames: [
      { at: 0, wrist: [102, 301, 91], turn: [-11.9, 164.9, 24.0], shape: 'Y', other: { wrist: [102, 301, 91], turn: [-11.9, 164.9, 24.0], shape: 'Y' } },
      { at: 0.25, wrist: [102, 301, 91], turn: [46.2, 74.0, -24.2], shape: 'Y', other: { wrist: [102, 301, 91], turn: [46.2, 74.0, -24.2], shape: 'Y' } },
      { at: 0.5, wrist: [102, 301, 91], turn: [-11.9, 164.9, 24.0], shape: 'Y', other: { wrist: [102, 301, 91], turn: [-11.9, 164.9, 24.0], shape: 'Y' } },
      { at: 0.75, wrist: [102, 301, 91], turn: [46.2, 74.0, -24.2], shape: 'Y', other: { wrist: [102, 301, 91], turn: [46.2, 74.0, -24.2], shape: 'Y' } },
      { at: 1, wrist: [102, 301, 91], turn: [-11.9, 164.9, 24.0], shape: 'Y', other: { wrist: [102, 301, 91], turn: [-11.9, 164.9, 24.0], shape: 'Y' } },
      { at: 1.6, wrist: [102, 301, 91], turn: [-11.9, 164.9, 24.0], shape: 'Y', other: { wrist: [102, 301, 91], turn: [-11.9, 164.9, 24.0], shape: 'Y' } },
    ],
  },
  FUN: {
    name: 'Fun', kind: 'sign', still: 0.2, length: 2, view: [216, 251, 248], own: [180, 40], fit: true,
    how: 'Hold out two fingers on each hand, like the letter H. Touch your nose with one hand, then bring those fingers down onto the other two. Do it once.',
    frames: [
      { at: 0, wrist: [138, 220, 60], turn: [3.3, 151.0, 41.0], shape: 'H', other: { wrist: [103, 333, 79], turn: [-21.6, 123.7, 101.1], shape: 'H' } },
      { at: 0.45, wrist: [138, 220, 60], turn: [3.3, 151.0, 41.0], shape: 'H', other: { wrist: [103, 333, 79], turn: [-21.6, 123.7, 101.1], shape: 'H' } },
      { at: 1, wrist: [134, 311, 103], turn: [-16.2, 124.0, 103.5], shape: 'H', other: { wrist: [103, 333, 79], turn: [-21.6, 123.7, 101.1], shape: 'H' } },
      { at: 1.5, wrist: [134, 311, 103], turn: [-16.2, 124.0, 103.5], shape: 'H', other: { wrist: [103, 333, 79], turn: [-21.6, 123.7, 101.1], shape: 'H' } },
      { at: 2, wrist: [138, 220, 60], turn: [3.3, 151.0, 41.0], shape: 'H', other: { wrist: [103, 333, 79], turn: [-21.6, 123.7, 101.1], shape: 'H' } },
    ],
  },
  // -- end topic signs
};

// Flat colour with no outline. soft: the few lines inside the hand, such as between fingers.
const LOOK = {
  skin: '#c98b66', shade: '#b87855', soft: '#a5694a', line: '#74402b', nail: '#dba98b',
  hair: '#2b1a1d', hairLight: '#47302f', top: '#27364f', topLine: '#1a2740', cuff: '#1d2a42',
};

// ---------- small maths helpers ----------
const blend = (a, b, t) => Array.isArray(a) ? a.map((v, i) => blend(v, b[i], t)) : a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const rad = d => d * Math.PI / 180;
const n1 = v => v.toFixed(2);
const mixPoint = (a, b, t) => ({ x: blend(a.x, b.x, t), y: blend(a.y, b.y, t), k: blend(a.k, b.k, t) });

function project([x, y, z]) {
  const k = 900 / (900 - z);
  return { x: 200 + (x - 200) * k, y: 200 + (y - 200) * k, z, k };
}

// After tilt, twist and lean come pairs of [around, above]: around spins about the
// upright line through the wrist, above tips the top toward the viewer.
function turnPoint([x, y, z], [tilt, twist, lean, ...more]) {
  let c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt));
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(rad(twist)); s = Math.sin(rad(twist));
  [x, z] = [x * c + z * s, z * c - x * s];
  c = Math.cos(rad(lean)); s = Math.sin(rad(lean));
  [x, y] = [x * c + y * s, y * c - x * s];
  for (let i = 0; i < more.length; i += 2) {
    c = Math.cos(rad(more[i])); s = Math.sin(rad(more[i]));
    [x, z] = [x * c + z * s, z * c - x * s];
    c = Math.cos(rad(more[i + 1])); s = Math.sin(rad(more[i + 1]));
    [y, z] = [y * c - z * s, y * s + z * c];
  }
  return [x, y, z];
}

function hull(points) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = list => {
    const out = [];
    for (const p of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

// A rounded bar between two circles of different sizes.
function capsule(a, b, ra, rb) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
  if (d <= Math.abs(ra - rb) + 0.01) {
    const [c, r] = ra > rb ? [a, ra] : [b, rb];
    return `M${n1(c.x - r)} ${n1(c.y)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(-2 * r)} 0z`;
  }
  const base = Math.atan2(dy, dx), open = Math.acos((ra - rb) / d);
  const on = (c, r, angle) => `${n1(c.x + r * Math.cos(angle))} ${n1(c.y + r * Math.sin(angle))}`;
  return `M${on(a, ra, base + open)}A${n1(ra)} ${n1(ra)} 0 ${ra > rb ? 1 : 0} 1 ${on(a, ra, base - open)}`
    + `L${on(b, rb, base - open)}A${n1(rb)} ${n1(rb)} 0 ${rb > ra ? 1 : 0} 1 ${on(b, rb, base + open)}z`;
}

const stroked = (d, fill, line, width) =>
  `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${width}" stroke-linejoin="round"/>`;

// A smooth closed curve that follows a ring of points.
function smooth(points) {
  const mid = (a, b) => `${n1((a.x + b.x) / 2)} ${n1((a.y + b.y) / 2)}`;
  return `M${mid(points[points.length - 1], points[0])}`
    + points.map((p, i) => `Q${n1(p.x)} ${n1(p.y)} ${mid(p, points[(i + 1) % points.length])}`).join('') + 'z';
}

// ---------- soft outlines ----------
// Shapes are described by distance: negative inside, positive outside. Mixing
// distances rounds off the corners where two shapes meet, the way skin does.
const melt = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k / 4;
};

function barDistance(x, y, { a, b, ra, rb }) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a.x - dx * t, y - a.y - dy * t) - (ra + (rb - ra) * t);
}

function polygonDistance(x, y, points) {
  let best = Infinity, inside = false;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    best = Math.min(best, barDistance(x, y, { a, b, ra: 0, rb: 0 }));
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  });
  return inside ? -best : best;
}

// The overlap of two shapes, with its corners rounded off.
const trim = (a, b, k) => -melt(-a, -b, k);

// Evens out small wobbles. Each pass pulls points toward their neighbours, then
// pushes back by the same amount so fingertips keep their size.
function relax(ring, passes) {
  const nudge = amount => ring.map((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length];
    return { x: p.x + amount * ((a.x + b.x) / 2 - p.x), y: p.y + amount * ((a.y + b.y) / 2 - p.y) };
  });
  for (let n = 0; n < passes; n++) { ring = nudge(0.6); ring = nudge(-0.62); }
  return ring;
}

// Walks around the edge of a distance shape and returns it as a smooth path.
function outlineOf(distance, box, step, gap = false) {
  const cols = Math.ceil((box.x2 - box.x1) / step) + 1, rows = Math.ceil((box.y2 - box.y1) / step) + 1;
  const grid = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) grid.push(distance(box.x1 + i * step, box.y1 + j * step));
  const next = new Map(), spot = new Map();
  // Crossing points are named by the grid edge they sit on.
  const cross = (i1, j1, i2, j2) => {
    const n1 = j1 * cols + i1, n2 = j2 * cols + i2, key = Math.min(n1, n2) * 2 + (i1 === i2 ? 1 : 0);
    const t = grid[n1] / (grid[n1] - grid[n2]);
    spot.set(key, { x: box.x1 + (i1 + (i2 - i1) * t) * step, y: box.y1 + (j1 + (j2 - j1) * t) * step });
    return key;
  };
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    const inside = corners.map(([c, r]) => grid[r * cols + c] < 0);
    const enter = [], leave = [];
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      if (inside[e] !== inside[f]) (inside[e] ? leave : enter).push([e, cross(...corners[e], ...corners[f])]);
    }
    for (const [e, key] of leave) {
      const match = enter.length > 1 ? enter.find(([f]) => f === (e + 3) % 4) : enter[0];
      next.set(key, match[1]);
    }
  }
  const rings = [];
  while (next.size) {
    const start = next.keys().next().value, ring = [];
    let key = start;
    while (next.has(key)) { const to = next.get(key); ring.push(spot.get(key)); next.delete(key); key = to; }
    rings.push(ring);
  }
  // Smaller rings are usually slivers between fingers, so they are kept only for shapes with a real gap.
  const area = ring => Math.abs(ring.reduce((sum, p, i) => sum + p.x * ring[(i + 1) % ring.length].y - ring[(i + 1) % ring.length].x * p.y, 0) / 2);
  rings.sort((a, b) => area(b) - area(a));
  return rings.filter((ring, i) => i === 0 || (gap && area(ring) > 14)).map(ring => smooth(relax(ring, 24))).join('');
}

function boxAround(bars, pad) {
  const all = bars.flatMap(b => [[b.a, b.ra], [b.b, b.rb]]);
  return {
    x1: Math.min(...all.map(([p, r]) => p.x - r)) - pad, x2: Math.max(...all.map(([p, r]) => p.x + r)) + pad,
    y1: Math.min(...all.map(([p, r]) => p.y - r)) - pad, y2: Math.max(...all.map(([p, r]) => p.y + r)) + pad,
  };
}

// Turns a few joints into a gently curved line of points.
function curveThrough(points, steps) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[i - 1] || points[i], points[i], points[i + 1], points[i + 2] || points[i + 1]];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push(b.map((v, n) => 0.5 * (2 * v + (c[n] - a[n]) * t + (2 * a[n] - 5 * v + 4 * c[n] - d[n]) * t * t + (3 * v - a[n] - 3 * c[n] + d[n]) * t ** 3)));
    }
  }
  return [...out, points[points.length - 1]];
}

// ---------- pose at a moment in time ----------
const latestPose = {}; // the full view and close-up ask for the same moment, so work it out once
function poseAt(signId, time) {
  if (latestPose[signId]?.time !== time) latestPose[signId] = { time, pose: workOutPose(signId, time) };
  return latestPose[signId].pose;
}

function workOutPose(signId, time) {
  const { frames, length } = SIGNS[signId];
  const t = frames.length > 1 ? time % length : 0;
  let i = 0;
  while (i < frames.length - 2 && t >= frames[i + 1].at) i++;
  const a = frames[i], b = frames[i + 1] || a;
  const k = a === b ? 0 : (b.flow ? v => v : ease)(Math.min(1, (t - a.at) / (b.at - a.at)));
  const pose = mixHands(a, b, k);
  if (a.other) pose.other = mixHands(a.other, b.other, k);
  return pose;
}

function mixHands(a, b, k) {
  const from = SHAPES[a.shape], to = SHAPES[b.shape];
  return {
    onTop: b.onTop,
    wrist: blend(a.wrist, b.wrist, k),
    turn: blend(a.turn, b.turn, k),
    bend: blend(from.bend, to.bend, k),
    spread: blend(from.spread, to.spread, k),
    thumb: blend(from.thumb, to.thumb, k),
    thumbUnder: to.thumbUnder || 0,
    crossed: to.crossed,
    gap: to.gap,
  };
}

// ---------- hand ----------
const edges = new WeakMap(); // finished hand outlines, by pose
let clipCount = 0;

function drawHand(pose, look, overFace = false, overHand = false) {
  const arm = armPoints(pose);
  const place = p => {
    const [x, y, z] = turnPoint(p, pose.turn);
    return project([pose.wrist[0] + x * HAND_SCALE, pose.wrist[1] - y * HAND_SCALE, pose.wrist[2] + z * HAND_SCALE]);
  };
  const size = (p, r) => r * HAND_SCALE * p.k;
  const palmFacesUs = turnPoint([0, 0, 1], pose.turn)[2] > 0;
  const flatOn = turnPoint([0, 0, 1], pose.turn)[2] > 0.9; // palm straight at us, so the backs of folded fingers are hidden
  const palmZ = place([0, 50, 0]).z;
  const digits = []; // every finger and thumb bone, for the outer edge
  const bar = (a, b, ra, rb) => capsule(a, b, size(a, ra), size(b, rb));
  const bone = (a, b, ra, rb) => {
    digits.push({ a, b, ra: size(a, ra), rb: size(b, rb) });
    return bar(a, b, ra, rb);
  };
  const parts = []; // { z, d: shape, over: details drawn on top }
  let seams = '';
  const patch = d => `<path d="${d}" fill="${look.skin}"/>`;

  // A nail sits on the back of the last bone, so it shows only when that side faces us.
  const nail = (from, to, back, r, start = 0.55) => {
    if (turnPoint(back, pose.turn)[2] < 0.25) return '';
    const mid = place(blend(from, to, start)), tip = place(blend(from, to, 1.08));
    return `<path d="${capsule(mid, tip, size(mid, r * 0.56), size(tip, r * 0.56))}" fill="${look.nail}"/>`;
  };

  const lift = i => (palmFacesUs && i < pose.thumbUnder ? 200 : 0); // these fingers lie over the thumb
  const open = []; // screen joints of each straight finger
  FINGERS.forEach((finger, i) => {
    const side = Math.tan(rad(pose.spread[i]));
    const joints = [[...finger.at, 0]];
    let angle = 0;
    finger.bones.forEach((length, j) => {
      angle += pose.bend[i][j];
      const [x, y, z] = joints[j];
      joints.push([x - side * length * Math.cos(rad(angle)), y + length * Math.cos(rad(angle)), z + length * Math.sin(rad(angle))]);
    });
    const p = joints.map(place), r = finger.r;
    const bars = [bone(p[0], p[1], r * 1.04, r), bone(p[1], p[2], r, r * 0.94), bone(p[2], p[3], r * 0.94, r * 0.76)];
    const tipNail = nail(joints[2], joints[3], [0, Math.sin(rad(angle)), -Math.cos(rad(angle))], r, pose.bend[i][1] > 55 ? 0.82 : 0.55);

    if (pose.bend[i][1] > 55) { // folded finger: the front half can sit over the back half
      // The front half is one smooth shape with a blunt tip.
      const middle = curveThrough([1, 2, 3].map(j => [p[j].x, p[j].y, size(p[j], r * [1.02, 1.04, 0.98][j - 1])]), 4).map(([x, y, w]) => ({ x, y, w }));
      const front = middle.slice(1).map((b, j) => capsule(middle[j], b, middle[j].w, b.w));
      // From behind, folded fingers sit beyond the palm and any straight finger.
      const depth = z => palmFacesUs ? z : Math.min(z, palmZ - 0.3 + (z - palmZ) * 0.001);
      parts.push({ z: depth((p[0].z + p[1].z) / 2), d: [bars[0]], over: '', quiet: flatOn });
      parts.push({ z: depth((p[1].z + p[2].z + p[3].z) / 3) + lift(i), d: front, over: tipNail, quiet: !palmFacesUs, shadow: palmFacesUs });
    } else {
      // Open fingers go just behind the palm so their bases tuck in.
      // A finger pointing well forward goes in front of the palm.
      const middle = (p[0].z + p[3].z) / 2, forward = p[3].z - p[0].z > 25;
      parts.push({ z: forward ? middle : Math.min(middle, palmZ - 0.1) + (middle - palmZ) * 0.001, d: bars, over: palmFacesUs ? '' : tipNail, quiet: !forward && !(pose.crossed && i === 0) });
      open[i] = { p, r };
      const inside = place([finger.at[0], finger.at[1] - 14, 0]), out = place(blend(joints[0], joints[1], 0.26));
      seams += patch(bar(inside, out, r * 1.25, r * 1.2));
    }
  });

  const line = points => `<path d="M${points.map(p => `${n1(p.x)} ${n1(p.y)}`).join('L')}" fill="none" stroke="${look.soft}" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/>`;
  for (let i = 0; i < 3; i++) {
    const [f, g] = [open[i], open[i + 1]];
    if (!f || !g) continue;
    const between = [];
    // Follow one finger and find the closest spot on the next. Stop where they part.
    for (const [j, t] of [[0, 0.32], [0, 0.65], [0, 1], [1, 0.5], [1, 1], [2, 0.3], [2, 0.6]]) {
      const a = mixPoint(f.p[j], f.p[j + 1], t);
      let b = g.p[0], gap = Infinity;
      for (let n = 0; n <= 30; n++) {
        const c = mixPoint(g.p[Math.min(2, Math.floor(n / 10))], g.p[Math.min(2, Math.floor(n / 10)) + 1], n === 30 ? 1 : n % 10 / 10);
        const d = Math.hypot(a.x - c.x, a.y - c.y);
        if (d < gap) { gap = d; b = c; }
      }
      if (gap > size(a, f.r) + size(b, g.r) + 0.6) break;
      between.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    }
    if (between.length > 1) seams += line(between);
  }

  const palm = hull(PALM.flatMap(([x, y]) => [place([x, y, -6]), place([x, y, 6])]));
  const palmRound = size(palm[0], 4);
  const palmBars = PALM_BONES.map(({ from, r }, i) => {
    const a = place([...from, 0]), b = place([...FINGERS[i].at, 0]);
    return { a, b, ra: size(a, r), rb: size(b, FINGERS[i].r * 1.04) };
  });
  const palmSide = curveThrough(PALM_SIDE, 5);
  palmSide.slice(1).forEach((b, i) => {
    const a = palmSide[i], from = place([a[0], a[1], 0]), to = place([b[0], b[1], 0]);
    palmBars.push({ a: from, b: to, ra: size(from, a[2]), rb: size(to, b[2]) });
  });
  parts.push({ z: palmZ, d: [smooth(palm), ...palmBars.map(b => capsule(b.a, b.b, b.ra, b.rb))], over: seams, quiet: true });
  const fingerBones = [...digits, ...palmBars]; // digits holds only fingers until the thumb is added below
  const thumbStart = digits.length;

  const thumbLine = curveThrough(pose.thumb.map((p, i) => [...p, [16, 13.8, 12, 9][i]]), 4);
  const t = thumbLine.map(([x, y, z]) => place([x, y, z]));
  const thumbZ = t.slice(4).reduce((sum, p) => sum + p.z, 0) / (t.length - 4);
  const foldedThumb = pose.thumb[3][0] < 20;
  // An open thumb gets one line, along the side that faces the palm.
  const centre = place([0, 60, 0]);
  const crease = t.slice(3, 11).map((p, i) => {
    const before = t[i + 2], after = t[i + 4], d = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    let nx = -(after.y - before.y) / d, ny = (after.x - before.x) / d;
    if (nx * (centre.x - p.x) + ny * (centre.y - p.y) < 0) { nx = -nx; ny = -ny; }
    const reach = size(p, thumbLine[i + 3][3]);
    return { x: p.x + nx * reach, y: p.y + ny * reach };
  });
  parts.push({
    // From the back of the hand, the thumb sits behind the palm.
    z: palmFacesUs ? thumbZ + (pose.thumbUnder ? 100 : 0) : Math.min(thumbZ, palmZ - 0.05),
    quiet: !foldedThumb || !palmFacesUs,
    d: t.slice(1).map((p, i) => bone(t[i], p, thumbLine[i][3], thumbLine[i + 1][3])),
    // The patch blends the base of the thumb into the palm.
    over: t.slice(0, 3).map((p, i) => patch(bar(p, t[i + 1], thumbLine[i][3] + 5, thumbLine[i + 1][3] + 3.5))).join('')
      + (foldedThumb || !palmFacesUs ? '' : line(crease)) + nail(pose.thumb[2], pose.thumb[3], foldedThumb ? [0, 0.6, 0.8] : [0.6, 0, -0.8], 9),
  });

  // From behind, the base of the thumb covers any fingertips folded in beyond it.
  if (!palmFacesUs) parts.push({ z: palmZ + 0.01, d: [], quiet: true, over: patch(bar(place([18, 30, 0]), place([29, 70, 0]), 21, 17)) + t.slice(0, foldedThumb ? 8 : 5).map((p, i) => patch(bar(p, t[i + 1], thumbLine[i][3] + 5, thumbLine[i + 1][3] + 4))).join('') });

  // The wrist runs back from the palm and stops at the end of the sleeve.
  const wrist = { a: project(pose.wrist), b: arm.cuff, ra: 12.4 * arm.w.k, rb: 12.2 * arm.cuff.k };
  const pastCuff = (x, y) => (arm.cuff.x - x) * arm.dir.x + (arm.cuff.y - y) * arm.dir.y;
  const nearest = (x, y, bars) => bars.reduce((best, bar) => Math.min(best, barDistance(x, y, bar)), Infinity);
  const thumbBones = digits.slice(thumbStart);
  const distance = (x, y) => {
    const hand = Math.min(nearest(x, y, fingerBones), polygonDistance(x, y, palm) - palmRound);
    const withThumb = melt(hand, nearest(x, y, thumbBones), 3);
    return melt(withThumb, Math.max(barDistance(x, y, wrist), pastCuff(x, y)), 17);
  };
  if (!edges.has(pose)) edges.set(pose, outlineOf(distance, boxAround([...digits, wrist, ...palm.map(p => ({ a: p, b: p, ra: palmRound, rb: palmRound }))], 6), 1.4, pose.gap));
  const edge = edges.get(pose), clip = `hand-${clipCount++}`;

  parts.sort((a, b) => a.z - b.z);
  // Everything inside the hand is clipped to the smooth outer edge.
  return `<clipPath id="${clip}"><path d="${edge}"/></clipPath>` + patch(edge)
    + `<g clip-path="url(#${clip})">` + parts.map(p => (p.shadow ? `<g transform="translate(0 1.8)">${p.d.map(d => stroked(d, look.shade, look.shade, 2.4)).join('')}</g>` : '') + (p.quiet ? '' : p.d.map(d => stroked(d, look.soft, look.soft, 1.9)).join('')) + p.d.map(patch).join('') + p.over).join('')
    // Wipe lines that run along the rim, so only the inside ones stay.
    + `<path d="${edge}" fill="none" stroke="${look.skin}" stroke-width="2.6"/></g>`
    // Skin on skin needs an edge, so the hand gets one only where it crosses the face.
    + (overHand ? `<path d="${edge}" fill="none" stroke="${look.soft}" stroke-width="1.5"/>` : overFace ? `<path d="${edge}" fill="none" stroke="${look.soft}" stroke-width="1.6" clip-path="url(#face)"/>` : '');
}

// ---------- arm ----------
const SHOULDER = [124, 268, 0], UPPER = 112, FORE = 108;

function findElbow(wrist) {
  const reach = wrist.map((v, i) => v - SHOULDER[i]);
  const d = Math.min(Math.hypot(...reach), UPPER + FORE - 1);
  const u = reach.map(v => v / Math.hypot(...reach));
  const along = (UPPER ** 2 - FORE ** 2 + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, UPPER ** 2 - along ** 2));
  const hint = [-0.45, 1, -0.1]; // elbows hang down and slightly out
  const dot = hint.reduce((s, v, i) => s + v * u[i], 0);
  const side = hint.map((v, i) => v - dot * u[i]), len = Math.hypot(...side);
  return SHOULDER.map((v, i) => v + u[i] * along + side[i] / len * out);
}

// Where the arm is on screen. dir points along the forearm toward the hand.
function armPoints(pose) {
  const elbow = pose.elbow || findElbow(pose.wrist);
  const e = project(elbow), w = project(pose.wrist), cuff = project(blend(elbow, pose.wrist, 0.87));
  const length = Math.hypot(w.x - e.x, w.y - e.y) || 1;
  return { s: project(SHOULDER), e, w, cuff, dir: { x: (w.x - e.x) / length, y: (w.y - e.y) / length } };
}

// The close-up leaves out the upper arm so only the hand and forearm show.
function drawArm(pose, look, forearmOnly = false) {
  const { s, e, w, cuff, dir } = armPoints(pose);
  const along = (n, side) => ({ x: cuff.x + dir.x * n - dir.y * side, y: cuff.y + dir.y * n + dir.x * side });
  const k = cuff.k, band = 9 * k;
  const upper = { a: s, b: e, ra: 22, rb: 18 * e.k };
  const fore = { a: e, b: along(-band, 0), ra: 18 * e.k, rb: 16 * k };
  const pastBand = (x, y) => (x - cuff.x) * dir.x + (y - cuff.y) * dir.y + band - 1.5;
  const distance = (x, y) => {
    const cut = trim(barDistance(x, y, fore), pastBand(x, y), 7);
    return forearmOnly ? cut : melt(barDistance(x, y, upper), cut, 16);
  };
  const sleeve = outlineOf(distance, boxAround(forearmOnly ? [fore] : [upper, fore], 8), 3);
  const at = (n, side) => { const p = along(n, side); return `${n1(p.x)} ${n1(p.y)}`; };
  const wide = 14.6 * k, ribs = [-0.6, -0.2, 0.2, 0.6].map(f => `M${at(-band + 1, wide * f)}L${at(-1, wide * f * 0.96)}`).join('');
  return stroked(sleeve, look.top, look.topLine, 1.3)
    // Blend the top of the sleeve into the shoulder.
    + (forearmOnly ? '' : `<circle cx="${n1(s.x + 5)}" cy="${n1(s.y + 1)}" r="23.5" fill="${look.top}"/>`)
    // Ribbed cuff with an open end that the wrist comes out of.
    + `<path d="M${at(-band, -wide)}L${at(0, -wide * 0.94)}Q${at(1.8, 0)} ${at(0, wide * 0.94)}L${at(-band, wide)}Q${at(-band + 1.8, 0)} ${at(-band, -wide)}z" fill="${look.cuff}" stroke="${look.cuff}" stroke-width="2.4" stroke-linejoin="round"/>`
    + `<path d="${ribs}" stroke="${look.top}" stroke-width="1.1" stroke-linecap="round"/>`;
}

// ---------- body and face ----------
const FACE = 'M153 112c0-32 20-48 47-48s47 16 47 48c0 24-2 40-11 54-9 13-22 22-36 22s-27-9-36-22c-9-14-11-30-11-54z';

// Faces: the eyebrows, then the mouth.
const SMILE = `<path d="M187 160c8 3 18 3 26 0-1 10-7 14-13 14s-12-4-13-14z" fill="#8c3f38"/>
  <path d="M189 161c7 2.500 15 2.500 22 0-.5 3-1.500 4-2.500 5-5 1.500-12 1.500-17 0-1-1-2-2-2.500-5z" fill="#fff"/>`;
const mouthLine = d => `<path d="${d}" fill="none" stroke="#8c3f38" stroke-width="3" stroke-linecap="round"/>`;
const FACES = {
  smile: ['M171 119c5-4 11-5 17-3M212 116c6-2 12-1 17 3', SMILE],
  closed: ['M171 119c5-4 11-5 17-3M212 116c6-2 12-1 17 3', mouthLine('M189 163c7 5 15 5 22 0')],
  firm: ['M171 117c6-2 12-1 17 2M212 119c5-3 11-4 17-2', mouthLine('M190 166h20')],
  ask: ['M170 116c6-1 12 1 18 6M212 122c6-5 12-7 18-6', mouthLine('M191 167c6-2 12-2 18 0')],
  sad: ['M170 122c5-3 11-8 17-11M213 111c6 3 12 8 17 11', mouthLine('M188 170c7-8 17-8 24 0')],
  tired: ['M170 121c5-2 11-4 17-5M213 116c6 1 12 3 17 5', '<ellipse cx="200" cy="167" rx="7" ry="4" fill="#8c3f38"/>'],
  angry: ['M170 113c7 0 13 4 19 10M211 123c6-6 12-10 19-10', mouthLine('M188 169c7-5 17-5 24 0')],
  scared: ['M170 114c5-6 11-9 17-9M213 105c6 0 12 3 17 9', '<ellipse cx="200" cy="167" rx="8" ry="6" fill="#8c3f38"/>'],
  sorry: ['M171 121c5-3 10-6 16-8M213 113c6 2 11 5 16 8', mouthLine('M190 168c6-5 14-5 20 0')],
};

function drawBody(look, bothArms = false, face = 'smile') {
  const [brows, mouth] = FACES[face];
  const curve = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eye = x => `<ellipse cx="${x}" cy="135" rx="5.6" ry="7" fill="${look.hair}"/><circle cx="${x + 2}" cy="132" r="2" fill="#fff"/>`;
  return `
  <clipPath id="face"><path d="${FACE}"/><path d="M184 174v56h32v-56z"/></clipPath>
  <path d="M200 36c-44 0-64 32-62 76 1 30-8 52-14 78-6 24-2 44 6 58h140c8-14 12-34 6-58-6-26-15-48-14-78 2-44-18-76-62-76z" fill="${look.hair}"/>
  ${curve('M135 180c-5 18-7 28-5 44M265 180c5 18 7 28 5 44', look.hairLight, 2.4)}
  <path d="M158 226c2-16 16-22 42-22s40 6 42 22c-8 16-24 22-42 22s-34-6-42-22z" fill="${look.topLine}"/>
  <path d="M184 174v44c0 16 32 16 32 0v-44z" fill="${look.skin}"/>
  <path d="M184 184c9 12 23 12 32 0v8c-8 14-24 14-32 2z" fill="${look.shade}"/>
  <path d="M166 218c-10 12-28 16-43 25-19 11-23 32-22 66 1 40 10 62 8 100v190h182V409c-2-38 7-60 8-100 1-34-3-55-22-66-15-9-33-13-43-25-4 18-18 26-34 26s-30-8-34-26z" fill="${look.top}"/>
  ${curve('M166 219c4 17 18 25 34 25s30-8 34-25', look.topLine, 2.4)}
  ${bothArms ? '' : curve('M275 300c3 40-3 70-4 110v190', look.topLine, 2)}
  <path d="${FACE}" fill="${look.skin}"/>
  <path d="M146 160c-13-70 9-118 56-118 46 0 65 48 52 118-3-34-13-60-40-86-14 24-54 38-68 86z" fill="${look.hair}"/>
  ${curve('M208 58c-10 16-30 26-42 42M218 60c12 9 20 20 25 32', look.hairLight, 2.2)}
  ${curve(brows, look.hair, 2.6)}
  ${eye(179)}${eye(221)}
  ${curve('M185 129c-4-4-11-3-14 4M215 129c4-4 11-3 14 4', look.hair, 2)}
  <ellipse cx="168" cy="151" rx="9" ry="5.5" fill="#e0705a" opacity=".3"/><ellipse cx="232" cy="151" rx="9" ry="5.5" fill="#e0705a" opacity=".3"/>
  ${curve('M197.500 149c1.500 2 3.500 2 5 0', look.soft, 2)}
  ${mouth}`;
}

// ---------- what pages use ----------
// Signs are stored right-handed. For a left-handed learner the whole picture is mirrored.
let signingHand = 'left';
const handLabel = () => signingHand === 'left' ? 'Left hand' : 'Right hand';
const mirrored = (svg, middle) => signingHand === 'left' ? `<g transform="translate(${n1(middle * 2)} 0) scale(-1 1)">${svg}</g>` : svg;

// One or both arms. The second one is drawn as a right arm and flipped to the other side.
function drawArms(pose, look, closeup) {
  const one = (p, top = false) => drawArm(p, look, closeup) + drawHand(p, look, !closeup, top);
  if (!pose.other) return one(pose);
  const under = !pose.other.onTop; // the top hand gets a thin edge so the two stay apart
  const second = `<g transform="translate(400 0) scale(-1 1)">${one(pose.other, !under)}</g>`;
  return under ? second + one(pose, true) : one(pose) + second;
}

function personSVG(signId, time, look = LOOK) {
  const pose = poseAt(signId, time);
  return `<svg viewBox="-24 14 420 420" role="img" aria-label="Person signing ${SIGNS[signId].name}">${mirrored(drawBody(look, !!pose.other, SIGNS[signId].face) + drawArms(pose, look, false), 186)}</svg>`;
}

// The signer's own view of their hand: from behind, a little above, and from the
// thumb side, because their eyes are nearer the middle of the body than the hand is.
const OWN_VIEW = [210, 16];
function ownView(pose, [px, py], eyes = OWN_VIEW) {
  const move = ([x, y, z]) => {
    const [a, b, c] = turnPoint([x - px, py - y, z - 80], [0, 0, 0, ...eyes]);
    return [px + a, py - b, 80 + c];
  };
  return { ...pose, wrist: move(pose.wrist), elbow: move(findElbow(pose.wrist)), turn: [...pose.turn, ...eyes],
    other: pose.other && ownView(pose.other, [px, py], eyes) };
}

// The close-up follows the hand, so it shows the shape while the full view shows the movement.
// Letters that move get a fixed close-up instead, so their path can be seen.
const fitted = {};
function fitBoth(signId, own) {
  const { frames, view, own: eyes } = SIGNS[signId], spots = [];
  frames.forEach(f => {
    const both = mixHands(f, f, 0);
    both.other = mixHands(f.other, f.other, 0);
    const seen = own ? ownView(both, view, eyes) : both;
    [seen, seen.other].forEach((hand, second) => {
      const tips = FINGERS.map(({ at, bones }, i) => { // roughly where each fingertip is
        const bend = rad(hand.bend[i][0] + hand.bend[i][1] / 2), length = bones[0] + bones[1] + bones[2];
        return [at[0] - length * Math.tan(rad(hand.spread[i])), at[1] + length * Math.cos(bend), length * Math.sin(bend)];
      });
      [[0, 0, 0], hand.thumb[3], ...tips].forEach(p => {
        const [x, y, z] = turnPoint(p, hand.turn);
        const spot = project([hand.wrist[0] + x * HAND_SCALE, hand.wrist[1] - y * HAND_SCALE, hand.wrist[2] + z * HAND_SCALE]);
        spots.push([second ? 400 - spot.x : spot.x, spot.y]);
      });
    });
  });
  const [x1, y1] = [0, 1].map(i => Math.min(...spots.map(s => s[i]))), [x2, y2] = [0, 1].map(i => Math.max(...spots.map(s => s[i])));
  return [(x1 + x2) / 2, (y1 + y2) / 2, Math.max(x2 - x1, y2 - y1) + 50];
}

function closeupSVG(signId, time, look = LOOK, own = false) {
  let pose = poseAt(signId, time);
  if (own) pose = ownView(pose, SIGNS[signId].view || pose.wrist, SIGNS[signId].own);
  const [x, y] = turnPoint([14, 84, 20], pose.turn);
  const view = SIGNS[signId].fit ? fitted[signId + own] ||= fitBoth(signId, own) : SIGNS[signId].view;
  const c = view ? { x: view[0], y: view[1] } : project([pose.wrist[0] + x * HAND_SCALE, pose.wrist[1] - y * HAND_SCALE, pose.wrist[2]]);
  const box = view ? view[2] : 146;
  return `<svg viewBox="${n1(c.x - box / 2)} ${n1(c.y - box / 2)} ${box} ${box}" role="img" aria-label="Close-up of the ${handLabel().toLowerCase()}">${mirrored(drawArms(pose, look, true), c.x)}</svg>`;
}

// Spells a word with the letters above. Each letter holds, then the hand rests before it starts over.
const LETTER_TIME = 1.25;
function spellSign(word) {
  const frames = [...word].flatMap((c, i) => {
    const { turn, shape, ...first } = SIGNS[c].frames[0];
    const wrist = turn[2] > 45 ? [94, 240, 100] : first.wrist; // letters that point sideways need room
    return [{ at: i * LETTER_TIME, wrist, turn, shape }, { at: i * LETTER_TIME + 0.9, wrist, turn, shape }];
  });
  const end = word.length * LETTER_TIME, rest = { wrist: [82, 440, 70], turn: UP.turn, shape: 'flat' };
  frames.push({ at: end, ...rest }, { at: end + 0.5, ...rest }, { ...frames[0], at: end + 0.9 });
  return { name: word[0] + word.slice(1).toLowerCase(), kind: 'spell', letters: word.length, still: 0, length: end + 0.9, view: [104, 214, 188], frames };
}
