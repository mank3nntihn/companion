# Hafen

Unsere gemeinsame App. Läuft im Browser, lässt sich zum Home-Bildschirm hinzufügen und funktioniert offline. Auf der Startseite stehen alle Module als Kacheln, mit einer kurzen Vorschau, was gerade ansteht.

## Einstellungen

Über den runden Konto-Knopf oben rechts: Design (Lagune, Rosé, Abendrot, Ozean, Salbei), Hell/Dunkel/Automatisch, Startseite beim Öffnen, Konto, Offline-Stand und App-Version. Design und Optionen werden im Konto gespeichert (`user_metadata.settings`) und gelten pro Person auf allen Geräten. Neue Designs kommen in `js/core/theme.js`.

## Module

### Maschenbuch
Eigenständige App (eigenes Repo `maschenbuch`, eigenes Supabase-Projekt, Freundeskreis mit Einladungscode). Auf der Startseite nur als Link-Kachel eingebunden.

### Travel Buddy
- **Tickets**: Flüge, Fähren, Busse, Transfers. Oben steht immer die nächste Abfahrt mit „Da sein“-Zeit, Countdown, Pier/Terminal (öffnet Google Maps) und einem Knopf, der alle Tickets im Vollbild zeigt.
- **Unterkünfte**: Link aus Booking.com, Agoda, Airbnb oder Hostelworld einfügen, Name und Reisedaten werden aus dem Link übernommen (Airbnb-Links enthalten keinen Namen). Lücken zwischen Unterkünften werden angezeigt.
- **Route**: Gesamtansicht der Reise als Zeitleiste. Unterkünfte und Fahrten in der richtigen Reihenfolge, „Jetzt“-Markierung, Nächte ohne Unterkunft (Nachtfahrten werden abgezogen).
- **Menü ☰** (oben rechts im Modul):
  - **Dokumente**: Pass, Visum, Versicherung, Impfpass als Foto/PDF, offline. Warnt, wenn etwas vor Reiseende abläuft.
  - **Notfall**: aktuelle Unterkunft groß zum Zeigen (z. B. für Taxifahrer), Notrufnummern Thailand/Indonesien (das aktuelle Land zuerst), eigene Kontakte, Sperr-Notruf.
  - **Merkliste**: Strände, Essen, Ausflüge pro Ort. Der Ort, an dem ihr gerade seid, steht oben, und die Startseite zeigt die passenden Tipps.
  - **To-dos**: nach Kategorien mit Fortschrittsbalken, Hinzufügen direkt in der Kategorie. Optional an eine Fahrt/Unterkunft gehängt, dann auch in deren Details.
  - **In Kalender übernehmen**: .ics-Datei mit allen kommenden Fahrten und zwei Erinnerungen (1 Std. vor „Da sein“ und zur „Da sein“-Zeit), optional Unterkünfte als ganztägige Einträge.
- **Offline**: Daten und alle Dateien werden auf dem Handy gespeichert, sobald die App einmal online war. Bearbeiten geht nur mit Internet.
- **Teilen** (Android): In der Booking/Agoda-App „Teilen“ → „Hafen“ legt direkt eine neue Unterkunft an.

### Spiele
Spielezettel für **Phase 10**, **Phase 10 Flip**, **Kniffel** und **Qwixx**.
- **Live auf beiden Handys**: Jede Eintragung erscheint sofort beim anderen (Supabase Realtime). Jedes Feld wird einzeln gespeichert, deshalb könnt ihr gleichzeitig eintragen, ohne euch zu überschreiben.
- **Offline**: Einträge landen sofort auf dem Handy und werden übertragen, sobald wieder Internet da ist. Unten auf der Seite steht, wie viele noch warten.
- **Phase 10 / Flip**: Runde eintragen mit „Phase geschafft“ und Restpunkten (Schnellknöpfe für die Kartenwerte, „Raus (0)“). Jeder sieht seine aktuelle Phase mit Beschreibung. Gewinner: zuerst alle 10 Phasen, dann die wenigsten Punkte.
- **Kniffel**: Feld antippen, Wert wählen oder streichen. Bonus ab 63 automatisch, Extra-Kniffel optional.
- **Qwixx**: Zettel pro Spieler zum Ankreuzen, Regeln (links nach rechts, letzte Zahl ab 5 Kreuzen, geschlossene Reihen, Fehlwürfe) sind eingebaut.
- **Phase 10 / Flip – wer fängt an**: beim Anlegen wählen (oder Zufall), danach reihum. Oben steht groß, wer die nächste Runde beginnt, in der Tabelle ist die Startzelle jeder Runde markiert. Antippen zum Ändern. Bei Revanche fängt der Nächste an.
- **Statistik**: Siege gesamt und pro Spiel, Rekorde.

