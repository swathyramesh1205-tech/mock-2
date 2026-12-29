import { InputHandler } from "./input.js";
import { Game } from "./game.js";
import { SoundManager } from "./audio.js";

const canvas = document.getElementById("game-canvas");
const input = new InputHandler();
const sound = new SoundManager();
const game = new Game(canvas, input, sound);

const menuOverlay = document.getElementById("menu-overlay");
const instructionsOverlay = document.getElementById("instructions-overlay");
const resultOverlay = document.getElementById("result-overlay");
const resultTitle = document.getElementById("result-title");
const resultSubtitle = document.getElementById("result-subtitle");
const startBtn = document.getElementById("start-btn");
const instructionsBtn = document.getElementById("instructions-btn");
const closeInstructionsBtn = document.getElementById("close-instructions-btn");
const nextLevelBtn = document.getElementById("next-level-btn");
const restartBtn = document.getElementById("restart-btn");
const menuBtn = document.getElementById("menu-btn");
const soundBtn = document.getElementById("sound-btn");
const levelButtons = document.querySelectorAll(".level-btn");

let selectedLevel = 1;

function refreshLevelLocks() {
  levelButtons.forEach((btn) => {
    const lvl = Number(btn.dataset.level) || 1;
    btn.disabled = lvl > game.unlockedLevel;
  });
}

refreshLevelLocks();

game.onLevelEnd = (outcome, score, level) => {
  refreshLevelLocks();
  if (outcome === "win") {
    const hasNext = level < 5;
    resultTitle.textContent = hasNext ? `VICTORY — LEVEL ${level} COMPLETE!` : "VICTORY — ALL LEVELS COMPLETE!";
    resultSubtitle.textContent = hasNext
      ? `Score: ${score} — Ready to play Level ${level + 1}?`
      : `Final Score: ${score} — Master Confluence stabilized!`;
    nextLevelBtn.classList.toggle("hidden", !hasNext);
    restartBtn.classList.toggle("primary-btn", !hasNext);
    restartBtn.classList.toggle("secondary-btn", hasNext);
  } else {
    resultTitle.textContent = "CONFLUENCE OVERLOAD";
    resultSubtitle.textContent = `Score: ${score}`;
    nextLevelBtn.classList.add("hidden");
    restartBtn.classList.add("primary-btn");
    restartBtn.classList.remove("secondary-btn");
  }
  resultOverlay.classList.remove("hidden");
};

nextLevelBtn.addEventListener("click", () => {
  sound.playClick();
  resultOverlay.classList.add("hidden");
  selectedLevel = Math.min(5, game.level + 1);
  levelButtons.forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.level) === selectedLevel);
  });
  game.startLevel(selectedLevel);
});

restartBtn.addEventListener("click", () => {
  sound.playClick();
  resultOverlay.classList.add("hidden");
  game.startLevel(selectedLevel);
});

menuBtn.addEventListener("click", () => {
  sound.playClick();
  resultOverlay.classList.add("hidden");
  refreshLevelLocks();
  menuOverlay.classList.remove("hidden");
});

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

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * canvas.width,
    y: ((e.clientY - rect.top) / rect.height) * canvas.height
  };
}

canvas.addEventListener("pointerdown", (e) => {
  const pos = getCanvasCoords(e);
  if (game.potentiometers.onPointerDown(pos.x, pos.y)) {
    canvas.setPointerCapture(e.pointerId);
    sound.playClick();
  }
});

canvas.addEventListener("pointermove", (e) => {
  const pos = getCanvasCoords(e);
  game.potentiometers.onPointerMove(pos.x);
});

canvas.addEventListener("pointerup", (e) => {
  game.potentiometers.onPointerUp();
  if (canvas.hasPointerCapture(e.pointerId)) {
    canvas.releasePointerCapture(e.pointerId);
  }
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
