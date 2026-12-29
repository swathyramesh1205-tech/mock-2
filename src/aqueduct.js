export class BraidedAqueductSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;

    // Braided delta channels: each channel is a smooth wave ribbon
    this.channels = [
      { baseY: height * 0.24, amp: 28, freq: 0.0085, phase: 0.0, width: 54, speed: 95 },
      { baseY: height * 0.50, amp: 36, freq: 0.0065, phase: 1.7, width: 76, speed: 125 },
      { baseY: height * 0.76, amp: 26, freq: 0.0092, phase: 3.4, width: 52, speed: 88 }
    ];

    // Elevated water bridges (aqueducts) spanning vertically across the delta
    this.bridges = [
      { x: width * 0.28, width: 42, archCount: 4, flowDir: 1 },
      { x: width * 0.68, width: 46, archCount: 4, flowDir: -1 }
    ];

    // Interconnected cross-link canals joining adjacent braided channels
    this.interconnects = [
      { x1: width * 0.18, ch1: 0, x2: width * 0.36, ch2: 1 },
      { x1: width * 0.44, ch1: 1, x2: width * 0.60, ch2: 2 },
      { x1: width * 0.56, ch1: 0, x2: width * 0.78, ch2: 1 },
      { x1: width * 0.74, ch1: 1, x2: width * 0.90, ch2: 2 }
    ];

    // Flowing water particles
    this.particles = Array.from({ length: 70 }, (_, i) => ({
      channelIdx: i % this.channels.length,
      x: Math.random() * width,
      offset: (Math.random() - 0.5) * 0.7,
      length: 10 + Math.random() * 18,
      alpha: 0.2 + Math.random() * 0.45
    }));
  }

  getChannelY(channel, x) {
    return channel.baseY + Math.sin(x * channel.freq + channel.phase) * channel.amp;
  }

  update(dt) {
    for (const p of this.particles) {
      const ch = this.channels[p.channelIdx];
      p.x += ch.speed * dt;
      if (p.x > this.width + 30) {
        p.x = -30;
      }
    }
  }

  render(ctx, time) {
    this.renderDeltaBed(ctx);
    this.renderInterconnects(ctx, time);
    this.renderChannels(ctx, time);
    this.renderParticles(ctx);
    this.renderBridges(ctx, time);
  }

  renderInterconnects(ctx, time) {
    const pulse = 0.22 + Math.sin(time * 2.8) * 0.06;
    for (const link of this.interconnects) {
      const y1 = this.getChannelY(this.channels[link.ch1], link.x1);
      const y2 = this.getChannelY(this.channels[link.ch2], link.x2);

      ctx.save();
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(link.x1, y1);
      ctx.lineTo(link.x2, y2);

      ctx.strokeStyle = "#19394f";
      ctx.lineWidth = 34;
      ctx.stroke();

      ctx.strokeStyle = "#0c2e42";
      ctx.lineWidth = 24;
      ctx.stroke();

      ctx.strokeStyle = `rgba(56, 232, 255, ${pulse})`;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.restore();
    }
  }

  renderDeltaBed(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, "#08131d");
    grad.addColorStop(0.5, "#0b1c2a");
    grad.addColorStop(1, "#07111a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle stone/silt contour lines on delta islands
    ctx.strokeStyle = "rgba(38, 92, 120, 0.14)";
    ctx.lineWidth = 1;
    for (let y = 24; y < this.height; y += 32) {
      ctx.beginPath();
      for (let x = 0; x <= this.width; x += 24) {
        const wy = y + Math.sin(x * 0.015 + y * 0.05) * 5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  }

  renderChannels(ctx, time) {
    const step = 16;

    for (const ch of this.channels) {
      // Outer stone embankment
      ctx.beginPath();
      for (let x = 0; x <= this.width; x += step) {
        const y = this.getChannelY(ch, x);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#19394f";
      ctx.lineWidth = ch.width + 14;
      ctx.stroke();

      // Glowing embankment rim
      ctx.strokeStyle = "#2b6c8c";
      ctx.lineWidth = ch.width + 4;
      ctx.stroke();

      // Deep canal water
      ctx.strokeStyle = "#0c2e42";
      ctx.lineWidth = ch.width;
      ctx.stroke();

      // Inner luminous current core
      const pulse = 0.18 + Math.sin(time * 2.2 + ch.phase) * 0.05;
      ctx.strokeStyle = `rgba(42, 206, 238, ${pulse})`;
      ctx.lineWidth = ch.width * 0.48;
      ctx.stroke();
    }
  }

  renderParticles(ctx) {
    ctx.lineCap = "round";
    for (const p of this.particles) {
      const ch = this.channels[p.channelIdx];
      const y = this.getChannelY(ch, p.x) + p.offset * ch.width;
      ctx.strokeStyle = `rgba(130, 244, 255, ${p.alpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x, y);
      ctx.lineTo(p.x + p.length, y);
      ctx.stroke();
    }
  }

  renderBridges(ctx, time) {
    for (const b of this.bridges) {
      const bx = b.x;
      const halfW = b.width / 2;

      // Cast shadow onto the delta below
      ctx.fillStyle = "rgba(3, 8, 14, 0.45)";
      ctx.fillRect(bx - halfW + 10, 0, b.width, this.height);

      // Aqueduct stone deck
      ctx.fillStyle = "#1c3648";
      ctx.fillRect(bx - halfW, 0, b.width, this.height);

      // Stone parapet walls
      ctx.strokeStyle = "#4889a8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bx - halfW, 0);
      ctx.lineTo(bx - halfW, this.height);
      ctx.moveTo(bx + halfW, 0);
      ctx.lineTo(bx + halfW, this.height);
      ctx.stroke();

      // Elevated water trough inside the aqueduct bridge
      const troughW = b.width * 0.56;
      ctx.fillStyle = "#0f3f59";
      ctx.fillRect(bx - troughW / 2, 0, troughW, this.height);

      // Flowing water streaks along the bridge trough
      ctx.strokeStyle = "rgba(95, 238, 255, 0.42)";
      ctx.lineWidth = 2;
      const flowOffset = ((time * 80 * b.flowDir) % 48 + 48) % 48;
      for (let y = -48 + flowOffset; y < this.height; y += 48) {
        ctx.beginPath();
        ctx.moveTo(bx, y);
        ctx.lineTo(bx, y + 20);
        ctx.stroke();
      }

      // Arch pilings / buttresses along the bridge
      const spacing = this.height / b.archCount;
      for (let i = 1; i < b.archCount; i++) {
        const py = i * spacing;
        ctx.fillStyle = "#24475e";
        ctx.fillRect(bx - halfW - 5, py - 6, 6, 12);
        ctx.fillRect(bx + halfW - 1, py - 6, 6, 12);

        // Confluence voltage node on each piling
        ctx.beginPath();
        ctx.arc(bx - halfW - 2, py, 2.5, 0, Math.PI * 2);
        ctx.arc(bx + halfW + 2, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = "#5cf2ff";
        ctx.fill();
      }
    }
  }
}
