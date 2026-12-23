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

function game(initial, shared = {}) {
  if (initial) shared[key] = JSON.stringify(initial);
  const nodes = new Map(), events = new Map();
  class Element {
    constructor(id = "") {
      this.id = id; this.hidden = false; this.textContent = ""; this.dataset = {};
      this.style = { setProperty() {} }; this.listeners = new Map(); this.firstChild = { textContent: "" };
      this.classes = new Set();
      this.classList = { add: name => this.classes.add(name), remove: name => this.classes.delete(name) };
    }
    addEventListener(type, fn) { this.listeners.set(type, fn); }
    setAttribute(name, value) { this[name] = value; }
    replaceChildren(...children) { this.children = children; }
    append() {}
    hasPointerCapture() { return false; }
    getBoundingClientRect() { return { left: 0, top: 0, width: 114, height: 114 }; }
  }
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, new Element(id));
    return nodes.get(id);
  }
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({}, { get: (target, property) => target[property] || (property === "createRadialGradient" ? () => gradient : () => {}), set: (target, property, value) => (target[property] = value, true) });
  node("game").getContext = () => ctx;
  const document = {
    hidden: false, getElementById: node, createElement: () => new Element(),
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
    addEventListener: (type, fn) => events.set(type, fn)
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
  return { node, frame, press, start, shared, saved: () => JSON.parse(shared[key]) };
}

function clickPcAction(g, action) {
  const button = g.node("pc-actions").children.find(item => item.dataset.pcAction === action);
  assert.ok(button, `missing PC action: ${action}`);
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
  assert.match(planet.node("dialog-text").textContent, /merda/i);
  const space = game(fixture("space", 1600, 460));
  space.start(); space.press("z");
  assert.equal(space.node("dialog-title").textContent, "RUGGINE");
  assert.match(space.node("dialog-text").textContent, /ossidazione/i);
  assert.match(space.node("dialog-text").textContent, /non è ancora visitabile/i);
});

test("la raccolta di materiali unisce lore scientifica e reazione del protagonista", () => {
  const scrap = game(fixture("space", 800, 700, { heading: { x: 0, y: 1 } }));
  scrap.start(); scrap.press("z"); scrap.frame(20);
  assert.match(scrap.node("notice").textContent, /lega ferrosa sinterizzata/i);
  assert.match(scrap.node("notice").textContent, /non fa schifo/i);

  const crystal = game(fixture("planet", 853, 1250, { heading: { x: 0, y: 1 } }));
  crystal.start(); crystal.press("z"); crystal.frame(20);
  assert.match(crystal.node("notice").textContent, /risonanza quantistica/i);
  assert.match(crystal.node("notice").textContent, /cazzo/i);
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
  for (const id of ["stasis", "telemetry", "optics", "memory"]) clickPcAction(g, `repair:${id}`);
  assert.deepEqual(g.saved().blackBox.repaired, ["stasis", "telemetry", "optics", "memory"]);
  assert.deepEqual(g.saved().materials, { polymer: 0, metal: 0, crystal: 0, isotope: 0 });
  assert.match(g.node("dialog-text").textContent, /MESSAGGIO FINALE/);
  assert.match(g.node("dialog-text").textContent, /non custodiva una risposta/i);
});

test("il PC fabbrica capsule e la cattura assegna la creatura alla squadra attiva", () => {
  const g = game(fixture("space", 550, 680, {
    heading: { x: 1, y: 0 }, materials: { polymer: 1, metal: 1, crystal: 0, isotope: 0 }
  }));
  g.start(); g.press("p");
  clickPcAction(g, "craft");
  assert.equal(g.saved().capsules, 1);
  g.press("p"); g.press("z"); g.frame(10);
  g.press("c");
  assert.equal(g.saved().capsules, 0);
  assert.deepEqual(g.saved().creatures, ["ronzio"]);
  assert.deepEqual(g.saved().team, ["ronzio"]);
  assert.match(g.node("notice").textContent, /sciame senziente/i);
  g.press("p");
  assert.match(g.node("dialog-text").textContent, /ricarica arma -0\.03 s/i);
});

test("la squadra è limitata a sei e le creature in più restano nell'hangar", () => {
  const roster = ["lume", "ronzio", "scoria", "cuspide", "veli", "marea", "ferrite", "troll"];
  const g = game(fixture("space", 800, 1000, { creatures: roster, team: roster.slice(0, 6) }));
  g.start(); g.press("p");
  assert.match(g.node("dialog-text").textContent, /Hangar: 2 creature/);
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
  clickPcAction(g, "upgrade:phase");
  assert.deepEqual(g.saved().upgrades, []);
  clickPcAction(g, "upgrade:vector");
  clickPcAction(g, "upgrade:phase");
  clickPcAction(g, "upgrade:causal");
  assert.deepEqual(g.saved().upgrades, ["vector", "phase", "causal"]);
  assert.deepEqual(g.saved().materials, { polymer: 0, metal: 0, crystal: 0, isotope: 0 });
  assert.match(g.node("dialog-text").textContent, /portata cattura \+25/i);
});
