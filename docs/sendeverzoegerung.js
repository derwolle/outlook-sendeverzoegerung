/*
 * Sendeverzögerung für Outlook (Web-Add-in, Smart Alerts)
 *
 * Hält Mails außerhalb der Arbeitszeit an und bietet an, die Zustellung
 * auf den nächsten Arbeitstag zu verschieben. Ersetzt das VBA-Makro
 * Application_ItemSend aus dem klassischen Outlook.
 *
 * Eine Datei für alles: Im klassischen Outlook für Windows lädt die
 * JavaScript-Runtime genau eine JS-Datei, deshalb stecken Datumslogik
 * und Handler hier zusammen. Die Tests binden dieselbe Datei ein.
 */

var KONFIG = {
  arbeitsbeginnStunde: 7,     // ab 07:00 wird sofort gesendet
  arbeitsendeStunde: 18,      // ab 18:00 wird angehalten
  zielStunde: 7,              // verzögerte Mails gehen um 07:53 raus
  zielMinute: 53,
  // Zusätzlich arbeitsfreie Tage (MM-TT), jedes Jahr
  zusaetzlichFrei: ["12-24", "12-31"]
};

/* ---------- Datumslogik ---------- */

function zweistellig(n) {
  return (n < 10 ? "0" : "") + n;
}

function ostersonntag(jahr) {
  // Gaußsche Osterformel (anonymer gregorianischer Algorithmus)
  var a = jahr % 19;
  var b = Math.floor(jahr / 100);
  var c = jahr % 100;
  var d = Math.floor(b / 4);
  var e = b % 4;
  var f = Math.floor((b + 8) / 25);
  var g = Math.floor((b - f + 1) / 3);
  var h = (19 * a + b - d - g + 15) % 30;
  var i = Math.floor(c / 4);
  var k = c % 4;
  var l = (32 + 2 * e + 2 * i - h - k) % 7;
  var m = Math.floor((a + 11 * h + 22 * l) / 451);
  var monat = Math.floor((h + l - 7 * m + 114) / 31);
  var tag = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(jahr, monat - 1, tag);
}

function tagesSchluessel(datum) {
  return zweistellig(datum.getMonth() + 1) + "-" + zweistellig(datum.getDate());
}

function plusTage(datum, tage) {
  return new Date(datum.getFullYear(), datum.getMonth(), datum.getDate() + tage);
}

// Gesetzliche Feiertage Hamburg plus KONFIG.zusaetzlichFrei, als "MM-TT"
function freieTage(jahr) {
  var ostern = ostersonntag(jahr);
  var liste = [
    "01-01", // Neujahr
    "05-01", // Tag der Arbeit
    "10-03", // Tag der Deutschen Einheit
    "10-31", // Reformationstag (Hamburg seit 2018)
    "12-25", // 1. Weihnachtstag
    "12-26", // 2. Weihnachtstag
    tagesSchluessel(plusTage(ostern, -2)), // Karfreitag
    tagesSchluessel(plusTage(ostern, 1)),  // Ostermontag
    tagesSchluessel(plusTage(ostern, 39)), // Christi Himmelfahrt
    tagesSchluessel(plusTage(ostern, 50))  // Pfingstmontag
  ];
  return liste.concat(KONFIG.zusaetzlichFrei);
}

function istArbeitstag(datum) {
  var wochentag = datum.getDay(); // 0 = Sonntag, 6 = Samstag
  if (wochentag === 0 || wochentag === 6) return false;
  return freieTage(datum.getFullYear()).indexOf(tagesSchluessel(datum)) === -1;
}

function istArbeitszeit(jetzt) {
  var stunde = jetzt.getHours();
  return istArbeitstag(jetzt) &&
    stunde >= KONFIG.arbeitsbeginnStunde &&
    stunde < KONFIG.arbeitsendeStunde;
}

