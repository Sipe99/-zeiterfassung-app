/* Übung: Latzug am Kabelzug-Gerät. Sitzend, Oberschenkel unter den Polstern,
   breite Stange wird zur oberen Brust gezogen. Der Gewichtsblock hebt sich synchron (Seilzug). */
(function () {
  const TOP = 166;
  FA.registerExercise({
    id: 'latzug',
    name: 'Latzug',
    equip: 'Kabelzug-Station',
    breathShift: 0.72, sway: 0.4,
  duration: 4.4,
    camera: { yaw: 148, pitch: 10 },
    track: 'gripL',
    floor: [0, 0, 22], floorR: 115,
    shadows: [[[0, 40, 0], 30, 0.5], [[0, 40, 72], 26, 0.5]],
    tempo: '1,5 s ziehen · kurz halten · 2 s nachgeben',
    muscles: { primary: ['lats'], secondary: ['upperback', 'biceps', 'reardelt', 'forearms', 'traps'] },
    cues: [
      'Breiter Obergriff, Oberschenkel fest unter den Polstern.',
      'Oberkörper leicht zurückgelehnt, Brust Richtung Stange.',
      'Zuerst die Schulterblätter nach unten ziehen, dann die Ellenbogen.',
      'Stange zur oberen Brust, oben die Arme kontrolliert strecken.'
    ],
    phases: [
      { t: 0, name: 'Dehnung oben', desc: 'Arme gestreckt, Schulterblätter angehoben.' },
      { t: 0.06, name: 'Ziehen', desc: 'Konzentrisch: Schulterblätter runter, Ellenbogen zur Hüfte.' },
      { t: 0.38, name: 'Halten', desc: 'Stange an der oberen Brust, Rücken maximal angespannt.' },
      { t: 0.47, name: 'Nachgeben', desc: 'Exzentrisch: Stange langsam nach oben führen.' },
      { t: 0.93, name: 'Strecken', desc: 'Volle Dehnung des breiten Rückenmuskels.' }
    ],
    base: {
      root: { p: [0, 58.5, 0], pitch: -6 },
      spine: { lumbar: -2, thorax: 0 },
      neck: { pitch: -4 },
      bar: { p: [0, TOP, 8], axis: [1, 0, 0] },
      arms: { both: { mode: 'ik', target: 'bar', gripW: 41, pole: [0.8, -0.8, -0.45], palm: [0, 0, 1], shrug: 3 } },
      legs: { both: { target: [16, 9.5, 46], toeOut: 8, pole: [0.15, 1, 0.6] } },
      act: { lats: 0.3, upperback: 0.2, biceps: 0.2, reardelt: 0.15, forearms: 0.45, traps: 0.15, abs: 0.25 }
    },
    keys: [
      { t: 0, pose: {} },
      { t: 0.06, pose: { act: { lats: 0.45 } } },
      { t: 0.2, stop: false, pose: { root: { pitch: -10 }, bar: { p: [0, 150, 10] }, arms: { both: { shrug: 0 } }, act: { lats: 0.85, upperback: 0.6, biceps: 0.5, reardelt: 0.5, traps: 0.3 } } },
      { t: 0.38, pose: { root: { pitch: -15 }, spine: { thorax: -5 }, neck: { pitch: -8 }, bar: { p: [0, 128, 11] }, arms: { both: { shrug: -1.5, protract: -2.5 } }, act: { lats: 1, upperback: 1, biceps: 0.75, reardelt: 0.8, traps: 0.45 } } },
      { t: 0.47, pose: { root: { pitch: -15 }, spine: { thorax: -5 }, neck: { pitch: -8 }, bar: { p: [0, 128.5, 11] }, arms: { both: { shrug: -1.5, protract: -2.5 } }, act: { lats: 1, upperback: 1, biceps: 0.75, reardelt: 0.8, traps: 0.45 } } },
      { t: 0.72, stop: false, pose: { root: { pitch: -10 }, bar: { p: [0, 152, 10] }, arms: { both: { shrug: 1 } }, act: { lats: 0.7, upperback: 0.5, biceps: 0.45, reardelt: 0.4 } } },
      { t: 0.93, pose: {} }
    ],
    scene(rig, pose, B) {
      const { Prim, V } = FA;
      const g = FA.group;
      const c = rig.bar.c, ax = rig.bar.axis;
      const lift = Math.max(0, TOP - c[1]);
      const out = [];
      // Lat-Stange: gerades Mittelstück, abgewinkelte Enden
      const bar = [];
      bar.push(Prim.cap(V.madd(c, ax, -46), V.madd(c, ax, 46), 1.4, 1.4, 'chrome'));
      for (const s of [-1, 1]) {
        const a = V.madd(c, ax, s * 46), b = V.add(V.madd(c, ax, s * 62), [0, -7, 0]);
        bar.push(Prim.cap(a, b, 1.4, 1.4, 'chrome'));
        bar.push(Prim.cap(V.madd(a, ax, -s * 7), V.madd(a, ax, -s * 1), 1.9, 1.9, 'chrome'));
      }
      out.push(g('latbar', 'solid', bar, -1));
      // Seil zur Umlenkrolle
      const pul = [0, 236, 6];
      out.push(g('cable', 'solid', [Prim.line(c, pul, 0.45, 'cable')], 2));
      // Gestell: Säule vor dem Sportler, Querträger oben
      out.push(B.box('col', [0, 122, 78], [34, 244, 10], 'frame', 0));
      out.push(B.box('beam', [0, 242, 40], [9, 7, 82], 'frame', 0));
      out.push(g('pulley', 'solid', [Prim.cyl(pul, [1, 0, 0], 4.5, 2.4, 'roller')], 0));
      out.push(g('cable2', 'solid', [Prim.line([0, 240, 70], [0, 60 + lift + 32, 70], 0.45, 'cable')], 1));
      // Gewichtsblock (bewegt sich mit)
      out.push(B.box('stack', [0, 22, 70], [26, 40, 8], 'stack', -1));
      out.push(B.box('stack2', [0, 52 + lift, 70], [26, 18, 8], 'stackHi', -1.5));
      // Sitz + Beinpolster
      out.push(...B.bench(-17, 17, 47, 17, 12));
      out.push(B.box('seatpost', [0, 20, 0], [6, 40, 6], 'frame', 13));
      for (const s of [-1, 1]) out.push(g('roller', 'solid', [Prim.cyl([s * 13, 70.5, 32], [1, 0, 0], 5, 16, 'roller')], -2));
      out.push(B.box('padpost', [0, 50, 40], [5, 52, 5], 'frame', 6));
      out.push(B.box('padbar', [0, 70.5, 32], [44, 2.4, 2.4], 'frame', -1));
      return out;
    }
  });
})();
