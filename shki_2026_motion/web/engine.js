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
    ACT5A: PHASE + 28 * BAR,              // 48.4445s — КОЛЛАБОРАЦИИ (6 full bars = 10.36s, big & close!)
    ACT5B: PHASE + 34 * BAR,              // 58.8042s — ПРЕПОДАВАТЕЛИ (6 full bars = 10.36s, slow & huge ФИО!)
    ACT5:  PHASE + 28 * BAR,              // alias
    ACT6:  PHASE + 40 * BAR,              // 69.1639s — Choppy Groove Finale (4 slower readable beats + clean monolith)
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
  };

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
    const dirX = fx.dirBlurX || 0;
    const dirY = fx.dirBlurY || 0;
    const zoomBlur = fx.zoomBlur || 0;
    const chroma = fx.chroma || 0;
    const pixelate = fx.pixelate || 1;
    const bloomAmt = fx.bloom !== undefined ? fx.bloom : 0.32;
    const grainAmt = fx.grain !== undefined ? fx.grain : 0.044;
    const vigAmt   = fx.vignette !== undefined ? fx.vignette : 0.32;
    const matteLift = fx.matteLift !== undefined ? fx.matteLift : 0.0;

    // 1. Copy scene to workCanvas with optional optical motion blur
    workCtx.globalCompositeOperation = "source-over";
    workCtx.globalAlpha = 1;
    workCtx.imageSmoothingEnabled = true;
    workCtx.drawImage(sceneCanvas, 0, 0);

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

  // Asset loader
  function loadImage(url) {
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => { console.warn("Failed image:", url); resolve(null); };
      im.src = url;
    });
  }

  async function loadAllAssets() {
    buildProceduralCaches();
    const res = await fetch("../assets/manifest.json");
    const manifest = await res.json();
    const jobs = [];
    for (const [k, info] of Object.entries(manifest)) {
      jobs.push(loadImage("../" + info.land).then(im => { cache.images[k] = im; }));
      jobs.push(loadImage("../" + info.card).then(im => { cache.images[k + "_card"] = im; }));
      jobs.push(loadImage("../" + info.dither).then(im => { cache.dithers[k] = im; }));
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
      jobs.push(loadImage(u).then(im => { cache.logos[k] = im; }));
    }
    await Promise.all(jobs);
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
    zFactor, applyLayer3D, project3D, resetShadow, roundRectPath, drawCover, drawWipeText,
    drawDust3D, cache, loadAllAssets, registerStage, initDisplay, seek,
  };
})();
