export class ChannelBalancer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.balanceScore = 0;
    this.targetLocked = false;
    this.lockProgress = 0;
  }

  update(dt, potentiometers, motors) {
    const pots = potentiometers.pots;
    let matchedCount = 0;
    for (const pot of pots) {
      if (Math.abs(pot.value - pot.target) < 0.08) {
        matchedCount++;
      }
    }

    const m1 = motors.motors[0].rpm;
    const m2 = motors.motors[1].rpm;
    const rpmDiff = Math.abs(m1 - m2) / 1800;
    const motorBalance = Math.max(0, 1 - rpmDiff);

    const potAccuracy = matchedCount / pots.length;
    this.balanceScore = potAccuracy * 0.7 + motorBalance * 0.3;

    if (matchedCount === pots.length && motorBalance > 0.65) {
      this.lockProgress = Math.min(1, this.lockProgress + dt * 0.8);
      if (this.lockProgress >= 1) {
        this.targetLocked = true;
      }
    } else {
      this.lockProgress = Math.max(0, this.lockProgress - dt * 0.5);
      this.targetLocked = false;
    }
  }

  render(ctx, aqueducts) {
    // Draw glowing channel connection lines from motors to canal channels
    const channels = aqueducts.channels;
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = this.targetLocked
      ? "rgba(92, 242, 255, 0.75)"
      : `rgba(56, 232, 255, ${0.15 + this.balanceScore * 0.45})`;

    for (let i = 0; i < channels.length; i++) {
      const ch = channels[i];
      const y = aqueducts.getChannelY(ch, 92);
      ctx.beginPath();
      ctx.moveTo(92, i < 2 ? this.height * 0.24 : this.height * 0.76);
      ctx.lineTo(130, y);
      ctx.stroke();
    }

    // Power Balance HUD meter
    ctx.fillStyle = "rgba(7, 13, 20, 0.78)";
    ctx.fillRect(14, 34, 164, 16);
    ctx.fillStyle = this.targetLocked ? "#5cf2ff" : "#ffd166";
    ctx.fillRect(16, 36, 160 * this.balanceScore, 12);
    ctx.strokeStyle = "#2b6c8c";
    ctx.strokeRect(14, 34, 164, 16);

    ctx.fillStyle = "#9ac6db";
    ctx.font = "10px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`BAL: ${Math.round(this.balanceScore * 100)}%`, 188, 46);

    if (this.targetLocked) {
      ctx.fillStyle = "rgba(7, 13, 20, 0.72)";
      ctx.fillRect(this.width / 2 - 170, 14, 340, 28);
      ctx.strokeStyle = "#5cf2ff";
      ctx.strokeRect(this.width / 2 - 170, 14, 340, 28);
      ctx.fillStyle = "#5cf2ff";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TARGET LOCKED — CONFLUENCE STABILIZED", this.width / 2, 32);
    }
    ctx.restore();
  }
}
