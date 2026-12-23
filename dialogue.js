(() => {
  "use strict";
  window.CosmoCreatureDialogue = Object.freeze({
    introLinesByCreatureId: Object.freeze({
      nakrion: "La telemetria anticipa un'ombra. Il corpo, come sempre, non si è presentato.",
      varkhel: "Massa in avvicinamento. Pare una cattedrale che ha litigato con la gravità.",
      aurexis: "Picco fotonico: bellissimo, letale e probabilmente convinto di essere speciale.",
      dromm: "Rilevato un cuore fuori dallo scafo. L'assicurazione non copre queste stronzate.",
      ishkara: "Tre sagome, un solo bersaglio. La geometria ha smesso di collaborare.",
      troll: "Contatto massivo. Il piano tattico è sperare che sia più stupido di noi.",
      nyxie_0: "Nyxie scarica l'antenna: la telemetria ha appena cambiato umore."
    }),
    introLinesByRole: Object.freeze({
      "Compagno / Supporto tattico": "Un segnale familiare vibra nell'antenna. Familiarità non significa normalità.",
      Difensore: "La massa ostile si dispone in una configurazione difensiva.",
      Disturbo: "Il segnale si duplica. La telemetria ha già mal di testa.",
      Evasione: "Il bersaglio occupa più coordinate del necessario."
    }),
    defaultIntroLine: "Un contatto biologico entra nel campo tattico. La classificazione è una formalità.",
    contextualReactions: Object.freeze({
      accogliente: "Nyxie si avvicina. I filamenti si illuminano come se avesse trovato casa.",
      dark: "L'antenna di Nyxie lampeggia nel buio. La nave registra un segnale che non ha emesso.",
      pauroso: "Nyxie si rannicchia dietro lo scafo: i cristalli vibrano fuori fase.",
      strano: "Nyxie inclina l'antenna. Tre scariche brevi, una risposta che nessuno ha chiesto."
    })
  });
})();
