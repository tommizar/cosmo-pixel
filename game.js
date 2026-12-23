(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const background = document.createElement("canvas");
  const bg = background.getContext("2d");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayDescription = document.getElementById("overlay-description");
  const launch = document.getElementById("launch");
  const scoreDisplay = document.getElementById("score");
  const livesDisplay = document.getElementById("lives");
  const soundButton = document.getElementById("sound");
  const joystick = document.getElementById("joystick");
  const held = new Set(), pointers = new Map(), keys = new Map(), activeKeys = new Set(), buttonPointers = [];
  const stars = Array.from({ length: 75 }, () => ({ x: Math.random(), y: Math.random(), size: .5 + Math.random() * 1.8, speed: .006 + Math.random() * .025 }));
  let W = 0, H = 0, scale = 1;
  let state = "title", score = 0, best = 0, lives = 3, time = 0, spawn = 0, shot = 0, boost = 0, invincible = 0;
  let stickPointer = null, stickX = 0, stickY = 0;
  let player = { x: 0, y: 0 }, bullets = [], objects = [], particles = [], audio = null, muted = false, last = 0;
  try { best = Number(localStorage.getItem("cosmo-pixel-best")) || 0; } catch (_) { /* Storage is optional. */ }

  function resize() {
    const width = window.innerWidth, height = window.innerHeight;
    const oldW = W, oldH = H;
    scale = Math.min(width, height) / 600;
    W = width / scale; H = height / scale;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    ctx.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
    background.width = canvas.width; background.height = canvas.height;
    bg.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
    paintBackground();
    if (oldW && oldH) {
      player.x = Math.min(W - 22, Math.max(22, player.x * W / oldW));
      player.y = Math.min(H - 25, Math.max(25, player.y * H / oldH));
      for (const entity of [...bullets, ...objects, ...particles]) {
        entity.x *= W / oldW; entity.y *= H / oldH;
      }
    } else player = { x: W * .5, y: H * .57 };
  }
  function paintBackground() {
    const sky = bg.createLinearGradient(0, 0, W, H);
    sky.addColorStop(0, "#071727"); sky.addColorStop(.45, "#15515b"); sky.addColorStop(1, "#071b2c");
    bg.fillStyle = sky; bg.fillRect(0, 0, W, H);
    function glow(x, y, radius, color) {
      const gradient = bg.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, color); gradient.addColorStop(1, "transparent");
      bg.fillStyle = gradient; bg.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    glow(W * .26, H * .25, H * .55, "#65ddd35c");
    glow(W * .76, H * .2, H * .46, "#936baf42");
    glow(W * .62, H * .85, H * .46, "#277d8666");
    bg.save(); bg.translate(W * .84, H * .13);
    const planet = bg.createRadialGradient(-15, -20, 2, 0, 0, 95);
    planet.addColorStop(0, "#ffd2a2"); planet.addColorStop(.48, "#d88978"); planet.addColorStop(1, "#8b566d");
    bg.fillStyle = planet; bg.beginPath(); bg.arc(0, 0, 67, 0, Math.PI * 2); bg.fill();
    bg.strokeStyle = "#ffccad80"; bg.lineWidth = 9; bg.beginPath(); bg.ellipse(0, 0, 98, 21, -.25, 0, Math.PI); bg.stroke();
    bg.strokeStyle = "#ffdebeaa"; bg.lineWidth = 2; bg.beginPath(); bg.ellipse(0, 0, 98, 21, -.25, 0, Math.PI); bg.stroke();
    bg.restore();
  }
  window.addEventListener("resize", resize);
  resize();

  function sound(freq, duration = .07, type = "square") {
    if (muted) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume().catch(() => {});
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      oscillator.type = type; oscillator.frequency.value = freq;
      gain.gain.setValueAtTime(.035, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
      oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.start(); oscillator.stop(audio.currentTime + duration);
    } catch (_) { /* Audio is optional when unavailable. */ }
  }
  function updateHud() {
    scoreDisplay.textContent = String(score).padStart(5, "0");
    livesDisplay.textContent = "♥ ".repeat(lives).trim() || "—";
    livesDisplay.setAttribute("aria-label", `${lives} vite`);
  }
  function showOverlay(title, description, button) {
    overlayTitle.textContent = title;
    overlayDescription.textContent = description;
    launch.firstChild.textContent = button + " ";
    overlay.hidden = false;
  }
  function reset() {
    score = 0; lives = 3; time = 0; spawn = 1; shot = 0; boost = 0; invincible = 1.5;
    resetJoystick();
    player = { x: W * .5, y: H * .58 }; bullets = []; objects = []; particles = [];
    state = "playing"; overlay.hidden = true; updateHud();
  }
  function pause() {
    resetJoystick();
    state = "paused";
    showOverlay("MISSIONE IN PAUSA", "Prenditi una pausa, comandante. La galassia ti aspetta!", "RIPRENDI");
  }
  function press(control) {
    if (control === "start") {
      if (state === "title" || state === "gameover") reset();
      else if (state === "playing") pause();
      else { state = "playing"; overlay.hidden = true; }
      sound(480);
    } else if (control === "select") {
      muted = !muted;
      soundButton.setAttribute("aria-label", muted ? "Attiva audio" : "Disattiva audio");
      soundButton.firstChild.textContent = muted ? "♪̸" : "♫";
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
  function resetJoystick() {
    const pointer = stickPointer;
    stickPointer = null; stickX = 0; stickY = 0;
    joystick.style.setProperty("--stick-x", "0px");
    joystick.style.setProperty("--stick-y", "0px");
    joystick.classList.remove("is-active");
    if (pointer !== null && joystick.hasPointerCapture(pointer)) joystick.releasePointerCapture(pointer);
  }
  function moveJoystick(event) {
    const rect = joystick.getBoundingClientRect();
    const radius = rect.width * .28;
    const x = (event.clientX - (rect.left + rect.width / 2)) / radius;
    const y = (event.clientY - (rect.top + rect.height / 2)) / radius;
    const distance = Math.hypot(x, y);
    const limited = Math.min(1, distance);
    const directionX = distance ? x / distance : 0;
    const directionY = distance ? y / distance : 0;
    const magnitude = Math.max(0, (limited - .08) / .92);
    stickX = directionX * magnitude;
    stickY = directionY * magnitude;
    joystick.style.setProperty("--stick-x", `${directionX * limited * radius}px`);
    joystick.style.setProperty("--stick-y", `${directionY * limited * radius}px`);
  }
  joystick.addEventListener("pointerdown", event => {
    if (state !== "playing" || stickPointer !== null) return;
    event.preventDefault();
    stickPointer = event.pointerId;
    joystick.setPointerCapture(event.pointerId);
    joystick.classList.add("is-active");
    moveJoystick(event);
  });
  joystick.addEventListener("pointermove", event => {
    if (event.pointerId === stickPointer) { event.preventDefault(); moveJoystick(event); }
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    joystick.addEventListener(type, event => {
      if (event.pointerId === stickPointer) resetJoystick();
    });
  }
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
    button.addEventListener("pointerup", end);
    button.addEventListener("pointercancel", end);
    button.addEventListener("lostpointercapture", end);
  });
  const keyMap = { ArrowUp:"up", w:"up", ArrowDown:"down", s:"down", ArrowLeft:"left", a:"left", ArrowRight:"right", d:"right", z:"a", x:"b", Enter:"start", Shift:"select" };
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
  function clearInput() {
    held.clear(); keys.clear(); pointers.clear(); activeKeys.clear();
    resetJoystick();
    buttonPointers.forEach(active => active.clear());
    document.querySelectorAll(".is-pressed").forEach(button => button.classList.remove("is-pressed"));
    if (state === "playing") pause();
  }
  window.addEventListener("blur", clearInput);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearInput(); });

  function burst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2, speed = 25 + Math.random() * 115;
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .3 + Math.random() * .5, color, size: 2 + Math.random() * 4 });
    }
  }
  function update(dt) {
    for (const star of stars) star.y = (star.y + star.speed * dt) % 1;
    if (state !== "playing") return;
    time += dt; invincible = Math.max(0, invincible - dt); boost = Math.max(0, boost - dt); shot -= dt; spawn -= dt;
    const keyboardX = Number(held.has("right")) - Number(held.has("left"));
    const keyboardY = Number(held.has("down")) - Number(held.has("up"));
    const keyboardLength = Math.hypot(keyboardX, keyboardY);
    const dx = keyboardLength ? keyboardX / keyboardLength : stickX;
    const dy = keyboardLength ? keyboardY / keyboardLength : stickY;
    const speed = boost > 1.75 ? 460 : 220;
    player.x = Math.max(24, Math.min(W - 24, player.x + dx * speed * dt));
    player.y = Math.max(36, Math.min(H - 28, player.y + dy * speed * dt));
    if (held.has("a") && shot <= 0) {
      bullets.push({ x: player.x, y: player.y - 28 }); shot = .19; sound(660, .035);
    }
    if (spawn <= 0) {
      const enemy = Math.random() < Math.min(.38, .12 + time / 180);
      const size = enemy ? 25 : 19 + Math.random() * 13;
      objects.push({ x: size + Math.random() * (W - size * 2), y: -40, size, speed: 70 + Math.random() * 55 + Math.min(time / 4, 70), enemy, hp: enemy ? 2 : 1, phase: Math.random() * 7, rotation: Math.random() * 6 });
      spawn = Math.max(.3, .9 - time / 180) * (.7 + Math.random() * .6);
    }
    for (const bullet of bullets) bullet.y -= 450 * dt;
    for (const object of objects) {
      object.y += object.speed * dt; object.rotation += dt * .3;
      if (object.enemy) object.x += Math.sin(time * 3 + object.phase) * 55 * dt;
      for (const bullet of bullets) {
        if (!bullet.dead && Math.hypot(bullet.x - object.x, bullet.y - object.y) < object.size + 5) {
          bullet.dead = true; object.hp--; burst(bullet.x, bullet.y, "#ffe68b", 5); sound(260, .045);
          if (object.hp <= 0) { object.dead = true; score += object.enemy ? 30 : 10; updateHud(); burst(object.x, object.y, object.enemy ? "#93e7e4" : "#fcb77e", 15); sound(120, .09, "sawtooth"); }
          break;
        }
      }
      if (!object.dead && invincible <= 0 && Math.hypot(player.x - object.x, player.y - object.y) < object.size + 17) {
        object.dead = true; lives--; invincible = 1.5; updateHud(); burst(player.x, player.y, "#ffcb81", 20); sound(80, .2, "sawtooth");
        if (lives <= 0) {
          state = "gameover";
          resetJoystick();
          if (score > best) { best = score; try { localStorage.setItem("cosmo-pixel-best", String(best)); } catch (_) { /* Storage is optional. */ } }
          showOverlay("FINE MISSIONE", `Punteggio: ${score} · Record: ${best}`, "RIPROVA");
        }
      }
    }
    bullets = bullets.filter(b => !b.dead && b.y > -20);
    objects = objects.filter(o => !o.dead && o.y < H + 50);
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0);
  }

  function shape(points, fill, stroke = "#173b43", line = 3) {
    ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = line; ctx.strokeStyle = stroke; ctx.lineJoin = "round"; ctx.stroke();
  }
  function ship(x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.shadowColor = "#48dcd9"; ctx.shadowBlur = 18;
    shape([[-10,20],[-6,41],[0,30],[6,41],[10,20]], "#ffa55f", "#ffcf87", 2);
    ctx.shadowBlur = 0;
    shape([[-12,-5],[-28,8],[-29,24],[-10,18]], "#e17c65");
    shape([[12,-5],[28,8],[29,24],[10,18]], "#e17c65");
    shape([[0,-32],[11,-19],[16,8],[12,24],[-12,24],[-16,8],[-11,-19]], "#e8d2b2");
    shape([[0,-27],[7,-14],[8,0],[0,5],[-8,0],[-7,-14]], "#4ab3c4", "#27616b", 2);
    shape([[-9,10],[9,10],[8,21],[-8,21]], "#fa9a71", "#9d5a50", 2);
    ctx.fillStyle = "#c8ffff"; ctx.beginPath(); ctx.ellipse(-3,-13,2,5,.3,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
  function asteroid(object) {
    ctx.save(); ctx.translate(object.x, object.y); ctx.rotate(object.rotation);
    const s = object.size;
    shape([[-s*.95,-s*.2],[-s*.7,-s*.75],[-s*.1,-s],[s*.55,-s*.8],[s,-s*.2],[s*.78,s*.55],[s*.25,s*.95],[-s*.5,s*.8],[-s,s*.35]], "#ac745d", "#513f3c", 3);
    ctx.fillStyle = "#875a50"; ctx.beginPath(); ctx.ellipse(-s*.3,-s*.22,s*.22,s*.15,-.5,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s*.32,s*.25,s*.18,s*.13,.5,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = "#e7a58b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-s*.7,-s*.42); ctx.lineTo(-s*.35,-s*.7); ctx.lineTo(0,-s*.72); ctx.stroke();
    ctx.restore();
  }
  function enemy(object) {
    ctx.save(); ctx.translate(object.x, object.y);
    shape([[-23,-3],[-13,-11],[13,-11],[23,-3],[17,7],[-17,7]], "#d17d8c", "#473c50");
    shape([[-11,-10],[-7,-19],[7,-19],[11,-10]], "#8de1e0", "#473c50", 2);
    ctx.fillStyle = "#ffedb2"; for (const x of [-13,0,13]) { ctx.beginPath(); ctx.arc(x,2,2.5,0,Math.PI*2); ctx.fill(); }
    ctx.restore();
  }
  function draw() {
    ctx.drawImage(background, 0, 0, W, H);
    for (const star of stars) {
      ctx.fillStyle = "#e3ffffb3"; ctx.beginPath(); ctx.arc(star.x * W, star.y * H, star.size, 0, Math.PI * 2); ctx.fill();
    }
    for (const bullet of bullets) {
      ctx.save(); ctx.shadowColor = "#ffe092"; ctx.shadowBlur = 14; ctx.strokeStyle = "#fff4b8";
      ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bullet.x, bullet.y - 8); ctx.lineTo(bullet.x, bullet.y + 4); ctx.stroke(); ctx.restore();
    }
    for (const object of objects) { if (object.enemy) enemy(object); else asteroid(object); }
    for (const p of particles) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (invincible <= 0 || Math.floor(invincible * 10) % 2 === 0) ship(player.x, player.y);
  }
  function frame(timestamp) {
    const dt = last ? Math.min((timestamp - last) / 1000, .05) : 0;
    last = timestamp; update(dt); draw(); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
