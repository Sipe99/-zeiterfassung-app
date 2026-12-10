/* Skelett des Fitnessmodells: berechnet aus einer Pose alle Gelenkpositionen und Segment-Koordinatensysteme.
   Rumpf: Vorwärtskinematik (Becken -> Lendenwirbel -> Brustkorb -> Kopf).
   Arme: wahlweise Winkel (fk) oder Zielpunkt (ik, z. B. Hand an der Stange). Beine: Zielpunkt der Fußgelenke. */
(function () {
  'use strict';
  const { V, M, F, ik2 } = window.FA;
  const FA = window.FA;

  const P = (FA.Proportions = {
    thigh: 44, shank: 43, upper: 31, fore: 27, gripOff: 6.5,
    hipW: 9.2, shoulderW: 19.8, shoulderY: 25.5, ankleH: 9.5
  });
  const SIDES = [['L', 1], ['R', -1]];

  /* Segment-Frames aus drei Gelenkpunkten. ant = Vorderseite des oberen Segments (Bizeps- bzw. Quadrizepsseite). */
  function chainFrames(A, B, C, ant) {
    const au = V.norm(V.sub(B, A)), al = V.norm(V.sub(C, B));
    const zu = V.perp(ant, au);
    const N = V.cross(au, zu);
    const zl = V.norm(V.cross(N, al));
    const yu = V.mul(au, -1), yl = V.mul(al, -1);
    return {
      up: { o: A, R: M.axes(V.cross(yu, zu), yu, zu) },
      lo: { o: B, R: M.axes(V.cross(yl, zl), yl, zl) },
      bend: Math.acos(FA.clamp(V.dot(au, al), -1, 1)) / FA.RAD
    };
  }

  function toW(rig, frame, p) { const f = frame && rig.f[frame]; return f ? F.pt(f, p) : p.slice(); }
  function toD(rig, frame, d) { const f = frame && rig.f[frame]; return V.norm(f ? F.dir(f, d) : d); }

  function solveArm(rig, a, k, sg) {
    const T = rig.f.thorax;
    const S = F.pt(T, [sg * P.shoulderW, P.shoulderY + (a.shrug || 0), -1 + (a.protract || 0)]);
    let E, W, ant;
    if (a.mode === 'fk') {
      const Ru = M.chain(T.R, M.rx(-(a.flex || 0)), M.rz(sg * (a.abd || 0)), M.ry(sg * (a.rot || 0)));
      E = V.add(S, M.ap(Ru, [0, -P.upper, 0]));
      W = V.add(E, M.ap(M.mul(Ru, M.rx(-(a.elbow || 0))), [0, -P.fore, 0]));
      ant = M.col(Ru, 2);
    } else {
      const tgt = a.target === 'bar' ? V.madd(rig.bar.c, rig.bar.axis, sg * a.gripW) : toW(rig, a.frame, a.target);
      const pole = toD(rig, a.frame, a.pole || [0, -1, -1]);
      const flat = a.hand === 'flat';
      const s = ik2(S, tgt, P.upper, flat ? P.fore : P.fore + P.gripOff, pole);
      E = s.mid;
      W = flat ? s.end : V.madd(E, V.norm(V.sub(s.end, E)), P.fore);
      ant = V.mul(pole, -1);
      rig.info['reach' + k] = s.reach;
    }
    const ch = chainFrames(S, E, W, ant);
    const af = V.norm(V.sub(W, E));
    let HR;
    if (a.mode === 'fk') HR = M.mul(ch.lo.R, M.ry(-sg * (a.pron || 0)));
    else if (a.hand === 'flat') {
      const y = M.ap(rig.yawR, [0, 0, -1]), z = [0, -1, 0];
      HR = M.axes(V.cross(y, z), y, z);
    } else {
      const gh = a.target === 'bar' ? rig.bar.axis : toD(rig, a.frame, a.grip || [1, 0, 0]);
      let x = V.perp(gh, af);
      const y = V.mul(af, -1);
      let z = V.cross(x, y);
      if (a.palm && V.dot(z, toD(rig, a.frame, a.palm)) < 0) { x = V.mul(x, -1); z = V.mul(z, -1); }
      HR = M.axes(x, y, z);
    }
    rig.f['up' + k] = ch.up;
    rig.f['fo' + k] = ch.lo;
    rig.f['ha' + k] = { o: W, R: HR, flat: a.hand === 'flat' };
    rig.p['shoulder' + k] = S; rig.p['elbow' + k] = E; rig.p['wrist' + k] = W;
    rig.p['grip' + k] = V.madd(W, af, P.gripOff);
    rig.info['elbow' + k] = ch.bend;
  }

  function solveLeg(rig, l, k, sg, yaw) {
    const H = F.pt(rig.f.pelvis, [sg * P.hipW, 0, 0]);
    const FR = M.chain(M.ry(yaw + sg * (l.toeOut || 0)), M.rx(l.footPitch || 0));
    const pole = l.pole ? V.norm(l.pole) : V.norm(V.add(M.col(FR, 2), [0, 0.1, 0]));
    const s = ik2(H, l.target, P.thigh, P.shank, pole);
    const ch = chainFrames(H, s.mid, s.end, pole);
    rig.f['th' + k] = ch.up;
    rig.f['sh' + k] = ch.lo;
    rig.f['ft' + k] = { o: s.end, R: FR };
    rig.p['hip' + k] = H; rig.p['knee' + k] = s.mid; rig.p['ankle' + k] = s.end;
    rig.info['knee' + k] = ch.bend;
    rig.info['legReach' + k] = s.reach;
  }

  FA.solveRig = function (pose) {
    const rig = { f: {}, p: {}, info: {}, pose };
    const r = pose.root, sp = pose.spine || {}, nk = pose.neck || {};
    const yaw = r.yaw || 0;
    rig.yawR = M.ry(yaw);
    const Rp = M.chain(M.ry(yaw), M.rx(r.pitch || 0), M.rz(r.roll || 0));
    const pelvis = { o: r.p.slice(), R: Rp };
    const lumbar = { o: F.pt(pelvis, [0, 8, -2]), R: M.chain(Rp, M.rx(sp.lumbar || 0), M.rz(sp.side || 0)) };
    const thorax = { o: F.pt(lumbar, [0, 18, 0]), R: M.chain(lumbar.R, M.rx(sp.thorax || 0), M.ry(sp.twist || 0)) };
    const head = { o: F.pt(thorax, [0, 30, -1]), R: M.chain(thorax.R, M.ry(nk.yaw || 0), M.rx(nk.pitch || 0)) };
    Object.assign(rig.f, { pelvis, lumbar, thorax, head });
    if (pose.bar) {
      const b = pose.bar;
      rig.bar = { c: toW(rig, b.frame, b.p), axis: toD(rig, b.frame, b.axis || [1, 0, 0]) };
    }
    for (const [k, sg] of SIDES) {
      solveArm(rig, pose.arms[k], k, sg);
      solveLeg(rig, pose.legs[k], k, sg, yaw);
    }
    return rig;
  };
})();
