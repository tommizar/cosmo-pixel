const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "game.js"), "utf8");
const dialogueSource = fs.readFileSync(path.join(__dirname, "..", "dialogue.js"), "utf8");
const indexSource = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const key = "cosmo-pixel-rpg-v1";

function fixture(world, x, y, extra = {}) {
  return {
    world, player: { x, y }, heading: { x: 0, y: -1 },
    visited: { space: [], planet: [] }, destroyed: [], relics: [],
    materials: { polymer: 0, metal: 0, crystal: 0, isotope: 0 },
    capsules: 0, creatures: [], team: [], blackBox: { repaired: [] }, upgrades: [], ...extra
  };
}
function planetFixture(id, system, extra = {}) {
  return fixture("planet", 1190, 1660, {
    ...extra,
    exploration: {
      system, planet: id, systems: system === "origine" ? ["origine"] : ["origine", system],
      planets: [id], echoes: [], scans: [], nodes: {},
      spaceAreas: { origine: [] }, planetAreas: { [id]: [] }, returnPosition: { x: 900, y: 1000 }
    }
  });
}
function blackBoxFixture(repaired = []) {
  return {
    schema: 2, repaired, legacyRepaired: [],
    delivered: { stasis: 0, telemetry: 0, optics: 0, memory: 0 },
    cells: Object.fromEntries(["stasis", "telemetry", "optics", "memory"].map(id => [id, Array(9).fill(false)]))
  };
}

function game(initial, shared = {}, options = {}) {
  if (initial) shared[key] = JSON.stringify(initial);
  const nodes = new Map(), events = new Map();
  class Element {
    constructor(id = "") {
      this.id = id; this.hidden = false; this.textContent = ""; this.dataset = {}; this.className = "";
      this.style = { setProperty() {} }; this.listeners = new Map(); this.firstChild = { textContent: "" };
      this.classes = new Set();
      this.classList = {
        add: (...names) => {
          const current = new Set(String(this.className).split(/\s+/).filter(Boolean));
          names.forEach(name => { this.classes.add(name); current.add(name); });
          this.className = [...current].join(" ");
        },
        remove: (...names) => {
          const current = new Set(String(this.className).split(/\s+/).filter(Boolean));
          names.forEach(name => { this.classes.delete(name); current.delete(name); });
          this.className = [...current].join(" ");
        }
      };
    }
    addEventListener(type, fn) { this.listeners.set(type, fn); }
    setAttribute(name, value) { this[name] = value; }
    replaceChildren(...children) { this.children = children; }
    append(...children) { this.children = [...(this.children || []), ...children]; }
    click() { this.listeners.get("click")?.({ target: this }); }
    hasPointerCapture() { return false; }
    getBoundingClientRect() { return { left: 0, top: 0, width: 114, height: 114 }; }
  }
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, new Element(id));
    return nodes.get(id);
  }
  const gradient = { addColorStop() {} };
  node("dialog").hidden = true;
  const ctx = new Proxy({}, { get: (target, property) => target[property] || (property === "createRadialGradient" ? () => gradient : () => {}), set: (target, property, value) => (target[property] = value, true) });
  node("game").getContext = () => ctx;
  const document = {
    hidden: false, getElementById: id => id === "map-player" ? descendants(node("minimap")).find(item => item.id === id) || null : node(id),
    createElement: () => new Element(), createElementNS: () => new Element(),
    querySelector: () => null, querySelectorAll: () => [],
    addEventListener: (type, fn) => events.set("document:" + type, fn)
  };
  node("battle-scene").hidden = true;
  const localStorage = {
    get length() { return Object.keys(shared).filter(name => name !== "__reload").length; },
    key: index => Object.keys(shared).filter(name => name !== "__reload")[index] ?? null,
    getItem: name => shared[name] || null,
    setItem: (name, value) => { shared[name] = value; },
    removeItem: name => { delete shared[name]; }
  };
  let callback, time = 0;
  const window = {
    devicePixelRatio: 1,
    addEventListener: (type, fn) => events.set(type, fn),
    AudioContext: options.AudioContext,
    location: { reload() { shared.__reload = (shared.__reload || 0) + 1; } },
    CosmoMusic: { create: () => options.music || { start() {}, stop() {}, setVolume() {} } }
  };
  const math = Object.create(Math);
  math.random = options.random || (() => .45);
  const sandbox = { document, window, localStorage, innerWidth: 390, innerHeight: 844, Math: math, Number, JSON, Set, Map, Array, Error,
    requestAnimationFrame: fn => { callback = fn; } };
  vm.runInNewContext(dialogueSource, sandbox);
  vm.runInNewContext(source, sandbox);
  function frame(count = 1) { for (let i = 0; i < count; i++) { time += 50; callback(time); } }
  function press(keyName) {
    const event = { key: keyName, preventDefault() {} };
    events.get("keydown")(event); events.get("keyup")(event);
  }
  function start() { press("Enter"); frame(2); }
  return { node, frame, press, start, shared, document, events, window, saved: () => JSON.parse(shared[key]) };
}

function clickPcAction(g, action) {
  const button = findAction(g, action);
  assert.ok(button, `missing PC action: ${action}`);
  button.listeners.get("click")();
}
function descendants(element) {
  return [element, ...(element.children || []).flatMap(descendants)];
}
function findAction(g, action) {
  return [g.node("pc-actions"), g.node("module-content"), g.node("map-view")].flatMap(descendants).find(item => item.dataset.pcAction === action);
}
function contentText(element) {
  return descendants(element).map(item => item.textContent).join("\n");
}
function battleAction(g, action) {
  if (!g.node("pc-actions").children?.length) g.frame(26);
  if (action === "attack") {
    battleAction(g, "fight");
    battleAction(g, "move:0");
    g.frame(52);
    return;
  }
  if (action === "weak") {
    for (let i = 0; i < 30; i++) {
      const current = Number(g.node("opponent-hp-value").textContent.split("/")[0]);
      const threshold = Number(g.node("dialog-text").textContent.match(/Cattura: 1–(\d+)/)?.[1]);
      if (current <= threshold) return;
      battleAction(g, "attack");
    }
    assert.fail("Soglia di cattura non raggiunta");
  }
  if (action === "capture" || action.startsWith("switch:")) {
    if (g.node("pc-actions").children?.some(item => item.dataset.battleAction === "bag")) battleAction(g, "bag");
  }
  const button = g.node("pc-actions").children.find(item => item.dataset.battleAction === action);
  assert.ok(button, `missing battle action: ${action}`);
  button.listeners.get("click")();
  if (action.startsWith("switch:")) g.frame(52);
}
function chooseCapsule(g) {
  battleAction(g, "capture");
  g.press("z");
}

test("A legge i cartelli e non apre il PC durante o subito dopo la lettura", () => {
  const g = game(fixture("space", 800, 1000));
  g.start(); g.press("z");
  assert.equal(g.node("dialog").hidden, false);
  assert.equal(g.node("dialog-title").textContent, "Benvenuti nel settore");
  g.press("p"); g.press("Enter");
  assert.equal(g.node("dialog-title").textContent, "Benvenuti nel settore");
  g.frame(8); g.press("z");
  assert.equal(g.node("dialog").hidden, true);
  g.press("p");
  assert.equal(g.node("dialog").hidden, true);
  g.frame(8); g.press("p");
  assert.equal(g.node("dialog-title").textContent, "POTENZIAMENTI");
  assert.equal(g.saved().materials.metal, 0);
});

test("atterraggio, ritorno nello spazio e progressi sono persistenti", () => {
  const g = game(fixture("space", 970, 1000));
  g.start(); g.press("z");
  assert.equal(g.saved().world, "planet");
  assert.equal(g.node("planet-progress").textContent, "6%");
  g.press("z");
  assert.equal(g.saved().world, "space");
  const restored = game(null, g.shared);
  restored.start();
  assert.equal(restored.node("planet-progress").textContent, "6%");
});

test("reliquie uniche e inventario sopravvivono al riavvio", () => {
  const g = game(fixture("planet", 1430, 1375));
  g.start(); g.press("z");
  assert.equal(g.node("dialog-title").textContent, "Biopolimero Trollide");
  assert.match(g.node("dialog-text").textContent, /Caccole di Troll/);
  assert.deepEqual(g.saved().relics, ["relic-troll"]);
  const restored = game(null, g.shared);
  restored.start(); restored.press("Shift");
  assert.ok(restored.node("pc-actions").children.some(item => item.innerHTML.includes("Biopolimero Trollide")));
  restored.press("Shift"); restored.press("z");
  assert.equal(restored.node("dialog").hidden, true);
  assert.deepEqual(restored.saved().relics, ["relic-troll"]);
});

test("i proiettili distruggono oggetti e assegnano materiali diversi", () => {
  const g = game(fixture("space", 800, 700, { heading: { x: 0, y: 1 } }));
  g.start(); g.press("z"); g.frame(20);
  assert.equal(g.saved().materials.metal, 1);
  assert.ok(g.saved().destroyed.includes("space-first"));

  const rare = game(fixture("planet", 853, 1250, { heading: { x: 0, y: 1 } }));
  rare.start(); rare.press("z"); rare.frame(20);
  assert.equal(rare.saved().materials.crystal, 1);
  assert.ok(rare.saved().destroyed.includes("planet-2-1-2"));
});

test("il sedicesimo settore porta la percentuale al 100%", () => {
  const visited = Array.from({ length: 15 }, (_, i) => i);
  const g = game(fixture("space", 1750, 1750, { visited: { space: visited, planet: [] } }));
  g.start();
  assert.equal(g.node("space-progress").textContent, "100%");
  assert.equal(g.saved().visited.space.length, 16);
  const planet = game(fixture("planet", 1750, 1750, { visited: { space: [], planet: visited } }));
  planet.start();
  assert.equal(planet.node("planet-progress").textContent, "100%");
  assert.equal(planet.saved().visited.planet.length, 16);
});

