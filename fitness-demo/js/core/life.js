/* Natürlichkeits-Schicht: legt über die exakten Bewegungsdaten feine, lebendige Details,
   ohne die Übungsdaten zu verändern:
   - Atmung (ausatmen bei Anstrengung, Brustkorb hebt und senkt sich)
   - minimale Gewichtsverlagerung im Stand
   - jede Wiederholung ist leicht anders (Kopf, Rumpf, linke/rechte Seite)
   - leichtes Muskelzittern bei maximaler Anspannung */
(function () {
  'use strict';
  const FA = window.FA;
  const TAU = Math.PI * 2;
  /* deterministischer Zufall je Wiederholung */
  const rnd = (rep, k) => { const x = Math.sin(rep * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x) - 0.5; };

  FA.Life = {
    apply(pose, t, u, rep, ex) {
      const sway = ex.sway == null ? 1 : ex.sway;
      // Atmung: ein Atemzyklus pro Wiederholung, Ausatmen in der Anstrengungsphase
      const b = Math.sin(TAU * (u - (ex.breathShift || 0)) + Math.PI / 2);
      pose.breath = b;
      pose.spine.thorax = (pose.spine.thorax || 0) - 0.9 * b;
      pose.neck.pitch = (pose.neck.pitch || 0) + 0.6 * b;
      // Gewichtsverlagerung (Füße bleiben dank IK am Boden)
      pose.root.p[0] += sway * (0.7 * Math.sin(t * 0.83) + 0.25 * Math.sin(t * 1.9));
      pose.root.p[2] += sway * 0.45 * Math.sin(t * 0.61 + 1.3);
      pose.root.roll = (pose.root.roll || 0) + sway * 0.6 * Math.sin(t * 0.83 + 0.4);
      // Variation je Wiederholung, verläuft weich innerhalb der Wiederholung
      const env = Math.sin(Math.PI * u);
      pose.neck.yaw = (pose.neck.yaw || 0) + 4 * rnd(rep, 1) * env + 1.2 * Math.sin(t * 0.37);
      pose.spine.twist = (pose.spine.twist || 0) + 1.6 * rnd(rep, 2) * env;
      pose.spine.side = (pose.spine.side || 0) + 1.2 * rnd(rep, 3) * env;
      // Zittern bei maximaler Anspannung
      let mx = 0;
      for (const k in pose.act) mx = Math.max(mx, pose.act[k]);
      const tr = Math.max(0, mx - 0.85) * (Math.sin(t * 41) + 0.6 * Math.sin(t * 29.3));
      for (const side of ['L', 'R']) {
        const a = pose.arms[side], sg = side === 'L' ? 1 : -1;
        const asym = rnd(rep, side === 'L' ? 4 : 5) * env;
        if (a.mode === 'fk') {
          a.elbow += 5 * asym + 1.8 * tr * sg;
          a.abd += 1.5 * asym;
        } else if (Array.isArray(a.target)) {
          a.target[0] += 1.2 * asym * sg; a.target[1] += 1.5 * asym + 0.35 * tr;
        }
        a.shrug = (a.shrug || 0) + 0.45 * b;
      }
      if (pose.bar && !pose.bar.frame) pose.bar.p[1] += 0.3 * tr;
      return pose;
    }
  };
})();
