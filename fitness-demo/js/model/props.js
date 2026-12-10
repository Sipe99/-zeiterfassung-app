/* Trainingsgeräte als wiederverwendbare Bausteine. Jede Übung setzt daraus ihre Szene zusammen. */
(function () {
  'use strict';
  const FA = window.FA;
  const { V, Prim } = FA;
  const g = FA.group;

  const Props = {
    /* Kurzhantel: Griffmitte + Griffachse. Scheiben als eigene Gruppen, damit sie korrekt vor/hinter der Hand liegen. */
    dumbbell(grip, axis, o) {
      o = o || {};
      const half = o.half || 9.5, r = o.r || 6.8, th = o.th || 2.6;
      const out = [g('db-handle', 'solid', [Prim.cap(V.madd(grip, axis, -half), V.madd(grip, axis, half), 1.5, 1.5, 'chrome')], 1.5)];
      for (const s of [-1, 1]) {
        const c = V.madd(grip, axis, s * (half + th * 0.5));
        out.push(g('db-plate', 'solid', [
          Prim.cyl(c, axis, r, th, 'dbplate'),
          Prim.cyl(V.madd(grip, axis, s * (half + th + 1.2)), axis, r * 0.42, 1.2, 'chromeCyl')
        ]));
      }
      return out;
    },

    /* Langhantel mit Hantelscheiben, in Abschnitte geteilt (korrekte Tiefe zu Körper und Händen). */
    barbell(c, axis, o) {
      o = o || {};
      const out = [];
      const segs = [-110, -66, -40, -14, 14, 40, 66, 110];
      for (let i = 0; i < segs.length - 1; i++) {
        const a = segs[i], b = segs[i + 1];
        const sleeve = Math.abs(a) >= 66 && Math.abs(b) >= 66;
        out.push(g('bar', 'solid', [Prim.cap(V.madd(c, axis, a), V.madd(c, axis, b), sleeve ? 2.6 : 1.45, sleeve ? 2.6 : 1.45, 'chrome')], -1));
      }
      const plates = o.plates || [{ r: 22.5, th: 5.5, mat: 'plateBlue' }, { r: 16, th: 3.5, mat: 'plateBlack' }];
      for (const s of [-1, 1]) {
        let x = 69;
        const prims = [Prim.cyl(V.madd(c, axis, s * 67.5), axis, 4.8, 3, 'chromeCyl')];
        for (const p of plates) {
          prims.push(Prim.cyl(V.madd(c, axis, s * (x + p.th / 2)), axis, p.r, p.th, p.mat));
          x += p.th + 0.6;
        }
        prims.push(Prim.cyl(V.madd(c, axis, s * (x + 1.5)), axis, 3.8, 3, 'chromeCyl'));
        out.push(g('plates', 'solid', prims));
      }
      return out;
    },

    /* Flachbank: Polster + Gestell. z0..z1 = Länge, top = Polsterhöhe. */
    bench(z0, z1, top, w, bias) {
      w = w || 15;
      const zc = (z0 + z1) / 2, hl = (z1 - z0) / 2;
      const pad = g('bench-pad', 'solid', [Prim.box([0, top - 4, zc], [[w, 0, 0], [0, 4, 0], [0, 0, hl]], 'pad')], bias || 14);
      const frame = g('bench-frame', 'solid', [
        Prim.box([0, (top - 8) / 2, z0 + 12], [[w * 0.9, 0, 0], [0, (top - 8) / 2, 0], [0, 0, 2.5]], 'frame'),
        Prim.box([0, (top - 8) / 2, z1 - 12], [[w * 0.9, 0, 0], [0, (top - 8) / 2, 0], [0, 0, 2.5]], 'frame'),
        Prim.box([0, top - 9.5, zc], [[4, 0, 0], [0, 1.5, 0], [0, 0, hl - 8]], 'frame'),
        Prim.box([0, 1.5, z0 + 12], [[w + 6, 0, 0], [0, 1.5, 0], [0, 0, 4]], 'frame'),
        Prim.box([0, 1.5, z1 - 12], [[w + 6, 0, 0], [0, 1.5, 0], [0, 0, 4]], 'frame')
      ], (bias || 14) + 1);
      return [frame, pad];
    },

    box(name, c, size, mat, bias) {
      return g(name, 'solid', [Prim.box(c, [[size[0] / 2, 0, 0], [0, size[1] / 2, 0], [0, 0, size[2] / 2]], mat)], bias);
    }
  };
  FA.Props = Props;
})();
