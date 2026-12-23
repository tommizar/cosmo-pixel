const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "game.js"), "utf8");
const key = "cosmo-pixel-rpg-v1";

function fixture(world, x, y, extra = {}) {
  return {
    world, player: { x, y }, heading: { x: 0, y: -1 },
    visited: { space: [], planet: [] }, destroyed: [], relics: [],
    materials: { polymer: 0, metal: 0, crystal: 0, isotope: 0 },
    capsules: 0, creatures: [], team: [], blackBox: { repaired: [] }, upgrades: [], ...extra
  };
}

function game(initial, shared = {}, options = {}) {
  if (initial) shared[key] = JSON.stringify(initial);
  const nodes = new Map(), events = new Map();
  class Element {
    constructor(id = "") {
      this.id = id; this.hidden = false; this.textContent = ""; this.dataset = {};
      this.style = { setProperty() {} }; this.listeners = new Map(); this.firstChild = { textContent: "" };
      this.classes = new Set();
      this.classList = { add: (...names) => names.forEach(name => this.classes.add(name)), remove: (...names) => names.forEach(name => this.classes.delete(name)) };
    }
    addEventListener(type, fn) { this.listeners.set(type, fn); }
    setAttribute(name, value) { this[name] = value; }
    replaceChildren(...children) { this.children = children; }
    append(...children) { this.children = [...(this.children || []), ...children]; }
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
    hidden: false, getElementById: node, createElement: () => new Element(), createElementNS: () => new Element(),
    querySelector: () => null, querySelectorAll: () => [],
    addEventListener: (type, fn) => events.set("document:" + type, fn)
  };
  const localStorage = {
    getItem: name => shared[name] || null,
    setItem: (name, value) => { shared[name] = value; }
  };
  let callback, time = 0;
  const window = {
    devicePixelRatio: 1,
    addEventListener: (type, fn) => events.set(type, fn),
    AudioContext: options.AudioContext,
    CosmoMusic: { create: () => options.music || { start() {}, stop() {}, setVolume() {} } }
  };
  const sandbox = { document, window, localStorage, innerWidth: 390, innerHeight: 844, Math, Number, JSON, Set, Map, Array, Error,
    requestAnimationFrame: fn => { callback = fn; } };
  vm.runInNewContext(source, sandbox);
  function frame(count = 1) { for (let i = 0; i < count; i++) { time += 50; callback(time); } }
  function press(keyName) {
    const event = { key: keyName, preventDefault() {} };
    events.get("keydown")(event); events.get("keyup")(event);
  }
  function start() { press("Enter"); frame(2); }
  return { node, frame, press, start, shared, document, events, saved: () => JSON.parse(shared[key]) };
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
  return [g.node("pc-actions"), g.node("module-content")].flatMap(descendants).find(item => item.dataset.pcAction === action);
}
function contentText(element) {
  return descendants(element).map(item => item.textContent).join("\n");
}
function battleAction(g, action) {
  const button = g.node("pc-actions").children.find(item => item.dataset.battleAction === action);
  assert.ok(button, `missing battle action: ${action}`);
  button.listeners.get("click")();
}

