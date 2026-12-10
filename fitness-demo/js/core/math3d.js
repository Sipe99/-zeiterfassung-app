/* Kern-Mathematik: 3D-Vektoren, Rotationsmatrizen, Koordinatensysteme, 2-Knochen-IK.
   Einheiten: Zentimeter und Grad. Welt: x = linke Körperseite, y = oben, z = Blickrichtung des Modells. */
(function () {
  'use strict';
  const FA = (window.FA = window.FA || {});
  const RAD = Math.PI / 180;

  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    madd: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
    norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    /* Anteil von v senkrecht zur Achse ax (normiert). */
    perp(v, ax, fallback) {
      const d = V.dot(v, ax);
      const p = [v[0] - ax[0] * d, v[1] - ax[1] * d, v[2] - ax[2] * d];
      if (V.len(p) < 1e-4) return fallback ? V.perp(fallback, ax) : V.norm(V.cross(ax, [0.3, 0.2, 0.93]));
      return V.norm(p);
    }
  };

  /* 3x3-Matrizen, zeilenweise gespeichert. Spalten = lokale Achsen in Weltkoordinaten. */
  const M = {
    I: () => [1, 0, 0, 0, 1, 0, 0, 0, 1],
    mul(A, B) {
      const r = new Array(9);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) r[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
      return r;
    },
    chain: (...ms) => ms.reduce((a, b) => M.mul(a, b)),
    ap: (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]],
    rx(d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return [1, 0, 0, 0, c, -s, 0, s, c]; },
    ry(d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return [c, 0, s, 0, 1, 0, -s, 0, c]; },
    rz(d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return [c, -s, 0, s, c, 0, 0, 0, 1]; },
    axes: (x, y, z) => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]],
    col: (m, j) => [m[j], m[3 + j], m[6 + j]]
  };

  /* Koordinatensystem (Frame): Ursprung o, Rotation R. */
  const F = {
    pt: (f, p) => V.add(f.o, M.ap(f.R, p)),
    dir: (f, v) => M.ap(f.R, v)
  };

  /* Analytische Zwei-Knochen-IK (Oberarm/Unterarm, Oberschenkel/Unterschenkel).
     A = Wurzelgelenk, T = Ziel, pole = Richtung, in die das Mittelgelenk zeigen soll. */
  function ik2(A, T, l1, l2, pole) {
    const d = V.sub(T, A);
    let dist = V.len(d);
    const ax = dist > 1e-6 ? V.mul(d, 1 / dist) : [0, -1, 0];
    const reach = dist / (l1 + l2);
    dist = Math.min(Math.max(dist, Math.abs(l1 - l2) + 0.05), (l1 + l2) * 0.9995);
    const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const n = V.perp(pole, ax);
    return { mid: V.add(V.madd(A, ax, a), V.mul(n, h)), end: V.madd(A, ax, dist), reach };
  }

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

  Object.assign(FA, { V, M, F, ik2, clamp, smooth, RAD });
})();
