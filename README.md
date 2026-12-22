# Spielzug-Studio

Tischtennis-Ballwechsel Schlag für Schlag zusammenstellen, als 3D-Animation ansehen und als MP4 speichern. Läuft im Browser, ohne Server und ohne Anmeldung.

![Beispiel](docs/beispiel.gif)

*English: Build table tennis rallies stroke by stroke, watch them in 3D and export them as MP4. Runs entirely in the browser. The interface is in German.*

## Was es kann

- Schläge als Karten auf zwei Bahnen: oben Spieler A, unten Spieler B
- Eingabe in zwei Schritten (Schlag, Platzierung) per Klick, Tasten oder Text
- Aufschlag, Topspin, Konter, Block, Schupf (kurz und lang) und Flip, jeweils VH oder RH
- Feste Regeln: Auf einen kurzen Ball geht nur Schupf oder Flip, auf Unterschnitt nur Topspin oder Schupf und so weiter. Was nicht geht, ist gesperrt oder wird rot
- Je Schlag einstellbar: Ziel auf dem Tisch, Tempo, Flughöhe, Winkel des Schlägerblatts
- Kamera: Regie, Drehen am Treffpunkt, Rundflug, Seite, Schräg, Hinter A, Oben, Frei
- Zeitlupe am Treffpunkt in drei Stufen oder Echtzeit
- 3D, 3D mit Tisch von oben oder nur der Tisch von oben
- Video in 16:9, 9:16 und 1:1, 720p oder 1080p, 30 oder 60 Bilder pro Sekunde
- Trikotfarben und Text auf den Banden

## Eingabe mit Tasten

Erst der Schlag, dann die Platzierung. `A` Aufschlag, `T` Topspin, `K` Konter, `B` Block, `S` Schupf, `F` Flip, danach `R` RH, `M` Mitte oder `V` VH. `L` schaltet zwischen lang und kurz um und bleibt dann so stehen. `U` wechselt beim Aufschlag zwischen Unterschnitt und Oberschnitt, `H` die Hand. Mit den Pfeiltasten wählt man einen Schlag zum Ändern, `Enter` geht zurück ans Ende, `Strg+Z` macht rückgängig, die Leertaste spielt ab.

Beispiel nach „Neu“: `L R S L V T V` ergibt kurzer Aufschlag in die RH, langer Schupf in die VH, Topspin in die VH.

## Eingabe als Text

Eine Zeile je Schlag. Die Hand ergibt sich aus dem Ball davor, wenn keine angegeben ist.

```
A: Aufschlag kurz US in RH
B: Schupf lang in VH
A: VH-Topspin diagonal
B: Block parallel
```

## Starten

Die Seite braucht einen Webserver, ein Doppelklick auf `index.html` reicht nicht.

```
npx http-server -p 8080 .
```

Dann http://localhost:8080 öffnen. Oder mit GitHub Pages: im Repository unter **Settings → Pages** als Source **GitHub Actions** wählen. Nach dem nächsten Push steht die App unter `https://NAME.github.io/REPOSITORY/`.

Der Videoexport braucht einen Browser mit WebCodecs, zum Beispiel ein aktuelles Chrome oder Edge.

## Tests

```
npm test
python3 test/browser.py http://127.0.0.1:8080/ ausgabe   # braucht playwright
```

`npm test` prüft Regeln, Schnelleingabe, Treffpunkte, Landepunkte, Zeitlupe und Kamerafahrten. `browser.py` klickt die Oberfläche durch und rechnet drei Videos.

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/regeln.js` | Welcher Schlag auf welchen Ball, Schnelleingabe |
| `src/play.js`, `src/rig.js` | Ballflug, Bewegungen, Beinarbeit |
| `src/szene.js`, `src/halle.js` | Figuren, Tisch, Halle |
| `src/zeit.js` | Zeitlupe |
| `src/kamera.js` | Kamerafahrten |
| `src/tisch2d.js` | Tisch von oben |
| `src/export.js` | MP4 Bild für Bild |
| `src/app.js` | Oberfläche |

## Grenzen

Beide Spieler sind Rechtshänder. Abwehr, Ballonabwehr und Seitschnitt fehlen noch.

## Lizenz

Code: MIT, siehe `LICENSE`. Fremde Teile: three.js (MIT), mp4-muxer (MIT), Schrift Barlow (OFL), Figuren und Hauttexturen auf Basis von MakeHuman (CC0). Die Lizenztexte liegen in `vendor/` und `assets/fonts/`.
