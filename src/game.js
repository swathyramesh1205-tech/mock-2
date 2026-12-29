import { BraidedAqueductSystem } from "./aqueduct.js";
import { PotentiometerArray } from "./potentiometer.js";
import { DualMotorSystem } from "./motors.js";
import { ChannelBalancer } from "./balancer.js";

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

    this.aqueducts = new BraidedAqueductSystem(this.width, this.height);
    this.potentiometers = new PotentiometerArray(this.width, this.height);
    this.motors = new DualMotorSystem(this.width, this.height);
    this.balancer = new ChannelBalancer(this.width, this.height);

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

  startLevel(level = 1) {
    this.level = level;
    this.started = true;
    this.paused = false;
    this.player.x = this.width * 0.2;
    this.player.y = this.height * 0.5;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.voltage = 100;
    this.player.surging = false;
    this.player.surgeTimer = 0;
  }

  update(dt) {
    if (!this.started) {
      this.time += dt;
      this.aqueducts.update(dt);
      this.input.endFrame();
      return;
    }

    if (this.input.wasPressed("KeyP")) {
      this.paused = !this.paused;
    }

    if (this.paused) {
      this.input.endFrame();
      return;
    }

    this.time += dt;
    this.aqueducts.update(dt);
    this.potentiometers.update(dt, this.input);
    this.motors.update(dt, this.potentiometers);
    const wasLocked = this.balancer.targetLocked;
    this.balancer.update(dt, this.potentiometers, this.motors);
    if (!wasLocked && this.balancer.targetLocked && this.sound) {
      this.sound.playSurge();
    }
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
    this.balancer.render(ctx, this.aqueducts);
    this.motors.render(ctx);
    this.potentiometers.render(ctx);
    this.renderPlayer(ctx);
    this.renderOverlay(ctx);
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
