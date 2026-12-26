/**
 * js/model3d.js
 * Phase 6: Flagship opaque 3D exterior massing viewer (zero external dependencies).
 * Strict constraints:
 * - Completely opaque exterior shell (no x-ray, no exploded floors, no transparent walls)
 * - 360° horizontal orbit (drag or Left/Right buttons)
 * - Vertical tilt strictly clamped between 0° (eye-level) and 22° (top-down ~20° view)
 */

const BLOCK_SPECS = {
  MECH: {
    label: 'Mechanical Block (B+G+3)',
    floors: 4,
    hasBasement: true,
    width: 190,
    depth: 120,
    wallColor: '#e2e6ea',
    wallShade: '#cbd5e1',
    accentColor: '#5c2320',
    roofColor: '#94a3b8',
    windowColor: '#1e293b',
  },
  CY: {
    label: 'Cybersecurity Block (G+4)',
    floors: 5,
    hasBasement: false,
    width: 165,
    depth: 125,
    wallColor: '#e5e9f0',
    wallShade: '#c9d3e0',
    accentColor: '#1e3a8a',
    roofColor: '#8b9bb0',
    windowColor: '#172554',
  },
  NB: {
    label: 'New IT Block (LG+G+3)',
    floors: 5,
    hasBasement: true,
    width: 180,
    depth: 118,
    wallColor: '#e6eaee',
    wallShade: '#cfd6de',
    accentColor: '#0f766e',
    roofColor: '#90a0b0',
    windowColor: '#134e4a',
  },
};

const DEFAULT_YAW = 38;
const DEFAULT_TILT = 16;
const MIN_TILT = 0;
const MAX_TILT = 22;

let state = {
  blockCode: 'MECH',
  yaw: DEFAULT_YAW,
  tilt: DEFAULT_TILT,
  isDragging: false,
  lastX: 0,
  lastY: 0,
  listenersBound: false,
};

function getElements() {
  return {
    modal: document.getElementById('model3d-modal'),
    backdrop: document.getElementById('model3d-backdrop'),
    title: document.getElementById('model3d-title'),
    subtitle: document.getElementById('model3d-subtitle'),
    canvas: document.getElementById('model3d-canvas'),
    closeBtn: document.getElementById('model3d-close'),
    resetBtn: document.getElementById('model3d-reset'),
    leftBtn: document.getElementById('model3d-left'),
    rightBtn: document.getElementById('model3d-right'),
    tiltReadout: document.getElementById('model3d-tilt'),
  };
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function projectPoint(x, y, z, yawRad, tiltRad, cx, cy, scale) {
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const rx = x * cosY - z * sinY;
  const rz = x * sinY + z * cosY;

  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);
  const ry = y * cosT - rz * sinT;
  const depth = y * sinT + rz * cosT;

  const fov = 560;
  const persp = fov / (fov + depth + 260);
  return {
    x: cx + rx * scale * persp,
    y: cy - ry * scale * persp,
    depth,
  };
}