test("i cartelli di Verdalia sono interattivi e Ruggine è visitabile", () => {
  const planet = game(fixture("planet", 420, 480));
  planet.start(); planet.press("z");
  assert.equal(planet.node("dialog-title").textContent, "Discarica Puzzolente");
  assert.match(planet.node("dialog-text").textContent, /decomposizione entropica/i);
  assert.match(planet.node("dialog-text").textContent, /cartello in culo/i);
  assert.ok(!planet.node("dialog-text").textContent.includes("\n"));
  planet.press("Enter");
  assert.ok(!planet.node("dialog").className.includes("pc-mode"));
  planet.press("x");
  planet.press("Enter");
  assert.ok(!planet.node("dialog").className.includes("pc-mode"));
  const space = game(fixture("space", 1600, 460));
  space.start(); space.press("z");
  assert.equal(space.saved().world, "planet");
  assert.equal(space.saved().exploration.planet, "ruggine");
});

test("la raccolta di materiali mostra un feedback breve con la reazione del protagonista", () => {
  const scrap = game(fixture("space", 800, 700, { heading: { x: 0, y: 1 } }));
  scrap.start(); scrap.press("z"); scrap.frame(20);
  assert.match(scrap.node("notice").textContent, /Frammenti di scafo/i);
  assert.match(scrap.node("notice").textContent, /non fa schifo/i);

  const crystal = game(fixture("planet", 853, 1250, { heading: { x: 0, y: 1 } }));
  crystal.start(); crystal.press("z"); crystal.frame(20);
  assert.match(crystal.node("notice").textContent, /Ottica a reticolo/i);
  assert.match(crystal.node("notice").textContent, /cazzo/i);
});

test("intro nuova partita a tre schede: avanzamento, salto e salvataggio", () => {
  const g = game();
  g.start();
  assert.equal(g.node("dialog-title").textContent, "COSMO PIXEL");
  assert.match(g.node("dialog-text").textContent, /Esplora universi\. Cattura fauna\. Ricostruisci il Kernel\./);
  assert.equal(g.saved().introSeen, false);
  const interrupted = game(null, g.shared);
  interrupted.start();
  assert.equal(interrupted.node("dialog-title").textContent, "COSMO PIXEL");
  clickPcAction(g, "intro:next");
  assert.match(g.node("dialog-title").textContent, /NYXIE · SLOT 1/);
  assert.match(g.node("dialog-text").textContent, /nyxie_0/);
  clickPcAction(g, "intro:next");
  assert.match(g.node("dialog-text").textContent, /MUOVI · A conferma\/interagisci · B indietro\/chiudi/);
  clickPcAction(g, "intro:skip");
  assert.equal(g.saved().introSeen, true);
  assert.equal(g.node("dialog").hidden, true);
  const restored = game(null, g.shared);
  restored.start();
  assert.equal(restored.node("dialog").hidden, true);
  const legacy = game(fixture("space", 800, 1000));
  legacy.start();
  assert.equal(legacy.node("dialog").hidden, true);
});

test("START apre hub, diario, squadra e impostazioni con volume persistente", () => {
  const g = game(fixture("space", 800, 1000, {
    materials: { polymer: 3, metal: 0, crystal: 0, isotope: 0 },
    blackBox: { repaired: ["telemetry"] }, capsules: 2
  }));
  g.start(); g.press("Enter");
  for (const action of ["hub:pc", "atlas", "hub:journal", "hub:team", "hub:settings"]) assert.ok(findAction(g, action));
  clickPcAction(g, "hub:journal");
  assert.match(g.node("dialog-text").textContent, /Stasi & Sintesi: 0\/9 celle/);
  assert.match(g.node("dialog-text").textContent, /Telemetria Scafo: 0\/9 celle/);
  assert.match(g.node("dialog-text").textContent, /vecchio log archiviato, non decifrato/);
  assert.doesNotMatch(g.node("dialog-text").textContent, /LOG 02|MESSAGGIO FINALE/);
  clickPcAction(g, "hub:menu"); clickPcAction(g, "hub:team");
  assert.ok(findAction(g, "section:team"));
  g.press("Enter"); clickPcAction(g, "hub:settings");
  clickPcAction(g, "settings:sfx");
  const slider = descendants(g.node("pc-actions")).find(item => item.type === "range");
  slider.value = "25"; slider.listeners.get("input")();
  assert.equal(g.saved().settings.sfx, false);
  assert.equal(g.saved().settings.volume, .25);
  const restored = game(null, g.shared); restored.start(); restored.press("Enter"); clickPcAction(restored, "hub:settings");
  assert.match(findAction(restored, "settings:sfx").textContent, /DISATTIVO/);
  assert.equal(descendants(restored.node("pc-actions")).find(item => item.type === "range").value, "25");
});

test("impostazioni SFX e volume controllano realmente gli effetti", () => {
  const tones = [], levels = [];
  class AudioContext {
    constructor() { this.state = "running"; this.currentTime = 0; this.destination = {}; }
    createOscillator() {
      return { frequency: {}, connect() {}, start() { tones.push(true); }, stop() {} };
    }
    createGain() {
      return { connect() {}, gain: { setValueAtTime(value) { levels.push(value); }, exponentialRampToValueAtTime() {} } };
    }
  }
  const g = game(fixture("space", 800, 1000), {}, { AudioContext });
  g.start(); g.press("Enter");
  assert.equal(tones.length, 1);
  assert.equal(levels[0], .04);
  clickPcAction(g, "hub:settings"); clickPcAction(g, "settings:sfx");
  clickPcAction(g, "hub:menu");
  assert.equal(tones.length, 1);
  clickPcAction(g, "hub:settings"); clickPcAction(g, "settings:sfx");
  assert.equal(tones.length, 2);
  const slider = descendants(g.node("pc-actions")).find(item => item.type === "range");
  slider.value = "25"; slider.listeners.get("input")();
  clickPcAction(g, "hub:menu");
  assert.equal(levels.at(-1), .02);
  clickPcAction(g, "hub:settings");
  const muted = descendants(g.node("pc-actions")).find(item => item.type === "range");
  muted.value = "0"; muted.listeners.get("input")();
  clickPcAction(g, "hub:menu");
  assert.equal(tones.length, 3);
});

test("musica parte dopo interazione, segue volume e impostazione persistente", () => {
  const calls = [];
  const music = {
    start: track => calls.push(["start", track]),
    stop: () => calls.push(["stop"]),
    setVolume: value => calls.push(["volume", value])
  };
  const g = game(fixture("space", 800, 1000, { settings: { sfx: false, volume: .4 } }), {}, { music });
  assert.deepEqual(calls, [["volume", .4]]);
  g.events.get("document:pointerdown")();
  assert.deepEqual(calls.at(-1), ["start", "main"]);
  g.start(); g.press("Enter"); clickPcAction(g, "hub:settings");
  assert.equal(g.saved().settings.music, true);
  clickPcAction(g, "settings:music");
  assert.deepEqual(calls.at(-1), ["stop"]);
  assert.equal(g.saved().settings.music, false);
  const slider = descendants(g.node("pc-actions")).find(item => item.type === "range");
  slider.value = "25"; slider.listeners.get("input")();
  assert.deepEqual(calls.at(-1), ["volume", .25]);
  g.events.get("document:pointerdown")();
  assert.deepEqual(calls.at(-1), ["volume", .25]);
  const mutedRestore = game(null, g.shared);
  mutedRestore.start(); mutedRestore.press("Enter"); clickPcAction(mutedRestore, "hub:settings");
  assert.match(findAction(mutedRestore, "settings:music").textContent, /DISATTIVA/);
  clickPcAction(g, "settings:music");
  assert.deepEqual(calls.at(-1), ["start", "main"]);
  g.document.hidden = true; g.events.get("document:visibilitychange")();
  assert.deepEqual(calls.at(-1), ["stop"]);
  g.document.hidden = false; g.events.get("document:visibilitychange")();
  assert.deepEqual(calls.at(-1), ["start", "main"]);
  const restored = game(null, g.shared);
  restored.start(); restored.press("Enter"); clickPcAction(restored, "hub:settings");
  assert.match(findAction(restored, "settings:music").textContent, /ATTIVA/);
});

test("A estrae direttamente una risorsa e la rimuove permanentemente", () => {
  const g = game(fixture("space", 120, 156));
  g.start(); g.press("z");
  assert.equal(g.saved().materials.polymer, 1);
  assert.ok(g.saved().destroyed.includes("space-0-0-0"));
  assert.match(g.node("notice").textContent, /Idrogel di sintesi/);
  g.press("z");
  assert.equal(g.saved().materials.polymer, 1);
});

test("Nyxie è lo slot iniziale fisso, migra nei vecchi salvataggi e risponde al tocco", () => {
  const fresh = game();
  fresh.start();
  assert.deepEqual(fresh.saved().team, ["nyxie_0"]);
  const legacy = fixture("planet", 1190, 1660, { creatures: ["ronzio"], team: ["ronzio"] });
  const g = game(legacy);
  g.start();
  assert.deepEqual(g.saved().team, ["nyxie_0", "ronzio"]);
  assert.equal(g.saved().creatures.includes("nyxie_0"), false);
  g.node("game").listeners.get("pointerdown")({
    clientX: 57, clientY: 57, isPrimary: true, preventDefault() {}
  });
  assert.equal(g.node("notice").hidden, false);
  assert.ok(g.node("notice").textContent.length > 0);
  assert.ok(g.node("notice").classes.has("notice-nyxie"));
  g.press("p"); clickPcAction(g, "section:team");
  assert.equal(findAction(g, "team:nyxie_0").disabled, true);
  assert.match(contentText(g.node("pc-actions")), /HP 90 · cattura — · Arco di scarto \/ Ping di telemetria/);
  clickPcAction(g, "team:nyxie_0");
  assert.deepEqual(g.saved().team, ["nyxie_0", "ronzio"]);
});

