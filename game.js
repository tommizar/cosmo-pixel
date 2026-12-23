(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const joystick = document.getElementById("joystick");
  const overlay = document.getElementById("overlay");
  const dialog = document.getElementById("dialog");
  const dialogArtwork = document.getElementById("dialog-artwork");
  const notice = document.getElementById("notice");
  const interaction = document.getElementById("interaction");
  const minimap = document.getElementById("minimap");
  const waypointView = document.getElementById("waypoint");
  const waypointArrow = document.getElementById("waypoint-arrow");
  const waypointLabel = document.getElementById("waypoint-label");
  const mapView = document.getElementById("map-view");
  const SIZE = 2000, CELLS = 4, CELL = SIZE / CELLS, SAVE_KEY = "cosmo-pixel-rpg-v1";
  const spaceSigns = [
    { x: 760, y: 920, title: "Benvenuti nel settore", text: "Rotta di Verdalia: biosfera di classe M, atmosfera respirabile e risonanza quantistica non spiegata. Il navigatore la definisce ospitale; è una scatola di latta con deliri di grandezza, quindi non mi fido un cazzo." },
    { x: 1530, y: 460, title: "Cintura delle Brutte Idee", text: "Detriti in decadimento orbitale: collisioni e pressioni hanno compresso minerali e leghe recuperabili. L'entropia ci offre ferraglia; per una volta, questa stronza è utile." },
    { x: 470, y: 1510, title: "Confine della Nebulosa", text: "Polveri ionizzate deformano la telemetria e cancellano ogni riferimento ontologico. L'universo è incomprensibile come il mio conto spese, ma con più stelle e meno bestemmie." }
  ];
  const planetSigns = [
    { x: 860, y: 1130, title: "Verdalia · zona di atterraggio", text: "Biosfera temperata con flora fotoluminescente e depositi di silicati; le emissioni non risultano letali. «Non letali» non significa commestibili: se quel muschio mi lecca, gli sparo in faccia." },
    { x: 420, y: 480, title: "Discarica Puzzolente", text: "Distretto di decomposizione entropica: i residui organici attraversano un ciclo di volatilizzazione metanogenica permanente. Piuttosto che attraversare questa fogna, mi siedo sul palo e giro l'universo col cartello in culo." },
    { x: 1510, y: 500, title: "Foresta Frizzante", text: "Flora fotosintetica a luminescenza intermittente e sacche gassose in simbiosi microbica. La foresta respira, brilla e scoreggia: finalmente qualcuno che capisce l'accoglienza." },
    { x: 1470, y: 1530, title: "Palude Appiccicosa", text: "Fango colloidale ricco di polimeri organici: ogni passo produce una risonanza viscosa misurabile. Se vuole il mio culo, almeno che paghi la tariffa notturna." }
  ];
  const relics = [
    { id: "relic-troll", x: 1430, y: 1450, title: "Biopolimero Trollide", text: "Biopolimero quantistico non classificato: la matrice proteica conserva tracce di una biosfera extradimensionale.\n\nMmm. Caccole di Troll. Che schifo: le metto in stiva e faccio finta di non averle annusate." },
    { id: "relic-disc", x: 530, y: 420, title: "Disco degli Antichi", text: "Supporto di archiviazione pre-sintetico, inciso con simboli che precedono l'ontologia digitale.\n\nPotrebbe contenere la verità ultima. O una playlist di merda: in entrambi i casi, è archeologia." },
    { id: "relic-seed", x: 1500, y: 430, title: "Seme Stellare", text: "Capsula germinale a emissione fotonica: il suo nucleo reagisce alla telemetria come se riconoscesse un osservatore.\n\nSe cresce, magari illumina la stiva. Se chiede l'affitto, lo lancio nel vuoto." }
  ];
  const materialTypes = {
    polymer: { category: "BIO-POLIMERI & FLUIDI", name: "Idrogel di sintesi", rarity: "comune", lore: "fluido polimerico a memoria molecolare", reaction: "Gel alieno. Se si mette a pulsare, lo lascio a un collega.", color: "#b3cde0" },
    metal: { category: "METALLI & FRAMMENTI", name: "Frammenti di scafo", rarity: "comune", lore: "lega ferrosa sinterizzata dalla pressione orbitale", reaction: "Il cosmo ricicla tutto: finalmente una sua idea che non fa schifo.", color: "#c28d70" },
    crystal: { category: "CRISTALLI & OTTICHE", name: "Ottica a reticolo", rarity: "raro", lore: "prisma fotonico con risonanza quantistica stabile", reaction: "Il cosmo canta in frequenze impossibili. Io sento solo i crediti tintinnare, cazzo.", color: "#8be3d3" },
    isotope: { category: "NUCLEI & ISOTOPI", name: "Nucleo isotopico", rarity: "raro", lore: "microreattore a decadimento controllato", reaction: "Una stella in miniatura. Se esplode, almeno sarà una morte con stile.", color: "#eddb7f" }
  }
  const materialTypesKeys = Object.keys(materialTypes);
  const blackBoxModules = [
    { id: "stasis", name: "Stasi & Sintesi", material: "polymer", scan: { oceanico: 1 }, nodes: 1, relics: 2, seen: 2, captures: 1, log: "LOG 01 · La stasi non ferma il tempo: congela soltanto la materia mentre il significato marcisce altrove.", diagram: "stasis" },
    { id: "telemetry", name: "Telemetria Scafo", material: "metal", scan: { roccioso: 3 }, nodes: 4, relics: 5, seen: 5, captures: 2, log: "LOG 02 · Ogni scafo ricorda l'impatto; nessun dato prova che il viaggio avesse una destinazione.", diagram: "telemetry" },
    { id: "optics", name: "Ottica Causale", material: "crystal", scan: { gassoso: 2 }, nodes: 8, relics: 10, seen: 9, captures: 4, log: "LOG 03 · Gli eventi cambiano ordine quando li osservi. Causa ed effetto sono etichette applicate dopo il disastro.", diagram: "optics" },
    { id: "memory", name: "Kernel Memoria", material: "isotope", scan: { roccioso: 1, oceanico: 1, gassoso: 1 }, nodes: 14, relics: 15, seen: 12, captures: 6, log: "LOG 04 · La memoria ricostruisce un passato coerente. Coerente non significa vero; significa solo che la bugia ha retto ai test.", diagram: "memory" }
  ];
  const moduleDeliverySteps = [2, 2, 2, 4];
  const upgradeBranches = [
    { id: "hull", name: "Scafo", icon: "⬡", description: "Più integrità e mitigazione degli impatti.", levels: [
      { effect: "HP alleati +10 · danni subiti -3%", bonus: { hullHp: 10, damageReduction: .03 }, cost: { metal: 3, parts: 1 } },
      { effect: "HP alleati +15 · rigenerazione +1%", bonus: { hullHp: 15, hullRegen: .01 }, cost: { metal: 5, polymer: 3, parts: 2 } },
      { effect: "HP alleati +20 · danni subiti -5%", bonus: { hullHp: 20, damageReduction: .05 }, cost: { metal: 6, isotope: 2, parts: 3 } }
    ] },
    { id: "engine", name: "Motore", icon: "✦", description: "Crociera e risposta ai comandi.", levels: [
      { effect: "Velocità +8% · accelerazione +3 · dash +15%", bonus: { speed: .08, acceleration: 3, dashSpeed: .15, dashCooldown: .1 }, cost: { polymer: 2, metal: 2, parts: 1 } },
      { effect: "Velocità +12% · accelerazione +4 · dash +20%", bonus: { speed: .12, acceleration: 4, dashSpeed: .2, dashCooldown: .15 }, cost: { metal: 4, crystal: 2, parts: 2 } },
      { effect: "Velocità +15% · accelerazione +5 · cooldown dash -0,2 s", bonus: { speed: .15, acceleration: 5, dashSpeed: .25, dashCooldown: .2 }, cost: { metal: 6, isotope: 2, parts: 3 } }
    ] },
    { id: "jump", name: "Salto", icon: "↗", description: "Transizioni più rapide e scorciatoie su rotte scoperte.", levels: [
      { effect: "Salto rapido +15% · waypoint estesi", bonus: { jumpSpeed: .15 }, cost: { metal: 2, isotope: 1, parts: 1 } },
      { effect: "Salto rapido +20% · waypoint estesi", bonus: { jumpSpeed: .2 }, cost: { crystal: 3, isotope: 2, parts: 2 }, requiresModules: ["telemetry"] },
      { effect: "Salto rapido +25% · rotta diretta", bonus: { jumpSpeed: .25 }, cost: { crystal: 4, isotope: 3, parts: 3 }, requiresModules: ["telemetry", "optics"] }
    ] },
    { id: "scanner", name: "Scanner", icon: "⌕", description: "Rileva risorse rare e migliora la telemetria locale.", levels: [
      { effect: "Raggio rilevamento +20 · dettaglio area", bonus: { scanRange: 20, areaDetail: 1 }, cost: { crystal: 2, polymer: 2, parts: 1 } },
      { effect: "Raggio +30 · reliquie evidenziate", bonus: { scanRange: 30, rareHighlight: 1 }, cost: { crystal: 4, metal: 2, parts: 2 }, requiresModules: ["optics"] },
      { effect: "Raggio +40 · segnali anomali", bonus: { scanRange: 40, rareHighlight: 1, areaDetail: 1 }, cost: { crystal: 5, isotope: 2, parts: 3 }, requiresModules: ["optics", "telemetry"] }
    ] },
    { id: "weapon", name: "Arma", icon: "⌁", description: "Danno e cadenza dei sistemi offensivi.", levels: [
      { effect: "Danno +8% · ricarica -0,02 s", bonus: { weaponDamage: .08, fireRate: .02 }, cost: { metal: 3, polymer: 1, parts: 1 } },
      { effect: "Danno +12% · ricarica -0,03 s", bonus: { weaponDamage: .12, fireRate: .03 }, cost: { metal: 4, crystal: 3, parts: 2 }, requiresModules: ["telemetry"] },
      { effect: "Danno +15% · ricarica -0,04 s", bonus: { weaponDamage: .15, fireRate: .04 }, cost: { metal: 5, isotope: 2, parts: 3 }, requiresModules: ["telemetry", "optics"] }
    ] },
    { id: "stasis", name: "Stasi", icon: "◌", description: "Interrompe l'avversario e protegge dai debuff.", levels: [
      { effect: "Probabilità stasi +8% · resistenza debuff +10%", bonus: { stasisChance: .08, debuffResistance: .1 }, cost: { polymer: 3, crystal: 1, parts: 1 } },
      { effect: "Stasi +10% · durata debuff +1 turno", bonus: { stasisChance: .1, debuffDuration: 1 }, cost: { polymer: 4, isotope: 1, parts: 2 }, requiresModules: ["stasis"] },
      { effect: "Stasi +12% · resistenza debuff +20%", bonus: { stasisChance: .12, debuffResistance: .2 }, cost: { crystal: 4, isotope: 2, parts: 3 }, requiresModules: ["stasis", "optics"] }
    ] },
    { id: "capsules", name: "Capsule", icon: "⬢", description: "Soglia di cattura, scorte e specie rare.", levels: [
      { effect: "Soglia cattura +5% · capienza +10", bonus: { captureThreshold: .05, capsuleCapacity: 10 }, cost: { polymer: 3, metal: 1, parts: 1 } },
      { effect: "Soglia +7% · specie rare +5% · capienza +10", bonus: { captureThreshold: .07, rareCapture: .05, capsuleCapacity: 10 }, cost: { polymer: 4, crystal: 2, parts: 2 }, requiresModules: ["stasis"] },
      { effect: "Soglia +8% · specie rare +10% · capienza +10", bonus: { captureThreshold: .08, rareCapture: .1, capsuleCapacity: 10 }, cost: { polymer: 5, isotope: 2, parts: 3 }, requiresModules: ["stasis", "memory"] }
    ] },
    { id: "storage", name: "Stiva", icon: "▣", description: "Slot tattici e resa delle patch in combattimento.", levels: [
      { effect: "Sblocca 1 slot tattico · cure +10%", bonus: { tacticalSlots: 1, patchEffect: .1 }, cost: { polymer: 2, metal: 2, parts: 1 } },
      { effect: "Slot tattici +1 · recupero extra +10%", bonus: { tacticalSlots: 1, patchRecovery: .1 }, cost: { polymer: 4, metal: 3, parts: 2 }, requiresModules: ["telemetry"] },
      { effect: "Slot tattici +1 · cure +20%", bonus: { tacticalSlots: 1, patchEffect: .2 }, cost: { polymer: 5, crystal: 3, parts: 3 }, requiresModules: ["telemetry", "stasis"] }
    ] },
    { id: "factory", name: "Fabbrica", icon: "⚙", description: "Sconti capsule, resa materiali e recupero duplicati.", levels: [
      { effect: "Capsule: -1 componente · recupero duplicati", bonus: { craftDiscount: 1, duplicateRecovery: 1 }, cost: { metal: 2, polymer: 2, parts: 1 } },
      { effect: "Capsule: -1 risorsa · resa materiali +1/3", bonus: { craftDiscount: 1, conversionYield: 1 }, cost: { metal: 4, crystal: 2, parts: 2 }, requiresModules: ["telemetry"] },
      { effect: "Capsule x2 · recupero componenti", bonus: { capsuleYield: 1, duplicateRecovery: 1, conversionYield: 1 }, cost: { metal: 5, isotope: 2, parts: 3 }, requiresModules: ["telemetry", "memory"] }
    ] },
    { id: "kernel", name: "Kernel", icon: "◇", description: "Milestone Scatola Nera, bonus Atlante e payoff pianeti.", levels: [
      { effect: "Milestone I · bonus stats Atlante +1%", bonus: { atlasStats: .01 }, cost: { crystal: 2, isotope: 1, parts: 1 }, requiresModules: ["stasis"] },
      { effect: "Milestone II · bonus stats Atlante +2%", bonus: { atlasStats: .02 }, cost: { crystal: 3, isotope: 2, parts: 2 }, requiresModules: ["stasis", "telemetry"] },
      { effect: "Milestone III · payoff pianeti al 100%", bonus: { completionReward: 1 }, cost: { crystal: 4, isotope: 3, parts: 3 }, requiresModules: ["stasis", "telemetry", "optics"] },
      { effect: "Milestone IV · bonus stats Atlante +3%", bonus: { atlasStats: .03 }, cost: { crystal: 5, isotope: 4, parts: 4 }, requiresModules: ["stasis", "telemetry", "optics", "memory"] }
    ] }
  ];
  const legacyUpgradeBonuses = {
    vector: { speed: .1 }, phase: { fireRate: .05 }, causal: { captureRange: 25 }
  };
  const defaultUpgradeLevels = () => Object.fromEntries(upgradeBranches.map(branch => [branch.id, 0]));
  const upgradeBranch = id => upgradeBranches.find(branch => branch.id === id);
  const maxCapsules = () => 20 + (save.upgradeLevels?.capsules || 0) * 10;
  function defaultBlackBox() {
    return {
      schema: 2, repaired: [], legacyRepaired: [],
      delivered: Object.fromEntries(blackBoxModules.map(module => [module.id, 0])),
      cells: Object.fromEntries(blackBoxModules.map(module => [module.id, Array(9).fill(false)]))
    };
  }
  const creatureSpecies = [
    { id: "lume", name: "Lume di Verdalia", world: "planet", x: 680, y: 820, color: "#b9f08f", lore: "organismo fototrofo con membrana a conduzione bio-polimerica", reaction: "Una lampada vivente. Almeno questa non paga bolletta.", bonus: { speed: 0.07 }, bonusText: "Velocità +7%" },
    { id: "ronzio", name: "Ronzio di fase", world: "space", x: 610, y: 680, color: "#e7b5ff", lore: "sciame senziente sincronizzato su frequenze subspaziali", reaction: "Una nuvola di moscerini quantistici. Che rottura di palle.", bonus: { fireRate: 0.03 }, bonusText: "Ricarica arma +0,03 s" },
    { id: "scoria", name: "Scoria orbitale", world: "space", x: 1440, y: 1380, color: "#ffad78", lore: "fauna minerale che metabolizza residui isotopici", reaction: "Un sasso con le gambe. Siamo già in due.", bonus: { bulletSpeed: 45 }, bonusText: "Velocità proiettili +45" },
    { id: "cuspide", name: "Cuspide di marea", world: "planet", x: 1280, y: 780, color: "#79dfda", lore: "predatore anfibio dotato di sensori a risonanza elettro-ottica", reaction: "Ha più occhi di un commercialista. Non guardarmi così.", bonus: { captureRange: 14 }, bonusText: "Portata cattura +14" },
    { id: "veli", name: "Velox", world: "space", x: 350, y: 1220, color: "#a9b5ff", lore: "entità gassosa che piega la luce mediante lenti biologiche", reaction: "Un fantasma col catarro. La scienza è una cosa meravigliosa.", bonus: { speed: 0.05 }, bonusText: "Velocità +5%" },
    { id: "marea", name: "Marea di Verdalia", world: "planet", x: 1540, y: 1110, color: "#7ed3b3", lore: "colonia acquatica a impulsi bioelettrici ricorrenti", reaction: "Mi ha schizzato la tuta. Splendido, ora puzzo pure io.", bonus: { fireRate: 0.02 }, bonusText: "Ricarica arma +0,02 s" },
    { id: "ferrite", name: "Ferrite senziente", world: "planet", x: 480, y: 1420, color: "#db966f", lore: "collettivo metallico che riorganizza la propria struttura in risposta al calore", reaction: "Un rottame con ambizioni. Questa sì che è una carriera.", bonus: { bulletSpeed: 30 }, bonusText: "Velocità proiettili +30" },
    { id: "troll", name: "Troll gigante e stupido", world: "planet", x: 1670, y: 1600, color: "#8da77a", lore: "Gigante muschioso e lento, con braccia sproporzionate, un pancione monumentale e la coscienza di una pozzanghera.", reaction: "È grosso come un fienile e sveglio come un sasso. Finalmente qualcuno al mio livello.", bonus: { captureRange: 18 }, bonusText: "Portata cattura +18" }
  ];
  // The original roster remains available for existing saves and encounters.
  const atlasSpecies = [
    { id:"nakrion", name:"Nàkrion", world:"planet", x:1250, y:1660, hp:80, threshold:20, color:"#a8edba", habitat:"Palude di Verdalia", form:"Sciame sub-cellulare: un'ombra immensa si muove in ritardo.", move:"Ombra Differita", weakness:"impulso ottico", bonus:{captureRange:10}, bonusText:"Portata cattura +10", lore:"Una colonia senza individuo: la telemetria rileva soltanto il ritardo ontologico della sua ombra.", reaction:"Una macchia con manie di grandezza. Mi ricorda un ex capo di merda.", art:"M12 43l9-12 8 8 7-23 9 18 11-9 9 17-11 12-15-3-12 7z M10 22l4-5 5 5-5 4z M57 15l4-5 5 5-5 4z" },
    { id:"varkhel", name:"Varkhêl", world:"space", x:1350, y:300, hp:240, threshold:60, color:"#ad9da8", habitat:"Cintura degli asteroidi", form:"Titano-cattedrale orbitale con finestre che respirano.", move:"Volta Sepolcrale", weakness:"impulso magnetico", bonus:{speed:0.03}, bonusText:"Velocità nave +3%", lore:"Architettura post-biologica che scambia la gravità per una forma di preghiera.", reaction:"Una cattedrale che respira. Mancava solo che mi chiedesse l'offerta, cazzo.", art:"M8 57V34l8-5V18l7 5 7-17 8 17 7-5v11l9 5v23H42V42H30v15z M12 14l4-7 4 7z M52 14l4-7 4 7z" },
    { id:"aurexis", name:"Auréxis", world:"planet", x:1740, y:300, hp:120, threshold:30, color:"#ffe29e", habitat:"Foresta Frizzante", form:"Fenice di quarzo e anelli di luce; le ombre si spezzano al battito.", move:"Eclissi di Vetro", weakness:"impulso ottico", bonus:{fireRate:0.02}, bonusText:"Ricarica arma -0,02 s", lore:"Ontologia fotonica autocorrettiva: la morte termica è trattata come un errore di sintassi.", reaction:"Bella da mozzare il fiato. Se mi riga lo scafo, però, la frullo.", art:"M36 8l7 13 19-9-9 19 14 2-23 8-8 20-8-20L5 33l14-2-9-19 19 9z M36 2l3 5-3 5-3-5z" },
    { id:"dromm", name:"Dromm", world:"planet", x:260, y:730, hp:160, threshold:40, color:"#e4a77d", habitat:"Discarica Puzzolente", form:"Relitto cyborg: un cuore biologico pulsa fuori dalla corazza.", move:"Scafo Vicario", weakness:"impulso magnetico", bonus:{bulletSpeed:25}, bonusText:"Velocità proiettili +25", lore:"Il relitto conserva un cuore biologico, sebbene nessun registro ammetta che la nave fosse viva.", reaction:"Un rottame col cuore in vista. Più sentimentale di me, porca miseria.", art:"M8 25l12-12 8 6 8-9 10 9 10-4 9 14-7 23-19 7-21-6z M28 35l8-8 8 8-8 11z" },
    { id:"ishkara", name:"Ishkàra", world:"planet", x:590, y:1050, hp:140, threshold:35, color:"#d0a6ed", habitat:"Colline di Verdalia", form:"Chimera a sei arti, con tre profili sovrapposti nel tempo.", move:"Tre Quarti di Realtà", weakness:"sensore causale", bonus:{fireRate:0.01}, bonusText:"Ricarica arma -0,01 s", lore:"Tre proiezioni anatomiche competono per il medesimo volume. Nessuna possiede priorità ontologica.", reaction:"Tre facce e nessuna mi piace. Finalmente un appuntamento onesto.", art:"M12 30l9-15 9 7 6-15 7 15 9-7 9 15-8 14 8 13-13-7-12 10-12-10-13 7 8-13z" },
    { id:"ooblith", name:"Ooblith", world:"space", x:180, y:850, hp:100, threshold:25, color:"#92d7ed", habitat:"Nebulosa Azzurra", form:"Nube non-newtoniana le cui gocce cadono verso l'alto.", move:"Diluvio Inverso", weakness:"impulso a bassa pressione", bonus:{captureRange:12}, bonusText:"Portata cattura +12", lore:"Il fluido modifica la propria viscosità in risposta all'osservatore, invertendo la caduta apparente.", reaction:"Una pozzanghera che giudica. Che bel posto di merda.", art:"M5 42q-3-11 10-14 1-15 16-11 9-12 18-3 15-2 16 11 10 5 4 17-3 14-17 10-9 10-20 1-17 4-20-11z M20 9l4-7 4 7-4 5z M49 5l3-5 3 5-3 4z" },
    { id:"nivorath", name:"Nivorath", world:"space", x:1720, y:1850, hp:180, threshold:45, color:"#a2e9f4", habitat:"Confine Stellare", form:"Serpente di ghiaccio con una fornace interna; l'acqua bolle e gela.", move:"Frattura Isoterma", weakness:"impulso neutro", bonus:{speed:0.05}, bonusText:"Velocità nave +5%", lore:"Due gradienti incompatibili condividono un organismo. L'equilibrio è una tregua, non una soluzione.", reaction:"Ghiaccio fuori, fuoco dentro. Come il mio ultimo appuntamento, ma meno stronzo.", art:"M8 46q3-27 21-25 16 2 14 16-2 9-12 6 7 12 21 4 10-7 3-19l10-6q11 27-16 34Q22 64 18 45l-10 8z M32 14l5-11 5 11-5 7z" },
    { id:"velum", name:"Velùm", world:"planet", x:1750, y:740, hp:100, threshold:25, color:"#e8c9fb", habitat:"Foresta Frizzante", form:"Ali abbaglianti su cui appaiono cieli di universi inesistenti.", move:"Firmamento Apocrifo", weakness:"impulso ottico", bonus:{speed:0.04}, bonusText:"Velocità nave +4%", lore:"La rifrazione esibisce cosmi privi di coordinate. La bellezza è un errore verificabile della telemetria.", reaction:"Magnifico. Se prova a vendermi un oroscopo, gli stacco le ali.", art:"M36 60l-4-22Q9 55 5 18q18-4 27 16L36 8l4 26Q49 14 67 18q-4 37-27 20z" },
    { id:"grumoth", name:"Grùmoth", world:"planet", x:1750, y:1390, hp:200, threshold:50, color:"#9e916f", habitat:"Palude Appiccicosa", form:"Orrore rugoso e peloso: ogni pelo sussurra una parola diversa.", move:"Coro Follicolare", weakness:"impulso sonico", bonus:{bulletSpeed:20}, bonusText:"Velocità proiettili +20", lore:"L'epidermide ospita una rete di fonazione distribuita. La coscienza non rivendica un centro.", reaction:"Sembra l'ascella di un dio morto. E adesso pure l'ascella mi parla.", art:"M5 53l5-9-4-7 8-5-3-10 10 2 3-13 8 8 6-13 6 13 8-8 3 13 10-2-3 10 8 5-4 7 5 9-12 7H17z" },
    { id:"thessyr", name:"Thessyr", world:"space", x:1250, y:1110, hp:220, threshold:55, color:"#82c5d5", habitat:"Rotta di Verdalia", form:"Leviatano gravitazionale con satelliti incatenati alle corna.", move:"Orbita Vedova", weakness:"impulso stabilizzante", bonus:{speed:0.08}, bonusText:"Velocità nave +8%", lore:"La sua massa non descrive un corpo, ma un insieme di traiettorie costrette a ricordarlo.", reaction:"Ha pianeti sulle corna. Io non riesco nemmeno a tenere in ordine le chiavi del cazzo.", art:"M5 36q7-15 23-15l-8-13 12 8 4-12 4 12 12-8-8 13q16 0 23 15L56 49 36 61 16 49z M3 15l4-4 4 4-4 4z M61 15l4-4 4 4-4 4z" },
    { id:"khepruun", name:"Khepruun", world:"space", x:1750, y:720, hp:130, threshold:32, color:"#dec597", habitat:"Cintura degli asteroidi", form:"Fossile ambulante le cui impronte precedono ogni movimento.", move:"Passo Preumo", weakness:"impulso cronologico", bonus:{fireRate:0.02}, bonusText:"Ricarica arma -0,02 s", lore:"Un fossile che precede la propria traccia: la causalità viene registrata, non garantita.", reaction:"Lascia impronte dal futuro. Speriamo che almeno una porti fuori da questo posto del cazzo.", art:"M15 27l9-14 8 8 4-18 4 18 8-8 9 14-5 17 8 13-15-5-9 9-9-9-15 5 8-13z" },
    { id:"zalmyr", name:"Zàlmyr", world:"space", x:250, y:1690, hp:90, threshold:22, color:"#db97d9", habitat:"Confine della Nebulosa", form:"Parassita cristallino con denti triangolari che ruotano sui circuiti.", move:"Morso Assiomatico", weakness:"impulso isolante", bonus:{bulletSpeed:35}, bonusText:"Velocità proiettili +35", lore:"Il parassita assimila architetture di calcolo e ne sostituisce gli assiomi con strutture geometriche autoreplicanti.", reaction:"Un virus coi denti. Almeno questo stronzo si presenta prima di fotterti il computer.", art:"M36 4l9 13 15-4-4 15 13 8-13 9 4 15-15-4-9 13-9-13-15 4 4-15-13-9 13-8-4-15 15 4z M36 24l12 20H24z" },
    { id:"cabla", name:"Cabla", world:"planet", x:1360, y:1180, hp:75, threshold:15, atk:22, def:28, spd:18, type:"metallo", role:"Disturbo comico", habitat:"Opalia", form:"Groviglio di cavi VGA, ventole grippate e display CRT crepato con faccina storta a 2 fps.", move:"Loop di Frame", secondary:"Scarica Catodica", weakness:"impulso isolante", bonus:{conversionYield:1, materialYield:.04}, bonusText:"Resa materiali +4%", lore:"Backup su silicio marcio: sembra il router di mio nonno dopo un temporale.", reaction:"Un frigorifero con HDMI. Ancora mi chiede il cavo in avvio.", color:"#9d9b8a", art:"M8 46l8-24 12 7 8-15 8 15 12-7 8 24-11 12H19z" },
    { id:"vapor", name:"Vapor", world:"planet", x:1510, y:920, hp:70, threshold:14, atk:20, def:18, spd:21, type:"fluido", role:"Esca comica", habitat:"Silice", form:"Sacca di vapore tiepido e sbilenco con valvola che fischia fuori tempo.", move:"Sbuffo Fuori Fase", secondary:"Condensa Storta", weakness:"impulso a bassa pressione", bonus:{captureRange:8}, bonusText:"Portata cattura +8", lore:"Corrente d'aria senza direzione. Fa più rumore una porta che cigola.", reaction:"È una nuvola con l'alitosi termica. Lasciate stare il clima.", color:"#b8c8b1", art:"M16 29q-8-14 8-20 9-10 20-2 12-7 21 5 15-3 20 12-1 16-16 14H20q-14 3-20-12z" },
    { id:"nebula", name:"Nebula", world:"planet", x:430, y:610, hp:150, threshold:38, atk:30, def:22, spd:24, type:"fluido", role:"Controllo area", habitat:"Orbis", form:"Colonna di gas verde-acido e filamenti elettrici a forma di medusa trasparente.", move:"Nube Corrosiva", secondary:"Filamento Tossico", weakness:"impulso stabilizzante", bonus:{captureRange:12}, bonusText:"Portata cattura +12", lore:"Aerosol reattivo che scioglie le guarnizioni prima ancora del contatto.", reaction:"Una medusa tossica a gravità zero. E io senza guanti.", color:"#88c779", art:"M36 8q16 10 9 25 18 12 6 28-7 13-15 14-8-1-15-14-12-16 6-28-7-15 9-25z" },
    { id:"valvola", name:"Valvola", world:"planet", x:820, y:1460, hp:220, threshold:55, atk:27, def:36, spd:14, type:"metallo", role:"Difensore", habitat:"Tenebra", form:"Anello di ghisa con pistoni a vapore e manometri incrinati che sbuffano getti roventi.", move:"Colpo di Pressione", secondary:"Sfiato Caldo", weakness:"impulso magnetico", bonus:{hullHpPercent:.10}, bonusText:"HP scafo +10%", lore:"Regolatore idraulico rimasto bloccato su sovrapressione.", reaction:"Un termosifone con complessi d'onnipotenza. Chiude il tubo.", color:"#bd8159", art:"M36 8q20 8 20 28t-20 28Q16 64 16 36T36 8z M36 24q8 0 8 12t-8 12q-8 0-8-12t8-12z" },
    { id:"monolito", name:"Monolito", world:"planet", x:1650, y:480, hp:250, threshold:62, atk:32, def:40, spd:12, type:"metallo", role:"Difensore tattico", habitat:"Albedo", form:"Lastra di basalto incisa da glifi consumati, tenuta sospesa da schegge magnetiche.", move:"Sigillo di Basalto", secondary:"Scheggia Litica", weakness:"sensore causale", bonus:{hullHpPercent:.14}, bonusText:"HP scafo +14%", lore:"Archivio litico sensibile solo a frequenze estinte.", reaction:"Una pietra con il Wi-Fi spento. Finalmente un database competente.", color:"#7e8177", art:"M20 64l-5-38 8-16 27 7 7 47-18 7z M24 28l23 5M23 39l25 6" },
    { id:"fulgur", name:"Fulgur", world:"planet", x:300, y:1190, hp:135, threshold:34, atk:35, def:20, spd:31, type:"luce", role:"Assaltatore", habitat:"Caligo", form:"Nucleo incandescente trattenuto da gabbie di filamenti metallici che crepitano ad arco.", move:"Arco di Fase", secondary:"Frusta Plasmatica", weakness:"impulso ottico", bonus:{fireRate:.03}, bonusText:"Ricarica arma -0,03 s", lore:"Scarica intrappolata in un'orbita instabile.", reaction:"Un fulmine in gabbia che vuole il contratto fisso.", color:"#d9b15c", art:"M36 5l8 22 19-8-12 17 12 9-20 3-7 19-7-19-20-3 12-9-12-17 19 8z" },
    { id:"nexum_omega", name:"Nexum Ω", world:"planet", x:1260, y:260, hp:260, threshold:75, atk:38, def:25, spd:38, type:"ombra", role:"Burst tattico", habitat:"Sutura", form:"Sfera aperta di anelli concentrici in lega opaca e filamenti ottici su assi incompatibili, senza centro solido.", move:"Collasso di Traiettoria", secondary:"Taglio Quantistico", weakness:"impulso isolante", bonus:{fireRate:.05}, bonusText:"Ricarica arma -0,05 s", lore:"Matrice computazionale che rende retroattivamente necessario l'evento.", reaction:"Ha tre assi temporali e nessuna assicurazione. È già fuori legge.", color:"#899bba", art:"M36 8a28 28 0 1 1 0 56 28 28 0 1 1 0-56z M36 16a20 20 0 1 0 0 40 20 20 0 1 0 0-40z" },
    { id:"primum_cor", name:"Primum Cor", world:"planet", x:1680, y:1600, hp:310, threshold:85, atk:32, def:45, spd:18, type:"metallo", role:"Difensore apocalittico", habitat:"Esca", form:"Nucleo di roccia vetrosa e ferro meteoritico spaccato in tre blocchi massicci con brace fredda tra le crepe.", move:"Verdetto d'Origine", secondary:"Sisma Fossile", weakness:"sensore causale", bonus:{hullHpPercent:.18}, bonusText:"HP scafo +18%", lore:"Campione residuo di una fase termodinamica anteriore alle leggi note.", reaction:"Un meteorite con una causa in tribunale. Gli cedo il pianeta.", color:"#7f6a62", art:"M36 5l18 12 10 31-12 17H20l-12-17 10-31z M28 31l8-10 8 10-8 11z" }
  ];
  const legacySpecies = creatureSpecies.slice();
  const legacyArt = [
    "M36 5l8 20 18 2-13 12 4 20-17-10-17 10 4-20-13-12 18-2z",
    "M12 23l10-11 13 8 11-9 13 12-6 15 9 14-18-3-9 11-10-11-18 3 9-14z",
    "M10 19l17-10 26 6 11 22-12 20-30 2L8 42z",
    "M5 38l15-9 11-19 9 19 25 9-18 7-11 15-11-15z",
    "M7 39q6-24 29-29 23 5 29 29L53 55l-8-6-9 12-9-12-8 6z",
    "M5 39q12-22 31-20 19-2 31 20L54 54l-9-6-9 11-9-11-9 6z",
    "M12 15l24-8 24 8 5 24-12 18-17 7-17-7L7 39z",
    "M8 48l5-25 11-13 12 9 12-9 11 13 5 25-13 12H21z"
  ];
  legacySpecies.forEach((creature, index) => {
    creature.hp = 80; creature.threshold = 20;
    creature.habitat = creature.world === "space" ? "Universo" : "Verdalia";
    creature.form = creature.lore; creature.role = "Supporto"; creature.move = "Impulso biologico";
    creature.secondary = "Attacco biologico"; creature.weakness = "impulso di stasi";
    creature.art = legacyArt[index];
  });
  const secondaryMoves = ["Puntura Ionica", "Campana di Massa", "Scheggia Solare", "Bullone Cinetico", "Morso Parallattico", "Pressione Colloidale", "Coda di Brina", "Raggio Obliquo", "Stretta Dermica", "Marea di Massa", "Artiglio Fossile", "Scheggia Logica"];
  const roles = ["Disturbo", "Difensore", "Attaccante ricorrente", "Difensore", "Evasione", "Controllo", "Attaccante termico", "Supporto rapido", "Ostacolo biologico", "Controllo gravitazionale", "Manipolazione temporale", "Sabotatore"];
  atlasSpecies.forEach((creature, index) => {
    if (!creature.secondary) creature.secondary = secondaryMoves[index];
    if (!creature.role) creature.role = roles[index];
  });
  const NYXIE_ID = "nyxie_0";
  const nyxie = {
    id: NYXIE_ID, name: "Nyxie", world: "companion", color: "#e0b84d", hp: 90, threshold: null,
    level: 2, speed: 12, role: "Compagno / Supporto tattico",
    form: "Piccolo organismo bio-elettrico a filamenti scuri e micro-cristalli luminescenti; un'antenna scarica al variare della telemetria.",
    lore: "La telemetria non riesce a stabilire se Nyxie segua la nave o se la nave stia orbitando il suo segnale.",
    move: "Arco di scarto", secondary: "Ping di telemetria", weakness: "impulso di stasi",
    bonus: { captureRange: 5 }, bonusText: "Portata cattura +5",
    reaction: "Un compagno anomalo, ma almeno non fa domande sul mio piano pensionistico.",
    art: "M36 17Q22 12 23 3q10 3 14 12Q42 3 52 4q-1 10-12 15l6 9q13-9 20 1-7 18-21 20l-5 12-6-10Q19 54 12 41q5-12 18-12z"
  };
  creatureSpecies.push(nyxie);
  const battleTypes = {
    nakrion:"ombra", varkhel:"metallo", aurexis:"luce", dromm:"metallo", ishkara:"ombra",
    ooblith:"fluido", nivorath:"fluido", velum:"luce", grumoth:"ombra", thessyr:"metallo",
    khepruun:"metallo", zalmyr:"ombra", veli:"luce", troll:"fluido",
    cabla:"metallo", vapor:"fluido", nebula:"fluido", valvola:"metallo", monolito:"metallo",
    fulgur:"luce", nexum_omega:"ombra", primum_cor:"metallo",
    lume:"luce", ronzio:"ombra", scoria:"metallo", cuspide:"fluido", marea:"fluido", ferrite:"metallo", nyxie_0:"luce"
  };
  const battleProfiles = {
    ombra: { atk: 29, def: 20, spd: 24, heal: "Ricomposizione d'ombra", guard: "Velo di fase" },
    metallo: { atk: 27, def: 30, spd: 14, heal: "Autoriparazione", guard: "Scudo di scorie" },
    luce: { atk: 25, def: 20, spd: 27, heal: "Sintesi fotonica", guard: "Schermo prismatico" },
    fluido: { atk: 23, def: 24, spd: 21, heal: "Rigenerazione osmotica", guard: "Membrana di stasi" }
  };
  for (const creature of [...atlasSpecies, ...legacySpecies]) {
    creature.level = Math.max(1, Math.ceil(creature.hp / 100));
    creature.speed = 10;
  }
  atlasSpecies.find(creature => creature.id === "aurexis").speed = 13;
  for (const creature of [...atlasSpecies, ...legacySpecies, nyxie]) {
    creature.type = battleTypes[creature.id];
    const profile = battleProfiles[creature.type];
    creature.atk = Number.isFinite(creature.atk) ? creature.atk : profile.atk;
    creature.def = Number.isFinite(creature.def) ? creature.def : profile.def;
    creature.spd = Number.isFinite(creature.spd) ? creature.spd : profile.spd + (creature.speed - 10);
    creature.moves = [
      { name: creature.move, type: creature.type, effect: "damage", power: creature.id === NYXIE_ID ? 20 : 32, nonlethal: creature.id === NYXIE_ID },
      { name: creature.secondary, type: creature.type, effect: "confuse" },
      { name: profile.heal, type: creature.type, effect: "heal", fraction: .25 },
      { name: profile.guard, type: creature.type, effect: "guard" }
    ];
  }
  const speciesArchive = [...atlasSpecies, ...legacySpecies];
  const activeCreatureIds = new Set([...atlasSpecies.map(creature => creature.id), "veli", "troll"]);
  const atlasRoster = speciesArchive.filter(creature => activeCreatureIds.has(creature.id));
  const systems = [
    { id: "origine", name: "Rotta di Verdalia", universe: "Origine" },
    { id: "soglia", name: "Soglia di Rame", universe: "Origine" },
    { id: "specchio", name: "Sistema Specchio", universe: "Specchio" },
    { id: "abisso", name: "Sistema Abisso", universe: "Specchio" }
  ];
  const planetNames = [
    ["verdalia", "Verdalia"], ["ruggine", "Ruggine"], ["lunarga", "Lunarga"], ["cineria", "Cineria"], ["vetria", "Vetria"],
    ["talassa", "Talassa"], ["brina", "Brina"], ["umbra", "Umbra"], ["ferrox", "Ferrox"], ["sidera", "Sidera"],
    ["mirida", "Mirida"], ["nexia", "Nexia"], ["opalia", "Opalia"], ["silice", "Silice"], ["orbis", "Orbis"],
    ["tenebra", "Tenebra"], ["albedo", "Albedo"], ["caligo", "Caligo"], ["sutura", "Sutura"], ["esca", "Esca"]
  ];
  const planetPositions = [{ x: 1080, y: 1000 }, { x: 1600, y: 460 }, { x: 430, y: 1530 }, { x: 350, y: 340 }, { x: 1600, y: 1550 }];
  const planets = planetNames.map(([id, name], index) => ({
    id, name, system: systems[Math.floor(index / 5)].id, ...planetPositions[index % 5],
    sector: `${systems[Math.floor(index / 5)].id}:${index % 5 < 3 ? 1 : 2}`,
    environment: ["roccioso", "roccioso", "roccioso", "roccioso", "roccioso", "oceanico", "roccioso", "gassoso", "roccioso", "gassoso", "oceanico", "gassoso", "oceanico", "roccioso", "gassoso", "roccioso", "roccioso", "gassoso", "roccioso", "oceanico"][index],
    radius: index % 5 === 0 ? 70 : 53, color: ["#6ec799", "#c48e76", "#9397c5", "#76a6a2", "#ac9a7c"][index % 5],
    creature: speciesArchive[index].id
  }));
  const planetCreatureOverrides = {
    opalia: "cabla", silice: "vapor", orbis: "nebula", tenebra: "valvola",
    albedo: "monolito", caligo: "fulgur", sutura: "nexum_omega", esca: "primum_cor"
  };
  planets.forEach(planet => { if (planetCreatureOverrides[planet.id]) planet.creature = planetCreatureOverrides[planet.id]; });
  const planetById = new Map(planets.map(planet => [planet.id, planet]));
  const systemById = new Map(systems.map(system => [system.id, system]));
  const sectors = systems.flatMap(system => [1, 2].map(number => ({
    id: `${system.id}:${number}`, system: system.id, name: `${system.name} · Settore ${number}`
  })));
  const sectorById = new Map(sectors.map(sector => [sector.id, sector]));
  const bodies = sectors.flatMap((sector, index) => [
    { id: `${sector.id}:satellite`, sector: sector.id, name: `Satellite ${index + 1}`, type: "satellite", x: 680, y: 1550, radius: 32 },
    ...(index % 2 === 0 ? [{ id: `${sector.id}:asteroide`, sector: sector.id, name: `Asteroide ${index + 1}`, type: "asteroide", x: 1350, y: 320, radius: 30 }] : [])
  ]);
  const bodyById = new Map(bodies.map(body => [body.id, body]));
  const planetRelics = planets.map(planet => ({
    id: `relic-core:${planet.id}`, title: `Archivio di ${planet.name}`,
    text: `Il deposito ${planet.environment} conserva una memoria del backup entropico, compressa prima del collasso.\n\nLa verità è sepolta nella merda cosmica. Almeno questa entra in stiva.`
  }));
  const allRelics = [...relics, ...planetRelics];
  const relicShapes = [
    `<path d="M64 13 83 39 76 81 53 108 31 77 25 39 43 14 53 32z"/><path d="m43 52 21 9 12-22M53 61l-1 47M31 77l21-16 24 20"/>`,
    `<ellipse cx="54" cy="61" rx="35" ry="25"/><ellipse cx="54" cy="61" rx="17" ry="12"/><path d="m28 42 17-22 24 7 19 24-11 34-28 15-26-19z"/>`,
    `<path d="M53 13c24 20 38 38 31 59-5 17-22 30-31 38-9-8-26-21-31-38-7-21 7-39 31-59z"/><path d="M53 25v66M36 49l17 12 18-15"/>`,
    `<path d="m53 13 37 25-8 43-29 28-29-28-8-43z"/><path d="m53 13 1 96M16 38l38 20 36-20M24 81l30-23 28 23"/>`
  ];
  const relicArtCache = new Map();
  const relicCanvasCache = new Map();
  function relicArtworkSource(id) {
    if (relicArtCache.has(id)) return relicArtCache.get(id);
    let hash = 0;
    for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    const hue = 150 + hash % 100, shape = relicShapes[hash % relicShapes.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 122"><defs><radialGradient id="g"><stop stop-color="#${(0x80969f ^ hash & 0x3f3f3f).toString(16).padStart(6,"0")}"/><stop offset="1" stop-color="#07131c"/></radialGradient><linearGradient id="m" x2="1" y2="1"><stop stop-color="#effff3"/><stop offset=".24" stop-color="hsl(${hue} 72% 68%)"/><stop offset=".72" stop-color="hsl(${hue} 52% 32%)"/><stop offset="1" stop-color="#111820"/></linearGradient><filter id="f"><feTurbulence baseFrequency=".7" numOctaves="2" seed="${hash % 99}" result="n"/><feBlend in="SourceGraphic" in2="n" mode="soft-light"/></filter></defs><ellipse cx="54" cy="111" rx="36" ry="7" fill="#02070c" opacity=".8"/><path d="M12 52 32 19 73 12 96 41 92 91 61 113 20 97z" fill="url(#g)" stroke="#${hue.toString(16)}c8b0" stroke-width="2"/><g transform="translate(0 1)" fill="url(#m)" stroke="#e6fff2" stroke-opacity=".55" stroke-width="2" stroke-linejoin="round" filter="url(#f)">${shape}</g><path d="m30 30 18-10m23 2 14 16m-58 45 12 17m40-4 12-17" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/></svg>`;
    const src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    relicArtCache.set(id, src);
    return src;
  }
  function relicArtwork(id, className = "relic-art") {
    const relic = allRelics.find(item => item.id === id);
    return `<img class="${className}" src="${relicArtworkSource(id)}" alt="${relic?.title || "Reliquia"}" loading="eager">`;
  }
  function drawRelic(relic, size = 42) {
    let image = relicCanvasCache.get(relic.id);
    if (!image) {
      image = document.createElement("img");
      image.src = relicArtworkSource(relic.id);
      relicCanvasCache.set(relic.id, image);
    }
    if (image.complete && image.naturalWidth) {
      ctx.save(); ctx.shadowColor = "#8fffea"; ctx.shadowBlur = 12;
      ctx.drawImage(image, relic.x - size / 2, relic.y - size / 2, size, size); ctx.restore();
    } else {
      ctx.save(); ctx.translate(relic.x, relic.y); ctx.rotate(elapsed * .15);
      shape([[0,-size/2],[size*.34,-size*.16],[size*.42,size*.24],[0,size/2],[-size*.4,size*.2],[-size*.3,-size*.2]], "#65cebd", "#d9fff0", 2);
      ctx.restore();
    }
  }
  function materialArtwork(color, className = "inventory-art") {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><radialGradient id="g"><stop stop-color="${color}"/><stop offset="1" stop-color="#11232b"/></radialGradient></defs><path d="m12 35 14-22 30-4 28 16 1 37-21 25-38-7L8 60z" fill="url(#g)" stroke="#e9fff0" stroke-opacity=".7" stroke-width="3"/><path d="m28 34 21-14 19 13-7 25-22 9-14-13z" fill="none" stroke="#ffffffa8" stroke-width="3"/><path d="m22 69 17-19 19 8 19-17" fill="none" stroke="#ffffff70" stroke-width="2"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  function contextArtworkSource(kind, id) {
    let hash = 0;
    for (const char of id) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
    const hue = 165 + hash % 105;
    const object = kind === "planet"
      ? `<circle cx="82" cy="68" r="43" fill="url(#surface)" stroke="#d4fff0" stroke-opacity=".65" stroke-width="3"/><path d="M47 58q24-18 60-8m-74 26q33-13 91-2M70 31q-15 18-7 36m47-13q-19 9-16 38" fill="none" stroke="#dffff2" stroke-opacity=".45" stroke-width="5"/><path d="M111 45q24 10 16 31-4 12-18 16" fill="none" stroke="#efffc4" stroke-width="3"/>`
      : kind === "body"
        ? `<path d="m83 22 17 10 24-2 12 20-10 14 8 21-25 16-20-8-17 11-27-16-5-27 12-17 3-17z" fill="url(#surface)" stroke="#d4fff0" stroke-opacity=".7" stroke-width="3"/><path d="m71 45 13 9-8 12 17 6m14-31-9 13 13 12-6 15M58 84l14-4" fill="none" stroke="#efffc4" stroke-opacity=".5" stroke-width="4"/>`
        : `<path d="M22 99 39 55h17l13-28h18l13 22h16l24 50z" fill="url(#surface)" stroke="#d4fff0" stroke-opacity=".7" stroke-width="3"/><path d="M26 99h107M47 61l16 16 17-28 15 28 13-16M73 27v-12m27 34V30" fill="none" stroke="#efffc4" stroke-opacity=".55" stroke-width="4"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 128"><defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#183d48"/><stop offset="1" stop-color="#081722"/></linearGradient><radialGradient id="surface"><stop stop-color="hsl(${hue} 52% 55%)"/><stop offset="1" stop-color="#152a32"/></radialGradient></defs><rect width="160" height="128" rx="8" fill="url(#bg)"/><path d="M0 102h160M18 20h17m100 15h13M24 111l12-5m93-80 9-5" stroke="#a2eddc" stroke-opacity=".25" stroke-width="2"/>${object}<path d="M8 8h16M8 8v12m144-12h-16m16 0v12M8 120h16m-16 0v-12m144 12h-16m16 0v-12" fill="none" stroke="hsl(${hue} 72% 73%)" stroke-width="2"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  const planetArtworkSource = id => contextArtworkSource("planet", id);
  const bodyArtworkSource = id => contextArtworkSource("body", id);
  const sectorArtworkSource = id => contextArtworkSource("sector", id);
  const nyxieAtlasSource = "assets/creatures/nyxie-atlas.svg";
  const extraction = {
    roccioso: ["Galleria aperta: A per scavare il pozzo.", "Pozzo profondo: A per raggiungere il nucleo."],
    oceanico: ["Fondale localizzato: A per scendere.", "Fondale raggiunto: A per estrarre il deposito."],
    gassoso: ["Atmosfera analizzata: A per ripulire i filtri.", "Atmosfera filtrata: A per estrarre il deposito."]
  };
  for (const planet of planets) speciesArchive.find(creature => creature.id === planet.creature).habitat = planet.name;
  creatureSpecies.push(...atlasSpecies);
  const creatureById = new Map(creatureSpecies.map(species => [species.id, species]));
  for (const planet of planets) creatureById.get(planet.creature).habitat = planet.name;
  const creatures = creatureSpecies.map(species => ({ ...species, hp: species.hp || 80, maxHp: species.hp || 80 }));
  function creatureShape(creature, seen) {
    const fill = seen ? creature.color : "#29404a";
    return `<path fill="${fill}" fill-rule="evenodd" ${seen ? 'stroke="#eafff8" stroke-width="1.2" stroke-linejoin="round"' : ""} d="${creature.art}"/>${seen ? '<path fill="#faffed" d="M29 33l3-3 3 3-3 3z M40 33l3-3 3 3-3 3z"/>' : ""}`;
  }
  const spriteFiles = new Map([
    ["nakrion", "nakrion"], ["varkhel", "varkhel"], ["aurexis", "aurexis"], ["dromm", "dromm"],
    ["ishkara", "ishkara"], ["ooblith", "ooblith"], ["nivorath", "nivorath"], ["velum", "velum"],
    ["grumoth", "grumoth"], ["thessyr", "thessyr"], ["khepruun", "khepruun"], ["zalmyr", "zalmyr"],
    ["veli", "velox"], ["troll", "troll-gigante"],
    ["cabla", "cabla"], ["vapor", "vapor"], ["nebula", "nebula"], ["valvola", "valvola"],
    ["monolito", "monolito"], ["fulgur", "fulgur"], ["nexum_omega", "nexum-omega"], ["primum_cor", "primum-cor"]
  ]);
  const creatureImages = new Map();
  if (typeof Image !== "undefined") for (const creature of atlasRoster) {
    const image = new Image();
    const file = spriteFiles.get(creature.id);
    image.src = ["cabla","vapor","nebula","valvola","monolito","fulgur","nexum_omega","primum_cor"].includes(creature.id)
      ? `assets/creatures/${file}.svg`
      : `assets/creatures/${file}.png`;
    creatureImages.set(creature.id, image);
  }
  function silhouetteSvg(creature) {
    const face = creature.id === NYXIE_ID
      ? '<path d="M29 36l4 4 4-4M42 36l4 4 4-4" fill="none" stroke="#d7fff4" stroke-width="3" stroke-linecap="round"/><path d="M35 46q5 4 10 0" fill="none" stroke="#d7fff4" stroke-width="2"/>'
      : '<circle cx="29" cy="34" r="2.4" fill="#effff4"/><circle cx="43" cy="34" r="2.4" fill="#effff4"/>';
    const details = creature.id === NYXIE_ID
      ? '<path d="M36 18L36 8M52 22l9-8M20 24l-8-7" fill="none" stroke="#152932" stroke-width="4" stroke-linecap="round"/><path d="M36 7l4 4-4 4-4-4zM61 13l4 4-4 4-4-4zM12 16l4 4-4 4-4-4z" fill="#aafbea" stroke="#152932" stroke-width="2"/>'
      : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72"><path d="${creature.art}" fill="${creature.color}" stroke="#142932" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>${details}${face}</svg>`;
  }
  const overworldImages = new Map();
  if (typeof Image !== "undefined") for (const creature of [...atlasRoster, nyxie]) {
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(silhouetteSvg(creature))}`;
    overworldImages.set(creature.id, image);
  }
  if (typeof Image !== "undefined") {
    const image = new Image();
    image.src = "assets/creatures/nyxie.svg";
    creatureImages.set(NYXIE_ID, image);
  }
  const MAX_TEAM = 6;

  function defaultSave() {
    return {
      world: "space", player: { x: 800, y: 1000 }, heading: { x: 0, y: -1 },
      visited: { space: [], planet: [] }, destroyed: [], relics: [],
      materials: { polymer: 0, metal: 0, crystal: 0, isotope: 0 },
      capsules: 0, patches: 0, parts: 0, creatures: [], team: [NYXIE_ID], seen: [],
      blackBox: defaultBlackBox(), upgrades: [], upgradeLevels: defaultUpgradeLevels(),
      kernelRewards: [], recoveredDuplicates: [],
      introSeen: false, settings: { sfx: true, music: true, volume: 0.5 }
    }
  };
  const rocks = [];
  for (const world of ["space", "planet"]) {
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      for (let i = 0; i < 3; i++) {
        const x = col * CELL + 120 + ((row * 97 + col * 71 + i * 139) % 310);
        const y = row * CELL + 110 + ((row * 53 + col * 131 + i * 167) % 310);
        const reserved = world === "space"
          ? [...spaceSigns, ...planetPositions, ...bodies, { x: 600, y: 1000 }, { x: 800, y: 800 }]
          : [...planetSigns, ...relics, { x: 950, y: 1280 }];
        reserved.push(...legacySpecies.filter(species => species.world === world));
        if (reserved.some(place => Math.hypot(x - place.x, y - place.y) < 85)) continue;
        const material = ["polymer", "metal", "crystal", "isotope", "polymer", "metal", "crystal", "metal", "polymer", "metal", "polymer", "metal", "polymer", "metal", "isotope", "metal"][(row + col + i + (world === "planet" ? 1 : 0)) % 16];
        rocks.push({ id: `${world}-${row}-${col}-${i}`, world, x, y, material, size: 23 + i * 3 });
      }
    }
  }
  // An easily reachable first resource introduces shooting without blocking the landing site.
  rocks.push({ id: "space-first", world: "space", x: 800, y: 800, material: "metal", size: 27 });
  const held = new Set(), pointers = new Map(), keys = new Map(), activeKeys = new Set(), buttonPointers = [];
  let save = defaultSave(), storageAvailable = true, dirty = false, saveClock = 0;
  let nyxiePosition = { x: save.player.x, y: save.player.y + 38 };
  let state = "title", dialogOpen = false, blockFire = false, W = 0, H = 0, scale = 1;
  let stickPointer = null, stickX = 0, stickY = 0, shot = 0, last = 0, elapsed = 0, noticeUntil = 0, movementSpeed = 215, dashTime = 0, dashCooldown = 0;
  const noticeQueue = [];
  let bullets = [], particles = [], battle = null, pcSection = "upgrades", selectedModule = null;
  let mapPath = { universe: null, system: null, sector: null, selected: null, focus: 0, focusId: null }, mapNodeButtons = [], battleActionButtons = [], battleActionIndex = 0, captureConfirmPending = false, resetPending = false, minimapCompact = false;
  let selectedMaterial = null, selectedUpgrade = null, selectedKernelNode = null;
  let upgradeFilters = { hideMaxed: false, unlockableOnly: false }, workstationButtons = [], workstationIndex = 0;
  let introIndex = -1, battleView = false, lastBattleMessage = "", audioContext = null, audioFailed = false, resetInProgress = false;

  const pcActions = document.getElementById("pc-actions");
  const battleScene = document.getElementById("battle-scene");
  const dialogue = window.CosmoCreatureDialogue || {};
  const moduleBackdrop = document.getElementById("module-backdrop");
  const moduleContent = document.getElementById("module-content");
  document.getElementById("module-close").addEventListener("click", closeModule);
  moduleBackdrop.addEventListener("click", event => { if (event.target === moduleBackdrop) closeModule(); });
  function warning(text) {
    let node = document.querySelector(".storage-warning");
    if (!node) { node = document.createElement("div"); node.className = "storage-warning"; document.querySelector(".game").append(node); }
    node.textContent = text;
  }
  try {
    const stored = localStorage.getItem(SAVE_KEY);
    if (stored) {
      const data = JSON.parse(stored);
      const legacyMaterials = data && data.materials &&
        ["scrap", "crystal"].every(key => Number.isSafeInteger(data.materials[key]) && data.materials[key] >= 0);
      const validCore = data && ["space", "planet", "body"].includes(data.world) && data.player &&
        Number.isFinite(data.player.x) && data.player.x >= 0 && data.player.x <= SIZE &&
        Number.isFinite(data.player.y) && data.player.y >= 0 && data.player.y <= SIZE &&
        data.heading && Number.isFinite(data.heading.x) && Number.isFinite(data.heading.y) &&
        data.visited && ["space", "planet"].every(key => Array.isArray(data.visited[key]) && data.visited[key].every(n => Number.isInteger(n) && n >= 0 && n < 16)) &&
        Array.isArray(data.destroyed) && data.destroyed.every(id => typeof id === "string") &&
        Array.isArray(data.relics) && data.relics.every(id => typeof id === "string");
      if (!validCore || (!legacyMaterials && !materialTypesKeys.every(key => Number.isSafeInteger(data.materials?.[key]) && data.materials[key] >= 0))) {
        throw new Error("Salvataggio non valido");
      }
      if (legacyMaterials) {
        data.materials = { polymer: 0, metal: data.materials.scrap, crystal: data.materials.crystal, isotope: 0 };
        data.capsules = 0; data.creatures = []; data.team = []; data.blackBox = { repaired: [] }; data.upgrades = [];
        dirty = true;
      }
      data.capsules ??= 0; data.creatures ??= []; data.team ??= [];
      data.patches ??= 0; data.parts ??= 0; data.kernelRewards ??= []; data.recoveredDuplicates ??= [];
      if (data.introSeen === undefined) { data.introSeen = true; dirty = true; }
      if (data.settings === undefined) { data.settings = { sfx: true, music: true, volume: 0.5 }; dirty = true; }
      if (data.settings && data.settings.music === undefined) { data.settings.music = true; dirty = true; }
      if (data.seen === undefined) { data.seen = [...data.creatures]; dirty = true; }
      if (!data.blackBox || typeof data.blackBox !== "object" || Array.isArray(data.blackBox)) data.blackBox = { repaired: [] };
      if (data.blackBox.schema !== 2) {
        const oldRepaired = Array.isArray(data.blackBox.repaired) ? data.blackBox.repaired : [];
        data.blackBox = { schema: 2, repaired: [], legacyRepaired: [...new Set([...(data.blackBox.legacyRepaired || []), ...oldRepaired])], delivered: {}, cells: {} };
        dirty = true;
      }
      data.blackBox.repaired ??= [];
      data.blackBox.legacyRepaired ??= [];
      data.blackBox.delivered ??= {};
      data.blackBox.cells ??= {};
      for (const module of blackBoxModules) {
        data.blackBox.delivered[module.id] ??= 0;
        data.blackBox.cells[module.id] ??= Array(9).fill(false);
      }
      if (data.exploration) data.exploration.waypoint ??= null;
      data.upgrades ??= [];
      if (!data.upgradeLevels || typeof data.upgradeLevels !== "object" || Array.isArray(data.upgradeLevels)) {
        data.upgradeLevels = defaultUpgradeLevels(); dirty = true;
      }
      const fixedTeam = [NYXIE_ID, ...data.team.filter(id => id !== NYXIE_ID).slice(0, MAX_TEAM - 1)];
      if (JSON.stringify(data.team) !== JSON.stringify(fixedTeam)) { data.team = fixedTeam; dirty = true; }
      const validProgression = Number.isSafeInteger(data.capsules) && data.capsules >= 0 &&
        Number.isSafeInteger(data.patches) && data.patches >= 0 &&
        Number.isSafeInteger(data.parts) && data.parts >= 0 &&
        Array.isArray(data.kernelRewards) && new Set(data.kernelRewards).size === data.kernelRewards.length &&
        data.kernelRewards.every(id => planets.some(planet => planet.id === id)) &&
        Array.isArray(data.recoveredDuplicates) && new Set(data.recoveredDuplicates).size === data.recoveredDuplicates.length &&
        data.recoveredDuplicates.every(id => creatureById.has(id)) &&
        Array.isArray(data.creatures) && new Set(data.creatures).size === data.creatures.length &&
        data.creatures.every(id => creatureById.has(id)) &&
        Array.isArray(data.team) && data.team.length <= MAX_TEAM && new Set(data.team).size === data.team.length &&
        data.team[0] === NYXIE_ID && data.team.every(id => id === NYXIE_ID || data.creatures.includes(id)) &&
        Array.isArray(data.seen) && new Set(data.seen).size === data.seen.length &&
        data.seen.every(id => creatureById.has(id)) && data.creatures.every(id => data.seen.includes(id)) &&
        data.blackBox && data.blackBox.schema === 2 && Array.isArray(data.blackBox.repaired) &&
        new Set(data.blackBox.repaired).size === data.blackBox.repaired.length &&
        data.blackBox.repaired.every(id => blackBoxModules.some(module => module.id === id)) &&
        Array.isArray(data.blackBox.legacyRepaired) && new Set(data.blackBox.legacyRepaired).size === data.blackBox.legacyRepaired.length &&
        data.blackBox.legacyRepaired.every(id => blackBoxModules.some(module => module.id === id)) &&
        blackBoxModules.every(module => Number.isSafeInteger(data.blackBox.delivered[module.id]) && data.blackBox.delivered[module.id] >= 0 && data.blackBox.delivered[module.id] <= 10 &&
          Array.isArray(data.blackBox.cells[module.id]) && data.blackBox.cells[module.id].length === 9 && data.blackBox.cells[module.id].every(cell => typeof cell === "boolean")) &&
        Array.isArray(data.upgrades) && new Set(data.upgrades).size === data.upgrades.length &&
        data.upgrades.every(id => Object.prototype.hasOwnProperty.call(legacyUpgradeBonuses, id)) &&
        data.upgradeLevels && Object.keys(data.upgradeLevels).length === upgradeBranches.length &&
        upgradeBranches.every(branch => Number.isSafeInteger(data.upgradeLevels[branch.id]) &&
          data.upgradeLevels[branch.id] >= 0 && data.upgradeLevels[branch.id] <= branch.levels.length) &&
        typeof data.introSeen === "boolean" && data.settings && typeof data.settings.sfx === "boolean" && typeof data.settings.music === "boolean" &&
        Number.isFinite(data.settings.volume) && data.settings.volume >= 0 && data.settings.volume <= 1;
      if (!validProgression) throw new Error("Salvataggio non valido");
      save = data;
    }
  } catch (_) {
    storageAvailable = false;
    warning("Salvataggio non disponibile: i progressi non saranno conservati.");
  }

  function initialExploration(data) {
    return {
      system: "origine", planet: "verdalia",
      systems: ["origine"], planets: data.world === "planet" || data.visited.planet.length ? ["verdalia"] : [],
      echoes: [], scans: [], nodes: {},
      spaceAreas: { origine: data.visited.space }, planetAreas: { verdalia: data.visited.planet },
      returnPosition: { x: 900, y: 1000 }
    };
  }
  if (save.exploration === undefined) { save.exploration = initialExploration(save); dirty = true; }
  const exploration = save.exploration;
  const validIds = (list, ids) => Array.isArray(list) && list.every(id => ids.has(id)) && new Set(list).size === list.length;
  const validAreas = (areas, ids) => areas && typeof areas === "object" && !Array.isArray(areas) &&
    Object.entries(areas).every(([id, cells]) => ids.has(id) && Array.isArray(cells) &&
      cells.every(cell => Number.isInteger(cell) && cell >= 0 && cell < 16));
  if (!exploration || !systemById.has(exploration.system) || !planetById.has(exploration.planet) ||
      !validIds(exploration.systems, systemById) || !validIds(exploration.planets, planetById) ||
      !validIds(exploration.echoes, systemById) || !validIds(exploration.scans, planetById) ||
      !validAreas(exploration.spaceAreas, systemById) || !validAreas(exploration.planetAreas, planetById) ||
      !exploration.nodes || typeof exploration.nodes !== "object" || Array.isArray(exploration.nodes) ||
      !Object.entries(exploration.nodes).every(([id, stage]) => planetById.has(id) && (stage === 1 || stage === 2 || stage === 3)) ||
      !exploration.returnPosition || !Number.isFinite(exploration.returnPosition.x) || !Number.isFinite(exploration.returnPosition.y) ||
      exploration.returnPosition.x < 0 || exploration.returnPosition.x > SIZE ||
      exploration.returnPosition.y < 0 || exploration.returnPosition.y > SIZE ||
      (save.world === "planet" && planetById.get(exploration.planet).system !== exploration.system)) {
    storageAvailable = false;
    warning("Salvataggio non disponibile: dati di esplorazione non validi.");
    save = defaultSave(); save.exploration = initialExploration(save);
  }
  let journey = save.exploration;
  if (journey.sector === undefined) {
    journey.sector = save.world === "planet" ? planetById.get(journey.planet).sector : `${journey.system}:1`;
    journey.sectors = [...new Set([...journey.systems.map(id => `${id}:1`), ...journey.planets.map(id => planetById.get(id).sector), journey.sector])];
    journey.sectorAreas = Object.fromEntries(Object.entries(journey.spaceAreas).map(([id, areas]) => [`${id}:1`, areas]));
    journey.bodies = []; journey.bodyAreas = {}; journey.body = null;
    dirty = true;
  }
  if (!sectorById.has(journey.sector) || sectorById.get(journey.sector).system !== journey.system ||
      !validIds(journey.sectors, sectorById) || !validAreas(journey.sectorAreas, sectorById) ||
      !validIds(journey.bodies, bodyById) || !validAreas(journey.bodyAreas, bodyById) ||
      (save.world === "planet" && planetById.get(journey.planet).sector !== journey.sector) ||
      (save.world === "body" && (!bodyById.has(journey.body) || bodyById.get(journey.body).sector !== journey.sector))) {
    storageAvailable = false;
    warning("Salvataggio non disponibile: dati dei settori non validi.");
    save = defaultSave(); save.exploration = initialExploration(save);
    Object.assign(save.exploration, { sector: "origine:1", sectors: ["origine:1"], sectorAreas: { "origine:1": save.visited.space }, bodies: [], bodyAreas: {}, body: null });
    journey = save.exploration;
  }
  const route = save.exploration;
  if (route.readSigns === undefined) { route.readSigns = {}; dirty = true; }
  if (!route.readSigns || typeof route.readSigns !== "object" || Array.isArray(route.readSigns) ||
      !Object.entries(route.readSigns).every(([id, signs]) =>
        planetById.has(id) && Array.isArray(signs) && new Set(signs).size === signs.length &&
        signs.every(index => Number.isInteger(index) && index >= 0 && index < (id === "verdalia" ? planetSigns.length : 1)))) {
    storageAvailable = false;
    warning("Salvataggio non disponibile: dati dei cartelli non validi.");
    route.readSigns = {};
  }
  if (route.waypoint !== null && (!route.waypoint || typeof route.waypoint.label !== "string" ||
      !sectorById.has(route.waypoint.sector) || !Number.isFinite(route.waypoint.x) || route.waypoint.x < 0 || route.waypoint.x > SIZE ||
      !Number.isFinite(route.waypoint.y) || route.waypoint.y < 0 || route.waypoint.y > SIZE)) {
    route.waypoint = null; dirty = true;
  }
  nyxiePosition = { x: save.player.x, y: save.player.y + 38 };
  function bindAreas() {
    save.visited.space = route.sectorAreas[route.sector] ||= [];
    if (route.sector.endsWith(":1")) route.spaceAreas[route.system] = save.visited.space;
    save.visited.planet = save.world === "body" ? (route.bodyAreas[route.body] ||= []) : (route.planetAreas[route.planet] ||= []);
  }
  bindAreas();
  const rockFields = new Map();
  function currentRocks() {
    const id = save.world === "space" ? route.sector : save.world === "body" ? route.body : route.planet;
    const key = `${save.world}:${id}`;
    if (!rockFields.has(key)) {
      const original = id === (save.world === "space" ? "origine:1" : "verdalia");
      const legacyKey = save.world === "space" && id.endsWith(":1") ? `space:${route.system}` : key;
      rockFields.set(key, rocks.filter(rock => rock.world === (save.world === "body" ? "planet" : save.world)).map(rock =>
        original ? rock : { ...rock, id: `${legacyKey}:${rock.id}`, ...(save.world === "body" ? { material: "metal" } : {}) }));
    }
    return rockFields.get(key);
  }
  function currentPlanets() { return planets.filter(planet => planet.sector === route.sector); }
  function currentBodies() { return bodies.filter(body => body.sector === route.sector); }
  function currentCreatures() {
    if (save.world !== "planet") return [];
    const id = planetById.get(journey.planet).creature;
    const creature = creatures.find(item => item.id === id);
    if (!creature || !activeCreatureIds.has(id)) return [];
    return [journey.planet === "verdalia" ? creature : { ...creature, x: 1250, y: 1660 }];
  }
  const anomaly = { x: 1000, y: 280 };
  const scanPoint = { x: 700, y: 900 };
  const materialNode = { x: 1100, y: 1020 };
  const wormholes = [{ x: 220, y: 1000, direction: -1 }, { x: 1780, y: 1000, direction: 1 }];
  const sectorTerminal = { x: 600, y: 1000 };
  let pendingTransit = null, pendingAction = null, signDialogOpen = false, signInputLockUntil = 0;
  function currentSigns() {
    if (save.world === "space") {
      return route.sector === "origine:1" ? spaceSigns : [{
        x: 800, y: 920, title: "Boa di settore",
        text: `${sectorById.get(route.sector).name}: detriti comuni e segnali di navigazione intermittenti. Il vuoto non dà indicazioni; questa latta almeno ci prova.`
      }];
    }
    if (save.world === "body") return [{
      x: 860, y: 1130, title: `Terminale · ${bodyById.get(route.body).name}`,
      text: `Superficie sterile: autorizzato il recupero di rottami e materiali comuni. Una pietra senza opinioni; finalmente compagnia decente.`
    }];
    if (route.planet === "verdalia") return planetSigns.map((sign, index) => ({ ...sign, signIndex: index }));
    const planet = planetById.get(route.planet);
    return [{
      x: 860, y: 1130, signIndex: 0, title: `Terminale · ${planet.name}`,
      text: `Ambiente ${planet.environment}: deposito con materiali e possibili reliquie rare. La geologia non mente; nasconde tutto sotto una montagna di merda.`
    }];
  }

  let musicUnlocked = false;
  const music = window.CosmoMusic.create({ onError: () => flash("Musica non disponibile su questo dispositivo.") });
  music.setVolume(save.settings.volume);
  function startMusic() {
    musicUnlocked = true;
    if (save.settings.music && !document.hidden) music.start(battle ? "battle" : "main");
  }

  function persist() {
    if (resetInProgress || !dirty || !storageAvailable) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); dirty = false; }
    catch (_) { storageAvailable = false; warning("Salvataggio non disponibile: i progressi non saranno conservati."); }
  }
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    scale = Math.min(innerWidth, innerHeight) / 600;
    W = innerWidth / scale; H = innerHeight / scale;
    canvas.width = Math.round(innerWidth * ratio); canvas.height = Math.round(innerHeight * ratio);
    ctx.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();
  function percent(world) { return Math.floor(new Set(save.visited[world]).size / 16 * 100); }
  function cellAt(x, y) { return Math.min(3, Math.floor(y / CELL)) * CELLS + Math.min(3, Math.floor(x / CELL)); }
  function updateWaypointIndicator() {
    const waypoint = route.waypoint;
    waypointView.hidden = !waypoint;
    if (!waypoint) return;
    const reachable = save.world === "space" && route.sector === waypoint.sector;
    waypointLabel.textContent = reachable ? `${waypoint.label} · ${Math.round(Math.hypot(save.player.x - waypoint.x, save.player.y - waypoint.y))} m` : `${waypoint.label} · ${sectorById.get(waypoint.sector).name}`;
    waypointArrow.hidden = !reachable;
    if (reachable) {
      const dx = waypoint.x - save.player.x, dy = waypoint.y - save.player.y;
      const targetAngle = Math.atan2(dx, -dy);
      const headingAngle = Math.atan2(save.heading.x, -save.heading.y);
      waypointArrow.style.transform = `rotate(${(targetAngle - headingAngle) * 180 / Math.PI}deg)`;
    }
  }
  function areaName() {
    const index = cellAt(save.player.x, save.player.y), col = index % 4, row = Math.floor(index / 4);
    if (save.world === "space") return `${sectorById.get(route.sector).name.toUpperCase()} · ${row + 1}-${col + 1}`;
    if (save.world === "body") return `${bodyById.get(route.body).name.toUpperCase()} · ${row + 1}-${col + 1}`;
    if (journey.planet !== "verdalia") return `${planetById.get(journey.planet).name.toUpperCase()} · ${row + 1}-${col + 1}`;
    if (row === 0 && col <= 1) return "DISCARICA PUZZOLENTE";
    if (row <= 1 && col >= 2) return "FORESTA FRIZZANTE";
    if (row >= 2 && col >= 2) return "PALUDE APPICCICOSA";
    return row >= 2 && col <= 1 ? "PIANURE DELLA NAVE" : "COLLINE DI VERDALIA";
  }
  function areaSurveySummary() {
    const area = areaName();
    const index = cellAt(save.player.x, save.player.y);
    const resources = new Set(currentRocks()
      .filter(rock => cellAt(rock.x, rock.y) === index)
      .map(rock => ({ polymer: "bio-polimeri", metal: "ferro", crystal: "cristalli", isotope: "isotopi" })[rock.material]));
    if (save.world === "planet" && cellAt(materialNode.x, materialNode.y) === index &&
        !save.relics.includes(`relic-core:${journey.planet}`)) resources.add("nodo");
    const resourceSummary = [...resources].slice(0, 3).join("/") || "detriti";
    const fauna = save.world === "planet" ? currentCreatures().length : 0;
    const rare = resources.has("cristalli") || resources.has("isotopi") || resources.has("nodo");
    const rarity = rare ? "Raro / Segnale anomalo" : fauna ? "Non comune" : "Comune";
    const environment = save.world === "planet" ? planetById.get(journey.planet).environment : "";
    const risk = save.world === "body" ? "basso" : environment === "gassoso" ? "alto" :
      environment === "oceanico" || area === "PALUDE APPICCICOSA" ? "medio" : "basso";
    const comment = area === "FERROX" ? "La ruggine ha un reparto IT."
      : area === "LUNARGA" ? "Le cupole hanno mollato prima di noi."
      : area === "PALUDE APPICCICOSA" ? "Il fango sta già chiedendo un anticipo."
      : save.world === "space" ? "Il vuoto non fa straordinari."
      : "La geologia tace. Per ora.";
    const telemetry = activeBonuses().areaDetail ? ` · Telemetria +${activeBonuses().scanRange} m · segnali rari evidenziati` : "";
    return `Risorse: ${resourceSummary} · Fauna: ${fauna} · Rarità: ${rarity} · Rischio: ${risk} · ${comment}${telemetry}`;
  }
  let renderedMapCell = -1;
  function updateHud() {
    document.getElementById("space-progress").textContent = `${percent("space")}%`;
    const completion = planetCompletion(journey.planet).total;
    awardKernelCompletionRewards();
    document.getElementById("planet-progress").textContent = `${percent("planet")}%`;
    const planetBadge = document.getElementById("planet-completion");
    planetBadge.textContent = `${planetById.get(journey.planet).name.toUpperCase()} · ${percentage(completion)}%${completion === 1 ? " ✓" : ""}`;
    planetBadge.hidden = save.world !== "planet";
    document.getElementById("location").textContent = save.world === "space" ? sectorById.get(route.sector).name.toUpperCase() : save.world === "body" ? bodyById.get(route.body).name.toUpperCase() : planetById.get(journey.planet).name.toUpperCase();
    document.getElementById("area-name").textContent = areaName();
    const current = cellAt(save.player.x, save.player.y);
    renderedMapCell = current;
    minimap.replaceChildren(...Array.from({ length: 16 }, (_, index) => {
      const tile = document.createElement("span");
      const visited = save.visited[save.world === "space" ? "space" : "planet"].includes(index);
      if (visited) {
        tile.classList.add("visited");
        const places = [
          ...currentSigns().map(item => ({ ...item, type: "sign", label: "Cartello" })),
          ...(save.world === "space" ? [...currentPlanets(), ...currentBodies()].map(item => ({ ...item, type:"planet", label:item.name })) : [{ x:950, y:1280, type:"planet", label:"Nave" }]),
          ...(save.world === "space" ? [{ ...sectorTerminal, type:"sign", label:"Terminale settori" }, ...wormholes.map(item => ({ ...item, type:"wormhole", label:"Wormhole" })), ...(!journey.echoes.includes(journey.system) ? [{ ...anomaly, type:"relic", label:"Eco" }] : [])] : save.world === "planet" ? [
            ...(!journey.scans.includes(journey.planet) ? [{ ...scanPoint, type:"relic", label:"Scansione" }] : []),
            ...(!save.relics.includes(`relic-core:${journey.planet}`) ? [{ ...materialNode, type:"resource", label:"Nodo" }] : [])
          ] : []),
          ...(save.world === "planet" && journey.planet === "verdalia" ? relics.filter(item => !save.relics.includes(item.id)).map(item => ({ ...item, type:"relic", label:"Reliquia" })) : []),
          ...currentCreatures().map(item => ({ ...item, type:"creature", label:"Creatura" })),
          ...currentRocks().filter(item => !save.destroyed.includes(item.id)).map(item => ({ ...item, type:"resource", label:"Materiali" }))
        ].filter(item => cellAt(item.x, item.y) === index);
        tile.setAttribute("aria-label", places.length ? places.map(item => item.label).filter((label, i, all) => all.indexOf(label) === i).join(", ") : "Nessun riferimento");
        for (const place of places) {
          const marker = document.createElement("i");
          marker.className = `map-marker ${place.type}`;
          marker.style.left = `${(place.x % CELL) / CELL * 100}%`;
          marker.style.top = `${(place.y % CELL) / CELL * 100}%`;
          tile.append(marker);
        }
      }
      if (index === current) {
        tile.classList.add("current");
        const player = document.createElement("i");
        player.id = "map-player"; player.className = "map-player";
        player.style.left = `${(save.player.x % CELL) / CELL * 100}%`;
        player.style.top = `${(save.player.y % CELL) / CELL * 100}%`;
        tile.append(player);
      }
      return tile;
    }));
    minimap.setAttribute("aria-label", `Mappa: ${percent(save.world === "space" ? "space" : "planet")}% esplorato. Giallo: posizione; rosa: creatura; bianco: cartello; viola: eco, scansione o reliquia; verde: materiali; azzurro: pianeta, nave o wormhole.`);
    updateWaypointIndicator();
  }
  function discover() {
    const cell = cellAt(save.player.x, save.player.y);
    const areas = save.visited[save.world === "space" ? "space" : "planet"];
    const newCell = !areas.includes(cell);
    if (newCell) { areas.push(cell); dirty = true; refreshBlackBoxProgress(); }
    if (newCell || cell !== renderedMapCell) updateHud();
    if (newCell && state === "playing" && !dialogOpen) flashCompact(`${areaName()} · ${areaSurveySummary()}`);
  }
  function showNotice(text, duration = 3.5) {
    notice.classList.remove("notice-compact", "notice-nyxie");
    notice.textContent = text; notice.hidden = false; noticeUntil = elapsed + duration;
  }
  function flash(text) { noticeQueue.length = 0; showNotice(text); }
  function flashCompact(text) {
    noticeQueue.length = 0; showNotice(text); notice.classList.add("notice-compact");
  }
  function queueFlash(text) {
    if (!notice.hidden && elapsed < noticeUntil) noticeQueue.push(text);
    else showNotice(text);
  }
  function nyxieReactionContext() {
    if (save.world === "planet" && save.relics.includes(`relic-core:${journey.planet}`)) return "accogliente";
    if (currentCreatures().some(creature => Math.hypot(creature.x - save.player.x, creature.y - save.player.y) < 180)) return "pauroso";
    return save.world === "space" ? "dark" : "strano";
  }
  function interactWithNyxie(context = nyxieReactionContext()) {
    const reactions = dialogue.contextualReactions || {};
    const lines = reactions[context] || reactions.strano || reactions.default;
    const line = Array.isArray(lines) ? lines[Math.floor(Math.random() * lines.length)] : lines;
    noticeQueue.length = 0;
    showNotice(typeof line === "string" ? line : "Nyxie inclina l'antenna. La telemetria, per una volta, non mente.", 6);
    notice.classList.add("notice-nyxie");
  }
  function followNyxie(dt) {
    const targetX = save.player.x - save.heading.x * 38;
    const targetY = save.player.y - save.heading.y * 38;
    const distance = Math.hypot(targetX - nyxiePosition.x, targetY - nyxiePosition.y);
    if (distance > 320) { nyxiePosition = { x: targetX, y: targetY }; return; }
    const smoothing = 1 - Math.exp(-dt * 5);
    nyxiePosition.x += (targetX - nyxiePosition.x) * smoothing;
    nyxiePosition.y += (targetY - nyxiePosition.y) * smoothing;
  }
  function tapNyxie(event) {
    if (state !== "playing" || dialogOpen || !event.isPrimary && event.isPrimary !== undefined) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * W + save.player.x - W / 2;
    const y = (event.clientY - rect.top) / rect.height * H + save.player.y - H * .48;
    if (Math.hypot(x - nyxiePosition.x, y - nyxiePosition.y) > 48) return;
    event.preventDefault();
    interactWithNyxie();
  }
  function sound(frequency = 480) {
    if (!save.settings.sfx || !save.settings.volume || audioFailed) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      audioContext ||= new Audio();
      if (audioContext.state === "suspended") audioContext.resume().catch(() => { audioFailed = true; flash("Audio non disponibile su questo dispositivo."); });
      const tone = audioContext.createOscillator(), gain = audioContext.createGain(), now = audioContext.currentTime;
      tone.type = "sine"; tone.frequency.value = frequency;
      gain.gain.setValueAtTime(save.settings.volume * .08, now);
      gain.gain.exponentialRampToValueAtTime(.001, now + .12);
      tone.connect(gain); gain.connect(audioContext.destination); tone.start(now); tone.stop(now + .12);
    } catch (_) { audioFailed = true; flash("Audio non disponibile su questo dispositivo."); }
  }
  function resetDialogScroll() {
    const card = document.querySelector(".dialog-card");
    if (card) card.scrollTop = 0;
  }
  function openDialog(kicker, title, text) {
    resetJoystick(); resetDialogScroll(); dialogOpen = true; blockFire = true;
    dialogArtwork.hidden = true; dialogArtwork.replaceChildren();
    notice.classList.remove("battle-toast");
    battleScene.hidden = true;
    if (!battle) battleView = false;
    dialog.classList.remove("battle-mode", "pc-mode", "map-mode"); closeModule();
    mapView.hidden = true; document.getElementById("dialog-text").hidden = false;
    document.getElementById("dialog-close").hidden = false;
    pcActions.hidden = true;
    document.getElementById("dialog-kicker").textContent = kicker;
    document.getElementById("dialog-title").textContent = title;
    document.getElementById("dialog-text").textContent = text;
    dialog.hidden = false;
  }
  function showDialogArtwork(src, alt, className = "context-art") {
    const image = document.createElement("img");
    image.className = className; image.src = src; image.alt = alt;
    dialogArtwork.replaceChildren(image); dialogArtwork.hidden = false;
  }
  function closeDialog() {
    if (battle && !battleView) {
      closeModule(); battleView = true; dialog.classList.remove("pc-mode"); dialog.classList.add("battle-mode");
      notice.classList.add("battle-toast");
      document.getElementById("dialog-close").hidden = true; pcActions.hidden = false;
      renderBattle(lastBattleMessage); return;
    }
    if (signDialogOpen) {
      signDialogOpen = false; pendingAction = null; signInputLockUntil = elapsed + .3;
      noticeQueue.length = 0;
      held.delete("pc"); keys.delete("pc"); pointers.delete("pc");
    }
    pendingTransit = null; captureConfirmPending = false; battleActionButtons = []; battleScene.hidden = true; notice.classList.remove("battle-toast");
    battle = null; battleView = false; dialogOpen = false; dialog.hidden = true; dialog.classList.remove("battle-mode", "pc-mode", "map-mode", "boot-mode"); mapView.hidden = true; document.getElementById("dialog-text").hidden = false; closeModule(); pcActions.hidden = true; document.getElementById("dialog-close").hidden = false; document.getElementById("dialog-close").textContent = "A · CHIUDI"; blockFire = true;
  }
  function nearby() {
    const p = save.player;
    const choices = currentSigns().map(sign => ({ ...sign, kind: "sign", distance: Math.hypot(p.x - sign.x, p.y - sign.y), range: 95 }));
    if (save.world === "space") {
      for (const planet of currentPlanets()) choices.push({ ...planet, kind: "planet", title: `ATTERRA SU ${planet.name.toUpperCase()}`, distance: Math.hypot(p.x - planet.x, p.y - planet.y), range: planet.radius + 65 });
      for (const body of currentBodies()) choices.push({ ...body, kind: "body", title: `ATTERRA SU ${body.name.toUpperCase()}`, distance: Math.hypot(p.x - body.x, p.y - body.y), range: body.radius + 65 });
      choices.push({ ...sectorTerminal, kind: "sector", title: "TERMINALE SETTORI", distance: Math.hypot(p.x - sectorTerminal.x, p.y - sectorTerminal.y), range: 80 });
      for (const gate of wormholes) choices.push({ ...gate, kind: "wormhole", title: "ESAMINA WORMHOLE", distance: Math.hypot(p.x - gate.x, p.y - gate.y), range: 95 });
      if (!journey.echoes.includes(journey.system)) choices.push({ ...anomaly, kind: "echo", title: "ISPEZIONA ECO", distance: Math.hypot(p.x - anomaly.x, p.y - anomaly.y), range: 75 });
    }
    else {
      choices.push({ kind: "ship", x: 950, y: 1280, title: "TORNA NELL'UNIVERSO", distance: Math.hypot(p.x - 950, p.y - 1280), range: 90 });
      if (save.world === "planet" && journey.planet === "verdalia") for (const relic of relics) if (!save.relics.includes(relic.id)) choices.push({ ...relic, kind: "relic", distance: Math.hypot(p.x - relic.x, p.y - relic.y), range: 80 });
      if (save.world === "planet" && !journey.scans.includes(journey.planet)) choices.push({ ...scanPoint, kind: "scan", title: "SCANSIONA SONDA", distance: Math.hypot(p.x - scanPoint.x, p.y - scanPoint.y), range: 75 });
      if (save.world === "planet" && !save.relics.includes(`relic-core:${journey.planet}`)) choices.push({ ...materialNode, kind: "node", title: journey.nodes[journey.planet] ? "PROSEGUI ESTRAZIONE" : "ANALIZZA NODO", distance: Math.hypot(p.x - materialNode.x, p.y - materialNode.y), range: 75 });
    }
    for (const rock of currentRocks()) if (!save.destroyed.includes(rock.id)) {
      choices.push({ ...rock, kind: "resource", distance: Math.hypot(p.x - rock.x, p.y - rock.y), range: rock.size + 28 });
    }
    const scanRange = activeBonuses().scanRange;
    if (scanRange) for (const item of choices) {
      if (["resource", "relic", "scan", "echo", "wormhole"].includes(item.kind)) item.range += scanRange;
    }
    return choices.filter(item => item.distance <= item.range).sort((a, b) => a.distance - b.distance)[0];
  }
  function activeBonuses() {
    const total = {
      speed: 0, acceleration: 0, dashSpeed: 0, dashCooldown: 0, fireRate: 0, bulletSpeed: 0, captureRange: 0,
      hullHp: 0, hullRegen: 0, damageReduction: 0, jumpSpeed: 0,
      hullHpPercent: 0, materialYield: 0,
      scanRange: 0, rareHighlight: 0, areaDetail: 0, weaponDamage: 0,
      stasisChance: 0, debuffResistance: 0, debuffDuration: 0,
      captureThreshold: 0, rareCapture: 0, capsuleCapacity: 0,
      tacticalSlots: 0, patchEffect: 0, patchRecovery: 0,
      craftDiscount: 0, capsuleYield: 0, conversionYield: 0,
      duplicateRecovery: 0, atlasStats: 0, completionReward: 0
    };
    for (const id of save.team) {
      const source = creatureById.get(id);
      if (source) for (const [key, value] of Object.entries(source.bonus)) if (key in total) total[key] += value;
    }
    for (const id of save.upgrades) {
      for (const [key, value] of Object.entries(legacyUpgradeBonuses[id] || {})) total[key] += value;
    }
    for (const branch of upgradeBranches) {
      const level = save.upgradeLevels[branch.id] || 0;
      for (const { bonus } of branch.levels.slice(0, level)) {
        for (const [key, value] of Object.entries(bonus)) total[key] += value;
      }
    }
    return total;
  }
  function canAfford(cost) {
    return Object.entries(cost).every(([key, amount]) =>
      key === "parts" ? save.parts >= amount : save.materials[key] >= amount);
  }
  function spend(cost) {
    for (const [key, amount] of Object.entries(cost)) {
      if (key === "parts") save.parts -= amount;
      else save.materials[key] -= amount;
    }
  }
  function upgradeCostLabel(cost) {
    return Object.entries(cost).filter(([, amount]) => amount > 0)
      .map(([key, amount]) => key === "parts" ? `${amount} componenti` : `${amount} ${materialTypes[key].name}`).join(" + ");
  }
  function missingUpgradeModules(level) {
    return (level.requiresModules || []).filter(id => !save.blackBox.repaired.includes(id));
  }
  function canInstallUpgrade(branch, level = save.upgradeLevels[branch.id]) {
    const next = branch.levels[level];
    return !!next && !missingUpgradeModules(next).length && canAfford(next.cost);
  }
  function nextUpgradeState(branch) {
    const next = branch.levels[save.upgradeLevels[branch.id]];
    if (!next) return "max";
    return !missingUpgradeModules(next).length && canAfford(next.cost) ? "available" : "locked";
  }
  function unlockUpgrade(branch) {
    const level = save.upgradeLevels[branch.id], next = branch.levels[level];
    if (!next || !canInstallUpgrade(branch, level)) return false;
    spend(next.cost); save.upgradeLevels[branch.id]++; dirty = true; persist(); sound(760);
    if (branch.id === "kernel" && save.upgradeLevels.kernel >= 3) awardKernelCompletionRewards();
    return true;
  }
  function awardKernelCompletionRewards() {
    if (save.upgradeLevels.kernel < 3) return;
    let awarded = false;
    for (const planet of journey.planets) {
      if (save.kernelRewards.includes(planet) || planetCompletion(planet).total < 1) continue;
      save.kernelRewards.push(planet); save.materials.isotope++; save.parts++; awarded = true;
    }
    if (awarded) { dirty = true; persist(); }
  }
  function effectiveBattleHp(creature) {
    const bonus = activeBonuses();
    return Math.round((creature.hp || creature.maxHp || 80) * (1 + bonus.hullHpPercent)) + bonus.hullHp;
  }
  function effectiveCaptureThreshold(creature) {
    const bonus = activeBonuses();
    const base = creature.threshold || Math.floor(creature.maxHp / 4);
    const rareBonus = creature.level >= 2 ? bonus.rareCapture : 0;
    return Math.min(creature.maxHp - 1, base + Math.ceil(creature.maxHp * (bonus.captureThreshold + rareBonus)));
  }
  function capsuleCost() {
    const factoryLevel = save.upgradeLevels.factory;
    if (factoryLevel === 0) return { polymer: 1, metal: 1 };
    if (factoryLevel === 1) return { polymer: 1 };
    return { metal: 1 };
  }
  function patchCost() {
    const factoryLevel = save.upgradeLevels.factory;
    return {
      polymer: factoryLevel >= 2 ? 1 : 2,
      crystal: factoryLevel >= 3 ? 0 : 1,
      parts: factoryLevel >= 1 ? 0 : 1
    };
  }
  function resourceLines() {
    return Object.entries(materialTypes).map(([key, item]) => `${item.category}: ${save.materials[key]} · ${item.name}`).join("\n");
  }
  function pcText() {
    const team = save.team.map(id => {
      const creature = creatureById.get(id);
      return `${creature.name} (${creature.bonusText})`;
    });
    const hangar = save.creatures.filter(id => !save.team.includes(id)).length;
    const bonus = activeBonuses();
    const bonusText = [
      bonus.speed && `velocità +${Math.round(bonus.speed * 100)}%`,
      bonus.fireRate && `ricarica arma -${bonus.fireRate.toFixed(2)} s`,
      bonus.bulletSpeed && `velocità proiettili +${bonus.bulletSpeed}`,
      bonus.captureRange && `portata cattura +${bonus.captureRange}`,
      bonus.hullHp && `HP +${bonus.hullHp}`,
      bonus.weaponDamage && `danno +${Math.round(bonus.weaponDamage * 100)}%`,
      bonus.scanRange && `scanner +${bonus.scanRange}`
    ].filter(Boolean).join(" · ") || "nessun bonus attivo";
    return [
      `Squadra attiva ${team.length}/${MAX_TEAM}: ${team.join(", ") || "vuota"}`,
      `Hangar: ${hangar} creatur${hangar === 1 ? "a" : "e"} in deposito`,
      `Bonus nave/PC: ${bonusText}`
    ].join("\n");
  }
  function pcButton(text, action, disabled = false) {
    const button = document.createElement("button");
    button.className = "pc-action"; button.textContent = text; button.dataset.pcAction = action;
    button.disabled = disabled; button.addEventListener("click", () => performPcAction(action));
    return button;
  }
  const introPages = [
    ["COSMO PIXEL", "Esplora universi. Cattura fauna. Ricostruisci il Kernel."],
    ["NYXIE · SLOT 1", "Compagna fissa: Nyxie (nyxie_0). «La nave è tua. Il piano, come sempre, è una teoria del cazzo.»"],
    ["TELEMETRIA", "MUOVI · A conferma/interagisci · B indietro/chiudi\nAtterraggio diretto sull'overworld."]
  ];
  function showIntro() {
    if (introIndex < 0 || introIndex >= introPages.length) return;
    const [title, text] = introPages[introIndex];
    openDialog(`TRASMISSIONE ${introIndex + 1}/${introPages.length}`, title, text);
    dialog.classList.add("boot-mode");
    pcActions.className = "pc-actions hub-actions"; pcActions.hidden = false;
    pcActions.replaceChildren(pcButton(introIndex === introPages.length - 1 ? "DECOLLA" : "AVANTI", "intro:next"), pcButton("SALTA", "intro:skip"));
    sound(620 + introIndex * 65);
  }
  function finishIntro() {
    if (introIndex < 0) return;
    introIndex = -1; save.introSeen = true; dirty = true; persist(); closeDialog();
  }
  function openHub() {
    battleView = false;
    openDialog("TERMINALE DI BORDO", "Menu START", "");
    pcActions.className = "pc-actions hub-actions"; pcActions.hidden = false;
    pcActions.replaceChildren(
      pcButton("⌘  PC DI BORDO", "hub:pc"),
      pcButton("◈  ATLANTE", "atlas"),
      pcButton("⌁  MAPPA GENERALE", "hub:map"),
      pcButton("▤  DIARIO DI BORDO", "hub:journal"),
      pcButton("▣  STIVA / INVENTARIO", "hub:inventory"),
      pcButton("◈  CORE BUS · REPERTI", "hub:relics"),
      pcButton("⬡  SQUADRA / HANGAR", "hub:team"),
      pcButton("⚙  IMPOSTAZIONI", "hub:settings"),
      pcButton("▣  INVENTARIO", "hub:inventory"),
      pcButton("▶  RIPRENDI", "hub:resume")
    );
    sound(540);
  }
  function researchSnapshot() {
    const scannedEnvironments = journey.scans.map(id => planetById.get(id).environment);
    const completeNodes = Object.values(journey.nodes).filter(stage => stage === 2).length;
    const planetaryRelics = planetRelics.filter(relic => save.relics.includes(relic.id)).length;
    const activeSeen = atlasRoster.filter(creature => save.seen.includes(creature.id)).length;
    const activeCaptured = atlasRoster.filter(creature => save.creatures.includes(creature.id)).length;
    return { scannedEnvironments, completeNodes, planetaryRelics, activeSeen, activeCaptured };
  }
  function moduleCells(module, snapshot = researchSnapshot()) {
    const delivered = save.blackBox.delivered[module.id];
    return [
      delivered >= 2, delivered >= 4, delivered >= 6, delivered >= 10,
      Object.entries(module.scan).every(([environment, count]) => snapshot.scannedEnvironments.filter(item => item === environment).length >= count),
      snapshot.completeNodes >= module.nodes,
      snapshot.planetaryRelics >= module.relics,
      snapshot.activeSeen >= module.seen,
      snapshot.activeCaptured >= module.captures
    ];
  }
  function refreshBlackBoxProgress() {
    let changed = false;
    const snapshot = researchSnapshot();
    for (const module of blackBoxModules) {
      const savedCells = save.blackBox.cells[module.id];
      moduleCells(module, snapshot).forEach((revealed, index) => {
        if (revealed && !savedCells[index]) { savedCells[index] = true; changed = true; }
      });
      if (savedCells.every(Boolean) && !save.blackBox.repaired.includes(module.id)) {
        save.blackBox.repaired.push(module.id);
        changed = true;
      }
    }
    if (changed) { dirty = true; persist(); }
    return changed;
  }
  function finalResearchComplete(snapshot = researchSnapshot()) {
    return save.blackBox.repaired.length === blackBoxModules.length &&
      route.sectors.length === sectors.length &&
      journey.planets.length === planets.length &&
      journey.scans.length === planets.length &&
      snapshot.completeNodes === planets.length &&
      snapshot.planetaryRelics === planets.length &&
      snapshot.activeSeen === atlasRoster.length &&
      snapshot.activeCaptured >= 8;
  }
  function openJournal() {
    refreshBlackBoxProgress();
    const logs = blackBoxModules.filter(module => save.blackBox.repaired.includes(module.id));
    const activeSeen = atlasRoster.filter(creature => save.seen.includes(creature.id)).length;
    const archivedSeen = legacySpecies.filter(creature => !activeCreatureIds.has(creature.id) && save.seen.includes(creature.id)).length;
    const progress = blackBoxModules.map(module => {
      const completed = save.blackBox.repaired.includes(module.id);
      const cells = save.blackBox.cells[module.id].filter(Boolean).length;
      return `${module.name}: ${cells}/9 celle · ${completed ? "decifrato" : `${save.blackBox.delivered[module.id]}/10 ${materialTypes[module.material].name} consegnati`}${save.blackBox.legacyRepaired.includes(module.id) ? " · vecchio log archiviato, non decifrato" : ""}`;
    });
    const final = finalResearchComplete()
      ? "\n\nMESSAGGIO FINALE · L'universo non custodiva una risposta: era soltanto materia che fingeva di avere uno scopo.\n«Bellissimo. Ho riparato una scatola per scoprire che non gliene fregava un cazzo.»" : "";
    openDialog("ARCHIVIO DI BORDO", "Diario di bordo",
      `L'universo è un backup entropico. La Scatola Nera conserva frammenti del passato.\n\n${progress.join("\n")}\n\nUniversi ${new Set(journey.systems.map(id => systemById.get(id).universe)).size}/2 · sistemi ${journey.systems.length}/${systems.length} · settori ${route.sectors.length}/${sectors.length} · pianeti ${journey.planets.length}/${planets.length} · corpi minori ${route.bodies.length}/${bodies.length}\nEchi ${journey.echoes.length}/${systems.length}: ${journey.echoes.map(id => systemById.get(id).name).join(", ") || "nessuno"}\nScansioni ${journey.scans.length}/${planets.length}: ${journey.scans.map(id => { const planet = planetById.get(id); return `${planet.name} (${planet.environment})`; }).join(", ") || "nessuna"}\nReliquie: ${allRelics.filter(item => save.relics.includes(item.id)).map(item => item.title).join(", ") || "nessuna"}\nCreature attive incontrate ${activeSeen}/${atlasRoster.length}${archivedSeen ? ` · ${archivedSeen} specie archiviate incontrate` : ""}: ${save.seen.filter(id => activeCreatureIds.has(id)).map(id => creatureById.get(id).name).join(", ") || "nessuna"}\nCatture ${save.creatures.length} totali (${save.creatures.filter(id => activeCreatureIds.has(id)).length} attive) · squadra ${save.team.length}/${MAX_TEAM} · capsule ${save.capsules}\n\nLOG DECIFRATI\n${logs.length ? logs.map(module => module.log).join("\n\n") : "Nessun log accessibile: le risorse grezze non bastano a ricostruire il contesto."}${final}`);
    pcActions.className = "pc-actions hub-actions"; pcActions.hidden = false;
    pcActions.replaceChildren(pcButton("← MENU START", "hub:menu"));
  }
  function planetStatus(planet) {
    if (!journey.planets.includes(planet.id)) return "inesplorato";
    return planetCompletion(planet.id).total === 1 ? "completato" : "parziale";
  }
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  const percentage = value => value >= 1 ? 100 : Math.floor(value * 100);
  function planetCompletion(id) {
    const planet = planetById.get(id);
    const exploration = new Set(journey.planetAreas[id] || []).size / 16;
    const capture = activeCreatureIds.has(planet.creature) ? (save.creatures.includes(planet.creature) ? 1 : 0) : null;
    const signs = id === "verdalia" ? planetSigns.length : 1;
    const read = (route.readSigns[id] || []).length;
    const extraRelics = id === "verdalia" ? relics : [];
    const completed = read + Number(journey.scans.includes(id)) +
      Number(journey.nodes[id] === 2 && save.relics.includes(`relic-core:${id}`)) +
      extraRelics.filter(relic => save.relics.includes(relic.id)).length;
    const activities = completed / (signs + 2 + extraRelics.length);
    return { exploration, capture, activities, total: mean([exploration, activities, ...(capture === null ? [] : [capture])]) };
  }
  function bodyCompletion(body) { return new Set(route.bodyAreas[body.id] || []).size / 16; }
  function sectorCompletion(sector) {
    return mean([new Set(route.sectorAreas[sector.id] || []).size / 16,
      ...planets.filter(planet => planet.sector === sector.id).map(planet => planetCompletion(planet.id).total),
      ...bodies.filter(body => body.sector === sector.id).map(bodyCompletion)]);
  }
  function systemCompletion(system) { return mean(sectors.filter(sector => sector.system === system.id).map(sectorCompletion)); }
  function universeCompletion(name) { return mean(systems.filter(system => system.universe === name).map(systemCompletion)); }
  function mapCompletion(kind, item) {
    if (kind === "planet") return planetCompletion(item.id).total;
    if (kind === "body") return bodyCompletion(item);
    if (kind === "sector") return sectorCompletion(item);
    if (kind === "system") return systemCompletion(item);
    return universeCompletion(item.name);
  }
  function mapDetails(kind, item) {
    if (kind === "planet") return planetCompletion(item.id);
    if (kind === "body") return { exploration: bodyCompletion(item), capture: null, activities: null };
    const members = kind === "sector" ? planets.filter(planet => planet.sector === item.id)
      : kind === "system" ? planets.filter(planet => planet.system === item.id)
      : planets.filter(planet => systemById.get(planet.system).universe === item.name);
    const details = members.map(planet => planetCompletion(planet.id));
    const captures = details.map(detail => detail.capture).filter(value => value !== null);
    const relevantSectors = kind === "sector" ? [item] : sectors.filter(sector =>
      kind === "system" ? sector.system === item.id : systemById.get(sector.system).universe === item.name);
    const relevantBodies = bodies.filter(body => relevantSectors.some(sector => sector.id === body.sector));
    return {
      exploration: mean([...relevantSectors.map(sector => new Set(route.sectorAreas[sector.id] || []).size / 16),
        ...details.map(detail => detail.exploration), ...relevantBodies.map(bodyCompletion)]),
      capture: captures.length ? mean(captures) : null,
      activities: mean(details.map(detail => detail.activities))
    };
  }
  function globalExploration() {
    return mean([...sectors.map(sector => new Set(route.sectorAreas[sector.id] || []).size / 16),
      ...planets.map(planet => planetCompletion(planet.id).exploration), ...bodies.map(bodyCompletion)]);
  }
  function bodyStatus(body) {
    if (!route.bodies.includes(body.id)) return "inesplorato";
    return bodyCompletion(body) === 1 ? "completato" : "parziale";
  }
  function sectorStatus(sector) {
    if (!route.sectors.includes(sector.id)) return "inesplorato";
    return sectorCompletion(sector) === 1 ? "completato" : "parziale";
  }
  function openMap() {
    mapPath = { universe: null, system: null, sector: null, selected: null, focus: 0, focusId: null };
    openDialog("RETE DI SCOPERTA", "Mappa generale", "");
    dialog.classList.add("map-mode");
    document.getElementById("dialog-text").hidden = true;
    mapView.hidden = false;
    renderMap();
  }
  function mapStatus(kind, item) {
    if (kind === "universe") {
      const members = systems.filter(system => system.universe === item.name);
      const statuses = members.map(system => mapStatus("system", system));
      return statuses.every(status => status === "completato") ? "completato" :
        statuses.some(status => status !== "inesplorato") ? "parziale" : "inesplorato";
    }
    if (kind === "system") {
      const members = sectors.filter(sector => sector.system === item.id);
      const statuses = members.map(sectorStatus);
      return statuses.every(status => status === "completato") ? "completato" :
        statuses.some(status => status !== "inesplorato") ? "parziale" : "inesplorato";
    }
    if (kind === "sector") return sectorStatus(item);
    if (kind === "planet") return planetStatus(item);
    return bodyStatus(item);
  }
  function discoveredSector(kind, item) {
    const candidates = kind === "sector" ? [item]
      : kind === "system" ? sectors.filter(sector => sector.system === item.id)
      : kind === "universe" ? sectors.filter(sector => systemById.get(sector.system).universe === item.name)
      : [];
    return candidates.find(sector => sector.id === route.sector && sectorStatus(sector) !== "inesplorato") ||
      candidates.find(sector => sectorStatus(sector) !== "inesplorato") || null;
  }
  function mapDestination(kind, item, status = mapStatus(kind, item)) {
    const leaf = kind === "planet" || kind === "body";
    const sector = leaf ? sectorById.get(item.sector) : kind === "sector" ? item : discoveredSector(kind, item);
    return {
      id: item.id, kind, label: item.name, status,
      sector: sector?.id || null,
      x: leaf ? item.x : sectorTerminal.x,
      y: leaf ? item.y : sectorTerminal.y,
      destinationKind: leaf ? kind : "sector"
    };
  }
  function mapRouteActive(kind, item) {
    const sector = route.waypoint && sectorById.get(route.waypoint.sector);
    if (!sector) return false;
    if (kind === "universe") return systemById.get(sector.system).universe === item.name;
    if (kind === "system") return sector.system === item.id;
    if (kind === "sector") return sector.id === item.id;
    return item.sector === sector.id && route.waypoint.label === item.name;
  }
  function mapNode(kind, item, action, status, index) {
    const button = pcButton("", action);
    const routeActive = mapRouteActive(kind, item);
    button.className = `map-node status-${status}${index === mapPath.focus ? " is-selected" : ""}${routeActive ? " is-route-active" : ""}`;
    button.dataset.mapId = item.id;
    button.dataset.mapIndex = String(index);
    button.setAttribute("aria-label", `${kind} ${item.name}, ${status}${routeActive ? ", rotta attiva" : ""}${status === "inesplorato" ? ", viaggio bloccato" : ""}`);
    button.append(pcElement("strong", "map-node-name", item.name),
      pcElement("span", "map-node-state", status === "inesplorato" ? "INESPLORATO" : status.toUpperCase()));
    button.append(pcElement("span", "map-node-percent", `${percentage(mapCompletion(kind, item))}%${mapCompletion(kind, item) === 1 ? " ✓" : ""}`));
    if (kind === "planet") button.append(pcElement("small", "map-node-meta", item.environment));
    if (kind === "body") button.append(pcElement("small", "map-node-meta", item.type));
    return button;
  }
  function moveMapFocus(direction) {
    const available = mapNodeButtons.map((button, index) => button.disabled ? -1 : index).filter(index => index >= 0);
    if (!available.length) return;
    const current = available.indexOf(mapPath.focus);
    const next = current < 0 ? 0 : (current + direction + available.length) % available.length;
    mapPath.focus = available[next];
    mapNodeButtons.forEach((button, index) => {
      button.classList.remove("is-selected");
      if (index === mapPath.focus) button.classList.add("is-selected");
    });
  }
  function activateMapFocus() {
    const button = mapNodeButtons[mapPath.focus];
    if (button && !button.disabled) button.click();
  }
  function selectMapNode(kind, item) {
    const status = mapStatus(kind, item);
    if (status === "inesplorato") flashCompact(`INESPLORATO · ${item.name}: puoi consultare i dati, non viaggiare.`);
    mapPath.selected = mapDestination(kind, item, status);
    mapPath.focusId = item.id;
    if (kind === "universe") {
      mapPath.universe = item.name; mapPath.system = null; mapPath.sector = null;
    } else if (kind === "system") {
      mapPath.system = item.id; mapPath.sector = null;
    } else if (kind === "sector") mapPath.sector = item.id;
    renderMap();
  }
  function mapGoBack() {
    if (mapPath.sector) {
      mapPath.focusId = mapPath.sector;
      mapPath.sector = null; mapPath.selected = null;
    } else if (mapPath.system) {
      mapPath.focusId = mapPath.system;
      mapPath.system = null; mapPath.selected = null;
    } else if (mapPath.universe) {
      mapPath.focusId = mapPath.universe;
      mapPath.universe = null; mapPath.selected = null;
    } else {
      openHub(); return;
    }
    renderMap();
  }
  function renderMap() {
    const mapItems = [];
    let heading;
    if (mapPath.sector) {
      heading = sectorById.get(mapPath.sector).name;
      for (const item of planets.filter(entry => entry.sector === mapPath.sector)) {
        mapItems.push({ kind: "planet", item, action: `map:select:planet:${item.id}`, status: planetStatus(item) });
      }
      for (const item of bodies.filter(entry => entry.sector === mapPath.sector)) {
        mapItems.push({ kind: "body", item, action: `map:select:body:${item.id}`, status: bodyStatus(item) });
      }
    } else if (mapPath.system) {
      heading = systemById.get(mapPath.system).name;
      for (const item of sectors.filter(entry => entry.system === mapPath.system)) {
        mapItems.push({ kind: "sector", item, action: `map:sector:${item.id}`, status: sectorStatus(item) });
      }
    } else if (mapPath.universe) {
      heading = `UNIVERSO ${mapPath.universe.toUpperCase()}`;
      for (const item of systems.filter(entry => entry.universe === mapPath.universe)) {
        mapItems.push({ kind: "system", item, action: `map:system:${item.id}`, status: mapStatus("system", item) });
      }
    } else {
      heading = "SCEGLI UN UNIVERSO";
      for (const name of ["Origine", "Specchio"]) {
        const item = { id: name, name };
        mapItems.push({ kind: "universe", item, action: `map:universe:${name}`, status: mapStatus("universe", item) });
      }
    }
    mapPath.focus = Math.max(0, mapItems.findIndex(entry => entry.item.id === mapPath.focusId));
    const network = pcElement("div", "map-network");
    mapNodeButtons = mapItems.map((entry, index) => mapNode(entry.kind, entry.item, entry.action, entry.status, index));
    network.append(...mapNodeButtons);
    const title = pcElement("h3", "map-level-title", heading);
    const path = ["UNIVERSI", mapPath.universe, mapPath.system && systemById.get(mapPath.system).name,
      mapPath.sector && sectorById.get(mapPath.sector).name].filter(Boolean).join(" / ");
    const crumbs = pcElement("div", "map-breadcrumbs", path);
    const description = pcElement("p", "map-description", "Cerchi gialli: esplorati o parziali. Cerchi scuri: inesplorati; puoi consultarli, non usarli per viaggiare. Frecce selezionano, A apre, B torna indietro.");
    const total = mean(["Origine", "Specchio"].map(universeCompletion));
    const summary = pcElement("div", "map-summary", `TOTALE ${percentage(total)}% · ESPLORAZIONE ${percentage(globalExploration())}%\n${["Origine", "Specchio"].map(name => {
      const members = planets.filter(planet => systemById.get(planet.system).universe === name);
      return `${name} ${percentage(universeCompletion(name))}% · pianeti ${members.filter(planet => planetCompletion(planet.id).total === 1).length}/${members.length}`;
    }).join(" | ")}`);
    const children = [crumbs, summary, title, network, description];
    if (mapPath.selected) {
      const target = mapPath.selected;
      const targetSector = target.sector && sectorById.get(target.sector);
      children.push(pcElement("p", "map-selection", `${target.label} · ${target.status} · ${targetSector ? targetSector.name : "nessuna rotta scoperta"}`));
      const selectedItem = target.kind === "universe" ? { name: target.id } :
        target.kind === "system" ? systemById.get(target.id) : target.kind === "sector" ? sectorById.get(target.id) :
        target.kind === "planet" ? planetById.get(target.id) : bodyById.get(target.id);
      const detail = mapDetails(target.kind, selectedItem);
      children.push(pcElement("p", "map-selection", `ESP. ${percentage(detail.exploration)}% · CATTURA ${detail.capture === null ? "N/A" : `${percentage(detail.capture)}%`} · ATTIVITÀ ${detail.activities === null ? "N/A" : `${percentage(detail.activities)}%`}`));
      children.push(pcButton(`IMPOSTA ROTTA · ${target.label}`, "map:waypoint", target.status === "inesplorato" || !targetSector));
      children.push(pcButton(`${activeBonuses().jumpSpeed ? "SALTO RAPIDO · " : ""}VIAGGIA ORA · ${target.label}`, "map:travel", target.status === "inesplorato" || !targetSector));
    }
    children.push(pcButton("B · INDIETRO", "map:back"));
    mapView.replaceChildren(...children);
    pcActions.hidden = true;
  }
  function travelToMapTarget(target) {
    if (!target || target.status === "inesplorato") {
      flashCompact(`INESPLORATO · ${target?.label || "destinazione"}: viaggio bloccato.`);
      return;
    }
    const sector = target.sector && sectorById.get(target.sector);
    if (!sector || sectorStatus(sector) === "inesplorato") {
      flashCompact(`ROTTA NON DISPONIBILE · ${target.label} non ha un settore scoperto.`);
      return;
    }
    journey.system = sector.system;
    route.sector = sector.id;
    if (!journey.systems.includes(sector.system)) journey.systems.push(sector.system);
    if (!route.sectors.includes(sector.id)) route.sectors.push(sector.id);
    if (target.destinationKind === "planet") {
      journey.planet = target.id;
      save.world = "planet";
      journey.returnPosition = { x: sectorTerminal.x, y: sectorTerminal.y + 120 };
      save.player = { x: 950, y: 1190 };
    } else if (target.destinationKind === "body") {
      route.body = target.id;
      save.world = "body";
      journey.returnPosition = { x: sectorTerminal.x, y: sectorTerminal.y + 120 };
      save.player = { x: 950, y: 1190 };
    } else {
      save.world = "space";
      save.player = { x: sectorTerminal.x, y: sectorTerminal.y + 100 };
    }
    save.heading = { x: 0, y: -1 };
    route.waypoint = null;
    bullets = []; particles = []; resetJoystick(); bindAreas();
    canvas.style.setProperty("--jump-duration", `${Math.max(.15, .6 * (1 - activeBonuses().jumpSpeed))}s`);
    closeDialog();
    canvas.classList.remove("sector-transition"); void canvas.offsetWidth; canvas.classList.add("sector-transition");
    dirty = true; discover(); updateHud(); persist(); sound(220);
    flashCompact(`${areaName()} · ${areaSurveySummary()}`);
  }
  function openSettings() {
    openDialog("SISTEMA", "Impostazioni", "");
    pcActions.className = "pc-actions settings-actions"; pcActions.hidden = false;
    const toggle = pcButton(`SFX · ${save.settings.sfx ? "ATTIVO" : "DISATTIVO"}`, "settings:sfx");
    const musicToggle = pcButton(`MUSICA · ${save.settings.music ? "ATTIVA" : "DISATTIVA"}`, "settings:music");
    const label = pcElement("label", "settings-volume", `VOLUME · ${Math.round(save.settings.volume * 100)}%`);
    const slider = document.createElement("input"); slider.type = "range"; slider.min = "0"; slider.max = "100"; slider.value = String(Math.round(save.settings.volume * 100));
    slider.setAttribute("aria-label", "Volume musica ed effetti sonori");
    slider.addEventListener("input", () => {
      save.settings.volume = Number(slider.value) / 100; label.firstChild.textContent = `VOLUME · ${slider.value}%`;
      music.setVolume(save.settings.volume); dirty = true; persist();
    });
    label.append(slider);
    const info = pcElement("p", "settings-info", `${!audioFailed && (window.AudioContext || window.webkitAudioContext) ? "Musica ed effetti sonori sintetici." : "Audio non disponibile su questo dispositivo."} · Dati persistenti v2${save.blackBox.legacyRepaired.length ? " · progressione precedente archiviata" : ""}.`);
    const resetInfo = pcElement("p", "settings-info reset-warning", resetPending ? "Seconda conferma: il salvataggio locale verrà eliminato definitivamente." : "Una nuova partita cancella esplorazione, squadra e progressione salvate.");
    const resetActions = resetPending
      ? [pcButton("CONFERMA · CANCELLA E RIPARTI", "settings:reset:confirm"), pcButton("ANNULLA", "settings:reset:cancel")]
      : [pcButton("RESET SALVATAGGIO / NUOVA PARTITA", "settings:reset:begin")];
    pcActions.replaceChildren(toggle, musicToggle, label, info, resetInfo, ...resetActions, pcButton("← MENU START", "hub:menu"));
  }
  function pcElement(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function closeModule() {
    const wasOpen = selectedModule !== null;
    selectedModule = null;
    moduleBackdrop.hidden = true;
    if (wasOpen) { workstationIndex = 0; setWorkstationButtons(pcActions); }
  }
  function setWorkstationButtons(container) {
    const collect = node => [node, ...Array.from(node.children || []).flatMap(collect)];
    workstationButtons = collect(container).filter(node => node.dataset?.pcAction && !node.disabled);
    workstationIndex = Math.min(workstationIndex, Math.max(0, workstationButtons.length - 1));
    workstationButtons.forEach((button, index) => {
      if (index === workstationIndex) button.classList.add("workstation-focus");
      button.addEventListener("focus", () => { workstationIndex = index; });
    });
  }
  function moveWorkstationFocus(direction) {
    if (!workstationButtons.length) return;
    workstationButtons[workstationIndex]?.classList.remove("workstation-focus");
    workstationIndex = (workstationIndex + direction + workstationButtons.length) % workstationButtons.length;
    let button = workstationButtons[workstationIndex];
    const action = button.dataset.pcAction;
    if (!selectedModule && action.startsWith("cache:") && selectedMaterial !== action.slice(6)) {
      button.click();
      workstationButtons[workstationIndex]?.classList.remove("workstation-focus");
      workstationIndex = workstationButtons.findIndex(entry => entry.dataset.pcAction === action);
      button = workstationButtons[workstationIndex];
    }
    button.classList.add("workstation-focus");
    button.focus?.();
  }
  function researchDiagram(module) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "research-plate-art");
    svg.setAttribute("viewBox", "0 0 300 150");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `Diagramma cifrato: ${module.name}`);
    const add = (tag, attributes) => {
      const shape = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
      svg.append(shape);
    };
    add("rect", { x: 8, y: 8, width: 284, height: 134, rx: 5, fill: "#071015", stroke: "#74b4a8", "stroke-width": 2 });
    if (module.diagram === "stasis") {
      add("path", { d: "M45 75h55l18-38 28 76 25-53 20 15h64", fill: "none", stroke: "#8cebd3", "stroke-width": 4 });
      add("circle", { cx: 145, cy: 75, r: 42, fill: "none", stroke: "#d8ca86", "stroke-width": 2 });
    } else if (module.diagram === "telemetry") {
      add("path", { d: "M38 115 79 90 104 102 137 42 167 78 196 59 258 35", fill: "none", stroke: "#e5aa84", "stroke-width": 4 });
      add("path", { d: "M38 35v80h220", fill: "none", stroke: "#81b4ae", "stroke-width": 2 });
      for (const [cx, cy] of [[79,90],[137,42],[196,59],[258,35]]) add("circle", { cx, cy, r: 5, fill: "#f4d184" });
    } else if (module.diagram === "optics") {
      add("path", { d: "M60 112 150 25l90 87-89 16z M60 112l89 16 1-103 M150 25l1 103 89-16", fill: "none", stroke: "#a7e8ee", "stroke-width": 3 });
      add("circle", { cx: 150, cy: 80, r: 24, fill: "none", stroke: "#d5a5ed", "stroke-width": 3 });
    } else {
      for (const [cx, cy] of [[68,48],[148,30],[228,52],[92,110],[190,108]]) add("circle", { cx, cy, r: 10, fill: "#d6c989", stroke: "#a1eee0", "stroke-width": 2 });
      for (const d of ["M68 48 148 30 228 52 190 108 92 110z","M68 48 190 108","M148 30 92 110"]) add("path", { d, fill: "none", stroke: "#81c8be", "stroke-width": 2 });
    }
    return svg;
  }
  function researchGrid(module, cells) {
    const grid = pcElement("div", `research-grid${cells.every(Boolean) ? " is-clear" : " is-noisy"}`);
    grid.append(researchDiagram(module));
    cells.forEach((revealed, index) => {
      const cell = pcElement("span", `research-cell${revealed ? " is-revealed" : ""}`);
      cell.setAttribute("aria-label", `Cella ${index + 1}: ${revealed ? "decifrata" : "rumore"}`);
      grid.append(cell);
    });
    return grid;
  }
  function renderModule() {
    refreshBlackBoxProgress();
    const repaired = save.blackBox.repaired;
    const module = blackBoxModules.find(entry => entry.id === selectedModule);
    const content = [];
    if (!module) {
      document.getElementById("module-title").textContent = "Scatola Nera";
      content.push(pcElement("p", "module-copy", `RICERCA · ${repaired.length}/${blackBoxModules.length} MODULI`));
      for (const entry of blackBoxModules) {
        const cells = save.blackBox.cells[entry.id].filter(Boolean).length;
        content.push(pcElement("p", "module-copy", `${entry.name} · ${cells}/9 settori informativi${save.blackBox.legacyRepaired.includes(entry.id) ? " · vecchio completamento archiviato, non decifrato" : ""}`));
      }
      const logs = blackBoxModules.filter(entry => repaired.includes(entry.id));
      content.push(pcElement("h4", "", "LOG SBLOCCATI"));
      if (!logs.length) content.push(pcElement("p", "module-copy", "NESSUN LOG DECIFRATO"));
      for (const entry of logs) content.push(pcElement("p", "module-log", entry.log));
      if (finalResearchComplete()) {
        content.push(pcElement("h4", "", "MESSAGGIO FINALE"));
        content.push(pcElement("p", "module-log", "L'universo non custodiva una risposta: era soltanto materia che fingeva di avere uno scopo.\n\n«Bellissimo. Ho riparato una scatola per scoprire che non gliene fregava un cazzo.»"));
      } else {
        const snapshot = researchSnapshot();
        content.push(pcElement("h4", "", "RICERCA COSMOLOGICA"));
        content.push(pcElement("p", "module-copy", `SET ${route.sectors.length}/${sectors.length} · PIANETI ${journey.planets.length}/${planets.length} · SCAN ${journey.scans.length}/${planets.length} · NODI ${snapshot.completeNodes}/${planets.length} · REPERTI ${snapshot.planetaryRelics}/${planets.length} · ATLANTE ${snapshot.activeSeen}/${atlasRoster.length} · CATTURE ${snapshot.activeCaptured}/8`));
      }
    } else {
      const material = materialTypes[module.material];
      const complete = repaired.includes(module.id);
      const cells = save.blackBox.cells[module.id];
      const delivered = save.blackBox.delivered[module.id];
      document.getElementById("module-title").textContent = module.name;
      content.push(pcElement("p", "module-category", material.category));
      content.push(pcElement("p", "module-copy", `${material.name} · ${material.rarity} · disponibili ${save.materials[module.material]} · consegnati al modulo: ${delivered}/10 · celle ${cells.filter(Boolean).length}/9`));
      const meter = pcElement("div", "module-meter");
      meter.setAttribute("role", "progressbar"); meter.setAttribute("aria-label", `Ricerca ${module.name}`);
      meter.setAttribute("aria-valuemin", "0"); meter.setAttribute("aria-valuemax", "9"); meter.setAttribute("aria-valuenow", String(cells.filter(Boolean).length));
      const fill = pcElement("span", "module-meter-fill"); fill.style.width = `${cells.filter(Boolean).length / 9 * 100}%`; meter.append(fill); content.push(meter);
      content.push(researchGrid(module, cells));
      const nextTotal = [2, 4, 6, 10].find(total => total > delivered);
      const nextAmount = nextTotal === undefined ? 0 : nextTotal - delivered;
      content.push(pcButton(complete ? "9/9 · MODULO DECIFRATO" : `CONSEGNA ${nextAmount} · ${material.name.toUpperCase()}`, `deliver:${module.id}`, complete || nextAmount === 0 || save.materials[module.material] < nextAmount));
      const snapshot = researchSnapshot();
      const scanProgress = Object.entries(module.scan).map(([environment, count]) => `${snapshot.scannedEnvironments.filter(item => item === environment).length}/${count} ${environment}`).join(" · ");
      content.push(pcElement("p", "module-copy", `Componenti: scansioni ${scanProgress} · estrazioni ${snapshot.completeNodes}/${module.nodes} · reliquie ${snapshot.planetaryRelics}/${module.relics} · Atlante ${snapshot.activeSeen}/${module.seen} · catture ${snapshot.activeCaptured}/${module.captures}.`));
      content.push(pcElement("h4", "", "LOG DEL MODULO"));
      content.push(pcElement("p", "module-log", complete ? module.log : "LOG SIGILLATO · COMPLETA LE 9 CELLE"));
      content.push(pcButton("CORE BUS · POTENZIAMENTI", "section:upgrades"));
    }
    moduleContent.replaceChildren(...content);
    moduleBackdrop.hidden = false;
    workstationIndex = 0; setWorkstationButtons(moduleContent);
  }
  function availableUpgradeCount() {
    return upgradeBranches.filter(branch => nextUpgradeState(branch) === "available").length;
  }
  function availableInjectionCount() {
    return blackBoxModules.filter(module => {
      const delivered = save.blackBox.delivered[module.id];
      const next = [2, 4, 6, 10].find(total => total > delivered);
      return next !== undefined && save.materials[module.material] >= next - delivered;
    }).length;
  }
  function pcTab(icon, label, section, badge = 0, action = `section:${section}`) {
    const button = pcButton("", action);
    button.className = `pc-action pc-tab${pcSection === section ? " is-current" : ""}`;
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-current", pcSection === section ? "page" : "false");
    button.append(pcElement("span", "pc-tab-icon", icon), pcElement("span", "pc-tab-label", label));
    if (badge > 0) button.append(pcElement("b", "pc-tab-badge", String(badge)));
    return button;
  }
  function renderUpgradeCard(branch) {
    const level = save.upgradeLevels[branch.id], nextState = nextUpgradeState(branch);
    const state = nextState === "max" ? "max" : nextState === "available" ? "available" : level ? "active" : "locked";
    const button = pcButton("", `upgrade:select:${branch.id}`);
    button.className = `pc-action upgrade-card state-${state}${selectedUpgrade === branch.id ? " is-selected" : ""}`;
    button.append(pcElement("span", "upgrade-card-icon", state === "locked" ? "🔒" : branch.icon),
      pcElement("strong", "upgrade-card-name", branch.name),
      pcElement("span", "upgrade-card-rank", `${level}/${branch.levels.length} · ${state === "max" ? "MAX" : state === "available" ? "DISPONIBILE" : level ? "ATTIVO" : "BLOCCATO"}`));
    const ticks = pcElement("span", "upgrade-ticks");
    branch.levels.forEach((_, index) => ticks.append(pcElement("i", index < level ? "is-filled" : "")));
    button.append(ticks,     pcElement("small", "upgrade-card-cost", state === "max" ? "COMPLETO" : nextState === "locked" ? "PREREQUISITO / COSTO" : upgradeCostLabel(branch.levels[level].cost)));
    return button;
  }
  function renderUpgradeInspector(branch) {
    const level = save.upgradeLevels[branch.id], next = branch.levels[level];
    const status = nextUpgradeState(branch), panel = pcElement("section", "upgrade-inspector");
    panel.append(pcElement("div", "upgrade-artwork", branch.icon),
      pcElement("div", "upgrade-inspector-copy", `${branch.name} · LIVELLO ${level}/${branch.levels.length}`),
      pcElement("p", "upgrade-description", branch.description));
    if (!next) {
      panel.append(pcElement("p", "upgrade-effect", "DELTA · RAMO AL MASSIMO"));
    } else {
      panel.append(pcElement("p", "upgrade-effect", `PROSSIMO · ${next.effect}`),
        pcElement("p", "upgrade-cost", `COSTO · ${upgradeCostLabel(next.cost)}`));
      const missing = missingUpgradeModules(next);
      if (missing.length) panel.append(pcElement("small", "upgrade-prerequisite", `PREREQUISITO · SCATOLA NERA ${missing.length} NODI`));
      panel.append(pcButton(status === "available" ? "A · POTENZIA" : "BLOCCATO · REQUISITI / COSTO", `upgrade:install:${branch.id}`, status !== "available"));
    }
    return panel;
  }
  function renderUpgradeView() {
    const view = pcElement("div", "pc-section-view upgrades-view");
    const levelCount = Object.values(save.upgradeLevels).reduce((sum, level) => sum + level, 0);
    const maxCount = upgradeBranches.reduce((sum, branch) => sum + branch.levels.length, 0);
    view.append(pcElement("div", "upgrade-summary", `RAMI ${upgradeBranches.length}/10 · LIVELLI ${levelCount}/${maxCount} · COMPONENTI ${save.parts}`));
    const categoryTabs = pcElement("div", "upgrade-category-tabs");
    for (const branch of upgradeBranches) {
      const level = save.upgradeLevels[branch.id];
      const tab = pcButton("", `upgrade:select:${branch.id}`);
      tab.className = `upgrade-category-tab${selectedUpgrade === branch.id ? " is-selected" : ""}`;
      tab.append(pcElement("span", "", branch.icon), pcElement("small", "", branch.name.toUpperCase()), pcElement("b", "upgrade-category-count", `${level}/${branch.levels.length}`));
      categoryTabs.append(tab);
    }
    view.append(categoryTabs);
    const filters = pcElement("div", "upgrade-filters");
    const hideMaxed = pcButton(`${upgradeFilters.hideMaxed ? "✓ " : ""}NASCONDI MAXATI`, "upgrade:filter:maxed");
    const unlockableOnly = pcButton(`${upgradeFilters.unlockableOnly ? "✓ " : ""}SOLO SBLOCCABILI`, "upgrade:filter:available");
    hideMaxed.classList.toggle?.("is-filter-active", upgradeFilters.hideMaxed);
    unlockableOnly.classList.toggle?.("is-filter-active", upgradeFilters.unlockableOnly);
    filters.append(hideMaxed, unlockableOnly); view.append(filters);
    const selected = upgradeBranches.find(branch => branch.id === selectedUpgrade) || upgradeBranches[0];
    const visible = upgradeBranches.filter(branch =>
      (!upgradeFilters.hideMaxed || save.upgradeLevels[branch.id] < branch.levels.length) &&
      (!upgradeFilters.unlockableOnly || nextUpgradeState(branch) === "available"));
    const grid = pcElement("div", "upgrade-grid");
    grid.append(...visible.map(renderUpgradeCard));
    if (!visible.length) grid.append(pcElement("p", "upgrade-empty", "NESSUN RAMO DISPONIBILE"));
    const layout = pcElement("div", "upgrades-layout");
    const gridWrap = pcElement("div", "upgrade-grid-wrap");
    gridWrap.append(pcElement("h3", "upgrade-grid-heading", `CORE BUS · ${visible.length}/${upgradeBranches.length}`), grid);
    layout.append(renderUpgradeInspector(selected), gridWrap);
    view.append(layout);
    return view;
  }
  function renderKernelTree() {
    const view = pcElement("div", "pc-section-view kernel-view");
    view.append(pcElement("div", "upgrade-summary", `SCATOLA NERA · ${save.blackBox.repaired.length}/4 MODULI · KERNEL ${save.upgradeLevels.kernel}/${upgradeBranch("kernel").levels.length}`));
    if (selectedKernelNode) {
      const callout = pcElement("section", "kernel-callout");
      const [kind, value] = selectedKernelNode.split(":");
      if (kind === "module") {
        const module = blackBoxModules.find(entry => entry.id === value);
        const cells = save.blackBox.cells[module.id].filter(Boolean).length;
        callout.append(pcElement("strong", "", module.name),
          pcElement("p", "", `${save.blackBox.delivered[module.id]}/10 COMPONENTI · ${cells}/9 DATI · ${save.blackBox.repaired.includes(module.id) ? "ATTIVO" : "RICHIEDE RICERCA"}`),
          pcButton("A · ISPEZIONA NODO", `module:${module.id}`));
      } else {
        const rank = Number(value), branch = upgradeBranch("kernel"), level = branch.levels[rank - 1];
        const unlocked = save.upgradeLevels.kernel >= rank;
        const available = rank === save.upgradeLevels.kernel + 1 && canInstallUpgrade(branch);
        const missing = missingUpgradeModules(level);
        callout.append(pcElement("strong", "", `◇ KERNEL · MILESTONE ${String(rank).padStart(2, "0")}`),
          pcElement("p", "", `${level.effect} · ${unlocked ? "ATTIVO" : available ? "DISPONIBILE" : "BLOCCATO"}`),
          pcElement("small", "", `COSTO · ${upgradeCostLabel(level.cost)}${missing.length ? ` · SCATOLA NERA ${missing.length} NODI` : ""}`),
          pcButton(unlocked ? "MILESTONE ATTIVO" : available ? "A · SBLOCCA" : "PREREQUISITO NON RAGGIUNTO",
            "upgrade:install:kernel", unlocked || !available));
      }
      callout.append(pcButton("B · CHIUDI DETTAGLIO", "kernel:clear"));
      view.append(callout);
    }
    const columns = pcElement("div", "kernel-columns");
    const symbols = ["○", "◯", "◉", "◎"];
    blackBoxModules.forEach((module, index) => {
      const delivered = save.blackBox.delivered[module.id], cells = save.blackBox.cells[module.id].filter(Boolean).length;
      const repaired = save.blackBox.repaired.includes(module.id);
      const rootState = repaired ? "active" : delivered || cells ? "available" : "locked";
      const column = pcElement("div", `kernel-column${repaired ? " is-repaired" : ""}`);
      const base = pcButton("", `kernel:module:${module.id}`);
      base.className = `kernel-node kernel-base state-${rootState}`;
      base.append(pcElement("span", "kernel-node-shape", symbols[index]),
        pcElement("strong", "", module.name), pcElement("small", "", `${cells}/9 · ${delivered}/10`),
        pcElement("i", "kernel-node-state", repaired ? "ATTIVO" : "BASE"));
      column.append(base, pcElement("span", `kernel-connector${repaired ? " is-lit" : ""}`));
      const rank = index + 1, kernel = upgradeBranch("kernel"), active = save.upgradeLevels.kernel >= rank;
      const available = rank === save.upgradeLevels.kernel + 1 && canInstallUpgrade(kernel);
      const milestone = pcButton("", `kernel:milestone:${rank}`);
      milestone.className = `kernel-node kernel-milestone ${active ? "state-active" : available ? "state-available" : "state-locked"}`;
      milestone.append(pcElement("span", "kernel-node-shape", "◇"),
        pcElement("strong", "", `KERNEL ${["I", "II", "III", "IV"][index]}`),
        pcElement("small", "", `${Math.min(save.upgradeLevels.kernel, rank)}/${rank}`),
        pcElement("i", "kernel-node-state", active ? "ATTIVO" : available ? "DISPONIBILE" : "BLOCCATO"));
      column.append(milestone);
      columns.append(column);
    });
    view.append(columns, pcButton("SCATOLA NERA · LOG / RICERCA", "core"),
      pcElement("p", "kernel-hint", "Cerchio · modulo base   ◇ · milestone   A · seleziona/sblocca   B · dettaglio/indietro"));
    return view;
  }
  function renderMaterialsView() {
    const view = pcElement("div", "pc-section-view");
    const sources = {
      polymer: "Verdalia · Talassa · nodi · COMUNE",
      metal: "Spazio · Ferrox · relitti · COMUNE",
      crystal: "Lunarga · Vetria · nodi · RARO",
      isotope: "Sidera · Umbra · nodi · RARO"
    };
    const caches = pcElement("div", "resource-caches");
    const icons = { polymer: "◉", metal: "⬡", crystal: "◇", isotope: "✦" };
    for (const [id, material] of Object.entries(materialTypes)) {
      const button = pcButton("", `cache:${id}`);
      button.className = `resource-cache${selectedMaterial === id ? " is-selected" : ""}`;
      button.append(pcElement("strong", "", `${icons[id]} ${material.category} · ${save.materials[id]}`),
        pcElement("small", "", sources[id]));
      caches.append(button);
    }
    view.append(pcElement("div", "upgrade-summary", `SCATOLE · COMPONENTI ${save.parts} · PATCH ${save.patches}`), caches);
    if (selectedMaterial === "capsule") {
      const inspector = pcElement("div", "material-inspector");
      inspector.append(pcElement("strong", "", `⬡ CAPSULA · ${save.capsules}/${maxCapsules()} · FABBRICATA`),
        pcElement("span", "", "Cos'è: contenitore di stasi portatile."),
        pcElement("span", "", "Uso: cattura in combattimento."),
        pcButton(`FABBRICA · ${upgradeCostLabel(capsuleCost())}`, "craft:capsule", save.capsules >= maxCapsules() || !canAfford(capsuleCost())));
      view.append(inspector);
    } else if (selectedMaterial) {
      const material = materialTypes[selectedMaterial];
      const module = blackBoxModules.find(entry => entry.material === selectedMaterial);
      const delivered = save.blackBox.delivered[module.id];
      const next = [2, 4, 6, 10].find(total => total > delivered);
      const amount = next === undefined ? 0 : next - delivered;
      const inspector = pcElement("div", "material-inspector");
      inspector.append(pcElement("strong", "", `${icons[selectedMaterial]} ${material.name} · ${material.category} · ${save.materials[selectedMaterial]} · ${material.rarity.toUpperCase()}`),
        pcElement("span", "", `Cos'è: ${material.lore}.`),
        pcElement("span", "", `Uso: ${module.name}${["polymer", "metal"].includes(selectedMaterial) ? " / Fabbrica capsule" : ""}.`),
        pcButton(`${module.name} · ${10 - delivered} RESTANTI · INIETTA ${amount}`, `slot:${module.id}`, !amount || save.materials[selectedMaterial] < amount),
        ...(["polymer", "metal"].includes(selectedMaterial) ? [pcButton(`FABBRICA · ${upgradeCostLabel(capsuleCost())} · ${save.capsules}`, "craft:capsule", save.capsules >= maxCapsules() || !canAfford(capsuleCost()))] : []));
      view.append(inspector);
    }
    return view;
  }
  function renderFactoryView() {
    const view = pcElement("div", "pc-section-view factory-view");
    const bonus = activeBonuses(), capCost = capsuleCost(), repairCost = patchCost();
    view.append(pcElement("div", "upgrade-summary", `SCORTE · CAPSULE ${save.capsules}/${maxCapsules()} · PATCH ${save.patches} · COMPONENTI ${save.parts}`));
    const capsules = pcElement("article", "factory-card");
    capsules.append(pcElement("div", "factory-art", "⬢"),
      pcElement("strong", "", "FABBRICA CAPSULE"),
      pcElement("small", "", `Costo · ${upgradeCostLabel(capCost)} · resa ×${1 + bonus.capsuleYield}`),
      pcButton("A · CREA CAPSULA", "craft:capsule", save.capsules >= maxCapsules() || !canAfford(capCost)));
    const patch = pcElement("article", "factory-card");
    patch.append(pcElement("div", "factory-art", "✚"),
      pcElement("strong", "", "PATCH TATTICA"),
      pcElement("small", "", `Cura base 25% · slot Stiva ${bonus.tacticalSlots} · costo ${upgradeCostLabel(repairCost)}`),
      pcButton("A · CREA PATCH", "craft:patch", !canAfford(repairCost)));
    view.append(capsules, patch);
    return view;
  }
  function renderTeamView() {
    const view = pcElement("div", "pc-section-view team-view");
    view.append(pcElement("p", "pc-team-heading", `SQUADRA ${save.team.length}/${MAX_TEAM} · HANGAR ${save.creatures.filter(id => !save.team.includes(id)).length}`),
      pcElement("p", "companion-profile", `${nyxie.role} · HP ${effectiveBattleHp(nyxie)} · cattura — · ${nyxie.move} / ${nyxie.secondary} · ${nyxie.weakness}`),
      pcButton(`SLOT 1 · NYXIE · ${nyxie.bonusText}`, `team:${NYXIE_ID}`, true));
    for (const id of save.creatures) {
      if (id === NYXIE_ID) continue;
      const active = save.team.includes(id), creature = creatureById.get(id);
      view.append(pcButton(`${active ? "SPOSTA IN HANGAR" : "SCHIERA"} · ${creature.name} · ${creature.bonusText}`,
        `team:${id}`, !!battle || (!active && save.team.length >= MAX_TEAM)));
    }
    if (battle) view.append(pcElement("p", "pc-team-heading", "Squadra bloccata durante lo scontro."));
    return view;
  }
  function renderPc() {
    pcActions.className = "pc-actions pc-surface";
    document.getElementById("dialog-text").textContent = "";
    const pcTitles = {
      upgrades: "POTENZIAMENTI",
      tree: "PROFICIENCIES",
      materials: "SCATOLE MATERIALI",
      factory: "FABBRICA",
      team: "SQUADRA",
      inventory: "STIVA",
      journal: "DIARIO"
    };
    document.getElementById("dialog-title").textContent = pcTitles[pcSection] || "CORE BUS";
    document.getElementById("dialog-kicker").textContent = "CORE BUS";
    const nav = pcElement("nav", "pc-tabs");
    nav.setAttribute("aria-label", "Schede del Core Bus");
    nav.append(
      pcTab("⬡", "CORE BUS", "upgrades", availableUpgradeCount()),
      pcTab("◇", "ALBERO", "tree"),
      pcTab("▣", "SCATOLE", "materials", availableInjectionCount()),
      pcTab("⚙", "FABBRICA", "factory", (save.capsules < maxCapsules() && canAfford(capsuleCost()) ? 1 : 0) + (canAfford(patchCost()) ? 1 : 0)),
      pcTab("◈", "SQUADRA", "team"),
      pcTab("▤", "DIARIO", "journal", 0, "hub:journal"),
      pcTab("✦", "ATLANTE", "atlas", 0, "atlas")
    );
    const content = [nav];
    if (pcSection === "upgrades") content.push(renderUpgradeView());
    else if (pcSection === "tree") content.push(renderKernelTree());
    else if (pcSection === "materials") content.push(renderMaterialsView());
    else if (pcSection === "factory") content.push(renderFactoryView());
    else content.push(renderTeamView());
    content.push(pcElement("footer", "pc-legend", "A · CONFERMA / SBLOCCA     B · INDIETRO / CHIUDI"));
    pcActions.replaceChildren(...content);
    setWorkstationButtons(pcActions);
    const focusAction = pcSection === "upgrades" && selectedUpgrade ? `upgrade:install:${selectedUpgrade}`
      : pcSection === "tree" ? selectedKernelNode ? "kernel:clear" : "kernel:module:stasis"
        : pcSection === "materials" ? selectedMaterial === "capsule" ? "craft:capsule"
          : selectedMaterial ? `slot:${blackBoxModules.find(module => module.material === selectedMaterial)?.id}` : "cache:polymer"
          : pcSection === "factory" ? "craft:capsule" : null;
    if (focusAction) {
      const index = workstationButtons.findIndex(button => button.dataset.pcAction === focusAction);
      if (index >= 0) {
        workstationButtons[workstationIndex]?.classList.remove("workstation-focus");
        workstationIndex = index; workstationButtons[index].classList.add("workstation-focus");
      }
    }
    if (selectedModule) renderModule();
  }
  function openPc(section = "upgrades") {
    if (signDialogOpen || pendingAction === "read-sign" || elapsed < signInputLockUntil) return;
    resetJoystick(); resetDialogScroll(); dialogOpen = true; blockFire = true;
    closeModule(); pcSection = section; battleView = false; dialog.classList.remove("battle-mode"); dialog.classList.add("pc-mode");
    const dialogClose = document.getElementById("dialog-close");
    dialogClose.hidden = false;
    dialogClose.textContent = "✕";
    document.getElementById("dialog-kicker").textContent = "TERMINALE DI BORDO";
    document.getElementById("dialog-title").textContent = "PC di bordo";
    dialog.hidden = false; pcActions.hidden = false; renderPc();
  }
  function performPcAction(action) {
    if (resetInProgress) return;
    if (action === "intro:skip") { finishIntro(); return; }
    if (action === "intro:next") { if (++introIndex >= introPages.length) finishIntro(); else showIntro(); return; }
    if (action === "hub:menu") { openHub(); return; }
    if (action === "hub:resume") { closeDialog(); return; }
    if (action === "hub:pc") { openPc(); return; }
    if (action === "hub:team") { openPc("team"); return; }
    if (action === "hub:journal") { openJournal(); return; }
    if (action === "hub:map") { openMap(); return; }
    if (action === "hub:settings") { openSettings(); return; }
    if (action === "hub:inventory") { openInventoryPokedex(); return; }
    if (action === "hub:relics") { openRelicArchive(); return; }
    if (action === "inventory:list") { renderInventoryPokedex(); return; }
    if (action.startsWith("inventory:item:")) { showInventoryDetail(decodeURIComponent(action.slice("inventory:item:".length))); return; }
    if (action === "archive:list") { renderRelicArchive(); return; }
    if (action.startsWith("archive:item:")) { showRelicArchiveItem(decodeURIComponent(action.slice("archive:item:".length))); return; }
    if (action === "settings:reset:begin") { resetPending = true; openSettings(); return; }
    if (action === "settings:reset:cancel") { resetPending = false; openSettings(); return; }
    if (action === "settings:reset:confirm") {
      try {
        resetInProgress = true;
        dirty = false;
        pendingAction = null; signDialogOpen = false;
        noticeQueue.length = 0;
        const ownedKeys = [];
        for (let index = 0; index < localStorage.length; index++) {
          const key = localStorage.key(index);
          if (key?.startsWith("cosmo-pixel")) ownedKeys.push(key);
        }
        for (const key of ownedKeys) localStorage.removeItem(key);
        if (window.location && typeof window.location.reload === "function") window.location.reload();
        else {
          resetInProgress = false;
          warning("Salvataggio eliminato. Ricarica la pagina per iniziare una nuova partita.");
        }
      } catch (_) {
        resetInProgress = false;
        warning("Impossibile eliminare il salvataggio da questo dispositivo.");
      }
      return;
    }
    if (action === "map:root") { mapPath = { universe: null, system: null, sector: null, selected: null, focus: 0, focusId: null }; renderMap(); return; }
    if (action === "map:back" || action === "map:universe-up" || action === "map:system-up" || action === "map:sector-up") { mapGoBack(); return; }
    if (action.startsWith("map:universe:")) {
      const name = action.slice(13);
      selectMapNode("universe", { id: name, name }); return;
    }
    if (action.startsWith("map:system:")) {
      const item = systemById.get(action.slice(11));
      if (item) selectMapNode("system", item); return;
    }
    if (action.startsWith("map:sector:")) {
      const item = sectorById.get(action.slice(11));
      if (item) selectMapNode("sector", item); return;
    }
    if (action.startsWith("map:select:")) {
      const [kind, ...idParts] = action.slice("map:select:".length).split(":");
      const id = idParts.join(":");
      const item = kind === "planet" ? planetById.get(id) : kind === "body" ? bodyById.get(id) : sectorById.get(id);
      if (!item) return;
      selectMapNode(kind, item); return;
    }
    if (action === "map:waypoint" && mapPath.selected) {
      if (mapPath.selected.status === "inesplorato" || !mapPath.selected.sector) {
        flashCompact(`INESPLORATO · ${mapPath.selected.label}: rotta bloccata.`); return;
      }
      route.waypoint = {
        label: mapPath.selected.label, sector: mapPath.selected.sector,
        x: mapPath.selected.x, y: mapPath.selected.y
      };
      dirty = true; persist(); updateWaypointIndicator(); closeDialog(); sound(620);
      flash(`ROTTA IMPOSTATA · ${route.waypoint.label}`);
      return;
    }
    if (action === "map:travel") { travelToMapTarget(mapPath.selected); return; }
    if ((action === "transit:confirm" && pendingTransit !== null || action.startsWith("sector:")) && save.world === "space") {
      const destination = action === "transit:confirm" ? pendingTransit : action.slice(7);
      const target = sectorById.get(destination);
      if (!target || (action.startsWith("sector:") && systemById.get(target.system).universe !== systemById.get(journey.system).universe)) return;
      journey.system = target.system;
      route.sector = target.id;
      if (!journey.systems.includes(journey.system)) journey.systems.push(journey.system);
      if (!route.sectors.includes(target.id)) route.sectors.push(target.id);
      journey.planet = currentPlanets()[0].id;
      bindAreas();
      save.player = { x: 600, y: 1100 };
      save.heading = { x: 0, y: 1 };
      bullets = []; particles = []; resetJoystick(); closeDialog();
      canvas.classList.remove("sector-transition"); void canvas.offsetWidth; canvas.classList.add("sector-transition");
      dirty = true; discover(); updateHud(); persist(); sound(220);
      flashCompact(`${systemById.get(journey.system).universe.toUpperCase()} · ${areaName()} · ${areaSurveySummary()}`);
      return;
    }
    if (action === "settings:sfx") { save.settings.sfx = !save.settings.sfx; dirty = true; persist(); openSettings(); sound(); return; }
    if (action === "settings:music") {
      save.settings.music = !save.settings.music; dirty = true; persist();
      if (save.settings.music) startMusic(); else music.stop();
      openSettings(); return;
    }
    if (action === "atlas") { openAtlas(); return; }
    if (action === "pc") { openPc(); return; }
    if (action.startsWith("cache:")) {
      const id = action.slice(6);
      if (id === "capsule") {
        selectedMaterial = id; workstationIndex = 0; renderPc();
        const index = workstationButtons.findIndex(button => button.dataset.pcAction === "craft");
        if (index >= 0) { workstationButtons[workstationIndex]?.classList.remove("workstation-focus"); workstationIndex = index; workstationButtons[index].classList.add("workstation-focus"); }
      }
      else if (materialTypes[id]) {
        selectedMaterial = id; workstationIndex = 0; renderPc();
        const module = blackBoxModules.find(entry => entry.material === id);
        const index = workstationButtons.findIndex(button => button.dataset.pcAction === `slot:${module.id}`);
        if (index >= 0) { workstationButtons[workstationIndex]?.classList.remove("workstation-focus"); workstationIndex = index; workstationButtons[index].classList.add("workstation-focus"); }
      }
      return;
    }
    if (action.startsWith("slot:")) {
      const module = blackBoxModules.find(entry => entry.id === action.slice(5));
      if (!module || module.material !== selectedMaterial) { flashCompact("SLOT NON COMPATIBILE"); return; }
      const delivered = save.blackBox.delivered[module.id];
      const next = [2, 4, 6, 10].find(total => total > delivered);
      const amount = next === undefined ? 0 : next - delivered;
      if (!amount || save.materials[module.material] < amount) { flashCompact("MATERIALI INSUFFICIENTI O SLOT COMPLETO"); return; }
      save.materials[module.material] -= amount;
      save.blackBox.delivered[module.id] += amount;
      dirty = true; refreshBlackBoxProgress(); persist(); sound(660); renderPc();
      flashCompact(`${module.name.toUpperCase()} · +${amount} · ${save.blackBox.delivered[module.id]}/10`);
      return;
    }
    if (action.startsWith("section:")) {
      closeModule(); selectedKernelNode = null; pcSection = action.slice(8); renderPc(); return;
    }
    if (action === "kernel:clear") { selectedKernelNode = null; renderPc(); return; }
    if (action.startsWith("kernel:module:")) {
      selectedKernelNode = `module:${action.slice("kernel:module:".length)}`; renderPc(); return;
    }
    if (action.startsWith("kernel:milestone:")) {
      selectedKernelNode = `milestone:${action.slice("kernel:milestone:".length)}`; renderPc(); return;
    }
    if (action.startsWith("upgrade:select:")) {
      selectedUpgrade = action.slice("upgrade:select:".length); renderPc(); return;
    }
    if (action === "upgrade:filter:maxed") {
      upgradeFilters.hideMaxed = !upgradeFilters.hideMaxed; renderPc(); return;
    }
    if (action === "upgrade:filter:available") {
      upgradeFilters.unlockableOnly = !upgradeFilters.unlockableOnly; renderPc(); return;
    }
    if (action.startsWith("upgrade:install:")) {
      const branch = upgradeBranch(action.slice("upgrade:install:".length));
      if (!branch || !unlockUpgrade(branch)) { flashCompact("POTENZIAMENTO BLOCCATO · REQUISITI O COSTO"); return; }
      renderPc(); flashCompact(`${branch.name.toUpperCase()} · LIVELLO ${save.upgradeLevels[branch.id]}/${branch.levels.length}`);
      return;
    }
    if (action === "core" || action.startsWith("module:")) {
      selectedModule = action === "core" ? "core" : action.slice(7); renderModule(); return;
    }
    if (action.startsWith("atlas:")) { showAtlasEntry(action.slice(6)); return; }
    if (action === "craft" || action === "craft:capsule") {
      const cost = capsuleCost();
      if (save.capsules >= maxCapsules() || !canAfford(cost)) { flashCompact("FABBRICA · SCORTE O MATERIALI INSUFFICIENTI"); return; }
      spend(cost); save.capsules = Math.min(maxCapsules(), save.capsules + 1 + activeBonuses().capsuleYield);
      sound(660); dirty = true; persist(); renderPc(); return;
    }
    if (action === "craft:patch") {
      const cost = patchCost();
      if (!canAfford(cost)) { flashCompact("PATCH · MATERIALI INSUFFICIENTI"); return; }
      spend(cost); save.patches++; sound(660); dirty = true; persist(); renderPc(); return;
    } else if (action.startsWith("deliver:")) {
      const module = blackBoxModules.find(entry => entry.id === action.slice(8));
      const delivered = module ? save.blackBox.delivered[module.id] : 10;
      const nextTotal = [2, 4, 6, 10].find(total => total > delivered);
      const amount = nextTotal === undefined ? 0 : nextTotal - delivered;
      if (module && !save.blackBox.repaired.includes(module.id) && amount > 0 && save.materials[module.material] >= amount) {
        save.materials[module.material] -= amount;
        save.blackBox.delivered[module.id] += amount;
        refreshBlackBoxProgress();
      }
    } else if (action.startsWith("team:")) {
      const id = action.slice(5);
      if (id !== NYXIE_ID && !battle && save.team.includes(id)) save.team = [NYXIE_ID, ...save.team.filter(member => member !== id && member !== NYXIE_ID)];
      else if (id !== NYXIE_ID && !battle && save.creatures.includes(id) && save.team.length < MAX_TEAM) save.team.push(id);
    }
    sound(660); dirty = true; persist(); renderPc();
  }
  function creatureArt(creature, seen) {
    const image = creatureImages.get(creature.id);
    if (creature.id === NYXIE_ID) {
      return `<img class="creature-art" src="${nyxieAtlasSource}" alt="${creature.name}" loading="eager">`;
    }
    if (image && (activeCreatureIds.has(creature.id) || creature.id === NYXIE_ID) && seen) {
      return `<img class="creature-art" src="${image.src}" alt="${seen ? creature.name : "Creatura sconosciuta"}" loading="eager">`;
    }
    return `<svg viewBox="0 0 72 72" aria-hidden="true" class="creature-art ${seen ? "" : "unknown"}" style="color:${seen ? creature.color : "#29404a"}">${creatureShape(creature, seen)}</svg>`;
  }
  function atlasEntries() {
    const archived = legacySpecies.filter(creature => !activeCreatureIds.has(creature.id) &&
      (save.seen.includes(creature.id) || save.creatures.includes(creature.id)));
    return [...atlasRoster, ...archived];
  }
  function openAtlas() {
    resetJoystick(); resetDialogScroll(); dialogOpen = true; blockFire = true; battleView = false;
    dialog.classList.remove("pc-mode"); closeModule();
    pcActions.className = "pc-actions atlas-grid";
    document.getElementById("dialog-kicker").textContent = "ARCHIVIO BIOLOGICO";
    const entries = atlasEntries();
    const activeSeen = atlasRoster.filter(item => save.seen.includes(item.id)).length;
    const archivedSeen = entries.length - atlasRoster.length;
    document.getElementById("dialog-title").textContent = `Atlante · ${activeSeen}/${atlasRoster.length}`;
    document.getElementById("dialog-text").textContent = `${activeSeen}/${atlasRoster.length} creature attive incontrate.${archivedSeen ? ` ${archivedSeen} specie archiviate conservate dal vecchio salvataggio.` : ""} Le ombre restano incognite fino all'incontro.`;
    const buttons = [pcButton("TORNA AL PC", "pc")];
    const companion = pcButton("", `atlas:${NYXIE_ID}`);
    companion.className = "atlas-entry";
    companion.innerHTML = `${creatureArt(nyxie, true)}<span>000 · Nyxie · COMPAGNA</span>`;
    companion.setAttribute("aria-label", "Scheda Nyxie, compagna fissa");
    buttons.push(companion);
    for (const creature of entries) {
      const seen = save.seen.includes(creature.id);
      const button = pcButton("", `atlas:${creature.id}`, !seen);
      button.className = "atlas-entry";
      const archived = !activeCreatureIds.has(creature.id);
      button.innerHTML = `${creatureArt(creature, seen)}<span>${seen ? creature.name : "???"}${archived ? " · ARCHIVIO" : ""}</span>`;
      button.setAttribute("aria-label", seen ? `Scheda ${creature.name}${archived ? ", specie archiviata" : ""}` : "Creatura sconosciuta");
      buttons.push(button);
    }
    dialog.hidden = false; pcActions.hidden = false; pcActions.replaceChildren(...buttons);
  }
  function showAtlasEntry(id) {
    const creature = creatureById.get(id);
    if (!creature || !creature.art || (id !== NYXIE_ID && !save.seen.includes(id))) return;
    resetDialogScroll();
    document.getElementById("dialog-title").textContent = creature.name;
    const location = save.creatures.includes(id) ? (save.team.includes(id) ? "Squadra attiva" : "Hangar") : "Incontrata";
    document.getElementById("dialog-text").textContent = id === NYXIE_ID
      ? `ID: ${NYXIE_ID} · NON CATTURABILE · SLOT 1 FISSO\n${creature.form}\n\nRuolo: ${creature.role}\nHP base: ${creature.hp} · cattura: —\nATK ${creature.atk} · DEF ${creature.def} · SPD ${creature.spd} · ${creature.type}\nMosse: ${creature.moves.map(move => move.name).join(" / ")}\nDebolezza: ${creature.weakness}\nBonus passivo: ${creature.bonusText}\n\n${creature.lore}\n«${creature.reaction}»`
      : `${location} · ${creature.habitat}\n${creature.form}\n\nRuolo: ${creature.role}\nHP base: ${creature.hp} · cattura: 1–${creature.threshold} HP\nATK ${creature.atk} · DEF ${creature.def} · SPD ${creature.spd} · ${creature.type}\nMosse: ${creature.moves.map(move => move.name).join(" / ")}\nDebolezza: ${creature.weakness}\nBonus attivo: ${creature.bonusText}\n\nATLANTE · ${creature.lore}\n\n«${creature.reaction}»`;
    pcActions.className = "pc-actions";
    const portrait = document.createElement("div");
    portrait.className = "atlas-portrait"; portrait.innerHTML = creatureArt(creature, true);
    pcActions.replaceChildren(pcButton("TORNA ALL'ATLANTE", "atlas"), portrait);
  }
  function nearbyCreature() {
    const p = save.player;
    return currentCreatures()
      .map(creature => ({ creature, distance: Math.hypot(p.x - creature.x, p.y - creature.y) }))
      .filter(item => item.distance <= 90 + activeBonuses().captureRange)
      .sort((a, b) => a.distance - b.distance)[0];
  }
  function nearbyInteraction() {
    const item = nearby(), target = nearbyCreature();
    const creatureTarget = target ? { kind: "creature", ...target } : null;
    if (!item) return creatureTarget;
    if (!creatureTarget) return item;
    if (creatureTarget.distance < item.distance) return creatureTarget;
    if (item.distance < creatureTarget.distance) return item;
    return item.kind === "sign" ? item : creatureTarget;
  }
  function battleButton(text, action, index) {
    const button = document.createElement("button");
    button.className = `pc-action${index === battleActionIndex ? " is-focused" : ""}`;
    button.textContent = text; button.dataset.battleAction = action; button.dataset.battleIndex = String(index);
    button.addEventListener("click", () => { battleActionIndex = index; battleAction(action); });
    return button;
  }
  function moveBattleFocus(direction) {
    if (!battle || battle.bus.busy) return;
    if (!battleActionButtons.length) return;
    do { battleActionIndex = (battleActionIndex + direction + battleActionButtons.length) % battleActionButtons.length; }
    while (battleActionButtons[battleActionIndex].disabled);
    battleActionButtons.forEach((button, index) => {
      button.classList.remove("is-focused");
      if (index === battleActionIndex) button.classList.add("is-focused");
    });
  }
  function activateBattleFocus() {
    if (!battle || battle.bus.busy) return;
    const button = battleActionButtons[battleActionIndex];
    if (button && !button.disabled) button.click();
  }
  function renderBattle(message) {
    lastBattleMessage = message;
    const creature = battle.creature, threshold = effectiveCaptureThreshold(creature);
    const fighter = battle.fighter ? creatureById.get(battle.fighter) : null;
    const opponentSprite = document.getElementById("opponent-sprite");
    const playerSprite = document.getElementById("player-sprite");
    const opponentHp = document.getElementById("opponent-hp");
    const playerHp = document.getElementById("player-hp");
    const opponentImage = creatureImages.get(creature.id);
    const playerImage = fighter && creatureImages.get(fighter.id);
    battleScene.hidden = false;
    battleScene.className = `battle-scene ${battle.lastAction === "opponent" ? "opponent-turn" : "player-turn"}`;
    battleScene.dataset.opponent = creature.id;
    battleScene.dataset.player = fighter?.id || "ship";
    battleScene.dataset.turn = battle.turnOwner;
    document.getElementById("battle-turn").textContent = battle.turnOwner === "player" ? "TURNO · ALLEATO" : "TURNO · OSTILE";
    document.getElementById("opponent-name").textContent = creature.name;
    document.getElementById("opponent-owned").hidden = !save.creatures.includes(creature.id);
    document.getElementById("opponent-level").textContent = `LV ${String(creature.level).padStart(2, "0")}`;
    document.getElementById("opponent-hp-value").textContent = `${battle.hp}/${creature.maxHp}`;
    opponentHp.style.width = `${Math.max(0, battle.hp / creature.maxHp * 100)}%`;
    opponentHp.className = `hp-fill${battle.hp / creature.maxHp <= .2 ? " hp-critical" : battle.hp / creature.maxHp <= .5 ? " hp-warning" : ""}`;
    document.getElementById("player-name").textContent = fighter ? fighter.name : "NAVICELLA";
    document.getElementById("player-level").textContent = fighter ? `LV ${String(fighter.level).padStart(2, "0")}` : "UNITÀ";
    const bonus = activeBonuses();
    const playerMaxHp = fighter ? effectiveBattleHp(fighter) : Math.round(100 * (1 + bonus.hullHpPercent)) + bonus.hullHp;
    const currentPlayerHp = fighter ? battle.teamHp[fighter.id] : battle.shipHp;
    document.getElementById("player-hp-value").textContent = `${currentPlayerHp}/${playerMaxHp}`;
    playerHp.style.width = `${Math.max(0, currentPlayerHp / playerMaxHp * 100)}%`;
    playerHp.className = `hp-fill${currentPlayerHp / playerMaxHp <= .2 ? " hp-critical" : currentPlayerHp / playerMaxHp <= .5 ? " hp-warning" : ""}`;
    opponentSprite.src = creature.id === NYXIE_ID ? nyxieAtlasSource : opponentImage ? opponentImage.src : "";
    opponentSprite.alt = creature.name;
    playerSprite.src = fighter?.id === NYXIE_ID ? nyxieAtlasSource : playerImage ? playerImage.src : "";
    playerSprite.alt = fighter ? fighter.name : "";
    playerSprite.hidden = !fighter;
    document.getElementById("battle-capture").textContent = battle.hp <= threshold ? "ZONA CATTURA" : "";
    pcActions.className = "pc-actions";
    document.getElementById("dialog-kicker").textContent = battle.turnOwner === "player" ? "TURNO · TELEMETRIA ALLEATA" : "TURNO · SEGNALE OSTILE";
    document.getElementById("dialog-title").textContent = creature.name;
    const allyStatus = fighter
      ? `In campo: ${fighter.name} · ${battle.teamHp[fighter.id]}/${playerMaxHp} HP`
      : `Nave: ${battle.shipHp}/${playerMaxHp} HP`;
    document.getElementById("dialog-text").textContent = `${message}\n${creature.name}: ${battle.hp}/${creature.maxHp} HP · ${creature.type}${battle.bus.enemyConfused ? " · CONFUSO" : ""}\n${allyStatus}${battle.bus.allyConfused ? " · CONFUSO" : ""}\nCattura: 1–${threshold} HP · Capsule: ${save.capsules} · Patch: ${save.patches}`;
    const actions = [];
    if (battle.bus.busy) {
      battleActionButtons = []; pcActions.replaceChildren(); return;
    } else if (captureConfirmPending) {
      actions.push(battleButton("A · CONFERMA CAPSULA", "capture:confirm", 0));
      actions.push(battleButton("B · ANNULLA", "capture:cancel", 1));
      battleActionIndex = Math.min(battleActionIndex, 1);
    } else if (battle.bus.menu === "moves") {
      fighter.moves.forEach((move, index) => {
        const detail = move.effect === "damage" ? `POT ${move.power}${move.nonlethal ? " · NON KO" : ""}` : move.effect === "confuse" ? "CONFUSIONE · 2 TURNI" : move.effect === "heal" ? "HP +25%" : "PROTEZIONE −50%";
        actions.push(battleButton(`${move.name} · ${move.type} · ${detail}`, `move:${index}`, index));
      });
    } else if (battle.bus.menu === "bag") {
      actions.push(battleButton(`CAPSULA · ${save.capsules}`, "capture", 0));
      const slots = activeBonuses().tacticalSlots;
      const patchButton = battleButton(
        slots ? `PATCH · ${save.patches} · ${battle.bus.itemsUsed}/${slots} SLOT` : "PATCH · SERVE STIVA",
        "item:patch", 1
      );
      patchButton.disabled = !slots || !save.patches || battle.bus.itemsUsed >= slots;
      actions.push(patchButton);
      for (const id of save.team) if (id !== battle.fighter && battle.teamHp[id] > 0) {
        actions.push(battleButton(`CAMBIA · ${creatureById.get(id).name} (${battle.teamHp[id]} HP)`, `switch:${id}`, actions.length));
      }
    } else {
      actions.push(battleButton("LOTTA", "fight", 0), battleButton("STIVA", "bag", 1), battleButton("FUGGI", "flee", 2));
    }
    battleActionIndex = Math.min(battleActionIndex, actions.length - 1);
    battleActionButtons = actions;
    pcActions.replaceChildren(...actions);
  }
  function startBattle(creature) {
    if (dialogOpen) return;
    sound(430);
    if (!save.seen.includes(creature.id)) { save.seen.push(creature.id); dirty = true; refreshBlackBoxProgress(); persist(); }
    resetJoystick(); resetDialogScroll(); bullets = []; blockFire = true; dialogOpen = true; battleView = true; dialog.hidden = false; pcActions.hidden = false; dialog.classList.add("battle-mode");
    document.getElementById("dialog-close").hidden = true;
    notice.classList.add("battle-toast");
    const teamHp = Object.fromEntries(save.team.map(id => [id, effectiveBattleHp(creatureById.get(id))]));
    const fighter = save.team[0] ? creatureById.get(save.team[0]) : null;
    const opponentFirst = fighter && (creature.spd > fighter.spd ||
      (creature.spd === fighter.spd && creature.level > fighter.level));
    battle = {
      creature, hp: creature.maxHp, shipHp: Math.round(100 * (1 + activeBonuses().hullHpPercent)) + activeBonuses().hullHp, teamHp, fighter: fighter?.id || null, turn: 0,
      turnOwner: opponentFirst ? "opponent" : "player", window: false, revived: false, guard: false,
      hinder: false, allyGuard: false, allyBoost: false, lastAction: "player",
      bus: { menu: "main", busy: false, delay: 0, next: "", allyConfused: 0, enemyConfused: 0, enemyStasis: 0, itemsUsed: 0, allyShield: false, enemyShield: false }
    };
    if (musicUnlocked && save.settings.music && !document.hidden) music.start("battle");
    captureConfirmPending = false; battleActionIndex = 0;
    const intro = dialogue.introLinesByCreatureId?.[creature.id] ||
      dialogue.introLinesByRole?.[creature.role] || dialogue.defaultIntroLine ||
      `La telemetria di ${creature.name} non coincide con nessun modello biologico.`;
    flashCompact(intro);
    queueFlash(`Appare ${creature.name} selvatico.`);
    renderBattle(`Appare ${creature.name} selvatico.`);
    if (opponentFirst) enemyTurn(`${creature.name} agisce per primo.`);
  }
  const typeAdvantage = { luce:"ombra", ombra:"fluido", fluido:"metallo", metallo:"luce" };
  function battleDamage(actor, target, move, shield, player = false) {
    const type = typeAdvantage[move.type] === target.type ? 1.5 : typeAdvantage[target.type] === move.type ? .75 : 1;
    const bonus = activeBonuses();
    const atlasBoost = player ? bonus.atlasStats * save.seen.length : 0;
    return Math.max(1, Math.round(actor.atk * (1 + bonus.weaponDamage + atlasBoost) / target.def * move.power * .45 * type * (shield ? .5 : 1)));
  }
  function queueBattle(next, message) {
    battle.bus.busy = true; battle.bus.next = next; battle.bus.delay = 1.2;
    renderBattle(message);
  }
  function resolveBattleMove(player, move) {
    const actor = player ? creatureById.get(battle.fighter) : battle.creature;
    const target = player ? battle.creature : creatureById.get(battle.fighter);
    const ownHp = () => player ? battle.teamHp[actor.id] : battle.hp;
    const setOwn = value => { if (player) battle.teamHp[actor.id] = value; else battle.hp = value; };
    const targetHp = () => player ? battle.hp : battle.teamHp[target.id];
    const setTarget = value => { if (player) battle.hp = value; else battle.teamHp[target.id] = value; };
    const confusion = player ? "allyConfused" : "enemyConfused";
    const shield = player ? "allyShield" : "enemyShield";
    const targetConfusion = player ? "enemyConfused" : "allyConfused";
    const targetShield = player ? "enemyShield" : "allyShield";
    const actorMaxHp = player ? effectiveBattleHp(actor) : actor.maxHp;
    if (battle.bus[confusion] > 0) {
      battle.bus[confusion]--;
      if (Math.random() < .33) {
        const damage = Math.max(1, Math.round(actorMaxHp * .08));
        setOwn(Math.max(0, ownHp() - damage));
        return `${actor.name} è confuso e si colpisce: ${damage} danni.`;
      }
    }
    if (move.effect === "heal") {
      const restored = Math.min(actorMaxHp - ownHp(), Math.ceil(actorMaxHp * move.fraction));
      setOwn(ownHp() + restored);
      return `${actor.name} usa ${move.name}: recupera ${restored} HP.`;
    }
    if (move.effect === "guard") {
      battle.bus[shield] = true;
      return `${actor.name} usa ${move.name}: prossimo danno dimezzato.`;
    }
    if (move.effect === "confuse") {
      if (!player && Math.random() < activeBonuses().debuffResistance) {
        return `${target.name} resiste al debuff.`;
      }
      const duration = 2 + (player ? activeBonuses().debuffDuration : 0);
      battle.bus[targetConfusion] = duration;
      return `${actor.name} usa ${move.name}: ${target.name} è confuso per ${duration} turni.`;
    }
    let damage = battleDamage(actor, target, move, battle.bus[targetShield], player);
    if (!player) damage = Math.max(1, Math.round(damage * (1 - activeBonuses().damageReduction)));
    battle.bus[targetShield] = false;
    const floor = move.nonlethal ? 1 : 0;
    const actual = targetHp() - Math.max(floor, targetHp() - damage);
    setTarget(targetHp() - actual);
    const stunned = player && Math.random() < activeBonuses().stasisChance;
    if (stunned) battle.bus.enemyStasis = 1;
    return `${actor.name} usa ${move.name}: ${actual} danni ${move.type}.${stunned ? ` ${target.name} in stasi: turno interrotto.` : ""}`;
  }
  function finishBattleMove(message, next) {
    if (battle.hp === 0 && battle.creature.id === "aurexis" && !battle.revived) {
      battle.revived = true; battle.hp = Math.ceil(battle.creature.hp * .4);
      message += " Auréxis rinasce una volta.";
    }
    if (battle.hp === 0) { queueBattle("victory", message); return; }
    if (battle.teamHp[battle.fighter] === 0) {
      const fainted = creatureById.get(battle.fighter).name;
      battle.fighter = save.team.find(id => battle.teamHp[id] > 0) || null;
      if (!battle.fighter) { queueBattle("defeat", `${message} ${fainted} è KO.`); return; }
      battle.bus.allyConfused = 0; battle.bus.allyShield = false;
      message += ` ${fainted} è KO. Entra ${creatureById.get(battle.fighter).name}.`;
    }
    if (next === "enemy" && battle.fighter && activeBonuses().hullRegen) {
      const fighter = creatureById.get(battle.fighter), maxHp = effectiveBattleHp(fighter);
      const restored = Math.min(maxHp - battle.teamHp[battle.fighter], Math.ceil(maxHp * activeBonuses().hullRegen));
      if (restored > 0) {
        battle.teamHp[battle.fighter] += restored;
        message += ` Scafo ripristina ${restored} HP.`;
      }
    }
    queueBattle(next, message);
  }
  function enemyTurn(message = "") {
    if (!battle || !battle.fighter) return;
    battle.turn++; battle.turnOwner = "opponent"; battle.lastAction = "opponent";
    if (battle.bus.enemyStasis > 0) {
      battle.bus.enemyStasis--;
      queueBattle(`${message} ${battle.creature.name} resta in stasi: turno perso.`.trim(), "ready");
      return;
    }
    const moves = battle.creature.moves;
    finishBattleMove(`${message} ${resolveBattleMove(false, moves[Math.floor(Math.random() * moves.length)])}`.trim(), "ready");
  }
  function advanceBattle(dt) {
    if (!battle || !battle.bus.busy || !battleView) return;
    battle.bus.delay -= dt;
    if (battle.bus.delay > 0) return;
    const next = battle.bus.next;
    if (next === "enemy") { enemyTurn(); return; }
    if (next === "ready") {
      battle.bus.busy = false; battle.bus.menu = "main"; battle.turnOwner = "player"; battleActionIndex = 0;
      renderBattle(lastBattleMessage); return;
    }
    const creature = battle.creature;
    battle = null;
    if (musicUnlocked && save.settings.music && !document.hidden) music.start("main");
    if (next === "victory") openDialog("CREATURA KO", creature.name, "La creatura è fuori combattimento e non può essere catturata. Tornerà disponibile per un nuovo incontro.");
    else openDialog("SCONFITTA", "Ritirata d'emergenza", "La squadra è stata respinta. I progressi sono salvi.");
  }
  function battleAction(action) {
    if (!battle || battle.bus.busy || battle.turnOwner !== "player") return;
    if (action === "fight" || action === "bag") {
      battle.bus.menu = action === "fight" ? "moves" : "bag"; battleActionIndex = 0;
      renderBattle(action === "fight" ? "Scegli una mossa." : "Stiva tattica."); return;
    }
    if (action === "capture:cancel") {
      if (!captureConfirmPending) return;
      captureConfirmPending = false; battleActionIndex = 0; renderBattle("Capsula annullata."); return;
    }
    if (action === "capture" && battle.bus.menu === "bag") {
      captureConfirmPending = true; battleActionIndex = 0; renderBattle("Capsula selezionata. A conferma · B annulla."); return;
    }
    if (action === "capture:confirm" && captureConfirmPending) {
      captureConfirmPending = false;
      const creature = battle.creature, threshold = effectiveCaptureThreshold(creature);
      if (save.creatures.includes(creature.id)) {
        const recovered = activeBonuses().duplicateRecovery > 0 && !save.recoveredDuplicates.includes(creature.id);
        if (recovered) { save.recoveredDuplicates.push(creature.id); save.parts += activeBonuses().duplicateRecovery; dirty = true; persist(); }
        renderBattle(recovered ? "Specie già catturata: capsula integra, componente recuperato." : "Specie già catturata: nessuna capsula consumata.");
        return;
      }
      if (battle.hp > threshold || battle.hp <= 0) { renderBattle("La creatura non è nella zona di cattura: nessuna capsula consumata."); return; }
      if (!save.capsules) { renderBattle("Capsule esaurite. Fabbricane nel Core Bus."); return; }
      save.capsules--; save.creatures.push(creature.id);
      if (save.team.length < MAX_TEAM) save.team.push(creature.id);
      dirty = true; refreshBlackBoxProgress(); persist(); updateHud(); battle = null;
      if (musicUnlocked && save.settings.music && !document.hidden) music.start("main");
      openDialog("CATTURA RIUSCITA", creature.name, `${creature.lore}\n\n«${creature.reaction}»\n\n${save.team.includes(creature.id) ? "Assegnata alla squadra attiva." : "Trasferita nell'hangar."}`);
      return;
    }
    if (captureConfirmPending) return;
    if (action === "flee") {
      const fighter = creatureById.get(battle.fighter);
      const chance = Math.max(.15, Math.min(.9, .5 + (fighter.spd - battle.creature.spd) * .02 - (battle.bus.allyConfused ? .15 : 0)));
      const success = Math.random() < chance, variants = dialogue.battleEscape[success ? "success" : "failure"];
      const text = variants[Math.floor(Math.random() * variants.length)];
      if (success) { closeDialog(); if (musicUnlocked && save.settings.music && !document.hidden) music.start("main"); flashCompact(text); }
      else { battle.lastAction = "player"; queueBattle("enemy", text); }
      return;
    }
    if (action.startsWith("switch:") && battle.bus.menu === "bag") {
      const id = action.slice(7);
      if (!save.team.includes(id) || id === battle.fighter || !battle.teamHp[id]) return;
      battle.fighter = id; battle.bus.allyConfused = 0; battle.bus.allyShield = false;
      battle.lastAction = "player"; queueBattle("enemy", `Entra in campo ${creatureById.get(id).name}.`); return;
    }
    if (action === "item:patch" && battle.bus.menu === "bag") {
      const bonus = activeBonuses(), fighter = creatureById.get(battle.fighter);
      if (!bonus.tacticalSlots || !save.patches || battle.bus.itemsUsed >= bonus.tacticalSlots || !fighter) return;
      const maxHp = effectiveBattleHp(fighter);
      const restored = Math.min(maxHp - battle.teamHp[fighter.id], Math.ceil(maxHp * (.25 + bonus.patchEffect + bonus.patchRecovery)));
      if (restored <= 0) { renderBattle(`${fighter.name} è già al massimo HP.`); return; }
      save.patches--; battle.bus.itemsUsed++; battle.teamHp[fighter.id] += restored;
      dirty = true; persist(); battle.lastAction = "player";
      finishBattleMove(`${fighter.name} usa una Patch: recupera ${restored} HP.`, "enemy");
      return;
    }
    if (!action.startsWith("move:") || battle.bus.menu !== "moves") return;
    const index = Number(action.slice(5)), move = creatureById.get(battle.fighter).moves[index];
    if (!Number.isInteger(index) || !move) return;
    sound(560); battle.lastAction = "player";
    finishBattleMove(resolveBattleMove(true, move), "enemy");
  }
  function openInventory() {
    const active = save.team.map(id => creatureById.get(id).name);
    const hangar = save.creatures.filter(id => !save.team.includes(id)).map(id => creatureById.get(id).name);
    const repaired = save.blackBox.repaired.length;
    const upgradeLevels = Object.values(save.upgradeLevels).reduce((sum, level) => sum + level, 0);
    openDialog("STIVA", "Inventario", `${resourceLines()}\n\nCapsule: ${save.capsules}/${maxCapsules()} · Patch: ${save.patches} · Componenti: ${save.parts}\nSquadra attiva (${active.length}/${MAX_TEAM}): ${active.join(", ") || "vuota"}\nHangar: ${hangar.length} · Scatola Nera: ${repaired}/${blackBoxModules.length}\nPotenziamenti: ${upgradeLevels} livelli attivi su 31\nReliquie: ${save.relics.length ? allRelics.filter(item => save.relics.includes(item.id)).map(item => item.title).join(", ") : "nessuna"}`);
  }
  function inventoryEntries() {
    const entries = Object.entries(materialTypes).map(([id, material]) => ({
      id: `material:${id}`, name: material.name, quantity: save.materials[id], description: `${material.lore}. Categoria: ${material.category.toLowerCase()}. Rarità: ${material.rarity}.`,
      artwork: materialArtwork(material.color)
    }));
    entries.push({
      id: "capsules", name: "Capsule", quantity: save.capsules,
      description: "Contenitori di stasi per la cattura di fauna indebolita.", artwork: materialArtwork("#a4e7d2")
    });
    entries.push(
      { id: "patches", name: "Patch tattiche", quantity: save.patches, description: "Riparatori consumabili; in battaglia occupano uno slot Stiva.", artwork: materialArtwork("#87dcaa") },
      { id: "parts", name: "Componenti", quantity: save.parts, description: "Ferraglia di precisione usata per installare i potenziamenti.", artwork: materialArtwork("#d4c77c") }
    );
    for (const id of save.relics) {
      const relic = allRelics.find(item => item.id === id);
      if (relic) entries.push({ id: `relic:${id}`, name: relic.title, quantity: 1, description: relic.text, artwork: relicArtworkSource(id) });
    }
    return entries;
  }
  function openInventoryPokedex() {
    openDialog("STIVA · ARCHIVIO", "Stiva", "");
    dialog.classList.add("pc-mode");
    pcSection = "inventory"; renderInventoryPokedex();
  }
  function renderInventoryPokedex() {
    pcSection = "inventory"; dialog.classList.add("pc-mode");
    document.getElementById("dialog-kicker").textContent = "STIVA · REGISTRO OGGETTI";
    document.getElementById("dialog-title").textContent = "Inventario";
    document.getElementById("dialog-text").hidden = true; dialogArtwork.hidden = true;
    pcActions.hidden = false; pcActions.className = "pc-actions inventory-list";
    const entries = inventoryEntries();
    const buttons = entries.map((item, index) => {
      const button = pcButton("", `inventory:item:${encodeURIComponent(item.id)}`);
      button.className = `inventory-row${index === workstationIndex ? " is-focused" : ""}`;
      button.innerHTML = `<img src="${item.artwork}" alt="" loading="eager"><span>${item.name}</span><b>×${item.quantity}</b>`;
      button.setAttribute("aria-label", `${item.name}, quantità ${item.quantity}`);
      return button;
    });
    pcActions.replaceChildren(...buttons);
    workstationButtons = buttons; workstationIndex = Math.min(workstationIndex, Math.max(0, buttons.length - 1));
  }
  function showInventoryDetail(id) {
    const item = inventoryEntries().find(entry => entry.id === id);
    if (!item) return;
    pcSection = "inventory-detail";
    document.getElementById("dialog-title").textContent = item.name;
    document.getElementById("dialog-text").hidden = false;
    document.getElementById("dialog-text").textContent = `QUANTITÀ · ${item.quantity}\n${item.description}`;
    showDialogArtwork(item.artwork, item.name, "inventory-detail-art");
    pcActions.className = "pc-actions inventory-detail-actions";
    const back = pcButton("A · TORNA ALLA STIVA", "inventory:list");
    pcActions.replaceChildren(back); workstationButtons = [back]; workstationIndex = 0;
  }
  function renderRelicArchive() {
    pcSection = "relic-archive"; dialog.classList.add("pc-mode");
    document.getElementById("dialog-kicker").textContent = "CORE BUS · ARCHIVIO REPERTI";
    document.getElementById("dialog-title").textContent = "Reperti recuperati";
    document.getElementById("dialog-text").hidden = false;
    document.getElementById("dialog-text").textContent = save.relics.length ? "A · apri la scheda del reperto. B · torna al Core Bus." : "Nessun reperto archiviato.";
    dialogArtwork.hidden = true; pcActions.className = "pc-actions relic-archive-list"; pcActions.hidden = false;
    const buttons = save.relics.map((id, index) => {
      const relic = allRelics.find(item => item.id === id);
      if (!relic) return null;
      const button = pcButton("", `archive:item:${encodeURIComponent(id)}`);
      button.className = `inventory-row${index === workstationIndex ? " is-focused" : ""}`;
      button.innerHTML = `${relicArtwork(id, "inventory-art")}<span>${relic.title}</span><b>×1</b>`;
      return button;
    }).filter(Boolean);
    pcActions.replaceChildren(...buttons); workstationButtons = buttons;
    workstationIndex = Math.min(workstationIndex, Math.max(0, buttons.length - 1));
  }
  function openRelicArchive() {
    openDialog("CORE BUS", "Archivio reperti", "");
    dialog.classList.add("pc-mode"); renderRelicArchive();
  }
  function showRelicArchiveItem(id) {
    const relic = allRelics.find(item => item.id === id && save.relics.includes(id));
    if (!relic) return;
    pcSection = "relic-detail";
    document.getElementById("dialog-title").textContent = relic.title;
    document.getElementById("dialog-text").hidden = false;
    document.getElementById("dialog-text").textContent = `${relic.text}\n\nQUANTITÀ · 1`;
    showDialogArtwork(relicArtworkSource(id), `Illustrazione della reliquia: ${relic.title}`, "inventory-detail-art");
    pcActions.className = "pc-actions inventory-detail-actions";
    const back = pcButton("A · TORNA AI REPERTI", "archive:list");
    pcActions.replaceChildren(back); workstationButtons = [back]; workstationIndex = 0;
  }
  function act() {
    if (resetInProgress) return;
    if (dialogOpen) {
      if (introIndex >= 0) performPcAction("intro:next");
      else if (dialog.className.includes("pc-mode")) workstationButtons[workstationIndex]?.click();
      else if (dialog.className.includes("map-mode")) activateMapFocus();
      else if (battleView) activateBattleFocus();
      else closeDialog();
      return;
    }
    if (elapsed < signInputLockUntil) return;
    const item = nearbyInteraction();
    if (!item) {
      blockFire = false; fire(); return;
    }
    if (item.kind === "creature") { startBattle(item.creature); return; }
    blockFire = true;
    sound(540);
    burst(item.x, item.y, "#80e8d2");
    if (item.kind === "resource") { collectResource(item); return; }
    if (item.kind === "sign") {
      if (save.world === "planet" && Number.isInteger(item.signIndex)) {
        const read = route.readSigns[journey.planet] ||= [];
        if (!read.includes(item.signIndex)) { read.push(item.signIndex); dirty = true; persist(); }
      }
      pendingAction = "read-sign"; signDialogOpen = true; signInputLockUntil = elapsed + .18;
      noticeQueue.length = 0;
      openDialog("CARTELLO", item.title, item.text);
      const locationId = save.world === "planet" ? journey.planet : save.world === "body" ? route.body : route.sector;
      const artwork = save.world === "planet" ? planetArtworkSource(locationId)
        : save.world === "body" ? bodyArtworkSource(locationId) : sectorArtworkSource(locationId);
      showDialogArtwork(artwork, `Illustrazione: ${item.title}`);
      return;
    }
    if (item.kind === "sector") {
      const universe = systemById.get(journey.system).universe;
      openDialog("BOA DI NAVIGAZIONE", "Terminale settori", `Universo ${universe}: seleziona un settore. Le coordinate non promettono un cazzo, ma sono precise.`);
      pcActions.className = "pc-actions hub-actions"; pcActions.hidden = false;
      pcActions.replaceChildren(...sectors.filter(sector => systemById.get(sector.system).universe === universe && sector.id !== route.sector)
        .map(sector => pcButton(sector.name.toUpperCase(), `sector:${sector.id}`)), pcButton("ANNULLA", "hub:resume"));
      return;
    }
    if (item.kind === "wormhole") {
      const universe = systemById.get(journey.system).universe;
      const destinations = systems.filter(system => system.universe !== universe);
      const destination = destinations[item.direction > 0 ? 1 : 0];
      pendingTransit = `${destination.id}:1`;
      openDialog("CARTELLO · ANOMALIA DI TRANSITO", "Wormhole", `Destinazione: universo ${destination.universe} · ${destination.name}, settore 1.\n\nLa causalità è un servizio di merda. Confermare il salto?`);
      pcActions.className = "pc-actions hub-actions"; pcActions.hidden = false;
      pcActions.replaceChildren(pcButton("SALTA", "transit:confirm"), pcButton("ANNULLA", "hub:resume"));
      return;
    }
    if (item.kind === "echo") {
      journey.echoes.push(journey.system); dirty = true; persist(); updateHud();
      flash("ECO DI BACKUP · Segnale archiviato. L'originale? Fottuto."); return;
    }
    if (item.kind === "scan") {
      journey.scans.push(journey.planet); dirty = true; refreshBlackBoxProgress(); persist(); updateHud();
      flash(`SONDA · Ambiente ${planetById.get(journey.planet).environment} archiviato.`); return;
    }
    if (item.kind === "node") {
      const stage = journey.nodes[journey.planet] || 0;
      const planet = planetById.get(journey.planet);
      if (stage === 0 || stage === 1) {
        journey.nodes[journey.planet] = stage === 0 ? 1 : 3;
        flash(extraction[planet.environment][stage]);
      } else {
        const relic = planetRelics.find(entry => entry.id === `relic-core:${planet.id}`);
        if (stage !== 2) {
          journey.nodes[journey.planet] = 2;
          const material = blackBoxModules[planets.findIndex(entry => entry.id === journey.planet) % blackBoxModules.length].material;
          save.materials[material] += 2 + activeBonuses().conversionYield + (activeBonuses().materialYield >= .04 ? 1 : 0);
        }
        save.relics.push(relic.id);
        const material = blackBoxModules[planets.findIndex(entry => entry.id === journey.planet) % blackBoxModules.length].material;
        openDialog("RELIQUIA RARA · ESTRAZIONE", relic.title, `${relic.text}\n\n${stage === 2 ? "Archivio recuperato dal deposito già estratto." : `+2 ${materialTypes[material].name} · materiale raro estratto.`}`);
        showDialogArtwork(relicArtworkSource(relic.id), `Illustrazione della reliquia: ${relic.title}`);
      }
      dirty = true; refreshBlackBoxProgress(); persist(); updateHud(); return;
    }
    if (item.kind === "relic") {
      save.relics.push(item.id); dirty = true; refreshBlackBoxProgress(); persist(); updateHud();
      openDialog("RELIQUIA TROVATA", item.title, item.text + "\n\nIn stiva. La sua funzione resta un mistero, come il motivo per cui mi porto dietro questa roba.");
      showDialogArtwork(relicArtworkSource(item.id), `Illustrazione della reliquia: ${item.title}`);
    }
    if (item.kind === "planet" || item.kind === "body" || item.kind === "ship") {
      if (item.kind !== "ship") {
        if (item.kind === "planet") {
          journey.planet = item.id;
          if (!journey.planets.includes(item.id)) journey.planets.push(item.id);
        } else {
          route.body = item.id;
          if (!route.bodies.includes(item.id)) route.bodies.push(item.id);
        }
        const dx = save.player.x - item.x, dy = save.player.y - item.y, distance = Math.hypot(dx, dy);
        const clearance = item.radius + 100;
        journey.returnPosition = distance >= clearance ? { ...save.player } : {
          x: Math.max(25, Math.min(SIZE - 25, item.x + (distance ? dx / distance : -1) * clearance)),
          y: Math.max(25, Math.min(SIZE - 25, item.y + (distance ? dy / distance : 0) * clearance))
        };
      }
      save.world = item.kind === "ship" ? "space" : item.kind;
      bindAreas();
      save.player = item.kind !== "ship" ? { x: 950, y: 1190 } : { ...journey.returnPosition };
      save.heading = { x: 0, y: -1 }; bullets = []; resetJoystick();
      dirty = true; discover(); updateHud(); persist();
      flashCompact(`${areaName()} · ${areaSurveySummary()}`);
    }
  }
  function press(control) {
    if (resetInProgress) return;
    if (control === "a" && signDialogOpen && elapsed < signInputLockUntil) return;
    if (control === "start") {
      if (signDialogOpen || pendingAction === "read-sign" || elapsed < signInputLockUntil) return;
      if (state !== "playing") {
        state = "playing"; overlay.hidden = true; discover(); updateHud(); persist();
        if (!save.introSeen) { introIndex = 0; showIntro(); }
      } else if (introIndex >= 0) {
        return;
      } else {
        openHub();
      }
      return;
    }
    if (state !== "playing") return;
    if (control === "b") { goBack(); return; }
    if (control === "dash") { activateDash(); return; }
    if (signDialogOpen && control !== "a") return;
    if (introIndex >= 0 && control !== "a") return;
    if (battleView) { if (control === "a") activateBattleFocus(); return; }
    if (control === "a") act();
    else if (control === "pc") {
      if (pendingAction === "read-sign" || elapsed < signInputLockUntil) return;
      if (dialogOpen) closeDialog();
      else openPc();
    }
    else if (control === "atlas") { if (dialogOpen) closeDialog(); else openAtlas(); }
    else if (control === "select") {
      if (dialogOpen) closeDialog();
      else openInventoryPokedex();
    }
  }
  function acquire(control, source) {
    const alreadyHeld = held.has(control);
    source.set(control, (source.get(control) || 0) + 1); held.add(control);
    if (!alreadyHeld) press(control);
  }
  function release(control, source) {
    const count = source.get(control) || 0;
    if (count > 1) source.set(control, count - 1); else source.delete(control);
    if (!pointers.has(control) && !keys.has(control)) {
      held.delete(control);
      if (control === "a") blockFire = false;
    }
  }
  function goBack() {
    if (introIndex >= 0) { finishIntro(); return; }
    if (battleView) {
      if (battle?.bus.busy) return;
      if (captureConfirmPending) battleAction("capture:cancel");
      else if (battle && battle.bus.menu !== "main") { battle.bus.menu = "main"; battleActionIndex = 0; renderBattle("Scegli un'azione."); }
      return;
    }
    if (!dialogOpen) return;
    if (selectedModule) { closeModule(); renderPc(); return; }
    if (dialog.className.includes("map-mode")) { mapGoBack(); return; }
    if (pcSection === "inventory-detail") { renderInventoryPokedex(); return; }
    if (pcSection === "inventory") { closeDialog(); return; }
    if (pcSection === "relic-detail") { renderRelicArchive(); return; }
    if (pcSection === "relic-archive") { closeDialog(); return; }
    if (dialog.className.includes("pc-mode") && pcSection === "tree" && selectedKernelNode) {
      selectedKernelNode = null; renderPc(); return;
    }
    if (dialog.className.includes("pc-mode") && selectedMaterial) { selectedMaterial = null; workstationIndex = 0; renderPc(); return; }
    if (dialog.className.includes("pc-mode") && pcSection === "upgrades" && selectedUpgrade) {
      selectedUpgrade = null; renderPc(); return;
    }
    if (dialog.className.includes("pc-mode") && pcSection !== "upgrades") {
      selectedKernelNode = null; pcSection = "upgrades"; renderPc(); return;
    }
    closeDialog();
  }
  function resetJoystick() {
    const pointer = stickPointer;
    stickPointer = null; stickX = 0; stickY = 0;
    joystick.style.setProperty("--stick-x", "0px"); joystick.style.setProperty("--stick-y", "0px");
    joystick.classList.remove("is-active");
    if (pointer !== null && joystick.hasPointerCapture(pointer)) joystick.releasePointerCapture(pointer);
  }
  function moveJoystick(event) {
    const rect = joystick.getBoundingClientRect(), radius = rect.width * .28;
    const x = (event.clientX - rect.left - rect.width / 2) / radius, y = (event.clientY - rect.top - rect.height / 2) / radius;
    const distance = Math.hypot(x, y), limited = Math.min(1, distance);
    const directionX = distance ? x / distance : 0, directionY = distance ? y / distance : 0;
    const magnitude = Math.max(0, (limited - .08) / .92);
    stickX = directionX * magnitude; stickY = directionY * magnitude;
    joystick.style.setProperty("--stick-x", `${directionX * limited * radius}px`);
    joystick.style.setProperty("--stick-y", `${directionY * limited * radius}px`);
  }
  joystick.addEventListener("pointerdown", event => {
    if (state !== "playing" || dialogOpen || stickPointer !== null) return;
    event.preventDefault(); stickPointer = event.pointerId; joystick.setPointerCapture(event.pointerId);
    joystick.classList.add("is-active"); moveJoystick(event);
  });
  joystick.addEventListener("pointermove", event => { if (event.pointerId === stickPointer) { event.preventDefault(); moveJoystick(event); } });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) joystick.addEventListener(type, event => { if (event.pointerId === stickPointer) resetJoystick(); });
  document.querySelectorAll("[data-control]").forEach(button => {
    const control = button.dataset.control, active = new Set();
    buttonPointers.push(active);
    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      if (active.has(event.pointerId)) return;
      active.add(event.pointerId); button.classList.add("is-pressed");
      button.setPointerCapture(event.pointerId); acquire(control, pointers);
    });
    const end = event => {
      if (!active.delete(event.pointerId)) return;
      if (!active.size) button.classList.remove("is-pressed");
      release(control, pointers);
    };
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, end);
  });
  const keyMap = { ArrowUp:"up", w:"up", ArrowDown:"down", s:"down", ArrowLeft:"left", a:"left", ArrowRight:"right", d:"right",
    z:"a", x:"b", Escape:"b", Backspace:"b", p:"pc", l:"atlas", Enter:"start", Shift:"select", Space:"dash" };
  window.addEventListener("keydown", event => {
    startMusic();
    if (event.target && event.target.tagName === "INPUT") return;
    if (dialogOpen && dialog.className.includes("map-mode") && ["ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"].includes(event.key)) {
      event.preventDefault(); moveMapFocus(event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1); return;
    }
    if (dialogOpen && battleView && ["ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"].includes(event.key)) {
      event.preventDefault(); moveBattleFocus(event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1); return;
    }
    if (dialogOpen && dialog.className.includes("pc-mode") && ["ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"].includes(event.key)) {
      event.preventDefault(); moveWorkstationFocus(event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1); return;
    }
    const control = keyMap[event.key] || keyMap[event.key.toLowerCase()]; if (!control) return;
    event.preventDefault(); if (!activeKeys.has(event.key)) { activeKeys.add(event.key); acquire(control, keys); }
  });
  window.addEventListener("keyup", event => {
    const control = keyMap[event.key]; if (control && activeKeys.delete(event.key)) { event.preventDefault(); release(control, keys); }
  });
  function clearInput() {
    held.clear(); keys.clear(); pointers.clear(); activeKeys.clear(); buttonPointers.forEach(active => active.clear());
    resetJoystick(); blockFire = false; document.querySelectorAll(".is-pressed").forEach(button => button.classList.remove("is-pressed"));
    persist();
    if (state === "playing" && (!dialogOpen || battleView)) press("start");
  }
  window.addEventListener("blur", clearInput);
  document.addEventListener("pointerdown", startMusic, true);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { clearInput(); music.stop(); }
    else if (musicUnlocked && save.settings.music) music.start(battle ? "battle" : "main");
  });
  window.addEventListener("pagehide", persist);
  minimap.addEventListener("click", () => {
    minimapCompact = !minimapCompact;
    if (minimapCompact) minimap.classList.add("is-compact"); else minimap.classList.remove("is-compact");
    minimap.setAttribute("aria-label", `Mappa ${minimapCompact ? "ridotta" : "ingrandita"}; tocca per ${minimapCompact ? "ingrandirla" : "ridurla"}`);
  });
  minimap.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    minimap.click();
  });

  function burst(x, y, color) {
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2, speed = 25 + Math.random() * 100;
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .3 + Math.random() * .5, color });
    }
  }
  function fire() {
    if (shot > 0) return;
    const speed = 470 + activeBonuses().bulletSpeed;
    bullets.push({ x: save.player.x + save.heading.x * 32, y: save.player.y + save.heading.y * 32, vx: save.heading.x * speed, vy: save.heading.y * speed, life: 1.4 });
    shot = Math.max(.09, .22 - activeBonuses().fireRate);
  }
  function activateDash() {
    const bonus = activeBonuses();
    if (dialogOpen || !bonus.dashSpeed || dashCooldown > 0) return;
    dashTime = .22; dashCooldown = Math.max(.3, 1.2 - bonus.dashCooldown);
    sound(820);
  }
  function collectResource(rock) {
    if (save.destroyed.includes(rock.id)) return;
    save.destroyed.push(rock.id);
    const found = materialTypes[rock.material];
    const bonus = activeBonuses();
    const yieldCount = 1 + bonus.conversionYield + (bonus.materialYield >= .04 ? 1 : 0);
    save.materials[rock.material] += yieldCount;
    if (rock.material === "metal") save.parts++;
    dirty = true; persist(); updateHud();
    burst(rock.x, rock.y, found.color); sound(720);
    flash(`+${yieldCount} ${found.name}${rock.material === "metal" ? " · +1 componente" : ""} · «${found.reaction}»`);
  }
  function update(dt) {
    if (resetInProgress) return;
    elapsed += dt;
    if (state === "playing") advanceBattle(dt);
    if (!notice.hidden && elapsed > noticeUntil) {
      if (noticeQueue.length) showNotice(noticeQueue.shift(), 2.4);
      else notice.hidden = true;
    }
    if (state !== "playing" || dialogOpen) return;
    shot -= dt; saveClock += dt;
    dashTime = Math.max(0, dashTime - dt); dashCooldown = Math.max(0, dashCooldown - dt);
    const keyboardX = Number(held.has("right")) - Number(held.has("left")), keyboardY = Number(held.has("down")) - Number(held.has("up"));
    const length = Math.hypot(keyboardX, keyboardY);
    const dx = length ? keyboardX / length : stickX, dy = length ? keyboardY / length : stickY;
    const magnitude = Math.hypot(dx, dy), bonus = activeBonuses(), speed = 215 * (1 + bonus.speed);
    if (magnitude > 0) {
      movementSpeed = bonus.acceleration
        ? movementSpeed + (speed - movementSpeed) * Math.min(1, dt * (4 + bonus.acceleration))
        : speed;
    } else movementSpeed = 215;
    if (magnitude > 0) {
      const dashMultiplier = dashTime > 0 ? 1 + bonus.dashSpeed : 1;
      save.player.x = Math.max(25, Math.min(SIZE - 25, save.player.x + dx * movementSpeed * dashMultiplier * dt));
      save.player.y = Math.max(25, Math.min(SIZE - 25, save.player.y + dy * movementSpeed * dashMultiplier * dt));
      save.heading = { x: dx / magnitude, y: dy / magnitude }; dirty = true; discover();
      const marker = document.getElementById("map-player");
      if (marker) { marker.style.left = `${(save.player.x % CELL) / CELL * 100}%`; marker.style.top = `${(save.player.y % CELL) / CELL * 100}%`; }
    }
    followNyxie(dt);
    if (route.waypoint && save.world === "space" && route.sector === route.waypoint.sector &&
        Math.hypot(save.player.x - route.waypoint.x, save.player.y - route.waypoint.y) <= 90) {
      const reached = route.waypoint.label;
      route.waypoint = null; dirty = true; persist(); updateWaypointIndicator();
      flash(`WAYPOINT RAGGIUNTO · ${reached}`);
    } else updateWaypointIndicator();
    const item = nearbyInteraction();
    interaction.hidden = !item;
    if (item) interaction.textContent = item.kind === "creature"
      ? `A · AFFRONTA ${save.seen.includes(item.creature.id) ? item.creature.name : "???"}`
      : `A · ${item.kind === "sign" ? "LEGGI CARTELLO" : item.kind === "relic" ? "RACCOGLI RELIQUIA" : item.kind === "resource" ? "ESTRAI MATERIALE" : item.title}`;
    if (held.has("a") && !blockFire && !item) fire();
    for (const bullet of bullets) {
      bullet.x += bullet.vx * dt; bullet.y += bullet.vy * dt; bullet.life -= dt;
      for (const rock of currentRocks()) {
        if (save.destroyed.includes(rock.id)) continue;
        if (Math.hypot(bullet.x - rock.x, bullet.y - rock.y) < rock.size + 5) {
          bullet.life = 0; collectResource(rock); break;
        }
      }
      if (bullet.life <= 0) continue;
    }
    bullets = bullets.filter(b => b.life > 0);
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0);
    if (saveClock >= 1) { persist(); saveClock = 0; }
  }
  function shape(points, fill, stroke = "#173b43", line = 3) {
    ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = line; ctx.strokeStyle = stroke; ctx.lineJoin = "round"; ctx.stroke();
  }
  function circle(x, y, radius, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); }
  function label(text, x, y, color = "#f3fff0") {
    ctx.font = "bold 17px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "#123943";
    ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
  }
  function ship(x, y, angle = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.shadowColor = "#48dcd9"; ctx.shadowBlur = 14;
    shape([[-10,20],[-6,40],[0,30],[6,40],[10,20]], "#ffa55f", "#ffcf87", 2);
    ctx.shadowBlur = 0;
    shape([[-12,-5],[-28,8],[-29,24],[-10,18]], "#e17c65");
    shape([[12,-5],[28,8],[29,24],[10,18]], "#e17c65");
    shape([[0,-32],[11,-19],[16,8],[12,24],[-12,24],[-16,8],[-11,-19]], "#e8d2b2");
    shape([[0,-27],[7,-14],[8,0],[0,5],[-8,0],[-7,-14]], "#4ab3c4", "#27616b", 2);
    shape([[-9,10],[9,10],[8,21],[-8,21]], "#fa9a71", "#9d5a50", 2);
    ctx.restore();
  }
  function drawSign(sign) {
    ctx.save(); ctx.translate(sign.x, sign.y);
    ctx.fillStyle = "#6b4c3a"; ctx.fillRect(-4, 0, 8, 34);
    shape([[-24,-17],[24,-17],[24,9],[-24,9]], "#f0c77e", "#62483a", 3);
    ctx.fillStyle = "#654637"; ctx.fillRect(-16,-9,32,3); ctx.fillRect(-16,-2,23,3);
    ctx.restore(); label("CARTELLO", sign.x, sign.y - 29, "#fff4b6");
  }
  function explorer(x, y, angle) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    shape([[-17,4],[-23,13],[-18,24],[-10,17]], "#f5bb82", "#35615e", 3);
    shape([[17,4],[23,13],[18,24],[10,17]], "#f5bb82", "#35615e", 3);
    shape([[-11,13],[-13,28],[-3,29],[0,20],[3,29],[13,28],[11,13]], "#e8d4b8", "#35615e", 3);
    circle(0, 0, 21, "#e8d4b8"); circle(0, -4, 15, "#3d9ca5");
    circle(-5, -9, 4, "#c8fff4"); ctx.restore();
  }
  function drawRock(rock) {
    ctx.save(); ctx.translate(rock.x, rock.y); const s = rock.size;
    const color = materialTypes[rock.material].color;
    shape([[-s*.95,-s*.2],[-s*.7,-s*.75],[-s*.1,-s],[s*.55,-s*.8],[s,-s*.2],[s*.78,s*.55],[s*.25,s*.95],[-s*.5,s*.8],[-s,s*.35]], color, "#31515a", 3);
    circle(-s*.3, -s*.2, s*.18, "#ffffff55"); circle(s*.3, s*.25, s*.14, "#07182766");
    ctx.restore();
  }
  function drawCreature(creature) {
    ctx.save(); ctx.translate(creature.x, creature.y);
    ctx.shadowBlur = 0;
    const image = overworldImages.get(creature.id);
    if (image && image.complete && image.naturalWidth) ctx.drawImage(image, -32, -32, 64, 64);
    else {
      if (creature.id === NYXIE_ID) {
        shape([[-17,-7],[-10,-18],[0,-12],[10,-18],[18,-6],[13,13],[0,20],[-13,13]], creature.color, "#142932", 4);
        shape([[-2,-10],[0,-23],[5,-29],[8,-25],[4,-19]], "#27313b", "#142932", 3);
        circle(-6, 0, 2, "#f1fff5"); circle(6, 0, 2, "#f1fff5");
      } else {
        shape([[-19,7],[-17,-12],[-7,-20],[0,-11],[8,-19],[19,-8],[16,8],[6,19],[-10,17]], creature.color, "#142932", 4);
        circle(-6, -2, 2, "#f1fff5"); circle(6, -2, 2, "#f1fff5");
      }
    }
    ctx.restore(); label(creature.id === NYXIE_ID ? "NYXIE" : save.seen.includes(creature.id) ? creature.name.toUpperCase() : "???", creature.x, creature.y - 43, creature.color);
  }
  function drawTruss(x, y, width, height) {
    ctx.strokeStyle = "#202c32"; ctx.lineWidth = 9; ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x, y - height); ctx.lineTo(x + width, y - height); ctx.lineTo(x + width, y);
    ctx.moveTo(x, y - height * .35); ctx.lineTo(x + width, y - height * .72);
    ctx.moveTo(x + width, y - height * .35); ctx.lineTo(x, y - height * .72);
    ctx.stroke();
    ctx.strokeStyle = "#65716b"; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(x, y - height * .5); ctx.lineTo(x + width, y - height * .5);
    ctx.moveTo(x + width * .5, y - height); ctx.lineTo(x + width * .5, y);
    ctx.stroke();
  }
  function drawNebulaCloud(x, y, rx, ry, colors, rotation = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rotation);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = .42;
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.ellipse((i - 2) * rx * .18, Math.sin(i * 1.7) * ry * .18,
        rx * (.42 + i % 2 * .09), ry * (.24 + i % 3 * .06),
        i * .31, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = .8;
    ctx.strokeStyle = "#d7fff44d"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, rx * .72, ry * .36, -.08, .18, Math.PI * 1.72); ctx.stroke();
    ctx.restore();
  }
  function drawGasVapor(x, y, scale = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(elapsed * .28 + x) * .05);
    ctx.globalAlpha = .58;
    ctx.fillStyle = "#b8e8cf"; ctx.beginPath(); ctx.arc(-18 * scale, 2 * scale, 18 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#78b9aa"; ctx.beginPath(); ctx.arc(8 * scale, -13 * scale, 24 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d4f1c8"; ctx.beginPath(); ctx.arc(28 * scale, 9 * scale, 15 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#dfffeab8"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-28 * scale, 22 * scale); ctx.quadraticCurveTo(-3 * scale, 50 * scale, 34 * scale, 23 * scale); ctx.stroke();
    ctx.restore();
  }
  function drawCartoonOutpost(x, y, scale = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = "#253942"; ctx.strokeStyle = "#111e27"; ctx.lineWidth = 5;
    shape([[-58,-30],[28,-42],[58,-18],[50,28],[-48,28]], "#b99470", "#4b3d32", 4);
    shape([[-36,-28],[-18,-56],[12,-54],[26,-28]], "#d0b18a", "#4b3d32", 4);
    ctx.fillStyle = "#87c4b2"; ctx.fillRect(-4, -20, 18, 15);
    ctx.strokeStyle = "#d7eee0"; ctx.lineWidth = 2; ctx.strokeRect(-4, -20, 18, 15);
    ctx.strokeStyle = "#3e4e50"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(38, -34); ctx.lineTo(38, -78); ctx.stroke();
    ctx.fillStyle = "#f4da78"; ctx.beginPath(); ctx.arc(38, -82, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff2bd"; ctx.beginPath(); ctx.arc(-27, 3, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawCartoonRuins(x, y, scale = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = "#3d4a49"; ctx.strokeStyle = "#1b292c"; ctx.lineWidth = 5;
    ctx.fillRect(-48, -70, 18, 95); ctx.fillRect(20, -96, 20, 121);
    ctx.beginPath(); ctx.moveTo(-30, -28); ctx.lineTo(20, -42); ctx.lineTo(20, -8); ctx.lineTo(-30, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#8c7c64"; ctx.fillRect(-44, -48, 10, 14); ctx.fillRect(24, -72, 12, 16);
    ctx.strokeStyle = "#6e8e7d"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-39, -34); ctx.lineTo(-39, -24); ctx.moveTo(-39, -24); ctx.quadraticCurveTo(-28, -13, -18, -28); ctx.stroke();
    ctx.restore();
  }
  function drawCartoonPlant(x, y, scale = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.strokeStyle = "#31584c"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 24); ctx.quadraticCurveTo(-4, -2, 8, -30); ctx.stroke();
    ctx.fillStyle = "#62aa75"; ctx.beginPath(); ctx.ellipse(-12, -4, 18, 8, -.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#81c98b"; ctx.beginPath(); ctx.ellipse(14, -15, 17, 8, .55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#b7d992"; ctx.beginPath(); ctx.ellipse(2, -33, 10, 16, .12, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawCartoonPlanet(planet) {
    ctx.save(); ctx.translate(planet.x, planet.y);
    ctx.shadowColor = "#80e2c9"; ctx.shadowBlur = planet.radius > 60 ? 18 : 10;
    circle(0, 0, planet.radius, planet.color);
    ctx.shadowBlur = 0;
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, planet.radius, 0, Math.PI * 2); ctx.clip();
    ctx.globalAlpha = .42;
    ctx.strokeStyle = planet.environment === "oceanico" ? "#a8ddd0" : planet.environment === "gassoso" ? "#f2d2aa" : "#c1ae8d";
    ctx.lineWidth = Math.max(5, planet.radius * .11);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(-planet.radius, i * planet.radius * .28);
      ctx.bezierCurveTo(-planet.radius * .35, i * planet.radius * .28 - planet.radius * .18,
        planet.radius * .35, i * planet.radius * .28 + planet.radius * .18, planet.radius, i * planet.radius * .28);
      ctx.stroke();
    }
    ctx.globalAlpha = .32;
    for (const [rx, ry, radius] of [[-.42,-.28,.14], [.32,.12,.1], [.05,.48,.16]]) {
      circle(planet.radius * rx, planet.radius * ry, planet.radius * radius, "#18333e");
    }
    ctx.restore();
    ctx.fillStyle = "#fff5c4"; ctx.beginPath(); ctx.arc(-planet.radius * .28, -planet.radius * .34, planet.radius * .14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawCartoonBody(body) {
    ctx.save(); ctx.translate(body.x, body.y);
    if (body.type === "satellite") {
      ctx.fillStyle = "#a7b4af"; ctx.strokeStyle = "#405866"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, body.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#5d7a7d"; ctx.beginPath(); ctx.arc(-8, -7, body.radius * .38, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#5fb4bb"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(body.radius * .35, -body.radius * .2); ctx.lineTo(body.radius * 1.25, -body.radius * .7); ctx.stroke();
      ctx.fillStyle = "#78b9b3"; ctx.fillRect(body.radius * 1.05, -body.radius * 1.02, body.radius * .55, body.radius * .28);
    } else {
      ctx.fillStyle = "#806e62"; ctx.strokeStyle = "#2e3b40"; ctx.lineWidth = 5;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = i / 10 * Math.PI * 2, radius = body.radius * (i % 2 ? .78 : 1);
        const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#4a5050"; ctx.beginPath(); ctx.arc(-8, 3, body.radius * .28, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawPlanetSurface(planet, cameraX, cameraY) {
    const palette = planet.environment === "oceanico"
      ? ["#214c4d", "#3d7370", "#284f53"]
      : planet.environment === "gassoso"
        ? ["#38424b", "#666b69", "#49545a"]
        : ["#3b4142", "#666660", "#50504c"];
    ctx.fillStyle = palette[0]; ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.save(); ctx.translate(cameraX * .76, cameraY * .76); ctx.globalAlpha = .24;
    for (let i = 0; i < 10; i++) {
      const x = (i * 257 + 180) % SIZE, y = (i * 401 + 190) % SIZE;
      ctx.fillStyle = i % 2 ? palette[1] : palette[2];
      ctx.beginPath(); ctx.ellipse(x, y, 250 + i % 4 * 45, 70 + i % 3 * 24, -.12 + i * .04, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = .27;
    for (let i = 0; i < 56; i++) {
      const x = (i * 313 + 89) % SIZE, y = (i * 547 + 141) % SIZE;
      circle(x, y, 18 + i % 30, i % 2 ? "#18282b" : palette[2]);
    }
    ctx.globalAlpha = .72;
    drawCartoonOutpost(250, 1080, .72);
    drawCartoonRuins(1710, 760, .68);
    drawCartoonPlant(620, 1810, .9);
    drawCartoonPlant(1450, 360, .72);
    ctx.globalAlpha = .27;
    if (planet.id === "ferrox") {
      ctx.strokeStyle = "#1c282b"; ctx.lineWidth = 20;
      for (let i = 0; i < 8; i++) {
        const x = i * 285 - 40, y = i * 193 + 110;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 95, y + 84); ctx.lineTo(x + 56, y + 174);
        ctx.lineTo(x + 160, y + 245); ctx.stroke();
      }
      for (const [x, y, width, height] of [[250,540,170,135],[920,310,210,165],[1390,1120,195,150],[430,1630,230,180]]) drawTruss(x, y, width, height);
      ctx.strokeStyle = "#788078"; ctx.lineWidth = 15; ctx.beginPath();
      ctx.moveTo(0, 760); ctx.lineTo(460, 750); ctx.lineTo(620, 860); ctx.lineTo(1060, 860);
      ctx.moveTo(1050, 1210); ctx.lineTo(1380, 1200); ctx.lineTo(1520, 1320); ctx.lineTo(2000, 1320);
      ctx.stroke();
      ctx.strokeStyle = "#1b282b"; ctx.lineWidth = 7; ctx.stroke();
      for (const x of [180, 520, 1080, 1600]) { ctx.fillStyle = "#343d3d"; ctx.fillRect(x, 742, 13, 30); }
    } else if (planet.id === "lunarga") {
      ctx.strokeStyle = "#191f29"; ctx.lineWidth = 16;
      for (const [x, y, rx, ry] of [[320,420,210,105],[1020,760,300,155],[1570,1420,260,125],[390,1670,180,90]]) {
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -.1, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = "#747986"; ctx.lineWidth = 3;
      for (const [x, y, rx, ry] of [[320,420,175,79],[1020,760,255,124],[1570,1420,220,96],[390,1670,145,67]]) {
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -.1, .1, Math.PI * 1.8); ctx.stroke();
      }
      ctx.strokeStyle = "#1b252c"; ctx.lineWidth = 10;
      for (const [x, y, radius] of [[730,320,76],[1470,690,88],[620,1230,61]]) {
        ctx.beginPath(); ctx.arc(x, y, radius, Math.PI, 0); ctx.lineTo(x + radius, y + 55); ctx.lineTo(x + 18, y + 45); ctx.lineTo(x - 24, y + 66); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + radius + 16, y + 30); ctx.lineTo(x + radius + 16, y - 100); ctx.lineTo(x + radius + 44, y - 125); ctx.stroke();
      }
      ctx.globalAlpha = .68;
      drawCartoonRuins(1300, 1700, .72);
      ctx.globalAlpha = .27;
    } else if (planet.environment === "oceanico") {
      ctx.fillStyle = "#244f52";
      for (const [x, y, rx, ry] of [[340,380,360,170],[1040,850,440,210],[1640,1420,420,190],[510,1640,320,145]]) {
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -.12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#75908a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y, rx * .72, ry * .72, -.12, .2, Math.PI * 1.6); ctx.stroke();
      }
      ctx.strokeStyle = "#243337"; ctx.lineWidth = 16; ctx.beginPath();
      ctx.moveTo(120, 1150); ctx.lineTo(520, 1110); ctx.lineTo(680, 1180); ctx.lineTo(1130, 1160);
      ctx.moveTo(1120, 1550); ctx.lineTo(1440, 1530); ctx.lineTo(1570, 1610); ctx.lineTo(1880, 1590); ctx.stroke();
      ctx.fillStyle = "#26383a"; ctx.fillRect(760, 420, 210, 50); ctx.fillRect(900, 395, 35, 115);
      ctx.strokeStyle = "#81908b"; ctx.lineWidth = 4; ctx.strokeRect(760, 420, 210, 50);
      ctx.globalAlpha = .62;
      drawCartoonOutpost(420, 1280, .58);
      drawCartoonRuins(1710, 500, .55);
      ctx.globalAlpha = .27;
    } else if (planet.environment === "gassoso") {
      ctx.globalAlpha = .5;
      for (const [x, y, rx, ry] of [[260,620,320,95],[820,430,390,110],[1450,980,420,120],[1120,1680,330,100]]) {
        ctx.fillStyle = "#d0b2a0"; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -.08, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#9dc7bf"; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(x, y, rx * .75, ry * .48, -.08, .2, Math.PI * 1.7); ctx.stroke();
      }
      ctx.globalAlpha = .68;
      drawCartoonOutpost(1550, 1280, .6);
      ctx.globalAlpha = .27;
    } else {
      ctx.strokeStyle = "#1d292d"; ctx.lineWidth = 18;
      for (let i = 0; i < 9; i++) {
        const y = i * 245 + 70;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(500, y + 38); ctx.lineTo(780, y - 24);
        ctx.lineTo(1280, y + 53); ctx.lineTo(SIZE, y + 4); ctx.stroke();
      }
      ctx.strokeStyle = "#77746b"; ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        const x = 170 + i * 270, y = 280 + (i % 3) * 500;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 75, y - 70); ctx.lineTo(x + 175, y - 42); ctx.lineTo(x + 245, y - 110); ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawStickyMarsh(cameraX, cameraY) {
    ctx.save(); ctx.translate(cameraX * .52, cameraY * .52); ctx.globalAlpha = .48;
    for (const [x, y, rx, ry] of [[1160,1240,210,115],[1480,1360,260,145],[1770,1580,225,120],[1240,1770,245,130]]) {
      ctx.fillStyle = "#375f55"; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -.15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#77947a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y, rx * .73, ry * .68, -.15, .12, Math.PI * 1.78); ctx.stroke();
      ctx.strokeStyle = "#273f3e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, rx * .48, ry * .4, -.15, .3, Math.PI * 1.68); ctx.stroke();
    }
    ctx.strokeStyle = "#536f65"; ctx.lineWidth = 18; ctx.beginPath();
    ctx.moveTo(1040, 1110); ctx.bezierCurveTo(1210, 1220, 1110, 1330, 1320, 1420);
    ctx.moveTo(1320, 1420); ctx.bezierCurveTo(1510, 1510, 1600, 1440, 1760, 1580);
    ctx.stroke();
    ctx.fillStyle = "#293d3d"; ctx.fillRect(1510, 1710, 160, 45); ctx.fillRect(1540, 1684, 90, 38);
    ctx.fillStyle = "#71827a"; ctx.fillRect(1530, 1705, 23, 14); ctx.fillRect(1630, 1720, 19, 12);
    ctx.restore();
  }
  function drawWorld() {
    const cameraX = save.player.x - W / 2, cameraY = save.player.y - H * .48;
    ctx.fillStyle = save.world === "space" ? "#0a2634" : "#80b97f"; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(-cameraX, -cameraY);
    if (save.world === "space") {
      const nebula = ctx.createRadialGradient(900, 1000, 50, 900, 1000, 1050);
      nebula.addColorStop(0, "#287b7d"); nebula.addColorStop(1, "#0a2634");
      ctx.fillStyle = nebula; ctx.fillRect(0, 0, SIZE, SIZE);
      for (let i = 0; i < 180; i++) circle((i * 331 + 57) % SIZE, (i * 719 + 113) % SIZE, i % 7 === 0 ? 2 : 1, "#d8fff1a8");
      drawNebulaCloud(430, 420, 330, 180, ["#7f67ad", "#d18ab0", "#56a2b5"], -.18);
      drawNebulaCloud(1510, 720, 390, 210, ["#5eb5a4", "#91b9a1", "#6870ad"], .12);
      drawNebulaCloud(1080, 1510, 300, 160, ["#c49a63", "#a76678", "#5e8fb0"], -.04);
      drawGasVapor(330, 1180, 1.2);
      drawGasVapor(1740, 1530, .85);
      for (let i = 0; i < 34; i++) {
        const x = (i * 347 + 123) % SIZE, y = (i * 571 + 211) % SIZE;
        ctx.save(); ctx.translate(x, y); ctx.rotate(i * .73);
        shape([[-14,-5],[8,-12],[18,5],[10,15],[-16,10]], i % 3 ? "#61777c" : "#806f64", "#b1c7bd", 2);
        ctx.restore();
      }
      for (const planet of currentPlanets()) {
        drawCartoonPlanet(planet);
        const completion = planetCompletion(planet.id).total;
        label(`${planet.name.toUpperCase()} · ${percentage(completion)}%${completion === 1 ? " ✓" : ""}`, planet.x, planet.y - planet.radius - 16, "#f5ffd2");
      }
      for (const body of currentBodies()) {
        drawCartoonBody(body);
        label(body.name.toUpperCase(), body.x, body.y - body.radius - 16, "#dce9e4");
      }
      drawSign({ ...sectorTerminal });
      label("SETTORI", sectorTerminal.x, sectorTerminal.y - 45, "#d5fff1");
      for (const gate of wormholes) {
        ctx.save(); ctx.strokeStyle = "#8ee5ea"; ctx.lineWidth = 6; ctx.shadowColor = "#8ee5ea"; ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.ellipse(gate.x, gate.y, 37, 61, elapsed * .1, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        label("WORMHOLE", gate.x, gate.y - 76, "#adf3ef");
      }
      if (!journey.echoes.includes(journey.system)) {
        circle(anomaly.x, anomaly.y, 15, "#c8a9e3"); label("ECO", anomaly.x, anomaly.y - 28, "#e1c8f2");
      }
    } else {
      if (save.world === "body") {
        const body = bodyById.get(journey.body);
        const index = body?.type === "asteroide" ? 2 : 1;
        ctx.fillStyle = ["#29484a", "#3c4447", "#313e50", "#3c4946"][index % 4]; ctx.fillRect(0, 0, SIZE, SIZE);
        for (let i = 0; i < 80; i++) {
          const x = (i * 313 + 89 + index * 43) % SIZE, y = (i * 547 + 141 + index * 79) % SIZE;
          circle(x, y, 8 + i % 16, i % 2 ? "#87b0a333" : "#101f3066");
        }
        if (body?.type === "satellite") {
          ctx.save(); ctx.globalAlpha = .72;
          ctx.strokeStyle = "#7d8e8e"; ctx.lineWidth = 12;
          for (const [x, y, rx, ry] of [[420,480,180,95],[1160,760,260,120],[1580,1510,220,105],[580,1580,150,78]]) {
            ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -.08, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = "#536466"; ctx.beginPath(); ctx.ellipse(x, y, rx * .68, ry * .34, -.08, 0, Math.PI * 2); ctx.fill();
          }
          drawCartoonOutpost(1120, 1280, .8);
          ctx.strokeStyle = "#7f9792"; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(720, 720); ctx.lineTo(720, 590); ctx.lineTo(820, 520); ctx.stroke();
          ctx.fillStyle = "#d7bf72"; ctx.beginPath(); ctx.arc(820, 520, 14, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else {
          ctx.save(); ctx.globalAlpha = .82;
          for (const [x, y, radius] of [[420,520,210],[1180,390,170],[1580,1160,240],[730,1580,190]]) {
            ctx.fillStyle = "#303943"; ctx.strokeStyle = "#7d6b61"; ctx.lineWidth = 10;
            ctx.beginPath(); ctx.moveTo(x-radius*.8,y); ctx.lineTo(x-radius*.2,y-radius); ctx.lineTo(x+radius*.75,y-radius*.45);
            ctx.lineTo(x+radius,y+radius*.4); ctx.lineTo(x+radius*.25,y+radius); ctx.lineTo(x-radius*.7,y+radius*.55); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#1b252c"; ctx.beginPath(); ctx.arc(x, y, radius*.28, 0, Math.PI*2); ctx.fill();
          }
          ctx.restore();
        }
      } else if (journey.planet !== "verdalia") {
        drawPlanetSurface(planetById.get(journey.planet), cameraX, cameraY);
      } else {
      ctx.fillStyle = "#94c98e"; ctx.fillRect(0, 0, SIZE, SIZE);
      for (const patch of [
        { x: 360, y: 370, rx: 610, ry: 390, color: "#b8aa7e" },
        { x: 1570, y: 400, rx: 650, ry: 420, color: "#75bd89" },
        { x: 1450, y: 1550, rx: 610, ry: 490, color: "#78a882" },
        { x: 550, y: 1500, rx: 560, ry: 360, color: "#a9d798" }
      ]) {
        ctx.fillStyle = patch.color; ctx.beginPath(); ctx.ellipse(patch.x, patch.y, patch.rx, patch.ry, -.16, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = 0; i < 110; i++) {
        const x = (i * 313 + 89) % SIZE, y = (i * 547 + 141) % SIZE;
        circle(x, y, 5 + i % 7, i % 3 ? "#d4e59b66" : "#527f6177");
      }
      for (const patch of [{x:360,y:340,r:110,c:"#85775b88"},{x:1530,y:1500,r:130,c:"#487d7088"},{x:1550,y:400,r:125,c:"#62a97788"}]) circle(patch.x, patch.y, patch.r, patch.c);
      for (let i = 0; i < 18; i++) {
        const x = 1100 + (i * 137) % 850, y = 120 + (i * 211) % 780;
        ctx.fillStyle = "#6b7851"; ctx.fillRect(x - 5, y + 8, 10, 23);
        circle(x, y, 22, "#438d71"); circle(x - 12, y - 7, 14, "#62af82"); circle(x + 11, y - 10, 15, "#82c997");
      }
      for (let i = 0; i < 5; i++) {
        const x = 1140 + i * 165, y = 1600 + (i % 2) * 90;
        ctx.fillStyle = "#568f84"; ctx.beginPath(); ctx.ellipse(x, y, 55, 22, -.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#b5ddab"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - 5, y, 11, 0, Math.PI); ctx.stroke();
      }
      drawCartoonOutpost(780, 720, .88);
      drawCartoonRuins(1740, 980, .78);
      drawCartoonPlant(260, 760, 1.25);
      drawCartoonPlant(1220, 1780, 1.05);
      if (areaName() === "PALUDE APPICCICOSA") drawStickyMarsh(cameraX, cameraY);
      }
      ship(950, 1280);
      const byShip = Math.hypot(save.player.x - 950, save.player.y - 1280) <= 100;
      label(byShip ? "NAVE" : "NAVE · A PER DECOLLARE", 950, 1345, "#fff4b6");
      for (const relic of save.world === "planet" && journey.planet === "verdalia" ? relics : []) if (!save.relics.includes(relic.id)) {
        drawRelic(relic, 46);
        label("RELIQUIA", relic.x, relic.y - 30, "#fff4b6");
      }
      if (save.world === "planet" && activeBonuses().rareHighlight) {
        ctx.save(); ctx.strokeStyle = "#ffe477"; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.arc(materialNode.x, materialNode.y, 52, 0, Math.PI * 2); ctx.stroke();
        if (!save.relics.includes(`relic-core:${journey.planet}`)) {
          ctx.beginPath(); ctx.arc(materialNode.x, materialNode.y, 64, 0, Math.PI * 2); ctx.stroke();
        }
        if (!journey.scans.includes(journey.planet)) {
          ctx.beginPath(); ctx.arc(scanPoint.x, scanPoint.y, 32, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }
      if (save.world === "planet" && !journey.scans.includes(journey.planet)) {
        circle(scanPoint.x, scanPoint.y, 16, "#c1a8da"); label("SONDA", scanPoint.x, scanPoint.y - 28, "#e5d5ef");
      }
      if (save.world === "planet" && !save.relics.includes(`relic-core:${journey.planet}`)) {
        drawRelic({ ...planetRelics.find(item => item.id === `relic-core:${journey.planet}`), x: materialNode.x, y: materialNode.y }, 48);
        label(journey.nodes[journey.planet] ? "ESTRAI" : "NODO", materialNode.x, materialNode.y - 32, "#d5fff1");
      }
    }
    for (const rock of currentRocks()) if (!save.destroyed.includes(rock.id)) drawRock(rock);
    for (const creature of currentCreatures()) drawCreature(creature);
    for (const sign of currentSigns()) drawSign(sign);
    for (const bullet of bullets) {
      ctx.save(); ctx.shadowColor = "#ffe092"; ctx.shadowBlur = 14; ctx.strokeStyle = "#fff4b8"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(bullet.x, bullet.y); ctx.lineTo(bullet.x - bullet.vx * .025, bullet.y - bullet.vy * .025); ctx.stroke(); ctx.restore();
    }
    for (const p of particles) { ctx.globalAlpha = Math.min(1, p.life * 2); circle(p.x, p.y, 4, p.color); }
    ctx.globalAlpha = 1;
    const angle = Math.atan2(save.heading.y, save.heading.x) + Math.PI / 2;
    if (save.world === "space") ship(save.player.x, save.player.y, angle);
    else explorer(save.player.x, save.player.y, angle);
    if (state === "playing") {
      ctx.save(); ctx.globalAlpha = .35; ctx.strokeStyle = "#72f6dc"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(save.player.x, save.player.y); ctx.lineTo(nyxiePosition.x, nyxiePosition.y); ctx.stroke(); ctx.restore();
      drawCreature({ ...nyxie, x: nyxiePosition.x, y: nyxiePosition.y });
    }
    ctx.restore();
  }
  function frame(timestamp) {
    const dt = last ? Math.min((timestamp - last) / 1000, .05) : 0;
    last = timestamp; update(dt); drawWorld(); requestAnimationFrame(frame);
  }
  canvas.addEventListener("pointerdown", tapNyxie);
  canvas.addEventListener("animationend", () => canvas.classList.remove("sector-transition"));
  updateHud(); requestAnimationFrame(frame);
})();
