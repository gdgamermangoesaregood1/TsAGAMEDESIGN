import { FPS, Game, HEIGHT, WIDTH } from "./game.js";
import { Soundtrack } from "./music.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d", { alpha: false });
const stage = document.getElementById("stage");
const overlay = document.getElementById("start-overlay");
const playBtn = document.getElementById("play-btn");
const playFsBtn = document.getElementById("play-fs-btn");
const fsBtn = document.getElementById("fs-btn");
const muteBtn = document.getElementById("mute-btn");

canvas.width = WIDTH;
canvas.height = HEIGHT;
ctx.imageSmoothingEnabled = false;

const game = new Game();
const soundtrack = new Soundtrack();

const keys = Object.create(null);
const eventQueue = [];
let mouse = [200, 90];
let started = false;

const GAME_KEYS = new Set([
  "Space",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "KeyE",
  "KeyF",
  "KeyR",
  "Enter",
  "ShiftLeft",
  "ShiftRight",
]);

function updateMouseFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = Math.round(((e.clientX - rect.left) / rect.width) * WIDTH);
  const y = Math.round(((e.clientY - rect.top) / rect.height) * HEIGHT);
  mouse = [
    Math.max(0, Math.min(WIDTH - 1, x)),
    Math.max(0, Math.min(HEIGHT - 1, y)),
  ];
}

window.addEventListener("keydown", (e) => {
  if (!started) {
    if (e.code === "Enter" || e.code === "Space") {
      e.preventDefault();
      startGame(false);
    }
    return;
  }
  if (GAME_KEYS.has(e.code)) {
    e.preventDefault();
  }
  if (!e.repeat) {
    eventQueue.push({ type: "keydown", code: e.code });
  }
  keys[e.code] = true;
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

window.addEventListener("blur", () => {
  for (const code of Object.keys(keys)) {
    keys[code] = false;
  }
});

canvas.addEventListener("mousemove", updateMouseFromEvent);
canvas.addEventListener("mousedown", (e) => {
  if (!started) return;
  updateMouseFromEvent(e);
  soundtrack.unlock();
  eventQueue.push({ type: "mousedown", button: e.button });
});

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await stage.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch {
    // Ignore if fullscreen is blocked by the browser.
  }
}

function syncFullscreenButton() {
  fsBtn.textContent = document.fullscreenElement ? "EXIT FULLSCREEN" : "FULLSCREEN";
}

document.addEventListener("fullscreenchange", syncFullscreenButton);
fsBtn.addEventListener("click", () => {
  toggleFullscreen();
  canvas.focus();
});

muteBtn.addEventListener("click", () => {
  const muted = soundtrack.toggleMute();
  muteBtn.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
  canvas.focus();
});

async function startGame(requestFs) {
  if (started) return;
  started = true;
  overlay.classList.add("hidden");
  soundtrack.unlock();
  if (requestFs) {
    await toggleFullscreen();
  }
  canvas.focus();
}

playBtn.addEventListener("click", () => startGame(false));
playFsBtn.addEventListener("click", () => startGame(true));

// Render initial frame behind the start overlay.
game.draw(canvas, ctx, mouse);

const STEP_MS = 1000 / FPS;
let lastTime = performance.now();
let accumulator = 0;

function loop(now) {
  const dt = Math.min(100, Math.max(0, now - lastTime));
  lastTime = now;

  if (started) {
    accumulator += dt;
    let steps = 0;
    while (accumulator >= STEP_MS && steps < 4) {
      const batch = eventQueue.splice(0, eventQueue.length);
      game.update(keys, batch, mouse);
      soundtrack.update(game.level_index, game.scene);
      accumulator -= STEP_MS;
      steps += 1;
    }
  }

  game.draw(canvas, ctx, mouse);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
