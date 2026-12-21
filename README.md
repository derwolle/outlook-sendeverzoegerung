# Outlook-Sendeverzögerung

Ersatz für das VBA-Makro `Application_ItemSend`, läuft im neuen Outlook, in Outlook Web und im klassischen Outlook.

## Was es tut

- Mo bis Fr, 07:00 bis 18:00: Mail geht sofort raus
- Sonst hält Outlook die Mail an und zeigt: „Außerhalb der Arbeitszeit. Zustellung auf Mo, 21.12.2026, 07:53 Uhr verschieben?“
  - **Verzögern** setzt die Zustellzeit, danach **noch einmal auf Senden** klicken
  - **Trotzdem senden** schickt sofort
- Arbeitsfrei: Wochenende, gesetzliche Feiertage Hamburg (inkl. Reformationstag, Ostertermine werden berechnet), Heiligabend und Silvester
- Ist schon eine Zustellzeit gesetzt (auch über „Senden planen“), lässt das Add-in die Mail ohne Rückfrage durch
- Zusätzlich im Menüband der Mail: Button **„Morgen früh senden“**, setzt den nächsten Arbeitstag 07:53 auch während der Arbeitszeit

Die Zustellung läuft serverseitig in Exchange, Outlook muss nicht offen bleiben.

## Einstellungen

Oben in `docs/sendeverzoegerung.js`, Block `KONFIG`: Arbeitsbeginn, Arbeitsende, Zielzeit, zusätzliche freie Tage (`"MM-TT"`). Nach einer Änderung committen und pushen, GitHub Pages liefert die neue Fassung nach 1 bis 2 Minuten aus. Das Manifest bleibt gleich.

## Einrichtung (einmalig)

### 1. Hosting

Die Dateien in `docs/` liefert GitHub Pages aus: `https://derwolle.github.io/outlook-sendeverzoegerung/`. Pages läuft auf Branch `main`, Ordner `/docs`. Das Repo ist öffentlich, weil Pages im kostenlosen Tarif nur öffentliche Repos ausliefert. Im Code stehen keine Daten oder Secrets.

Prüfen: `https://derwolle.github.io/outlook-sendeverzoegerung/sendeverzoegerung.js` muss den Code zeigen.

### 2. Manifest

`manifest.xml` enthält die echte URL bereits. Wer das Repo forkt, ersetzt `derwolle.github.io/outlook-sendeverzoegerung` überall durch die eigene Pages-Adresse und zählt `<Version>` hoch.

### 3. Sideload

1. Outlook Web öffnen, `aka.ms/olksideload`
2. „Meine Add-Ins“ → „Benutzerdefiniertes Add-In hinzufügen“ → „Aus Datei hinzufügen…“ → `manifest.xml`
3. Warnung bestätigen
4. Das Add-in gilt für dein Postfach, also auch im neuen Outlook und im klassischen Outlook (dort ggf. Outlook neu starten)

### 4. Test

Am Wochenende oder nach 18 Uhr eine Mail an dich selbst schicken. Dialog erscheint → „Verzögern“ → Hinweisleiste in der Mail → erneut Senden → Mail ist weder im Postausgang noch beim Empfänger, Exchange hält sie serverseitig zurück und stellt sie um 07:53 zu. Prüfen lässt sich das am Posteingang des Empfängers und am ersten `Received:`-Zeitstempel im Header.

## Bekannte Grenzen

- Zwei Klicks beim Verzögern: Ein Add-in darf die Mail nicht selbst abschicken
- Smart Alerts braucht Internet, offline greift die Prüfung nicht
- Im neuen Outlook die Mail nicht verlassen, solange die Prüfung läuft
- Zeitzone ist die des Rechners
- Läuft im klassischen Outlook noch ein altes VBA-Makro mit `Application_ItemSend`, greift es nach dem Add-in und kann die gesetzte Zustellzeit aushebeln. Das Makro vorher abschalten

## Dateien

| Datei | Zweck |
|---|---|
| `manifest.xml` | Add-in-Manifest (XML), Anforderungssatz Mailbox 1.15 |
| `docs/sendeverzoegerung.js` | Datumslogik, Feiertage, Handler. Eine Datei, weil das klassische Outlook nur eine JS-Datei lädt |
| `docs/commands.html` | Laufzeit für neues Outlook und Web |
| `docs/assets/` | Icons |
| `test/` | `node test/test-datumslogik.js`, `node test/test-handler.js` |

## Changelog

- 21.12.2026: Live-Test im klassischen Outlook bestanden: außerhalb der Arbeitszeit am nächsten Arbeitstag 07:53 zugestellt, in der Arbeitszeit sofort gesendet. README: Verhalten beim Zurückhalten präzisiert, Hinweis auf alte VBA-Makros
- 20.12.2026 (1.0.1.0): Webdateien von `web/` nach `docs/` (Pages-Quelle), echte URL im Manifest, ProviderName `derwolle`. Manifest mit `office-addin-manifest validate` geprüft: gültig
- 19.12.2026: Erste Fassung. Zielzeit 07:53, Arbeitsende 18:00 (das alte Makro griff erst ab 19:00), Feiertage Hamburg plus 24.12. und 31.12.
