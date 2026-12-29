export class DualMotorSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;

    this.motors = [
      { id: "M1", label: "MOTOR A", x: 70, y: height * 0.24, angle: 0, rpm: 0, voltage: 0 },
      { id: "M2", label: "MOTOR B", x: 70, y: height * 0.76, angle: 0, rpm: 0, voltage: 0 },
      { id: "M3", label: "MOTOR C", x: 70, y: height * 0.50, angle: 0, rpm: 0, voltage: 0, level4Only: true }
    ];
  }

  update(dt, potentiometers, level = 1) {
    const pots = potentiometers.pots;
    const v1 = potentiometers.computeVoltageDivision(pots[0]);
    const v2 = potentiometers.computeVoltageDivision(pots[1]);
    const v3 = potentiometers.computeVoltageDivision(pots[2]);
    const v4 = potentiometers.computeVoltageDivision(pots[3]);
    const v5 = potentiometers.computeVoltageDivision(pots[4]);
    const v6 = potentiometers.computeVoltageDivision(pots[5]);

    // Motor A: CH-1 & CH-2; Motor B: CH-3 & GATE; Motor C (Level 4): CH-4 & CH-5
    const targets = [
      (v1 + v2) * 0.5,
      (v3 + v4) * 0.5,
      (v5 + v6) * 0.5
    ];

    const smoothing = 1 - Math.exp(-6 * dt);
    this.motors.forEach((m, i) => {
      if (m.level4Only && level < 4) return;
      m.voltage += (targets[i] - m.voltage) * smoothing;
      m.rpm = (m.voltage / potentiometers.vin) * 1800;
      const radPerSec = (m.rpm / 60) * Math.PI * 0.35;
      m.angle = (m.angle + radPerSec * dt) % (Math.PI * 2);
    });
  }

  render(ctx, level = 1) {
    for (const m of this.motors) {
      if (m.level4Only && level < 4) continue;
      ctx.save();
      ctx.translate(m.x, m.y);

      // Stator housing
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(12, 31, 46, 0.9)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = m.rpm > 900 ? "#5cf2ff" : "#2b6c8c";
      ctx.stroke();

      // Rotating rotor blades
      ctx.save();
      ctx.rotate(m.angle);
      ctx.strokeStyle = "#8ff7ff";
      ctx.lineWidth = 3;
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(15, 0);
        ctx.stroke();
      }
      ctx.restore();

      // Center hub
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#38e8ff";
      ctx.fill();

      // Readout
      ctx.fillStyle = "#9ac6db";
      ctx.font = "10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${m.label} ${Math.round(m.rpm)} RPM`, 0, 34);

      ctx.restore();
    }
  }
}
