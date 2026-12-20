# Teamspire – Webseite

Öffentliche Webseite der App **Teamspire – Coach** (GitHub Pages), zweisprachig Deutsch/Englisch: Startseite mit animierter App-Vorschau, Funktionen, Abos, Neuigkeiten, Support/FAQ und Rechtliches.

Adresse: **https://www.teamspire.de/** (vorher https://derjenso.github.io/Teamspire-Support/, leitet weiter; Umzug siehe `_werkzeug/LIESMICH.md`).

Die alte Adresse `https://derjenso.github.io/Coachly-Support/` leitet über das Repo `Derjenso/Coachly-Support` (dort nur noch Weiterleitungen) auf dieselbe Seite hier weiter, inklusive `?…` und `#…` (Passwort-/Bestätigungslinks, geteilte Übungen).

| Seite | Pfad |
|---|---|
| Startseite | `/` |
| Funktionen | `/funktionen/` |
| Teamspire – Player (Ankündigung, später Marketing-URL der Player-App) | `/player/` |
| Abos | `/abos/` |
| Neuigkeiten | `/neuigkeiten/` |
| Support + FAQ (Support-URL für App Store Connect) | `/support/` |
| Datenschutzerklärung (Datenschutz-URL) | `/datenschutz/` (Englisch: `/privacy/`) |
| Nutzungsbedingungen | `/nutzungsbedingungen/` (Englisch: `/terms/`) |
| Impressum | `/impressum/` (Englisch: `/legal-notice/`) |
| Link-Seiten der App | `/teilen/`, `/reset-password/`, `/confirm-email/` |

Sprache: `?lang=de` oder `?lang=en`, sonst die Browsersprache. Zeitabhängige Hinweise (Start 23.12.2026, kostenlos bis 22.01.2027) schalten nach Datum um, Vorschau mit `?phase=pre|free|paid`.

Die Seiten werden erzeugt, nicht von Hand bearbeitet:

```bash
node _werkzeug/build.mjs                                   # Seiten neu bauen
node _werkzeug/build.mjs --legal <Teamspire>/src/data/legal.ts   # Rechtstexte aus der App übernehmen
```

Aufbau, Regeln und Domain-Umzug: `_werkzeug/LIESMICH.md`. Schrift: Inter (SIL Open Font License, `assets/fonts/OFL.txt`), selbst gehostet.
