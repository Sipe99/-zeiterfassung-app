/* Fitnessmodell: athletischer Männerkörper aus anatomisch platzierten Formen.
   Jede Form hängt an einem Skelett-Segment. Muskeln (mus) sind eigene Ellipsoide,
   die sich bei Aktivierung verdicken und verkürzen (Anspannung vs. Entspannung). */
(function () {
  'use strict';
  const FA = window.FA;
  const { V, M, F, Prim } = FA;
  const P = FA.Proportions;

  /* Anzeigenamen der Muskelgruppen */
  FA.MUSCLES = {
    chest: 'Brust', frontdelt: 'Vordere Schulter', sidedelt: 'Seitliche Schulter', reardelt: 'Hintere Schulter',
    biceps: 'Bizeps', triceps: 'Trizeps', forearms: 'Unterarme', abs: 'Bauch', obliques: 'Seitliche Bauchmuskeln',
    lats: 'Breiter Rückenmuskel', traps: 'Trapezmuskel', upperback: 'Oberer Rücken', lowerback: 'Unterer Rücken',
    glutes: 'Gesäß', quads: 'Oberschenkel vorne', hamstrings: 'Oberschenkel hinten', adductors: 'Adduktoren', calves: 'Waden'
  };

  /* Figuren: gleiche Engine und gleiches Skelett, anderes Aussehen und Detailgrad. */
  FA.FIGURES = {
    anatomie: {
      name: 'Anatomie', bulk: 1, face: false,
      mats: {
        skin: { c: ['#d3dbe6', '#8590a3', '#2a3140'], hi: 0.3, out: 'rgba(4,6,11,.92)', def: '8,12,22' },
        cloth: { c: ['#3a4150', '#1b1f28', '#0b0d12'], hi: 0.1, seam: true },
        shoe: { c: ['#4a5262', '#262b35', '#10131a'], hi: 0.16, seam: true },
        sole: { c: ['#f2f4f7', '#c4c9d1', '#7d8490'], hi: 0.1, seam: true },
        hair: { c: ['#3b3632', '#211e1b', '#0d0c0b'], hi: 0.12, seam: true }
      },
      toon: { skin: '#b9c3d2', cloth: '#262b35', shoe: '#2f3540', sole: '#e8ebef', hair: '#2a2623' }
    },
    kai: {
      name: 'Kai', bulk: 1.08, face: true, anime: true, head: 1.1,
      mats: {
        skin: { c: ['#ffd9bc', '#e0a07a', '#6b3a22'], hi: 0.3, out: 'rgba(30,12,6,.95)', def: '120,50,25' },
        cloth: { c: ['#3a3f4a', '#16181d', '#060709'], hi: 0.14, seam: true },
        band: { c: ['#ffa36e', '#ff5a36', '#9b2a12'], hi: 0.2, seam: true },
        shoe: { c: ['#ffa36e', '#ff5a36', '#8e2810'], hi: 0.2, seam: true },
        sole: { c: ['#ffffff', '#e4e7ec', '#9aa1ab'], hi: 0.1, seam: true },
        hair: { c: ['#4a5a80', '#1c2236', '#07090f'], hi: 0.2, seam: true },
        eye: { c: ['#ffffff', '#f2f2f2', '#cfd3da'], hi: 0, seam: false }
      },
      toon: { skin: '#ffcfa8', cloth: '#22252d', band: '#ff6a3a', shoe: '#ff6a3a', sole: '#f4f5f7', hair: '#2a3350', eye: '#ffffff' }
    },
    athlet: {
      name: 'Athlet', bulk: 1.05, face: true,
      mats: {
        skin: { c: ['#f6cfac', '#c48a62', '#4e2c19'], hi: 0.26, out: 'rgba(28,12,5,.9)', def: '74,32,14' },
        cloth: { c: ['#41548a', '#1f2b4c', '#0b1122'], hi: 0.12, seam: true },
        shoe: { c: ['#ffffff', '#dde1e7', '#8b929d'], hi: 0.2, seam: true },
        sole: { c: ['#ff9a6a', '#ff5a36', '#a3301a'], hi: 0.1, seam: true },
        hair: { c: ['#5a3f2c', '#2e1f14', '#110a06'], hi: 0.16, seam: true }
      },
      toon: { skin: '#e9b48d', cloth: '#2c3b66', shoe: '#f4f5f7', sole: '#ff6a3a', hair: '#3a281b' }
    }
  };

  FA.buildBody = function (rig, act, fig) {
    act = act || {};
    fig = fig || FA.FIGURES.anatomie;
    const breath = (rig.pose && rig.pose.breath) || 0;
    const B = fig.bulk;
    const groups = [];
    const G = (name, bias) => { const g = FA.group(name, 'body', [], bias); groups.push(g); return g; };
    const ell = (g, f, c, r, mat, extra) => g.prims.push(Prim.ell(f, c, r, mat || 'skin', extra));
    const cap = (g, a, b, ra, rb, mat) => g.prims.push(Prim.cap(a, b, ra, rb, mat || 'skin'));
    /* Muskel: bulge = wie stark er bei Anspannung anschwillt; n = Flächennormale (lokal) für die Sichtbarkeit. */
    const mus = (g, f, id, c, r, o) => {
      o = o || {};
      const a = act[id] || 0, b = o.bulge == null ? 0.1 : o.bulge;
      const rr = [r[0] * B * (1 + b * a), r[1] * (1 - 0.3 * b * a), r[2] * B * (1 + b * a * 1.3)];
      const n = o.n || V.norm([c[0], 0, c[2]]);
      g.prims.push(Prim.ell(f, c, rr, o.mat || 'skin', { mus: id, act: a, n: F.dir(f, n), rot: o.rot, over: o.over, def: o.def == null ? 1 : o.def }));
    };
    const f = rig.f;

    /* ---------- Rumpf ---------- */
    const T = G('torso', 0);
    ell(T, f.pelvis, [0, 3, -1], [14.6, 11, 11], 'cloth');
    for (const sg of [1, -1]) {
      mus(T, f.pelvis, 'glutes', [sg * 7, -1, -7.8], [7.6, 9.5, 6.5], { mat: 'cloth', over: true, n: [sg * 0.3, 0, -1], bulge: 0.12 });
    }
    ell(T, f.lumbar, [0, 6, 1], [13.5, 12.5, 10]);
    ell(T, f.lumbar, [0, 15, 2.2], [13.2, 8.5, 9.6]);
    ell(T, f.thorax, [0, 14, 0.3 * breath], [15.5 * (1 + 0.012 * breath), 16, 11.5 * (1 + 0.03 * breath)]);
    for (const sg of [1, -1]) {
      ell(T, f.thorax, [sg * 14.5, 25, -1], [7, 5.5, 7]);
      mus(T, f.thorax, 'chest', [sg * 7.6, 20, 8.6], [8.6, 6.6, 4.6], { n: [sg * 0.25, 0.1, 1], rot: M.rz(sg * 8), bulge: 0.12 });
      mus(T, f.thorax, 'lats', [sg * 12.6, 15, -3.8], [6.2, 12.5, 7.6], { n: [sg * 1, 0, -0.6], rot: M.rz(sg * 14), bulge: 0.1 });
      mus(T, f.lumbar, 'obliques', [sg * 10.6, 7, 2], [4.4, 9.5, 7.5], { n: [sg, 0, 0.5], bulge: 0.05 });
      mus(T, f.lumbar, 'lowerback', [sg * 4.2, 8, -8.6], [3.7, 11, 3.2], { n: [sg * 0.2, 0, -1], bulge: 0.12 });
      for (const [y, z] of [[1.5, 9.3], [7, 10.1], [12.5, 9.5], [17.5, 8.2]]) {
        mus(T, f.lumbar, 'abs', [sg * 3.3, y, z - 0.3], [3.2, 2.9, 1.5], { n: [sg * 0.15, 0, 1], bulge: 0.08, def: 0.55 });
      }
    }
    mus(T, f.thorax, 'traps', [0, 27.5, -4.5], [12.5, 5.5, 6.5], { n: [0, 0.6, -0.8], bulge: 0.1 });
    mus(T, f.thorax, 'upperback', [0, 18, -10.6], [10, 9, 3], { n: [0, 0, -1], bulge: 0.08 });
    cap(T, F.pt(f.thorax, [0, 26, -1.5]), F.pt(f.head, [0, 7, 0.5]), 6.4, 5.4);

    /* ---------- Kopf (bewusst gesichtslos wie eine Anatomiefigur) ---------- */
    const H = G('head', -2);
    const hs = fig.head || 1;
    const hf = hs === 1 ? f.head : { o: f.head.o, R: f.head.R.map((v) => v * hs) };
    ell(H, hf, [0, 15, 0.5], [8, 10.3, 9.4]);
    ell(H, hf, [0, 9.5, 3.8], [6.6, 7.2, 6.6]);
    ell(H, hf, [0, 13.5, 9.7], [1.3, 2.3, 1.6]);
    for (const sg of [1, -1]) ell(H, hf, [sg * 7.9, 13.5, -0.5], [1.4, 3, 2.1]);
    ell(H, hf, [0, 19.8, -1.3], fig.face ? [8.3, 5.6, 9.1] : [8.4, 6, 9.2], 'hair');
    /* Details (Decals): werden nur gezeichnet, wenn ihre Fläche zur Kamera zeigt */
    const dec = (g, fr, c, r, color, n, rot) => g.prims.push(Prim.ell(fr, c, r, 'decal', { color, n: F.dir(fr, n), rot }));
    if (fig.anime) {
      for (const sg of [1, -1]) {
        ell(H, hf, [sg * 3.15, 14.5, 8.75], [1.75, 1.45, 0.75], 'eye');
        dec(H, hf, [sg * 3.05, 14.4, 9.35], [1.05, 1.2, 0.35], '#ff7a2e', [sg * 0.25, 0, 1]);
        dec(H, hf, [sg * 3.05, 14.3, 9.6], [0.55, 0.7, 0.2], '#2a1206', [sg * 0.25, 0, 1]);
        dec(H, hf, [sg * 2.6, 14.95, 9.8], [0.36, 0.36, 0.15], '#ffffff', [sg * 0.25, 0, 1]);
        dec(H, hf, [sg * 3.2, 16.55, 9.2], [2.1, 0.42, 0.55], '#1c2236', [sg * 0.25, 0.1, 1], FA.M.rz(sg * 12));
      }
      dec(H, hf, [0, 9.6, 10.1], [1.3, 0.28, 0.4], 'rgba(140,55,40,.8)', [0, 0, 1]);
      ell(H, hf, [0, 17.6, -0.6], [8.55, 1.5, 9.7], 'band');
      // Stachelfrisur aus gestreckten Ellipsoiden (eigenes Design)
      const SP = [[0, 23.6, -1.5, -22, 0], [-4.2, 23, -0.8, -16, 28], [4.2, 23, -0.8, -16, -28], [-6.4, 20.8, -4.5, -48, 46], [6.4, 20.8, -4.5, -48, -46], [0, 21.5, -6.8, -68, 0], [-3, 21.6, 5.2, 42, 18], [3.2, 21.8, 5, 38, -22], [0, 22.6, 4.2, 30, 0]];
      for (const [x, y, z, ax, az] of SP) ell(H, hf, [x, y, z], [2.4, 5.6, 2.6], 'hair', { rot: FA.M.chain(FA.M.rz(az), FA.M.rx(ax)) });
    } else if (fig.face) {
      for (const sg of [1, -1]) {
        dec(H, hf, [sg * 3.1, 15.7, 9.35], [1.9, 0.5, 0.5], 'rgba(46,28,16,.9)', [sg * 0.3, 0.1, 1], FA.M.rz(-sg * 6));
        dec(H, hf, [sg * 3, 14.2, 9.25], [1.15, 0.55, 0.4], 'rgba(30,18,12,.85)', [sg * 0.3, 0, 1]);
        dec(H, hf, [sg * 7.7, 16, 1.6], [0.7, 3.4, 2.6], 'rgba(46,30,20,.75)', [sg, 0, 0.2]);
      }
      dec(H, hf, [0, 9.4, 10.15], [1.7, 0.32, 0.4], 'rgba(110,45,35,.75)', [0, 0, 1]);
    }
    if (fig.face) {
      if (!fig.anime) dec(H, hf, [0, 8.3, 5.4], [6.1, 4.2, 6.5], 'rgba(70,45,32,.13)', [0, -0.2, 1]);
      for (const sg of [1, -1]) {
        dec(T, f.thorax, [sg * 8.4, 17.8, 13.05], [0.75, 0.65, 0.3], 'rgba(130,64,44,.75)', [sg * 0.2, 0, 1]);
        dec(T, f.thorax, [sg * 8, 26.3, 8.6], [6.5, 0.6, 1.4], 'rgba(255,235,215,.22)', [sg * 0.1, 0.4, 1], FA.M.rz(sg * 10));
      }
      dec(T, f.lumbar, [0, -0.8, 10.5], [0.6, 0.95, 0.3], 'rgba(90,40,20,.7)', [0, 0, 1]);
    }

    /* ---------- Arme ---------- */
    for (const [k, sg] of [['L', 1], ['R', -1]]) {
      const up = f['up' + k], fo = f['fo' + k], ha = f['ha' + k];
      const U = G('upper' + k, -3);
      ell(U, up, [0, -1, 0], [5.8, 5.8, 5.8]);
      cap(U, up.o, F.pt(up, [0, -P.upper, 0]), 5.4, 4.1);
      mus(U, up, 'frontdelt', [sg * 0.8, -4.6, 2.9], [4.6, 8, 4.2], { n: [sg * 0.3, 0, 1], bulge: 0.12 });
      mus(U, up, 'sidedelt', [sg * 3.3, -4.6, 0], [4.2, 8.5, 5.2], { n: [sg, 0, 0], bulge: 0.12 });
      mus(U, up, 'reardelt', [sg * 0.8, -4.6, -2.9], [4.4, 8, 4.2], { n: [sg * 0.3, 0, -1], bulge: 0.12 });
      // Bizeps: bei gebeugtem Ellenbogen kürzer und höher (Muskelbauch zieht sich zusammen)
      const flex = FA.clamp((rig.info['elbow' + k] || 0) / 140, 0, 1);
      const ab = act.biceps || 0;
      mus(U, up, 'biceps', [0, -16 + 2.6 * flex, 2.2 + 0.8 * flex], [3.5, 8.6 * (1 - 0.16 * flex), 3.4 * (1 + 0.28 * flex)], { n: [0, 0, 1], bulge: 0.16 + 0.06 * ab });
      mus(U, up, 'triceps', [sg * 0.3, -14, -2.5], [3.9, 10.5, 3.6], { n: [0, 0, -1], bulge: 0.12 });

      const Fo = G('fore' + k, -3.5);
      cap(Fo, fo.o, F.pt(fo, [0, -P.fore, 0]), 4.3, 2.8);
      mus(Fo, fo, 'forearms', [sg * 0.6, -7.5, 0.4], [4.8, 9, 4], { n: [0, 0, 1], bulge: 0.08 });
      if (fig.anime) ell(Fo, fo, [0, -23.2, 0], [3.5, 1.9, 3.5], 'band');
      if (fig.face && !fig.anime) {
        dec(Fo, fo, [sg * 1.4, -12, 3.9], [0.32, 7.5, 0.3], 'rgba(95,55,60,.32)', [sg * 0.2, 0, 1], FA.M.rz(sg * 6));
        dec(U, up, [sg * 1.7, -19, 5.3], [0.3, 5.5, 0.3], 'rgba(95,55,60,.28)', [sg * 0.2, 0, 1]);
      }

      const Ha = G('hand' + k, -4.5);
      if (ha.flat) {
        ell(Ha, ha, [0, -5, 0.3], [4.2, 5.2, 2.2]);
        ell(Ha, ha, [0, -11, 0.2], [4, 4.2, 1.3]);
        ell(Ha, ha, [-sg * 4.2, -6, 0.6], [1.4, 3.4, 1.3]);
      } else {
        ell(Ha, ha, [0, -5, 0.3], [4.1, 5, 2.7]);
        ell(Ha, ha, [0, -8.3, 1.6], [3.9, 2.6, 2.7]);
        ell(Ha, ha, [0, -4.2, 2.2], [1.6, 3, 1.4]);
      }
    }

    /* ---------- Beine ---------- */
    for (const [k, sg] of [['L', 1], ['R', -1]]) {
      const th = f['th' + k], sh = f['sh' + k], ft = f['ft' + k];
      const Th = G('thigh' + k, -1);
      cap(Th, th.o, F.pt(th, [0, -P.thigh, 0]), 8.6, 5.2);
      mus(Th, th, 'quads', [sg * 0.5, -20, 3.8], [6.8, 15.5, 5], { n: [0, 0, 1], bulge: 0.08 });
      mus(Th, th, 'quads', [sg * 3.8, -21, 0.8], [4.5, 14, 5], { n: [sg, 0, 0.3], bulge: 0.08 });
      mus(Th, th, 'quads', [-sg * 3.2, -35, 2.8], [3.6, 6.5, 3.6], { n: [-sg * 0.4, 0, 1], bulge: 0.1 });
      mus(Th, th, 'hamstrings', [0, -21, -3.9], [5.8, 14, 4.6], { n: [0, 0, -1], bulge: 0.08 });
      mus(Th, th, 'adductors', [-sg * 4.2, -11, 0], [4, 11, 5.5], { n: [-sg, 0, 0], bulge: 0.06 });
      ell(Th, th, [0, -42.5, 4.4], [2.6, 3, 1.6]);
      cap(Th, F.pt(th, [0, 1.5, -0.6]), F.pt(th, [0, -16.5, 0.5]), 9.1, 8.3, 'cloth');
      if (fig.face) dec(Th, th, [sg * 9.15, -7, 0], [0.6, 9, 0.7], fig.anime ? '#ff6a3a' : 'rgba(255,110,70,.95)', [sg, 0, 0]);

      const Sh = G('shank' + k, -1.5);
      cap(Sh, sh.o, F.pt(sh, [0, -P.shank, 0]), 5.4, 3.3);
      mus(Sh, sh, 'calves', [0, -12, -2.7], [5.6, 10.5, 4.6], { n: [0, 0, -1], bulge: 0.12 });

      const Ft = G('foot' + k, -1.5);
      ell(Ft, ft, [0, -2, 0], [3.6, 4, 3.6], 'shoe');
      cap(Ft, F.pt(ft, [0, -5.6, -4.4]), F.pt(ft, [0, -6.4, 13.5]), 3.9, 3.5, 'shoe');
      ell(Ft, ft, [0, -6.8, 17.5], [3.8, 2.9, 4], 'shoe');
      cap(Ft, F.pt(ft, [0, -8.4, -4.8]), F.pt(ft, [0, -8.6, 17.5]), 2.3, 2.3, 'sole');
    }
    return groups;
  };
})();
