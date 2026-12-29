export class EMPSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.interval = 10.0;
    this.timer = 6.0;
    this.waveRadius = 0;
    this.waveActive = false;
  }

  update(dt, potentiometers, sound) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = this.interval;
      this.waveActive = true;
      this.waveRadius = 10;
      potentiometers.lockLastUsed(3.0);
      if (sound) sound.playSurge();
    }

    if (this.waveActive) {
      this.waveRadius += 520 * dt;
      if (this.waveRadius > Math.hypot(this.width, this.height)) {
        this.waveActive = false;
      }
    }
  }

  render(ctx) {
    if (this.waveActive) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.width / 2, this.height / 2, this.waveRadius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 107, 107, 0.55)";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // EMP countdown indicator
    ctx.save();
    ctx.fillStyle = this.timer < 2.5 ? "#ff6b6b" : "#84b6cf";
    ctx.font = "10px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`EMP: ${Math.max(0, this.timer).toFixed(1)}s`, 265, 22);
    ctx.restore();
  }
}
