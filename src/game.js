import { BraidedAqueductSystem } from "./aqueduct.js";
import { PotentiometerArray } from "./potentiometer.js";
import { DualMotorSystem } from "./motors.js";
import { ChannelBalancer } from "./balancer.js";
import { EMPSystem } from "./emp.js";
import { FloodgateSystem } from "./floodgates.js";

export class Game {
  constructor(canvas, input, sound = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.input = input;
    this.sound = sound;

    this.width = canvas.width;
    this.height = canvas.height;
    this.started = false;
    this.paused = false;
    this.level = 1;
    this.time = 0;
    this.score = 0;
    this.levelTimer = 0;
    this.result = null; // "win" | "loss" | null
    this.onLevelEnd = null;
    this.unlockedLevel = this.loadProgress();

    this.aqueducts = new BraidedAqueductSystem(this.width, this.height);
    this.potentiometers = new PotentiometerArray(this.width, this.height);
    this.motors = new DualMotorSystem(this.width, this.height);
    this.balancer = new ChannelBalancer(this.width, this.height);
    this.emp = new EMPSystem(this.width, this.height);
    this.floodgates = new FloodgateSystem(this.width, this.height);

    this.player = {
      x: this.width * 0.2,
      y: this.height * 0.5,
      vx: 0,
      vy: 0,
      radius: 14,
      accel: 1200,
      maxSpeed: 280,
      drag: 0.9,
      voltage: 100,
      surging: false,
      surgeTimer: 0
    };
  }

  loadProgress() {
    try {
      const saved = Number(localStorage.getItem("ccv_unlocked_level"));
      return saved >= 1 && saved <= 5 ? saved : 1;
    } catch {
      return 1;
    }
  }

  saveProgress(level) {
    if (level > this.unlockedLevel && level <= 5) {
      this.unlockedLevel = level;
      try {
        localStorage.setItem("ccv_unlocked_level", String(this.unlockedLevel));
      } catch {
        // Ignore storage errors
      }
    }
  }

  startLevel(level = 1) {
    this.level = level;
    this.started = true;
    this.paused = false;
    this.result = null;
    this.levelTimer = 0;
    this.score = 0;
    this.balancer.lockProgress = 0;
    this.balancer.targetLocked = false;
    this.player.x = this.width * 0.2;
    this.player.y = this.height * 0.5;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.voltage = 100;
    this.player.surging = false;
    this.player.surgeTimer = 0;

    if (level === 1) {
      this.tutorialStep = 0;
      this.nodes = [];
      this.emp.interval = 12.0;
      this.emp.timer = 12.0;
      const pots = this.potentiometers.pots;
      pots[0].target = 0.55;
      pots[1].target = 0.60;
      pots[2].target = 0.45;
      pots[3].target = 0.50;
      pots[4].target = 0.50;
      pots[5].target = 0.55;
    } else {
      this.tutorialStep = -1;
      this.emp.interval = level === 5 ? 4.0 : level === 4 ? 5.0 : level === 3 ? 6.5 : 10.0;
      this.emp.timer = level === 5 ? 3.0 : level === 4 ? 3.5 : level === 3 ? 4.0 : 6.0;

      const pots = this.potentiometers.pots;
      pots[0].target = level === 5 ? 0.92 : level === 4 ? 0.18 : level === 2 ? 0.25 : 0.85;
      pots[1].target = level === 5 ? 0.14 : level === 4 ? 0.88 : level === 2 ? 0.78 : 0.20;
      pots[2].target = level === 5 ? 0.84 : level === 4 ? 0.32 : level === 2 ? 0.62 : 0.90;
      pots[3].target = level === 5 ? 0.26 : level === 4 ? 0.76 : level === 2 ? 0.35 : 0.15;
      pots[4].target = level === 5 ? 0.12 : level === 4 ? 0.92 : level === 2 ? 0.50 : 0.75;
      pots[5].target = level === 5 ? 0.90 : level === 4 ? 0.22 : level === 2 ? 0.70 : 0.30;

      // Multiple confluence nodes for Level 2+
      this.nodes = [
        { x: this.width * 0.34, y: this.height * 0.26, radius: 11, phase: 0.0 },
        { x: this.width * 0.50, y: this.height * 0.50, radius: 13, phase: 1.2 },
        { x: this.width * 0.66, y: this.height * 0.74, radius: 11, phase: 2.4 },
        { x: this.width * 0.78, y: this.height * 0.32, radius: 10, phase: 3.6 }
      ];
      if (level >= 5) {
        this.nodes.push(
          { x: this.width * 0.24, y: this.height * 0.72, radius: 12, phase: 4.5 },
          { x: this.width * 0.84, y: this.height * 0.64, radius: 12, phase: 5.2 }
        );
      }
    }
  }

