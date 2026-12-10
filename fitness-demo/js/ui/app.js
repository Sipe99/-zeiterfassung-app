/* Benutzeroberfläche: Übungsauswahl, Steuerung, Zeitleiste, Muskelanzeige.
   Spricht nur über die öffentliche Player-Schnittstelle mit der Engine. */
{
  const FA = window.FA;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const player = new FA.Player($('cv'));
  const exs = FA.exercises;
  let cur = null, view = 'angle', phaseIdx = -1;

  const store = { get(k) { try { return localStorage.getItem('fa-' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('fa-' + k, v); } catch (e) { /* egal */ } } };

  /* Übungsliste */
  $('exList').innerHTML = exs.map((e, i) => `<button class="exbtn" data-i="${i}"><b>${esc(e.name)}</b><small>${esc(e.equip)}</small></button>`).join('');
  $('exList').addEventListener('click', (ev) => { const b = ev.target.closest('.exbtn'); if (b) select(+b.dataset.i, true); });

  function select(i, user) {
    cur = exs[i];
    player.load(cur);
    view = 'angle';
    setView('angle');
    document.querySelectorAll('.exbtn').forEach((b) => b.setAttribute('aria-current', String(+b.dataset.i === i)));
    if (user) document.querySelector(`.exbtn[data-i="${i}"]`).scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    $('exName').textContent = cur.name;
    $('equip').textContent = cur.equip;
    $('tempo').textContent = 'Tempo: ' + cur.tempo;
    const all = cur.muscles.primary.map((m) => [m, 1]).concat(cur.muscles.secondary.map((m) => [m, 0]));
    $('muscleList').innerHTML = all.map(([m, p]) => `<li class="${p ? 'pri' : ''}"><span>${esc(FA.MUSCLES[m] || m)}</span><em>${p ? 'Hauptmuskel' : 'unterstützend'}</em><div class="bar"><i data-m="${m}"></i></div></li>`).join('');
    const ph = cur.phases;
    const len = (k) => (k + 1 < ph.length ? ph[k + 1].t : 1) - ph[k].t;
    $('segs').innerHTML = ph.map((p, k) => `<div style="flex:${len(k)}"><span></span></div>`).join('');
    $('segLabels').innerHTML = ph.map((p, k) => `<button style="flex:${len(k)}" data-k="${k}" title="${esc(p.name)}">${esc(p.name)}</button>`).join('');
    $('phaseList').innerHTML = ph.map((p, k) => `<li><button data-k="${k}"><b>${esc(p.name)}</b><span>${esc(p.desc)}</span></button></li>`).join('');
    $('cues').innerHTML = cur.cues.map((c) => `<li>${esc(c)}</li>`).join('');
    phaseIdx = -1;
    if (location.hash.slice(1) !== cur.id) history.replaceState(null, '', '#' + cur.id);
    store.set('ex', cur.id);
  }

  /* Ansicht */
  function yawFor(v) {
    const base = cur.camera.yaw, sg = base < 0 ? -1 : 1;
    return { front: 0, angle: base, side: sg * 90, back: 180 + base * 0.3 }[v];
  }
  function setView(v) {
    view = v;
    player.setCamera(yawFor(v), cur.camera.pitch);
    document.querySelectorAll('#views button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  }
  $('views').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) setView(b.dataset.v); });

  /* Drehen per Ziehen, Doppeltippen = zurücksetzen */
  const stage = $('stage');
  let drag = null, lastTap = 0;
  stage.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('.views')) return;
    drag = { x: ev.clientX, y: ev.clientY, yaw: player.tYaw, pitch: player.tPitch };
    stage.setPointerCapture(ev.pointerId);
    const now = performance.now();
    if (now - lastTap < 300) setView('angle');
    lastTap = now;
  });
  stage.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) {
      player.setCamera(drag.yaw - dx * 0.45, FA.clamp(drag.pitch + dy * 0.25, -8, 45));
      document.querySelectorAll('#views button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      $('hint').style.opacity = '0';
    }
  });
  const endDrag = () => { drag = null; };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  /* Play/Pause, Reset, Tempo */
  const ICON_PAUSE = '<rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/>';
  const ICON_PLAY = '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>';
  function setPlaying(p) {
    player.playing = p;
    $('playIcon').innerHTML = p ? ICON_PAUSE : ICON_PLAY;
    $('play').setAttribute('aria-label', p ? 'Pause' : 'Abspielen');
  }
  $('play').addEventListener('click', () => setPlaying(!player.playing));
  $('reset').addEventListener('click', () => { player.reset(); setPlaying(true); });
  const speed = $('speed');
  function setSpeed(v, fromSlider) {
    player.speed = v;
    if (!fromSlider) speed.value = v;
    $('speedOut').textContent = v.toFixed(2).replace('.', ',') + '×';
    speed.style.setProperty('--p', ((v - 0.1) / 1.9) * 100 + '%');
    $('slow').setAttribute('aria-pressed', String(v <= 0.3));
  }
  speed.addEventListener('input', () => setSpeed(+speed.value, true));
  $('slow').addEventListener('click', () => setSpeed(player.speed <= 0.3 ? 1 : 0.25));

  /* Darstellung 2D / 3D */
  player.cv3 = $('cv3');
  function setMode(m) {
    if (m === '3d' && !FA.R3D) m = '2d';
    player.mode = m;
    $('cv3').hidden = m !== '3d';
    $('cv').hidden = m === '3d';
    document.querySelectorAll('#modeSel button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
    store.set('mode', m);
  }
  $('modeSel').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b && !b.disabled) setMode(b.dataset.m); });
  const wantMode = store.get('mode') || '3d';
  FA.on3D = () => { document.querySelector('#modeSel [data-m="3d"]').disabled = false; setMode(wantMode); };
  setMode('2d');
  if (FA.R3D) FA.on3D();

  /* Figur + Schalter */
  function setFig(id) {
    if (!FA.FIGURES[id]) id = 'anatomie';
    player.fig = FA.FIGURES[id];
    document.querySelectorAll('#figSel button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === id)));
    store.set('fig', id);
  }
  $('figSel').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) setFig(b.dataset.f); });
  setFig(store.get('fig') || 'kai');
  const TG = ['tMuscles', 'tPath', 'tLife'];
  function applyToggles() {
    player.r.highlight = $('tMuscles').checked;
    player.showPath = $('tPath').checked;
    player.life = $('tLife').checked;
    store.set('tg2', TG.map((id) => ($(id).checked ? 1 : 0)).join(''));
  }
  const saved = store.get('tg2');
  if (saved && saved.length === 3) TG.forEach((id, i) => ($(id).checked = saved[i] === '1'));
  TG.forEach((id) => $(id).addEventListener('change', applyToggles));
  applyToggles();

  /* Zeitleiste: ziehen = Bewegung Bild für Bild ansehen */
  const tlEl = $('timeline');
  let scrub = false;
  const scrubTo = (ev) => { const r = tlEl.getBoundingClientRect(); player.seek((ev.clientX - r.left) / r.width); };
  tlEl.addEventListener('pointerdown', (ev) => { scrub = true; tlEl.setPointerCapture(ev.pointerId); setPlaying(false); scrubTo(ev); });
  tlEl.addEventListener('pointermove', (ev) => { if (scrub) scrubTo(ev); });
  tlEl.addEventListener('pointerup', () => { scrub = false; });
  const jump = (ev) => {
    const b = ev.target.closest('button[data-k]');
    if (!b) return;
    const k = +b.dataset.k, ph = cur.phases;
    const a = ph[k].t, e = k + 1 < ph.length ? ph[k + 1].t : 1;
    setPlaying(false);
    player.seek(a + (e - a) * 0.5);
  };
  $('segLabels').addEventListener('click', jump);
  $('phaseList').addEventListener('click', jump);

  /* Tastatur */
  document.addEventListener('keydown', (ev) => {
    if (ev.target.matches('input,textarea')) return;
    if (ev.code === 'Space') { ev.preventDefault(); setPlaying(!player.playing); }
    else if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { setPlaying(false); player.seek(player.u + (ev.key === 'ArrowRight' ? 1 : -1) / 120); }
    else if (/^[1-8]$/.test(ev.key) && exs[+ev.key - 1]) select(+ev.key - 1, true);
  });

  /* Anzeige pro Bild aktualisieren */
  let fpsT = 0;
  player.on((p) => {
    const u = p.u, ph = cur.phases;
    let k = 0;
    for (let i = 0; i < ph.length; i++) if (ph[i].t <= u) k = i;
    $('playhead').style.left = u * 100 + '%';
    $('repNum').textContent = p.rep;
    const segs = $('segs').children;
    for (let i = 0; i < segs.length; i++) {
      const a = ph[i].t, e = i + 1 < ph.length ? ph[i + 1].t : 1;
      segs[i].firstChild.style.width = FA.clamp((u - a) / (e - a), 0, 1) * 100 + '%';
    }
    if (k !== phaseIdx) {
      phaseIdx = k;
      $('phasePill').lastChild.textContent = ph[k].name;
      document.querySelectorAll('#segLabels button, #phaseList button').forEach((b) => b.classList.toggle('on', +b.dataset.k === k));
      for (let i = 0; i < segs.length; i++) segs[i].classList.toggle('on', i === k);
    }
    const act = p.pose.act || {};
    document.querySelectorAll('#muscleList i').forEach((el) => { el.style.width = Math.round((act[el.dataset.m] || 0) * 100) + '%'; });
    if (p.last - fpsT > 500) { fpsT = p.last; $('fps').textContent = Math.round(p.fps) + ' FPS'; }
  });

  const fromHash = () => exs.findIndex((e) => e.id === location.hash.slice(1));
  window.addEventListener('hashchange', () => { const i = fromHash(); if (i >= 0 && exs[i] !== cur) select(i, true); });
  let start = fromHash();
  if (start < 0) start = Math.max(0, exs.findIndex((e) => e.id === store.get('ex')));
  select(start, false);
  setSpeed(1);
  setPlaying(true);
}