test("la prossimità, C e un colpo non ingaggiano creature; A le ingaggia", () => {
  const g = game(fixture("planet", 1190, 1660, { capsules: 1 }));
  g.start(); g.frame(50); g.press("c");
  assert.equal(g.node("dialog").hidden, true);
  assert.deepEqual(g.saved().seen, []);
  g.press("z");
  assert.equal(g.node("dialog-kicker").textContent, "TURNO · TELEMETRIA ALLEATA");
  assert.equal(g.node("battle-scene").dataset.player, "nyxie_0");
  assert.deepEqual(g.node("pc-actions").children.filter(item => item.dataset.battleAction).map(item => item.dataset.battleAction),
    ["fight", "bag", "flee"]);
  assert.equal(g.node("notice").textContent, "Ottimo, l'ombra arriva prima del culo. Qui il lag ha messo su famiglia.");
  const shot = game(fixture("planet", 1190, 1530, { heading: { x: 0, y: 1 } }));
  shot.start(); shot.press("z"); shot.frame(20);
  assert.equal(shot.node("dialog").hidden, true);
  assert.deepEqual(shot.saved().seen, []);
});

test("START sospende la battaglia e riprende senza perdere HP o alterare la squadra", () => {
  const team = ["nyxie_0", "ronzio"];
  const g = game(fixture("planet", 1190, 1660, { creatures: team, team, capsules: 1 }));
  g.start(); g.press("z"); battleAction(g, "attack");
  const battleText = g.node("dialog-text").textContent;
  g.press("Enter"); clickPcAction(g, "hub:team");
  assert.equal(findAction(g, "team:ronzio").disabled, true);
  clickPcAction(g, "team:ronzio");
  assert.deepEqual(g.saved().team, team);
  g.press("Enter"); clickPcAction(g, "hub:resume");
  assert.equal(g.node("dialog-text").textContent, battleText);
  battleAction(g, "weak"); chooseCapsule(g);
  assert.ok(g.saved().creatures.includes("nakrion"));
});

test("la velocità decide il primo turno e l'apertura mostra intro e apparizione", () => {
  const g = game(planetFixture("ruggine", "origine"));
  g.start(); g.press("z");
  assert.equal(g.node("opponent-level").textContent, "LV 03");
  assert.equal(g.node("player-level").textContent, "LV 02");
  assert.equal(g.node("battle-scene").dataset.turn, "player");
  assert.match(g.node("dialog-text").textContent, /Appare Varkhêl/);
  assert.equal(g.node("notice").textContent, "Una chiesa con l'alito pesante. Tieni, una mentina.");
  assert.ok(g.node("notice").classes.has("notice-compact"));
  g.frame(72);
  assert.equal(g.node("notice").textContent, "Appare Varkhêl selvatico.");
});

test("il dizionario di Nyxie copre i tag, gli alias e le varianti su una sola riga", () => {
  const sandbox = { window: {} };
  vm.runInNewContext(dialogueSource, sandbox);
  const dialogue = sandbox.window.CosmoCreatureDialogue;
  assert.deepEqual([...Object.keys(dialogue.contextualReactions)].sort(), ["accogliente", "dark", "pauroso", "strano"]);
  for (const lines of Object.values(dialogue.contextualReactions)) {
    assert.ok(Array.isArray(lines));
    assert.equal(lines.length, 3);
    assert.ok(lines.every(line => typeof line === "string" && !/[\r\n]/.test(line)));
  }
  assert.equal(dialogue.introLinesByCreatureId.veli, dialogue.introLinesByCreatureId.velox);
  assert.notEqual(dialogue.introLinesByCreatureId.velum, dialogue.introLinesByCreatureId.velox);
  assert.equal(dialogue.introLinesByRole.Difensore, "Altra lamiera convinta di essere immortale. Vediamo quanto regge il lamierino.");
  assert.equal(dialogue.introLinesByRole.Controllo, dialogue.introLinesByRole.Disturbo);
  assert.equal(dialogue.introLinesByRole.Sabotatore, "Questo ha già puntato il registro di sistema. Sparagli prima che faccia danni.");
  assert.equal(dialogue.defaultIntroLine, "Che razza di bestia è questa??");
  assert.ok(Object.values(dialogue.introLinesByCreatureId).every(line => !/[\r\n]/.test(line)));
});

test("i depositi forniscono tutte e quattro le categorie tecnologiche", () => {
  const targets = [
    { x: 60, y: 110, heading: { x: 1, y: 0 }, material: "polymer" },
    { x: 199, y: 277, heading: { x: 1, y: 0 }, material: "metal" },
    { x: 398, y: 210, heading: { x: 0, y: -1 }, material: "crystal" },
    { x: 659, y: 341, heading: { x: 0, y: -1 }, material: "isotope" }
  ];
  for (const target of targets) {
    const g = game(fixture("space", target.x, target.y, { heading: target.heading }));
    g.start(); g.press("z"); g.frame(5);
    assert.equal(g.saved().materials[target.material], 1, `${target.material} deposit`);
  }
});

test("i salvataggi legacy migrano i materiali senza perdere i progressi", () => {
  const legacy = fixture("space", 910, 770, { materials: { scrap: 7, crystal: 3 } });
  const g = game(legacy);
  g.start();
  assert.equal(g.saved().materials.metal, 7);
  assert.equal(g.saved().materials.crystal, 3);
  assert.equal(g.saved().materials.polymer, 0);
  assert.equal(g.saved().player.x, 910);
});

test("quantità generiche e completamenti legacy non sbloccano log o messaggio finale", () => {
  const g = game(fixture("space", 800, 1000, {
    materials: { polymer: 40, metal: 40, crystal: 40, isotope: 40 },
    blackBox: { repaired: ["stasis", "telemetry", "optics", "memory"] }
  }));
  g.start(); g.press("p");
  clickPcAction(g, "section:tree");
  clickPcAction(g, "kernel:module:stasis");
  clickPcAction(g, "module:stasis");
  assert.match(contentText(g.node("module-content")), /celle 0\/9/);
  assert.match(contentText(g.node("module-content")), /LOG SIGILLATO/);
  assert.doesNotMatch(contentText(g.node("module-content")), /LOG 01 ·/);
  g.node("module-close").listeners.get("click")();
  clickPcAction(g, "core");
  assert.match(contentText(g.node("module-content")), /vecchio completamento archiviato/);
  assert.doesNotMatch(contentText(g.node("module-content")), /MESSAGGIO FINALE|LOG 01 ·/);
  assert.equal(g.saved().blackBox.repaired.length, 0);
  assert.deepEqual(g.saved().blackBox.legacyRepaired, ["stasis", "telemetry", "optics", "memory"]);
});

test("nove celle richiedono componenti consegnati e ricerca prima di decifrare i log", () => {
  const systems = ["origine", "soglia", "specchio", "abisso"];
  const sectors = systems.flatMap(id => [`${id}:1`, `${id}:2`]);
  const planetIds = ["verdalia", "ruggine", "lunarga", "cineria", "vetria", "talassa", "brina", "umbra", "ferrox", "sidera", "mirida", "nexia", "opalia", "silice", "orbis", "tenebra", "albedo", "caligo", "sutura", "esca"];
  const creatures = [
    "nakrion", "varkhel", "aurexis", "dromm", "ishkara", "ooblith", "nivorath", "velum", "grumoth", "thessyr", "khepruun", "zalmyr", "veli", "troll",
    "cabla", "vapor", "nebula", "valvola", "monolito", "fulgur", "nexum_omega", "primum_cor"
  ];
  const state = fixture("space", 800, 1000, {
    materials: { polymer: 10, metal: 10, crystal: 10, isotope: 10 },
    creatures, seen: creatures, team: creatures.slice(0, 6), relics: planetIds.map(id => `relic-core:${id}`),
    exploration: {
      system: "origine", planet: "verdalia", systems, planets: planetIds, echoes: systems, scans: planetIds,
      nodes: Object.fromEntries(planetIds.map(id => [id, 2])),
      spaceAreas: Object.fromEntries(systems.map(id => [id, [0]])),
      planetAreas: Object.fromEntries(planetIds.map(id => [id, [0]])),
      returnPosition: { x: 900, y: 1000 }, sector: "origine:1", sectors,
      sectorAreas: Object.fromEntries(sectors.map(id => [id, [0]])), bodies: [], bodyAreas: {}, body: null
    }
  });
  const g = game(state); g.start(); g.press("p");
  clickPcAction(g, "section:tree");
  for (const id of ["stasis", "telemetry", "optics", "memory"]) {
    clickPcAction(g, `kernel:module:${id}`);
    clickPcAction(g, `module:${id}`);
    for (let i = 0; i < 4; i++) clickPcAction(g, `deliver:${id}`);
    assert.match(contentText(g.node("module-content")), /9\/9 · MODULO DECIFRATO/);
    assert.match(contentText(g.node("module-content")), /LOG 0[1-4] ·/);
    assert.equal(g.saved().blackBox.cells[id].filter(Boolean).length, 9);
    g.node("module-close").listeners.get("click")();
    clickPcAction(g, "section:tree");
  }
  assert.deepEqual(g.saved().materials, { polymer: 0, metal: 0, crystal: 0, isotope: 0 });
  clickPcAction(g, "core");
  assert.match(contentText(g.node("module-content")), /MESSAGGIO FINALE/);
  assert.match(contentText(g.node("module-content")), /non custodiva una risposta/i);
});

test("reset salvataggio richiede una seconda conferma esplicita", () => {
  const shared = {
    [key]: JSON.stringify(fixture("space", 800, 1000, { creatures: ["lume"], team: ["lume"] })),
    "cosmo-pixel-map-v1": "old-map", "cosmo-pixel-cache": "old-cache", unrelated: "keep"
  };
  const g = game(null, shared);
  g.start(); g.press("Enter"); clickPcAction(g, "hub:settings");
  clickPcAction(g, "settings:reset:begin");
  assert.ok(findAction(g, "settings:reset:confirm"));
  assert.ok(findAction(g, "settings:reset:cancel"));
  assert.ok(g.shared[key]);
  clickPcAction(g, "settings:reset:confirm");
  assert.equal(g.shared[key], undefined);
  assert.equal(g.shared["cosmo-pixel-map-v1"], undefined);
  assert.equal(g.shared["cosmo-pixel-cache"], undefined);
  assert.equal(g.shared.unrelated, "keep");
  assert.equal(g.shared.__reload, 1);
  g.events.get("pagehide")?.();
  assert.equal(g.shared[key], undefined);
  const fresh = game(null, g.shared);
  fresh.start();
  assert.deepEqual(fresh.saved().team, ["nyxie_0"]);
  assert.deepEqual(fresh.saved().creatures, []);
  assert.equal(fresh.saved().introSeen, false);
});