  update(dt) {
    if (!this.started) {
      this.time += dt;
    this.levelTimer += dt;
    if (this.balancer.targetLocked) {
      this.score += Math.round(120 * dt);
    } else {
      this.score += Math.round(this.balancer.balanceScore * 20 * dt);
    }
      this.aqueducts.update(dt);
      this.input.endFrame();
      return;
    }

    if (this.input.wasPressed("KeyP")) {
      this.paused = !this.paused;
    }

    if (this.paused || this.result) {
      this.input.endFrame();
      return;
    }

    this.time += dt;
    this.levelTimer += dt;
    if (this.balancer.targetLocked) {
      this.score += Math.round(120 * dt);
    } else {
      this.score += Math.round(this.balancer.balanceScore * 20 * dt);
    }
    this.aqueducts.update(dt);
    this.potentiometers.update(dt, this.input);
    this.emp.update(dt, this.potentiometers, this.sound);
    this.floodgates.update(dt, this.potentiometers, this.player, this.level, this.sound);
    this.motors.update(dt, this.potentiometers, this.level);
    const wasLocked = this.balancer.targetLocked;
    this.balancer.update(dt, this.potentiometers, this.motors);
    if (!wasLocked && this.balancer.targetLocked) {
      if (this.sound) this.sound.playLockChime();
      this.result = "win";
      this.saveProgress(this.level + 1);
      if (this.onLevelEnd) this.onLevelEnd("win", this.score, this.level);
    } else if (this.level > 1 && this.levelTimer >= 90 && !this.result) {
      this.result = "loss";
      if (this.onLevelEnd) this.onLevelEnd("loss", this.score, this.level);
    }
    this.updateTutorial();
    this.updatePlayer(dt);
    this.input.endFrame();
  }

  updatePlayer(dt) {
    const p = this.player;
    let ax = 0;
    let ay = 0;

    if (this.input.isDown("KeyW") || this.input.isDown("ArrowUp")) ay -= 1;
    if (this.input.isDown("KeyS") || this.input.isDown("ArrowDown")) ay += 1;
    if (this.input.isDown("KeyA") || this.input.isDown("ArrowLeft")) ax -= 1;
    if (this.input.isDown("KeyD") || this.input.isDown("ArrowRight")) ax += 1;

    if (ax !== 0 && ay !== 0) {
      const inv = 1 / Math.SQRT2;
      ax *= inv;
      ay *= inv;
    }

    if (this.input.wasPressed("Space") && p.voltage >= 25 && !p.surging) {
      p.surging = true;
      p.surgeTimer = 0.25;
      p.voltage = Math.max(0, p.voltage - 25);
      if (this.sound) this.sound.playSurge();
    }

    if (p.surging) {
      p.surgeTimer -= dt;
      if (p.surgeTimer <= 0) {
        p.surging = false;
      }
    } else {
      const potBoost = 0.6 + this.potentiometers.getAverageVoltage() * 1.4;
      p.voltage = Math.min(100, p.voltage + 12 * potBoost * dt);
    }

    const boost = p.surging ? 1.85 : 1;
    p.vx += ax * p.accel * boost * dt;
    p.vy += ay * p.accel * boost * dt;

    // Gentle canal current flowing left-to-right
    p.vx += 35 * dt;

    const damping = Math.pow(p.drag, dt * 60);
    p.vx *= damping;
    p.vy *= damping;

    const speed = Math.hypot(p.vx, p.vy);
    const cap = p.maxSpeed * boost;
    if (speed > cap) {
      p.vx = (p.vx / speed) * cap;
      p.vy = (p.vy / speed) * cap;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Keep player inside canal bounds
    const margin = p.radius + 8;
    if (p.x < margin) {
      p.x = margin;
      p.vx = Math.max(0, p.vx);
    } else if (p.x > this.width - margin) {
      p.x = this.width - margin;
      p.vx = Math.min(0, p.vx);
    }

    if (p.y < margin + 36) {
      p.y = margin + 36;
      p.vy = Math.max(0, p.vy);
    } else if (p.y > this.height - margin - 36) {
      p.y = this.height - margin - 36;
      p.vy = Math.min(0, p.vy);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    this.aqueducts.render(ctx, this.time);
    this.floodgates.render(ctx);
    this.renderNodes(ctx);
    this.balancer.render(ctx, this.aqueducts);
    this.motors.render(ctx, this.level);
    this.potentiometers.render(ctx);
    this.emp.render(ctx);
    this.renderPlayer(ctx);
    this.renderOverlay(ctx);
    this.renderTutorial(ctx);
  }

  renderCanal(ctx) {
    // Water background
    ctx.fillStyle = "#0b1824";
    ctx.fillRect(0, 0, this.width, this.height);

    // Canal banks
    ctx.fillStyle = "#12293b";
    ctx.fillRect(0, 0, this.width, 36);
    ctx.fillRect(0, this.height - 36, this.width, 36);

    ctx.strokeStyle = "#2b6c8c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 36);
    ctx.lineTo(this.width, 36);
    ctx.moveTo(0, this.height - 36);
    ctx.lineTo(this.width, this.height - 36);
    ctx.stroke();

    // Flowing current lines
    ctx.strokeStyle = "rgba(56, 232, 255, 0.14)";
    ctx.lineWidth = 1.5;
    const offset = (this.time * 90) % 120;
    for (let y = 76; y < this.height - 50; y += 56) {
      for (let x = -120 + offset; x < this.width; x += 120) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 48, y);
        ctx.stroke();
      }
    }
  }