function drawPolygon(ctx, pts, fill, stroke, lineWidth = 1) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function renderScene() {
  const { canvas, tiltReadout } = getElements();
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const w = Math.max(240, Math.floor(rect.width));
  const h = Math.max(200, Math.floor(rect.height));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Subtle daylight sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#dbeafe');
  sky.addColorStop(0.65, '#f1f5f9');
  sky.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const spec = BLOCK_SPECS[state.blockCode] || BLOCK_SPECS.MECH;
  const yawRad = (state.yaw * Math.PI) / 180;
  const tiltRad = (state.tilt * Math.PI) / 180;
  const scale = Math.min(w, h) / 290;
  const cx = w * 0.5;
  const cy = h * 0.62;

  const hw = spec.width / 2;
  const hd = spec.depth / 2;
  const floorH = 26;
  const totalH = spec.floors * floorH;
  const y0 = 0;
  const y1 = totalH;

  const proj = (x, y, z) => projectPoint(x, y, z, yawRad, tiltRad, cx, cy, scale);

  // Ground pad
  const pad = 42;
  const gPts = [
    proj(-hw - pad, 0, -hd - pad),
    proj(hw + pad, 0, -hd - pad),
    proj(hw + pad, 0, hd + pad),
    proj(-hw - pad, 0, hd + pad),
  ];
  drawPolygon(ctx, gPts, '#cbd5e1', '#94a3b8', 1.2);

  // 8 vertices of opaque building shell
  const v = {
    bfl: proj(-hw, y0, hd),
    bfr: proj(hw, y0, hd),
    bbr: proj(hw, y0, -hd),
    bbl: proj(-hw, y0, -hd),
    tfl: proj(-hw, y1, hd),
    tfr: proj(hw, y1, hd),
    tbr: proj(hw, y1, -hd),
    tbl: proj(-hw, y1, -hd),
  };

  // Opaque faces with window grids
  const faces = [
    {
      name: 'front',
      pts: [v.bfl, v.bfr, v.tfr, v.tfl],
      raw: [[-hw, y0, hd], [hw, y0, hd], [hw, y1, hd], [-hw, y1, hd]],
      fill: spec.wallColor,
      cols: 6,
    },
    {
      name: 'right',
      pts: [v.bfr, v.bbr, v.tbr, v.tfr],
      raw: [[hw, y0, hd], [hw, y0, -hd], [hw, y1, -hd], [hw, y1, hd]],
      fill: spec.wallShade,
      cols: 4,
    },
    {
      name: 'back',
      pts: [v.bbr, v.bbl, v.tbl, v.tbr],
      raw: [[hw, y0, -hd], [-hw, y0, -hd], [-hw, y1, -hd], [hw, y1, -hd]],
      fill: spec.wallShade,
      cols: 6,
    },
    {
      name: 'left',
      pts: [v.bbl, v.bfl, v.tfl, v.tbl],
      raw: [[-hw, y0, -hd], [-hw, y0, hd], [-hw, y1, hd], [-hw, y1, -hd]],
      fill: spec.wallColor,
      cols: 4,
    },
    {
      name: 'roof',
      pts: [v.tfl, v.tfr, v.tbr, v.tbl],
      raw: null,
      fill: spec.roofColor,
      cols: 0,
    },
  ];

  // Painter's algorithm sort (back to front, strictly opaque)
  faces.forEach((f) => {
    f.avgDepth = (f.pts[0].depth + f.pts[1].depth + f.pts[2].depth + f.pts[3].depth) / 4;
  });
  faces.sort((a, b) => b.avgDepth - a.avgDepth);

  faces.forEach((f) => {
    drawPolygon(ctx, f.pts, f.fill, '#475569', 1.25);

    if (f.raw) {
      const [p0, p1, p2, p3] = f.raw;
      const lerp3 = (a, b, t) => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      ];

      // Plinth band
      const pl0 = proj(...lerp3(p0, p3, 0));
      const pl1 = proj(...lerp3(p1, p2, 0));
      const pl2 = proj(...lerp3(p1, p2, 0.08));
      const pl3 = proj(...lerp3(p0, p3, 0.08));
      drawPolygon(ctx, [pl0, pl1, pl2, pl3], spec.accentColor, null);

      // Floor-by-floor windows
      for (let fl = 0; fl < spec.floors; fl += 1) {
        const vt0 = 0.12 + (fl / spec.floors) * 0.82;
        const vt1 = vt0 + (0.48 / spec.floors) * 0.82;
        for (let c = 0; c < f.cols; c += 1) {
          const u0 = (c + 0.22) / f.cols;
          const u1 = (c + 0.78) / f.cols;
          const b0 = lerp3(p0, p1, u0);
          const b1 = lerp3(p0, p1, u1);
          const t0 = lerp3(p3, p2, u0);
          const t1 = lerp3(p3, p2, u1);
          const wPts = [
            proj(...lerp3(b0, t0, vt0)),
            proj(...lerp3(b1, t1, vt0)),
            proj(...lerp3(b1, t1, vt1)),
            proj(...lerp3(b0, t0, vt1)),
          ];
          drawPolygon(ctx, wPts, spec.windowColor, '#94a3b8', 0.6);
        }
      }

      // Roofline parapet trim
      const pr0 = proj(...lerp3(p0, p3, 0.94));
      const pr1 = proj(...lerp3(p1, p2, 0.94));
      const pr2 = proj(...lerp3(p1, p2, 1));
      const pr3 = proj(...lerp3(p0, p3, 1));
      drawPolygon(ctx, [pr0, pr1, pr2, pr3], spec.accentColor, null);
    }
  });

  if (tiltReadout) {
    tiltReadout.textContent = `Tilt: ${Math.round(state.tilt)}° (0–22° max)`;
  }
}

function bindListeners() {
  if (state.listenersBound) return;
  const { modal, backdrop, canvas, closeBtn, resetBtn, leftBtn, rightBtn } = getElements();

  closeBtn?.addEventListener('click', close3DModel);
  backdrop?.addEventListener('click', close3DModel);

  resetBtn?.addEventListener('click', () => {
    state.yaw = DEFAULT_YAW;
    state.tilt = DEFAULT_TILT;
    renderScene();
  });

  leftBtn?.addEventListener('click', () => {
    state.yaw -= 22;
    renderScene();
  });

  rightBtn?.addEventListener('click', () => {
    state.yaw += 22;
    renderScene();
  });

  canvas?.addEventListener('pointerdown', (e) => {
    state.isDragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  });

  canvas?.addEventListener('pointermove', (e) => {
    if (!state.isDragging) return;
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.yaw += dx * 0.55;
    state.tilt = clamp(state.tilt + dy * 0.22, MIN_TILT, MAX_TILT);
    renderScene();
  });

  const stopDrag = () => {
    state.isDragging = false;
  };
  canvas?.addEventListener('pointerup', stopDrag);
  canvas?.addEventListener('pointercancel', stopDrag);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) {
      close3DModel();
    }
  });

  window.addEventListener('resize', () => {
    if (modal && !modal.hidden) renderScene();
  });

  state.listenersBound = true;
}

/**
 * Open the opaque 3D exterior massing modal for a flagship block.
 * @param {string} blockCode - 'MECH' | 'CY' | 'NB'
 */
export function open3DModel(blockCode = 'MECH') {
  bindListeners();
  const { modal, title, subtitle, closeBtn } = getElements();
  if (!modal) return;

  state.blockCode = BLOCK_SPECS[blockCode] ? blockCode : 'MECH';
  state.yaw = DEFAULT_YAW;
  state.tilt = DEFAULT_TILT;

  const spec = BLOCK_SPECS[state.blockCode];
  if (title) title.textContent = spec.label;
  if (subtitle) subtitle.textContent = 'Exterior Massing Preview · Opaque Shell';

  modal.hidden = false;
  closeBtn?.focus();
  requestAnimationFrame(renderScene);
}

/**
 * Close the 3D exterior massing modal.
 */
export function close3DModel() {
  const { modal } = getElements();
  if (modal) modal.hidden = true;
}
