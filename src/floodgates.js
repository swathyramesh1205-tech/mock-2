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
  }

  update(dt, potentiometers, player, level = 1) {
    // GATE potentiometer (index 3) controls floodgate opening
    const gateRatio = potentiometers.pots[3].value;
    for (const g of this.gates) {
      g.openRatio += (gateRatio - g.openRatio) * (1 - Math.exp(-8 * dt));
    }

    const speedMult = level >= 5 ? 2.2 : level === 4 ? 1.85 : level === 3 ? 1.55 : 1.0;

    // Update moving obstacles & handle player deflection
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
        player.vx += nx * 140;
        player.vy += ny * 140;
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
