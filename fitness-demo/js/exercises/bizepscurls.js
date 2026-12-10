/* Übung: Bizepscurls mit Kurzhanteln.
   Bewegungsdaten = Schlüsselposen auf einer Zeitachse von 0 bis 1 (eine Wiederholung). */
FA.registerExercise({
  id: 'bizepscurls',
  name: 'Bizepscurls',
  equip: 'Kurzhanteln',
  breathShift: 0.75, sway: 1,
  duration: 4.6,
  camera: { yaw: -32, pitch: 6 },
  track: 'gripL',
  tempo: '2 s heben · 0,5 s halten · 2 s senken',
  muscles: { primary: ['biceps'], secondary: ['forearms', 'frontdelt', 'abs'] },
  cues: [
    'Oberarme bleiben eng am Körper, die Ellenbogen wandern kaum nach vorne.',
    'Beim Heben die Handflächen nach außen drehen (Supination) und oben kurz anspannen.',
    'Kein Schwung aus dem Rücken: Rumpf ruhig, Bauch fest.',
    'Langsam und kontrolliert absenken, bis die Arme fast gestreckt sind.'
  ],
  phases: [
    { t: 0, name: 'Ausgangsposition', desc: 'Arme fast gestreckt, Hanteln neben den Oberschenkeln.' },
    { t: 0.06, name: 'Heben', desc: 'Konzentrisch: Ellenbogen beugen, Handgelenk dreht nach außen.' },
    { t: 0.42, name: 'Halten oben', desc: 'Kurze Spitzenkontraktion des Bizeps.' },
    { t: 0.52, name: 'Absenken', desc: 'Exzentrisch: langsam und kontrolliert zurück.' },
    { t: 0.94, name: 'Strecken', desc: 'Unten kurz stabilisieren, ohne die Spannung ganz zu verlieren.' }
  ],
  base: {
    root: { p: [0, 96.1, 0], pitch: 1 },
    spine: { lumbar: -1, thorax: 1 },
    neck: { pitch: 2 },
    arms: { both: { mode: 'fk', flex: 3, abd: 9, rot: 0, elbow: 10, pron: 38 } },
    legs: { both: { target: [12, 9.5, 1], toeOut: 9 } },
    act: { biceps: 0.15, forearms: 0.25, frontdelt: 0.05, abs: 0.2, triceps: 0, traps: 0.1 }
  },
  keys: [
    { t: 0, pose: {} },
    { t: 0.06, pose: { arms: { both: { elbow: 11 } }, act: { biceps: 0.22 } } },
    { t: 0.24, stop: false, pose: { arms: { both: { elbow: 72, flex: 5, pron: 12 } }, act: { biceps: 0.85, forearms: 0.55, frontdelt: 0.18 } } },
    { t: 0.42, pose: { arms: { both: { elbow: 138, flex: 13, pron: -6, abd: 8 } }, spine: { thorax: 0 }, act: { biceps: 1, forearms: 0.7, frontdelt: 0.4, abs: 0.35 } } },
    { t: 0.52, pose: { arms: { both: { elbow: 142, flex: 14, pron: -8, abd: 8 } }, spine: { thorax: 0 }, act: { biceps: 1, forearms: 0.75, frontdelt: 0.45, abs: 0.35 } } },
    { t: 0.73, stop: false, pose: { arms: { both: { elbow: 76, flex: 6, pron: 10 } }, act: { biceps: 0.7, forearms: 0.5, frontdelt: 0.15 } } },
    { t: 0.94, pose: { arms: { both: { elbow: 10, flex: 3, pron: 36 } }, act: { biceps: 0.2, forearms: 0.3 } } }
  ],
  scene(rig, pose, B) {
    const out = [];
    for (const k of ['L', 'R']) out.push(...B.dumbbell(rig.p['grip' + k], FA.M.col(rig.f['ha' + k].R, 0)));
    return out;
  }
});
