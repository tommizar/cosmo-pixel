const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "music.js"), "utf8");

function setup() {
  const voices = [], gains = [], timers = new Map(), timeouts = [];
  let context, nextTimer = 0;
  function param() {
    return {
      value: 1, events: [],
      setValueAtTime(value, time) { this.value = value; this.events.push(["set", value, time]); },
      linearRampToValueAtTime(value, time) { this.value = value; this.events.push(["linear", value, time]); },
      exponentialRampToValueAtTime(value, time) { this.value = value; this.events.push(["exponential", value, time]); },
      setTargetAtTime(value, time, constant) { this.value = value; this.events.push(["target", value, time, constant]); },
      cancelScheduledValues(time) { this.events.push(["cancel", time]); }
    };
  }
  function node() { return { connect() {}, disconnect() { this.disconnected = true; } }; }
  class AudioContext {
    constructor() { context = this; this.currentTime = 0; this.sampleRate = 100; this.state = "running"; this.destination = {}; }
    createGain() { const gain = { ...node(), gain: param() }; gains.push(gain); return gain; }
    createOscillator() {
      const oscillator = { ...node(), frequency: param(), start(time) { this.startTime = time; }, stop(time) { this.stopTime = time; } };
      voices.push(oscillator); return oscillator;
    }
    createBiquadFilter() { return { ...node(), frequency: param() }; }
    createConvolver() { return node(); }
    createDelay() { return { ...node(), delayTime: param() }; }
    createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
  }
  const window = {
    AudioContext,
    setInterval(fn) { const id = ++nextTimer; timers.set(id, fn); return id; },
    clearInterval(id) { timers.delete(id); },
    setTimeout(fn) { timeouts.push(fn); }
  };
  vm.runInNewContext(source, { window, Math, Number, RangeError, Error });
  return { window, voices, gains, timers, timeouts, context: () => context };
}

test("sintetizzatore pianifica 48 battute a 90 BPM e ripete senza interruzione", () => {
  const g = setup(), music = g.window.CosmoMusic.create();
  assert.equal(g.context(), undefined);
  music.start("main");
  assert.equal(g.timers.size, 1);
  music.start("main");
  assert.equal(g.timers.size, 1);
  for (let time = 1; time <= 129; time += .25) {
    g.context().currentTime = time;
    [...g.timers.values()].forEach(fn => fn());
  }
  const drone = g.voices.filter(voice => Math.abs(voice.frequency.events[0][1] - 55) < .001);
  assert.ok(drone.some(voice => Math.abs(voice.startTime - .05) < .001));
  assert.ok(drone.some(voice => Math.abs(voice.startTime - 128.05) < .001));
  assert.ok(drone[0].stopTime > .05 + 4 * 60 / 90);
  assert.ok(g.voices.every(voice => Number.isFinite(voice.stopTime)));
});

test("volume, dissolvenza, riavvio e traccia sconosciuta", () => {
  const g = setup(), music = g.window.CosmoMusic.create();
  assert.throws(() => music.start("boss"), /sconosciuta/);
  assert.throws(() => music.setVolume(2), /Volume/);
  music.setVolume(.25); music.start();
  const master = g.gains[0];
  assert.ok(master.gain.events.some(event => event[0] === "linear" && event[1] === .08));
  music.setVolume(.5);
  assert.ok(master.gain.events.some(event => event[0] === "target" && event[1] === .16));
  g.context().currentTime = 3;
  music.stop();
  assert.equal(g.timers.size, 0);
  assert.deepEqual(master.gain.events.at(-1), ["linear", 0, 4.5]);
  music.start();
  assert.equal(g.timers.size, 1);
  g.timeouts[0]();
  assert.equal(master.disconnected, true);
  assert.equal(g.gains[4].disconnected, undefined);
});

test("la traccia battle usa un loop industriale rapido e cambia senza duplicare lo scheduler", () => {
  const g = setup(), music = g.window.CosmoMusic.create();
  music.start("main");
  const mainVoices = g.voices.length, mainMaster = g.gains[0];
  music.start("battle");
  const battleVoices = g.voices.length;
  assert.ok(battleVoices > mainVoices);
  assert.equal(g.timers.size, 1);
  assert.ok(mainMaster.gain.events.some(event => event[0] === "linear" && event[1] === 0));
  music.start("battle");
  assert.equal(g.voices.length, battleVoices);
  g.context().currentTime = 2;
  [...g.timers.values()].forEach(fn => fn());
  assert.ok(g.voices.some(voice => Math.abs(voice.startTime - (.05 + 60 / 156)) < .001));
  music.start("main");
  assert.equal(g.timers.size, 1);
  music.stop();
  assert.equal(g.timers.size, 0);
});

test("battle introduce un arpeggio e prosegue con basso e pad anche dopo il giro completo", () => {
  const g = setup(), music = g.window.CosmoMusic.create();
  music.start("battle");
  assert.ok(g.voices.length >= 8);
  assert.ok(g.voices.every(voice => voice.type === "square"));
  for (let time = .2; time <= 78; time += .2) {
    g.context().currentTime = time;
    [...g.timers.values()].forEach(fn => fn());
  }
  const loop = .05 + 48 * 4 * 60 / 156;
  assert.ok(g.voices.some(voice => voice.type === "sawtooth" && voice.startTime > 6));
  assert.ok(g.voices.some(voice => voice.type === "triangle" && voice.stopTime - voice.startTime > 1.5));
  assert.ok(g.voices.some(voice => voice.type === "square" && Math.abs(voice.startTime - loop) < .001));
  assert.ok(g.voices.some(voice => voice.type === "sawtooth" && Math.abs(voice.startTime - loop) < .001));
});

test("errori di inizializzazione audio sono segnalati", () => {
  const g = setup(), errors = [];
  delete g.window.AudioContext;
  const music = g.window.CosmoMusic.create({ onError: error => errors.push(error.message) });
  music.start();
  assert.deepEqual(errors, ["Web Audio non disponibile"]);
  assert.equal(g.timers.size, 0);
});

test("riprende un contesto interrotto e segnala il rifiuto del browser", async () => {
  const g = setup(), errors = [];
  const music = g.window.CosmoMusic.create({ onError: error => errors.push(error.message) });
  music.start();
  g.context().state = "interrupted";
  g.context().resume = () => Promise.reject(new Error("ripresa negata"));
  music.start();
  await Promise.resolve();
  assert.deepEqual(errors, ["ripresa negata"]);
  assert.equal(g.timers.size, 0);
});
