/* Übung: Seitheben mit Kurzhanteln. Reine Winkelsteuerung (Vorwärtskinematik):
   Abduktion im Schultergelenk bei leicht gebeugtem, fixiertem Ellenbogen. */
FA.registerExercise({
  id: 'seitheben',
  name: 'Seitheben',
  equip: 'Kurzhanteln',
  breathShift: 0.73, sway: 1,
  duration: 4.0,
  camera: { yaw: -14, pitch: 4 },
  track: 'gripL',
  tempo: '1,5 s heben · kurz halten · 2 s senken',
  muscles: { primary: ['sidedelt'], secondary: ['frontdelt', 'traps', 'upperback', 'forearms'] },
  cues: [
    'Leicht nach vorne geneigt stehen, Ellenbogen minimal gebeugt und fixiert.',
    'Arme seitlich bis etwa Schulterhöhe führen, nicht höher.',
    'Die Ellenbogen führen die Bewegung, Handgelenke bleiben neutral.',
    'Schultern unten lassen, nicht mit dem Nacken hochziehen.'
  ],
  phases: [
    { t: 0, name: 'Ausgangsposition', desc: 'Hanteln seitlich vor den Oberschenkeln, Handflächen zum Körper.' },
    { t: 0.06, name: 'Heben', desc: 'Konzentrisch: Arme seitlich bis Schulterhöhe.' },
    { t: 0.4, name: 'Halten', desc: 'Kurz halten, seitliche Schulter maximal angespannt.' },
    { t: 0.5, name: 'Senken', desc: 'Exzentrisch: langsam und kontrolliert absenken.' },
    { t: 0.94, name: 'Unten', desc: 'Arme fast am Körper, Spannung bleibt.' }
  ],
  base: {
    root: { p: [0, 95.4, -1.5], pitch: 7 },
    spine: { lumbar: -3, thorax: 0 },
    neck: { pitch: -6 },
    arms: { both: { mode: 'fk', flex: 10, abd: 9, rot: 0, elbow: 14, pron: 82 } },
    legs: { both: { target: [13, 9.5, 1], toeOut: 9 } },
    act: { sidedelt: 0.2, frontdelt: 0.1, traps: 0.15, upperback: 0.15, forearms: 0.3, abs: 0.25 }
  },
  keys: [
    { t: 0, pose: {} },
    { t: 0.06, pose: {} },
    { t: 0.24, stop: false, pose: { arms: { both: { abd: 50, flex: 12, elbow: 17, pron: 86 } }, act: { sidedelt: 0.8, frontdelt: 0.35, traps: 0.35 } } },
    { t: 0.4, pose: { arms: { both: { abd: 84, flex: 14, elbow: 20, pron: 92 } }, act: { sidedelt: 1, frontdelt: 0.5, traps: 0.6, upperback: 0.35 } } },
    { t: 0.5, pose: { arms: { both: { abd: 85, flex: 14, elbow: 20, pron: 92 } }, act: { sidedelt: 1, frontdelt: 0.5, traps: 0.6, upperback: 0.35 } } },
    { t: 0.74, stop: false, pose: { arms: { both: { abd: 45, flex: 12, elbow: 17, pron: 86 } }, act: { sidedelt: 0.7, frontdelt: 0.3, traps: 0.35 } } },
    { t: 0.94, pose: {} }
  ],
  scene(rig, pose, B) {
    const out = [];
    for (const k of ['L', 'R']) out.push(...B.dumbbell(rig.p['grip' + k], FA.M.col(rig.f['ha' + k].R, 0)));
    return out;
  }
});
