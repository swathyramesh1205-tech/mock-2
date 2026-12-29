export class FloodgateSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;

    this.gates = [
      { x: width * 0.48, y: height * 0.24, w: 18, h: 64, openRatio: 0.5 },
      { x: width * 0.48, y: height * 0.76, w: 18, h: 64, openRatio: 0.5 }
    ];

    this.obstacles = [
      { x: width * 0.30, y: height * 0.50, vx: 65, r: 12 },
      { x: width * 0.62, y: height * 0.24, vx: 52, r: 10 },
      { x: width * 0.82, y: height * 0.76, vx: 58, r: 11 }
    ];
    this.hitCooldown = 0;
  }

  update(dt, potentiometers, player, level = 1, sound = null) {
    if (this.hitCooldown > 0) this.hitCooldown -= dt;

    // GATE potentiometer (index 3) controls floodgate opening
    const gateRatio = potentiometers.pots[3].value;
    for (const g of this.gates) {
      g.openRatio += (gateRatio - g.openRatio) * (1 - Math.exp(-8 * dt));

      // Floodgate leaf collision when gate is not sufficiently open
      const gap = g.h * g.openRatio;
      const topH = (g.h - gap) * 0.5;
      const leaves = [
        { x: g.x - g.w / 2, y: g.y - g.h / 2, w: g.w, h: topH },
        { x: g.x - g.w / 2, y: g.y + g.h / 2 - topH, w: g.w, h: topH }
      ];
      for (const leaf of leaves) {
        if (leaf.h <= 1) continue;
        const cx = Math.max(leaf.x, Math.min(player.x, leaf.x + leaf.w));
        const cy = Math.max(leaf.y, Math.min(player.y, leaf.y + leaf.h));
        const dx = player.x - cx;
        const dy = player.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < player.radius) {
          const nx = dist > 0 ? dx / dist : -1;
          const ny = dist > 0 ? dy / dist : 0;
          player.x = cx + nx * player.radius;
          player.y = cy + ny * player.radius;
          player.vx *= -0.4;
          player.vy *= -0.4;
        }
      }
    }

    const speedMult = level >= 5 ? 2.2 : level === 4 ? 1.85 : level === 3 ? 1.55 : 1.0;

    // Update moving obstacles & handle player deflection + voltage drain
    for (const obs of this.obstacles) {
      obs.x += obs.vx * speedMult * dt;
      if (obs.x > this.width + 20) obs.x = -20;

      const dx = player.x - obs.x;
      const dy = player.y - obs.y;
      const dist = Math.hypot(dx, dy);
      const minDist = player.radius + obs.r;
      if (dist > 0 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        player.x = obs.x + nx * minDist;
        player.y = obs.y + ny * minDist;
        player.vx += nx * 160;
        player.vy += ny * 160;
        if (this.hitCooldown <= 0) {
          player.voltage = Math.max(0, player.voltage - 10);
          this.hitCooldown = 0.6;
          if (sound) sound.playClick();
        }
      }
    }
  }

  render(ctx) {
    // Render silted floodgate locks
    for (const g of this.gates) {
      const gap = g.h * g.openRatio;
      const topH = (g.h - gap) * 0.5;

      ctx.save();
      ctx.fillStyle = "#2b424f";
      ctx.strokeStyle = g.openRatio > 0.6 ? "#5cf2ff" : "#b88a5a";
      ctx.lineWidth = 1.5;

      // Top & bottom silted gate leaves
      ctx.fillRect(g.x - g.w / 2, g.y - g.h / 2, g.w, topH);
      ctx.strokeRect(g.x - g.w / 2, g.y - g.h / 2, g.w, topH);

      ctx.fillRect(g.x - g.w / 2, g.y + g.h / 2 - topH, g.w, topH);
      ctx.strokeRect(g.x - g.w / 2, g.y + g.h / 2 - topH, g.w, topH);
      ctx.restore();
    }

    // Render moving obstacles (silted buoys / barges)
    for (const obs of this.obstacles) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
      ctx.fillStyle = "#3a4f5c";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffd166";
      ctx.stroke();
      ctx.restore();
    }
  }
}
