/* Übung: Kreuzheben (klassisch) mit Langhantel. Die Stange bewegt sich senkrecht über der Fußmitte,
   die Hände hängen per IK an der Stange, Hüfte und Knie strecken gemeinsam. */
FA.registerExercise({
  id: 'kreuzheben',
  name: 'Kreuzheben',
  equip: 'Langhantel',
  breathShift: 0.73, sway: 0.6,
  duration: 5.0,
  camera: { yaw: 64, pitch: 8 },
  track: 'bar',
  floor: [0, 0, 0], floorR: 110,
  tempo: '1,5 s heben · kurz halten · 2 s absetzen',
  muscles: { primary: ['glutes', 'hamstrings', 'lowerback'], secondary: ['quads', 'traps', 'lats', 'forearms', 'upperback'] },
  cues: [
    'Stange über der Fußmitte, Schienbeine berühren fast die Stange.',
    'Rücken neutral und gerade, Brust raus, Lat-Spannung aufbauen.',
    'Mit den Beinen den Boden wegdrücken, die Stange bleibt am Körper.',
    'Oben Hüfte strecken, ohne nach hinten zu lehnen.'
  ],
  phases: [
    { t: 0, name: 'Startposition', desc: 'Hüfte über den Knien, Arme gestreckt, Spannung aufbauen.' },
    { t: 0.06, name: 'Abheben', desc: 'Konzentrisch: Beine drücken, Stange nah am Schienbein.' },
    { t: 0.22, name: 'Hüftstreckung', desc: 'Ab Kniehöhe die Hüfte kraftvoll nach vorne bringen.' },
    { t: 0.4, name: 'Lockout', desc: 'Aufrecht stehen, Gesäß fest, Schultern zurück.' },
    { t: 0.5, name: 'Absetzen', desc: 'Exzentrisch: Hüfte zurück, Stange am Körper entlang zum Boden.' }
  ],
  base: {
    root: { p: [0, 57.5, -36.5], pitch: 63 },
    spine: { lumbar: -4, thorax: -2 },
    neck: { pitch: -34 },
    bar: { p: [0, 22.5, 9.5], axis: [1, 0, 0] },
    arms: { both: { mode: 'ik', target: 'bar', gripW: 25, pole: [0.15, 0.1, -1], palm: [0, 0, -1], protract: 1 } },
    legs: { both: { target: [12.5, 9.5, 0], toeOut: 8 } },
    act: { glutes: 0.4, hamstrings: 0.55, lowerback: 0.6, quads: 0.5, traps: 0.4, lats: 0.55, forearms: 0.7, upperback: 0.4, abs: 0.5 }
  },
  keys: [
    { t: 0, pose: {} },
    { t: 0.06, pose: { act: { quads: 0.8, glutes: 0.6, hamstrings: 0.7, lowerback: 0.8 } } },
    { t: 0.22, stop: false, pose: { root: { p: [0, 72.5, -28.5], pitch: 47 }, spine: { lumbar: -4, thorax: -3 }, neck: { pitch: -24 }, bar: { p: [0, 50, 9] }, act: { glutes: 0.9, hamstrings: 0.9, lowerback: 0.9, quads: 0.7, traps: 0.5, lats: 0.75 } } },
    { t: 0.4, pose: { root: { p: [0, 96, -1], pitch: -1 }, spine: { lumbar: -2, thorax: -3 }, neck: { pitch: 2 }, bar: { p: [0, 85, 3] }, arms: { both: { protract: -2 } }, act: { glutes: 1, hamstrings: 0.6, lowerback: 0.7, quads: 0.3, traps: 0.8, lats: 0.6, upperback: 0.6 } } },
    { t: 0.5, pose: { root: { p: [0, 96, -1], pitch: -1 }, spine: { lumbar: -2, thorax: -3 }, neck: { pitch: 2 }, bar: { p: [0, 85, 3] }, arms: { both: { protract: -2 } }, act: { glutes: 0.9, hamstrings: 0.55, lowerback: 0.65, quads: 0.25, traps: 0.75, lats: 0.6, upperback: 0.6 } } },
    { t: 0.7, stop: false, pose: { root: { p: [0, 74, -29], pitch: 46 }, spine: { lumbar: -4, thorax: -3 }, neck: { pitch: -22 }, bar: { p: [0, 52, 9] }, act: { glutes: 0.7, hamstrings: 0.85, lowerback: 0.8, quads: 0.4 } } },
    { t: 0.94, pose: { act: { glutes: 0.4, hamstrings: 0.55, lowerback: 0.6, quads: 0.45 } } }
  ],
  scene(rig, pose, B) {
    return B.barbell(rig.bar.c, rig.bar.axis);
  }
});
