/* Übung: Bankdrücken mit Langhantel. Modell liegt auf der Flachbank (Körper um 90° gekippt),
   Füße stehen per IK fest am Boden, die Hände folgen der Stange. */
FA.registerExercise({
  id: 'bankdruecken',
  name: 'Bankdrücken',
  equip: 'Langhantel & Flachbank',
  breathShift: 0.22, sway: 0.25,
  duration: 4.4,
  camera: { yaw: 40, pitch: 22 },
  track: 'bar',
  floor: [0, 0, 0], floorR: 110,
  shadows: [[[0, 40, -18], 40, 0.5], [[0, 40, 22], 34, 0.45]],
  tempo: '2 s absenken · kurz aufsetzen · 1,5 s drücken',
  muscles: { primary: ['chest'], secondary: ['triceps', 'frontdelt', 'forearms'] },
  cues: [
    'Schulterblätter zusammen und nach unten ziehen, leichtes Hohlkreuz.',
    'Stange kontrolliert auf die untere Brust absenken.',
    'Ellenbogen etwa 45–70° vom Körper, nicht ganz seitlich abspreizen.',
    'Füße fest im Boden, Gesäß bleibt auf der Bank.'
  ],
  phases: [
    { t: 0, name: 'Ausgangsposition', desc: 'Arme gestreckt, Stange über den Schultern.' },
    { t: 0.06, name: 'Absenken', desc: 'Exzentrisch: Stange in einem leichten Bogen zur Brust.' },
    { t: 0.46, name: 'Brustkontakt', desc: 'Stange berührt kurz die untere Brust, Spannung bleibt.' },
    { t: 0.53, name: 'Drücken', desc: 'Konzentrisch: Stange kraftvoll zurück über die Schultern.' },
    { t: 0.92, name: 'Lockout', desc: 'Arme gestreckt, Ellenbogen nicht überstrecken.' }
  ],
  base: {
    root: { p: [0, 57, 24], pitch: -90 },
    spine: { lumbar: -6, thorax: 1 },
    neck: { pitch: 4 },
    bar: { p: [0, 108, -26], axis: [1, 0, 0] },
    arms: { both: { mode: 'ik', target: 'bar', gripW: 41, pole: [0.75, -0.55, 0.35], palm: [0, 0, 1], protract: -2 } },
    legs: { both: { target: [27, 9.5, 62], toeOut: 18, pole: [0.5, 1, 0.5] } },
    act: { chest: 0.3, triceps: 0.45, frontdelt: 0.3, forearms: 0.3, abs: 0.2, quads: 0.15, glutes: 0.1, upperback: 0.25 }
  },
  keys: [
    { t: 0, pose: {} },
    { t: 0.06, pose: {} },
    { t: 0.26, stop: false, pose: { bar: { p: [0, 95, -19] }, act: { chest: 0.65, triceps: 0.35, frontdelt: 0.5 } } },
    { t: 0.46, pose: { bar: { p: [0, 73, -12.5] }, act: { chest: 0.85, triceps: 0.4, frontdelt: 0.6 } } },
    { t: 0.53, pose: { bar: { p: [0, 73.3, -12.8] }, act: { chest: 1, triceps: 0.65, frontdelt: 0.75 } } },
    { t: 0.72, stop: false, pose: { bar: { p: [0, 96, -20.5] }, act: { chest: 1, triceps: 0.85, frontdelt: 0.7 } } },
    { t: 0.92, pose: { act: { chest: 0.45, triceps: 0.7 } } }
  ],
  scene(rig, pose, B) {
    return [...B.bench(-78, 40, 43, 15), ...B.barbell(rig.bar.c, rig.bar.axis)];
  }
});
