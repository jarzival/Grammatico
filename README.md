# Grammatico – Italienische Grammatik üben

Installierbare Web-App (PWA) aus HTML, CSS und JavaScript. Läuft nach dem ersten Öffnen auch offline. Du brauchst keinen Server und kein Build-Tool.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Grundgerüst der Seite |
| `style.css` | Design (Farben oben in `:root`, Dark Mode automatisch) |
| `app.js` | Logik: Themen, Übungen, Antworten prüfen, Fortschritt |
| `data/themen.json` | **Alle Inhalte**: Regeln, Tabellen, Übungen |
| `manifest.webmanifest` | App-Name, Icon, Farben (für „Zum Home-Bildschirm“) |
| `sw.js` | Service Worker: speichert alles für den Offline-Betrieb |
| `icons/` | App-Icons |

## Lokal testen

VS Code → Rechtsklick auf `index.html` → **Open with Live Server**. Ein Doppelklick auf die Datei reicht nicht, weil der Browser dann `themen.json` nicht laden darf.

Offline testen am PC: in Chrome `F12` → Reiter **Application** → Service Workers → Haken bei **Offline**, dann neu laden.

## ⚠️ Nach jeder Änderung: Version hochzählen

In `sw.js` ganz oben:

```js
const VERSION = "v1";   // → "v2", "v3", …
```

Ohne das zeigt das Handy weiter die alte Version, weil es alles gespeichert hat. Mit neuer Version erscheint in der App unten „Neue Version verfügbar → Neu laden“. Neue Dateien (z. B. ein Bild) zusätzlich in `sw.js` bei `DATEIEN` eintragen.

## Inhalte hinzufügen

Alles steht in `data/themen.json`. Ein Thema hat `id`, `titel`, `untertitel`, `regel` (Absätze, `**fett**` und `*kursiv*` gehen), optional `tabelle` und `uebungen`. Es gibt drei Übungstypen:

```json
{ "typ": "auswahl", "frage": "___ studente", "optionen": ["il", "lo", "l'"], "richtig": 1, "erklaerung": "s + Konsonant → lo" }

{ "typ": "luecke", "satz": "Noi ___ a Stoccarda.", "hinweis": "abitare", "antworten": ["abitiamo"] }

{ "typ": "konjugation", "verb": "parlare", "zeit": "Presente", "formen": ["parlo", "parli", "parla", "parliamo", "parlate", "parlano"] }
```

- `richtig` zählt ab 0 (erste Option = 0).
- Bei `luecke` können mehrere Antworten richtig sein (`["sono andato", "sono andata"]`).
- `hinweis` und `erklaerung` sind optional.
- Optional `"zelle": [zeile, spalte]` oder `"spalte": n`: Bei einer falschen Antwort wird die Regel-Tabelle angezeigt und diese Stelle grün markiert. Gezählt wird ab 0, die erste Spalte (Beschriftung) ist 0, die erste Tabellenzeile unter der Überschrift auch 0.
- Groß-/Kleinschreibung und Leerzeichen sind egal. Fehlt nur ein Akzent („e“ statt „è“), zählt die Antwort voll als richtig und die richtige Schreibweise wird angezeigt. Strenger geht es mit `AKZENTE_STRENG = true` oben in `app.js`.

Achtung bei JSON: Kommas zwischen Einträgen, keins nach dem letzten. Wenn die App nach einer Änderung nur „Die Inhalte konnten nicht geladen werden“ zeigt, ist meist ein Komma schuld.

## Online stellen

**GitHub Pages** (Repo muss public sein): Settings → Pages → Deploy from a branch → `main` / root. Danach unter `https://jarzival.github.io/Grammatico/` erreichbar.

**Cloudflare Workers** (Repo kann privat bleiben): wie beim Sammelalbum ein Worker mit statischen Dateien. Dafür kommt eine `wrangler.jsonc` mit `"assets": { "directory": "." }` dazu.

## Aufs Handy

- **iPhone:** Adresse in **Safari** öffnen → Teilen → **Zum Home-Bildschirm**. Immer über das Icon öffnen, nicht über Safari, sonst kann iOS den Fortschritt nach längerer Pause löschen.
- **Android:** In Chrome öffnen → Menü → **App installieren** / „Zum Startbildschirm hinzufügen“.

Der Fortschritt liegt nur auf dem jeweiligen Gerät.
