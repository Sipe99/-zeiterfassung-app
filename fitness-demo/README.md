# Fitness-Animation – Demo (3D und 2D)

Eigenständige Demo für ein hochwertiges Animationssystem. Sie ändert nichts an der bestehenden App.
Öffnen: `index.html` im Browser. Die 2D-Ansicht läuft auch per Doppelklick; die 3D-Ansicht braucht einen Webserver (z. B. `python3 -m http.server` im Ordner), weil Browser JavaScript-Module von der Festplatte blockieren.

## Aufbau (getrennte Schichten)

| Ordner / Datei | Aufgabe |
|---|---|
| `js/core/math3d.js` | Vektoren, Rotationen, Zwei-Knochen-IK |
| `js/core/timeline.js` | Interpolation der Schlüsselposen (kubisch, weich abbremsen) |
| `js/core/prims.js` | Grundformen (Ellipsoid, Kapsel, Zylinder, Quader, Linie) |
| `js/core/renderer.js` | Canvas-Renderer: Projektion, Licht, Konturen, Muskel-Hervorhebung |
| `js/core/life.js` | Natürlichkeits-Schicht: Atmung, Gewichtsverlagerung, Variation je Wiederholung, Muskelzittern |
| `js/core/player.js` | Animationsengine: Zeit, Tempo, Wiederholungen, Kamera, Render-Schleife |
| `js/model/skeleton.js` | Skelett: Gelenke und Segmente aus einer Pose berechnen |
| `js/model/body.js` | Fitnessmodell: Körperformen, Muskelgruppen und Figuren (`FA.FIGURES`: Anatomie, Athlet) |
| `js/model/props.js` | Geräte: Kurzhantel, Langhantel, Bank, Boxen |
| `js/exercises/*.js` | Bewegungsdaten je Übung (eine Datei pro Übung) |
| `js/three/render3d.js` | 3D-Renderer (WebGL mit three.js): Cel-Shading, Konturen, Licht, Schatten |
| (extern) | three.js 0.160 (MIT-Lizenz), geladen von cdn.jsdelivr.net |
| `js/ui/app.js` + `css/demo.css` | Demo-Oberfläche |

## Neue Übung hinzufügen

1. Datei in `js/exercises/` anlegen und `FA.registerExercise({...})` aufrufen.
2. `base` = Grundpose, `keys` = Schlüsselposen auf der Zeitachse 0…1 (eine Wiederholung).
   Arme per Winkel (`mode: 'fk'`) oder per Zielpunkt (`mode: 'ik'`, z. B. `target: 'bar'`).
3. `act` = Muskelaktivierung 0…1 je Muskelgruppe (Namen siehe `FA.MUSCLES` in `body.js`).
4. Optional `scene()` für Geräte, `phases` für Phasennamen, `cues` für Ausführungstipps.
5. Script-Tag in `index.html` ergänzen. Die Engine muss dafür nicht angefasst werden.

Technik: HTML5 Canvas 2D, Vanilla JavaScript, keine Bibliotheken. 3D-Skelett mit orthografischer Projektion,
dadurch ist jede Übung aus jedem Blickwinkel darstellbar.

## Figuren

Alle Figuren teilen Skelett und Bewegungsdaten. Figuren: Kai (Anime-Stil), Athlet (realistisch), Anatomie (grau). Eine neue Figur ist ein Eintrag in `FA.FIGURES` (Farben, Muskelmasse, Detailgrad) in `body.js`.
