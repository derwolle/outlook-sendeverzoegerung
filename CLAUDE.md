# Outlook-Sendeverzögerung

Outlook-Web-Add-in (Smart Alerts), das Mails außerhalb der Arbeitszeit anhält und die Zustellung auf den nächsten Arbeitstag 07:53 Uhr verschiebt. Ersatz für ein VBA-Makro (`Application_ItemSend`), das im neuen Outlook nicht mehr läuft.

Diese Datei landet im öffentlichen Repo. Keine internen Firmeninfos, keine Kundendaten, keine Secrets.

## Architektur

- `manifest.xml`: XML-Manifest (add-in only), `MailApp`, Permission `ReadWriteItem`, `DefaultMinVersion="1.15"`
  - `LaunchEvent` `OnMessageSend` → `onMessageSendHandler`, `SendMode="PromptUser"`
  - Runtime: `commands.html` (neues Outlook, Web) mit Override `sendeverzoegerung.js` (klassisches Outlook Windows)
  - Menüband-Button `btnVerzoegern` (ExecuteFunction `verzoegernCommand`). Die Control-`id` ist zugleich die `commandId` des Buttons „Verzögern“ im Smart-Alerts-Dialog
  - Basis-URL `https://derwolle.github.io/outlook-sendeverzoegerung`, GitHub Pages aus `main` + `/docs`
- `docs/sendeverzoegerung.js`: Datumslogik, Feiertage, beide Handler. **Bewusst eine Datei**: Die JS-Runtime des klassischen Outlook lädt genau eine Datei, Imports gehen dort nicht. Die Tests binden dieselbe Datei ein (eine Quelle der Wahrheit)
- `docs/commands.html`: lädt `office.js` und `sendeverzoegerung.js`
- `docs/assets/`: Icons 16/32/64/80/128

## Fachliche Regeln

- Arbeitszeit Mo bis Fr, 07:00 bis vor 18:00 → sofort senden
- Sonst Zustellung nächster Arbeitstag 07:53 (vor 07:00 an einem Arbeitstag: am selben Tag 07:53)
- Arbeitsfrei: Wochenende, gesetzliche Feiertage Hamburg (Neujahr, Karfreitag, Ostermontag, 1. Mai, Himmelfahrt, Pfingstmontag, 3.10., Reformationstag 31.10., 25./26.12.), zusätzlich 24.12. und 31.12. (`KONFIG.zusaetzlichFrei`)
- Ist bereits eine Zustellzeit in der Zukunft gesetzt, wird ohne Dialog durchgelassen
- Ablauf: Senden → Dialog → „Verzögern“ setzt `delayDeliveryTime` und zeigt Hinweisleiste → User klickt erneut Senden. Der zweite Klick ist unvermeidbar, ein Add-in kann die Mail nicht selbst senden

## Technische Fakten (geprüft)

- `cancelLabel` max. 20 Zeichen, `errorMessage` max. 500, Notification max. 150
- Funktion statt Taskpane hinter `commandId`: erst ab Mailbox 1.15
- `delayDeliveryTime.getAsync` liefert `0`, wenn nichts gesetzt ist
- Smart Alerts brauchen eine Internetverbindung
- Sideload: „Aus Datei hinzufügen“ ist im Tenant erlaubt, „Aus URL“ nicht. Zentrale Bereitstellung über die IT ist keine Option

## Arbeitsregeln

- Tests nach jeder Änderung: `node test/test-datumslogik.js` und `node test/test-handler.js`, beide müssen grün sein
- Neue Grenzfälle zuerst als Test, dann der Code
- Umlaute immer echt (ä ö ü ß), auch in Strings und Kommentaren. Keine Em-Dashes
- Keine Versionsnummern in Dateinamen, Version über `<Version>` im Manifest und den Changelog in der README
- Bei Änderungen an Handlern oder Manifest: `<Version>` im Manifest hochzählen, sonst cached Outlook den alten Stand
- Nichts löschen ohne ausdrückliches Ja vom Nutzer
- Kommunikation mit dem Nutzer: Deutsch, Du, kurz, Antwort zuerst
