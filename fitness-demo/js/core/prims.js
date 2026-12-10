/* Grafische Grundformen in 3D. Der Renderer projiziert sie exakt in 2D:
   ell  = Ellipsoid (Muskeln, Rumpf, Kopf)  -> Ellipse
   cap  = Kapsel mit zwei Radien (Gliedmaßen, Stangen) -> Hülle zweier Kreise
   cyl  = Zylinder (Hantelscheiben, Polster) -> zwei Ellipsen + Mantel
   box  = Quader (Bank, Gerät) -> sichtbare Flächen
   line = Linie (Seilzug) */
(function () {
  'use strict';
  const FA = window.FA;
  const { V, M, F } = FA;

  const Prim = {
    ell(f, c, r, mat, extra) {
      const R = extra && extra.rot ? M.mul(f.R, extra.rot) : f.R;
      return Object.assign({ k: 'ell', c: F.pt(f, c), ax: [V.mul(M.col(R, 0), r[0]), V.mul(M.col(R, 1), r[1]), V.mul(M.col(R, 2), r[2])], mat }, extra);
    },
    ellW(c, axes, mat, extra) { return Object.assign({ k: 'ell', c, ax: axes, mat }, extra); },
    cap(a, b, ra, rb, mat, extra) { return Object.assign({ k: 'cap', a, b, ra, rb, mat }, extra); },
    cyl(c, u, r, h, mat, extra) { return Object.assign({ k: 'cyl', c, u: V.norm(u), r, h, mat }, extra); },
    box(c, hs, mat, extra) { return Object.assign({ k: 'box', c, hs, mat }, extra); },
    line(a, b, w, mat, extra) { return Object.assign({ k: 'line', a, b, w, mat }, extra); }
  };
  FA.Prim = Prim;
  FA.group = (name, style, prims, bias) => ({ name, style, prims: prims || [], bias: bias || 0 });
})();
