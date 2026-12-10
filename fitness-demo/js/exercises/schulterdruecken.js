/* Übung: Schulterdrücken mit Kurzhanteln (stehend). Hände folgen per IK einer Bahn über dem Kopf,
   die Ellenbogen-Richtung (pole) hält die Unterarme senkrecht unter den Hanteln. */
FA.registerExercise({
  id: 'schulterdruecken',
  name: 'Schulterdrücken',
  equip: 'Kurzhanteln',
  breathShift: 0.7, sway: 1,
  duration: 4.2,
  camera: { yaw: -22, pitch: 4 },
  track: 'gripL',
  tempo: '1,5 s drücken · kurz halten · 2 s absenken',
  muscles: { primary: ['frontdelt', 'sidedelt'], secondary: ['triceps', 'traps', 'upperback', 'abs'] },
  cues: [
    'Hanteln starten auf Ohrhöhe, Unterarme senkrecht.',
    'Bauch und Gesäß fest, kein Hohlkreuz beim Drücken.',
    'Hanteln in einem leichten Bogen über den Kopf führen.',
    'Oben nicht zusammenschlagen, kontrolliert zurück auf Ohrhöhe.'
  ],
  phases: [
    { t: 0, name: 'Ausgangsposition', desc: 'Hanteln auf Ohrhöhe, Ellenbogen unter den Händen.' },
    { t: 0.05, name: 'Drücken', desc: 'Konzentrisch: Arme strecken, Hanteln nach oben innen.' },
    { t: 0.38, name: 'Oben halten', desc: 'Arme fast gestreckt, Schultern aktiv.' },
    { t: 0.47, name: 'Absenken', desc: 'Exzentrisch: langsam zurück in die Startposition.' },
    { t: 0.94, name: 'Unten', desc: 'Kurz stabilisieren, Spannung halten.' }
  ],
  base: {
    root: { p: [0, 96.1, 0], pitch: 0 },
    spine: { lumbar: -2, thorax: 0 },
    neck: { pitch: 0 },
    arms: { both: { mode: 'ik', target: [46, 168, 2], pole: [1, -0.9, 0.35], grip: [1, 0, 0], palm: [0, 0, 1] } },
    legs: { both: { target: [14, 9.5, 1], toeOut: 9 } },
    act: { frontdelt: 0.35, sidedelt: 0.3, triceps: 0.2, traps: 0.25, upperback: 0.2, abs: 0.35, forearms: 0.3, glutes: 0.15 }
  },
  keys: [
    { t: 0, pose: {} },
    { t: 0.05, pose: {} },
    { t: 0.22, stop: false, pose: { arms: { both: { target: [36, 190, 2.5] } }, act: { frontdelt: 0.9, sidedelt: 0.8, triceps: 0.55, traps: 0.45 } } },
    { t: 0.38, pose: { arms: { both: { target: [23.5, 206, 1], shrug: 2 } }, neck: { pitch: 4 }, act: { frontdelt: 0.85, sidedelt: 0.75, triceps: 1, traps: 0.75, upperback: 0.45 } } },
    { t: 0.47, pose: { arms: { both: { target: [23.5, 206.5, 1], shrug: 2 } }, neck: { pitch: 4 }, act: { frontdelt: 0.8, sidedelt: 0.7, triceps: 0.95, traps: 0.75, upperback: 0.45 } } },
    { t: 0.72, stop: false, pose: { arms: { both: { target: [37, 188, 2.5] } }, act: { frontdelt: 0.75, sidedelt: 0.65, triceps: 0.5, traps: 0.4 } } },
    { t: 0.94, pose: {} }
  ],
  scene(rig, pose, B) {
    const out = [];
    for (const k of ['L', 'R']) out.push(...B.dumbbell(rig.p['grip' + k], FA.M.col(rig.f['ha' + k].R, 0)));
    return out;
  }
});
