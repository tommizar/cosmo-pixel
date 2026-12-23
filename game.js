(() => {
  "use strict";
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const dark = "#263b2b", mid = "#526e45", light = "#9eaf7d", pale = "#c4d29d";
  const held = new Set(), pointers = new Map(), keys = new Map();
  const stars = Array.from({ length: 28 }, () => ({ x: Math.random() * W, y: Math.random() * H, speed: 5 + Math.random() * 14 }));
  let state = "title", score = 0, best = 0, lives = 3, time = 0, spawn = 0, shot = 0, boost = 0, invincible = 0;
  let player = { x: 80, y: 120 }, bullets = [], objects = [], particles = [], audio = null, muted = false, last = 0;
  try { best = Number(localStorage.getItem("cosmo-pixel-best")) || 0; } catch (_) { /* Storage can be disabled. */ }

  function sound(freq, duration = .07, type = "square") {
    if (muted) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      oscillator.type = type; oscillator.frequency.value = freq;
      gain.gain.setValueAtTime(.035, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
      oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.start(); oscillator.stop(audio.currentTime + duration);
    } catch (_) { /* Audio is optional when unavailable. */ }
  }
  function reset() {
    score = 0; lives = 3; time = 0; spawn = .8; shot = 0; boost = 0; invincible = 1.5;
    player = { x: 80, y: 120 }; bullets = []; objects = []; particles = [];
    state = "playing";
  }
  function press(control) {
    if (control === "start") {
      if (state === "title" || state === "gameover") reset();
      else state = state === "playing" ? "paused" : "playing";
      sound(480);
    } else if (control === "select") {
      muted = !muted;
      if (!muted) sound(600);
    } else if (control === "b" && state === "playing" && boost <= 0) {
      boost = 2; invincible = Math.max(invincible, .35); sound(180, .12, "sawtooth");
    }
  }
  function acquire(control, source) {
    const alreadyHeld = held.has(control);
    source.set(control, (source.get(control) || 0) + 1);
    held.add(control);
    if (!alreadyHeld) press(control);
  }
  function release(control, source) {
    const count = source.get(control) || 0;
    if (count > 1) source.set(control, count - 1); else source.delete(control);
    if (!pointers.has(control) && !keys.has(control)) held.delete(control);
  }
  document.querySelectorAll("[data-control]").forEach(button => {
    const control = button.dataset.control;
    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      if (!button.activePointers) button.activePointers = new Set();
      if (button.activePointers.has(event.pointerId)) return;
      button.activePointers.add(event.pointerId); button.classList.add("is-pressed");
      acquire(control, pointers);
    });
    const end = event => {
      if (!button.activePointers?.delete(event.pointerId)) return;
      if (!button.activePointers.size) button.classList.remove("is-pressed");
      release(control, pointers);
    };
    button.addEventListener("pointerup", end);
    button.addEventListener("pointercancel", end);
    button.addEventListener("lostpointercapture", end);
  });
  const keyMap = { ArrowUp:"up", w:"up", ArrowDown:"down", s:"down", ArrowLeft:"left", a:"left", ArrowRight:"right", d:"right", z:"a", x:"b", Enter:"start", Shift:"select" };
  const activeKeys = new Set();
  window.addEventListener("keydown", event => {
    const control = keyMap[event.key];
    if (!control) return;
    event.preventDefault();
    if (!activeKeys.has(event.key)) { activeKeys.add(event.key); acquire(control, keys); }
  });
  window.addEventListener("keyup", event => {
    const control = keyMap[event.key];
    if (control && activeKeys.delete(event.key)) { event.preventDefault(); release(control, keys); }
  });
  window.addEventListener("blur", () => {
    held.clear(); keys.clear(); pointers.clear(); activeKeys.clear();
    document.querySelectorAll(".is-pressed").forEach(button => { button.classList.remove("is-pressed"); button.activePointers?.clear(); });
    if (state === "playing") state = "paused";
  });

  function rect(x, y, w, h, color = dark) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
  function text(value, x, y, size = 8, color = dark, align = "left") {
    ctx.fillStyle = color; ctx.font = `bold ${size}px monospace`; ctx.textAlign = align; ctx.textBaseline = "top"; ctx.fillText(value, x, y);
  }
  function ship(x, y) {
    rect(x - 1, y - 7, 3, 3); rect(x - 3, y - 4, 7, 6); rect(x - 6, y, 13, 4);
    rect(x - 7, y + 3, 5, 3); rect(x + 3, y + 3, 5, 3); rect(x - 1, y - 2, 3, 3, pale);
    rect(x - 2, y + 5, 5, 2, mid);
  }
  function burst(x, y) {
    for (let i = 0; i < 7; i++) particles.push({ x, y, vx: (Math.random() - .5) * 55, vy: (Math.random() - .5) * 55, life: .3 + Math.random() * .3 });
  }
  function update(dt) {
    for (const star of stars) { star.y += star.speed * dt; if (star.y > H) { star.y = 0; star.x = Math.random() * W; } }
    if (state !== "playing") return;
    time += dt; invincible = Math.max(0, invincible - dt); boost = Math.max(0, boost - dt); shot -= dt; spawn -= dt;
    let dx = Number(held.has("right")) - Number(held.has("left"));
    let dy = Number(held.has("down")) - Number(held.has("up"));
    const length = Math.hypot(dx, dy) || 1;
    const speed = boost > 1.75 ? 155 : 74;
    player.x = Math.max(7, Math.min(W - 8, player.x + dx / length * speed * dt));
    player.y = Math.max(18, Math.min(H - 8, player.y + dy / length * speed * dt));
    if (held.has("a") && shot <= 0) {
      bullets.push({ x: player.x, y: player.y - 8 }); shot = .19; sound(660, .035);
    }
    if (spawn <= 0) {
      const enemy = Math.random() < Math.min(.38, .12 + time / 180);
      objects.push({ x: 8 + Math.random() * (W - 16), y: -10, size: enemy ? 7 : 6 + Math.random() * 4, speed: 23 + Math.random() * 20 + Math.min(time / 8, 24), enemy, hp: enemy ? 2 : 1, phase: Math.random() * 7 });
      spawn = Math.max(.3, .9 - time / 180) * (.7 + Math.random() * .6);
    }
    for (const bullet of bullets) bullet.y -= 150 * dt;
    for (const object of objects) {
      object.y += object.speed * dt;
      if (object.enemy) object.x += Math.sin(time * 3 + object.phase) * 20 * dt;
      for (const bullet of bullets) {
        if (!bullet.dead && Math.abs(bullet.x - object.x) < object.size && Math.abs(bullet.y - object.y) < object.size) {
          bullet.dead = true; object.hp--; burst(bullet.x, bullet.y); sound(260, .045);
          if (object.hp <= 0) { object.dead = true; score += object.enemy ? 30 : 10; burst(object.x, object.y); sound(120, .09, "sawtooth"); }
          break;
        }
      }
      if (!object.dead && invincible <= 0 && Math.abs(player.x - object.x) < object.size + 5 && Math.abs(player.y - object.y) < object.size + 5) {
        object.dead = true; lives--; invincible = 1.5; burst(player.x, player.y); sound(80, .2, "sawtooth");
        if (lives <= 0) {
          state = "gameover";
          if (score > best) { best = score; try { localStorage.setItem("cosmo-pixel-best", String(best)); } catch (_) { /* Storage can be disabled. */ } }
        }
      }
    }
    bullets = bullets.filter(b => !b.dead && b.y > -5);
    objects = objects.filter(o => !o.dead && o.y < H + 12);
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0);
  }
  function draw() {
    rect(0, 0, W, H, light);
    for (const star of stars) rect(star.x, star.y, 1, 1, mid);
    if (state === "title") {
      text("COSMO", 80, 20, 20, dark, "center"); text("PIXEL", 80, 41, 20, dark, "center");
      rect(36, 66, 88, 1, mid); text("AVVENTURA SPAZIALE", 80, 71, 6, dark, "center");
      ship(80, 100); text("PREMI START", 80, 120, 8, dark, "center"); return;
    }
    for (const bullet of bullets) rect(bullet.x - 1, bullet.y - 3, 2, 5);
    for (const object of objects) {
      const s = Math.round(object.size), x = Math.round(object.x), y = Math.round(object.y);
      if (object.enemy) {
        rect(x - 3, y - 5, 6, 2); rect(x - 6, y - 3, 12, 6); rect(x - 8, y, 16, 3);
        rect(x - 4, y + 3, 3, 2); rect(x + 2, y + 3, 3, 2); rect(x - 2, y - 2, 4, 2, pale);
      } else {
        rect(x - s + 2, y - s, s * 2 - 4, s * 2); rect(x - s, y - s + 3, s * 2, s * 2 - 6);
        rect(x - 3, y - 4, 3, 3, mid); rect(x + 2, y + 1, 3, 2, mid);
      }
    }
    for (const p of particles) rect(p.x, p.y, 2, 2, dark);
    if (invincible <= 0 || Math.floor(invincible * 10) % 2 === 0) ship(player.x, player.y);
    rect(0, 0, W, 13, dark); text(String(score).padStart(5, "0"), 4, 3, 7, pale);
    text("VITE " + lives, 112, 3, 7, pale); if (muted) text("X", 92, 3, 7, pale);
    if (state === "paused" || state === "gameover") {
      rect(20, 48, 120, 50, dark); rect(22, 50, 116, 46, light);
      text(state === "paused" ? "PAUSA" : "FINE PARTITA", 80, 57, 10, dark, "center");
      text(state === "paused" ? "PREMI START" : "RECORD " + best, 80, 75, 7, dark, "center");
      if (state === "gameover") text("START PER RIPROVARE", 80, 85, 6, dark, "center");
    }
  }
  function frame(timestamp) {
    const dt = last ? Math.min((timestamp - last) / 1000, .05) : 0;
    last = timestamp; update(dt); draw(); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