test("la percentuale mostrata in superficie è il completamento totale del pianeta", () => {
  const g = game(planetFixture("verdalia", "origine"));
  g.start();
  assert.match(g.node("planet-completion").textContent, /VERDALIA · \d+%/);
  assert.equal(g.node("planet-completion").hidden, false);
  assert.match(g.node("planet-progress").textContent, /^\d+%$/);
});

test("la musica passa alla traccia battle e torna all'esplorazione dopo la fuga", () => {
  const tracks = [];
  const music = { start: track => tracks.push(track), stop() {}, setVolume() {} };
  const g = game(fixture("planet", 1190, 1660), {}, { music });
  g.start(); g.press("z");
  assert.equal(tracks.at(-1), "battle");
  battleAction(g, "flee");
  assert.equal(tracks.at(-1), "main");
});

test("Nyxie usa l'artwork materico in Atlante e lotta, senza sostituire la sagoma overworld", () => {
  const nyxieSvg = fs.readFileSync(path.join(__dirname, "..", "assets", "creatures", "nyxie-atlas.svg"), "utf8");
  assert.match(nyxieSvg, /stop-color="#fff1af"/);
  assert.doesNotMatch(nyxieSvg, /#536c70/);
  const atlas = game(fixture("space", 800, 1000));
  atlas.start(); atlas.press("l");
  const companion = atlas.node("pc-actions").children.find(item => item.dataset.pcAction === "atlas:nyxie_0");
  assert.match(companion.innerHTML, /nyxie-atlas\.svg/);
  clickPcAction(atlas, "atlas:nyxie_0");
  assert.match(atlas.node("pc-actions").children.find(item => item.className === "atlas-portrait").innerHTML, /nyxie-atlas\.svg/);

  const battle = game(fixture("planet", 1190, 1660));
  battle.start(); battle.press("z");
  assert.match(battle.node("player-sprite").src, /nyxie-atlas\.svg/);
});

test("il cartello mostra una mini-illustrazione contestuale senza aprire altri menu", () => {
  const g = game(fixture("planet", 420, 480));
  g.start(); g.press("z");
  assert.equal(g.node("dialog-artwork").hidden, false);
  assert.match(g.node("dialog-artwork").children[0].src, /^data:image\/svg\+xml,/);
  assert.equal((g.node("pc-actions").children || []).length, 0);
  assert.ok(!g.node("dialog").className.includes("pc-mode"));
});

test("la Stiva è una lista compatta con scheda dettagliata e B torna alla lista", () => {
  const g = game(fixture("space", 800, 1000, {
    materials: { polymer: 3, metal: 0, crystal: 0, isotope: 0 }, capsules: 2
  }));
  g.start(); g.press("Enter"); clickPcAction(g, "hub:inventory");
  const row = g.node("pc-actions").children.find(item => item.innerHTML.includes("Idrogel di sintesi"));
  assert.ok(row);
  assert.match(row.innerHTML, /<img[^>]*><span>Idrogel di sintesi<\/span><b>×3<\/b>/);
  assert.doesNotMatch(row.innerHTML, /rarità|serve|comune/i);
  row.click();
  assert.match(g.node("dialog-text").textContent, /QUANTITÀ · 3/);
  assert.match(g.node("dialog-text").textContent, /fluido polimerico/i);
  assert.match(g.node("dialog-artwork").children[0].src, /^data:image\/svg\+xml,/);
  g.press("x");
  assert.equal(g.node("dialog-title").textContent, "Inventario");
  assert.ok(g.node("pc-actions").children.length > 0);
  g.press("x");
  assert.equal(g.node("dialog").hidden, true);
});

test("le reliquie hanno artwork univoco e il Core Bus espone l'archivio illustrato", () => {
  const g = game(fixture("planet", 1430, 1375, { relics: ["relic-disc"] }));
  g.start(); g.press("z");
  assert.equal(g.node("dialog-artwork").hidden, false);
  assert.match(g.node("dialog-artwork").children[0].src, /^data:image\/svg\+xml,/);
  const discoveryArt = g.node("dialog-artwork").children[0].src;
  g.press("z"); g.press("Enter"); clickPcAction(g, "hub:relics");
  const record = g.node("pc-actions").children.find(item => item.dataset.pcAction === "archive:item:relic-troll");
  assert.ok(record);
  const artworkSources = g.node("pc-actions").children.map(item => item.innerHTML.match(/src="([^"]+)"/)?.[1]).filter(Boolean);
  assert.equal(new Set(artworkSources).size, 2);
  record.click();
  assert.equal(g.node("dialog-artwork").hidden, false);
  assert.notEqual(g.node("dialog-artwork").children[0].src, "");
  assert.equal(g.node("dialog-artwork").children[0].src, discoveryArt);
  assert.match(g.node("dialog-text").textContent, /QUANTITÀ · 1/);
  g.press("x");
  assert.equal(g.node("dialog-title").textContent, "Reperti recuperati");
});

test("quattro mosse, menu B e turni separati bloccano input fino alla risposta", () => {
  let random = .45;
  const g = game(fixture("planet", 1190, 1660, { capsules: 1 }), {}, { random: () => random });
  g.start(); g.press("z"); battleAction(g, "fight");
  assert.equal(g.node("pc-actions").children.length, 4);
  assert.match(contentText(g.node("pc-actions")), /NON KO/);
  g.press("x");
  assert.deepEqual(g.node("pc-actions").children.map(item => item.dataset.battleAction), ["fight", "bag", "flee"]);
  battleAction(g, "fight"); battleAction(g, "move:0");
  const after = g.node("opponent-hp-value").textContent;
  assert.match(g.node("dialog-text").textContent, /Arco di scarto/);
  assert.equal(g.node("pc-actions").children.length, 0);
  g.press("z"); g.frame(15);
  assert.equal(g.node("opponent-hp-value").textContent, after);
  assert.equal(g.node("player-hp-value").textContent, "90/90");
  assert.match(g.node("dialog-text").textContent, /Arco di scarto/);
  random = .01; g.frame(12);
  assert.match(g.node("dialog-text").textContent, /Nàkrion usa/);
  assert.ok(Number(g.node("player-hp-value").textContent.split("/")[0]) < 90);
  assert.equal(g.node("pc-actions").children.length, 0);
  g.frame(26);
  assert.equal(g.node("battle-scene").dataset.turn, "player");
  assert.equal(g.node("pc-actions").children.length, 3);
});

test("confusione causa autocolpo e la stiva non consuma capsule di specie già possedute", () => {
  let random = .45;
  const g = game(fixture("planet", 1190, 1660, { capsules: 1 }), {}, { random: () => random });
  g.start(); g.press("z"); battleAction(g, "fight"); battleAction(g, "move:1"); g.frame(52);
  assert.match(g.node("dialog-text").textContent, /CONFUSO/);
  battleAction(g, "fight"); random = .01; battleAction(g, "move:0");
  assert.match(g.node("dialog-text").textContent, /si colpisce/);
  assert.match(g.node("player-hp-value").textContent, /^83\/90$/);

  const owned = game(fixture("planet", 1190, 1660, { capsules: 1, creatures: ["nakrion"], team: [] }));
  owned.start(); owned.press("z");
  assert.equal(owned.node("opponent-owned").hidden, false);
  chooseCapsule(owned);
  assert.match(owned.node("dialog-text").textContent, /già catturata/);
  assert.equal(owned.saved().capsules, 1);
});

test("fuga fallita consuma il turno, fuga riuscita ripristina l'esplorazione", () => {
  let random = .45;
  const g = game(fixture("planet", 1190, 1660), {}, { random: () => random });
  g.start(); g.press("z"); random = .99; battleAction(g, "flee");
  assert.match(g.node("dialog-text").textContent, /ha agganciato il vettore/);
  assert.equal(g.node("pc-actions").children.length, 0);
  random = .45; g.frame(52); random = .01; battleAction(g, "flee");
  assert.equal(g.node("dialog").hidden, true);
  assert.equal(g.node("notice").textContent, "Meglio squagliarsela.");
});

test("l'avversario più veloce apre lo scontro; rigenerazione e protezione sono mosse utilizzabili", () => {
  const g = game(planetFixture("lunarga", "origine"), {}, { random: () => .01 });
  g.start(); g.press("z");
  assert.equal(g.node("battle-scene").dataset.turn, "opponent");
  assert.match(g.node("dialog-text").textContent, /agisce per primo/);
  assert.equal(g.node("pc-actions").children.length, 0);
  g.frame(26);
  const before = Number(g.node("player-hp-value").textContent.split("/")[0]);
  assert.ok(before < 90);
  battleAction(g, "fight"); battleAction(g, "move:2");
  assert.match(g.node("dialog-text").textContent, /recupera/);
  assert.ok(Number(g.node("player-hp-value").textContent.split("/")[0]) > before);
  g.frame(52);
  battleAction(g, "fight"); battleAction(g, "move:3");
  assert.match(g.node("dialog-text").textContent, /dimezzato/);
});

test("la mappa a livelli seleziona entità e salva un waypoint con indicatore", () => {
  const g = game(fixture("space", 800, 1000));
  g.start(); g.press("Enter"); clickPcAction(g, "hub:map");
  assert.match(contentText(g.node("map-view")), /SCEGLI UN UNIVERSO/);
  assert.equal(descendants(g.node("map-view")).filter(item => item.dataset.pcAction?.startsWith("map:universe:")).length, 2);
  assert.equal(descendants(g.node("map-view")).find(item => item.dataset.pcAction === "map:universe:Specchio").disabled, false);
  g.press("z"); g.press("z");
  g.press("x");
  assert.ok(findAction(g, "map:system:origine"));
  clickPcAction(g, "map:system:origine");
  assert.equal(descendants(g.node("map-view")).filter(item => item.dataset.pcAction?.startsWith("map:sector:")).length, 2);
  assert.ok(findAction(g, "map:waypoint"));
  clickPcAction(g, "map:waypoint");
  assert.equal(g.saved().exploration.waypoint.label, "Rotta di Verdalia");
  assert.equal(g.saved().exploration.waypoint.sector, "origine:1");
  assert.equal(g.node("waypoint").hidden, false);
  assert.match(g.node("waypoint-label").textContent, /Rotta di Verdalia ·/);
  assert.match(g.node("waypoint-arrow").style.transform, /rotate/);
  g.node("minimap").click();
  assert.ok(g.node("minimap").classes.has("is-compact"));
  const restored = game(null, g.shared);
  restored.start();
  assert.equal(restored.saved().exploration.waypoint.label, "Rotta di Verdalia");
  restored.press("Enter"); clickPcAction(restored, "hub:map");
  assert.ok(findAction(restored, "map:universe:Origine").className.includes("is-route-active"));
});

test("B annulla la selezione in battaglia e chiude il PC", () => {
  assert.match(indexSource, /data-control="b"/);
  assert.doesNotMatch(indexSource, /data-control="capture"/);
  const battle = game(fixture("planet", 1190, 1660, { capsules: 1 }));
  battle.start(); battle.press("z");
  battleAction(battle, "capture");
  battle.press("x");
  assert.equal(battle.saved().capsules, 1);
  assert.doesNotMatch(battle.node("dialog-text").textContent, /Capsula selezionata/);

  const pc = game(fixture("space", 800, 1000));
  pc.start(); pc.press("p");
  assert.equal(pc.node("dialog").hidden, false);
  pc.press("x");
  assert.equal(pc.node("dialog").hidden, true);
});

test("la mappa mostra i nodi inesplorati ma blocca waypoint e viaggio fino alla scoperta", () => {
  const unknown = game(fixture("space", 800, 1000));
  unknown.start(); unknown.press("Enter"); clickPcAction(unknown, "hub:map");
  const specchio = findAction(unknown, "map:universe:Specchio");
  assert.equal(specchio.disabled, false);
  assert.ok(specchio.className.includes("status-inesplorato"));
  clickPcAction(unknown, "map:universe:Origine");
  clickPcAction(unknown, "map:system:origine");
  clickPcAction(unknown, "map:sector:origine:2");
  const unknownPlanet = findAction(unknown, "map:select:planet:cineria");
  assert.equal(unknownPlanet.disabled, false);
  clickPcAction(unknown, "map:select:planet:cineria");
  assert.equal(findAction(unknown, "map:waypoint").disabled, true);
  assert.equal(findAction(unknown, "map:travel").disabled, true);

  const discovered = game(planetFixture("verdalia", "origine"));
  discovered.start(); discovered.press("Enter"); clickPcAction(discovered, "hub:map");
  clickPcAction(discovered, "map:universe:Origine");
  clickPcAction(discovered, "map:system:origine");
  clickPcAction(discovered, "map:sector:origine:1");
  clickPcAction(discovered, "map:select:planet:verdalia");
  assert.equal(findAction(discovered, "map:travel").disabled, false);
  clickPcAction(discovered, "map:travel");
  assert.equal(discovered.saved().world, "planet");
  assert.equal(discovered.saved().exploration.planet, "verdalia");
});

test("completamento planetario usa dati salvati, registra i cartelli e distingue fauna non catturabile", () => {
  const allCells = Array.from({ length: 16 }, (_, index) => index);
  const old = planetFixture("ruggine", "origine", {
    player: { x: 860, y: 1130 }, creatures: ["varkhel"], team: []
  });
  old.relics = ["relic-core:ruggine"];
  old.exploration.planetAreas.ruggine = allCells;
  old.exploration.scans = ["ruggine"];
  old.exploration.nodes.ruggine = 2;
  const g = game(old);
  g.start(); g.press("Enter"); clickPcAction(g, "hub:map");
  clickPcAction(g, "map:universe:Origine"); clickPcAction(g, "map:system:origine");
  clickPcAction(g, "map:sector:origine:1"); clickPcAction(g, "map:select:planet:ruggine");
  assert.match(contentText(g.node("map-view")), /88%/);
  assert.match(contentText(g.node("map-view")), /ESP\. 100% · CATTURA 100% · ATTIVITÀ 66%/);
  g.press("Enter"); g.press("x"); g.press("z");
  assert.deepEqual(g.saved().exploration.readSigns.ruggine, [0]);
  const restored = game(null, g.shared); restored.start(); restored.press("Enter");
  clickPcAction(restored, "hub:map"); clickPcAction(restored, "map:universe:Origine");
  clickPcAction(restored, "map:system:origine"); clickPcAction(restored, "map:sector:origine:1");
  clickPcAction(restored, "map:select:planet:ruggine");
  assert.match(contentText(restored.node("map-view")), /100% ✓/);

  const legacy = planetFixture("opalia", "specchio");
  legacy.exploration.planetAreas.opalia = allCells;
  legacy.exploration.scans = ["opalia"];
  legacy.exploration.nodes.opalia = 2;
  legacy.exploration.readSigns = { opalia: [0] };
  legacy.relics = ["relic-core:opalia"];
  const noFauna = game(legacy); noFauna.start(); noFauna.press("Enter");
  clickPcAction(noFauna, "hub:map"); clickPcAction(noFauna, "map:universe:Specchio");
  clickPcAction(noFauna, "map:system:specchio"); clickPcAction(noFauna, "map:sector:specchio:1");
  clickPcAction(noFauna, "map:select:planet:opalia");
  assert.match(contentText(noFauna.node("map-view")), /CATTURA 0%/);
  assert.match(contentText(noFauna.node("map-view")), /66%/);
});

test("Nyxie compare sempre nell'Atlante senza contare come fauna incontrata", () => {
  const g = game(fixture("space", 800, 1000));
  g.start(); g.press("l");
  assert.match(g.node("dialog-title").textContent, /0\/22/);
  clickPcAction(g, "atlas:nyxie_0");
  assert.match(g.node("dialog-text").textContent, /nyxie_0 · NON CATTURABILE · SLOT 1 FISSO/);
  assert.match(g.node("dialog-text").textContent, /HP base: 90 · cattura: —/);
  assert.match(g.node("dialog-text").textContent, /Arco di scarto/);
  assert.match(g.node("dialog-text").textContent, /Portata cattura \+5/);
});

test("completamento totale raggiunge 100% solo con tutte le superfici e le attività", () => {
  const cells = Array.from({ length: 16 }, (_, index) => index);
  const names = ["verdalia", "ruggine", "lunarga", "cineria", "vetria", "talassa", "brina", "umbra", "ferrox", "sidera", "mirida", "nexia", "opalia", "silice", "orbis", "tenebra", "albedo", "caligo", "sutura", "esca"];
  const systems = ["origine", "soglia", "specchio", "abisso"];
  const sectors = systems.flatMap(id => [`${id}:1`, `${id}:2`]);
  const bodyIds = sectors.flatMap((id, index) => [`${id}:satellite`, ...(index % 2 === 0 ? [`${id}:asteroide`] : [])]);
  const active = [
    "nakrion", "varkhel", "aurexis", "dromm", "ishkara", "ooblith", "nivorath", "velum", "grumoth", "thessyr", "khepruun", "zalmyr", "veli", "troll",
    "cabla", "vapor", "nebula", "valvola", "monolito", "fulgur", "nexum_omega", "primum_cor"
  ];
  const initial = fixture("space", 800, 1000, { creatures: active, team: [], seen: active });
  initial.relics = [...names.map(id => `relic-core:${id}`), "relic-troll", "relic-disc", "relic-seed"];
  initial.exploration = {
    system: "origine", planet: "verdalia", sector: "origine:1", body: null,
    systems, sectors, planets: names, bodies: bodyIds, echoes: [], scans: names,
    nodes: Object.fromEntries(names.map(id => [id, 2])),
    planetAreas: Object.fromEntries(names.map(id => [id, cells])),
    spaceAreas: Object.fromEntries(systems.map(id => [id, cells])),
    sectorAreas: Object.fromEntries(sectors.map(id => [id, cells])),
    bodyAreas: Object.fromEntries(bodyIds.map(id => [id, cells])),
    readSigns: Object.fromEntries(names.map(id => [id, id === "verdalia" ? [0, 1, 2, 3] : [0]])),
    returnPosition: { x: 900, y: 1000 }, waypoint: null
  };
  const g = game(initial); g.start(); g.press("Enter"); clickPcAction(g, "hub:map");
  assert.match(contentText(g.node("map-view")), /TOTALE 100% · ESPLORAZIONE 100%/);
  assert.match(contentText(g.node("map-view")), /Origine 100% · pianeti 10\/10/);
  assert.match(contentText(g.node("map-view")), /Specchio 100% · pianeti 10\/10/);
});

test("Core Bus seleziona materiale, inietta solo nello slot compatibile e B chiude l'inspector", () => {
  const g = game(fixture("space", 800, 1000, { materials: { polymer: 2, metal: 0, crystal: 0, isotope: 0 } }));
  g.start(); g.press("p");
  clickPcAction(g, "section:materials");
  clickPcAction(g, "cache:polymer");
  assert.match(contentText(g.node("pc-actions")), /Stasi & Sintesi · 10 RESTANTI · INIETTA 2/);
  g.press("z");
  assert.equal(g.saved().materials.polymer, 0);
  assert.equal(g.saved().blackBox.delivered.stasis, 2);
  assert.equal(g.saved().blackBox.delivered.telemetry, 0);
  g.press("x");
  assert.doesNotMatch(contentText(g.node("pc-actions")), /Cos'è:/);
  assert.equal(g.node("dialog").hidden, false);
  clickPcAction(g, "section:factory");
  assert.match(contentText(g.node("pc-actions")), /FABBRICA CAPSULE/);
  assert.match(contentText(g.node("pc-actions")), /CAPSULE 0\/20/);

  const keyboard = game(fixture("space", 800, 1000, { materials: { polymer: 2, metal: 0, crystal: 0, isotope: 0 } }));
  keyboard.start(); keyboard.press("p");
  clickPcAction(keyboard, "section:materials");
  keyboard.press("z");
  assert.match(contentText(keyboard.node("pc-actions")), /Cos'è: fluido polimerico/);
  keyboard.press("z");
  assert.equal(keyboard.saved().blackBox.delivered.stasis, 2);
});

test("il PC fabbrica capsule e la cattura assegna una nuova creatura alla squadra attiva", () => {
  const g = game(planetFixture("opalia", "specchio", {
    player: { x: 1190, y: 1660 },
    heading: { x: 1, y: 0 }, materials: { polymer: 1, metal: 1, crystal: 0, isotope: 0 }
  }));
  g.start(); g.press("p");
  clickPcAction(g, "section:factory");
  clickPcAction(g, "craft:capsule");
  assert.equal(g.saved().capsules, 1);
  g.press("p"); g.press("z");
  battleAction(g, "attack"); battleAction(g, "weak");
  chooseCapsule(g);
  assert.equal(g.saved().capsules, 0);
  assert.deepEqual(g.saved().creatures, ["cabla"]);
  assert.deepEqual(g.saved().team, ["nyxie_0", "cabla"]);
  assert.match(g.node("dialog-text").textContent, /router di mio nonno|Assegnata alla squadra attiva/i);
  g.press("z");
  g.press("p");
  clickPcAction(g, "section:team");
  assert.match(contentText(g.node("pc-actions")), /Resa materiali \+4%/i);
});

test("la squadra è limitata a sei e le creature in più restano nell'hangar", () => {
  const roster = ["lume", "ronzio", "scoria", "cuspide", "veli", "marea", "ferrite", "troll"];
  const g = game(fixture("space", 800, 1000, { creatures: roster, team: roster.slice(0, 6) }));
  g.start(); g.press("p");
  clickPcAction(g, "section:team");
  assert.match(contentText(g.node("pc-actions")), /HANGAR 3/);
  clickPcAction(g, "team:lume");
  clickPcAction(g, "team:ferrite");
  assert.equal(g.saved().team.length, 6);
  assert.ok(g.saved().team.includes("ferrite"));
  clickPcAction(g, "team:troll");
  assert.equal(g.saved().team.includes("troll"), false);
});

test("i rami upgrade applicano costi, prerequisiti e progressione persistente", () => {
  const g = game(fixture("space", 800, 1000, {
    materials: { polymer: 8, metal: 10, crystal: 10, isotope: 8 },
    parts: 10,
    blackBox: blackBoxFixture(["stasis"])
  }));
  g.start(); g.press("p");
  assert.equal(g.node("dialog-title").textContent, "POTENZIAMENTI");
  assert.equal(descendants(g.node("pc-actions")).filter(item => item.className?.split(/\s+/).includes("upgrade-category-tab")).length, 10);
  clickPcAction(g, "upgrade:select:engine");
  clickPcAction(g, "upgrade:install:engine");
  assert.equal(g.saved().upgradeLevels.engine, 1);
  assert.equal(g.saved().parts, 9);
  assert.equal(g.saved().materials.polymer, 6);
  assert.equal(g.saved().materials.metal, 8);
  const restored = game(null, g.shared);
  restored.start();
  assert.equal(restored.saved().upgradeLevels.engine, 1);
  assert.deepEqual(restored.saved().upgrades, []);

  restored.press("p"); clickPcAction(restored, "section:tree");
  clickPcAction(restored, "kernel:milestone:1");
  assert.match(contentText(restored.node("pc-actions")), /MILESTONE 01/);
  clickPcAction(restored, "upgrade:install:kernel");
  assert.equal(restored.saved().upgradeLevels.kernel, 1);
});

test("l'albero della Scatola Nera mostra nodi attivi e callout richiudibili", () => {
  const blackBox = blackBoxFixture(["telemetry"]);
  blackBox.delivered.telemetry = 10;
  blackBox.cells.telemetry.fill(true);
  const g = game(fixture("space", 800, 1000, {
    materials: { polymer: 3, metal: 0, crystal: 0, isotope: 0 },
    blackBox, capsules: 2, parts: 1
  }));
  g.start(); g.press("p");
  clickPcAction(g, "section:tree");
  const moduleNodes = descendants(g.node("pc-actions")).filter(item => item.dataset.pcAction?.startsWith("kernel:module:"));
  assert.equal(moduleNodes.length, 4);
  assert.match(moduleNodes.find(item => item.dataset.pcAction === "kernel:module:telemetry").className, /state-active/);
  assert.match(moduleNodes.find(item => item.dataset.pcAction === "kernel:module:stasis").className, /state-locked/);
  clickPcAction(g, "kernel:module:stasis");
  clickPcAction(g, "module:stasis");
  assert.match(contentText(g.node("module-content")), /consegnati al modulo: 0\/10/);
  assert.equal(findAction(g, "deliver:stasis").disabled, false);
  g.node("module-backdrop").listeners.get("click")({ target: g.node("module-backdrop") });
  assert.equal(g.node("module-backdrop").hidden, true);
  assert.equal(g.node("dialog").hidden, false);
  g.node("module-close").listeners.get("click")();
  assert.equal(g.saved().blackBox.delivered.stasis, 0);
  clickPcAction(g, "section:tree");
  clickPcAction(g, "kernel:module:telemetry"); clickPcAction(g, "module:telemetry");
  assert.match(contentText(g.node("module-content")), /9\/9 · MODULO DECIFRATO/);
  assert.match(contentText(g.node("module-content")), /LOG 02/);
  g.node("module-close").listeners.get("click")();
  assert.equal(g.node("module-backdrop").hidden, true);
  const restored = game(null, g.shared);
  restored.start(); restored.press("p"); clickPcAction(restored, "section:tree");
  clickPcAction(restored, "kernel:module:telemetry"); clickPcAction(restored, "module:telemetry");
  assert.match(contentText(restored.node("module-content")), /9\/9 · MODULO DECIFRATO/);
});

test("l'atlante mostra le sagome incognite e rivela solo le creature incontrate, anche dopo il riavvio", () => {
  const g = game(fixture("planet", 1190, 1660, { capsules: 1 }));
  g.start(); g.press("l");
  const entries = g.node("pc-actions").children.filter(node => node.dataset.pcAction?.startsWith("atlas:"));
  assert.equal(entries.length, 23);
  const companion = entries.find(node => node.dataset.pcAction === "atlas:nyxie_0");
  assert.equal(companion.disabled, false);
  const wild = entries.filter(node => node !== companion);
  assert.ok(wild.every(node => node.disabled && node.innerHTML.includes("???")));
  assert.ok(wild.every(node => !node.innerHTML.includes("Nàkrion")));
  assert.ok(wild.every(node => !node.innerHTML.includes("assets/creatures/")));
  g.press("l"); g.press("z");
  assert.deepEqual(g.saved().seen, ["nakrion"]);
  battleAction(g, "flee");
  const restored = game(null, g.shared);
  restored.start(); restored.press("l");
  const revealed = restored.node("pc-actions").children.find(node => node.dataset.pcAction === "atlas:nakrion");
  assert.equal(revealed.disabled, false);
  assert.match(revealed.innerHTML, /Nàkrion/);
  clickPcAction(restored, "atlas:nakrion");
  assert.match(restored.node("dialog-text").textContent, /HP base: 80.*1–20 HP/);
  assert.match(restored.node("dialog-text").textContent, /Ombra Differita/);
  assert.ok(restored.node("battle-scene").hidden);
});

test("il combattimento a turni richiede una creatura indebolita prima di consumare la capsula", () => {
  const g = game(fixture("planet", 1190, 1660, { capsules: 1 }));
  g.start(); g.press("z");
  battleAction(g, "capture");
  assert.match(g.node("dialog-text").textContent, /Capsula selezionata/);
  assert.equal(g.saved().capsules, 1);
  g.press("z");
  assert.match(g.node("dialog-text").textContent, /non è nella zona/i);
  g.press("x");
  battleAction(g, "weak");
  assert.ok(Number(g.node("opponent-hp-value").textContent.split("/")[0]) <= 20);
  chooseCapsule(g);
  assert.equal(g.saved().capsules, 0);
  assert.deepEqual(g.saved().creatures, ["nakrion"]);
  assert.deepEqual(g.saved().team, ["nyxie_0", "nakrion"]);
});

test("una creatura al KO non consuma capsule e può essere affrontata di nuovo", () => {
  const g = game(fixture("planet", 1190, 1660, { capsules: 1, creatures: ["ronzio"], team: ["ronzio"] }));
  g.start(); g.press("z");
  battleAction(g, "switch:ronzio");
  for (let i = 0; i < 8 && g.node("dialog-kicker").textContent !== "CREATURA KO"; i++) battleAction(g, "attack");
  assert.equal(g.node("dialog-kicker").textContent, "CREATURA KO");
  assert.equal(g.saved().capsules, 1);
  assert.deepEqual(g.saved().creatures, ["ronzio"]);
  g.press("z"); g.press("z");
  assert.equal(g.node("dialog-kicker").textContent, "TURNO · TELEMETRIA ALLEATA");
  assert.match(g.node("dialog-text").textContent, /Nàkrion: 80\/80 HP/);
});

test("Auréxis rinasce una sola volta e poi può essere catturata sotto soglia", () => {
  const g = game(planetFixture("lunarga", "origine", { capsules: 1, creatures: ["ronzio"], team: ["ronzio"] }));
  g.start(); g.press("z");
  battleAction(g, "switch:ronzio");
  let revived = false;
  for (let i = 0; i < 30 && !revived; i++) {
    battleAction(g, "fight"); battleAction(g, "move:0");
    revived = /rinasce una volta/i.test(g.node("dialog-text").textContent);
    g.frame(52);
  }
  assert.ok(revived);
  battleAction(g, "switch:nyxie_0");
  battleAction(g, "weak"); chooseCapsule(g);
  assert.deepEqual(g.saved().creatures, ["ronzio", "aurexis"]);
});

test("l'atlante rende consultabili anche le creature dei salvataggi precedenti", () => {
  const g = game(fixture("space", 800, 1000, { creatures: ["ronzio"], team: ["ronzio"] }));
  g.start(); g.press("l");
  const legacy = g.node("pc-actions").children.find(node => node.dataset.pcAction === "atlas:ronzio");
  assert.equal(legacy.disabled, false);
  clickPcAction(g, "atlas:ronzio");
  assert.match(g.node("dialog-text").textContent, /sciame senziente/i);
});

test("la settima cattura finisce nell'hangar senza alterare la squadra piena", () => {
  const team = ["lume", "ronzio", "scoria", "cuspide", "veli", "marea"];
  const g = game(fixture("planet", 1190, 1660, { capsules: 1, creatures: team, team }));
  g.start(); g.press("z");
  battleAction(g, "attack"); battleAction(g, "weak"); chooseCapsule(g);
  assert.equal(g.saved().team.length, 6);
  assert.ok(g.saved().creatures.includes("nakrion"));
  assert.ok(!g.saved().team.includes("nakrion"));
  assert.match(g.node("dialog-text").textContent, /hangar/i);
});

test("le creature attive combattono a turni, usano la propria mossa e possono scambiarsi", () => {
  const team = ["nakrion", "ronzio"];
  const g = game(planetFixture("mirida", "specchio", { creatures: team, team, capsules: 1 }));
  g.start(); g.press("z");
  assert.match(g.node("dialog-text").textContent, /In campo: Nyxie · 90\/90 HP/);
  battleAction(g, "switch:nakrion");
  battleAction(g, "attack");
  assert.match(g.node("dialog-text").textContent, /In campo: Nàkrion/);
  assert.ok(Number(g.node("opponent-hp-value").textContent.split("/")[0]) < 130);
  battleAction(g, "switch:ronzio");
  assert.match(g.node("dialog-text").textContent, /In campo: Ronzio di fase/);
  assert.deepEqual(g.saved().team, ["nyxie_0", ...team]);
});

test("la minimappa rivela i riferimenti solo nei settori visitati e conserva gli incontri successivi", () => {
  const g = game(fixture("planet", 1190, 1660, { capsules: 1 }));
  g.start();
  const tiles = g.node("minimap").children;
  assert.ok(tiles[14].children.some(marker => marker.className === "map-marker creature"));
  assert.equal((tiles[0].children || []).length, 0);
  g.press("z"); battleAction(g, "attack"); battleAction(g, "weak"); chooseCapsule(g);
  assert.ok(g.node("minimap").children[14].children.some(marker => marker.className === "map-marker creature"));
});

test("la minimappa segue il giocatore attraversando settori già visitati, anche dopo ricarica", () => {
  const g = game(fixture("space", 490, 250, { visited: { space: [0, 1], planet: [] } }));
  g.start();
  const event = { key: "ArrowRight", preventDefault() {} };
  g.events.get("keydown")(event); g.frame(4); g.events.get("keyup")(event);
  let tiles = g.node("minimap").children;
  assert.ok(!descendants(tiles[0]).some(item => item.id === "map-player"));
  const marker = descendants(tiles[1]).find(item => item.id === "map-player");
  assert.ok(marker);
  assert.ok(parseFloat(marker.style.left) > 0 && parseFloat(marker.style.left) < 20);
  g.frame(21);
  const restored = game(null, g.shared);
  restored.start();
  tiles = restored.node("minimap").children;
  assert.ok(descendants(tiles[1]).some(item => item.id === "map-player"));
});

test("wormhole richiede conferma esplicita, salva la scoperta e consente il ritorno", () => {
  const g = game(fixture("space", 1780, 1000));
  g.start(); g.frame(3);
  assert.equal(g.saved().exploration.system, "origine");
  g.press("z");
  assert.match(g.node("dialog-title").textContent, /Wormhole/);
  assert.equal(g.saved().exploration.system, "origine");
  clickPcAction(g, "hub:resume");
  assert.equal(g.saved().exploration.system, "origine");
  g.press("z"); clickPcAction(g, "transit:confirm");
  assert.equal(g.saved().exploration.system, "abisso");
  assert.deepEqual(g.saved().exploration.systems, ["origine", "abisso"]);
  const back = game(fixture("space", 220, 1000, { ...g.saved(), player: { x: 220, y: 1000 } }));
  back.start(); back.press("z"); clickPcAction(back, "transit:confirm");
  assert.equal(back.saved().exploration.system, "origine");
  assert.deepEqual(back.saved().exploration.systems, ["origine", "abisso"]);
});

test("i wormhole attraversano universi e i terminali collegano i settori locali", () => {
  let state = fixture("space", 1780, 1000, { visited: { space: [0, 1], planet: [] } });
  const gate = game(state); gate.start(); gate.press("z"); clickPcAction(gate, "transit:confirm");
  state = gate.saved();
  const terminal = game({ ...state, player: { x: 600, y: 1000 } });
  terminal.start(); terminal.press("z");
  assert.ok(!findAction(terminal, "sector:origine:1"));
  clickPcAction(terminal, "sector:specchio:2");
  state = terminal.saved();
  assert.equal(state.exploration.sector, "specchio:2");
  assert.deepEqual(state.exploration.systems, ["origine", "abisso", "specchio"]);
  assert.ok(state.exploration.sectorAreas["origine:1"].includes(0));
  assert.ok(state.exploration.sectorAreas["origine:1"].includes(1));
  const restored = game(null, { [key]: JSON.stringify(state) });
  restored.start(); restored.press("Enter"); clickPcAction(restored, "hub:journal");
  assert.match(restored.node("dialog-text").textContent, /Universi 2\/2 · sistemi 3\/4/);
});

test("echi, sonde, nodi e mappa si sincronizzano con diario e salvataggio", () => {
  const echo = game(fixture("space", 1000, 280));
  echo.start(); echo.press("z");
  assert.deepEqual(echo.saved().exploration.echoes, ["origine"]);
  echo.press("Enter"); clickPcAction(echo, "hub:map");
  assert.match(contentText(echo.node("map-view")), /SCEGLI UN UNIVERSO/);
  clickPcAction(echo, "map:universe:Origine");
  assert.match(contentText(echo.node("map-view")), /Rotta di Verdalia/);
  clickPcAction(echo, "map:system:origine");
  clickPcAction(echo, "map:sector:origine:1");
  assert.match(contentText(echo.node("map-view")), /Satellite 1/);
  assert.match(contentText(echo.node("map-view")), /Asteroide 1/);
  clickPcAction(echo, "map:back");
  clickPcAction(echo, "map:back");
  clickPcAction(echo, "map:system:soglia");
  clickPcAction(echo, "map:sector:soglia:1");
  assert.match(contentText(echo.node("map-view")), /Satellite 3/);
  clickPcAction(echo, "map:back"); clickPcAction(echo, "map:back");
  clickPcAction(echo, "map:back"); clickPcAction(echo, "map:back");
  clickPcAction(echo, "hub:journal");
  assert.match(echo.node("dialog-text").textContent, /Echi 1\/4/);

  const scan = game(fixture("planet", 700, 900));
  scan.start(); scan.press("z");
  assert.deepEqual(scan.saved().exploration.scans, ["verdalia"]);
  const initial = scan.saved();
  const node = game({ ...initial, player: { x: 1100, y: 1020 } });
  node.start(); node.press("z");
  assert.equal(node.saved().exploration.nodes.verdalia, 1);
  assert.equal(node.saved().materials.polymer, 0);
  node.press("z");
  assert.equal(node.saved().exploration.nodes.verdalia, 3);
  assert.equal(node.saved().materials.polymer, 0);
  node.press("z");
  assert.equal(node.saved().materials.polymer, 2);
  assert.equal(node.saved().exploration.nodes.verdalia, 2);
  assert.ok(node.saved().relics.includes("relic-core:verdalia"));
  const restored = game(null, node.shared);
  restored.start(); restored.press("Enter"); clickPcAction(restored, "hub:journal");
  assert.match(restored.node("dialog-text").textContent, /scansioni 1\/20/i);
  assert.match(restored.node("dialog-text").textContent, /Stasi & Sintesi: 1\/9 celle/);
  assert.match(restored.node("dialog-text").textContent, /Archivio di Verdalia/);
});

test("satelliti e asteroidi sono visitabili, privi di creature e persistono nella mappa", () => {
  for (const [x, y, id] of [[680, 1550, "origine:1:satellite"], [1350, 320, "origine:1:asteroide"]]) {
    const g = game(fixture("space", x, y));
    g.start(); g.press("z");
    assert.equal(g.saved().world, "body");
    assert.equal(g.saved().exploration.body, id);
    assert.ok(g.saved().exploration.bodies.includes(id));
    assert.ok(!g.node("minimap").children.flatMap(tile => tile.children || []).some(item => item.className === "map-marker creature"));
    const sign = game({ ...g.saved(), player: { x: 860, y: 1130 } });
    sign.start(); sign.press("z");
    assert.match(sign.node("dialog-title").textContent, /Terminale/);
    const restored = game(null, sign.shared);
    restored.start(); restored.press("Enter"); clickPcAction(restored, "hub:map");
    clickPcAction(restored, "map:universe:Origine"); clickPcAction(restored, "map:system:origine"); clickPcAction(restored, "map:sector:origine:1");
    assert.match(contentText(restored.node("map-view")), new RegExp(`${id.includes("satellite") ? "Satellite" : "Asteroide"} 1`));
    const ship = game({ ...sign.saved(), player: { x: 950, y: 1280 } });
    ship.start(); ship.press("z");
    assert.equal(ship.saved().world, "space");
    assert.equal(ship.saved().exploration.sector, "origine:1");
  }
});

test("estrazione ambientale richiede fasi distinte e conserva le reliquie anche dai vecchi nodi", () => {
  for (const [id, system, first, second] of [
    ["verdalia", "origine", /Galleria/, /Pozzo/],
    ["talassa", "soglia", /Fondale localizzato/, /Fondale raggiunto/],
    ["umbra", "soglia", /Atmosfera analizzata/, /Atmosfera filtrata/]
  ]) {
    const g = game(planetFixture(id, system, { player: { x: 1100, y: 1020 } }));
    g.start(); g.press("z");
    assert.match(g.node("notice").textContent, first);
    g.press("z"); assert.match(g.node("notice").textContent, second);
    assert.deepEqual(g.saved().materials, { polymer: 0, metal: 0, crystal: 0, isotope: 0 });
    g.press("z"); assert.match(g.node("dialog-title").textContent, new RegExp(`Archivio di`, "i"));
    const state = g.saved();
    assert.ok(state.relics.includes(`relic-core:${id}`));
    const restored = game({ ...state, player: { x: 1100, y: 1020 } });
    restored.start(); restored.press("z");
    assert.deepEqual(restored.saved().materials, state.materials);
    assert.deepEqual(restored.saved().relics, state.relics);
  }
  const old = planetFixture("verdalia", "origine");
  old.player = { x: 1100, y: 1020 }; old.exploration.nodes.verdalia = 2;
  const g = game(old); g.start(); g.press("z");
  assert.ok(g.saved().relics.includes("relic-core:verdalia"));
  assert.equal(g.saved().materials.polymer, 0);
});

test("migrazione conserva il pianeta nel secondo settore e i detriti già raccolti", () => {
  const old = planetFixture("cineria", "origine");
  old.destroyed = ["planet:cineria:planet-2-1-2"];
  const g = game(old); g.start();
  assert.equal(g.saved().exploration.sector, "origine:2");
  assert.ok(g.saved().exploration.sectors.includes("origine:2"));
  assert.ok(g.saved().destroyed.includes("planet:cineria:planet-2-1-2"));
  const space = fixture("space", 800, 800, {
    destroyed: ["space:soglia:space-first"],
    exploration: { ...old.exploration, system: "soglia", planet: "talassa", systems: ["origine", "soglia"], planets: ["talassa"] }
  });
  const restored = game(space); restored.start(); restored.press("z");
  assert.equal(restored.saved().materials.metal, 0);
  assert.deepEqual(restored.saved().destroyed, ["space:soglia:space-first"]);
});

test("ogni settore nella mappa contiene due o tre pianeti e un satellite", () => {
  const g = game(fixture("space", 800, 1000));
  g.start(); g.press("Enter"); clickPcAction(g, "hub:map");
  let sectorCount = 0;
  for (const [universe, systems] of [["Origine", ["origine", "soglia"]], ["Specchio", ["specchio", "abisso"]]]) {
    clickPcAction(g, `map:universe:${universe}`);
    for (const system of systems) {
      clickPcAction(g, `map:system:${system}`);
      const sectors = descendants(g.node("map-view")).map(item => item.dataset.pcAction).filter(action => action?.startsWith("map:sector:"));
      assert.equal(sectors.length, 2);
      for (const action of sectors) {
        clickPcAction(g, action);
        const nodes = descendants(g.node("map-view")).filter(item => item.dataset.pcAction?.startsWith("map:select:"));
        const planets = nodes.filter(item => item.dataset.pcAction?.startsWith("map:select:planet:"));
        const bodies = nodes.filter(item => item.dataset.pcAction?.startsWith("map:select:body:"));
        assert.ok(planets.length === 2 || planets.length === 3);
        assert.equal(bodies.filter(item => contentText(item).includes("Satellite")).length, 1);
        assert.ok(bodies.filter(item => contentText(item).includes("Asteroide")).length <= 1);
        sectorCount++;
        clickPcAction(g, "map:back");
      }
      clickPcAction(g, "map:back");
    }
    clickPcAction(g, "map:back");
  }
  assert.equal(sectorCount, 8);
});

test("nessuna creatura nello spazio e al massimo una creatura attiva per pianeta", () => {
  const space = game(fixture("space", 1690, 720));
  space.start(); space.press("z");
  assert.notEqual(space.node("dialog-kicker").textContent, "INCONTRO · COMBATTIMENTO A TURNI");
  assert.ok(!space.node("minimap").children.flatMap(tile => tile.children || []).some(item => item.className === "map-marker creature"));
  const assignments = [
    ["verdalia", "origine", "nakrion"], ["ruggine", "origine", "varkhel"], ["lunarga", "origine", "aurexis"],
    ["cineria", "origine", "dromm"], ["vetria", "origine", "ishkara"], ["talassa", "soglia", "ooblith"],
    ["brina", "soglia", "nivorath"], ["umbra", "soglia", "velum"], ["ferrox", "soglia", "grumoth"],
    ["sidera", "soglia", "thessyr"], ["mirida", "specchio", "khepruun"], ["nexia", "specchio", "zalmyr"],
    ["opalia", "specchio", "cabla"], ["silice", "specchio", "vapor"], ["orbis", "specchio", "nebula"],
    ["tenebra", "abisso", "valvola"], ["albedo", "abisso", "monolito"], ["caligo", "abisso", "fulgur"],
    ["sutura", "abisso", "nexum_omega"], ["esca", "abisso", "primum_cor"]
  ];
  const selected = new Set([
    "nakrion", "varkhel", "aurexis", "dromm", "ishkara", "ooblith", "nivorath", "velum",
    "grumoth", "thessyr", "khepruun", "zalmyr", "veli", "troll",
    "cabla", "vapor", "nebula", "valvola", "monolito", "fulgur", "nexum_omega", "primum_cor"
  ]);
  for (const [id, system, creature] of assignments) {
    const g = game(planetFixture(id, system));
    g.start();
    const active = selected.has(creature);
    assert.equal(g.node("minimap").children.flatMap(tile => tile.children || []).filter(item => item.className === "map-marker creature").length, Number(active), id);
    if (active) {
      g.press("z");
      assert.ok(g.saved().seen.includes(creature), `${id}: ${creature}`);
      assert.equal(g.node("battle-scene").hidden, false);
      assert.equal(g.node("battle-scene").dataset.opponent, creature);
    }
  }
});

test("Atlante aggiornato: Velox, Troll e 8 nuove specie", () => {
  const legacy = game(fixture("space", 800, 1000, { creatures: ["veli", "troll"], team: ["veli", "troll"] }));
  legacy.start(); legacy.press("l");
  assert.match(legacy.node("dialog-text").textContent, /22 creature attive/i);
  const velox = legacy.node("pc-actions").children.find(node => node.dataset.pcAction === "atlas:veli");
  assert.match(velox.innerHTML, /Velox/);
  clickPcAction(legacy, "atlas:veli");
  assert.equal(legacy.node("dialog-title").textContent, "Velox");
  clickPcAction(legacy, "atlas");
  clickPcAction(legacy, "atlas:troll");
  assert.equal(legacy.node("dialog-title").textContent, "Troll gigante e stupido");
});

test("le 8 nuove creature hanno scheda, mosse, statistiche e artwork SVG", () => {
  const g = game(fixture("space", 800, 1000, { creatures: ["cabla"], seen: ["cabla"] }));
  g.start(); g.press("l");
  const ids = ["cabla", "vapor", "nebula", "valvola", "monolito", "fulgur", "nexum_omega", "primum_cor"];
  for (const id of ids) {
    const entry = g.node("pc-actions").children.find(node => node.dataset.pcAction === `atlas:${id}`);
    assert.equal(Boolean(entry), true, id);
  }
  clickPcAction(g, "atlas:cabla");
  assert.match(g.node("dialog-text").textContent, /HP base: 75/);
  assert.match(g.node("dialog-text").textContent, /Resa materiali \+4%/);
  assert.match(g.node("dialog-text").textContent, /Loop di Frame/);
  assert.match(g.node("dialog-text").textContent, /Scarica Catodica/);
  const files = ["cabla", "vapor", "nebula", "valvola", "monolito", "fulgur", "nexum-omega", "primum-cor"];
  for (const file of files) {
    const svg = fs.readFileSync(path.join(__dirname, "..", "assets", "creatures", `${file}.svg`), "utf8");
    assert.match(svg, /^<svg /);
  }
});

test("lo spazio contiene nebulose e i corpi hanno fondali distinti", () => {
  assert.match(source, /drawNebulaCloud\(/);
  assert.match(source, /drawGasVapor\(/);
  assert.match(source, /drawCartoonPlanet\(/);
  assert.match(source, /drawCartoonBody\(/);
  assert.match(source, /drawCartoonOutpost\(/);
  assert.match(source, /drawCartoonRuins\(/);
});

test("ogni creatura attiva ha una sprite PNG trasparente a risoluzione piena", () => {
  const files = ["nakrion", "varkhel", "aurexis", "dromm", "ishkara", "ooblith", "nivorath", "velum",
    "grumoth", "thessyr", "khepruun", "zalmyr", "velox", "troll-gigante"];
  for (const file of files) {
    const png = fs.readFileSync(path.join(__dirname, "..", "assets", "creatures", `${file}.png`));
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], file);
    assert.equal(png.readUInt32BE(16), 256, file);
    assert.equal(png.readUInt32BE(20), 256, file);
    assert.equal(png.readUInt8(25), 6, `${file} must retain alpha transparency`);
  }
});

test("scatola nera e albero sono raggiungibili dal PC", () => {
  const g = game(fixture("space", 800, 1000));
  g.start(); g.press("p"); clickPcAction(g, "section:tree");
  clickPcAction(g, "kernel:module:stasis");
  clickPcAction(g, "module:stasis");
  assert.ok(findAction(g, "deliver:stasis"));
  g.node("module-close").listeners.get("click")(); clickPcAction(g, "section:tree");
  clickPcAction(g, "kernel:module:telemetry"); clickPcAction(g, "module:telemetry");
  assert.match(contentText(g.node("module-content")), /Frammenti di scafo/);
  g.node("module-close").listeners.get("click")(); clickPcAction(g, "section:tree");
  clickPcAction(g, "kernel:module:optics"); clickPcAction(g, "module:optics");
  assert.match(contentText(g.node("module-content")), /· raro ·/);
});
