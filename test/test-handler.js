// Aufruf: node test/test-handler.js
// Spielt den Ablauf Senden -> Verzögern -> erneut Senden mit einem Office-Nachbau durch
var gesetzt = 0, hinweis = null;
global.Office = {
  AsyncResultStatus: { Succeeded: "succeeded", Failed: "failed" },
  MailboxEnums: { ItemNotificationMessageType: { InformationalMessage: "info", ErrorMessage: "error" } },
  actions: { associate: function () {} },
  context: { mailbox: { item: {
    delayDeliveryTime: {
      getAsync: function (cb) { cb({ status: "succeeded", value: gesetzt }); },
      setAsync: function (d, cb) { gesetzt = d; cb({ status: "succeeded" }); }
    },
    notificationMessages: { replaceAsync: function (id, h, cb) { hinweis = h; cb({}); } }
  } } }
};

var RealDate = Date;
var fest = new RealDate(2026, 11, 19, 21, 0); // Sa 19.12.2026 21:00
global.Date = function () { return arguments.length ? new (Function.prototype.bind.apply(RealDate, [null].concat([].slice.call(arguments))))() : new RealDate(fest); };
global.Date.prototype = RealDate.prototype;

var fehler = 0;
function erwarte(name, bed) { console.log((bed ? "OK    " : "FEHLER") + "  " + name); if (!bed) fehler++; }

// Script wie im Browser laden (globale Funktionen, kein module)
var vm = require("vm"), fs = require("fs");
var r1;
var ctx = { Office: global.Office, Date: global.Date, module: undefined };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + "/../docs/sendeverzoegerung.js", "utf8"), ctx);

ctx.onMessageSendHandler({ completed: function (o) { r1 = o; } });
erwarte("Erster Klick blockiert", r1.allowEvent === false);
erwarte("Dialog nennt Mo 21.12. 07:53", r1.errorMessage.indexOf("Mo, 21.12.2026, 07:53 Uhr") > -1);
erwarte("Button heißt Verzögern, commandId passt", r1.cancelLabel === "Verzögern" && r1.commandId === "btnVerzoegern");

// 2. Verzögern
var fertig = false;
ctx.verzoegernCommand({ completed: function () { fertig = true; } });
erwarte("Zustellzeit gesetzt", gesetzt && gesetzt.getDate() === 21 && gesetzt.getHours() === 7 && gesetzt.getMinutes() === 53);
erwarte("Hinweis in der Mail", hinweis && hinweis.message.indexOf("Zustellung geplant") === 0 && hinweis.message.length <= 150);
erwarte("Command beendet", fertig);

// 3. Erneut senden: geht durch
var r2; ctx.onMessageSendHandler({ completed: function (o) { r2 = o; } });
erwarte("Zweiter Klick geht durch", r2.allowEvent === true);

// 4. In der Arbeitszeit: sofort
fest = new RealDate(2026, 11, 21, 10, 0); gesetzt = 0;
var r3; ctx.onMessageSendHandler({ completed: function (o) { r3 = o; } });
erwarte("Mo 10:00 geht sofort", r3.allowEvent === true);

erwarte("Fehlermeldung unter 500 Zeichen", r1.errorMessage.length < 500);
console.log(fehler ? "\n" + fehler + " Fehler" : "\nAlle Tests bestanden");
process.exit(fehler ? 1 : 0);