### Histamin
- **Prüfen**: Lebensmittel oder ganzes Gericht eingeben („Pad Thai ohne Fischsauce“, „Reis, Hähnchen, Gurke“). Zeigt Verträglichkeit (gut / Vorsicht / eher meiden / meiden), Histamingehalt, die Auslöser und bei Gerichten einen Bestell-Tipp. Rund 200 Lebensmittel und 40 typische Gerichte aus Thailand, Bali und Alltag, angelehnt an die SIGHI-Liste. Läuft komplett offline (`js/modules/histamin/foods.js`).
- **Tagebuch**: Mahlzeiten mit Uhrzeit, Für-wen, Zutaten, optionalem Foto (wird verkleinert) und später nachgetragener Reaktion. „Auffällig bei Beschwerden“ zeigt, welche Zutaten oft bei Reaktionen dabei waren.
- Tabelle `meals`, Fotos in `documents.meal_id` (`0007_histamine.sql`).

Vorschau ohne Datenbank: `…/companion/?demo`

## Einrichtung

1. **Datenbank**: `supabase/migrations/0001_init.sql` und `0002_username_login.sql` im Supabase SQL Editor ausführen (beim Projekt `travelbuddy` schon erledigt).
2. **Konten anlegen**: im SQL Editor pro Person
   ```sql
   select private.create_user('robin', 'ein-sicheres-passwort');
   ```
   Das Konto ist damit sofort angelegt und freigeschaltet. Benutzernamen: a–z, 0–9, Punkt, Minus, Unterstrich. Das Passwort lässt sich später in der App unter *Konto & Offline* ändern. Eine Registrierung in der App gibt es bewusst nicht.
3. **Zugangsdaten**: Projekt-URL und Publishable Key stehen in `js/config.js`.
4. **Hosting**: In GitHub unter *Settings → Pages* als Quelle „GitHub Actions“ wählen. Jeder Push auf `main` veröffentlicht die Seite.

Intern macht die App aus dem Benutzernamen eine Adresse `name@travelbuddy.local`, weil Supabase eine E-Mail braucht. Es werden nie Mails verschickt.

## Aufbau

Reines HTML/CSS/JavaScript ohne Build-Schritt.

| Pfad | Inhalt |
| --- | --- |
| `index.html` | Gerüst, Icons |
| `css/app.css` | Gestaltung (hell/dunkel) |
| `js/config.js` | App-Name, Reise-Name, Supabase-Zugang |
| `js/app.js` | Hülle: Anmeldung, Startseite, Navigation, Konto-Menü |
| `js/core/` | Gemeinsames: Daten und Offline-Cache, Router, UI-Bausteine, Zeitzonen, Designs (`theme.js`) |
| `js/modules/index.js` | Liste aller Module |
| `js/modules/travel/` | Modul Travel Buddy (`index.js` Tickets/Unterkünfte/Route, `extras.js` Menü-Seiten) |
| `js/modules/games/` | Modul Spiele (`rules.js` Regeln und Wertung, `index.js` Zettel, Offline-Warteschlange, Live-Sync) |
| `sw.js` | Service Worker (Offline) |
| `supabase/migrations/` | Datenbank-Schema |

Adressen: `#/` ist die Startseite, `#/travel/tickets` und `#/travel/stays` sind die Seiten von Travel Buddy.

### Neues Modul hinzufügen

1. Ordner `js/modules/<id>/` mit `index.js` anlegen. Welche Felder ein Modul hat, steht oben in `js/modules/index.js`, als Vorlage dient `js/modules/travel/index.js`.
2. Modul in `js/modules/index.js` importieren und in die Liste aufnehmen.
3. Tabellen als neue Datei in `supabase/migrations/` anlegen, mit derselben Zugriffsregel wie die anderen Tabellen (`private.is_member()`), und im Modul per `db.registerTable()` anmelden.
4. Neue JS-Dateien in `sw.js` unter `SHELL` eintragen, damit sie offline verfügbar sind.

Zeiten von Tickets werden als Ortszeit plus Zeitzone gespeichert: „09:00 ab Phuket“ bleibt 09:00 Thai-Zeit, egal wo das Handy gerade eingestellt ist.
