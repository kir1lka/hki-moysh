/* ============================================================================
 * SHKI 2026 — Core Deterministic 60fps 3D Motion Engine (1920x1080)
 * Implements obsion-motion-skill-v2:
 *   - ae-motion-edit-standards (3D Z-parallax FOCAL=920, aeBell curves,
 *     logarithmic zoom, optical+shutter blur, 2-stage Deep Glow, 35mm grain)
 *   - motion-doctrine (vector continuity, no idle wobble, stillness before climax)
 *   - cut-the-curve (velocity-matched seams, waterfall entry, nudge curve)
 *   - seam-craft (opaque dark ground, zero white flashes)
 * ============================================================================ */

window.SHKI = (() => {
  const W = 1920;
  const H = 1080;
  const FOCAL = 920;

  // Exact locked musical clock from track analysis (139.000 BPM)
  const BPM = 139.0;
  const BEAT = 60.0 / BPM;        // 0.431654676s
  const BAR = 4.0 * BEAT;         // 1.726618705s
  const PHASE = 0.0992;           // Bar 0 exact phase offset

  // Exact musical section timestamps (rebalanced v2: removed 4B, extended 5A & 5B for smooth reading!)
  const T = {
    ACT1_START: 0.0,
    BAR0:  PHASE,                         // 0.0992s  — Acapella start
    ACT2:  PHASE + 8  * BAR,              // 13.9121s — House Beat 1 (Loupe — real kids in action!)
    ACT3:  PHASE + 16 * BAR,              // 27.7251s — Riser / Color Grid Displacement + 8mm Dome
    STILL: PHASE + 23 * BAR,              // 39.8114s — Stillness Before Climax
    DROP1: PHASE + 24 * BAR,              // 41.5380s — MASSIVE DROP 1 (Cobalt Op-Art + Blue Photos)
    ACT5A: PHASE + 28 * BAR,              // 48.4445s — ПРОЕКТЫ И КОЛЛАБОРАЦИИ (5 bars = 8.63s, silky diagonal flights!)
    ACT5B: PHASE + 33 * BAR,              // 57.0776s — ПРЕПОДАВАТЕЛИ (8 full bars = 13.81s = 2.30s per teacher!)
    ACT5:  PHASE + 28 * BAR,              // alias
    ACT6:  PHASE + 41 * BAR,              // 70.8905s — Choppy Groove Finale (3 punchy beats + 3D cloud + loop monolith)
    END:   PHASE + 48 * BAR,              // 82.9768s — Final Resolution
    OUTRO: PHASE + 48 * BAR + 0.85,       // 83.8268s — Clean fade tail
  };

  function beatT(b) { return PHASE + b * BEAT; }
  function barT(m)  { return PHASE + m * BAR; }

  // Deterministic PRNG (mulberry32)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash1(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // Math & Interpolation
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const clamp01 = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v);
  const lerp = (a, b, u) => a + (b - a) * u;
  const invLerp = (a, b, v) => clamp01((v - a) / (b - a));
  const logLerp = (a, b, u) => Math.exp(lerp(Math.log(Math.max(1e-4, a)), Math.log(Math.max(1e-4, b)), u));

  // Exact Cubic Bezier solver (Newton-Raphson)
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
    const sampleY = (t) => ((ay * t + by) * t + cy) * t;
    const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) {
        const dx = sampleDX(t);
        if (Math.abs(dx) < 1e-6) break;
        t -= (sampleX(t) - x) / dx;
        t = clamp01(t);
      }
      return sampleY(t);
    };
  }

  // AE Speed Graph curves (strictly y1=0, y2=1 for zero velocity jumps!)
  const aeBell     = bezier(0.70, 0.0, 0.30, 1.0);
  const aeBellFast = bezier(0.76, 0.0, 0.24, 1.0);
  const aeBellSoft = bezier(0.58, 0.0, 0.42, 1.0);
  const smoothstep = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
  const bellSin    = (u) => { const s = Math.sin(Math.PI * clamp01(u)); return s * s; };

  // Cut-the-curve mirrored eases
  const pow2In  = (u) => { u = clamp01(u); return u * u; };
  const pow2Out = (u) => { u = clamp01(u); return 1 - (1 - u) * (1 - u); };
  const pow3In  = (u) => { u = clamp01(u); return u * u * u; };
  const pow3Out = (u) => { u = clamp01(u); return 1 - Math.pow(1 - u, 3); };
  const pow4In  = (u) => { u = clamp01(u); return u * u * u * u; };
  const pow4Out = (u) => { u = clamp01(u); return 1 - Math.pow(1 - u, 4); };
  const expoOut = (u) => { u = clamp01(u); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u); };
  const backOut = (u, s = 1.45) => {
    u = clamp01(u);
    const t = u - 1;
    return 1 + t * t * ((s + 1) * t + s);
  };

  // Three-phase Nudge Curve (cut-the-curve §7: 10% dist/20% time, 65% dist/18% time, 25% dist/62% time)
  function nudgeCurve(u) {
    u = clamp01(u);
    if (u < 0.20) return 0.10 * pow3In(u / 0.20);
    if (u < 0.38) return 0.10 + 0.65 * ((u - 0.20) / 0.18);
    return 0.75 + 0.25 * pow4Out((u - 0.38) / 0.62);
  }

  // Beat pulse (crisp exponential impulse on every downbeat)
  function beatPulse(t, startBeat = 32, decay = 0.14) {
    const b = (t - PHASE) / BEAT;
    if (b < startBeat - 0.02) return 0;
    const frac = ((b % 1) + 1) % 1;
    return Math.exp(-frac * (BEAT / decay));
  }

  function barPulse(t, startBar = 8, decay = 0.22) {
    const m = (t - PHASE) / BAR;
    if (m < startBar - 0.02) return 0;
    const frac = ((m % 1) + 1) % 1;
    return Math.exp(-frac * (BAR / decay));
  }

  // 3D Z-Parallax Projection (FOCAL = 920)
  function zFactor(z) {
    return FOCAL / Math.max(180, FOCAL - z);
  }

  // Smooth cinematic floating 3D handheld/orbit camera drift (organic AE null camera feel, zero jitter!)
  function camFloat(t, strength = 1.0) {
    const aud = getAudio(t);
    const beatLift = 1 + aud.bass * 0.18;
    return {
      dx: (Math.sin(t * 0.82) * 34 + Math.cos(t * 1.41 + 1.1) * 16) * strength * beatLift,
      dy: (Math.cos(t * 0.68 + 0.5) * 22 + Math.sin(t * 1.19 + 2.3) * 11) * strength * beatLift,
      dRoll: (Math.sin(t * 0.74 + 0.8) * 0.013 + Math.cos(t * 1.32) * 0.005) * strength,
      dZoom: 1 + (Math.sin(t * 0.62) * 0.014 + aud.bass * 0.012) * strength,
    };
  }

  function applyLayer3D(ctx, cam, worldX, worldY, z) {
    const zf = zFactor(z);
    ctx.translate(W / 2, H / 2);
    if (cam.roll) ctx.rotate(cam.roll);
    ctx.translate((worldX - cam.x) * zf * cam.zoom, (worldY - cam.y) * zf * cam.zoom);
    ctx.scale(cam.zoom * zf, cam.zoom * zf);
  }

  function project3D(cam, worldX, worldY, z) {
    const zf = zFactor(z);
    const dx = (worldX - cam.x) * zf * cam.zoom;
    const dy = (worldY - cam.y) * zf * cam.zoom;
    const c = Math.cos(cam.roll || 0);
    const s = Math.sin(cam.roll || 0);
    return {
      x: W / 2 + dx * c - dy * s,
      y: H / 2 + dx * s + dy * c,
      scale: cam.zoom * zf,
    };
  }

  // Mandatory 4-field Canvas 2D shadow reset (ae-motion-edit-standards §2)
  function resetShadow(ctx) {
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }

  // Rounded rectangle helper
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Draw image with cover crop inside rect
  function drawCover(ctx, img, x, y, w, h, zoom = 1.0, panX = 0, panY = 0) {
    if (!img || !img.width) return;
    const ir = img.width / img.height;
    const rr = w / h;
    let sw, sh;
    if (ir > rr) {
      sh = img.height / zoom;
      sw = sh * rr;
    } else {
      sw = img.width / zoom;
      sh = sw / rr;
    }
    const sx = clamp((img.width - sw) * 0.5 + panX * (img.width - sw), 0, img.width - sw);
    const sy = clamp((img.height - sh) * 0.42 + panY * (img.height - sh), 0, img.height - sh);
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  // Soft linear wipe text reveal via offscreen mask (ae-motion-edit-standards §4)
  const wipeCanvas = document.createElement("canvas");
  wipeCanvas.width = W;
  wipeCanvas.height = H;
  const wipeCtx = wipeCanvas.getContext("2d");

  function drawWipeText(ctx, progress, feather, drawFn) {
    const p = clamp01(progress);
    if (p <= 0.001) return;
    if (p >= 0.999) { drawFn(ctx); return; }
    wipeCtx.clearRect(0, 0, W, H);
    wipeCtx.save();
    drawFn(wipeCtx);
    wipeCtx.globalCompositeOperation = "destination-in";
    const edge = lerp(-feather, W + feather, p);
    const g = wipeCtx.createLinearGradient(edge - feather, 0, edge, 0);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    wipeCtx.fillStyle = g;
    wipeCtx.fillRect(0, 0, W, H);
    wipeCtx.restore();
    ctx.drawImage(wipeCanvas, 0, 0);
  }

  // Pre-cached procedural studio textures (grain, prismatic halos, bokeh, 3D dust)
  const cache = {
    grain: null,
    prismWarm: null,
    prismCool: null,
    bokehWhite: null,
    dust: [],
    images: {},
    dithers: {},
    logos: {},
    swarm: [],
    spectrum: null,
    ringStrip: null,
    ringStripBack: null,
  };

  // Russian pluralization helper (e.g. 21 СОБЫТИЕ, 44 СОБЫТИЯ, 170 СОБЫТИЙ)
  function ruPlural(n, one, few, many) {
    const a = Math.abs(Math.round(n)) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b >= 2 && b <= 4) return few;
    return many;
  }

  // Real-time interpolated track FFT spectrum sampler (from assets/audio/spectrum.json)
  const _audioBands = new Float32Array(24);
  function getAudio(t) {
    const sp = cache.spectrum;
    if (!sp || !sp.frames || !sp.frames.length) {
      for (let i = 0; i < 24; i++) _audioBands[i] = 0.25 + 0.15 * Math.sin(t * 6 + i * 0.5);
      return { bands: _audioBands, rms: 0.35, bass: 0.35, mid: 0.35, high: 0.3 };
    }
    const maxF = sp.frames.length - 1;
    const pos = clamp(t * sp.fps, 0, maxF);
    const i0 = Math.floor(pos);
    const i1 = Math.min(maxF, i0 + 1);
    const f = pos - i0;
    const f0 = sp.frames[i0];
    const f1 = sp.frames[i1];
    for (let b = 0; b < 24; b++) {
      _audioBands[b] = lerp(f0[b], f1[b], f) * 0.01;
    }
    return {
      bands: _audioBands,
      rms:  lerp(sp.rms[i0],  sp.rms[i1],  f) * 0.01,
      bass: lerp(sp.bass[i0], sp.bass[i1], f) * 0.01,
      mid:  lerp(sp.mid[i0],  sp.mid[i1],  f) * 0.01,
      high: lerp(sp.high[i0], sp.high[i1], f) * 0.01,
    };
  }

  // Build crisp 2D cylindrical texture strips for the real 3D spinning SHKI Ring
  function ensureRingStrips() {
    if (cache.ringStrip) return;
    const sw = 2880, sh = 148;
    const makeStrip = (isFront) => {
      const c = document.createElement("canvas");
      c.width = sw; c.height = sh;
      const g = c.getContext("2d");

      // Luminous translucent frosted band (matching official ring_solid_light aesthetic)
      const bg = g.createLinearGradient(0, 0, 0, sh);
      if (isFront) {
        bg.addColorStop(0.00, "rgba(255, 255, 255, 0.94)");
        bg.addColorStop(0.18, "rgba(246, 248, 255, 0.90)");
        bg.addColorStop(0.50, "rgba(255, 255, 255, 0.96)");
        bg.addColorStop(0.82, "rgba(232, 240, 255, 0.88)");
        bg.addColorStop(1.00, "rgba(255, 255, 255, 0.94)");
      } else {
        bg.addColorStop(0.00, "rgba(185, 198, 224, 0.52)");
        bg.addColorStop(0.50, "rgba(155, 168, 196, 0.44)");
        bg.addColorStop(1.00, "rgba(185, 198, 224, 0.52)");
      }
      g.fillStyle = bg;
      g.fillRect(0, 6, sw, sh - 12);

      // Subtle prismatic edge highlight lines (top & bottom border of the ribbon)
      const rim = g.createLinearGradient(0, 0, sw, 0);
      rim.addColorStop(0.00, "rgba(92, 225, 230, 0.85)");
      rim.addColorStop(0.25, "rgba(255, 94, 148, 0.80)");
      rim.addColorStop(0.50, "rgba(255, 212, 80, 0.80)");
      rim.addColorStop(0.75, "rgba(92, 225, 230, 0.85)");
      rim.addColorStop(1.00, "rgba(255, 94, 148, 0.80)");
      g.fillStyle = rim;
      g.fillRect(0, 4, sw, 3);
      g.fillRect(0, sh - 7, sw, 3);

      // Engraved classic serif uppercase typography wrapping seamlessly twice around the ring
      const phrase = "ШКОЛА КРЕАТИВНЫХ ИНДУСТРИЙ   ";
      const fullText = phrase + phrase;
      g.font = '700 84px "Times New Roman", "Georgia", serif';
      g.textBaseline = "middle";
      g.textAlign = "left";
      g.fillStyle = isFront ? "#09090D" : "rgba(16, 18, 26, 0.72)";

      // Measure and stretch/space evenly across exact full circumference sw
      const chars = Array.from(fullText);
      const widths = chars.map(ch => g.measureText(ch).width);
      const rawTotal = widths.reduce((a, b) => a + b, 0);
      const extraPerChar = (sw - rawTotal) / chars.length;
      let cx = extraPerChar * 0.5;
      for (let i = 0; i < chars.length; i++) {
        g.fillText(chars[i], cx, sh * 0.53);
        cx += widths[i] + extraPerChar;
      }
      return c;
    };
    cache.ringStrip = makeStrip(true);
    cache.ringStripBack = makeStrip(false);
  }

  /**
   * True 3D Rotating Cylindrical SHKI Ring with continuously flowing letters!
   * Call with pass: "back" BEFORE center headline, and pass: "front" AFTER center headline
   * so the ring genuinely orbits AROUND the typography in 3D space!
   */
  function drawRotatingSHKIRing(ctx, cam, t, opts = {}) {
    ensureRingStrips();
    const {
      worldX = 0,
      worldY = -20,
      worldZ = 20,
      radius = 560,
      bandH = 112,
      tiltX = 0.42,       // pitch tilt (radians)
      tiltZ = -0.22,      // diagonal roll (radians)
      spinSpeed = 0.55,   // rad/sec continuous rotation of the letters
      phaseOffset = 0,
      alpha = 0.82,
      pass = "both",      // "back" | "front" | "both"
      scale = 1.0,
    } = opts;

    const aud = getAudio(t);
    const pulseR = radius * scale * (1 + aud.bass * 0.028);
    const halfH = (bandH * scale) * 0.5;
    const persp = 1550;

    const cosTX = Math.cos(tiltX);
    const sinTX = Math.sin(tiltX);
    const cosTZ = Math.cos(tiltZ);
    const sinTZ = Math.sin(tiltZ);

    function projPoint(theta, yLocal) {
      // Point on vertical cylinder
      const cx0 = pulseR * Math.sin(theta);
      const cy0 = yLocal;
      const cz0 = pulseR * Math.cos(theta);
      // Tilt around X (pitch)
      const y1 = cy0 * cosTX - cz0 * sinTX;
      const z1 = cy0 * sinTX + cz0 * cosTX;
      const x1 = cx0;
      // Tilt around Z (roll)
      const x2 = x1 * cosTZ - y1 * sinTZ;
      const y2 = x1 * sinTZ + y1 * cosTZ;
      const z2 = z1;
      const pf = persp / Math.max(320, persp - z2);
      return { x: x2 * pf, y: y2 * pf, z: z2, pf };
    }

    const SEGS = 108;
    const spin = t * spinSpeed + phaseOffset;
    const sw = cache.ringStrip.width;
    const sh = cache.ringStrip.height;
    const segs = [];

    for (let i = 0; i < SEGS; i++) {
      const u0 = i / SEGS;
      const u1 = (i + 1) / SEGS;
      const th0 = u0 * Math.PI * 2 + spin;
      const th1 = u1 * Math.PI * 2 + spin;
      const thMid = (th0 + th1) * 0.5;
      const p0t = projPoint(th0, -halfH);
      const p1t = projPoint(th1, -halfH);
      const p0b = projPoint(th0, halfH);
      const p1b = projPoint(th1, halfH);
      const zMid = (p0t.z + p1t.z + p0b.z + p1b.z) * 0.25;
      // Outward radial normal Z component tells us if outer face is facing camera
      const nz = Math.cos(thMid) * cosTX;
      const isFront = zMid >= 0;
      if (pass === "back" && isFront) continue;
      if (pass === "front" && !isFront) continue;
      segs.push({ u0, u1, p0t, p1t, p0b, p1b, zMid, nz, isFront });
    }

    // Painter's sort back-to-front
    segs.sort((a, b) => a.zMid - b.zMid);

    ctx.save();
    applyLayer3D(ctx, cam, worldX, worldY, worldZ);

    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      // Skip razor-thin silhouette edge slices to avoid subpixel flicker
      const edgeW = Math.hypot(s.p1t.x - s.p0t.x, s.p1t.y - s.p0t.y);
      if (edgeW < 0.8) continue;

      const facing = s.nz > 0;
      const srcImg = facing ? cache.ringStrip : cache.ringStripBack;
      // Depth shading: back arc dimmer & translucent, front arc bright & crisp
      const depthA = s.isFront
        ? lerp(0.58, 1.0, clamp01(s.zMid / (pulseR + 1)))
        : lerp(0.26, 0.50, clamp01((s.zMid + pulseR) / (pulseR + 1)));

      const sx = s.u0 * sw;
      const sliceW = (s.u1 - s.u0) * sw;
      // Slight overlap (+1.2px) to prevent hairline seams between quads
      const dxU = (s.p1t.x - s.p0t.x) / sliceW;
      const dyU = (s.p1t.y - s.p0t.y) / sliceW;
      const dxV = (s.p0b.x - s.p0t.x) / sh;
      const dyV = (s.p0b.y - s.p0t.y) / sh;

      ctx.save();
      ctx.globalAlpha = alpha * depthA;
      ctx.transform(dxU, dyU, dxV, dyV, s.p0t.x, s.p0t.y);
      ctx.drawImage(srcImg, sx, 0, sliceW + 1.5, sh, 0, 0, sliceW + 1.5, sh);
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Pinterest-inspired (pin/1038572364081893441) 3D Tumbling Faceted 4-Point Sparkle Star
   * rendered in crisp ordered halftone / Bayer dot-matrix (pale cyan-white lit face +
   * hot magenta / crimson-purple faceted sides & scattered trailing halo dots).
   */
  const BAYER4 = [
    [0,  8,  2, 10],
    [12, 4, 14,  6],
    [3, 11,  1,  9],
    [15, 7, 13,  5],
  ];

  function drawHalftoneStar3D(ctx, x, y, size, t, opts = {}) {
    const {
      rxSpeed = 0.72,
      rySpeed = 1.15,
      rzSpeed = 0.38,
      seed = 0,
      alpha = 0.92,
      dotStep = 5,
      accentA = [215, 252, 255], // bright pale cyan-white highlight
      accentB = [235, 42, 128],  // hot magenta-pink body
      accentC = [125, 18, 82],   // deep crimson-violet shadow
      audioBoost = 0,
    } = opts;

    const R = size * (1 + audioBoost * 0.16);
    const rx = t * rxSpeed + seed * 1.7;
    const ry = t * rySpeed + seed * 2.9;
    const rz = t * rzSpeed + seed * 0.8;

    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);

    function rot3(p) {
      let [px, py, pz] = p;
      // Rotate Y
      const x1 = px * cy + pz * sy;
      const z1 = -px * sy + pz * cy;
      // Rotate X
      const y2 = py * cx - z1 * sx;
      const z2 = py * sx + z1 * cx;
      // Rotate Z
      const x3 = x1 * cz - y2 * sz;
      const y3 = x1 * sz + y2 * cz;
      const pf = 900 / Math.max(260, 900 - z2);
      return [x3 * pf, y3 * pf, z2];
    }

    // 3D elongated diamond-sparkle star geometry (10 vertices: 4 tips, 4 waists, 2 apexes)
    const L = R;
    const W2 = R * 0.23;
    const D = R * 0.18;
    const verts3D = [
      [0, -L * 1.18, 0],   // 0 top tip (elongated like pin!)
      [W2, -W2, 0],        // 1 NE waist
      [L * 0.88, 0, 0],    // 2 right tip
      [W2, W2, 0],         // 3 SE waist
      [0, L * 1.18, 0],    // 4 bottom tip
      [-W2, W2, 0],        // 5 SW waist
      [-L * 0.88, 0, 0],   // 6 left tip
      [-W2, -W2, 0],       // 7 NW waist
      [0, 0, D],           // 8 front apex
      [0, 0, -D],          // 9 back apex
    ].map(rot3);

    // 16 triangular facets around front & back apexes
    const tris = [];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      tris.push([8, i, j]);
      tris.push([9, j, i]);
    }

    // Light direction (upper-left-front)
    const lx = -0.45, ly = -0.52, lz = 0.72;
    const visTris = [];
    for (const [a, b, c] of tris) {
      const va = verts3D[a], vb = verts3D[b], vc = verts3D[c];
      const ux = vb[0] - va[0], uy = vb[1] - va[1], uz = vb[2] - va[2];
      const vx = vc[0] - va[0], vy = vc[1] - va[1], vz = vc[2] - va[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      if (nz <= 0) continue; // backface cull
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const ndl = clamp01(nx * lx + ny * ly + nz * lz);
      const spec = Math.pow(clamp01(nz * 0.82 + ndl * 0.55), 2.4);
      const zAvg = (va[2] + vb[2] + vc[2]) / 3;
      visTris.push({ va, vb, vc, ndl, spec, zAvg });
    }
    visTris.sort((p, q) => p.zAvg - q.zAvg);

    // Bounding box in local space for ordered halftone dot sampling
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const v of verts3D) {
      if (v[0] < minX) minX = v[0];
      if (v[0] > maxX) maxX = v[0];
      if (v[1] < minY) minY = v[1];
      if (v[1] > maxY) maxY = v[1];
    }
    const pad = dotStep * 3;
    minX = Math.floor((minX - pad) / dotStep) * dotStep;
    maxX = Math.ceil((maxX + pad) / dotStep) * dotStep;
    minY = Math.floor((minY - pad) / dotStep) * dotStep;
    maxY = Math.ceil((maxY + pad) / dotStep) * dotStep;

    function ptInTri(px, py, a, b, c) {
      const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1]);
      const d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (py - c[1]);
      const d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1]);
      const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
      const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
      return !(hasNeg && hasPos);
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;

    // Soft magenta-crimson ambient glow behind the halftone star
    const gg = ctx.createRadialGradient(0, 0, R * 0.08, 0, 0, R * 0.95);
    gg.addColorStop(0, `rgba(${accentB[0]},${accentB[1]},${accentB[2]},0.22)`);
    gg.addColorStop(0.55, `rgba(${accentC[0]},${accentC[1]},${accentC[2]},0.10)`);
    gg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // Sample halftone dot grid over visible triangles (plus thin scattered aura)
    const dotBase = dotStep * 0.44;
    for (let gy = minY; gy <= maxY; gy += dotStep) {
      const by = ((Math.round(gy / dotStep) % 4) + 4) % 4;
      for (let gx = minX; gx <= maxX; gx += dotStep) {
        const bx = ((Math.round(gx / dotStep) % 4) + 4) % 4;
        const thresh = (BAYER4[by][bx] + 0.5) / 16.0;

        let hit = null;
        for (let k = visTris.length - 1; k >= 0; k--) {
          const tr = visTris[k];
          if (ptInTri(gx, gy, tr.va, tr.vb, tr.vc)) {
            hit = tr;
            break;
          }
        }
        if (hit) {
          // Ordered halftone intensity: bright cyan-white edge/highlight, hot magenta mid, crimson shadow
          const lum = clamp01(0.28 + hit.ndl * 0.56 + hit.spec * 0.44);
          if (lum < thresh * 0.62) continue;
          const rDot = dotBase * lerp(0.55, 1.08, lum);
          let rr, ggC, bb;
          if (hit.spec > 0.46 || lum > 0.80) {
            const u = clamp01((lum - 0.62) / 0.38);
            rr = Math.round(lerp(accentB[0], accentA[0], u));
            ggC = Math.round(lerp(accentB[1], accentA[1], u));
            bb = Math.round(lerp(accentB[2], accentA[2], u));
          } else {
            const u = clamp01(lum / 0.72);
            rr = Math.round(lerp(accentC[0], accentB[0], u));
            ggC = Math.round(lerp(accentC[1], accentB[1], u));
            bb = Math.round(lerp(accentC[2], accentB[2], u));
          }
          ctx.fillStyle = `rgb(${rr},${ggC},${bb})`;
          ctx.fillRect(gx - rDot, gy - rDot, rDot * 2, rDot * 2);
        } else {
          // Subtle scattered halftone aura dots close to the silhouette
          const dist = Math.hypot(gx, gy) / R;
          if (dist < 0.78 && hash1(gx * 0.37 + gy * 0.91 + seed) > 0.88 && (0.78 - dist) > thresh * 0.52) {
            ctx.fillStyle = `rgba(${accentC[0]},${accentC[1]},${accentC[2]},0.55)`;
            ctx.fillRect(gx - 1.5, gy - 1.5, 3, 3);
          }
        }
      }
    }
    ctx.restore();
  }

  /**
   * 3D Tumbling Faceted Halftone/Pixelized MEDAL (matching the Pinterest halftone 3D star style!)
   * Features a 3D V-shaped ribbon clasp + thick beveled 12-gon medallion disc + raised center star,
   * shaded through the ordered 4x4 Bayer dot matrix in gold / cyan-white / hot-magenta / crimson.
   */
  function drawHalftoneMedal3D(ctx, x, y, size, t, opts = {}) {
    const {
      rxSpeed = 0.42,
      rySpeed = 1.05,
      rzSpeed = 0.22,
      seed = 0,
      alpha = 0.94,
      dotStep = 5,
      audioBoost = 0,
    } = opts;

    const R = size * (1 + audioBoost * 0.14);
    const rx = Math.sin(t * rxSpeed + seed * 1.4) * 0.28;
    const ry = t * rySpeed + seed * 2.3;
    const rz = Math.sin(t * rzSpeed + seed * 0.9) * 0.16;

    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);

    function rot3(p) {
      const [px, py, pz] = p;
      const x1 = px * cy + pz * sy;
      const z1 = -px * sy + pz * cy;
      const y2 = py * cx - z1 * sx;
      const z2 = py * sx + z1 * cx;
      const x3 = x1 * cz - y2 * sz;
      const y3 = x1 * sz + y2 * cz;
      const pf = 920 / Math.max(260, 920 - z2);
      return [x3 * pf, y3 * pf, z2];
    }

    // Build 3D geometry: 12-sided beveled medallion + top V-ribbon strips
    const N = 12;
    const rDisc = R * 0.72;
    const dHalf = R * 0.13;
    const discY = R * 0.28; // shift medallion down so ribbon sits cleanly above

    const frontRing = [], backRing = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      frontRing.push(rot3([Math.cos(a) * rDisc, discY + Math.sin(a) * rDisc, dHalf]));
      backRing.push(rot3([Math.cos(a) * rDisc, discY + Math.sin(a) * rDisc, -dHalf]));
    }
    const cFront = rot3([0, discY, dHalf * 1.35]);
    const cBack  = rot3([0, discY, -dHalf * 1.35]);

    // V-Ribbon quads (left & right angled straps meeting at clasp above disc)
    const rLeft = [
      rot3([-R * 0.56, -R * 0.96,  R * 0.04]),
      rot3([-R * 0.14, -R * 0.96,  R * 0.04]),
      rot3([ R * 0.06, discY - rDisc * 0.88,  R * 0.04]),
      rot3([-R * 0.24, discY - rDisc * 0.88,  R * 0.04]),
    ];
    const rRight = [
      rot3([ R * 0.14, -R * 0.96, -R * 0.04]),
      rot3([ R * 0.56, -R * 0.96, -R * 0.04]),
      rot3([ R * 0.24, discY - rDisc * 0.88, -R * 0.04]),
      rot3([-R * 0.06, discY - rDisc * 0.88, -R * 0.04]),
    ];

    const tris = [];
    // Helper to push triangle with palette tag ("gold" | "rim" | "ribbon")
    function pushTri(va, vb, vc, kind, twoSided = false) {
      const ux = vb[0] - va[0], uy = vb[1] - va[1], uz = vb[2] - va[2];
      const vx = vc[0] - va[0], vy = vc[1] - va[1], vz = vc[2] - va[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      if (nz <= 0) {
        if (!twoSided) return;
        nx = -nx; ny = -ny; nz = -nz;
      }
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const ndl = clamp01(nx * -0.42 + ny * -0.52 + nz * 0.74);
      const spec = Math.pow(clamp01(nz * 0.82 + ndl * 0.55), 2.3);
      const zAvg = (va[2] + vb[2] + vc[2]) / 3;
      tris.push({ va, vb, vc, ndl, spec, zAvg, kind });
    }

    // Ribbon triangles (two-sided so they stay visible from front & back spin!)
    pushTri(rLeft[0], rLeft[1], rLeft[2], "ribbon", true);
    pushTri(rLeft[0], rLeft[2], rLeft[3], "ribbon", true);
    pushTri(rRight[0], rRight[1], rRight[2], "ribbon", true);
    pushTri(rRight[0], rRight[2], rRight[3], "ribbon", true);

    // Medallion front, back & thick side rim
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      pushTri(cFront, frontRing[i], frontRing[j], "gold", false);
      pushTri(cBack, backRing[j], backRing[i], "gold", false);
      pushTri(frontRing[i], backRing[i], backRing[j], "rim", false);
      pushTri(frontRing[i], backRing[j], frontRing[j], "rim", false);
    }

    // Raised 4-point center star emblem on BOTH faces of the medallion
    const starPtsF = [], starPtsB = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const rr = (i % 2 === 0) ? rDisc * 0.62 : rDisc * 0.22;
      starPtsF.push(rot3([Math.cos(a) * rr, discY + Math.sin(a) * rr, dHalf * 1.48]));
      starPtsB.push(rot3([Math.cos(a) * rr, discY + Math.sin(a) * rr, -dHalf * 1.48]));
    }
    const scF = rot3([0, discY, dHalf * 1.85]);
    const scB = rot3([0, discY, -dHalf * 1.85]);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      pushTri(scF, starPtsF[i], starPtsF[j], "emblem", false);
      pushTri(scB, starPtsB[j], starPtsB[i], "emblem", false);
    }

    tris.sort((p, q) => p.zAvg - q.zAvg);

    // Bounding box
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const tr of tris) {
      for (const v of [tr.va, tr.vb, tr.vc]) {
        if (v[0] < minX) minX = v[0];
        if (v[0] > maxX) maxX = v[0];
        if (v[1] < minY) minY = v[1];
        if (v[1] > maxY) maxY = v[1];
      }
    }
    const pad = dotStep * 2;
    minX = Math.floor((minX - pad) / dotStep) * dotStep;
    maxX = Math.ceil((maxX + pad) / dotStep) * dotStep;
    minY = Math.floor((minY - pad) / dotStep) * dotStep;
    maxY = Math.ceil((maxY + pad) / dotStep) * dotStep;

    function ptInTri(px, py, a, b, c) {
      const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1]);
      const d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (py - c[1]);
      const d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1]);
      const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
      const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
      return !(hasNeg && hasPos);
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;

    // Warm gold-magenta soft glow behind the halftone medal
    const gg = ctx.createRadialGradient(0, discY * 0.4, R * 0.1, 0, discY * 0.4, R * 1.05);
    gg.addColorStop(0, "rgba(255, 212, 60, 0.24)");
    gg.addColorStop(0.55, "rgba(235, 48, 138, 0.12)");
    gg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, discY * 0.4, R * 1.05, 0, Math.PI * 2);
    ctx.fill();

    const dotBase = dotStep * 0.45;
    for (let gy = minY; gy <= maxY; gy += dotStep) {
      const by = ((Math.round(gy / dotStep) % 4) + 4) % 4;
      for (let gx = minX; gx <= maxX; gx += dotStep) {
        const bx = ((Math.round(gx / dotStep) % 4) + 4) % 4;
        const thresh = (BAYER4[by][bx] + 0.5) / 16.0;

        let hit = null;
        for (let k = tris.length - 1; k >= 0; k--) {
          const tr = tris[k];
          if (ptInTri(gx, gy, tr.va, tr.vb, tr.vc)) {
            hit = tr;
            break;
          }
        }
        if (!hit) continue;

        const lum = clamp01(0.30 + hit.ndl * 0.56 + hit.spec * 0.42);
        if (lum < thresh * 0.56) continue;
        const rDot = dotBase * lerp(0.58, 1.08, lum);

        let colA, colB, colC;
        if (hit.kind === "ribbon") {
          colA = [225, 250, 255]; colB = [255, 52, 142]; colC = [125, 18, 86];
        } else if (hit.kind === "emblem") {
          colA = [255, 255, 255]; colB = [215, 252, 255]; colC = [92, 225, 230];
        } else if (hit.kind === "rim") {
          colA = [255, 240, 175]; colB = [245, 145, 38]; colC = [138, 42, 78];
        } else {
          // Gold medallion face
          colA = [255, 252, 215]; colB = [255, 206, 48]; colC = [182, 78, 36];
        }

        let rr, ggC, bb;
        if (hit.spec > 0.44 || lum > 0.78) {
          const u = clamp01((lum - 0.60) / 0.40);
          rr = Math.round(lerp(colB[0], colA[0], u));
          ggC = Math.round(lerp(colB[1], colA[1], u));
          bb = Math.round(lerp(colB[2], colA[2], u));
        } else {
          const u = clamp01(lum / 0.72);
          rr = Math.round(lerp(colC[0], colB[0], u));
          ggC = Math.round(lerp(colC[1], colB[1], u));
          bb = Math.round(lerp(colC[2], colB[2], u));
        }
        ctx.fillStyle = `rgb(${rr},${ggC},${bb})`;
        ctx.fillRect(gx - rDot, gy - rDot, rDot * 2, rDot * 2);
      }
    }
    ctx.restore();
  }

  /**
   * 3D Tumbling Faceted Halftone/Pixelized TROPHY CUP ("3D Кубок")
   * Octagonal flared chalice bowl + twin curved handles + stem + stepped pedestal base,
   * rendered through the same ordered 4x4 Bayer halftone dot shader (gold + cyan-white + magenta).
   */
  function drawHalftoneTrophy3D(ctx, x, y, size, t, opts = {}) {
    const {
      rxSpeed = 0.36,
      rySpeed = 0.96,
      rzSpeed = 0.20,
      seed = 0,
      alpha = 0.94,
      dotStep = 5,
      audioBoost = 0,
    } = opts;

    const R = size * (1 + audioBoost * 0.14);
    const rx = Math.sin(t * rxSpeed + seed * 1.3) * 0.24;
    const ry = t * rySpeed + seed * 2.1;
    const rz = Math.sin(t * rzSpeed + seed * 0.8) * 0.14;

    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);

    function rot3(p) {
      const [px, py, pz] = p;
      const x1 = px * cy + pz * sy;
      const z1 = -px * sy + pz * cy;
      const y2 = py * cx - z1 * sx;
      const z2 = py * sx + z1 * cx;
      const x3 = x1 * cz - y2 * sz;
      const y3 = x1 * sz + y2 * cz;
      const pf = 920 / Math.max(260, 920 - z2);
      return [x3 * pf, y3 * pf, z2];
    }

    const tris = [];
    function pushTri(va, vb, vc, kind, twoSided = false) {
      const ux = vb[0] - va[0], uy = vb[1] - va[1], uz = vb[2] - va[2];
      const vx = vc[0] - va[0], vy = vc[1] - va[1], vz = vc[2] - va[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      if (nz <= 0) {
        if (!twoSided) return;
        nx = -nx; ny = -ny; nz = -nz;
      }
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const ndl = clamp01(nx * -0.44 + ny * -0.50 + nz * 0.74);
      const spec = Math.pow(clamp01(nz * 0.82 + ndl * 0.56), 2.2);
      const zAvg = (va[2] + vb[2] + vc[2]) / 3;
      tris.push({ va, vb, vc, ndl, spec, zAvg, kind });
    }

    // Lathe profile for trophy chalice + stem + stepped pedestal (10-sided smooth octagon)
    const N = 10;
    const ringsSpec = [
      { y: -0.92, r: 0.64, kind: "gold" }, // wide chalice lip
      { y: -0.42, r: 0.54, kind: "gold" }, // upper belly
      { y: -0.02, r: 0.34, kind: "gold" }, // lower taper
      { y:  0.14, r: 0.14, kind: "rim"  }, // narrow stem top
      { y:  0.42, r: 0.15, kind: "rim"  }, // narrow stem bottom
      { y:  0.54, r: 0.38, kind: "rim"  }, // flared collar
      { y:  0.60, r: 0.52, kind: "base" }, // pedestal top
      { y:  0.94, r: 0.62, kind: "base" }, // pedestal bottom
    ];

    const ringVerts = ringsSpec.map(sp => {
      const arr = [];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        arr.push(rot3([Math.cos(a) * sp.r * R, sp.y * R, Math.sin(a) * sp.r * R]));
      }
      return arr;
    });

    for (let s = 0; s < ringsSpec.length - 1; s++) {
      const rA = ringVerts[s], rB = ringVerts[s + 1];
      const kind = ringsSpec[s].kind;
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        pushTri(rA[i], rA[j], rB[j], kind, false);
        pushTri(rA[i], rB[j], rB[i], kind, false);
      }
    }

    // Dark recessed chalice top rim cap & solid pedestal bottom cap
    const topCenter = rot3([0, -0.76 * R, 0]);
    const botCenter = rot3([0,  0.94 * R, 0]);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      pushTri(topCenter, ringVerts[0][j], ringVerts[0][i], "inner", false);
      pushTri(botCenter, ringVerts[ringsSpec.length - 1][i], ringVerts[ringsSpec.length - 1][j], "base", false);
    }

    // Twin sculpted curved handles on left & right of chalice bowl (two-sided 3D ribbons!)
    const hPts = [
      [0.56, -0.78], [0.92, -0.70], [0.96, -0.34], [0.76, -0.10], [0.38, -0.08],
    ];
    for (const side of [-1, 1]) {
      for (let k = 0; k < hPts.length - 1; k++) {
        const [x0, y0] = hPts[k];
        const [x1, y1] = hPts[k + 1];
        const dx = x1 - x0, dy = y1 - y0;
        const ln = Math.hypot(dx, dy) || 1;
        const nx = (-dy / ln) * 0.11, ny = (dx / ln) * 0.11;
        const p0 = rot3([side * (x0 - nx) * R, (y0 - ny) * R,  0.05 * R]);
        const p1 = rot3([side * (x0 + nx) * R, (y0 + ny) * R, -0.05 * R]);
        const p2 = rot3([side * (x1 + nx) * R, (y1 + ny) * R, -0.05 * R]);
        const p3 = rot3([side * (x1 - nx) * R, (y1 - ny) * R,  0.05 * R]);
        pushTri(p0, p1, p2, "handle", true);
        pushTri(p0, p2, p3, "handle", true);
      }
    }

    // Bright cyan-white emblem plate on front & back of pedestal
    for (const zSign of [-1, 1]) {
      const pl = [
        rot3([-0.26 * R, 0.68 * R, zSign * 0.57 * R]),
        rot3([ 0.26 * R, 0.68 * R, zSign * 0.57 * R]),
        rot3([ 0.28 * R, 0.86 * R, zSign * 0.61 * R]),
        rot3([-0.28 * R, 0.86 * R, zSign * 0.61 * R]),
      ];
      if (zSign > 0) {
        pushTri(pl[0], pl[1], pl[2], "emblem", false);
        pushTri(pl[0], pl[2], pl[3], "emblem", false);
      } else {
        pushTri(pl[1], pl[0], pl[3], "emblem", false);
        pushTri(pl[1], pl[3], pl[2], "emblem", false);
      }
    }

    tris.sort((p, q) => p.zAvg - q.zAvg);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const tr of tris) {
      for (const v of [tr.va, tr.vb, tr.vc]) {
        if (v[0] < minX) minX = v[0];
        if (v[0] > maxX) maxX = v[0];
        if (v[1] < minY) minY = v[1];
        if (v[1] > maxY) maxY = v[1];
      }
    }
    const pad = dotStep * 2;
    minX = Math.floor((minX - pad) / dotStep) * dotStep;
    maxX = Math.ceil((maxX + pad) / dotStep) * dotStep;
    minY = Math.floor((minY - pad) / dotStep) * dotStep;
    maxY = Math.ceil((maxY + pad) / dotStep) * dotStep;

    function ptInTri(px, py, a, b, c) {
      const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1]);
      const d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (py - c[1]);
      const d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1]);
      const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
      const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
      return !(hasNeg && hasPos);
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;

    const gg = ctx.createRadialGradient(0, -R * 0.1, R * 0.1, 0, -R * 0.1, R * 1.15);
    gg.addColorStop(0, "rgba(255, 212, 60, 0.26)");
    gg.addColorStop(0.55, "rgba(92, 225, 230, 0.12)");
    gg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, -R * 0.1, R * 1.15, 0, Math.PI * 2);
    ctx.fill();

    const dotBase = dotStep * 0.45;
    for (let gy = minY; gy <= maxY; gy += dotStep) {
      const by = ((Math.round(gy / dotStep) % 4) + 4) % 4;
      for (let gx = minX; gx <= maxX; gx += dotStep) {
        const bx = ((Math.round(gx / dotStep) % 4) + 4) % 4;
        const thresh = (BAYER4[by][bx] + 0.5) / 16.0;

        let hit = null;
        for (let k = tris.length - 1; k >= 0; k--) {
          const tr = tris[k];
          if (ptInTri(gx, gy, tr.va, tr.vb, tr.vc)) {
            hit = tr;
            break;
          }
        }
        if (!hit) continue;

        const lum = clamp01((hit.kind === "inner" ? 0.18 : 0.30) + hit.ndl * 0.56 + hit.spec * 0.42);
        if (lum < thresh * 0.56) continue;
        const rDot = dotBase * lerp(0.58, 1.08, lum);

        let colA, colB, colC;
        if (hit.kind === "base") {
          colA = [225, 248, 255]; colB = [235, 52, 142]; colC = [76, 18, 82];
        } else if (hit.kind === "emblem") {
          colA = [255, 255, 255]; colB = [170, 248, 255]; colC = [64, 210, 232];
        } else if (hit.kind === "inner") {
          colA = [255, 210, 120]; colB = [156, 66, 26]; colC = [58, 16, 42];
        } else if (hit.kind === "handle" || hit.kind === "rim") {
          colA = [255, 252, 220]; colB = [255, 192, 52]; colC = [165, 62, 52];
        } else {
          colA = [255, 254, 224]; colB = [255, 214, 56]; colC = [188, 86, 36];
        }

        let rr, ggC, bb;
        if (hit.spec > 0.44 || lum > 0.78) {
          const u = clamp01((lum - 0.60) / 0.40);
          rr = Math.round(lerp(colB[0], colA[0], u));
          ggC = Math.round(lerp(colB[1], colA[1], u));
          bb = Math.round(lerp(colB[2], colA[2], u));
        } else {
          const u = clamp01(lum / 0.72);
          rr = Math.round(lerp(colC[0], colB[0], u));
          ggC = Math.round(lerp(colC[1], colB[1], u));
          bb = Math.round(lerp(colC[2], colB[2], u));
        }
        ctx.fillStyle = `rgb(${rr},${ggC},${bb})`;
        ctx.fillRect(gx - rDot, gy - rDot, rDot * 2, rDot * 2);
      }
    }
    ctx.restore();
  }

  /**
   * 3D Tumbling Faceted Halftone CRYSTAL / OCTAHEDRON DIAMOND (Y2K / cyber-editorial 3D element!)
   */
  function drawHalftoneCrystal3D(ctx, x, y, size, t, opts = {}) {
    const {
      rxSpeed = 0.54,
      rySpeed = 1.08,
      rzSpeed = 0.30,
      seed = 0,
      alpha = 0.90,
      dotStep = 5,
      audioBoost = 0,
      accentA = [225, 252, 255],
      accentB = [92, 225, 230],
      accentC = [196, 36, 138],
    } = opts;

    const R = size * (1 + audioBoost * 0.16);
    const rx = t * rxSpeed + seed * 1.7;
    const ry = t * rySpeed + seed * 2.5;
    const rz = t * rzSpeed + seed * 0.9;

    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);

    function rot3(p) {
      const [px, py, pz] = p;
      const x1 = px * cy + pz * sy;
      const z1 = -px * sy + pz * cy;
      const y2 = py * cx - z1 * sx;
      const z2 = py * sx + z1 * cx;
      const x3 = x1 * cz - y2 * sz;
      const y3 = x1 * sz + y2 * cz;
      const pf = 920 / Math.max(260, 920 - z2);
      return [x3 * pf, y3 * pf, z2];
    }

    // Elongated 6-sided double-pyramid crystal (12 sharp glossy facets)
    const sides = 6;
    const midR = R * 0.62;
    const topV = rot3([0, -R * 1.08, 0]);
    const botV = rot3([0,  R * 1.08, 0]);
    const midV = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      midV.push(rot3([Math.cos(a) * midR, 0, Math.sin(a) * midR]));
    }

    const tris = [];
    function pushTri(va, vb, vc) {
      const ux = vb[0] - va[0], uy = vb[1] - va[1], uz = vb[2] - va[2];
      const vx = vc[0] - va[0], vy = vc[1] - va[1], vz = vc[2] - va[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      if (nz <= 0) return;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const ndl = clamp01(nx * -0.45 + ny * -0.52 + nz * 0.72);
      const spec = Math.pow(clamp01(nz * 0.85 + ndl * 0.52), 2.4);
      tris.push({ va, vb, vc, ndl, spec, zAvg: (va[2] + vb[2] + vc[2]) / 3 });
    }

    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      pushTri(topV, midV[i], midV[j]);
      pushTri(botV, midV[j], midV[i]);
    }
    tris.sort((p, q) => p.zAvg - q.zAvg);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const v of [topV, botV, ...midV]) {
      if (v[0] < minX) minX = v[0];
      if (v[0] > maxX) maxX = v[0];
      if (v[1] < minY) minY = v[1];
      if (v[1] > maxY) maxY = v[1];
    }
    const pad = dotStep * 2;
    minX = Math.floor((minX - pad) / dotStep) * dotStep;
    maxX = Math.ceil((maxX + pad) / dotStep) * dotStep;
    minY = Math.floor((minY - pad) / dotStep) * dotStep;
    maxY = Math.ceil((maxY + pad) / dotStep) * dotStep;

    function ptInTri(px, py, a, b, c) {
      const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1]);
      const d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (py - c[1]);
      const d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1]);
      const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
      const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
      return !(hasNeg && hasPos);
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;

    const gg = ctx.createRadialGradient(0, 0, R * 0.08, 0, 0, R * 1.05);
    gg.addColorStop(0, `rgba(${accentB[0]},${accentB[1]},${accentB[2]},0.24)`);
    gg.addColorStop(0.55, `rgba(${accentC[0]},${accentC[1]},${accentC[2]},0.12)`);
    gg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 0, R * 1.05, 0, Math.PI * 2);
    ctx.fill();

    const dotBase = dotStep * 0.45;
    for (let gy = minY; gy <= maxY; gy += dotStep) {
      const by = ((Math.round(gy / dotStep) % 4) + 4) % 4;
      for (let gx = minX; gx <= maxX; gx += dotStep) {
        const bx = ((Math.round(gx / dotStep) % 4) + 4) % 4;
        const thresh = (BAYER4[by][bx] + 0.5) / 16.0;
        let hit = null;
        for (let k = tris.length - 1; k >= 0; k--) {
          const tr = tris[k];
          if (ptInTri(gx, gy, tr.va, tr.vb, tr.vc)) { hit = tr; break; }
        }
        if (!hit) continue;
        const lum = clamp01(0.28 + hit.ndl * 0.56 + hit.spec * 0.46);
        if (lum < thresh * 0.60) continue;
        const rDot = dotBase * lerp(0.56, 1.08, lum);
        let rr, ggC, bb;
        if (hit.spec > 0.46 || lum > 0.78) {
          const u = clamp01((lum - 0.60) / 0.40);
          rr = Math.round(lerp(accentB[0], accentA[0], u));
          ggC = Math.round(lerp(accentB[1], accentA[1], u));
          bb = Math.round(lerp(accentB[2], accentA[2], u));
        } else {
          const u = clamp01(lum / 0.72);
          rr = Math.round(lerp(accentC[0], accentB[0], u));
          ggC = Math.round(lerp(accentC[1], accentB[1], u));
          bb = Math.round(lerp(accentC[2], accentB[2], u));
        }
        ctx.fillStyle = `rgb(${rr},${ggC},${bb})`;
        ctx.fillRect(gx - rDot, gy - rDot, rDot * 2, rDot * 2);
      }
    }
    ctx.restore();
  }

  /**
   * 3D Tumbling Faceted Halftone TORUS / OPTICAL RING (echoes SHKI lens ring identity!)
   */
  function drawHalftoneTorus3D(ctx, x, y, size, t, opts = {}) {
    const {
      rxSpeed = 0.48,
      rySpeed = 0.86,
      rzSpeed = 0.25,
      seed = 0,
      alpha = 0.90,
      dotStep = 5,
      audioBoost = 0,
      accentA = [235, 252, 255],
      accentB = [255, 78, 162],
      accentC = [52, 118, 255],
    } = opts;

    const R = size * 0.74 * (1 + audioBoost * 0.14);
    const rTube = size * 0.27 * (1 + audioBoost * 0.10);
    const rx = 0.68 + Math.sin(t * rxSpeed + seed * 1.4) * 0.45;
    const ry = t * rySpeed + seed * 2.2;
    const rz = Math.sin(t * rzSpeed + seed * 0.7) * 0.35;

    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);

    function rot3(p) {
      const [px, py, pz] = p;
      const x1 = px * cy + pz * sy;
      const z1 = -px * sy + pz * cy;
      const y2 = py * cx - z1 * sx;
      const z2 = py * sx + z1 * cx;
      const x3 = x1 * cz - y2 * sz;
      const y3 = x1 * sz + y2 * cz;
      const pf = 920 / Math.max(260, 920 - z2);
      return [x3 * pf, y3 * pf, z2];
    }

    const segU = 14, segV = 7;
    const grid = [];
    for (let u = 0; u < segU; u++) {
      const a = (u / segU) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const row = [];
      for (let v = 0; v < segV; v++) {
        const b = (v / segV) * Math.PI * 2;
        const rr = R + rTube * Math.cos(b);
        row.push(rot3([rr * ca, rr * sa, rTube * Math.sin(b)]));
      }
      grid.push(row);
    }

    const tris = [];
    function pushTri(va, vb, vc) {
      const ux = vb[0] - va[0], uy = vb[1] - va[1], uz = vb[2] - va[2];
      const vx = vc[0] - va[0], vy = vc[1] - va[1], vz = vc[2] - va[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      if (nz <= 0) return;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const ndl = clamp01(nx * -0.45 + ny * -0.52 + nz * 0.72);
      const spec = Math.pow(clamp01(nz * 0.84 + ndl * 0.54), 2.3);
      tris.push({ va, vb, vc, ndl, spec, zAvg: (va[2] + vb[2] + vc[2]) / 3 });
    }

    for (let u = 0; u < segU; u++) {
      const un = (u + 1) % segU;
      for (let v = 0; v < segV; v++) {
        const vn = (v + 1) % segV;
        const p00 = grid[u][v], p10 = grid[un][v], p11 = grid[un][vn], p01 = grid[u][vn];
        pushTri(p00, p10, p11);
        pushTri(p00, p11, p01);
      }
    }
    tris.sort((p, q) => p.zAvg - q.zAvg);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const tr of tris) {
      for (const v of [tr.va, tr.vb, tr.vc]) {
        if (v[0] < minX) minX = v[0];
        if (v[0] > maxX) maxX = v[0];
        if (v[1] < minY) minY = v[1];
        if (v[1] > maxY) maxY = v[1];
      }
    }
    const pad = dotStep * 2;
    minX = Math.floor((minX - pad) / dotStep) * dotStep;
    maxX = Math.ceil((maxX + pad) / dotStep) * dotStep;
    minY = Math.floor((minY - pad) / dotStep) * dotStep;
    maxY = Math.ceil((maxY + pad) / dotStep) * dotStep;

    function ptInTri(px, py, a, b, c) {
      const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1]);
      const d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (py - c[1]);
      const d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1]);
      const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
      const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
      return !(hasNeg && hasPos);
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;

    const gg = ctx.createRadialGradient(0, 0, size * 0.12, 0, 0, size * 1.12);
    gg.addColorStop(0, `rgba(${accentB[0]},${accentB[1]},${accentB[2]},0.20)`);
    gg.addColorStop(0.55, `rgba(${accentC[0]},${accentC[1]},${accentC[2]},0.12)`);
    gg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.12, 0, Math.PI * 2);
    ctx.fill();

    const dotBase = dotStep * 0.45;
    for (let gy = minY; gy <= maxY; gy += dotStep) {
      const by = ((Math.round(gy / dotStep) % 4) + 4) % 4;
      for (let gx = minX; gx <= maxX; gx += dotStep) {
        const bx = ((Math.round(gx / dotStep) % 4) + 4) % 4;
        const thresh = (BAYER4[by][bx] + 0.5) / 16.0;
        let hit = null;
        for (let k = tris.length - 1; k >= 0; k--) {
          const tr = tris[k];
          if (ptInTri(gx, gy, tr.va, tr.vb, tr.vc)) { hit = tr; break; }
        }
        if (!hit) continue;
        const lum = clamp01(0.28 + hit.ndl * 0.56 + hit.spec * 0.44);
        if (lum < thresh * 0.58) continue;
        const rDot = dotBase * lerp(0.56, 1.08, lum);
        let rr, ggC, bb;
        if (hit.spec > 0.46 || lum > 0.78) {
          const u = clamp01((lum - 0.60) / 0.40);
          rr = Math.round(lerp(accentB[0], accentA[0], u));
          ggC = Math.round(lerp(accentB[1], accentA[1], u));
          bb = Math.round(lerp(accentB[2], accentA[2], u));
        } else {
          const u = clamp01(lum / 0.72);
          rr = Math.round(lerp(accentC[0], accentB[0], u));
          ggC = Math.round(lerp(accentC[1], accentB[1], u));
          bb = Math.round(lerp(accentC[2], accentB[2], u));
        }
        ctx.fillStyle = `rgb(${rr},${ggC},${bb})`;
        ctx.fillRect(gx - rDot, gy - rDot, rDot * 2, rDot * 2);
      }
    }
    ctx.restore();
  }

  /**
   * Organic Track-Reactive Pixelized Color Zones / Halftone Clouds ("области с пикселизацией")
   * Soft glowing pink/magenta/cobalt-cyan regions rendered through an ordered Bayer pixel grid
   * so they breathe, drift, and shimmer naturally to the real track FFT — zero bar equalizers!
   */
  function drawPixelAuraZones(ctx, cam, t, opts = {}) {
    const aud = getAudio(t);
    const {
      alpha = 0.72,
      cell = 16,
      zones = [
        { x: -580, y: -230, r: 440, col: [238, 48, 138], spd: 0.42, ph: 0.2 }, // hot pink / magenta
        { x:  610, y:  210, r: 460, col: [215, 36, 125], spd: 0.36, ph: 2.1 }, // rose magenta
        { x:  540, y: -260, r: 360, col: [36, 118, 255], spd: 0.48, ph: 4.0 }, // electric cobalt
        { x: -540, y:  260, r: 380, col: [72, 215, 232], spd: 0.38, ph: 5.2 }, // icy cyan
      ],
      worldZ = -190,
      ambientTint = true,
    } = opts;

    const step8 = Math.floor(t * 8);
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, worldZ);

    // 1. Soft atmospheric color glow under each pixelated region (matches the moody pink/cobalt vibe of Photo 3!)
    if (ambientTint) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        const energy = (i % 2 === 0 ? aud.bass : aud.mid) * 0.42 + aud.rms * 0.25;
        const cx = z.x + Math.sin(t * z.spd + z.ph) * 65;
        const cy = z.y + Math.cos(t * z.spd * 0.85 + z.ph) * 48;
        const rad = z.r * (1.0 + energy * 0.32);
        const [r, g, b] = z.col;
        const rg = ctx.createRadialGradient(cx, cy, rad * 0.06, cx, cy, rad * 1.15);
        rg.addColorStop(0.0, `rgba(${r},${g},${b},${clamp01((0.24 + energy * 0.16) * alpha)})`);
        rg.addColorStop(0.55, `rgba(${r},${g},${b},${clamp01((0.10 + energy * 0.08) * alpha)})`);
        rg.addColorStop(1.0, "rgba(0,0,0,0)");
        ctx.fillStyle = rg;
        ctx.fillRect(cx - rad * 1.2, cy - rad * 1.2, rad * 2.4, rad * 2.4);
      }
      ctx.restore();
    }

    // 2. Crisp Bayer-dithered pixelated blocks inside each organic drifting zone!
    const halfW = 1220, halfH = 720;
    const minGX = Math.floor(-halfW / cell) * cell;
    const maxGX = Math.ceil(halfW / cell) * cell;
    const minGY = Math.floor(-halfH / cell) * cell;
    const maxGY = Math.ceil(halfH / cell) * cell;

    // Precompute live zone centers & radii
    const live = zones.map((z, i) => {
      const energy = (i % 2 === 0 ? aud.bass : aud.mid) * 0.45 + aud.rms * 0.22;
      return {
        cx: z.x + Math.sin(t * z.spd + z.ph) * 65,
        cy: z.y + Math.cos(t * z.spd * 0.85 + z.ph) * 48,
        r: z.r * (0.86 + energy * 0.34),
        col: z.col,
        energy,
      };
    });

    const bSize = cell - 3;
    for (let gy = minGY; gy <= maxGY; gy += cell) {
      const by = ((Math.round(gy / cell) % 4) + 4) % 4;
      for (let gx = minGX; gx <= maxGX; gx += cell) {
        const bx = ((Math.round(gx / cell) % 4) + 4) % 4;
        const thresh = (BAYER4[by][bx] + 0.5) / 16.0;

        // Find strongest contributing zone at (gx, gy)
        let bestW = 0, bestZ = null;
        for (let i = 0; i < live.length; i++) {
          const lz = live[i];
          const dx = gx - lz.cx, dy = gy - lz.cy;
          const d2 = dx * dx + dy * dy;
          const r2 = lz.r * lz.r;
          if (d2 >= r2) continue;
          const dn = Math.sqrt(d2) / lz.r;
          // Organic wavy edge modulation so regions aren't stiff circles
          const ang = Math.atan2(dy, dx);
          const wobble = 1.0 + 0.16 * Math.sin(ang * 3 + t * 0.7 + i * 2.1) + 0.09 * Math.cos(ang * 5 - t * 0.5);
          const w = clamp01(1.0 - dn / wobble);
          const weight = w * w * (0.82 + lz.energy * 0.38);
          if (weight > bestW) { bestW = weight; bestZ = lz; }
        }
        if (!bestZ || bestW < thresh * 0.78) continue;

        const [r, g, b] = bestZ.col;
        // Occasional brighter white/pink sparkle block at 8fps for lively texture
        const spk = hash1(gx * 0.19 + gy * 0.37 + step8 * 7.1);
        const lumA = clamp01(bestW * 0.72 * alpha);
        if (spk > 0.965 && bestW > 0.32) {
          ctx.fillStyle = `rgba(255, 225, 242, ${clamp01(lumA * 1.35)})`;
        } else {
          ctx.fillStyle = `rgba(${r},${g},${b},${lumA})`;
        }
        ctx.fillRect(gx - bSize * 0.5, gy - bSize * 0.5, bSize, bSize);
      }
    }
    ctx.restore();
  }

  /**
   * Track-reactive Equalizer & Kinetic Motion-Design Backdrop helpers!
   * Driven 100% by real FFT spectrum data extracted from assets/audio/track.mp3.
   */
  function drawAudioVisualizer(ctx, t, mode, opts = {}) {
    const aud = getAudio(t);
    const {
      alpha = 0.55,
      y = H - 86,
      width = 1640,
      maxH = 140,
      cx = W / 2,
      cy = H / 2,
      radius = 340,
      colorA = "#5CE1E6",
      colorB = "#FF4E8C",
      colorC = "#F5D000",
    } = opts;

    ctx.save();
    if (mode === "pixel_eq" || mode === "pixel_eq_center") {
      // FULL-WIDTH BOLD PIXEL-BLOCK EQUALIZER (1920px edge-to-edge chunky LED/pixel matrix!)
      const cols = opts.cols || 60;
      const fullW = opts.width || W;
      const startX = (W - fullW) * 0.5;
      const colStep = fullW / cols;
      const gapX = opts.gapX !== undefined ? opts.gapX : 6;
      const blockW = Math.max(8, colStep - gapX);
      const blockH = opts.blockH || 14;
      const gapY = opts.gapY !== undefined ? opts.gapY : 6;
      const rowStep = blockH + gapY;
      const maxRows = opts.maxRows || 18;
      const baseY = opts.y !== undefined ? opts.y : (H - 12);
      const step12 = Math.floor(t * 12);
      const centered = (mode === "pixel_eq_center");

      for (let c = 0; c < cols; c++) {
        // Map full 1920px symmetrically (bass/low-mid lush in center & flanks, highs lively across edges)
        const u = c / Math.max(1, cols - 1);
        const sym = Math.abs(u * 2 - 1); // 0 center .. 1 edges
        // Blend direct spectrum + mirrored spectrum so left/right both feel balanced & musical
        const bIdx1 = Math.min(23, Math.floor(sym * 22));
        const bIdx2 = Math.min(23, Math.floor(((c * 7) % 24)));
        const rawVal = aud.bands[bIdx1] * 0.78 + aud.bands[bIdx2] * 0.22;
        const boost = 0.14 + rawVal * 0.86 + aud.bass * 0.26 + 0.06 * Math.sin(t * 8.5 + c * 0.55);
        const level = clamp01(boost);
        const nRows = Math.max(1, Math.round(level * maxRows));
        const bx = startX + c * colStep + gapX * 0.5;

        for (let r = 0; r < nRows; r++) {
          const rf = r / Math.max(1, maxRows - 1);
          // Rich vertical color gradient through pixel blocks: deep base -> cyan/magenta -> bright top!
          let col;
          if (rf > 0.78) {
            col = (c % 3 === 0) ? "#FFFFFF" : colorC;
          } else if (rf > 0.42) {
            col = ((c + r) % 2 === 0) ? colorA : colorB;
          } else {
            col = (c % 2 === 0) ? colorA : colorB;
          }
          // Subtle Bayer/pixel texture shimmer on outer blocks
          const flick = hash1(c * 31 + r * 17 + step12 * 5.3);
          const rowAlpha = alpha * lerp(0.32, 0.96, rf) * (flick > 0.92 ? 1.15 : 0.95);
          ctx.fillStyle = col;
          ctx.globalAlpha = clamp01(rowAlpha);

          if (centered) {
            const dy = (r + 0.5) * rowStep;
            ctx.fillRect(bx, baseY - dy - blockH * 0.5, blockW, blockH);
            ctx.fillRect(bx, baseY + dy - blockH * 0.5, blockW, blockH);
          } else {
            const by = baseY - (r + 1) * rowStep;
            ctx.fillRect(bx, by, blockW, blockH);
          }
        }

        // Crisp floating peak-hold pixel cap 1 block above the column!
        if (nRows >= 2) {
          const peakRow = Math.min(maxRows, nRows + 1);
          ctx.fillStyle = (c % 4 === 0) ? colorC : "#FFFFFF";
          ctx.globalAlpha = clamp01(alpha * 0.92);
          if (centered) {
            const dy = (peakRow + 0.5) * rowStep;
            ctx.fillRect(bx, baseY - dy - blockH * 0.5, blockW, blockH * 0.65);
            ctx.fillRect(bx, baseY + dy - blockH * 0.5, blockW, blockH * 0.65);
          } else {
            const by = baseY - (peakRow + 1) * rowStep;
            ctx.fillRect(bx, by + blockH * 0.3, blockW, blockH * 0.65);
          }
        }
      }
    } else if (mode === "horizon_eq") {
      // Sleek symmetrical 48-bar micro-equalizer with dithered peak caps across bottom/background
      const count = 48;
      const step = width / count;
      const barW = Math.max(4, step * 0.42);
      const startX = cx - width / 2;
      for (let i = 0; i < count; i++) {
        // Mirror around center so bass/mid sit nicely in the middle and highs fan out
        const mirrorDist = Math.abs(i - (count - 1) * 0.5) / ((count - 1) * 0.5);
        const bIdx = Math.min(23, Math.floor(mirrorDist * 22));
        const val = clamp01(aud.bands[bIdx] * 0.88 + aud.rms * 0.22 + 0.06 * Math.sin(t * 7 + i * 0.6));
        const bh = Math.max(6, val * maxH);
        const bx = startX + i * step + (step - barW) * 0.5;
        const grad = ctx.createLinearGradient(0, y - bh, 0, y + bh * 0.28);
        grad.addColorStop(0, mirrorDist < 0.45 ? colorA : colorB);
        grad.addColorStop(0.7, "rgba(255,255,255,0.45)");
        grad.addColorStop(1, "rgba(255,255,255,0.04)");
        ctx.globalAlpha = alpha * (0.35 + 0.65 * val);
        ctx.fillStyle = grad;
        ctx.fillRect(bx, y - bh, barW, bh);
        // Subtle reflection underneath
        ctx.globalAlpha = alpha * 0.20 * val;
        ctx.fillRect(bx, y + 4, barW, bh * 0.28);
        // Crisp floating pixel cap
        ctx.globalAlpha = alpha * 0.90;
        ctx.fillStyle = (i % 5 === 0) ? colorC : "#FFFFFF";
        ctx.fillRect(bx, y - bh - 7, barW, 3);
      }
    } else if (mode === "radial_eq") {
      // 72-spoke circular frequency analyzer radiating around a central hero element
      const spokes = 72;
      ctx.translate(cx, cy);
      for (let i = 0; i < spokes; i++) {
        const ang = (i / spokes) * Math.PI * 2 + t * 0.14;
        const bIdx = Math.min(23, Math.floor(Math.abs(((i % 36) / 36) * 2 - 1) * 22));
        const val = clamp01(aud.bands[bIdx] * 0.92 + aud.rms * 0.18);
        const r0 = radius;
        const r1 = radius + 12 + val * maxH;
        ctx.strokeStyle = (i % 3 === 0) ? colorA : (i % 3 === 1 ? colorB : "rgba(255,255,255,0.85)");
        ctx.lineWidth = val > 0.55 ? 2.6 : 1.5;
        ctx.globalAlpha = alpha * (0.24 + 0.76 * val);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
        ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.stroke();
        if (val > 0.42) {
          ctx.fillStyle = "#FFFFFF";
          ctx.globalAlpha = alpha * 0.75;
          ctx.fillRect(Math.cos(ang) * (r1 + 8) - 1.5, Math.sin(ang) * (r1 + 8) - 1.5, 3, 3);
        }
      }
    } else if (mode === "wave_ribbons") {
      // Multi-layered smooth audio-reactive oscilloscope waves across the background
      const waves = [
        { col: colorA, amp: maxH,        freq: 0.0085, spd: 3.4, a: alpha * 0.78, lw: 2.2 },
        { col: colorB, amp: maxH * 0.78, freq: 0.0120, spd: -2.6, a: alpha * 0.62, lw: 1.7 },
        { col: colorC, amp: maxH * 0.52, freq: 0.0175, spd: 4.2, a: alpha * 0.42, lw: 1.3 },
      ];
      const x0 = cx - width / 2;
      const steps = 96;
      for (let w = 0; w < waves.length; w++) {
        const wv = waves[w];
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const px = x0 + u * width;
          const bIdx = Math.min(23, Math.floor(Math.abs(u * 2 - 1) * 21));
          const env = Math.sin(u * Math.PI);
          const energy = 0.22 + aud.bands[bIdx] * 0.95 + aud.bass * 0.35;
          const py = y + Math.sin(px * wv.freq + t * wv.spd + w * 2.1) * wv.amp * energy * env
                       + Math.cos(px * wv.freq * 1.9 - t * wv.spd * 1.4) * (wv.amp * 0.35) * energy * env;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = wv.col;
        ctx.lineWidth = wv.lw;
        ctx.globalAlpha = wv.a;
        ctx.stroke();
      }
    } else if (mode === "side_eq") {
      // Dual vertical micro-spectrum columns hugging the left & right edges subtly
      const count = 24;
      const spanH = opts.spanH || 660;
      const step = spanH / count;
      const topY = cy - spanH / 2;
      for (let i = 0; i < count; i++) {
        const sym = Math.abs(i - (count - 1) * 0.5) / ((count - 1) * 0.5);
        const bIdx = Math.min(23, Math.floor(sym * 22));
        const val = clamp01(aud.bands[bIdx] * 0.9 + aud.rms * 0.2);
        const len = 10 + val * maxH;
        const py = topY + i * step;
        ctx.globalAlpha = alpha * (0.28 + 0.72 * val);
        ctx.fillStyle = (i % 2 === 0) ? colorA : colorB;
        // Left edge inward
        ctx.fillRect(36, py, len, 4);
        // Right edge inward
        ctx.fillRect(W - 36 - len, py, len, 4);
      }
    }
    ctx.restore();
  }

  function buildProceduralCaches() {
    // 1. 512x512 35mm film grain tile
    const gc = document.createElement("canvas");
    gc.width = 512; gc.height = 512;
    const gctx = gc.getContext("2d");
    const imgd = gctx.createImageData(512, 512);
    const rng = mulberry32(202601);
    for (let i = 0; i < imgd.data.length; i += 4) {
      const v = Math.floor(128 + (rng() + rng() - 1) * 95);
      imgd.data[i] = v;
      imgd.data[i + 1] = v;
      imgd.data[i + 2] = v;
      imgd.data[i + 3] = 255;
    }
    gctx.putImageData(imgd, 0, 0);
    cache.grain = gc;

    // 2. Official SHKI Brandbook Grainy Prismatic Dispersion Halos (matching color.pdf!)
    function makePrismSprite(stops, seed) {
      const c = document.createElement("canvas");
      c.width = 768; c.height = 768;
      const x = c.getContext("2d");
      const rg = x.createRadialGradient(384, 384, 20, 384, 384, 360);
      for (const [pos, col] of stops) rg.addColorStop(pos, col);
      x.fillStyle = rg;
      x.fillRect(0, 0, 768, 768);
      // Bake fine brandbook chromatic grain directly into the halo
      const d = x.getImageData(0, 0, 768, 768);
      const r = mulberry32(seed);
      for (let i = 0; i < d.data.length; i += 4) {
        if (d.data[i + 3] > 2) {
          const n = (r() - 0.5) * 44;
          d.data[i] = clamp(d.data[i] + n, 0, 255);
          d.data[i + 1] = clamp(d.data[i + 1] + n * 0.85, 0, 255);
          d.data[i + 2] = clamp(d.data[i + 2] + n * 1.1, 0, 255);
        }
      }
      x.putImageData(d, 0, 0);
      return c;
    }

    cache.prismWarm = makePrismSprite([
      [0.00, "rgba(255, 215, 160, 0.85)"],
      [0.25, "rgba(255, 92, 98, 0.72)"],
      [0.52, "rgba(240, 180, 60, 0.38)"],
      [0.76, "rgba(96, 178, 175, 0.16)"],
      [1.00, "rgba(0, 0, 0, 0)"]
    ], 7711);

    cache.prismCool = makePrismSprite([
      [0.00, "rgba(120, 235, 230, 0.82)"],
      [0.28, "rgba(18, 170, 195, 0.68)"],
      [0.54, "rgba(0, 82, 235, 0.44)"],
      [0.78, "rgba(24, 175, 108, 0.20)"],
      [1.00, "rgba(0, 0, 0, 0)"]
    ], 8822);

    // 3. Soft foreground bokeh sprite
    const bc = document.createElement("canvas");
    bc.width = 160; bc.height = 160;
    const bctx = bc.getContext("2d");
    const bg = bctx.createRadialGradient(80, 80, 6, 80, 80, 76);
    bg.addColorStop(0.0, "rgba(255,255,255,0.55)");
    bg.addColorStop(0.45, "rgba(235,244,255,0.22)");
    bg.addColorStop(0.8, "rgba(180,210,255,0.06)");
    bg.addColorStop(1.0, "rgba(0,0,0,0)");
    bctx.fillStyle = bg;
    bctx.fillRect(0, 0, 160, 160);
    cache.bokehWhite = bc;

    // 4. Deterministic 3D volumetric dust cloud
    const drng = mulberry32(202699);
    cache.dust = [];
    for (let i = 0; i < 85; i++) {
      cache.dust.push({
        x: (drng() - 0.5) * 4200,
        y: (drng() - 0.5) * 2400,
        z: lerp(-320, 340, drng()),
        size: lerp(1.2, 4.2, drng()),
        alpha: lerp(0.08, 0.36, drng()),
        vx: (drng() - 0.5) * 18,
        vy: (drng() - 0.5) * 14,
      });
    }
  }

  function drawDust3D(ctx, cam, t, tint = "255,255,255", intensity = 1.0) {
    if (intensity <= 0.01) return;
    ctx.save();
    for (let i = 0; i < cache.dust.length; i++) {
      const p = cache.dust[i];
      const wx = p.x + p.vx * t;
      const wy = p.y + p.vy * t;
      const pr = project3D(cam, wx, wy, p.z);
      if (pr.x < -80 || pr.x > W + 80 || pr.y < -80 || pr.y > H + 80) continue;
      const rad = p.size * pr.scale;
      if (p.z > 200) {
        ctx.globalAlpha = p.alpha * 0.45 * intensity;
        ctx.drawImage(cache.bokehWhite, pr.x - rad * 4, pr.y - rad * 4, rad * 8, rad * 8);
      } else {
        ctx.globalAlpha = p.alpha * intensity;
        ctx.fillStyle = `rgb(${tint})`;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, Math.max(0.8, rad), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Offscreen compositing canvases for Post-FX
  const sceneCanvas = document.createElement("canvas");
  sceneCanvas.width = W; sceneCanvas.height = H;
  const sceneCtx = sceneCanvas.getContext("2d", { alpha: false });

  const workCanvas = document.createElement("canvas");
  workCanvas.width = W; workCanvas.height = H;
  const workCtx = workCanvas.getContext("2d", { alpha: false });

  const bloom1 = document.createElement("canvas");
  bloom1.width = 480; bloom1.height = 270;
  const bloom1Ctx = bloom1.getContext("2d");

  const bloom2 = document.createElement("canvas");
  bloom2.width = 240; bloom2.height = 135;
  const bloom2Ctx = bloom2.getContext("2d");

  const accumCanvas = document.createElement("canvas");
  accumCanvas.width = W; accumCanvas.height = H;
  const accumCtx = accumCanvas.getContext("2d", { alpha: false });

  // Offscreen buffer for silky global pixelization transitions!
  const pixCanvas = document.createElement("canvas");
  pixCanvas.width = W; pixCanvas.height = H;
  const pixCtx = pixCanvas.getContext("2d", { alpha: false });

  /**
   * Unified AE Optical Post-FX Pipeline + Global Pixelization Transition Pass:
   *  - Optical directional & radial zoom motion blur
   *  - Silky nearest-neighbor pixelization transitions (fx.pixelate = 1..44px)
   *  - RGB chromatic aberration on high-velocity whips / impacts
   *  - 2-stage AE Deep Glow bloom
   *  - Subtle organic 60fps micro-flicker + deterministic 24fps 35mm grain + vignette
   */
  function applyPostFX(outCtx, t, fx = {}) {
    const aud = getAudio(t);
    // Soft musical groove: silky bass zoom-breath (+0..1.6%) + subtle bloom breathing to real track FFT!
    const grooveZoom = 1.0 + aud.bass * 0.015 + aud.rms * 0.005;
    const dirX = fx.dirBlurX || 0;
    const dirY = fx.dirBlurY || 0;
    const zoomBlur = fx.zoomBlur || 0;
    const chroma = (fx.chroma || 0) + aud.bass * 0.45;
    const pixelate = fx.pixelate || 1;
    const bloomAmt = (fx.bloom !== undefined ? fx.bloom : 0.32) * (0.92 + aud.rms * 0.34);
    const grainAmt = fx.grain !== undefined ? fx.grain : 0.044;
    const vigAmt   = fx.vignette !== undefined ? fx.vignette : 0.32;
    const matteLift = fx.matteLift !== undefined ? fx.matteLift : 0.0;

    // 1. Copy scene to workCanvas with optional optical motion blur + silky bass groove breath
    workCtx.globalCompositeOperation = "source-over";
    workCtx.globalAlpha = 1;
    workCtx.imageSmoothingEnabled = true;
    workCtx.save();
    workCtx.translate(W / 2, H / 2);
    workCtx.scale(grooveZoom, grooveZoom);
    workCtx.drawImage(sceneCanvas, -W / 2, -H / 2);
    workCtx.restore();

    const blurMag = Math.hypot(dirX, dirY) + Math.abs(zoomBlur) * 600;
    if (blurMag > 1.2) {
      const steps = 6;
      for (let i = 1; i <= steps; i++) {
        const f = i / steps;
        const alpha = (1 - f * 0.65) * 0.22;
        const dx = dirX * f;
        const dy = dirY * f;
        const zs = 1 + zoomBlur * f;
        workCtx.save();
        workCtx.globalAlpha = alpha;
        workCtx.translate(W / 2 + dx, H / 2 + dy);
        workCtx.scale(zs, zs);
        workCtx.drawImage(sceneCanvas, -W / 2, -H / 2);
        workCtx.restore();
      }
    }

    // 1.5 Silky Global Pixelization Transition Pass (when pixelate > 1.5px!)
    if (pixelate > 1.5) {
      const block = clamp(pixelate, 1.5, 48);
      const sw = Math.max(24, Math.round(W / block));
      const sh = Math.max(14, Math.round(H / block));
      pixCtx.imageSmoothingEnabled = true;
      pixCtx.drawImage(workCanvas, 0, 0, W, H, 0, 0, sw, sh);
      workCtx.save();
      workCtx.imageSmoothingEnabled = false;
      workCtx.drawImage(pixCanvas, 0, 0, sw, sh, 0, 0, W, H);
      workCtx.restore();
    }

    // 2. Output base frame + optional RGB Chromatic Aberration edge split
    outCtx.globalCompositeOperation = "source-over";
    outCtx.globalAlpha = 1;
    outCtx.drawImage(workCanvas, 0, 0);

    if (chroma > 0.4) {
      const px = clamp(chroma, 0, 9);
      outCtx.save();
      outCtx.globalCompositeOperation = "screen";
      outCtx.globalAlpha = clamp(px * 0.042, 0.04, 0.24);
      outCtx.drawImage(workCanvas, -px, 0);
      outCtx.drawImage(workCanvas, px, -px * 0.25);
      outCtx.restore();
    }

    // 3. 2-Stage AE Deep Glow (Bloom) — cheap downsampled 480x270 + 240x135
    if (bloomAmt > 0.02) {
      bloom1Ctx.clearRect(0, 0, 480, 270);
      bloom1Ctx.filter = "brightness(0.85) contrast(2.35) blur(5px)";
      bloom1Ctx.drawImage(workCanvas, 0, 0, 480, 270);
      bloom1Ctx.filter = "none";

      bloom2Ctx.clearRect(0, 0, 240, 135);
      bloom2Ctx.filter = "blur(9px)";
      bloom2Ctx.drawImage(bloom1, 0, 0, 240, 135);
      bloom2Ctx.filter = "none";

      outCtx.save();
      outCtx.globalCompositeOperation = "screen";
      outCtx.globalAlpha = bloomAmt * 0.65;
      outCtx.drawImage(bloom1, 0, 0, W, H);
      outCtx.globalAlpha = bloomAmt * 0.55;
      outCtx.drawImage(bloom2, 0, 0, W, H);
      outCtx.restore();
    }

    // 4. Optional matte black lift on void scenes
    if (matteLift > 0.01) {
      outCtx.save();
      outCtx.globalCompositeOperation = "lighten";
      outCtx.globalAlpha = matteLift;
      outCtx.fillStyle = "rgb(14,14,17)";
      outCtx.fillRect(0, 0, W, H);
      outCtx.restore();
    }

    // 5. Continuous smooth 60fps micro-flicker (±1.0% — never triggers pop detector!)
    const flick = 0.01 * (Math.sin(t * 17.3) * 0.55 + Math.sin(t * 29.1) * 0.45);
    if (Math.abs(flick) > 0.001) {
      outCtx.save();
      outCtx.globalCompositeOperation = flick > 0 ? "screen" : "multiply";
      outCtx.globalAlpha = Math.abs(flick);
      outCtx.fillStyle = flick > 0 ? "#ffffff" : "#000000";
      outCtx.fillRect(0, 0, W, H);
      outCtx.restore();
    }

    // 6. Deterministic 24fps 35mm film grain
    if (grainAmt > 0.005 && cache.grain) {
      const f24 = Math.floor(t * 24);
      const gx = -Math.floor(hash1(f24 * 1.37) * 256);
      const gy = -Math.floor(hash1(f24 * 2.91 + 7) * 256);
      outCtx.save();
      outCtx.globalCompositeOperation = "overlay";
      outCtx.globalAlpha = grainAmt;
      for (let x = gx; x < W; x += 512) {
        for (let y = gy; y < H; y += 512) {
          outCtx.drawImage(cache.grain, x, y);
        }
      }
      outCtx.restore();
    }

    // 7. Subtle optical vignette
    if (vigAmt > 0.01) {
      outCtx.save();
      const vg = outCtx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, W * 0.68);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, `rgba(0,0,0,${vigAmt})`);
      outCtx.fillStyle = vg;
      outCtx.fillRect(0, 0, W, H);
      outCtx.restore();
    }
  }

  // Reliable asset loader with concurrency limit + automatic retry (prevents dropped local HTTP connections!)
  function loadImage(url, retries = 3) {
    return new Promise((resolve) => {
      let attempt = 0;
      function tryLoad() {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => {
          attempt++;
          if (attempt <= retries) {
            setTimeout(tryLoad, 40 * attempt);
          } else {
            console.warn("Failed image after retries:", url);
            resolve(null);
          }
        };
        im.src = attempt === 0 ? url : `${url}?r=${attempt}`;
      }
      tryLoad();
    });
  }

  async function runBatched(tasks, concurrency = 12) {
    let idx = 0;
    async function worker() {
      while (idx < tasks.length) {
        const myIdx = idx++;
        await tasks[myIdx]();
      }
    }
    const workers = [];
    for (let i = 0; i < Math.min(concurrency, tasks.length); i++) {
      workers.push(worker());
    }
    await Promise.all(workers);
  }

  async function loadAllAssets() {
    buildProceduralCaches();
    const res = await fetch("../assets/manifest.json");
    const manifest = await res.json();
    const tasks = [];
    for (const [k, info] of Object.entries(manifest)) {
      tasks.push(() => loadImage("../" + info.land).then(im => { cache.images[k] = im; }));
      tasks.push(() => loadImage("../" + info.card).then(im => { cache.images[k + "_card"] = im; }));
      tasks.push(() => loadImage("../" + info.dither).then(im => { cache.dithers[k] = im; }));
    }
    const logos = [
      ["ring_solid_dark",    "../assets/brand/ring_solid_dark.png"],
      ["ring_solid_light",   "../assets/brand/ring_solid_light.png"],
      ["ring_outline_dark",  "../assets/brand/ring_outline_dark.png"],
      ["ring_outline_light", "../assets/brand/ring_outline_light.png"],
      ["wordmarks_dark",     "../assets/brand/wordmarks_dark.png"],
      ["wordmarks_light",    "../assets/brand/wordmarks_light.png"],
    ];
    for (const [k, u] of logos) {
      tasks.push(() => loadImage(u).then(im => { cache.logos[k] = im; }));
    }
    tasks.push(() =>
      fetch("../assets/audio/spectrum.json")
        .then(r => r.ok ? r.json() : null)
        .then(sp => { cache.spectrum = sp; })
        .catch(() => { cache.spectrum = null; })
    );
    // Optional Z-archive swarm thumbnails for Act 3B overlapping photo avalanche
    const swarmList = await fetch("../assets/swarm/swarm_manifest.json")
      .then(r => r.ok ? r.json() : [])
      .catch(() => []);
    cache.swarm = new Array(swarmList.length).fill(null);
    for (let i = 0; i < swarmList.length; i++) {
      const idx = i;
      const url = "../" + swarmList[i];
      tasks.push(() => loadImage(url).then(im => { cache.swarm[idx] = im; }));
    }
    // Official Collegium PPTX photos & project renders for Acts 4-6
    const pptxMap = await fetch("../assets/pptx/pptx_manifest.json")
      .then(r => r.ok ? r.json() : {})
      .catch(() => ({}));
    for (const [k, relPath] of Object.entries(pptxMap)) {
      tasks.push(() => loadImage("../" + relPath).then(im => { cache.images[k] = im; }));
    }
    await runBatched(tasks, 16);
    ensureRingStrips();
    return manifest;
  }

  // Stage registry (multi-layer pre-comp compositing per ae-motion-edit-standards §2!)
  const stages = [];
  function registerStage(def) {
    stages.push(def);
  }

  // Render a single instant t into targetCtx
  function renderInstant(targetCtx, t) {
    sceneCtx.globalCompositeOperation = "source-over";
    sceneCtx.globalAlpha = 1;
    sceneCtx.fillStyle = "#070708"; // Opaque stage ground (seam-craft white-flash guard!)
    sceneCtx.fillRect(0, 0, W, H);
    resetShadow(sceneCtx);

    const active = stages.filter(s => t >= s.t0 && t < s.t1);
    let combinedFX = { dirBlurX: 0, dirBlurY: 0, zoomBlur: 0, chroma: 0, pixelate: 1, bloom: 0.32, grain: 0.044, vignette: 0.32, matteLift: 0.16 };
    for (const s of active) {
      sceneCtx.save();
      resetShadow(sceneCtx);
      const fx = s.draw(sceneCtx, t) || {};
      sceneCtx.restore();
      if (fx.dirBlurX) combinedFX.dirBlurX += fx.dirBlurX;
      if (fx.dirBlurY) combinedFX.dirBlurY += fx.dirBlurY;
      if (fx.zoomBlur) combinedFX.zoomBlur += fx.zoomBlur;
      if (fx.chroma)   combinedFX.chroma = Math.max(combinedFX.chroma, fx.chroma);
      if (fx.pixelate) combinedFX.pixelate = Math.max(combinedFX.pixelate, fx.pixelate);
      if (fx.bloom !== undefined)     combinedFX.bloom = fx.bloom;
      if (fx.grain !== undefined)     combinedFX.grain = fx.grain;
      if (fx.vignette !== undefined)  combinedFX.vignette = fx.vignette;
      if (fx.matteLift !== undefined) combinedFX.matteLift = fx.matteLift;
    }

    applyPostFX(targetCtx, t, combinedFX);
  }

  // Main display canvas + 3-subframe 260-degree AE Shutter Motion Blur accumulator!
  let mainCanvas = null;
  let mainCtx = null;

  function initDisplay(canvasEl) {
    mainCanvas = canvasEl;
    mainCanvas.width = W;
    mainCanvas.height = H;
    mainCtx = mainCanvas.getContext("2d", { alpha: false });
  }

  const subTemp = document.createElement("canvas");
  subTemp.width = W; subTemp.height = H;
  const subTempCtx = subTemp.getContext("2d", { alpha: false });

  function seek(t, subframes = 1) {
    if (!mainCtx) return;
    if (subframes <= 1) {
      renderInstant(mainCtx, t);
      return;
    }
    // 3-subframe 260-degree shutter window (SHUTTER = 0.72 / 60s = 0.012s)
    const dt = (0.72 / 60.0) / (subframes - 1);
    const half = (0.72 / 60.0) * 0.5;
    // Exact weighted average in accumCtx using incremental alpha (1/1, 1/2, 1/3...)
    for (let i = 0; i < subframes; i++) {
      const st = Math.max(0, t - half + i * dt);
      renderInstant(subTempCtx, st);
      if (i === 0) {
        accumCtx.globalAlpha = 1.0;
        accumCtx.drawImage(subTemp, 0, 0);
      } else {
        accumCtx.globalAlpha = 1.0 / (i + 1);
        accumCtx.drawImage(subTemp, 0, 0);
      }
    }
    accumCtx.globalAlpha = 1.0;
    mainCtx.drawImage(accumCanvas, 0, 0);
  }

  return {
    W, H, FOCAL, BPM, BEAT, BAR, PHASE, T,
    beatT, barT, beatPulse, barPulse,
    mulberry32, hash1, clamp, clamp01, lerp, invLerp, logLerp,
    bezier, aeBell, aeBellFast, aeBellSoft, smoothstep, bellSin,
    pow2In, pow2Out, pow3In, pow3Out, pow4In, pow4Out, expoOut, backOut, nudgeCurve,
    zFactor, camFloat, applyLayer3D, project3D, resetShadow, roundRectPath, drawCover, drawWipeText,
    drawDust3D, ruPlural, getAudio, drawRotatingSHKIRing, drawHalftoneStar3D, drawHalftoneMedal3D, drawHalftoneTrophy3D, drawHalftoneCrystal3D, drawHalftoneTorus3D, drawPixelAuraZones, drawAudioVisualizer,
    cache, loadAllAssets, registerStage, initDisplay, seek,
  };
})();
