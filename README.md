# Table Tennis Drills

Build table tennis drills and training plans in the browser: enter a rally, watch it in 3D, and download it as a PDF sheet or an MP4 video. No server, no sign-up, everything stays on your device. Starts in **English**, switch to **German** in the app.

[Deutsche Version](README.de.md)

![Example](docs/beispiel.gif)

## Enter a drill in seconds

You only need to say **where the ball goes**. The first stroke is the serve, and the fitting stroke is chosen automatically. Tap backhand / middle / forehand, or type it:

```
bh bh fh bh middle
```

Want something else? Pick the stroke, length or spin, or write it out:

```
A: Serve short backspin to BH
B: BH push long to FH
A: FH topspin cross-court
B: block down the line
```

Keys in the English interface: `1` `2` `3` backhand, middle, forehand · `S` serve, `T` topspin, `D` drive, `B` block, `P` push, `F` flick · `L` long/short · `U` serve spin · `H` hand · `Ctrl+Z` undo · `Space` play.

## Drill sheets and training plans

- Every drill gets a sheet automatically: table diagrams with two strokes each, and right below each table what player A and player B do
- Collect several drills into a plan, add a warm-up or other free parts, set minutes, reorder
- Download as PDF (A4)

## 3D and video

- Serve, topspin, drive, block, push (short and long) and flick, forehand or backhand
- Fixed rules: a short ball can only be pushed or flicked, backspin only takes topspin or push, and so on
- Per stroke: target on the table and hand (for stepping around)
- Several camera moves, slow motion at contact, 3D or top view
- MP4 in 16:9, 9:16 or 1:1, 720p or 1080p. Needs a browser with WebCodecs (current Chrome or Edge)

## Run it

The page needs a web server; double-clicking `index.html` is not enough.

```
npx http-server -p 8080 .
```

Then open http://localhost:8080. With GitHub Pages: set **Settings → Pages → Source** to **GitHub Actions**.

## Tests

```
npm test
python3 test/browser.py http://127.0.0.1:8080/ out   # needs playwright
```

## Layout

| File | Content |
|---|---|
| `src/regeln.js` | Which stroke fits which ball, quick input |
| `src/sprache.js` | German and English texts |
| `src/blatt.js` | Drill sheets, training plan, PDF |
| `src/app.js` | User interface |
| `src/play.js`, `src/rig.js` | Ball flight, movement, footwork |
| `src/szene.js`, `src/halle.js` | Players, table, hall |
| `src/tisch2d.js` | Table from above |
| `src/kamera.js`, `src/zeit.js` | Camera and slow motion |
| `src/export.js` | MP4 frame by frame |

Code identifiers and comments are in German.

## Limits

Both players are right-handed. Defensive strokes and sidespin are not covered yet.

## Licence

Code: MIT, see `LICENSE`. Third party: three.js (MIT), mp4-muxer (MIT), Barlow font (OFL), figures and skin textures based on MakeHuman (CC0). Licence texts are in `vendor/` and `assets/fonts/`.
