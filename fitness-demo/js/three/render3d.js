/* 3D-Renderer (WebGL, three.js): stellt dieselbe Szene wie der 2D-Renderer als echte 3D-Szene dar.
   Cel-Shading (Toon-Materialien) + schwarze Konturen im Anime-Stil, Licht mit Schatten und Gegenlicht.
   Skelett, Bewegungsdaten und Übungen bleiben unverändert – nur die Darstellung wechselt. */
import * as THREE from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';

const FA = window.FA;
const { V } = FA;

function parseCol(str) {
  const m = /rgba?\(([^)]+)\)/.exec(str);
  if (!m) return { c: new THREE.Color(str), a: 1 };
  const p = m[1].split(',').map(Number);
  return { c: new THREE.Color(p[0] / 255, p[1] / 255, p[2] / 255), a: p.length > 3 ? p[3] : 1 };
}

const SOLID3 = {
  chrome: '#d9dee6', chromeCyl: '#c3cad4', dbplate: '#2a2e36', plateBlue: '#2a63c4', plateBlack: '#2b2f37',
  roller: '#2f343e', pad: '#353a46', frame: '#5b6476', stack: '#30353f', stackHi: '#ff5a36', cable: '#c8d0dc'
};

class R3D {
  constructor(canvas) {
    this.cv = canvas;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.effect = new OutlineEffect(r, { defaultThickness: 0.0042, defaultColor: [0.03, 0.02, 0.04], defaultAlpha: 1 });

    const sc = (this.scene = new THREE.Scene());
    this.cam = new THREE.PerspectiveCamera(30, 1, 5, 4000);
    // Toon-Verlauf: 4 harte Lichtstufen
    const g = new Uint8Array([70, 70, 70, 255, 145, 145, 145, 255, 205, 205, 205, 255, 255, 255, 255, 255]);
    this.grad = new THREE.DataTexture(g, 4, 1, THREE.RGBAFormat);
    this.grad.minFilter = this.grad.magFilter = THREE.NearestFilter;
    this.grad.needsUpdate = true;

    sc.add(new THREE.HemisphereLight(0xc4d6ff, 0x2a1d16, 1.1));
    const key = (this.key = new THREE.DirectionalLight(0xfff4e8, 2.4));
    key.position.set(-160, 320, 230);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -180, right: 180, top: 180, bottom: -180, near: 50, far: 900 });
    key.shadow.bias = -0.0008; key.shadow.normalBias = 0.6;
    sc.add(key, key.target);
    const rim = new THREE.DirectionalLight(0x86b8ff, 1.6);
    rim.position.set(220, 180, -260);
    sc.add(rim);

    // Bühne: runde Plattform mit leuchtendem Ring
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(150, 156, 4, 72), new THREE.MeshToonMaterial({ color: 0x1a2130, gradientMap: this.grad }));
    plat.position.y = -2.05; plat.receiveShadow = true;
    plat.material.userData.outlineParameters = { visible: false };
    sc.add(plat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(150, 0.9, 8, 96), new THREE.MeshBasicMaterial({ color: 0xff5a36 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.2;
    ring.material.userData.outlineParameters = { visible: false };
    sc.add(ring);
    const grid = new THREE.Group();
    for (const rr of [50, 100]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.25, 4, 96), new THREE.MeshBasicMaterial({ color: 0x3a4a66, transparent: true, opacity: 0.6 }));
      m.rotation.x = Math.PI / 2; m.position.y = 0.15; m.material.userData.outlineParameters = { visible: false };
      grid.add(m);
    }
    sc.add(grid);
    this.platform = [plat, ring, grid];

    this.geo = {
      sphere: new THREE.SphereGeometry(1, 30, 22),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 36),
      box: new THREE.BoxGeometry(2, 2, 2),
      line: new THREE.CylinderGeometry(1, 1, 1, 6)
    };
    this.capGeo = new Map();
    this.root = new THREE.Group();
    sc.add(this.root);
    this.items = [];
    this.sig = '';
    this.pathLine = null;
    this.highlight = true;
  }

  mat(key, color, opts) {
    this.mats = this.mats || new Map();
    if (!opts && this.mats.has(key)) return this.mats.get(key);
    const m = new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: this.grad }, opts && opts.extra));
    if (!opts) this.mats.set(key, m);
    return m;
  }

  /* Materialien je Figur neu setzen */
  setFigure(fig) {
    if (this.figName === fig.name) return;
    this.figName = fig.name;
    this.sig = '';
  }

  build(prims, fig) {
    this.root.clear();
    this.items = [];
    const toon = fig.toon || {};
    for (const p of prims) {
      let obj, mat;
      const solidCol = SOLID3[p.mat];
      if (p.mat === 'decal') {
        const pc = parseCol(p.color);
        mat = new THREE.MeshBasicMaterial({ color: pc.c, transparent: pc.a < 1, opacity: pc.a, depthWrite: pc.a >= 1 });
        mat.userData.outlineParameters = { visible: false };
      } else if (p.mus) {
        mat = new THREE.MeshToonMaterial({ color: new THREE.Color(toon[p.mat] || toon.skin || '#ccc'), gradientMap: this.grad });
        mat.userData.base = mat.color.clone();
        mat.userData.outlineParameters = { thickness: 0.0025 };
      } else if (solidCol) {
        mat = this.mat('s' + p.mat, new THREE.Color(solidCol));
      } else {
        mat = this.mat('f' + fig.name + p.mat, new THREE.Color(toon[p.mat] || '#bbb'));
      }
      if (p.k === 'ell') obj = new THREE.Mesh(this.geo.sphere, mat);
      else if (p.k === 'cyl') obj = new THREE.Mesh(this.geo.cyl, mat);
      else if (p.k === 'box') obj = new THREE.Mesh(this.geo.box, mat);
      else if (p.k === 'line') obj = new THREE.Mesh(this.geo.line, mat);
      else if (p.k === 'cap') {
        const inf = p.mat === 'cloth' ? 1.1 : 1;
        const k = p.ra.toFixed(2) + '_' + p.rb.toFixed(2) + '_' + inf;
        if (!this.capGeo.has(k)) this.capGeo.set(k, new THREE.CylinderGeometry(p.rb * inf, p.ra * inf, 1, 28, 1, true));
        obj = new THREE.Group();
        const body = new THREE.Mesh(this.capGeo.get(k), mat);
        const sa = new THREE.Mesh(this.geo.sphere, mat), sb = new THREE.Mesh(this.geo.sphere, mat);
        sa.scale.setScalar(p.ra); sb.scale.setScalar(p.rb);
        obj.add(body, sa, sb);
        obj.userData.parts = [body, sa, sb];
      }
      const meshes = obj.userData.parts || [obj];
      for (const m of meshes) { m.castShadow = p.mat !== 'decal'; m.receiveShadow = !!solidCol && p.k === 'box'; m.matrixAutoUpdate = false; }
      obj.matrixAutoUpdate = false;
      this.root.add(obj);
      this.items.push({ obj, mat });
    }
  }

  static basis(m, x, y, z, o) {
    m.set(x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2], 0, 0, 0, 1);
  }

  update(prims) {
    const M = new THREE.Matrix4();
    for (let i = 0; i < prims.length; i++) {
      const p = prims[i], it = this.items[i];
      if (p.k === 'ell') {
        const s = p.mat === 'cloth' ? 1.08 : 1;
        R3D.basis(it.obj.matrix, V.mul(p.ax[0], s), V.mul(p.ax[1], s), V.mul(p.ax[2], s), p.c);
      } else if (p.k === 'cyl') {
        const e1 = V.perp([0.31, 0.77, 0.55], p.u), e2 = V.cross(e1, p.u);
        R3D.basis(it.obj.matrix, V.mul(e1, p.r), V.mul(p.u, p.h), V.mul(e2, p.r), p.c);
      } else if (p.k === 'box') {
        R3D.basis(it.obj.matrix, p.hs[0], p.hs[1], p.hs[2], p.c);
      } else if (p.k === 'line') {
        const d = V.sub(p.b, p.a), L = V.len(d) || 1e-3, u = V.mul(d, 1 / L);
        const e1 = V.perp([0.3, 0.2, 0.93], u), e2 = V.cross(e1, u);
        R3D.basis(it.obj.matrix, V.mul(e1, p.w), d, V.mul(e2, p.w), V.lerp(p.a, p.b, 0.5));
      } else if (p.k === 'cap') {
        const d = V.sub(p.b, p.a), L = Math.max(V.len(d), 1e-3), u = V.mul(d, 1 / L);
        const e1 = V.perp([0.3, 0.2, 0.93], u), e2 = V.cross(e1, u);
        const [body, sa, sb] = it.obj.userData.parts;
        R3D.basis(body.matrix, e1, d, e2, V.lerp(p.a, p.b, 0.5));
        const inf = p.mat === 'cloth' ? 1.1 : 1;
        M.makeScale(p.ra * inf, p.ra * inf, p.ra * inf).setPosition(p.a[0], p.a[1], p.a[2]); sa.matrix.copy(M);
        M.makeScale(p.rb * inf, p.rb * inf, p.rb * inf).setPosition(p.b[0], p.b[1], p.b[2]); sb.matrix.copy(M);
        it.obj.matrix.identity();
      }
      if (p.mus) {
        const a = this.highlight ? p.act || 0 : 0;
        const hot = new THREE.Color(1, 0.36, 0.18);
        it.mat.color.copy(it.mat.userData.base).lerp(hot, a * 0.72);
        it.mat.emissive.setRGB(0.55 * a, 0.12 * a, 0.03 * a);
      }
    }
  }

  setPath(points, visible) {
    if (this.pathLine) { this.scene.remove(this.pathLine); this.pathLine.geometry.dispose(); }
    const g = new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    this.pathLine = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0x7cc8ff, dashSize: 3, gapSize: 3 }));
    this.pathLine.computeLineDistances();
    this.pathLine.visible = visible;
    this.scene.add(this.pathLine);
    if (!this.pathDot) {
      this.pathDot = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0x7cc8ff }));
      this.pathDot.material.userData.outlineParameters = { visible: false };
      this.scene.add(this.pathDot);
    }
  }

  render(player, groups, rig) {
    const cv = this.cv, w = cv.clientWidth, h = cv.clientHeight;
    if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    const prims = [];
    for (const g of groups) for (const p of g.prims) prims.push(p);
    const fig = player.fig;
    const sig = fig.name + '|' + player.ex.id + '|' + prims.length;
    if (sig !== this.sig) { this.sig = sig; this.build(prims, fig); this.setPath(player.path, player.showPath); this.fitFor(player); }
    this.update(prims);
    if (this.pathLine) {
      this.pathLine.visible = this.pathDot.visible = player.showPath;
      const cur = player.ex.track === 'bar' && rig.bar ? rig.bar.c : rig.p[player.ex.track || 'gripL'];
      this.pathDot.position.set(cur[0], cur[1], cur[2]);
    }
    // Plattform unter die Übung legen
    const fc = player.ex.floor || [0, 0, 0];
    for (const o of this.platform) { o.position.x = fc[0]; o.position.z = fc[2]; }
    // Kamera aus Drehwinkel (yaw) und Neigung (pitch) der Engine
    const yaw = player.yaw * FA.RAD, pit = player.pitch * FA.RAD;
    const dir = [-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)];
    const f = this.fit, aspect = w / h;
    const vf = (this.cam.fov * Math.PI) / 360, hf = Math.atan(Math.tan(vf) * aspect);
    const dist = (f.r / Math.sin(Math.min(vf, hf))) * (player.zoom || 1) * 1.06;
    const t = f.c;
    this.cam.position.set(t[0] + dir[0] * dist, t[1] + dir[1] * dist, t[2] + dir[2] * dist);
    this.cam.lookAt(t[0], t[1], t[2]);
    this.key.target.position.set(t[0], 0, t[2]);
    this.key.position.set(t[0] - 160, 320, t[2] + 230);
    this.effect.enabled = true;
    this.effect.render(this.scene, this.cam);
  }

  fitFor(player) {
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const [p, r] of player.extPts) {
      x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r);
      y0 = Math.min(y0, p[1] - r); y1 = Math.max(y1, p[1] + r);
      z0 = Math.min(z0, p[2] - r); z1 = Math.max(z1, p[2] + r);
    }
    const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    let r = 0;
    for (const [p, rr] of player.extPts) r = Math.max(r, V.dist(p, c) + rr);
    this.fit = { c: [c[0], c[1] + r * 0.06, c[2]], r: r * 0.97 };
  }
}

FA.R3D = R3D;
if (FA.on3D) FA.on3D();
