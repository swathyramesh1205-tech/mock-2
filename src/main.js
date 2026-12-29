import { InputHandler } from "./input.js";
import { Game } from "./game.js";
import { SoundManager } from "./audio.js";

const canvas = document.getElementById("game-canvas");
const input = new InputHandler();
const sound = new SoundManager();
const game = new Game(canvas, input, sound);

const menuOverlay = document.getElementById("menu-overlay");
const instructionsOverlay = document.getElementById("instructions-overlay");
const startBtn = document.getElementById("start-btn");
const instructionsBtn = document.getElementById("instructions-btn");
const closeInstructionsBtn = document.getElementById("close-instructions-btn");
const soundBtn = document.getElementById("sound-btn");
const levelButtons = document.querySelectorAll(".level-btn");

let selectedLevel = 1;

levelButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    sound.playClick();
    levelButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedLevel = Number(btn.dataset.level) || 1;
  });
});

startBtn.addEventListener("click", () => {
  sound.playClick();
  menuOverlay.classList.add("hidden");
  game.startLevel(selectedLevel);
});

instructionsBtn.addEventListener("click", () => {
  sound.playClick();
  menuOverlay.classList.add("hidden");
  instructionsOverlay.classList.remove("hidden");
});

closeInstructionsBtn.addEventListener("click", () => {
  sound.playClick();
  instructionsOverlay.classList.add("hidden");
  menuOverlay.classList.remove("hidden");
});

soundBtn.addEventListener("click", () => {
  const enabled = sound.toggle();
  soundBtn.textContent = enabled ? "🔊 Sound: ON" : "🔇 Sound: OFF";
});

let lastTime = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  game.update(dt);
  game.render();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
