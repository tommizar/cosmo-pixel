(() => {
  "use strict";
  window.CosmoCreatureDialogue = Object.freeze({
    introLinesByCreatureId: Object.freeze({
      nakrion: "Ottimo, l'ombra arriva prima del culo. Qui il lag ha messo su famiglia.",
      varkhel: "Una chiesa con l'alito pesante. Tieni, una mentina.",
      aurexis: "Cazzo, che resa ottica: vetro incandescente e zero pietà, peccato doverla mandare in KO nel buffer.",
      dromm: "Ma che cazzo è 'sta lavatrice in prognosi riservata? Dagli una botta e vediamo se centrifuga i bulloni.",
      ishkara: "Tre profili perfetti in un solo frame: quasi quasi ti dispiace mandarle in KO quel capolavoro di geometria.",
      ooblith: "Acqua che fa il contrario della gravità. Cazzo, pure i liquidi qui hanno l'ego.",
      nivorath: "Bollire e gelare insieme: è praticamente la mia ex, ma con più squame.",
      velum: "Un lenzuolo spaziale pieno di stelle tarocche: fa cagare pure il rendering.",
      veli: "Una lente con le pretese da prisma. Vediamo se rifrange anche le bestemmie.",
      velox: "Una lente con le pretese da prisma. Vediamo se rifrange anche le bestemmie.",
      grumoth: "Ho giusto un jack da infilarti in quella presa sul retro. Dai che mettiamo un po' di Techno!!",
      thessyr: "Ha un sistema solare al guinzaglio e zero buone maniere. Bello il tuning.",
      khepruun: "Ma guarda 'sto pezzo di calce morto: torna sotto terra, coglione.",
      zalmyr: "Un trojan con le zanne e zero dignità: ora gli facciamo saltare il bus.",
      troll: "Un bidone di moccio con un QI da calcolatrice scarica. Facciamogli male con eleganza.",
      nyxie_0: "Nyxie scarica l'antenna: la telemetria ha appena cambiato umore."
      ,
      cabla: "Cablaggio obsoleto con faccia da errore: merda, qui il 2 fps è prestazione certificata.",
      vapor: "Una valvola stitica più rumorosa del motore. Provaci a farla tacere.",
      nebula: "Gas verde con denti di corrente: trattiamola come una migrazione e spariamo un fork.",
      valvola: "Ghisa pressurizzata e manometri morenti. Apri il tubo prima che apra noi.",
      monolito: "Una lastra litica con zero patch disponibili. Colpisci il firmware del basalto.",
      fulgur: "Fulmini in gabbia e zero segnale 5G. Gli metto subito l'arrester.",
      nexum_omega: "Nessun centro solido, solo assi incompatibili. Cazzo, è il progetto perfetto.",
      primum_cor: "Un cuore pre-leggi con il fuoco spento. Gli facciamo cambiare era."
    }),
    introLinesByRole: Object.freeze({
      "Compagno / Supporto tattico": "Un segnale familiare vibra nell'antenna. Familiarità non significa normalità.",
      Difensore: "Altra lamiera convinta di essere immortale. Vediamo quanto regge il lamierino.",
      Controllo: "Che bello, un'altra notifica che vuole comandare.",
      Disturbo: "Che bello, un'altra notifica che vuole comandare.",
      Sabotatore: "Questo ha già puntato il registro di sistema. Sparagli prima che faccia danni."
    }),
    defaultIntroLine: "Che razza di bestia è questa??",
    battleEscape: Object.freeze({
      success: Object.freeze(["Meglio squagliarsela."]),
      failure: Object.freeze(["Niente da fare: ha agganciato il vettore e ci ha tagliato la strada."])
    }),
    contextualReactions: Object.freeze({
      accogliente: Object.freeze([
        "Simulazione troppo pulita: puzza di rendering pagato e di cazzate ontologiche.",
        "L'albedo è perfetta, quindi l'entropia sta solo aspettando che ci caliamo le braghe.",
        "Che posto idilliaco. C'è un firmware da mandare a fare in culo o è solo estetica?"
      ]),
      dark: Object.freeze([
        "Zero fotoni, massimo attrito: l'universo ha scelto il BDSM e noi siamo il cavo spellato.",
        "Se la telemetria diventa così nera, di solito è il momento in cui il culo fa il backup.",
        "Spettro mortuario e ping alto: almeno qui nessuno finge che il destino abbia un senso."
      ]),
      pauroso: Object.freeze([
        "Il sensore di paura ha fatto overflow: ora è solo un vaffanculo in virgola mobile.",
        "Che meraviglia, l'abisso ci guarda e noi gli abbiamo risposto con un cortocircuito.",
        "Pressione schiacciante e zero etica: l'unica cosa seria qui è non farsi inculare il kernel."
      ]),
      strano: Object.freeze([
        "Causalità rotta: ho già bestemmiato prima che caricassi il chunk.",
        "I fotoni si fanno i pompini a vicenda nel buffer e la lore chiama tutto 'sincronicità'.",
        "Paradosso quantistico: siamo fottuti in sovrapposizione, ma almeno il framerate regge."
      ])
    })
  });
})();
