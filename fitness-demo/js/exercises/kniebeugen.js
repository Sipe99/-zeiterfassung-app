/* Übung: Kniebeugen mit Langhantel (High-Bar). Die Hanteln liegt auf dem oberen Trapezmuskel,
   die Hände greifen die Stange per IK. Fußgelenke stehen fest am Boden. */
FA.registerExercise({
  id: 'kniebeugen',
  name: 'Kniebeugen',
  equip: 'Langhantel',
  breathShift: 0.22, sway: 0.8,
  duration: 4.8,
  camera: { yaw: 62, pitch: 8 },
  track: 'bar',
  tempo: '2 s absenken · 0,5 s Pause · 1,5 s hochdrücken',
  muscles: { primary: ['quads', 'glutes'], secondary: ['adductors', 'hamstrings', 'lowerback', 'abs', 'calves'] },
  cues: [
    'Füße schulterbreit, Fußspitzen leicht nach außen, ganzer Fuß bleibt am Boden.',
    'Knie folgen der Richtung der Fußspitzen und dürfen nach vorne wandern.',
    'Hüfte nach hinten unten, Rücken gerade, Brust bleibt offen.',
    'Die Stange bewegt sich senkrecht über der Fußmitte.'
  ],
  phases: [
    { t: 0, name: 'Ausgangsposition', desc: 'Aufrecht, Rumpf angespannt, tief einatmen.' },
    { t: 0.06, name: 'Absenken', desc: 'Exzentrisch: Hüfte und Knie beugen gleichzeitig.' },
    { t: 0.46, name: 'Tiefster Punkt', desc: 'Oberschenkel etwa parallel zum Boden, Spannung halten.' },
    { t: 0.54, name: 'Hochdrücken', desc: 'Konzentrisch: aus den Fersen kraftvoll nach oben.' },
    { t: 0.92, name: 'Stand', desc: 'Hüfte und Knie strecken, ohne die Knie zu überstrecken.' }
  ],
  base: {
    root: { p: [0, 95.3, -4], pitch: 3 },
    spine: { lumbar: -3, thorax: 0 },
    neck: { pitch: -3 },
    bar: { frame: 'thorax', p: [0, 27.2, -11.2], axis: [1, 0, 0] },
    arms: { both: { mode: 'ik', target: 'bar', gripW: 43, frame: 'thorax', pole: [0.25, -1, -0.7], palm: [0, 0, 1], shrug: -1, protract: -1.5 } },
    legs: { both: { target: [19, 9.5, -16], toeOut: 22 } },
    act: { quads: 0.15, glutes: 0.1, adductors: 0.05, hamstrings: 0.1, lowerback: 0.35, abs: 0.4, calves: 0.15, traps: 0.3, upperback: 0.3 }
  },
  keys: [
    { t: 0, pose: {} },
    { t: 0.06, pose: {} },
    { t: 0.27, stop: false, pose: { root: { p: [0, 77, -17], pitch: 22 }, spine: { lumbar: -4 }, neck: { pitch: -16 }, act: { quads: 0.6, glutes: 0.45, adductors: 0.3, hamstrings: 0.3, lowerback: 0.55 } } },
    { t: 0.46, pose: { root: { p: [0, 57, -31.5], pitch: 40 }, spine: { lumbar: -5 }, neck: { pitch: -30 }, act: { quads: 0.8, glutes: 0.75, adductors: 0.55, hamstrings: 0.45, lowerback: 0.7, abs: 0.6 } } },
    { t: 0.54, pose: { root: { p: [0, 57.5, -31], pitch: 39.5 }, spine: { lumbar: -5 }, neck: { pitch: -30 }, act: { quads: 1, glutes: 1, adductors: 0.7, hamstrings: 0.55, lowerback: 0.8, abs: 0.7 } } },
    { t: 0.72, stop: false, pose: { root: { p: [0, 76, -18], pitch: 24 }, spine: { lumbar: -4 }, neck: { pitch: -17 }, act: { quads: 0.95, glutes: 0.85, adductors: 0.5, hamstrings: 0.45, lowerback: 0.7, abs: 0.6 } } },
    { t: 0.92, pose: { act: { quads: 0.3, glutes: 0.3 } } }
  ],
  scene(rig, pose, B) {
    return B.barbell(rig.bar.c, rig.bar.axis);
  }
});
