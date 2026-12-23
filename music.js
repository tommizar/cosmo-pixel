(() => {
  "use strict";

  const BEAT = 60 / 90, BAR = BEAT * 4, BATTLE_BEAT = 60 / 156, BATTLE_BAR = BATTLE_BEAT * 4, LOOP_BARS = 48;
  const chords = [
    [45, 52, 57, 60], [41, 48, 53, 57],
    [36, 48, 52, 55], [43, 50, 55, 59]
  ];
  // Each eight-bar phrase answers the same motif with a different ending.
  const phrases = [
    [[69, 72, 76], [72, 69], [67, 64, 67], [71, 74, 71], [69, 72, 76], [77, 76, 72], [76, 72, 67], [71, 69]],
    [[69, 72, 76], [72, 69], [67, 72, 76], [74, 71], [69, 72, 76], [77, 76, 72], [76, 79, 76], [74, 71, 67]],
    [[76, 72, 69], [72, 69], [67, 72, 76], [74, 71, 67], [69, 72, 76], [77, 81, 76], [76, 72, 67], [71, 74, 71]],
    [[69, 72, 76], [77, 76, 72], [76, 72, 67], [71, 74], [76, 72, 69], [72, 69], [67, 72, 76], [74, 71, 67]],
    [[69, 72, 76], [72, 69], [67, 64, 67], [71, 74, 71], [76, 79, 76], [77, 76, 72], [76, 72, 67], [74, 71]],
    [[76, 72, 69], [72, 69], [67, 72, 76], [74, 71], [69, 72, 76], [77, 76, 72], [76, 72, 67], [71, 67]]
  ];
  const frequency = note => 440 * 2 ** ((note - 69) / 12);

  function create({ onError = () => {} } = {}) {
    let context = null, session = null, volume = .5;

    function voice(output, note, start, duration, level, type, attack, release, cutoff) {
      const oscillator = context.createOscillator(), envelope = context.createGain();
      const filter = context.createBiquadFilter();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency(note), start);
      filter.type = "lowpass"; filter.frequency.value = cutoff;
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.linearRampToValueAtTime(level, start + attack);
      envelope.gain.setValueAtTime(level, start + duration);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration + release);
      oscillator.connect(filter); filter.connect(envelope); envelope.connect(output);
      oscillator.start(start); oscillator.stop(start + duration + release + .02);
    }

    function scheduleBar(active, bar, start) {
      const chord = chords[bar % chords.length];
      voice(active.dry, chord[0] - 12, start, BAR, .055, "sine", .6, 1.4, 400);
      chord.slice(1).forEach((note, i) => {
        voice(active.wet, note, start, BAR, .022, "triangle", .8 + i * .12, 1.8, 1100);
      });
      const notes = phrases[Math.floor(bar / 8)][bar % 8];
      const offsets = notes.length === 2 ? [0, 2] : [0, 1.5, 3];
      notes.forEach((note, i) => {
        voice(active.wet, note, start + offsets[i] * BEAT, BEAT * .9, .044, "triangle", .12, 1.1, 1500);
      });
      if (bar % 8 === 6) {
        voice(active.wet, chord[2] + 12, start + 3 * BEAT, BEAT * .5, .012, "sine", .5, 2.5, 1800);
      }
    }

    function scheduleBattleBar(active, bar, start) {
      const chord = chords[bar % chords.length];
      const intro = active.totalBars < 4;
      const arpeggio = [0, 1, 2, 3, 2, 1, 2, 3];
      arpeggio.forEach((note, step) => {
        voice(active.wet, chord[note] + 12, start + step * BATTLE_BEAT / 2, BATTLE_BEAT * .22,
          intro ? .022 : .012, "square", .005, .12, 1800);
      });
      if (intro) return;
      chord.slice(1).forEach(note => voice(active.wet, note, start, BATTLE_BAR, .012, "triangle", .2, .7, 950));
      for (let beat = 0; beat < 4; beat++) {
        const time = start + beat * BATTLE_BEAT;
        voice(active.dry, chord[0] - 12, time, BATTLE_BEAT * .42, .075, "sawtooth", .006, .08, 420);
        voice(active.dry, chord[0] - 24, time, BATTLE_BEAT * .18, .085, "sine", .003, .12, 180);
        if (beat === 1 || beat === 3) {
          voice(active.wet, chord[2] + 12, time, BATTLE_BEAT * .28, .018, "triangle", .004, .18, 1800);
        }
      }
      for (const beat of [1.5, 3.5]) {
        voice(active.wet, chord[1] + 12, start + beat * BATTLE_BEAT, BATTLE_BEAT * .2, .012, "square", .002, .09, 1200);
      }
      const melody = phrases[Math.floor(bar / 8)][bar % 8];
      melody.forEach((note, index) => {
        voice(active.wet, note, start + index * BATTLE_BEAT * 1.25, BATTLE_BEAT * .7, .022, "triangle", .03, .3, 1700);
      });
    }

    function pump(active) {
      if (session !== active) return;
      while (active.nextTime < context.currentTime + 1) {
        // A throttled tab must not enqueue a backlog of notes on return.
        if (active.nextTime < context.currentTime - active.barDuration) active.nextTime = context.currentTime + .05;
        if (active.track === "battle") scheduleBattleBar(active, active.bar, active.nextTime);
        else scheduleBar(active, active.bar, active.nextTime);
        active.bar = (active.bar + 1) % LOOP_BARS;
        active.totalBars++;
        active.nextTime += active.barDuration;
      }
    }

    function resume(active) {
      if (context.state !== "running") {
        context.resume().catch(error => {
          if (session === active) { stop(); onError(error); }
        });
      }
    }

    function start(track = "main") {
      if (track !== "main" && track !== "battle") throw new Error(`Traccia musicale sconosciuta: ${track}`);
      try {
        if (session?.track === track) { resume(session); return; }
        if (session) stop();
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) throw new Error("Web Audio non disponibile");
        context ||= new Audio();
        const master = context.createGain(), wet = context.createGain(), dry = context.createGain();
        const reverb = context.createConvolver(), echo = context.createDelay(), feedback = context.createGain();
        const impulse = context.createBuffer(2, context.sampleRate * 4, context.sampleRate);
        for (let channel = 0; channel < 2; channel++) {
          const samples = impulse.getChannelData(channel);
          for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3;
        }
        reverb.buffer = impulse;
        echo.delayTime.value = (track === "battle" ? BATTLE_BEAT : BEAT) * 1.5; feedback.gain.value = .2;
        wet.connect(master); dry.connect(master);
        wet.connect(reverb); reverb.connect(master);
        wet.connect(echo); echo.connect(feedback); feedback.connect(echo); echo.connect(master);
        master.connect(context.destination);
        const now = context.currentTime;
        master.gain.setValueAtTime(.0001, now);
        master.gain.linearRampToValueAtTime(volume * .32, now + 2);
        const active = {
          track, master, wet, dry, reverb, echo, feedback, bar: 0,
          barDuration: track === "battle" ? BATTLE_BAR : BAR, totalBars: 0, nextTime: now + .05, timer: null
        };
        session = active;
        resume(active);
        pump(active);
        active.timer = window.setInterval(() => pump(active), 200);
      } catch (error) {
        if (session) stop();
        onError(error);
      }
    }

    function stop() {
      if (!session) return;
      const active = session; session = null;
      window.clearInterval(active.timer);
      const now = context.currentTime;
      active.master.gain.cancelScheduledValues(now);
      active.master.gain.setValueAtTime(active.master.gain.value, now);
      active.master.gain.linearRampToValueAtTime(0, now + 1.5);
      window.setTimeout(() => {
        [active.wet, active.dry, active.reverb, active.echo, active.feedback, active.master].forEach(node => node.disconnect());
      }, 2000);
    }

    function setVolume(value) {
      if (!Number.isFinite(value) || value < 0 || value > 1) throw new RangeError("Volume non valido");
      volume = value;
      if (session) {
        const now = context.currentTime;
        session.master.gain.cancelScheduledValues(now);
        session.master.gain.setTargetAtTime(volume * .32, now, .08);
      }
    }

    return { start, stop, setVolume };
  }

  window.CosmoMusic = { create };
})();
