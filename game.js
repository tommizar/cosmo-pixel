(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const joystick = document.getElementById("joystick");
  const overlay = document.getElementById("overlay");
  const dialog = document.getElementById("dialog");
  const notice = document.getElementById("notice");
  const interaction = document.getElementById("interaction");
  const minimap = document.getElementById("minimap");
  const SIZE = 2000, CELLS = 4, CELL = SIZE / CELLS, SAVE_KEY = "cosmo-pixel-rpg-v1";
  const spaceSigns = [
    { x: 760, y: 920, title: "Benvenuti nel settore", text: "Rotta di Verdalia: biosfera di classe M, atmosfera respirabile e una risonanza quantistica ancora priva di spiegazione.\n\nIl navigatore la definisce ospitale. È una scatola di latta con deliri di grandezza: non mi fido un cazzo." },
    { x: 1530, y: 460, title: "Cintura delle Brutte Idee", text: "Campo di detriti in decadimento orbitale: le collisioni hanno compresso minerali e leghe in risorse recuperabili.\n\nL'entropia ci offre ferraglia. Per una volta, questa stronza è utile." },
    { x: 470, y: 1510, title: "Confine della Nebulosa", text: "Nebulosa a emissione diffusa: polveri ionizzate deformano la telemetria e cancellano ogni riferimento ontologico.\n\nL'universo è infinito e incomprensibile. Come il mio conto spese, ma con più stelle e meno bestemmie." }
  ];
  const distantPlanets = [
    { x: 1600, y: 460, radius: 65, color: "#e5aa83", name: "RUGGINE", text: "Mondo ferrico in lenta ossidazione: la crosta registra tempeste di polvere metallica e una pressione atmosferica letale.\n\nNon è ancora visitabile. Peccato: mi sarebbe piaciuto insultare da vicino quel pianeta di merda." },
    { x: 430, y: 1530, radius: 60, color: "#a7a5e0", name: "LUNARGA", text: "Satellite di silicati ad alta riflettanza, privo di biosfera rilevabile; la sua superficie amplifica il rumore quantistico.\n\nNessuna vita, nessun rumore. Sembra il posto perfetto per una vacanza e per non rispondere a nessuno." }
  ];
  const planetSigns = [
    { x: 860, y: 1130, title: "Verdalia · zona di atterraggio", text: "Biosfera temperata con flora fotoluminescente e depositi di silicati: le emissioni locali non risultano letali alla telemetria.\n\n«Non letali» non significa commestibili. Se quel muschio mi lecca, gli sparo in faccia." },
    { x: 420, y: 480, title: "Discarica Puzzolente", text: "Distretto di decomposizione entropica: la materia organica completa il ciclo ontologico in aerosol metanogeni e residui minerali.\n\nLa vita si trasforma, la puzza resta. Che fogna di merda." },
    { x: 1510, y: 500, title: "Foresta Frizzante", text: "Flora fotosintetica a luminescenza intermittente; le sacche gassose indicano una complessa simbiosi microbica.\n\nLa foresta respira, brilla e scoreggia. Finalmente qualcuno che capisce l'arte dell'accoglienza." },
    { x: 1470, y: 1530, title: "Palude Appiccicosa", text: "Fango colloidale ricco di polimeri organici: ogni passo genera una risonanza viscosa misurabile dagli stivali.\n\nIl pianeta sta cercando di inghiottirmi. Almeno lui ha avuto il buon gusto di non chiedere il consenso al mio portafoglio." }
  ];
  const relics = [
    { id: "relic-troll", x: 1430, y: 1450, title: "Biopolimero Trollide", text: "Biopolimero quantistico non classificato: la matrice proteica conserva tracce di una biosfera extradimensionale.\n\nMmm. Caccole di Troll. Che schifo: le metto in stiva e faccio finta di non averle annusate." },
    { id: "relic-disc", x: 530, y: 420, title: "Disco degli Antichi", text: "Supporto di archiviazione pre-sintetico, inciso con simboli che precedono l'ontologia digitale.\n\nPotrebbe contenere la verità ultima. O una playlist di merda: in entrambi i casi, è archeologia." },
    { id: "relic-seed", x: 1500, y: 430, title: "Seme Stellare", text: "Capsula germinale a emissione fotonica: il suo nucleo reagisce alla telemetria come se riconoscesse un osservatore.\n\nSe cresce, magari illumina la stiva. Se chiede l'affitto, lo lancio nel vuoto." }
  ];
  const materialTypes = {
    polymer: { category: "BIO-POLIMERI & FLUIDI", name: "Idrogel di sintesi", lore: "fluido polimerico a memoria molecolare", reaction: "Gel alieno. Se si mette a pulsare, lo lascio a un collega.", color: "#b3cde0" },
    metal: { category: "METALLI & FRAMMENTI", name: "Frammenti di scafo", lore: "lega ferrosa sinterizzata dalla pressione orbitale", reaction: "Il cosmo ricicla tutto: finalmente una sua idea che non fa schifo.", color: "#c28d70" },
    crystal: { category: "CRISTALLI & OTTICHE", name: "Ottica a reticolo", lore: "prisma fotonico con risonanza quantistica stabile", reaction: "Il cosmo canta in frequenze impossibili. Io sento solo i crediti tintinnare, cazzo.", color: "#8be3d3" },
    isotope: { category: "NUCLEI & ISOTOPI", name: "Nucleo isotopico", lore: "microreattore a decadimento controllato", reaction: "Una stella in miniatura. Se esplode, almeno sarà una morte con stile.", color: "#eddb7f" }
  }
  const materialTypesKeys = Object.keys(materialTypes);
  const blackBoxModules = [
    { id: "stasis", name: "Stasi & Sintesi", material: "polymer", log: "LOG 01 · La stasi non arresta il tempo: conserva soltanto la materia mentre il significato marcisce altrove." },
    { id: "telemetry", name: "Telemetria Scafo", material: "metal", log: "LOG 02 · Lo scafo registra ogni impatto. Nessun dato dimostra che il viaggio avesse una destinazione." },
    { id: "optics", name: "Ottica Causale", material: "crystal", log: "LOG 03 · Gli eventi osservati cambiano ordine; causa ed effetto sono etichette applicate dopo il disastro." },
    { id: "memory", name: "Kernel Memoria", material: "isotope", log: "LOG 04 · La memoria ricostruisce un passato coerente. Coerente non significa vero." }
  ];
  const shipUpgrades = [
    { id: "vector", name: "Rimappatura vettoriale", cost: { metal: 5, isotope: 2 }, requires: [], bonus: { speed: 0.1 }, effect: "Velocità di crociera +10%" },
    { id: "phase", name: "Fascia di fase", cost: { crystal: 5, isotope: 2 }, requires: ["vector"], bonus: { fireRate: 0.05 }, effect: "Ricarica dell'arma accelerata" },
    { id: "causal", name: "Matrice retrocausale", cost: { polymer: 5, crystal: 5 }, requires: ["vector"], bonus: { captureRange: 25 }, effect: "Portata del dispositivo di cattura +25" }
  ];
  const creatureSpecies = [
    { id: "lume", name: "Lume di Verdalia", world: "planet", x: 680, y: 820, color: "#b9f08f", lore: "organismo fototrofo con membrana a conduzione bio-polimerica", reaction: "Una lampada vivente. Almeno questa non paga bolletta.", bonus: { speed: 0.07 }, bonusText: "Velocità +7%" },
    { id: "ronzio", name: "Ronzio di fase", world: "space", x: 610, y: 680, color: "#e7b5ff", lore: "sciame senziente sincronizzato su frequenze subspaziali", reaction: "Una nuvola di moscerini quantistici. Che rottura di palle.", bonus: { fireRate: 0.03 }, bonusText: "Ricarica arma +0,03 s" },
    { id: "scoria", name: "Scoria orbitale", world: "space", x: 1440, y: 1380, color: "#ffad78", lore: "fauna minerale che metabolizza residui isotopici", reaction: "Un sasso con le gambe. Siamo già in due.", bonus: { bulletSpeed: 45 }, bonusText: "Velocità proiettili +45" },
    { id: "cuspide", name: "Cuspide di marea", world: "planet", x: 1280, y: 780, color: "#79dfda", lore: "predatore anfibio dotato di sensori a risonanza elettro-ottica", reaction: "Ha più occhi di un commercialista. Non guardarmi così.", bonus: { captureRange: 14 }, bonusText: "Portata cattura +14" },
    { id: "veli", name: "Veli di Lunarga", world: "space", x: 350, y: 1220, color: "#a9b5ff", lore: "entità gassosa che piega la luce mediante lenti biologiche", reaction: "Un fantasma col catarro. La scienza è una cosa meravigliosa.", bonus: { speed: 0.05 }, bonusText: "Velocità +5%" },
    { id: "marea", name: "Marea di Verdalia", world: "planet", x: 1540, y: 1110, color: "#7ed3b3", lore: "colonia acquatica a impulsi bioelettrici ricorrenti", reaction: "Mi ha schizzato la tuta. Splendido, ora puzzo pure io.", bonus: { fireRate: 0.02 }, bonusText: "Ricarica arma +0,02 s" },
    { id: "ferrite", name: "Ferrite senziente", world: "planet", x: 480, y: 1420, color: "#db966f", lore: "collettivo metallico che riorganizza la propria struttura in risposta al calore", reaction: "Un rottame con ambizioni. Questa sì che è una carriera.", bonus: { bulletSpeed: 30 }, bonusText: "Velocità proiettili +30" },
    { id: "troll", name: "Troll di palude", world: "planet", x: 1670, y: 1600, color: "#d1a2e8", lore: "macro-organismo a matrice mucopolimerica e metabolismo isotopico", reaction: "La sua secrezione è ovunque. Che schifo di lavoro.", bonus: { captureRange: 18 }, bonusText: "Portata cattura +18" }
  ];
  const creatureById = new Map(creatureSpecies.map(species => [species.id, species]));
  const creatures = creatureSpecies.map(species => ({ ...species, hp: 3, maxHp: 3 }));
  const MAX_TEAM = 6;

  function defaultSave() {
    return {
      world: "space", player: { x: 800, y: 1000 }, heading: { x: 0, y: -1 },
      visited: { space: [], planet: [] }, destroyed: [], relics: [],
      materials: { polymer: 0, metal: 0, crystal: 0, isotope: 0 },
      capsules: 0, creatures: [], team: [], blackBox: { repaired: [] }, upgrades: []
    }
  };
  const rocks = [];
  for (const world of ["space", "planet"]) {
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      for (let i = 0; i < 3; i++) {
        const x = col * CELL + 120 + ((row * 97 + col * 71 + i * 139) % 310);
        const y = row * CELL + 110 + ((row * 53 + col * 131 + i * 167) % 310);
        const reserved = world === "space"
          ? [...spaceSigns, ...distantPlanets, { x: 1080, y: 1000 }, { x: 800, y: 800 }]
          : [...planetSigns, ...relics, { x: 950, y: 1280 }];
        reserved.push(...creatureSpecies.filter(species => species.world === world));
        if (reserved.some(place => Math.hypot(x - place.x, y - place.y) < 85)) continue;
        const material = ["polymer", "metal", "crystal", "isotope"][(row + col + i + (world === "planet" ? 1 : 0)) % 4];
        rocks.push({ id: `${world}-${row}-${col}-${i}`, world, x, y, material, size: 23 + i * 3 });
      }
    }
  }
  // An easily reachable first resource introduces shooting without blocking the landing site.
  rocks.push({ id: "space-first", world: "space", x: 800, y: 800, material: "metal", size: 27 });
  const held = new Set(), pointers = new Map(), keys = new Map(), activeKeys = new Set(), buttonPointers = [];
  let save = defaultSave(), storageAvailable = true, dirty = false, saveClock = 0;
  let state = "title", dialogOpen = false, blockFire = false, W = 0, H = 0, scale = 1;
  let stickPointer = null, stickX = 0, stickY = 0, boost = 0, shot = 0, last = 0, elapsed = 0, noticeUntil = 0;
  let bullets = [], particles = [];

  const pcActions = document.getElementById("pc-actions");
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
      const validCore = data && ["space", "planet"].includes(data.world) && data.player &&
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
      data.blackBox ??= { repaired: [] }; data.upgrades ??= [];
      const validProgression = Number.isSafeInteger(data.capsules) && data.capsules >= 0 &&
        Array.isArray(data.creatures) && new Set(data.creatures).size === data.creatures.length &&
        data.creatures.every(id => creatureById.has(id)) &&
        Array.isArray(data.team) && data.team.length <= MAX_TEAM && new Set(data.team).size === data.team.length &&
        data.team.every(id => data.creatures.includes(id)) &&
        data.blackBox && Array.isArray(data.blackBox.repaired) &&
        new Set(data.blackBox.repaired).size === data.blackBox.repaired.length &&
        data.blackBox.repaired.every(id => blackBoxModules.some(module => module.id === id)) &&
        Array.isArray(data.upgrades) && new Set(data.upgrades).size === data.upgrades.length &&
        data.upgrades.every(id => shipUpgrades.some(upgrade => upgrade.id === id));
      if (!validProgression) throw new Error("Salvataggio non valido");
      save = data;
    }
  } catch (_) {
    storageAvailable = false;
    warning("Salvataggio non disponibile: i progressi non saranno conservati.");
  }

  function persist() {
    if (!dirty || !storageAvailable) return;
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
  function areaName() {
    const index = cellAt(save.player.x, save.player.y), col = index % 4, row = Math.floor(index / 4);
    if (save.world === "space") return ["NEBULOSA AZZURRA", "CINTURA DI ASTEROIDI", "ROTTA DI VERDALIA", "CONFINE STELLARE"][row] + ` · ${col + 1}`;
    if (row === 0 && col <= 1) return "DISCARICA PUZZOLENTE";
    if (row <= 1 && col >= 2) return "FORESTA FRIZZANTE";
    if (row >= 2 && col >= 2) return "PALUDE APPICCICOSA";
    return row >= 2 && col <= 1 ? "PIANURE DELLA NAVE" : "COLLINE DI VERDALIA";
  }
  function updateHud() {
    document.getElementById("space-progress").textContent = `${percent("space")}%`;
    document.getElementById("planet-progress").textContent = `${percent("planet")}%`;
    document.getElementById("location").textContent = save.world === "space" ? "UNIVERSO" : "VERDALIA";
    document.getElementById("area-name").textContent = areaName();
    const current = cellAt(save.player.x, save.player.y);
    minimap.replaceChildren(...Array.from({ length: 16 }, (_, index) => {
      const tile = document.createElement("span");
      if (save.visited[save.world].includes(index)) tile.classList.add("visited");
      if (index === current) tile.classList.add("current");
      return tile;
    }));
    minimap.setAttribute("aria-label", `Mappa: ${percent(save.world)}% esplorato. Casella gialla: posizione attuale.`);
  }
  function discover() {
    const cell = cellAt(save.player.x, save.player.y);
    if (!save.visited[save.world].includes(cell)) {
      save.visited[save.world].push(cell); dirty = true; updateHud();
    }
  }
  function flash(text) { notice.textContent = text; notice.hidden = false; noticeUntil = elapsed + 3.5; }
  function openDialog(kicker, title, text) {
    resetJoystick(); dialogOpen = true; blockFire = true;
    pcActions.hidden = true;
    document.getElementById("dialog-kicker").textContent = kicker;
    document.getElementById("dialog-title").textContent = title;
    document.getElementById("dialog-text").textContent = text;
    dialog.hidden = false;
  }
  function closeDialog() { dialogOpen = false; dialog.hidden = true; pcActions.hidden = true; blockFire = true; }
  function nearby() {
    const p = save.player;
    const choices = (save.world === "space" ? spaceSigns : planetSigns).map(sign => ({ ...sign, kind: "sign", distance: Math.hypot(p.x - sign.x, p.y - sign.y), range: 95 }));
    if (save.world === "space") {
      choices.push({ kind: "planet", x: 1080, y: 1000, title: "ATTERRA SU VERDALIA", distance: Math.hypot(p.x - 1080, p.y - 1000), range: 135 });
      for (const planet of distantPlanets) choices.push({ ...planet, kind: "distant", title: `ESAMINA ${planet.name}`, distance: Math.hypot(p.x - planet.x, p.y - planet.y), range: 110 });
    }
    else {
      choices.push({ kind: "ship", x: 950, y: 1280, title: "TORNA NELL'UNIVERSO", distance: Math.hypot(p.x - 950, p.y - 1280), range: 90 });
      for (const relic of relics) if (!save.relics.includes(relic.id)) choices.push({ ...relic, kind: "relic", distance: Math.hypot(p.x - relic.x, p.y - relic.y), range: 80 });
    }
    return choices.filter(item => item.distance <= item.range).sort((a, b) => a.distance - b.distance)[0];
  }
  function activeBonuses() {
    const total = { speed: 0, fireRate: 0, bulletSpeed: 0, captureRange: 0 };
    for (const id of [...save.team, ...save.upgrades]) {
      const source = creatureById.get(id) || shipUpgrades.find(upgrade => upgrade.id === id);
      if (source) for (const [key, value] of Object.entries(source.bonus)) total[key] += value;
    }
    return total;
  }
  function canAfford(cost) { return Object.entries(cost).every(([key, amount]) => save.materials[key] >= amount); }
  function spend(cost) { for (const [key, amount] of Object.entries(cost)) save.materials[key] -= amount; }
  function resourceLines() {
    return Object.entries(materialTypes).map(([key, item]) => `${item.category}: ${save.materials[key]} · ${item.name}`).join("\n");
  }
  function pcText() {
    const repaired = new Set(save.blackBox.repaired);
    const logs = blackBoxModules.filter(module => repaired.has(module.id)).map(module => module.log);
    const team = save.team.map(id => {
      const creature = creatureById.get(id);
      return `${creature.name} (${creature.bonusText})`;
    });
    const hangar = save.creatures.length - save.team.length;
    const bonus = activeBonuses();
    const bonusText = [
      bonus.speed && `velocità +${Math.round(bonus.speed * 100)}%`,
      bonus.fireRate && `ricarica arma -${bonus.fireRate.toFixed(2)} s`,
      bonus.bulletSpeed && `velocità proiettili +${bonus.bulletSpeed}`,
      bonus.captureRange && `portata cattura +${bonus.captureRange}`
    ].filter(Boolean).join(" · ") || "nessun bonus attivo";
    return [
      "PC DI BORDO · SCATOLA NERA DANNEGGIATA",
      `Capsule di contenimento: ${save.capsules}`,
      `Squadra attiva ${team.length}/${MAX_TEAM}: ${team.join(", ") || "vuota"}`,
      `Hangar: ${hangar} creatur${hangar === 1 ? "a" : "e"} in deposito`,
      `Bonus nave/PC: ${bonusText}`,
      "",
      "MODULI — 10 unità del materiale indicato ciascuno",
      ...blackBoxModules.map(module => `${repaired.has(module.id) ? "RIPRISTINATO" : "DANNEGGIATO"} · ${module.name} · ${materialTypes[module.material].category}: ${save.materials[module.material]}/10`),
      "",
      "RIMAPPATURA DEI DATI DEL PASSATO",
      ...shipUpgrades.map((upgrade, index) => `${index + 1}. ${upgrade.name} — ${upgrade.effect}`),
      "",
      "LOG SBLOCCATI",
      ...(logs.length ? logs : ["Nessun log ripristinato. La scatola nera tace, con la grazia di un cadavere."]),
      ...(repaired.size === blackBoxModules.length
        ? ["", "MESSAGGIO FINALE · L'universo non custodiva una risposta: era soltanto materia che fingeva di avere uno scopo.", "«Bellissimo. Ho riparato una scatola per scoprire che non gliene fregava un cazzo.»"]
        : [])
    ].join("\n");
  }
  function pcButton(text, action, disabled = false) {
    const button = document.createElement("button");
    button.className = "pc-action"; button.textContent = text; button.dataset.pcAction = action;
    button.disabled = disabled; button.addEventListener("click", () => performPcAction(action));
    return button;
  }
  function renderPc() {
    document.getElementById("dialog-text").textContent = pcText();
    const buttons = [
      pcButton(`FABBRICA CAPSULA · 1 ${materialTypes.polymer.name} + 1 ${materialTypes.metal.name}`, "craft", !canAfford({ polymer: 1, metal: 1 }))
    ];
    for (const module of blackBoxModules) {
      const repaired = save.blackBox.repaired.includes(module.id);
      buttons.push(pcButton(`RIPRISTINA · ${module.name}`, `repair:${module.id}`, repaired || save.materials[module.material] < 10));
    }
    for (const upgrade of shipUpgrades) {
      const installed = save.upgrades.includes(upgrade.id);
      const unlocked = upgrade.requires.every(id => save.upgrades.includes(id));
      buttons.push(pcButton(`INSTALLA · ${upgrade.name}`, `upgrade:${upgrade.id}`, installed || !unlocked || !canAfford(upgrade.cost)));
    }
    for (const id of save.creatures) {
      const active = save.team.includes(id);
      const creature = creatureById.get(id);
      buttons.push(pcButton(`${active ? "SPOSTA IN HANGAR" : "SCHIERA"} · ${creature.name}`, `team:${id}`, !active && save.team.length >= MAX_TEAM));
    }
    pcActions.replaceChildren(...buttons);
  }
  function openPc() {
    resetJoystick(); dialogOpen = true; blockFire = true;
    document.getElementById("dialog-kicker").textContent = "TERMINALE DI BORDO";
    document.getElementById("dialog-title").textContent = "PC di bordo";
    dialog.hidden = false; pcActions.hidden = false; renderPc();
  }
  function performPcAction(action) {
    if (action === "craft" && canAfford({ polymer: 1, metal: 1 })) {
      spend({ polymer: 1, metal: 1 }); save.capsules++;
    } else if (action.startsWith("repair:")) {
      const module = blackBoxModules.find(entry => entry.id === action.slice(7));
      if (module && !save.blackBox.repaired.includes(module.id) && save.materials[module.material] >= 10) {
        save.materials[module.material] -= 10; save.blackBox.repaired.push(module.id);
      }
    } else if (action.startsWith("upgrade:")) {
      const upgrade = shipUpgrades.find(entry => entry.id === action.slice(8));
      if (upgrade && !save.upgrades.includes(upgrade.id) &&
          upgrade.requires.every(id => save.upgrades.includes(id)) && canAfford(upgrade.cost)) {
        spend(upgrade.cost); save.upgrades.push(upgrade.id);
      }
    } else if (action.startsWith("team:")) {
      const id = action.slice(5);
      if (save.team.includes(id)) save.team = save.team.filter(member => member !== id);
      else if (save.creatures.includes(id) && save.team.length < MAX_TEAM) save.team.push(id);
    }
    dirty = true; persist(); renderPc();
  }
  function nearbyCreature() {
    const p = save.player;
    return creatures.filter(creature => creature.world === save.world && creature.hp > 0 && !save.creatures.includes(creature.id))
      .map(creature => ({ creature, distance: Math.hypot(p.x - creature.x, p.y - creature.y) }))
      .filter(item => item.distance <= 90 + activeBonuses().captureRange)
      .sort((a, b) => a.distance - b.distance)[0];
  }
  function captureCreature() {
    const nearby = nearbyCreature();
    if (!nearby) { flash("TELEMETRIA · Nessuna creatura in portata. Per una volta, il vuoto non è una metafora."); return; }
    const { creature } = nearby;
    if (creature.hp > 1) { flash(`${creature.name} · schermatura biologica instabile. Indeboliscila prima: la capsula non è un cazzo di lazo.`); return; }
    if (save.capsules < 1) { flash("CAPSULE: 0 · Il PC può fabbricarne una con un idrogel e un frammento di scafo."); return; }
    save.capsules--; save.creatures.push(creature.id); creature.hp = 0;
    if (save.team.length < MAX_TEAM) save.team.push(creature.id);
    dirty = true; persist();
    flash(`${creature.name} · ${creature.lore}.\n«${creature.reaction}»`);
  }
  function openInventory() {
    const active = save.team.map(id => creatureById.get(id).name);
    const hangar = save.creatures.filter(id => !save.team.includes(id)).map(id => creatureById.get(id).name);
    const repaired = save.blackBox.repaired.length;
    openDialog("STIVA", "Inventario", `${resourceLines()}\n\nCapsule di cattura: ${save.capsules}\nSquadra attiva (${active.length}/${MAX_TEAM}): ${active.join(", ") || "vuota"}\nHangar: ${hangar.join(", ") || "vuoto"}\n\nScatola Nera: ${repaired}/${blackBoxModules.length} moduli ripristinati\nPotenziamenti installati: ${save.upgrades.length}/${shipUpgrades.length}\nReliquie: ${save.relics.length ? relics.filter(item => save.relics.includes(item.id)).map(item => item.title).join(", ") : "nessuna"}\n\nQuattro categorie di risorse, sei posti in squadra e ancora nessun dannato cassetto per la roba.`);
  }
  function act() {
    if (dialogOpen) { closeDialog(); return; }
    const item = nearby();
    if (!item) { blockFire = false; fire(); return; }
    blockFire = true;
    if (item.kind === "sign") openDialog("CARTELLO", item.title, item.text);
    if (item.kind === "distant") openDialog("PIANETA SCOPERTO", item.name, item.text);
    if (item.kind === "relic") {
      save.relics.push(item.id); dirty = true; persist();
      openDialog("RELIQUIA TROVATA", item.title, item.text + "\n\nIn stiva. La sua funzione resta un mistero, come il motivo per cui mi porto dietro questa roba.");
    }
    if (item.kind === "planet" || item.kind === "ship") {
      save.world = item.kind === "planet" ? "planet" : "space";
      save.player = item.kind === "planet" ? { x: 950, y: 1190 } : { x: 900, y: 1000 };
      save.heading = { x: 0, y: -1 }; bullets = []; resetJoystick();
      dirty = true; discover(); updateHud(); persist();
      flash(item.kind === "planet" ? "VERDALIA · Biosfera attiva. Cerca reliquie e non leccare niente." : "UNIVERSO · Vuoto interstellare, silenzio ontologico. Finalmente, niente colleghi.");
    }
  }
  function press(control) {
    if (control === "start") {
      if (state === "playing") {
        if (dialogOpen) closeDialog();
        resetJoystick(); state = "paused"; persist(); overlay.hidden = false;
        document.getElementById("overlay-title").textContent = "MISSIONE IN PAUSA";
        document.getElementById("overlay-description").textContent = "I tuoi progressi restano salvati su questo dispositivo.";
        document.getElementById("launch").firstChild.textContent = "RIPRENDI ";
      } else {
        state = "playing"; overlay.hidden = true; discover(); updateHud(); persist();
      }
      return;
    }
    if (state !== "playing") return;
    if (control === "a") act();
    else if (control === "capture" && !dialogOpen) captureCreature();
    else if (control === "pc") {
      if (dialogOpen) closeDialog();
      else openPc();
    }
    else if (control === "select") {
      if (dialogOpen) closeDialog();
      else openInventory();
    } else if (control === "b" && !dialogOpen && boost <= 0) boost = 2;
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
  const keyMap = { ArrowUp:"up", w:"up", ArrowDown:"down", s:"down", ArrowLeft:"left", a:"left", ArrowRight:"right", d:"right", z:"a", x:"b", c:"capture", p:"pc", Enter:"start", Shift:"select" };
  window.addEventListener("keydown", event => {
    const control = keyMap[event.key]; if (!control) return;
    event.preventDefault(); if (!activeKeys.has(event.key)) { activeKeys.add(event.key); acquire(control, keys); }
  });
  window.addEventListener("keyup", event => {
    const control = keyMap[event.key]; if (control && activeKeys.delete(event.key)) { event.preventDefault(); release(control, keys); }
  });
  function clearInput() {
    held.clear(); keys.clear(); pointers.clear(); activeKeys.clear(); buttonPointers.forEach(active => active.clear());
    resetJoystick(); blockFire = false; document.querySelectorAll(".is-pressed").forEach(button => button.classList.remove("is-pressed"));
    persist();
    if (state === "playing") press("start");
  }
  window.addEventListener("blur", clearInput);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearInput(); });
  window.addEventListener("pagehide", persist);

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
  function update(dt) {
    elapsed += dt;
    if (!notice.hidden && elapsed > noticeUntil) notice.hidden = true;
    if (state !== "playing" || dialogOpen) return;
    boost = Math.max(0, boost - dt); shot -= dt; saveClock += dt;
    const keyboardX = Number(held.has("right")) - Number(held.has("left")), keyboardY = Number(held.has("down")) - Number(held.has("up"));
    const length = Math.hypot(keyboardX, keyboardY);
    const dx = length ? keyboardX / length : stickX, dy = length ? keyboardY / length : stickY;
    const magnitude = Math.hypot(dx, dy), speed = (boost > 1.75 ? 450 : 215) * (1 + activeBonuses().speed);
    if (magnitude > 0) {
      save.player.x = Math.max(25, Math.min(SIZE - 25, save.player.x + dx * speed * dt));
      save.player.y = Math.max(25, Math.min(SIZE - 25, save.player.y + dy * speed * dt));
      save.heading = { x: dx / magnitude, y: dy / magnitude }; dirty = true; discover();
    }
    const item = nearby(), target = nearbyCreature();
    interaction.hidden = !item && !target;
    if (item) interaction.textContent = `A · ${item.kind === "sign" ? "LEGGI CARTELLO" : item.kind === "relic" ? "RACCOGLI RELIQUIA" : item.title}`;
    else if (target) interaction.textContent = target.creature.hp > 1 ? `A · INDEBOLISCI ${target.creature.name}` : `C · CATTURA ${target.creature.name}`;
    if (held.has("a") && !blockFire && !item) fire();
    for (const bullet of bullets) {
      bullet.x += bullet.vx * dt; bullet.y += bullet.vy * dt; bullet.life -= dt;
      for (const rock of rocks) {
        if (rock.world !== save.world || save.destroyed.includes(rock.id)) continue;
        if (Math.hypot(bullet.x - rock.x, bullet.y - rock.y) < rock.size + 5) {
          bullet.life = 0; save.destroyed.push(rock.id);
          const resource = rock.material;
          save.materials[resource]++; dirty = true; persist();
          burst(rock.x, rock.y, materialTypes[resource].color);
          const found = materialTypes[resource];
          flash(`+1 ${found.category} · ${found.name}: ${found.lore}.\n«${found.reaction}»`); break;
        }
      }
      if (bullet.life <= 0) continue;
      for (const creature of creatures) {
        if (creature.world !== save.world || creature.hp <= 1 || save.creatures.includes(creature.id)) continue;
        if (Math.hypot(bullet.x - creature.x, bullet.y - creature.y) < 27) {
          bullet.life = 0; creature.hp = 1;
          burst(creature.x, creature.y, creature.color);
          flash(`${creature.name} · integrità biometrica ridotta. Premi C con una capsula: prova a non mancare il bersaglio, fenomeno.`);
          break;
        }
      }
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
    ctx.shadowColor = creature.color; ctx.shadowBlur = 14;
    circle(0, 0, 22, creature.color);
    circle(-12, -9, 8, creature.color); circle(12, -9, 8, creature.color);
    ctx.shadowBlur = 0; circle(-7, -3, 3, "#17313b"); circle(7, -3, 3, "#17313b");
    ctx.fillStyle = "#17313b"; ctx.fillRect(-18, -35, 36, 5);
    ctx.fillStyle = "#9effa6"; ctx.fillRect(-18, -35, 36 * creature.hp / creature.maxHp, 5);
    ctx.restore(); label(creature.name.toUpperCase(), creature.x, creature.y - 43, creature.color);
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
      ctx.save(); ctx.translate(1080, 1000);
      circle(0, 0, 83, "#b1f0a3"); circle(-14, -14, 72, "#6ec799"); circle(-30, -28, 23, "#a2e3a8");
      ctx.strokeStyle = "#e3ffd3aa"; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(0, 0, 111, 28, -.25, 0, Math.PI); ctx.stroke();
      ctx.restore(); label("VERDALIA", 1080, 900, "#f5ffd2");
      for (const planet of distantPlanets) {
        circle(planet.x, planet.y, planet.radius, planet.color);
        circle(planet.x - 17, planet.y - 20, planet.radius * .2, "#fff5d144");
        label(planet.name, planet.x, planet.y - planet.radius - 16, "#f5ffd2");
      }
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
      ship(950, 1280); label("NAVE · A PER DECOLLARE", 950, 1345, "#fff4b6");
      for (const relic of relics) if (!save.relics.includes(relic.id)) {
        ctx.save(); ctx.translate(relic.x, relic.y); ctx.rotate(elapsed * .8);
        shape([[0,-19],[16,0],[0,19],[-16,0]], "#ffe89c", "#a87154", 3); ctx.restore();
        label("RELIQUIA", relic.x, relic.y - 30, "#fff4b6");
      }
    }
    for (const rock of rocks) if (rock.world === save.world && !save.destroyed.includes(rock.id)) drawRock(rock);
    for (const creature of creatures) if (creature.world === save.world && creature.hp > 0 && !save.creatures.includes(creature.id)) drawCreature(creature);
    for (const sign of save.world === "space" ? spaceSigns : planetSigns) drawSign(sign);
    for (const bullet of bullets) {
      ctx.save(); ctx.shadowColor = "#ffe092"; ctx.shadowBlur = 14; ctx.strokeStyle = "#fff4b8"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(bullet.x, bullet.y); ctx.lineTo(bullet.x - bullet.vx * .025, bullet.y - bullet.vy * .025); ctx.stroke(); ctx.restore();
    }
    for (const p of particles) { ctx.globalAlpha = Math.min(1, p.life * 2); circle(p.x, p.y, 4, p.color); }
    ctx.globalAlpha = 1;
    const angle = Math.atan2(save.heading.y, save.heading.x) + Math.PI / 2;
    if (save.world === "space") ship(save.player.x, save.player.y, angle);
    else explorer(save.player.x, save.player.y, angle);
    ctx.restore();
  }
  function frame(timestamp) {
    const dt = last ? Math.min((timestamp - last) / 1000, .05) : 0;
    last = timestamp; update(dt); drawWorld(); requestAnimationFrame(frame);
  }
  updateHud(); requestAnimationFrame(frame);
})();
