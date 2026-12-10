/* Übung: Liegestütze. Der Körper bildet eine gerade Linie und kippt um die Fußspitzen.
   plank(a) berechnet aus dem Körperwinkel a die Beckenposition – so bleiben Füße und Hände fest am Boden. */
(function () {
  const ANK = [0, 22.4, -62], LEG = 86.7;
  const plank = (a, lift) => {
    const r = a * Math.PI / 180;
    return { p: [0, ANK[1] + LEG * Math.sin(r) + (lift || 0), ANK[2] + LEG * Math.cos(r)], pitch: 90 - a };
  };
  const HAND = [25, 3.2, 67];
  FA.registerExercise({
    id: 'liegestuetze',
    name: 'Liegestütze',
    equip: 'Eigengewicht',
    breathShift: 0.22, sway: 0.3,
  duration: 3.6,
    camera: { yaw: 58, pitch: 14 },
    track: 'shoulderL',
    floor: [0, 0, 5], floorR: 120,
    tempo: '1,5 s absenken · kurz halten · 1,2 s drücken',
    muscles: { primary: ['chest', 'triceps'], secondary: ['frontdelt', 'abs', 'quads', 'glutes'] },
    cues: [
      'Hände etwas breiter als schulterbreit, Finger zeigen nach vorne.',
      'Körper bildet von Kopf bis Fersen eine Linie: Bauch und Gesäß fest.',
      'Ellenbogen schräg nach hinten führen (etwa 45° zum Körper).',
      'Brust bis knapp über den Boden absenken, dann vollständig hochdrücken.'
    ],
    phases: [
      { t: 0, name: 'Stütz', desc: 'Arme gestreckt, Körperspannung aufbauen.' },
      { t: 0.06, name: 'Absenken', desc: 'Exzentrisch: Ellenbogen beugen, Körper bleibt gerade.' },
      { t: 0.46, name: 'Unten', desc: 'Brust knapp über dem Boden, kurz halten.' },
      { t: 0.54, name: 'Hochdrücken', desc: 'Konzentrisch: kraftvoll aus Brust und Trizeps.' },
      { t: 0.9, name: 'Oben', desc: 'Arme strecken, Schulterblätter leicht auseinander.' }
    ],
    base: {
      root: plank(15.6),
      spine: { lumbar: 1, thorax: 0 },
      neck: { pitch: 6 },
      arms: { both: { mode: 'ik', hand: 'flat', target: HAND, pole: [0.45, 0.6, -1], protract: 1.5 } },
      legs: { both: { target: [10, ANK[1], ANK[2]], toeOut: 0, footPitch: 62, pole: [0, -1, 0.2] } },
      act: { chest: 0.35, triceps: 0.45, frontdelt: 0.35, abs: 0.6, quads: 0.35, glutes: 0.35, obliques: 0.3, forearms: 0.2 }
    },
    keys: [
      { t: 0, pose: {} },
      { t: 0.06, pose: {} },
      { t: 0.26, stop: false, pose: { root: plank(6.5), arms: { both: { protract: 0 } }, act: { chest: 0.65, triceps: 0.45, frontdelt: 0.5 } } },
      { t: 0.46, pose: { root: plank(-3), arms: { both: { protract: -2 } }, neck: { pitch: 10 }, act: { chest: 0.85, triceps: 0.5, frontdelt: 0.6 } } },
      { t: 0.54, pose: { root: plank(-2.8), arms: { both: { protract: -2 } }, neck: { pitch: 10 }, act: { chest: 1, triceps: 0.75, frontdelt: 0.7 } } },
      { t: 0.74, stop: false, pose: { root: plank(7.5), arms: { both: { protract: 0 } }, act: { chest: 0.95, triceps: 0.9, frontdelt: 0.65 } } },
      { t: 0.9, pose: { act: { chest: 0.45, triceps: 0.65 } } }
    ]
  });
})();
