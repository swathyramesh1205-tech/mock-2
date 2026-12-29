import { InputHandler } from "./input.js";
import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const input = new InputHandler();
const game = new Game(canvas, input);

let lastTime = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  game.update(dt);
  game.render();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
