/* Animationsengine: Zeitsteuerung (Play/Pause, Tempo, Wiederholungen, Phasen),
   Kamera (Drehen, automatischer Bildausschnitt) und Render-Schleife mit requestAnimationFrame. */
(function () {
  'use strict';
  const FA = window.FA;
  const { V, M } = FA;

  FA.exercises = [];
  FA.registerExercise = (ex) => FA.exercises.push(ex);

  /* Baut die komplette Szene (Körper + Geräte) für eine Pose. */
  FA.buildScene = function (ex, pose, fig) {
    const rig = FA.solveRig(pose);
    const groups = FA.buildBody(rig, pose.act, fig);
    if (ex.scene) for (const g of ex.scene(rig, pose, FA.Props) || []) groups.push(g);
    return { rig, groups };
  };

  class Player {
    constructor(canvas) {
      this.cv = canvas;
      this.r = new FA.Renderer(canvas);
      this.time = 0; this.playing = true; this.speed = 1;
      this.yaw = 0; this.pitch = 8; this.tYaw = 0; this.tPitch = 8;
      this.fit = null; this.view = { k: 3, ox: 0, oy: 0 };
      this.showPath = false;
      this.life = true;
      this.fig = FA.FIGURES.anatomie;
      this.mode = '2d';
      this.cv3 = null;
      this.listeners = [];
      this.last = 0; this.fpsAcc = 0; this.fpsN = 0; this.fps = 60;
      this.resize();
      const ro = new ResizeObserver(() => { this.resize(); this.fitDirty = true; });
      ro.observe(canvas);
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    }
    on(fn) { this.listeners.push(fn); }

    load(ex) {
      this.ex = ex;
      this.tl = new FA.Timeline(ex);
      this.time = 0;
      this.setCamera(ex.camera.yaw, ex.camera.pitch, true);
      // Szenen-Ausdehnung über den ganzen Bewegungsablauf (für den Bildausschnitt)
      const pts = [];
      for (let i = 0; i < 12; i++) FA.Renderer.extents(FA.buildScene(ex, this.tl.sample(i / 12)).groups, pts);
      this.extPts = pts;
      // Bewegungsbahn vorberechnen
      this.path = [];
      for (let i = 0; i <= 72; i++) {
        const sc = FA.solveRig(this.tl.sample(i / 72));
        this.path.push(ex.track === 'bar' && sc.bar ? sc.bar.c : sc.p[ex.track || 'gripL']);
      }
      this.fitDirty = true; this.snap = true;
    }

    setCamera(yaw, pitch, instant) {
      this.tYaw = yaw; this.tPitch = pitch;
      if (instant) { this.yaw = yaw; this.pitch = pitch; }
      this.fitDirty = true;
    }

    get dur() { return this.ex.duration; }
    get u() { return (this.time / this.dur) % 1; }
    get rep() { return Math.floor(this.time / this.dur) + 1; }
    seek(u) { this.time = (this.rep - 1) * this.dur + FA.clamp(u, 0, 0.9999) * this.dur; }
    reset() { this.time = 0; }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = this.cv.clientWidth, h = this.cv.clientHeight;
      this.cv.width = Math.max(1, Math.round(w * dpr)); this.cv.height = Math.max(1, Math.round(h * dpr));
      this.dpr = dpr; this.W = w; this.H = h;
    }

    computeFit() {
      this.r.setView(this.yaw, this.pitch);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const [p, rad] of this.extPts) {
        const q = this.r.unitXY(p);
        x0 = Math.min(x0, q[0] - rad); x1 = Math.max(x1, q[0] + rad);
        y0 = Math.min(y0, q[1] - rad); y1 = Math.max(y1, q[1] + rad);
      }
      const W = this.W, H = this.H;
      const padT = H < 520 ? 70 : 84, padB = W < 600 ? 66 : 48;
      const k = Math.min((W * 0.88) / (x1 - x0), (H - padT - padB) / (y1 - y0));
      return { k, ox: W / 2 - ((x0 + x1) / 2) * k, oy: padT + (H - padT - padB) / 2 - ((y0 + y1) / 2) * k };
    }

    loop(ts) {
      const dt = Math.min(0.05, (ts - (this.last || ts)) / 1000);
      this.last = ts;
      if (dt > 0) { this.fpsAcc += dt; this.fpsN++; if (this.fpsAcc > 0.5) { this.fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; } }
      if (this.ex) {
        if (this.playing) this.time += dt * this.speed;
        const e = 1 - Math.exp(-dt * 9);
        let dy = ((this.tYaw - this.yaw + 540) % 360) - 180;
        if (Math.abs(dy) > 0.01 || Math.abs(this.tPitch - this.pitch) > 0.01) {
          this.yaw += dy * e; this.pitch += (this.tPitch - this.pitch) * e; this.fitDirty = true;
        }
        if (this.fitDirty) { this.fit = this.computeFit(); this.fitDirty = false; }
        const v = this.view, f = this.fit, e2 = this.snap ? 1 : 1 - Math.exp(-dt * 6);
        this.snap = false;
        v.k += (f.k - v.k) * e2; v.ox += (f.ox - v.ox) * e2; v.oy += (f.oy - v.oy) * e2;
        this.draw();
        for (const fn of this.listeners) fn(this);
      }
      requestAnimationFrame(this.loop);
    }

    draw() {
      const r = this.r, ctx = r.ctx, W = this.W, H = this.H;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      r.k = this.view.k; r.ox = this.view.ox; r.oy = this.view.oy;
      r.setView(this.yaw, this.pitch);
      const pose = this.tl.sample(this.u);
      if (this.life) FA.Life.apply(pose, this.time, this.u, this.rep, this.ex);
      else pose.breath = 0;
      this.pose = pose;
      r.mats = this.fig.mats;
      const { rig, groups } = FA.buildScene(this.ex, pose, this.fig);
      this.rig = rig;
      if (this.mode === '3d' && FA.R3D) {
        if (!this.r3d) this.r3d = new FA.R3D(this.cv3);
        this.r3d.highlight = r.highlight;
        this.r3d.render(this, groups, rig);
        return;
      }
      // Hintergrund-Lichtkegel hinter der Figur
      const c = r.P(rig.f.thorax.o);
      const bg = ctx.createRadialGradient(c[0], c[1] - 20, 0, c[0], c[1], Math.max(W, H) * 0.62);
      bg.addColorStop(0, 'rgba(66,88,128,.34)'); bg.addColorStop(0.5, 'rgba(32,44,68,.16)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      // Boden + Kontaktschatten
      const fc = this.ex.floor || [0, 0, 0];
      const sp = [];
      for (const k of ['L', 'R']) {
        sp.push([V.add(rig.f['ft' + k].o, M.ap(rig.f['ft' + k].R, [0, 0, 6])), 16, 0.55]);
        sp.push([rig.p['knee' + k], 14, 0.3]);
        sp.push([rig.p['wrist' + k], 9, 0.35]);
      }
      sp.push([rig.f.pelvis.o, 30, 0.4]);
      sp.push([rig.f.thorax.o, 30, 0.3]);
      for (const s of this.ex.shadows || []) sp.push(s);
      r.floor(fc, this.ex.floorR || 95, sp);
      r.drawGroups(groups);
      if (this.showPath) this.drawPath();
    }

    drawPath() {
      const r = this.r, ctx = r.ctx;
      const pts = this.path.map((p) => r.P(p));
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(120,200,255,.75)';
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
      ctx.setLineDash([]);
      const cur = this.ex.track === 'bar' && this.rig.bar ? this.rig.bar.c : this.rig.p[this.ex.track || 'gripL'];
      const q = r.P(cur);
      ctx.fillStyle = '#7cc8ff'; ctx.shadowColor = 'rgba(124,200,255,.9)'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  FA.Player = Player;
})();
