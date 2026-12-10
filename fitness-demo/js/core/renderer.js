/* Renderer: projiziert die 3D-Formen orthografisch auf ein HTML5-Canvas.
   Körperteile werden pro Gruppe mit gemeinsamer Kontur, weicher Lichtführung,
   Muskeldefinition und farbiger Aktivierungsanzeige gezeichnet. */
(function () {
  'use strict';
  const FA = window.FA;
  const { V, M } = FA;
  const TAU = Math.PI * 2;
  const LIGHT = (() => { const l = Math.hypot(-0.42, -0.9); return [-0.42 / l, -0.9 / l]; })();
  const LIGHT3 = V.norm([-0.35, 0.85, 0.55]);

  /* Materialien: hell, mittel, dunkel + Glanz */
  const MAT = {
    skin: { c: ['#d3dbe6', '#8590a3', '#2a3140'], hi: 0.3, out: 'rgba(4,6,11,.92)' },
    cloth: { c: ['#3a4150', '#1b1f28', '#0b0d12'], hi: 0.1, seam: true },
    shoe: { c: ['#4a5262', '#262b35', '#10131a'], hi: 0.16, seam: true },
    sole: { c: ['#f2f4f7', '#c4c9d1', '#7d8490'], hi: 0.1, seam: true },
    trim: { c: ['#ff8a5c', '#ff5a36', '#a3301a'], hi: 0.15, seam: true },
    hair: { c: ['#3b3632', '#211e1b', '#0d0c0b'], hi: 0.12, seam: true }
  };
  const SOLID = {
    chrome: { stops: ['#262a31', '#eef2f7', '#9ba4b1', '#4b525e', '#1e2228'] },
    chromeCyl: { side: '#59616e', face: '#c3cad4', rim: '#e9edf2' },
    dbplate: { side: '#121418', face: '#25292f', rim: '#3a3f47', hub: '#8e97a4' },
    plateBlue: { side: '#0e1a2e', face: '#1d4f9c', rim: '#4d84d8', hub: '#c3cad4' },
    plateBlack: { side: '#0f1114', face: '#22262c', rim: '#3d434c', hub: '#c3cad4' },
    roller: { side: '#14171c', face: '#2a2f38', rim: '#3c424c', hub: '#9aa3af' },
    pad: { base: [42, 46, 56] },
    frame: { base: [64, 71, 84] },
    stack: { base: [30, 33, 40] },
    stackHi: { base: [205, 76, 52] },
    cable: { color: 'rgba(200,208,220,.85)' }
  };

  function rgb(c, f) { return `rgb(${Math.round(Math.min(255, c[0] * f))},${Math.round(Math.min(255, c[1] * f))},${Math.round(Math.min(255, c[2] * f))})`; }

  class Renderer {
    constructor(canvas) {
      this.cv = canvas;
      this.ctx = canvas.getContext('2d');
      this.k = 3; this.ox = 0; this.oy = 0;
      this.yaw = 0; this.pitch = 0;
      this.highlight = true;
      this.lw = 1;
      this.mats = MAT;
      this.depthShadow = true;
    }
    setView(yaw, pitch) { this.yaw = yaw; this.pitch = pitch; this.Rv = M.mul(M.rx(pitch), M.ry(yaw)); }
    /* Welt -> [x, y, Tiefe] (Tiefe größer = weiter weg) */
    P(p) { const q = M.ap(this.Rv, p); return [this.ox + q[0] * this.k, this.oy - q[1] * this.k, -q[2]]; }
    D(d) { const q = M.ap(this.Rv, d); return [q[0] * this.k, -q[1] * this.k, q[2]]; }
    unitXY(p) { const q = M.ap(this.Rv, p); return [q[0], -q[1]]; }

    /* ---------- Projektion der Formen ---------- */
    project(pr) {
      const s = { pr, mat: pr.mat };
      if (pr.k === 'ell') {
        const c = this.P(pr.c);
        let a = 0, b = 0, d = 0;
        for (const ax of pr.ax) { const q = this.D(ax); a += q[0] * q[0]; b += q[0] * q[1]; d += q[1] * q[1]; }
        const tr = (a + d) / 2, df = Math.sqrt(((a - d) / 2) ** 2 + b * b);
        s.x = c[0]; s.y = c[1]; s.z = c[2];
        s.r1 = Math.sqrt(Math.max(tr + df, 0.01)); s.r2 = Math.sqrt(Math.max(tr - df, 0.01));
        s.ang = 0.5 * Math.atan2(2 * b, a - d);
        if (pr.n) s.face = M.ap(this.Rv, pr.n)[2];
        s.path = (ctx) => { ctx.moveTo(s.x + s.r1 * Math.cos(s.ang), s.y + s.r1 * Math.sin(s.ang)); ctx.ellipse(s.x, s.y, s.r1, s.r2, s.ang, 0, TAU); };
        s.bb = [s.x - s.r1, s.y - s.r1, s.x + s.r1, s.y + s.r1];
      } else if (pr.k === 'cap') {
        const a = this.P(pr.a), b = this.P(pr.b), ra = pr.ra * this.k, rb = pr.rb * this.k;
        s.a = a; s.b = b; s.ra = ra; s.rb = rb; s.z = (a[2] + b[2]) / 2;
        s.x = (a[0] + b[0]) / 2; s.y = (a[1] + b[1]) / 2;
        s.path = (ctx) => capPath(ctx, a[0], a[1], ra, b[0], b[1], rb);
        const r = Math.max(ra, rb);
        s.bb = [Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r];
      } else if (pr.k === 'cyl') {
        const c = this.P(pr.c);
        const e1 = V.perp([0.31, 0.77, 0.55], pr.u), e2 = V.cross(pr.u, e1);
        const A = this.D(V.mul(e1, pr.r)), B = this.D(V.mul(e2, pr.r)), d = this.D(V.mul(pr.u, pr.h / 2));
        const a = A[0] * A[0] + B[0] * B[0], b = A[0] * A[1] + B[0] * B[1], dd = A[1] * A[1] + B[1] * B[1];
        const tr = (a + dd) / 2, df = Math.sqrt(((a - dd) / 2) ** 2 + b * b);
        s.x = c[0]; s.y = c[1]; s.z = c[2];
        s.r1 = Math.sqrt(Math.max(tr + df, 0.01)); s.r2 = Math.sqrt(Math.max(tr - df, 0.01)); s.ang = 0.5 * Math.atan2(2 * b, a - dd);
        s.d = d; s.front = d[2] > 0 ? 1 : -1;
        s.bb = [s.x - s.r1 - Math.abs(d[0]), s.y - s.r1 - Math.abs(d[1]), s.x + s.r1 + Math.abs(d[0]), s.y + s.r1 + Math.abs(d[1])];
      } else if (pr.k === 'box') {
        const c = this.P(pr.c);
        s.x = c[0]; s.y = c[1]; s.z = c[2];
        s.faces = [];
        for (let i = 0; i < 3; i++) for (const sg of [-1, 1]) {
          const n = V.mul(pr.hs[i], sg), nv = M.ap(this.Rv, n);
          if (nv[2] <= 1e-6) continue;
          const j = (i + 1) % 3, l = (i + 2) % 3, fc = V.add(pr.c, n);
          const pts = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, w]) => this.P(V.add(V.madd(fc, pr.hs[j], u), V.mul(pr.hs[l], w))));
          s.faces.push({ pts, n: V.norm(n) });
        }
        const xs = [], ys = [];
        for (const fc of s.faces) for (const p of fc.pts) { xs.push(p[0]); ys.push(p[1]); }
        s.bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      } else if (pr.k === 'line') {
        s.a = this.P(pr.a); s.b = this.P(pr.b); s.z = (s.a[2] + s.b[2]) / 2;
        s.bb = [Math.min(s.a[0], s.b[0]), Math.min(s.a[1], s.b[1]), Math.max(s.a[0], s.b[0]), Math.max(s.a[1], s.b[1])];
      }
      return s;
    }

    groupDepth(gp) {
      let z = 0, n = 0;
      for (const pr of gp.prims) {
        const c = pr.c || V.lerp(pr.a, pr.b, 0.5);
        const q = M.ap(this.Rv, c);
        z += -q[2]; n++;
      }
      return (n ? z / n : 0) + (gp.bias || 0);
    }

    /* ---------- Zeichnen ---------- */
    drawGroups(groups) {
      const list = groups.map((g) => ({ g, z: this.groupDepth(g) })).sort((a, b) => b.z - a.z);
      for (const { g } of list) {
        if (g.style === 'body') this.drawBody(g);
        else this.drawSolid(g);
      }
    }

    drawBody(g) {
      const ctx = this.ctx;
      const sh = g.prims.map((p) => this.project(p));
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const s of sh) { x0 = Math.min(x0, s.bb[0]); y0 = Math.min(y0, s.bb[1]); x1 = Math.max(x1, s.bb[2]); y1 = Math.max(y1, s.bb[3]); }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.max(20, Math.hypot(x1 - x0, y1 - y0) / 2);
      const solid = sh.filter((s) => s.mat !== 'decal');
      const MT = this.mats;
      // weicher Schatten auf dahinterliegende Körperteile (Tiefe)
      if (this.depthShadow) {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,.42)'; ctx.shadowBlur = this.k * 2.6; ctx.shadowOffsetY = this.k * 0.7;
        ctx.beginPath();
        for (const s of solid) s.path(ctx);
        ctx.fillStyle = MT.skin.out; ctx.fill('nonzero');
        ctx.restore();
      }
      // gemeinsame Kontur
      ctx.beginPath();
      for (const s of solid) s.path(ctx);
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1.6, this.k * 0.75);
      ctx.strokeStyle = MT.skin.out;
      ctx.stroke();
      for (const mk of ['skin', 'cloth', 'band', 'eye', 'sole', 'shoe', 'hair']) {
        const ss = sh.filter((s) => s.mat === mk).sort((a, b) => b.z - a.z);
        if (!ss.length) continue;
        const m = MT[mk] || MAT[mk];
        if (m.seam) {
          ctx.beginPath();
          for (const s of ss) s.path(ctx);
          ctx.lineWidth = Math.max(1.1, this.k * 0.45);
          ctx.strokeStyle = 'rgba(3,4,8,.8)';
          ctx.stroke();
        }
        const gr = ctx.createLinearGradient(cx + LIGHT[0] * R, cy + LIGHT[1] * R, cx - LIGHT[0] * R, cy - LIGHT[1] * R);
        gr.addColorStop(0, m.c[0]); gr.addColorStop(0.5, m.c[1]); gr.addColorStop(1, m.c[2]);
        ctx.fillStyle = gr;
        for (const s of ss) { ctx.beginPath(); s.path(ctx); ctx.fill(); }
        for (const s of ss) this.sheen(s, m.hi);
        if (mk === 'skin') for (const s of ss) if (s.pr.mus) this.muscle(s, 1);
        if (mk === 'cloth') for (const s of ss) if (s.pr.mus && s.pr.over) this.muscle(s, 0.75, true);
      }
      for (const s of sh) {
        if (s.mat !== 'decal' || s.r2 < 0.3) continue;
        const vis = s.face == null ? 1 : FA.smooth(0.05, 0.5, s.face);
        if (vis < 0.02) continue;
        ctx.globalAlpha = vis;
        ctx.fillStyle = s.pr.color;
        ctx.beginPath(); s.path(ctx); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    /* weicher Glanz – läuft zum Rand hin auf 0 aus, daher nahtlos */
    sheen(s, hi) {
      const ctx = this.ctx;
      if (s.pr.k === 'ell') {
        if (s.r2 < 0.8) return;
        this.unit(s, (lx, ly) => {
          const gr = ctx.createRadialGradient(lx * 0.42, ly * 0.42, 0, 0, 0, 1);
          gr.addColorStop(0, `rgba(255,255,255,${hi})`);
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          return gr;
        });
      } else if (s.pr.k === 'cap') {
        const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = Math.hypot(dx, dy) || 1;
        let nx = -dy / L, ny = dx / L;
        if (nx * LIGHT[0] + ny * LIGHT[1] < 0) { nx = -nx; ny = -ny; }
        const r = Math.max(s.ra, s.rb);
        const gr = ctx.createLinearGradient(s.x - nx * r, s.y - ny * r, s.x + nx * r, s.y + ny * r);
        gr.addColorStop(0, 'rgba(0,0,0,0)');
        gr.addColorStop(0.5, 'rgba(255,255,255,0)');
        gr.addColorStop(0.76, `rgba(255,255,255,${hi * 0.8})`);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gr;
        ctx.beginPath(); s.path(ctx); ctx.fill();
      }
    }

    /* Füllt eine Ellipse im Einheitskreis-Raum (radiale Verläufe passen sich der Ellipsenform an) */
    unit(s, mk, comp) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(s.x, s.y); ctx.rotate(s.ang); ctx.scale(s.r1, Math.max(s.r2, 0.5));
      const ca = Math.cos(-s.ang), sa = Math.sin(-s.ang);
      let lx = LIGHT[0] * ca - LIGHT[1] * sa, ly = LIGHT[0] * sa + LIGHT[1] * ca;
      const l = Math.hypot(lx, ly) || 1; lx /= l; ly /= l;
      if (comp) ctx.globalCompositeOperation = comp;
      ctx.fillStyle = mk(lx, ly);
      ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
      ctx.restore();
    }

    muscle(s, strength, overCloth) {
      const pr = s.pr;
      const vis = s.face == null ? 1 : FA.smooth(-0.32, 0.4, s.face);
      if (vis <= 0.02 || s.r2 < 0.8) return;
      const a = pr.act || 0;
      if (!overCloth) {
        const dA = 0.2 * vis * pr.def * (0.65 + 0.7 * a);
        this.unit(s, (lx, ly) => {
          const gr = this.ctx.createRadialGradient(lx * 0.3, ly * 0.3, 0, 0, 0, 1);
          gr.addColorStop(0, `rgba(255,255,255,${0.16 * vis * Math.min(1, pr.def)})`);
          gr.addColorStop(0.42, 'rgba(255,255,255,0)');
          const dc = this.mats.skin.def || '8,12,22';
          gr.addColorStop(0.74, `rgba(${dc},0)`);
          gr.addColorStop(0.93, `rgba(${dc},${dA})`);
          gr.addColorStop(1, `rgba(${dc},0)`);
          return gr;
        });
      }
      if (!this.highlight || a < 0.02) return;
      const A = a * vis * strength;
      this.unit(s, (lx, ly) => {
        const gr = this.ctx.createRadialGradient(lx * 0.22, ly * 0.22, 0, 0, 0, 1);
        gr.addColorStop(0, `rgba(255,${Math.round(150 - 60 * a)},70,${0.92 * A})`);
        gr.addColorStop(0.62, `rgba(255,72,44,${0.72 * A})`);
        gr.addColorStop(1, 'rgba(255,50,40,0)');
        return gr;
      });
      if (a > 0.35) this.unit(s, () => {
        const gr = this.ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        gr.addColorStop(0, `rgba(255,120,60,${0.28 * (a - 0.35) * vis * strength})`);
        gr.addColorStop(1, 'rgba(255,60,30,0)');
        return gr;
      }, 'lighter');
    }

    drawSolid(g) {
      const sh = g.prims.map((p) => this.project(p)).sort((a, b) => b.z - a.z);
      for (const s of sh) {
        if (s.pr.k === 'cap') this.metalCap(s);
        else if (s.pr.k === 'cyl') this.cylinder(s);
        else if (s.pr.k === 'box') this.boxDraw(s);
        else if (s.pr.k === 'line') this.lineDraw(s);
        else if (s.pr.k === 'ell') { const ctx = this.ctx; ctx.beginPath(); s.path(ctx); ctx.fillStyle = s.pr.color || '#444'; ctx.fill(); }
      }
    }

    metalCap(s) {
      const ctx = this.ctx, st = SOLID[s.mat] || SOLID.chrome;
      const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = Math.hypot(dx, dy) || 1;
      let nx = -dy / L, ny = dx / L;
      if (nx * LIGHT[0] + ny * LIGHT[1] < 0) { nx = -nx; ny = -ny; }
      const r = Math.max(s.ra, s.rb);
      const gr = ctx.createLinearGradient(s.x - nx * r, s.y - ny * r, s.x + nx * r, s.y + ny * r);
      const n = st.stops.length;
      st.stops.slice().reverse().forEach((c, i) => gr.addColorStop(i / (n - 1), c));
      ctx.beginPath(); s.path(ctx);
      ctx.lineWidth = Math.max(1, this.k * 0.3); ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.stroke();
      ctx.fillStyle = gr; ctx.fill();
    }

    cylinder(s) {
      const ctx = this.ctx, st = SOLID[s.mat] || SOLID.dbplate;
      const d = s.d, ang = s.ang, r1 = s.r1, r2 = s.r2;
      const ca = Math.cos(-ang), sa = Math.sin(-ang);
      const dx = d[0] * ca - d[1] * sa, dy = d[0] * sa + d[1] * ca;
      const t0 = Math.atan2(-r2 * dx, r1 * dy);
      const pt = (t, sg) => {
        const ex = r1 * Math.cos(t), ey = r2 * Math.sin(t);
        return [s.x + sg * d[0] + ex * Math.cos(ang) - ey * Math.sin(ang), s.y + sg * d[1] + ex * Math.sin(ang) + ey * Math.cos(ang)];
      };
      const fsg = s.front; // +1: Seite +u zeigt zur Kamera
      const ell = (sg, sc) => { ctx.moveTo(s.x + sg * d[0] + r1 * sc * Math.cos(ang), s.y + sg * d[1] + r1 * sc * Math.sin(ang)); ctx.ellipse(s.x + sg * d[0], s.y + sg * d[1], r1 * sc, r2 * sc, ang, 0, TAU); };
      ctx.lineWidth = Math.max(1, this.k * 0.3); ctx.strokeStyle = 'rgba(0,0,0,.75)';
      // Rückseite + Mantel
      ctx.beginPath(); ell(-fsg, 1);
      const p0 = pt(t0, -fsg), p1 = pt(t0 + Math.PI, -fsg), p2 = pt(t0 + Math.PI, fsg), p3 = pt(t0, fsg);
      ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.closePath();
      ctx.fillStyle = st.side; ctx.stroke(); ctx.fill();
      // Vorderseite
      const fx = s.x + fsg * d[0], fy = s.y + fsg * d[1];
      ctx.beginPath(); ell(fsg, 1);
      const gr = ctx.createLinearGradient(fx + LIGHT[0] * r1, fy + LIGHT[1] * r1, fx - LIGHT[0] * r1, fy - LIGHT[1] * r1);
      gr.addColorStop(0, st.rim); gr.addColorStop(0.45, st.face); gr.addColorStop(1, st.side);
      ctx.fillStyle = gr; ctx.stroke(); ctx.fill();
      if (st.hub && r2 > 2) {
        ctx.beginPath(); ell(fsg, 0.86); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); ell(fsg, 0.22); ctx.fillStyle = st.hub; ctx.fill();
        ctx.beginPath(); ell(fsg, 0.1); ctx.fillStyle = '#15181d'; ctx.fill();
      }
    }

    boxDraw(s) {
      const ctx = this.ctx, st = SOLID[s.mat] || SOLID.frame;
      for (const f of s.faces) {
        const l = 0.5 + 0.55 * Math.max(0, V.dot(f.n, LIGHT3)) + 0.15 * f.n[1];
        ctx.beginPath();
        f.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.fillStyle = rgb(st.base, l);
        ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.stroke();
      }
    }

    lineDraw(s) {
      const ctx = this.ctx;
      ctx.beginPath(); ctx.moveTo(s.a[0], s.a[1]); ctx.lineTo(s.b[0], s.b[1]);
      ctx.lineWidth = Math.max(1, s.pr.w * this.k); ctx.strokeStyle = (SOLID[s.mat] || SOLID.cable).color; ctx.stroke();
    }

    /* Boden-Ellipse und weiche Kontaktschatten */
    floor(center, radius, shadowPts) {
      const ctx = this.ctx;
      const e = this.project(FA.Prim.ellW(center, [[radius, 0, 0], [0, 0.01, 0], [0, 0, radius]], 'floor'));
      ctx.save();
      ctx.translate(e.x, e.y); ctx.rotate(e.ang); ctx.scale(e.r1, Math.max(e.r2, 1));
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, 'rgba(70,86,112,.42)'); gr.addColorStop(0.55, 'rgba(40,50,68,.25)'); gr.addColorStop(1, 'rgba(20,26,36,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(140,165,205,.08)'; ctx.lineWidth = 1 / Math.max(e.r1, 1);
      for (const rr of [0.35, 0.62, 0.9]) { ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.stroke(); }
      ctx.restore();
      for (const [p, size, alpha] of shadowPts) {
        const h = Math.max(0, p[1]);
        const a = alpha * Math.exp(-h / 55);
        if (a < 0.01) continue;
        const sz = size * (1 + h / 90);
        const s = this.project(FA.Prim.ellW([p[0], 0.2, p[2]], [[sz, 0, 0], [0, 0.01, 0], [0, 0, sz]], 'floor'));
        ctx.save();
        ctx.translate(s.x, s.y); ctx.rotate(s.ang); ctx.scale(s.r1, Math.max(s.r2, 0.6));
        const g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g2.addColorStop(0, `rgba(0,0,0,${a})`); g2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }

    /* Für den automatischen Bildausschnitt: Punkte (mit Radius) einer Szene */
    static extents(groups, out) {
      for (const g of groups) for (const p of g.prims) {
        if (p.k === 'ell') out.push([p.c, Math.max(V.len(p.ax[0]), V.len(p.ax[1]), V.len(p.ax[2]))]);
        else if (p.k === 'cap' || p.k === 'line') { out.push([p.a, p.ra || 1]); out.push([p.b, p.rb || 1]); }
        else if (p.k === 'cyl') out.push([p.c, Math.max(p.r, p.h)]);
        else if (p.k === 'box') for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1])
          out.push([V.add(V.add(V.madd(p.c, p.hs[0], sx), V.mul(p.hs[1], sy)), V.mul(p.hs[2], sz)), 0]);
      }
      return out;
    }
  }

  function capPath(ctx, ax, ay, ra, bx, by, rb) {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    if (L <= Math.abs(ra - rb) + 0.01) {
      const [x, y, r] = ra >= rb ? [ax, ay, ra] : [bx, by, rb];
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); return;
    }
    const th = Math.atan2(dy, dx), ph = Math.acos((ra - rb) / L);
    ctx.moveTo(ax + ra * Math.cos(th + ph), ay + ra * Math.sin(th + ph));
    ctx.arc(ax, ay, ra, th + ph, th + TAU - ph);
    ctx.arc(bx, by, rb, th - ph, th + ph);
    ctx.closePath();
  }

  FA.Renderer = Renderer;
  FA.SOLID = SOLID;
  FA.MAT = MAT;
})();
