/* Zeitleiste: interpoliert Schlüsselposen einer Übung zu einer flüssigen, zyklischen Bewegung.
   Jeder Zahlenwert der Pose (Winkel, Positionen, Muskelaktivierung) ist ein eigener Kanal.
   Kubische Hermite-Interpolation: an "Stopp"-Schlüsseln Geschwindigkeit 0 (natürliches Abbremsen),
   an "Fluss"-Schlüsseln durchgehende Bewegung ohne Ruckeln. */
(function () {
  'use strict';
  const FA = window.FA;

  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const clone = (x) => (Array.isArray(x) ? x.map(clone) : isObj(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, clone(v)])) : x);

  function merge(a, b) {
    for (const k in b) {
      if (isObj(b[k]) && isObj(a[k])) merge(a[k], b[k]);
      else a[k] = clone(b[k]);
    }
    return a;
  }

  /* "both" für Arme/Beine wird auf links und rechts gespiegelt (x-Komponenten negiert). */
  const MIRROR = ['target', 'pole', 'grip', 'palm'];
  function mirror(spec) {
    const out = clone(spec);
    for (const k of MIRROR) if (Array.isArray(out[k])) out[k][0] = -out[k][0];
    return out;
  }
  function expand(pose) {
    const p = clone(pose);
    for (const part of ['arms', 'legs']) {
      if (p[part] && p[part].both) {
        const b = p[part].both;
        delete p[part].both;
        p[part].L = merge(clone(b), p[part].L || {});
        p[part].R = merge(mirror(b), p[part].R || {});
      }
    }
    return p;
  }

  function collect(obj, path, out) {
    for (const k in obj) {
      const v = obj[k];
      if (typeof v === 'number') out.push(path.concat(k));
      else if (Array.isArray(v) || isObj(v)) collect(v, path.concat(k), out);
    }
    return out;
  }
  const getP = (o, p) => { for (const k of p) { if (o == null) return undefined; o = o[k]; } return o; };

  class Timeline {
    constructor(ex) {
      const base = expand(ex.base);
      // Standardwerte, damit jeder bewegliche Wert ein eigener Kanal ist (nichts summiert sich auf)
      const def = (o, d) => { for (const k in d) if (o[k] == null) o[k] = d[k]; };
      def(base.root, { yaw: 0, pitch: 0, roll: 0 });
      base.spine = base.spine || {}; def(base.spine, { lumbar: 0, thorax: 0, twist: 0, side: 0 });
      base.neck = base.neck || {}; def(base.neck, { pitch: 0, yaw: 0 });
      for (const k of ['L', 'R']) { def(base.arms[k], { shrug: 0, protract: 0 }); if (base.arms[k].mode === 'fk') def(base.arms[k], { flex: 0, abd: 0, rot: 0, elbow: 0, pron: 0 }); }
      this.keys = ex.keys
        .map((k) => ({ t: k.t, stop: k.stop !== false, pose: merge(clone(base), expand(k.pose || {})) }))
        .sort((a, b) => a.t - b.t);
      this.pose = clone(this.keys[0].pose);
      this.paths = collect(this.pose, [], []);
      this.vals = this.keys.map((k) => this.paths.map((p) => { const v = getP(k.pose, p); return typeof v === 'number' ? v : getP(this.pose, p); }));
      const n = this.keys.length, P = this.paths.length;
      // Tangenten je Schlüssel (Wert pro Zykluseinheit)
      this.tan = this.keys.map((k, i) => {
        const m = new Array(P).fill(0);
        if (k.stop || n < 3) return m;
        const ip = (i - 1 + n) % n, inx = (i + 1) % n;
        let tp = this.keys[ip].t, tn = this.keys[inx].t;
        if (ip > i) tp -= 1;
        if (inx < i) tn += 1;
        for (let c = 0; c < P; c++) m[c] = (this.vals[inx][c] - this.vals[ip][c]) / (tn - tp);
        return m;
      });
      // Setter vorbereiten: Elternobjekt + Schlüssel je Kanal
      this.setters = this.paths.map((p) => [getP(this.pose, p.slice(0, -1)) || this.pose, p[p.length - 1]]);
    }

    /* u = Position im Zyklus (0..1). Liefert die (wiederverwendete) Pose. */
    sample(u) {
      u = ((u % 1) + 1) % 1;
      const ks = this.keys, n = ks.length;
      let i = n - 1;
      for (let j = 0; j < n; j++) if (ks[j].t <= u) i = j;
      const j = (i + 1) % n;
      const t0 = ks[i].t, t1 = j === 0 ? 1 + ks[0].t : ks[j].t;
      const h = t1 - t0 || 1;
      const s = (u - t0) / h, s2 = s * s, s3 = s2 * s;
      const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
      const a = this.vals[i], b = this.vals[j], ma = this.tan[i], mb = this.tan[j];
      for (let c = 0; c < this.setters.length; c++) {
        const [o, k] = this.setters[c];
        o[k] = h00 * a[c] + h10 * h * ma[c] + h01 * b[c] + h11 * h * mb[c];
      }
      const act = this.pose.act;
      if (act) for (const k in act) act[k] = FA.clamp(act[k], 0, 1);
      return this.pose;
    }
  }

  FA.Timeline = Timeline;
  FA.util = { clone, merge, expand };
})();