test("A legge i cartelli e richiude il dialogo senza sparare", () => {
  const g = game(fixture("space", 800, 1000));
  g.start(); g.press("z");
  assert.equal(g.node("dialog").hidden, false);
  assert.equal(g.node("dialog-title").textContent, "Benvenuti nel settore");
  g.press("z"); g.frame(15);
  assert.equal(g.node("dialog").hidden, true);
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
  assert.match(restored.node("dialog-text").textContent, /Biopolimero Trollide/);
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

test("i cartelli di Verdalia e i pianeti non ancora visitabili sono interattivi", () => {
  const planet = game(fixture("planet", 420, 480));
  planet.start(); planet.press("z");
  assert.equal(planet.node("dialog-title").textContent, "Discarica Puzzolente");
  assert.match(planet.node("dialog-text").textContent, /decomposizione entropica/i);
  assert.match(planet.node("dialog-text").textContent, /cartello in culo/i);
  const space = game(fixture("space", 1600, 460));
  space.start(); space.press("z");
  assert.equal(space.node("dialog-title").textContent, "RUGGINE");
  assert.match(space.node("dialog-text").textContent, /ossidazione/i);
  assert.match(space.node("dialog-text").textContent, /non è ancora visitabile/i);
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

test("introduzione nuova partita: avanzamento, salto e salvataggio senza riapparire", () => {
  const g = game();
  g.start();
  assert.match(g.node("dialog-title").textContent, /BACKUP ENTROPICO/);
  assert.equal(g.saved().introSeen, false);
  const interrupted = game(null, g.shared);
  interrupted.start();
  assert.match(interrupted.node("dialog-title").textContent, /BACKUP ENTROPICO/);
  clickPcAction(g, "intro:next");
  assert.match(g.node("dialog-title").textContent, /SCATOLA NERA/);
  clickPcAction(g, "intro:next");
  assert.match(g.node("dialog-text").textContent, /10 unità/);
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
  assert.match(g.node("dialog-text").textContent, /Stasi & Sintesi: 3\/10/);
  assert.match(g.node("dialog-text").textContent, /Telemetria Scafo: 10\/10/);
  assert.match(g.node("dialog-text").textContent, /LOG 02/);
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

test("la prossimità, C e un colpo non ingaggiano creature; A le ingaggia", () => {
  const g = game(fixture("planet", 1190, 1660, { capsules: 1 }));
  g.start(); g.frame(50); g.press("c");
  assert.equal(g.node("dialog").hidden, true);
  assert.deepEqual(g.saved().seen, []);
  g.press("z");
  assert.equal(g.node("dialog-kicker").textContent, "INCONTRO · COMBATTIMENTO A TURNI");
  const shot = game(fixture("planet", 1190, 1530, { heading: { x: 0, y: 1 } }));
  shot.start(); shot.press("z"); shot.frame(20);
  assert.equal(shot.node("dialog").hidden, true);
  assert.deepEqual(shot.saved().seen, []);
});

test("START sospende la battaglia e riprende senza perdere HP o alterare la squadra", () => {
  const team = ["ronzio"];
  const g = game(fixture("planet", 1190, 1660, { creatures: team, team, capsules: 1 }));
  g.start(); g.press("z"); battleAction(g, "attack");
  const battleText = g.node("dialog-text").textContent;
  g.press("Enter"); clickPcAction(g, "hub:team");
  assert.equal(findAction(g, "team:ronzio").disabled, true);
  clickPcAction(g, "team:ronzio");
  assert.deepEqual(g.saved().team, team);
  g.press("Enter"); clickPcAction(g, "hub:resume");
  assert.equal(g.node("dialog-text").textContent, battleText);
  battleAction(g, "weak"); battleAction(g, "capture");
  assert.ok(g.saved().creatures.includes("nakrion"));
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

test("il PC ripara i quattro moduli e sblocca log e messaggio finale", () => {
  const g = game(fixture("space", 800, 1000, { materials: { polymer: 10, metal: 10, crystal: 10, isotope: 10 } }));
  g.start(); g.press("p");
  for (const id of ["stasis", "telemetry", "optics", "memory"]) {
    clickPcAction(g, `module:${id}`);
    clickPcAction(g, `repair:${id}`);
    assert.match(contentText(g.node("module-content")), /Ripristinato: 10\/10/);
    g.press("z");
    assert.equal(g.node("module-backdrop").hidden, true);
    assert.equal(g.node("dialog").hidden, false);
  }
  assert.deepEqual(g.saved().blackBox.repaired, ["stasis", "telemetry", "optics", "memory"]);
  assert.deepEqual(g.saved().materials, { polymer: 0, metal: 0, crystal: 0, isotope: 0 });
  clickPcAction(g, "core");
  assert.match(contentText(g.node("module-content")), /MESSAGGIO FINALE/);
  assert.match(contentText(g.node("module-content")), /non custodiva una risposta/i);
});

test("il PC fabbrica capsule e la cattura assegna la creatura alla squadra attiva", () => {
  const g = game(fixture("space", 550, 680, {
    heading: { x: 1, y: 0 }, materials: { polymer: 1, metal: 1, crystal: 0, isotope: 0 }
  }));
  g.start(); g.press("p");
  clickPcAction(g, "craft");
  assert.equal(g.saved().capsules, 1);
  g.press("p"); g.press("z");
  battleAction(g, "attack"); battleAction(g, "weak");
  g.press("c");
  assert.equal(g.saved().capsules, 0);
  assert.deepEqual(g.saved().creatures, ["ronzio"]);
  assert.deepEqual(g.saved().team, ["ronzio"]);
  assert.match(g.node("dialog-text").textContent, /sciame senziente/i);
  g.press("z");
  g.press("p");
  assert.match(g.node("dialog-text").textContent, /ricarica arma -0\.03 s/i);
});

test("la squadra è limitata a sei e le creature in più restano nell'hangar", () => {
  const roster = ["lume", "ronzio", "scoria", "cuspide", "veli", "marea", "ferrite", "troll"];
  const g = game(fixture("space", 800, 1000, { creatures: roster, team: roster.slice(0, 6) }));
  g.start(); g.press("p");
  assert.match(g.node("dialog-text").textContent, /Hangar: 2 creature/);
  clickPcAction(g, "section:team");
  clickPcAction(g, "team:lume");
  clickPcAction(g, "team:ferrite");
  assert.equal(g.saved().team.length, 6);
  assert.ok(g.saved().team.includes("ferrite"));
  clickPcAction(g, "team:troll");
  assert.equal(g.saved().team.includes("troll"), false);
});

test("l'albero del PC applica prerequisiti e costi delle rimappature", () => {
  const g = game(fixture("space", 800, 1000, {
    materials: { polymer: 5, metal: 5, crystal: 10, isotope: 4 }
  }));
  g.start(); g.press("p");
  clickPcAction(g, "module:optics");
  assert.equal(findAction(g, "upgrade:phase").disabled, true);
  clickPcAction(g, "upgrade:phase");
  assert.deepEqual(g.saved().upgrades, []);
  g.press("z"); clickPcAction(g, "module:telemetry");
  clickPcAction(g, "upgrade:vector");
  g.press("z"); clickPcAction(g, "module:optics");
  clickPcAction(g, "upgrade:phase");
  clickPcAction(g, "upgrade:causal");
  assert.deepEqual(g.saved().upgrades, ["vector", "phase", "causal"]);
  assert.deepEqual(g.saved().materials, { polymer: 0, metal: 0, crystal: 0, isotope: 0 });
  assert.match(g.node("dialog-text").textContent, /portata cattura \+25/i);
});

test("nodi e cavi riflettono il salvataggio e il pannello si chiude senza uscire dal PC", () => {
  const g = game(fixture("space", 800, 1000, {
    materials: { polymer: 3, metal: 0, crystal: 0, isotope: 0 },
    blackBox: { repaired: ["telemetry"] }, capsules: 2
  }));
  g.start(); g.press("p");
  const cables = descendants(g.node("pc-actions")).filter(item => item["data-module"]);
  assert.equal(cables.length, 4);
  assert.match(cables.find(item => item["data-module"] === "telemetry").class, /is-active/);
  assert.doesNotMatch(cables.find(item => item["data-module"] === "stasis").class, /is-active/);
  assert.match(contentText(findAction(g, "craft")), /CAPSULE 2/);
  clickPcAction(g, "module:stasis");
  assert.match(contentText(g.node("module-content")), /Danneggiato: 3\/10/);
  assert.equal(findAction(g, "repair:stasis").disabled, true);
  g.node("module-backdrop").listeners.get("click")({ target: g.node("module-backdrop") });
  assert.equal(g.node("module-backdrop").hidden, true);
  assert.equal(g.node("dialog").hidden, false);
  clickPcAction(g, "module:telemetry");
  assert.match(contentText(g.node("module-content")), /Ripristinato: 10\/10/);
  assert.match(contentText(g.node("module-content")), /LOG 02/);
  g.node("module-close").listeners.get("click")();
  assert.equal(g.node("module-backdrop").hidden, true);
  const restored = game(null, g.shared);
  restored.start(); restored.press("p"); clickPcAction(restored, "module:telemetry");
  assert.match(contentText(restored.node("module-content")), /Ripristinato: 10\/10/);
});

test("l'atlante mostra le sagome incognite e rivela solo le creature incontrate, anche dopo il riavvio", () => {
  const g = game(fixture("planet", 1190, 1660, { capsules: 1 }));
  g.start(); g.press("l");
  const entries = g.node("pc-actions").children.filter(node => node.dataset.pcAction?.startsWith("atlas:"));
  assert.equal(entries.length, 20);
  assert.ok(entries.every(node => node.disabled && node.innerHTML.includes("???")));
  assert.ok(entries.every(node => !node.innerHTML.includes("Nàkrion")));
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
});

test("il combattimento a turni richiede una creatura indebolita prima di consumare la capsula", () => {
  const g = game(fixture("planet", 1190, 1660, { capsules: 1 }));
  g.start(); g.press("z");
  battleAction(g, "capture");
  assert.equal(g.saved().capsules, 1);
  assert.match(g.node("dialog-text").textContent, /non è nella zona/i);
  battleAction(g, "weak");
  assert.match(g.node("dialog-text").textContent, /non è esposta/i);
  battleAction(g, "attack");
  assert.match(g.node("dialog-text").textContent, /Nàkrion: 56\/80 HP/);
  assert.match(g.node("dialog-text").textContent, /Ombra Differita/);
  battleAction(g, "weak");
  assert.match(g.node("dialog-text").textContent, /Nàkrion: 20\/80 HP/);
  battleAction(g, "capture");
  assert.equal(g.saved().capsules, 0);
  assert.deepEqual(g.saved().creatures, ["nakrion"]);
  assert.deepEqual(g.saved().team, ["nakrion"]);
});

test("una creatura al KO non consuma capsule e può essere affrontata di nuovo", () => {
  const g = game(fixture("planet", 1190, 1660, { capsules: 1 }));
  g.start(); g.press("z");
  for (let i = 0; i < 5; i++) battleAction(g, "attack");
  assert.equal(g.node("dialog-kicker").textContent, "CREATURA KO");
  assert.equal(g.saved().capsules, 1);
  assert.deepEqual(g.saved().creatures, []);
  g.press("z"); g.press("z");
  assert.equal(g.node("dialog-kicker").textContent, "INCONTRO · COMBATTIMENTO A TURNI");
  assert.match(g.node("dialog-text").textContent, /Nàkrion: 80\/80 HP/);
});

test("Auréxis rinasce una sola volta e poi può essere catturata sotto soglia", () => {
  const g = game(fixture("planet", 1680, 300, { capsules: 1 }));
  g.start(); g.press("z");
  for (let i = 0; i < 4; i++) battleAction(g, "attack");
  assert.match(g.node("dialog-text").textContent, /rinasce una volta/i);
  assert.match(g.node("dialog-text").textContent, /Auréxis: 48\/120 HP/);
  battleAction(g, "attack"); battleAction(g, "weak"); battleAction(g, "capture");
  assert.deepEqual(g.saved().creatures, ["aurexis"]);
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
  battleAction(g, "attack"); battleAction(g, "weak"); battleAction(g, "capture");
  assert.equal(g.saved().team.length, 6);
  assert.ok(g.saved().creatures.includes("nakrion"));
  assert.ok(!g.saved().team.includes("nakrion"));
  assert.match(g.node("dialog-text").textContent, /hangar/i);
});

test("le creature attive combattono a turni, usano la propria mossa e possono scambiarsi", () => {
  const team = ["nakrion", "ronzio"];
  const g = game(fixture("space", 1690, 720, { creatures: team, team, capsules: 1 }));
  g.start(); g.press("z");
  assert.match(g.node("dialog-text").textContent, /In campo: Nàkrion · 80\/80 HP/);
  battleAction(g, "allymove");
  assert.match(g.node("dialog-text").textContent, /Ombra Differita/);
  assert.match(g.node("dialog-text").textContent, /In campo: Nàkrion · 74\/80 HP/);
  battleAction(g, "switch:ronzio");
  assert.match(g.node("dialog-text").textContent, /In campo: Ronzio di fase/);
  assert.deepEqual(g.saved().team, team);
});

test("la minimappa rivela i riferimenti solo nei settori visitati e rimuove le creature catturate", () => {
  const g = game(fixture("planet", 1190, 1660, { capsules: 1 }));
  g.start();
  const tiles = g.node("minimap").children;
  assert.ok(tiles[14].children.some(marker => marker.className === "map-marker creature"));
  assert.equal((tiles[0].children || []).length, 0);
  g.press("z"); battleAction(g, "attack"); battleAction(g, "weak"); battleAction(g, "capture");
  assert.ok(!g.node("minimap").children[14].children.some(marker => marker.className === "map-marker creature"));
});

test("scatola nera e albero sono raggiungibili dal PC", () => {
  const g = game(fixture("space", 800, 1000));
  g.start(); g.press("p");
  clickPcAction(g, "module:stasis");
  assert.ok(findAction(g, "repair:stasis"));
  g.press("z"); clickPcAction(g, "module:telemetry");
  assert.ok(findAction(g, "upgrade:vector"));
  assert.match(contentText(g.node("module-content")), /Frammenti di scafo/);
});
