# Teamspire-Webseite: Aufbau und Pflege

Die Seite ist statisches HTML für GitHub Pages, zweisprachig (Deutsch/Englisch in derselben Datei, CSS zeigt die gewählte Sprache). Nichts installieren nötig, nur Node ≥ 18.

```bash
node _werkzeug/build.mjs                          # alle Seiten neu erzeugen
node _werkzeug/build.mjs --legal <Teamspire>/src/data/legal.ts   # vorher Rechtstexte aus der App übernehmen
```

Die erzeugten Dateien (`index.html`, `funktionen/`, `support/` …) werden mit eingecheckt, weil GitHub Pages sie direkt ausliefert. **Nie die erzeugten Dateien von Hand ändern**, sondern die Bausteine:

| Baustein | Seite |
|---|---|
| `inhalt/start.html` | Startseite `/` mit animierter App-Vorschau, Start-Countdown, Funktionen |
| `inhalt/funktionen.html` | `/funktionen/` |
| `inhalt/player.html` | `/player/` Teamspire – Player (Ankündigung vor dem Start, danach Marketing-URL). Eigene Umschaltung „Bald“/„Neu“ über `data-pl="soon|live"`, Zeitpunkt `PLAYER_LAUNCH`, Vorschau mit `?player=soon|live` |
| `inhalt/abos.html` | `/abos/` (Trainer/Cheftrainer, keine Preise vor der Bezahlstart-Ankündigung) |
| `inhalt/neuigkeiten.html` | `/neuigkeiten/` (neue Einträge oben einfügen) |
| `inhalt/support.html` | `/support/` mit Kontakt und FAQ (Suche + Themen) |
| `inhalt/datenschutz.html`, `nutzungsbedingungen.html`, `impressum.html` | Rechtstexte (aus `legal.ts`, siehe `--legal`) |
| `inhalt/teilen.html`, `einladung.html`, `reset-password.html`, `confirm-email.html` | Link-Seiten für die App (geteilte Übungen, Einladung ins Trainerteam, Passwort-Link, E-Mail-Bestätigung). Skripte nicht ändern. |
| `inhalt/404.html` | Fehlerseite |

Gemeinsames: `build.mjs` (Kopf- und Fußzeile, Einstellungen), `../assets/site.css`, `../assets/site.js`.

## Regeln für Inhalte

- Jeder Text zweimal: `<p lang="de">…</p><p lang="en">…</p>`.
- Links innerhalb der Seite mit `{{ROOT}}` beginnen (`{{ROOT}}support/`), Bilder mit `{{IMG}}`.
- Neue FAQ: `<details id="kurzer-name" data-cat="…">` in `support.html`. Themen: `allgemein`, `konto`, `abo`, `training`, `spieltag`, `geraete`, `community`, `daten`. Die `id` ist der Sprunglink (`support/#kurzer-name`), bestehende ids nicht ändern.
- Nur Funktionen nennen, die es in der App gibt. Keine Preise vor der Bezahlstart-Ankündigung, keine Superlative.
- Zeitabhängiges: `data-ph="pre"` (vor dem Start 23.12.2026), `data-ph="free"` (23.12.–07.01., Abschluss = 1 Monat gratis), `data-ph="paid"` (ab 08.01.2027, 2 Wochen gratis), auch kombiniert (`data-ph="pre free"`). Die Seite schaltet nach Datum selbst um. Vorschau eines Zustands: `?phase=pre|free|paid` an die Adresse hängen.
- Bilder: echte App-Bildschirme im Telefonrahmen aus `teamspire/marketing/_werkzeug/assets/ph_*.png`, Hintergrund per `cut.py`-Verfahren freigestellt, als WebP mit 640 px Breite in `assets/img/`.

## Einstellungen oben in `build.mjs`

- `SITE`: volle Adresse. Heute `https://derjenso.github.io/Teamspire-Support/`, nach dem Domain-Umzug `https://teamspire.de/`.
- `APP_STORE_URL`: nach dem Start den App-Store-Link eintragen (`https://apps.apple.com/de/app/id<Apple-ID>`, Apple-ID steht in App Store Connect unter App-Informationen). Leer = Knopf zeigt „Im App Store suchen: Teamspire - Coach“.
- `LAUNCH`, `PAID`: Zeitpunkte für die Umschaltung.
- `PLAYER_LAUNCH`, `PLAYER_STORE_URL`: Start und App-Store-Link von Teamspire – Player für `/player/`. Leer = Seite zeigt „Bald“.
- Player-Bildschirme `assets/img/player-*.webp` sind vorerst nachgebaute Ansichten mit Beispieldaten (Demo-Team). Vor dem Player-Start durch echte Aufnahmen aus dem Demo-Team ersetzen, gleiche Dateinamen.

## Domain www.teamspire.de

Hauptadresse ist **www.teamspire.de**, `teamspire.de` ohne www leitet dorthin weiter (macht GitHub automatisch). Die E-Mail-Adressen bleiben @teamspire.de. Reihenfolge einhalten, sonst ist die Seite (auch die Support-URL im App Store) kurz nicht erreichbar.

1. **Strato (Jens):** Domainverwaltung → teamspire.de → DNS-Verwaltung.
   - Subdomain `www` anlegen und als **CNAME** auf `derjenso.github.io` setzen.
   - **A-Record** der Domain auf `185.199.108.153` (lässt Strato mehrere zu, zusätzlich `185.199.109.153`, `185.199.110.153`, `185.199.111.153`). Einen AAAA-Record entfernen oder auf `2606:50c0:8000::153` setzen.
2. Warten, bis die Einträge sichtbar sind (`nslookup www.teamspire.de` zeigt derjenso.github.io / 185.199.x.153; meist unter 1 Stunde, bis 24 h).
3. **Claude:** PR mit Datei `CNAME` (`www.teamspire.de`) und `SITE = 'https://www.teamspire.de/'` mergen. Damit trägt GitHub Pages die Domain selbst ein. Danach unter Settings → Pages „Enforce HTTPS“ anhaken, sobald das Zertifikat da ist (Jens, falls Claude keinen Zugriff hat).
4. Alte Adressen leiten danach von selbst weiter: `derjenso.github.io/Teamspire-Support/…` → `www.teamspire.de/…` (GitHub), `derjenso.github.io/Coachly-Support/…` über das Weiterleitungs-Repo und dann weiter.
5. **Danach umstellen (alte Adressen leiten weiter):** App Store Connect Support-URL `https://www.teamspire.de/support/`, Marketing-URL `https://www.teamspire.de/`, Datenschutz-URL `https://www.teamspire.de/datenschutz/` (EN `/privacy/`); Supabase Site URL + Redirect URLs; in der App `SHARE_PAGE` (share.ts) und die Mail-Vorlagen.
6. **teamspireapp.de (auch registriert, 19.12.):** nicht bei GitHub eintragen (Pages kennt nur eine Domain), sondern bei Strato als Weiterleitung auf `https://www.teamspire.de/` einrichten.
