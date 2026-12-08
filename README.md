# Teamspire – Support & Rechtliches

Öffentliche Webseite der App **Teamspire – Coach** (GitHub Pages), zweisprachig Deutsch/Englisch.

Adresse: **https://derjenso.github.io/Teamspire-Support/**

Die alte Adresse `https://derjenso.github.io/Coachly-Support/` leitet über das Repo `Derjenso/Coachly-Support` (dort nur noch Weiterleitungen) auf dieselbe Seite hier weiter, inklusive `?…` und `#…` (Passwort-/Bestätigungslinks, geteilte Übungen).

| Seite | Pfad |
|---|---|
| Support (Support-URL für App Store Connect) | `/` |
| Datenschutzerklärung (Datenschutz-URL) | `/datenschutz/` (Englisch: `/privacy/`) |
| Nutzungsbedingungen | `/nutzungsbedingungen/` (Englisch: `/terms/`) |
| Impressum | `/impressum/` (Englisch: `/legal-notice/`) |

Sprache: `?lang=de` oder `?lang=en`, sonst die Browsersprache.

Die Seiten werden erzeugt, nicht von Hand bearbeitet: Die Rechtstexte kommen aus der App (`src/data/legal.ts` im Teamspire-Repo), damit App und Webseite denselben Stand haben. Generator: `coachly/support-seite/_werkzeug/build.cjs` in den Projektdateien.

```bash
node build.cjs <Teamspire>/src/data/legal.ts <Teamspire>/assets <dieser Ordner>
```
