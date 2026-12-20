// Aufruf: node test/test-datumslogik.js
var s = require("../docs/sendeverzoegerung.js");

var fehler = 0;
function pruefe(name, jetzt, erwartet) {
  var ziel = s.berechneVersandzeit(jetzt);
  var ist = ziel ? s.formatiere(ziel) : "sofort";
  var ok = ist === erwartet;
  if (!ok) fehler++;
  console.log((ok ? "OK    " : "FEHLER") + "  " + name + ": " + ist + (ok ? "" : "  (erwartet: " + erwartet + ")"));
}
function d(j, m, t, h, min) { return new Date(j, m - 1, t, h, min || 0); }

// Ostersonntag gegen bekannte Daten
[[2025, "20.4."], [2026, "5.4."], [2027, "28.3."], [2028, "16.4."], [2030, "21.4."]].forEach(function (x) {
  var o = s.ostersonntag(x[0]);
  var ist = o.getDate() + "." + (o.getMonth() + 1) + ".";
  if (ist !== x[1]) fehler++;
  console.log((ist === x[1] ? "OK    " : "FEHLER") + "  Ostern " + x[0] + ": " + ist);
});

// Normale Woche (Dezember 2026: Mo 14.12.)
pruefe("Mo 10:00 Arbeitszeit", d(2026, 12, 14, 10), "sofort");
pruefe("Mo 06:59 zu früh", d(2026, 12, 14, 6, 59), "Mo, 14.12.2026, 07:53 Uhr");
pruefe("Mo 07:00 Arbeitsbeginn", d(2026, 12, 14, 7, 0), "sofort");
pruefe("Mo 17:59 noch Arbeitszeit", d(2026, 12, 14, 17, 59), "sofort");
pruefe("Mo 18:00 Feierabend", d(2026, 12, 14, 18, 0), "Di, 15.12.2026, 07:53 Uhr");
pruefe("Fr 18:01", d(2026, 12, 11, 18, 1), "Mo, 14.12.2026, 07:53 Uhr");
pruefe("Sa 12:00", d(2026, 12, 19, 12), "Mo, 21.12.2026, 07:53 Uhr");
pruefe("So 23:59", d(2026, 12, 20, 23, 59), "Mo, 21.12.2026, 07:53 Uhr");

// Weihnachten / Jahreswechsel 2026
pruefe("Mi 23.12. 19:00 vor Heiligabend", d(2026, 12, 23, 19), "Mo, 28.12.2026, 07:53 Uhr");
pruefe("Do 24.12. 10:00 Heiligabend", d(2026, 12, 24, 10), "Mo, 28.12.2026, 07:53 Uhr");
pruefe("Mi 30.12. 20:00 vor Silvester", d(2026, 12, 30, 20), "Mo, 04.01.2027, 07:53 Uhr");
pruefe("Do 31.12. 11:00 Silvester", d(2026, 12, 31, 11), "Mo, 04.01.2027, 07:53 Uhr");

// Ostern 2027 (Karfreitag 26.3., Ostermontag 29.3.)
pruefe("Do 25.03.2027 18:30", d(2027, 3, 25, 18, 30), "Di, 30.03.2027, 07:53 Uhr");
pruefe("Mo 29.03.2027 Ostermontag 09:00", d(2027, 3, 29, 9), "Di, 30.03.2027, 07:53 Uhr");

// Himmelfahrt 2027 (Do 6.5.), Pfingstmontag 2027 (17.5.)
pruefe("Mi 05.05.2027 21:00", d(2027, 5, 5, 21), "Fr, 07.05.2027, 07:53 Uhr");
pruefe("Fr 14.05.2027 18:00", d(2027, 5, 14, 18), "Di, 18.05.2027, 07:53 Uhr");

// Feste Feiertage
pruefe("Fr 30.10.2026 19:00 vor Reformationstag (Sa)", d(2026, 10, 30, 19), "Mo, 02.11.2026, 07:53 Uhr");
pruefe("Mo 30.10.2028 19:00 vor Reformationstag (Di)", d(2028, 10, 30, 19), "Mi, 01.11.2028, 07:53 Uhr");
pruefe("Fr 02.10.2026 18:00 vor Einheit (Sa)", d(2026, 10, 2, 18), "Mo, 05.10.2026, 07:53 Uhr");
pruefe("Do 30.04.2026 22:00 vor 1. Mai (Fr)", d(2026, 4, 30, 22), "Mo, 04.05.2026, 07:53 Uhr");

console.log(fehler ? "\n" + fehler + " Fehler" : "\nAlle Tests bestanden");
process.exit(fehler ? 1 : 0);