  renderPlayer(ctx) {
    const p = this.player;
    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.surging) {
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 9, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56, 232, 255, 0.25)";
      ctx.fill();
    } else {
      const aura = p.radius + 3 + Math.sin(this.time * 4) * 2;
      ctx.beginPath();
      ctx.arc(0, 0, aura, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(56, 232, 255, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.surging ? "#8ff7ff" : "#38e8ff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#d8faff";
    ctx.stroke();

    ctx.restore();
  }

  updateTutorial() {
    if (this.level !== 1 || this.tutorialStep < 0) return;

    if (this.tutorialStep === 0 &&
        (this.input.isDown("KeyW") || this.input.isDown("KeyA") ||
         this.input.isDown("KeyS") || this.input.isDown("KeyD") ||
         this.input.isDown("ArrowUp") || this.input.isDown("ArrowDown") ||
         this.input.isDown("ArrowLeft") || this.input.isDown("ArrowRight"))) {
      this.tutorialStep = 1;
    } else if (this.tutorialStep === 1 && this.player.surging) {
      this.tutorialStep = 2;
    } else if (this.tutorialStep === 2 && this.balancer.targetLocked) {
      this.tutorialStep = 3;
    }
  }

  renderTutorial(ctx) {
    if (this.level !== 1 || !this.started || this.tutorialStep < 0) return;

    const messages = [
      "TUTORIAL 1/3: Use WASD or Arrow Keys to steer through the canal.",
      "TUTORIAL 2/3: Press SPACE to trigger a Voltage Surge.",
      "TUTORIAL 3/3: Drag the sliders (or 1-4 + [ / ]) to the gold target notches.",
      "TUTORIAL COMPLETE! Confluence stabilized."
    ];
    const msg = messages[this.tutorialStep] || "";
    if (!msg) return;

    ctx.save();
    ctx.fillStyle = "rgba(7, 13, 20, 0.82)";
    ctx.fillRect(this.width / 2 - 270, this.height - 62, 540, 26);
    ctx.strokeStyle = "#38e8ff";
    ctx.strokeRect(this.width / 2 - 270, this.height - 62, 540, 26);
    ctx.fillStyle = "#d8f3ff";
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(msg, this.width / 2, this.height - 45);
    ctx.restore();
  }

  renderNodes(ctx) {
    if (!this.nodes || this.nodes.length === 0) return;
    for (const n of this.nodes) {
      const pulse = 0.55 + Math.sin(this.time * 3 + n.phase) * 0.35;
      ctx.save();
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius + 5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(92, 242, 255, ${pulse * 0.25})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
      ctx.fillStyle = this.balancer.targetLocked ? "#5cf2ff" : "#16425b";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#8ff7ff";
      ctx.stroke();
      ctx.restore();
    }
  }

  renderOverlay(ctx) {
    const p = this.player;

    // Voltage bar
    ctx.fillStyle = "rgba(7, 13, 20, 0.75)";
    ctx.fillRect(14, 8, 164, 20);
    ctx.fillStyle = p.voltage >= 25 ? "#38e8ff" : "#ff6b6b";
    ctx.fillRect(16, 10, (160 * p.voltage) / 100, 16);
    ctx.strokeStyle = "#2b6c8c";
    ctx.strokeRect(14, 8, 164, 20);

    const avgV = (this.potentiometers.getAverageVoltage() * this.potentiometers.vin).toFixed(2);
    ctx.fillStyle = "#9ac6db";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`DIV: ${avgV}V`, 188, 22);

    // Score & Timer
    ctx.fillStyle = "#d8f3ff";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.fillText(`SCORE: ${this.score}   TIME: ${this.levelTimer.toFixed(1)}s`, 14, 68);

    // Motor Status summary
    const mStatus = this.motors.motors
      .filter((m) => !m.level4Only || this.level >= 4)
      .map((m) => `${m.id}:${Math.round(m.rpm)}`)
      .join("  ");
    ctx.fillStyle = "#84b6cf";
    ctx.font = "10px Segoe UI, sans-serif";
    ctx.fillText(`MOTORS  ${mStatus}`, 14, 84);

    if (this.paused) {
      ctx.fillStyle = "rgba(7, 13, 20, 0.65)";
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.fillStyle = "#d8f3ff";
      ctx.font = "bold 28px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", this.width / 2, this.height / 2);
    }
  }
}