// Nächster Versandzeitpunkt (Arbeitstag, 07:53), der nach "jetzt" liegt
function naechsterVersandzeitpunkt(jetzt) {
  for (var i = 0; i < 30; i++) {
    var tag = plusTage(jetzt, i);
    var ziel = new Date(tag.getFullYear(), tag.getMonth(), tag.getDate(),
      KONFIG.zielStunde, KONFIG.zielMinute, 0);
    if (istArbeitstag(tag) && ziel > jetzt) return ziel;
  }
  return null;
}

// null = in der Arbeitszeit, sofort senden
function berechneVersandzeit(jetzt) {
  return istArbeitszeit(jetzt) ? null : naechsterVersandzeitpunkt(jetzt);
}

var WOCHENTAGE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

function formatiere(datum) {
  return WOCHENTAGE[datum.getDay()] + ", " +
    zweistellig(datum.getDate()) + "." + zweistellig(datum.getMonth() + 1) + "." +
    datum.getFullYear() + ", " +
    zweistellig(datum.getHours()) + ":" + zweistellig(datum.getMinutes()) + " Uhr";
}

/* ---------- Outlook-Handler ---------- */

var HINWEIS_ID = "sendeverzoegerung";

// Smart Alerts: läuft bei jedem Klick auf Senden
function onMessageSendHandler(event) {
  var jetzt = new Date();
  var ziel = berechneVersandzeit(jetzt);
  if (!ziel) {
    event.completed({ allowEvent: true });
    return;
  }

  var item = Office.context.mailbox.item;
  item.delayDeliveryTime.getAsync(function (ergebnis) {
    // Ist schon eine Zustellzeit in der Zukunft gesetzt (von uns oder über
    // "Senden planen"), wird die Mail durchgelassen
    if (ergebnis.status === Office.AsyncResultStatus.Succeeded &&
        ergebnis.value && new Date(ergebnis.value) > jetzt) {
      event.completed({ allowEvent: true });
      return;
    }
    event.completed({
      allowEvent: false,
      errorMessage: "Außerhalb der Arbeitszeit. Zustellung auf " + formatiere(ziel) +
        " verschieben? Nach \"Verzögern\" bitte noch einmal auf Senden klicken.",
      cancelLabel: "Verzögern",
      commandId: "btnVerzoegern"
    });
  });
}

// Button "Verzögern" im Smart-Alerts-Dialog und im Menüband
function verzoegernCommand(event) {
  var jetzt = new Date();
  var ziel = berechneVersandzeit(jetzt) || naechsterVersandzeitpunkt(jetzt);
  var item = Office.context.mailbox.item;

  item.delayDeliveryTime.setAsync(ziel, function (ergebnis) {
    var hinweis;
    if (ergebnis.status === Office.AsyncResultStatus.Succeeded) {
      hinweis = {
        type: Office.MailboxEnums.ItemNotificationMessageType.InformationalMessage,
        message: "Zustellung geplant: " + formatiere(ziel) + ". Jetzt auf Senden klicken.",
        icon: "Icon.16x16",
        persistent: false
      };
    } else {
      hinweis = {
        type: Office.MailboxEnums.ItemNotificationMessageType.ErrorMessage,
        message: "Verzögern fehlgeschlagen: " + ergebnis.error.message
      };
    }
    item.notificationMessages.replaceAsync(HINWEIS_ID, hinweis, function () {
      event.completed();
    });
  });
}

/* ---------- Registrierung ---------- */

if (typeof Office !== "undefined") {
  if (Office.onReady) Office.onReady(function () {});
  if (Office.actions && Office.actions.associate) {
    Office.actions.associate("onMessageSendHandler", onMessageSendHandler);
    Office.actions.associate("verzoegernCommand", verzoegernCommand);
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    KONFIG: KONFIG,
    ostersonntag: ostersonntag,
    istArbeitstag: istArbeitstag,
    istArbeitszeit: istArbeitszeit,
    naechsterVersandzeitpunkt: naechsterVersandzeitpunkt,
    berechneVersandzeit: berechneVersandzeit,
    formatiere: formatiere
  };
}
