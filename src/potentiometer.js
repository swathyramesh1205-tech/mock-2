export class PotentiometerArray {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.activeWiper = null;
    this.selectedIdx = 0;
    this.lastUsedIdx = 0;
    this.lockedIdx = -1;
    this.lockTimer = 0;

    // Array of 4 interactive potentiometers along the bottom-right & top-right banks
    this.vin = 12.0;
    this.rTotal = 10000;
    this.rLoad = 50000;
    this.pots = [
      { id: "P1", x: width - 190, y: 12, len: 100, value: 0.45, targetValue: 0.45, target: 0.65, label: "CH-1" },
      { id: "P2", x: width - 190, y: height - 24, len: 100, value: 0.70, targetValue: 0.70, target: 0.50, label: "CH-2" },
      { id: "P3", x: width - 330, y: 12, len: 100, value: 0.30, targetValue: 0.30, target: 0.80, label: "CH-3" },
      { id: "P4", x: width - 330, y: height - 24, len: 100, value: 0.55, targetValue: 0.55, target: 0.40, label: "GATE" },
      { id: "P5", x: width - 470, y: 12, len: 100, value: 0.40, targetValue: 0.40, target: 0.60, label: "CH-4" },
      { id: "P6", x: width - 470, y: height - 24, len: 100, value: 0.60, targetValue: 0.60, target: 0.50, label: "CH-5" }
    ];
  }

  getWiperPos(pot) {
    return {
      x: pot.x + pot.value * pot.len,
      y: pot.y + 6
    };
  }

  hitTest(mx, my) {
    for (const pot of this.pots) {
      const w = this.getWiperPos(pot);
      if (Math.hypot(mx - w.x, my - w.y) <= 14 ||
          (mx >= pot.x - 6 && mx <= pot.x + pot.len + 6 && my >= pot.y - 6 && my <= pot.y + 18)) {
        return pot;
      }
    }
    return null;
  }

  onPointerDown(mx, my) {
    const pot = this.hitTest(mx, my);
    if (pot) {
      const idx = this.pots.indexOf(pot);
      if (idx === this.lockedIdx) return false;
      this.activeWiper = pot;
      this.selectedIdx = idx;
      this.lastUsedIdx = idx;
      this.updateWiperValue(pot, mx);
      return true;
    }
    return false;
  }

  onPointerMove(mx) {
    if (!this.activeWiper) return false;
    this.updateWiperValue(this.activeWiper, mx);
    return true;
  }

  onPointerUp() {
    this.activeWiper = null;
  }

  updateWiperValue(pot, mx) {
    const raw = (mx - pot.x) / pot.len;
    pot.targetValue = Math.max(0, Math.min(1, raw));
  }

  lockLastUsed(duration = 3.0) {
    this.lockedIdx = this.lastUsedIdx;
    this.lockTimer = duration;
    if (this.activeWiper === this.pots[this.lockedIdx]) {
      this.activeWiper = null;
    }
  }

  update(dt, input) {
    if (this.lockTimer > 0) {
      this.lockTimer -= dt;
      if (this.lockTimer <= 0) {
        this.lockTimer = 0;
        this.lockedIdx = -1;
      }
    }

    if (input) {
      if (input.wasPressed("Digit1")) this.selectedIdx = 0;
      if (input.wasPressed("Digit2")) this.selectedIdx = 1;
      if (input.wasPressed("Digit3")) this.selectedIdx = 2;
      if (input.wasPressed("Digit4")) this.selectedIdx = 3;
      if (input.wasPressed("Digit5")) this.selectedIdx = 4;
      if (input.wasPressed("Digit6")) this.selectedIdx = 5;

      const selected = this.pots[this.selectedIdx];
      if (selected && this.selectedIdx !== this.lockedIdx) {
        let delta = 0;
        if (input.isDown("BracketLeft") || input.isDown("Minus")) delta -= 1;
        if (input.isDown("BracketRight") || input.isDown("Equal")) delta += 1;
        if (delta !== 0) {
          this.lastUsedIdx = this.selectedIdx;
          selected.targetValue = Math.max(0, Math.min(1, selected.targetValue + delta * 0.65 * dt));
        }
      }
    }

    const smoothing = 1 - Math.exp(-16 * dt);
    for (const pot of this.pots) {
      pot.value += (pot.targetValue - pot.value) * smoothing;
    }
  }

  computeVoltageDivision(pot) {
    const alpha = Math.max(0, Math.min(1, pot.value));
    const r1 = (1 - alpha) * this.rTotal;
    const r2 = alpha * this.rTotal;
    if (r2 === 0) return 0;
    const rEq = (r2 * this.rLoad) / (r2 + this.rLoad);
    return this.vin * (rEq / (r1 + rEq));
  }

  getAverageVoltage() {
    const sum = this.pots.reduce((acc, p) => acc + this.computeVoltageDivision(p) / this.vin, 0);
    return sum / this.pots.length;
  }

  render(ctx) {
    for (let i = 0; i < this.pots.length; i++) {
      const pot = this.pots[i];
      const isLocked = i === this.lockedIdx;
      const isMatched = Math.abs(pot.value - pot.target) < 0.08;

      // Track housing
      ctx.fillStyle = "rgba(8, 19, 29, 0.88)";
      ctx.fillRect(pot.x - 6, pot.y - 2, pot.len + 12, 16);
      ctx.strokeStyle = isLocked ? "#ff6b6b" : isMatched ? "#5cf2ff" : "#2b6c8c";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pot.x - 6, pot.y - 2, pot.len + 12, 16);

      // Resistive track
      ctx.fillStyle = "#12293b";
      ctx.fillRect(pot.x, pot.y + 4, pot.len, 4);

      // Active voltage fill
      ctx.fillStyle = isMatched ? "#5cf2ff" : "#38e8ff";
      ctx.fillRect(pot.x, pot.y + 4, pot.value * pot.len, 4);

      // Target notch
      const tx = pot.x + pot.target * pot.len;
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(tx - 1.5, pot.y + 1, 3, 10);

      // Sliding wiper contact
      const w = this.getWiperPos(pot);
      ctx.beginPath();
      ctx.arc(w.x, w.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = this.activeWiper === pot ? "#ffffff" : "#8ff7ff";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#0b1824";
      ctx.stroke();

      // Label & divided output voltage
      const vOut = this.computeVoltageDivision(pot);
      ctx.fillStyle = "#84b6cf";
      ctx.font = "10px Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(pot.label, pot.x - 10, pot.y + 9);

      ctx.textAlign = "left";
      ctx.fillStyle = isMatched ? "#5cf2ff" : "#9ac6db";
      ctx.fillText(`${vOut.toFixed(1)}V`, pot.x + pot.len + 10, pot.y + 9);
    }
  }
}
