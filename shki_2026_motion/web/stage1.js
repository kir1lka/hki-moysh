/* ============================================================================
 * ACT 1 (0.000s – 13.9121s | Bars 0–8 | Acapella Intro) — MASTER v3
 *   1A (0.00–3.55s):  Loop-matched dark fade-in + Real Track Equalizer +
 *                     Halftone 3D Stars + True 3D Spinning SHKI Ring with moving
 *                     letters wrapping around "ШКОЛА КРЕАТИВНЫХ ИНДУСТРИЙ"
 *   1B (3.55–7.01s):  PIN 1 — Track-reactive ASCII/Wave backdrop + 6 words
 *                     scattered organically inside safe margins (ZERO dots!)
 *   1C (7.01–10.46s): 2.5D Real SHKI Kids & Spaces + live audio equalizer/stars
 *   1D (10.46–13.91s): Clean Giant "ИТОГИ ГОДА 2026" (NO stats pill!) + radial EQ
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T, BAR, BEAT, barT,
    clamp, clamp01, lerp, invLerp, logLerp,
    aeBellSoft, smoothstep,
    pow2In, pow2Out, pow3In, pow4In, pow4Out, expoOut,
    applyLayer3D, camFloat, resetShadow, roundRectPath, drawCover, drawDust3D,
    getAudio, drawRotatingSHKIRing, drawHalftoneStar3D, drawPixelAuraZones,
    hash1, cache
  } = E;

  const B0 = T.BAR0;          // 0.0992s
  const B2 = barT(2);         // 3.5524s
  const B4 = barT(4);         // 7.0057s
  const B6 = barT(6);         // 10.4589s
  const B8 = T.ACT2;          // 13.9121s

  const SIL_COLS = 96;
  const SIL_ROWS = 54;
  const MONDRIAN = ["#E62020", "#F5D000", "#1048D8", "#169C48", "#FFFFFF", "#121216"];

  function creatorSDF(nx, ny) {
    const hx = nx / 0.145;
    const hy = (ny + 0.34) / 0.205;
    const dHead = (Math.hypot(hx, hy) - 1.0) * 0.15;
    const vx = Math.max(0, Math.abs(nx - 0.015) - 0.175);
    const vy = Math.max(0, Math.abs(ny + 0.36) - 0.052);
    const dVisor = Math.hypot(vx, vy) - 0.014;
    const nx1 = Math.max(0, Math.abs(nx) - 0.058);
    const ny1 = Math.max(0, Math.abs(ny + 0.10) - 0.072);
    const dNeck = Math.hypot(nx1, ny1) - 0.012;
    const widthAtY = lerp(0.28, 0.22, clamp01((ny + 0.02) / 0.92));
    const tx = Math.max(0, Math.abs(nx) - widthAtY);
    const ty = Math.max(0, Math.abs(ny - 0.44) - 0.45);
    const dTorso = Math.hypot(tx, ty) - 0.042;
    return Math.min(dHead, dVisor, dNeck, dTorso);
  }

  const pin1Grid = [];
  for (let r = 0; r < SIL_ROWS; r++) {
    for (let c = 0; c < SIL_COLS; c++) {
      const nx = ((c + 0.5) / SIL_COLS - 0.5) * (W / H) * 2.0;
      const ny = ((r + 0.5) / SIL_ROWS - 0.5) * 2.0;
      const d = creatorSDF(nx, ny);
      const eps = 0.014;
      const gx = creatorSDF(nx + eps, ny) - creatorSDF(nx - eps, ny);
      const gy = creatorSDF(nx, ny + eps) - creatorSDF(nx, ny - eps);
      const ang = Math.atan2(gy, gx) + Math.PI / 2;
      let deg = ((ang * 180 / Math.PI) % 180 + 180) % 180;
      let glyph = "-";
      if (deg >= 22.5 && deg < 67.5) glyph = "\\";
      else if (deg >= 67.5 && deg < 112.5) glyph = "|";
      else if (deg >= 112.5 && deg < 157.5) glyph = "/";
      pin1Grid.push({ c, r, nx, ny, d, glyph, seed: c * 131 + r * 37 });
    }
  }

  // Helper: subtle kinetic dark dot-grid + sweeping optical hairlines (no boring static zooming photo!)
  function drawKineticGridBg(ctx, cam, t, aud, alpha = 1.0) {
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, -240);
    const cell = 54;
    const cols = 42, rows = 26;
    const driftX = (t * 24) % cell;
    const driftY = (t * 14) % cell;
    const step10 = Math.floor(t * 10);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = (c - cols / 2 + 0.5) * cell + driftX;
        const py = (r - rows / 2 + 0.5) * cell + driftY;
        const dNorm = Math.hypot(px / 860, py / 500);
        if (dNorm > 1.30) continue;
        const bIdx = Math.min(23, Math.floor(clamp01(dNorm) * 22));
        const bandVal = aud.bands[bIdx];
        const baseA = (0.06 + 0.16 * bandVal) * clamp01(1.30 - dNorm) * alpha;
        ctx.fillStyle = `rgba(220,235,255,${baseA})`;
        const ds = 2.0 + bandVal * 2.8;
        ctx.fillRect(px - ds / 2, py - ds / 2, ds, ds);

        // Occasional crisp chromatic Bayer pixel spark reactive to track highs
        const h = hash1(c * 83 + r * 41 + step10 * 13.7);
        if (dNorm > 0.38 && h > (0.976 - aud.high * 0.016)) {
          const colsArr = ["#FF4E8C", "#5CE1E6", "#F5D000", "#1048D8", "#FFFFFF"];
          ctx.fillStyle = colsArr[Math.floor(hash1(h * 119.3) * colsArr.length)];
          ctx.globalAlpha = (0.38 + 0.45 * aud.rms) * clamp01(1.26 - dNorm) * alpha;
          const sz = 12 + bandVal * 10;
          ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
          ctx.globalAlpha = 1;
        }
      }
    }

    // Subtle concentric optical guide rings breathing to bass
    const br = 1 + aud.bass * 0.05;
    ctx.strokeStyle = `rgba(255,255,255,${0.08 * alpha})`;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([6, 16]);
    ctx.beginPath();
    ctx.arc(0, 0, 420 * br, t * 0.15, t * 0.15 + Math.PI * 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 620 * br, -t * 0.11, -t * 0.11 + Math.PI * 1.45);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // =========================================================================
  // 1A: 0.000s – 3.552s — Seamless Loop Intro + Audio EQ + Halftone Stars +
  //                       True 3D Rotating Cylindrical SHKI Ring!
  // =========================================================================
  function draw1A(ctx, t) {
    const aud = getAudio(t);
    const uAll = invLerp(0.0, B2, t);
    // Smooth dark + pixelization emergence from darkness for seamless loop with Act 6B-2!
    const loopFadeIn = smoothstep(invLerp(0.0, 0.64, t));
    const inPix = 1 + 42 * pow2In(clamp01(1 - t / 0.68));
    const uExit = invLerp(B2 - 0.36, B2, t);
    const exitScale = 1 + 0.22 * pow3In(uExit);
    const exitAlpha = 1 - 0.78 * smoothstep(uExit);
    const exitPix = 1 + 36 * pow2In(uExit);

    const fl = camFloat(t, 1.05);
    const cam = {
      x: lerp(-24, 28, aeBellSoft(uAll)) + fl.dx,
      y: lerp(16, -16, aeBellSoft(uAll)) + fl.dy,
      zoom: logLerp(0.96, 1.04, aeBellSoft(uAll)) * fl.dZoom * exitScale,
      roll: lerp(-0.012, 0.010, aeBellSoft(uAll)) + fl.dRoll,
    };

    ctx.fillStyle = "#070708";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = loopFadeIn * exitAlpha;

    // 1. DARKER Monochrome Pixelated Bayer SHKI amphitheater backdrop (steady parallax!)
    const bgDith = cache.dithers["shki_hall_vr"];
    if (bgDith) {
      ctx.save();
      applyLayer3D(ctx, { x: cam.x * 0.5, y: cam.y * 0.5, zoom: 1.0, roll: cam.roll * 0.5 }, 0, 0, -280);
      ctx.globalAlpha = lerp(0.18, 0.28, smoothstep(invLerp(0.0, 1.0, t)));
      ctx.filter = "grayscale(90%) contrast(120%) brightness(82%)";
      drawCover(ctx, bgDith, -1240, -720, 2480, 1440, 1.04, 0, 0);
      ctx.filter = "none";
      const vg = ctx.createRadialGradient(0, 0, 160, 0, 0, 1220);
      vg.addColorStop(0, "rgba(5,5,7,0.48)");
      vg.addColorStop(0.55, "rgba(5,5,7,0.68)");
      vg.addColorStop(1, "rgba(5,5,7,0.96)");
      ctx.fillStyle = vg;
      ctx.fillRect(-1240, -720, 2480, 1440);
      ctx.restore();
    }

    // 2. Soft Wide Prismatic Lens Wash gently breathing to track energy
    const uPrism = invLerp(0.02, 1.35, t);
    const pScale = logLerp(0.75, 1.38, aeBellSoft(uPrism)) * (1 + aud.bass * 0.08);
    ctx.save();
    applyLayer3D(ctx, cam, 0, -20, -240);
    ctx.rotate(lerp(-0.34, -0.14, aeBellSoft(uAll)));
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = smoothstep(uPrism) * (0.30 + 0.14 * aud.rms);
    ctx.drawImage(cache.prismWarm, -620 * pScale, -520 * pScale, 1240 * pScale, 920 * pScale);
    ctx.globalAlpha = smoothstep(uPrism) * (0.28 + 0.14 * aud.mid);
    ctx.drawImage(cache.prismCool, -640 * pScale, -280 * pScale, 1280 * pScale, 920 * pScale);
    ctx.restore();

    // 3. Organic Pink/Magenta & Cobalt-Cyan Pixelized Aura Zones (ZERO equalizer!)
    drawPixelAuraZones(ctx, cam, t, {
      alpha: 0.78 * smoothstep(uPrism),
      cell: 18,
      worldZ: -170,
    });

    // 4. Pinterest-inspired 3D Tumbling Halftone Dithered 4-Point Stars!
    const starIn = smoothstep(invLerp(0.18, 0.95, t));
    if (starIn > 0.01) {
      drawHalftoneStar3D(ctx, 255, 248, 122, t, {
        seed: 1.4, rxSpeed: 0.65, rySpeed: 1.05, rzSpeed: 0.28,
        alpha: 0.88 * starIn, dotStep: 5, audioBoost: aud.bass,
      });
      drawHalftoneStar3D(ctx, W - 260, H - 270, 108, t, {
        seed: 4.7, rxSpeed: -0.58, rySpeed: 0.96, rzSpeed: -0.34,
        alpha: 0.84 * starIn, dotStep: 5, audioBoost: aud.mid,
      });
      drawHalftoneStar3D(ctx, W - 295, 235, 58, t, {
        seed: 9.1, rxSpeed: 0.92, rySpeed: -1.25, rzSpeed: 0.45,
        alpha: 0.65 * starIn, dotStep: 4, audioBoost: aud.high,
      });
    }

    // 5. Official 3D SHKI Ring Logo (restored official asset with smooth gentle rotation & bass breath!)
    const uRing = invLerp(0.10, 1.35, t);
    if (cache.logos.ring_solid_light && uRing > 0) {
      ctx.save();
      applyLayer3D(ctx, cam, 0, -34, 48);
      const rScale = logLerp(1.10, 0.48, expoOut(uRing)) * (1 + aud.bass * 0.025);
      ctx.rotate(lerp(-0.14, 0.04, aeBellSoft(uAll)));
      ctx.globalAlpha = smoothstep(clamp01(uRing * 1.8)) * 0.24;
      const rw = 2350 * rScale;
      const rh = 1285 * rScale;
      ctx.drawImage(cache.logos.ring_solid_light, -rw / 2, -rh / 2, rw, rh);
      ctx.restore();
    }

    // 6. Editorial Waterfall Headline ("ШКОЛА КРЕАТИВНЫХ ИНДУСТРИЙ")
    const lines = [
      { text: "ШКОЛА",       t0: B0 + 0.04, dur: 0.24, yOff: 76, y: -146, font: '800 124px "Golos Text", "Bahnschrift", sans-serif', color: "#F5F2EC" },
      { text: "КРЕАТИВНЫХ",  t0: B0 + 0.40, dur: 0.22, yOff: 60, y: -22,  font: 'italic 400 120px "Times New Roman", "Georgia", serif', color: "#FFFFFF" },
      { text: "ИНДУСТРИЙ",   t0: B0 + 0.82, dur: 0.22, yOff: 56, y: 102,  font: '800 124px "Golos Text", "Bahnschrift", sans-serif', color: "#F5F2EC" },
    ];

    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, 28);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const ln of lines) {
      if (t < ln.t0) continue;
      const u = clamp01((t - ln.t0) / ln.dur);
      const dy = ln.yOff * (1 - pow4Out(u));
      ctx.save();
      ctx.beginPath();
      ctx.rect(-920, ln.y - 82, 1840, 164);
      ctx.clip();
      ctx.shadowColor = "rgba(0,0,0,0.72)";
      ctx.shadowBlur = 28;
      ctx.font = ln.font;
      ctx.fillStyle = ln.color;
      ctx.fillText(ln.text, 0, ln.y + dy);
      resetShadow(ctx);
      ctx.restore();
    }

    // Editorial eyebrow lockup ABOVE "ШКОЛА" — clean cinema title balance, never clashes with ring bottom!
    const uSub = invLerp(barT(1) - 0.55, barT(1) + 0.05, t);
    if (uSub > 0) {
      const eSub = expoOut(uSub);
      const eyY = -236 + 14 * (1 - eSub);
      ctx.save();
      ctx.globalAlpha = smoothstep(uSub);
      ctx.font = '700 27px "Golos Text", sans-serif';
      const label = "Г О Р О Д   С Т Р О И Т Е Л Ь";
      const tw = ctx.measureText(label).width;
      const ruleLen = 52 * eSub;
      ctx.strokeStyle = "rgba(92, 225, 230, 0.85)";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-tw / 2 - 24 - ruleLen, eyY);
      ctx.lineTo(-tw / 2 - 24, eyY);
      ctx.moveTo(tw / 2 + 24, eyY);
      ctx.lineTo(tw / 2 + 24 + ruleLen, eyY);
      ctx.stroke();

      ctx.shadowColor = "rgba(0,0,0,0.85)";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(label, 0, eyY);
      resetShadow(ctx);
      ctx.restore();
    }
    ctx.restore();

    drawDust3D(ctx, cam, t, "245,240,232", 0.75);
    ctx.restore();

    return {
      zoomBlur: (t < 0.55 ? -0.035 * (1 - t / 0.55) : 0) + (uExit > 0 ? 0.055 * pow3In(uExit) : 0),
      chroma: (t < 0.55 ? 3.2 * (1 - t / 0.55) : 0) + (uExit > 0 ? 5.0 * pow3In(uExit) : (0.35 + aud.bass * 0.8)),
      pixelate: Math.max(inPix, exitPix),
      bloom: 0.34,
      vignette: 0.34,
    };
  }

  // =========================================================================
  // 1B: 3.552s – 7.006s — PIN 1: Organic Scattered Words (Safe Margins, ZERO dots!)
  //                       + Track-Reactive Wave/EQ & Halftone Stars!
  // =========================================================================
  function draw1B(ctx, t) {
    const aud = getAudio(t);
    const uAll = invLerp(B2, B4, t);
    const uIn = invLerp(B2, B2 + 0.42, t);
    const inScale = lerp(0.86, 1.0, expoOut(uIn));
    const inAlpha = lerp(0.25, 1.0, expoOut(uIn));
    const inPix = 1 + 36 * pow2In(1 - uIn);

    const uExit = invLerp(B4 - 0.36, B4, t);
    const exitX = -220 * pow4In(uExit);
    const exitFade = 1 - smoothstep(invLerp(B4 - 0.34, B4, t));
    const exitPix = 1 + 38 * pow2In(uExit);

    const fl = camFloat(t, 0.95);
    const cam = {
      x: lerp(-22, 26, aeBellSoft(uAll)) + fl.dx,
      y: lerp(14, -16, aeBellSoft(uAll)) + fl.dy,
      zoom: logLerp(0.97, 1.04, aeBellSoft(uAll)) * fl.dZoom * inScale,
      roll: lerp(0.010, -0.009, aeBellSoft(uAll)) + fl.dRoll,
    };

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha * exitFade;
    ctx.translate(exitX, 0);

    // Wide ultra-soft subtle ambient wash reactive to track
    ctx.save();
    const rg = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 1140);
    rg.addColorStop(0, `rgba(16, 72, 216, ${0.14 + aud.bass * 0.14})`);
    rg.addColorStop(0.55, `rgba(145, 22, 95, ${0.05 + aud.mid * 0.08})`);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Subtle Pinterest halftone 3D sparkles in far corners (NO wave line, NO bottom equalizer in 1B!)
    drawHalftoneStar3D(ctx, 130, 165, 62, t, {
      seed: 2.3, alpha: 0.65, dotStep: 4, audioBoost: aud.mid,
    });
    drawHalftoneStar3D(ctx, W - 135, H - 175, 68, t, {
      seed: 6.1, alpha: 0.65, dotStep: 4, audioBoost: aud.bass,
    });

    const cellW = W / SIL_COLS;
    const cellH = H / SIL_ROWS;
    const step12 = Math.floor(t * 12);
    const waveSpeed = 0.34 + aud.rms * 0.10;
    const revealRad = lerp(0.15, 2.2, expoOut(invLerp(B2, B2 + 0.85, t)));

    ctx.save();
    applyLayer3D(ctx, cam, 0, 24, 0);
    ctx.font = '700 18px "JetBrains Mono", "Cascadia Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i < pin1Grid.length; i++) {
      const p = pin1Grid[i];
      const px = (p.c + 0.5) * cellW - W / 2;
      const py = (p.r + 0.5) * cellH - H / 2;

      if (p.d <= 0.012) {
        const flick = Math.floor(hash1(p.seed + step12 * 19.3) * 6);
        ctx.fillStyle = MONDRIAN[flick];
        ctx.fillRect(px - cellW * 0.43, py - cellH * 0.43, cellW * 0.86, cellH * 0.86);
      } else if (p.d < revealRad) {
        const band = ((p.d - (t - B2) * waveSpeed) % 0.135 + 0.135) % 0.135;
        if (band < (0.044 + aud.bass * 0.016)) {
          const fadeDist = clamp01(1.0 - p.d / 1.55);
          const accent = hash1(p.seed + Math.floor(t * 6) * 7.1);
          if (accent > 0.94)      ctx.fillStyle = `rgba(245, 208, 0, ${0.95 * fadeDist})`;
          else if (accent > 0.89) ctx.fillStyle = `rgba(255, 78, 140, ${0.95 * fadeDist})`;
          else                    ctx.fillStyle = `rgba(225, 244, 255, ${(0.72 + 0.24 * aud.rms) * fadeDist})`;
          ctx.fillText(p.glyph, px, py);
        }
      }
    }
    ctx.restore();

    const pxWordCanvas = draw1B._pxCanvas || (draw1B._pxCanvas = (() => {
      const c = document.createElement("canvas");
      c.width = 640; c.height = 120;
      return c;
    })());
    const pxWordCtx = pxWordCanvas.getContext("2d");
    const pxTinyCanvas = draw1B._pxTiny || (draw1B._pxTiny = (() => {
      const c = document.createElement("canvas");
      c.width = 640; c.height = 120;
      return c;
    })());
    const pxTinyCtx = pxTinyCanvas.getContext("2d");

    // 6 WORDS organically scattered inside SAFE margins (never touching edges, non-uniform order, ZERO dots!)
    const words = [
      { text: "ТВОРЧЕСТВО",  x: -690, y: -260, align: "left",  dir: -1, size: 50, t0: B2 + 0.18, dur: 0.62, accent: "#F5D000", arcY: -36 },
      { text: "ПРОЕКТЫ",     x:  620, y:   42, align: "right", dir:  1, size: 54, t0: B2 + 0.44, dur: 0.56, accent: "#169C48", arcY:  28 },
      { text: "ИДЕИ",        x: -545, y:  230, align: "left",  dir: -1, size: 58, t0: B2 + 0.78, dur: 0.52, accent: "#5CE1E6", arcY:  42 },
      { text: "ВОЗМОЖНОСТИ", x:  725, y: -215, align: "right", dir:  1, size: 46, t0: B2 + 1.06, dur: 0.66, accent: "#FF4E8C", arcY: -26 },
      { text: "ТЕХНОЛОГИИ",  x: -725, y:  -22, align: "left",  dir: -1, size: 48, t0: B2 + 1.48, dur: 0.60, accent: "#5CE1E6", arcY: -18 },
      { text: "ПОБЕДЫ",      x:  690, y:  255, align: "right", dir:  1, size: 56, t0: B2 + 1.78, dur: 0.54, accent: "#F5D000", arcY:  34 },
    ];
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, 20);
    for (let wi = 0; wi < words.length; wi++) {
      const w = words[wi];
      if (t < w.t0) continue;
      const dtW = t - w.t0;
      const uFly = clamp01(dtW / w.dur);
      const flyEase = expoOut(uFly);
      const uRes = clamp01(dtW / (w.dur + 0.14));
      const resEase = smoothstep(uRes);

      const fontStr = `800 ${w.size}px "Golos Text", "Bahnschrift", sans-serif`;
      ctx.font = fontStr;
      const tw = ctx.measureText(w.text).width;

      const finalLeftX = w.align === "left" ? w.x : (w.x - tw);
      const startLeftX = w.dir < 0 ? (-tw * 0.55 - 20) : (-tw * 0.45 + 20);
      const curLeftX = lerp(startLeftX, finalLeftX, flyEase);
      // Slight organic curved arc during flight + subtle audio float
      const curY = w.y + Math.sin(uFly * Math.PI) * w.arcY + Math.sin(t * 2.2 + wi * 1.9) * 3.5;

      // Chromatic pixel stream connecting silhouette body to emerging word
      if (dtW < 0.88) {
        const trailFade = 1 - smoothstep(invLerp(0.34, 0.88, dtW));
        for (let k = 0; k < 16; k++) {
          const kf = k / 16;
          const tx = lerp(w.dir * 78, curLeftX + tw * 0.5, kf) + (hash1(k * 31 + wi * 7 + step12) - 0.5) * 26;
          const ty = curY + (hash1(k * 53 + wi * 13 + step12) - 0.5) * 40 * (1 - resEase * 0.55);
          const sz = lerp(15, 5, kf) * (1 - resEase * 0.30);
          ctx.fillStyle = MONDRIAN[Math.floor(hash1(k * 19 + step12 * 5 + wi) * 5)];
          ctx.globalAlpha = trailFade * (0.85 - kf * 0.42);
          ctx.fillRect(tx - sz / 2, ty - sz / 2, sz, sz);
        }
        ctx.globalAlpha = 1;
      }

      const backA = smoothstep(invLerp(0.35, 0.80, uRes));
      if (backA > 0.01) {
        ctx.fillStyle = `rgba(0,0,0,${0.76 * backA})`;
        roundRectPath(ctx, curLeftX - 18, curY - 36, tw + 36, 72, 8);
        ctx.fill();
      }

      if (uRes < 0.99) {
        const blockSz = Math.max(1, Math.round(lerp(18, 1, pow2Out(uRes))));
        const cw = Math.min(620, Math.ceil(tw + 40));
        const ch = 104;
        const sw = Math.max(8, Math.round(cw / blockSz));
        const sh = Math.max(4, Math.round(ch / blockSz));

        pxWordCtx.clearRect(0, 0, cw, ch);
        pxWordCtx.font = fontStr;
        pxWordCtx.textAlign = "left";
        pxWordCtx.textBaseline = "middle";
        pxWordCtx.fillStyle = uRes < 0.42 ? w.accent : "#FFFFFF";
        pxWordCtx.fillText(w.text, 20, ch / 2);

        pxTinyCtx.clearRect(0, 0, sw, sh);
        pxTinyCtx.imageSmoothingEnabled = true;
        pxTinyCtx.drawImage(pxWordCanvas, 0, 0, cw, ch, 0, 0, sw, sh);

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pxTinyCanvas, 0, 0, sw, sh, curLeftX - 20, curY - ch / 2, cw, ch);
        const nSp = Math.round(12 * (1 - uRes));
        for (let s = 0; s < nSp; s++) {
          const sx = curLeftX + hash1(s * 41 + step12 * 3 + wi) * tw;
          const sy = curY + (hash1(s * 71 + step12 * 9 + wi) - 0.5) * 40;
          ctx.fillStyle = MONDRIAN[Math.floor(hash1(s * 17 + step12) * 5)];
          ctx.fillRect(sx, sy, Math.max(6, blockSz * 0.90), Math.max(6, blockSz * 0.90));
        }
        ctx.restore();
      } else {
        // Pure crisp typography — ZERO dots/squares before or after the word!
        ctx.save();
        ctx.font = fontStr;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(w.text, curLeftX, curY);
        ctx.restore();
      }
    }
    ctx.restore();

    ctx.restore();

    return {
      zoomBlur: uIn < 1 ? 0.045 * (1 - expoOut(uIn)) : 0,
      dirBlurX: uExit > 0 ? -32 * pow4In(uExit) : 0,
      chroma: (uIn < 1 ? 3.5 * (1 - expoOut(uIn)) : 0) + (uExit > 0 ? 4.5 * pow4In(uExit) : 0.4),
      pixelate: Math.max(inPix, exitPix),
      bloom: 0.26,
      vignette: 0.34,
    };
  }

  // =========================================================================
  // 1C: 7.006s – 10.459s — 2.5D Real SHKI Kids & Spaces + Live Track EQ & Stars
  // =========================================================================
  function draw1C(ctx, t) {
    const aud = getAudio(t);
    const uAll = invLerp(B4, B6, t);
    const uIn = invLerp(B4, B4 + 0.40, t);
    const inX = 220 * (1 - pow4Out(uIn));
    const inAlpha = lerp(0.30, 1.0, pow4Out(uIn));
    const inPix = 1 + 38 * pow2In(1 - uIn);

    const uExit = invLerp(B6 - 0.36, B6, t);
    const exitScale = lerp(1.0, 0.84, pow3In(uExit));
    const exitAlpha = 1 - 0.78 * smoothstep(uExit);
    const exitPix = 1 + 36 * pow2In(uExit);

    const fl = camFloat(t, 1.15);
    const cam = {
      x: lerp(-72, 76, aeBellSoft(uAll)) + fl.dx,
      y: lerp(-18, 22, aeBellSoft(uAll)) + fl.dy,
      zoom: logLerp(0.97, 1.07, aeBellSoft(uAll)) * fl.dZoom * exitScale,
      roll: lerp(-0.014, 0.012, aeBellSoft(uAll)) + fl.dRoll,
    };

    ctx.fillStyle = "#08080A";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha * exitAlpha;
    ctx.translate(inX, 0);

    // Dark pixelated Bayer texture + glowing Pink/Magenta & Cobalt Pixelized Zones behind 2.5D cards (ZERO equalizer!)
    const bg1C = cache.dithers["shki_hall_vr"];
    if (bg1C) {
      ctx.save();
      applyLayer3D(ctx, { x: cam.x * 0.4, y: cam.y * 0.4, zoom: 1.0, roll: cam.roll * 0.4 }, 0, 0, -300);
      ctx.globalAlpha = 0.20;
      ctx.filter = "grayscale(90%) contrast(120%) brightness(80%)";
      drawCover(ctx, bg1C, -1240, -720, 2480, 1440, 1.05, 0, 0);
      ctx.filter = "none";
      const vg1c = ctx.createRadialGradient(0, 0, 180, 0, 0, 1220);
      vg1c.addColorStop(0, "rgba(6,6,8,0.45)");
      vg1c.addColorStop(0.65, "rgba(6,6,8,0.72)");
      vg1c.addColorStop(1, "rgba(6,6,8,0.96)");
      ctx.fillStyle = vg1c;
      ctx.fillRect(-1240, -720, 2480, 1440);
      ctx.restore();
    }

    drawPixelAuraZones(ctx, cam, t, {
      alpha: 0.82,
      cell: 18,
      worldZ: -190,
      zones: [
        { x: -660, y: -240, r: 460, col: [242, 52, 145], spd: 0.45, ph: 0.6 },
        { x:  660, y: -210, r: 440, col: [40, 125, 255], spd: 0.38, ph: 2.4 },
        { x: -580, y:  270, r: 420, col: [72, 222, 238], spd: 0.42, ph: 4.1 },
        { x:  620, y:  260, r: 450, col: [220, 38, 132], spd: 0.35, ph: 5.5 },
      ],
    });

    // Halftone 3D tumbling stars flanking the 2.5D card stage
    drawHalftoneStar3D(ctx, 170, 185, 92, t, {
      seed: 3.1, alpha: 0.82, dotStep: 5, audioBoost: aud.bass,
    });
    drawHalftoneStar3D(ctx, W - 165, 200, 82, t, {
      seed: 7.4, alpha: 0.78, dotStep: 5, audioBoost: aud.mid,
    });

    // Real action photos of SHKI kids creating (ZERO empty studios, ZERO slashes!)
    const cards = [
      { key: "studio_anim",     x: -510, y: -42, z: -80,  w: 690, h: 450, tag: "Анимация и 3D",     t0: B4 + 0.00 },
      { key: "studio_vr",       x: 20,   y: -26, z: 32,   w: 750, h: 495, tag: "VR и AR проекты",   t0: B4 + 0.14 },
      { key: "studio_sound",    x: 560,  y: 42,  z: 90,   w: 620, h: 415, tag: "Звукозапись",       t0: B4 + 0.28 },
    ];

    for (const c of cards) {
      if (t < c.t0) continue;
      const u = clamp01((t - c.t0) / 0.42);
      const slideX = 160 * (1 - pow4Out(u));
      const a = clamp01(lerp(0.35, 1.0, pow4Out(u)));

      ctx.save();
      applyLayer3D(ctx, cam, c.x + slideX, c.y, c.z);
      ctx.globalAlpha = a;

      ctx.shadowColor = "rgba(0,0,0,0.72)";
      ctx.shadowBlur = 44;
      ctx.shadowOffsetY = 22;
      ctx.fillStyle = "#111114";
      roundRectPath(ctx, -c.w / 2, -c.h / 2, c.w, c.h, 12);
      ctx.fill();
      resetShadow(ctx);

      ctx.save();
      roundRectPath(ctx, -c.w / 2, -c.h / 2, c.w, c.h, 12);
      ctx.clip();
      const img = cache.images[c.key];
      if (img) drawCover(ctx, img, -c.w / 2, -c.h / 2, c.w, c.h, lerp(1.05, 1.13, uAll), 0, 0);
      const cg = ctx.createLinearGradient(0, c.h * 0.15, 0, c.h / 2);
      cg.addColorStop(0, "rgba(0,0,0,0)");
      cg.addColorStop(1, "rgba(0,0,0,0.78)");
      ctx.fillStyle = cg;
      ctx.fillRect(-c.w / 2, c.h * 0.15, c.w, c.h * 0.35);
      ctx.restore();

      ctx.strokeStyle = `rgba(255,255,255,${0.24 + aud.rms * 0.18})`;
      ctx.lineWidth = 1.4;
      roundRectPath(ctx, -c.w / 2, -c.h / 2, c.w, c.h, 12);
      ctx.stroke();

      ctx.font = '700 20px "Golos Text", sans-serif';
      ctx.fillStyle = "#F5F2EC";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(c.tag, -c.w / 2 + 22, c.h / 2 - 16);
      ctx.restore();
    }

    // Bottom Kinetic Waterfall Word Cut
    const C_SWAP = barT(5);
    const beat1 = [
      { text: "ЗДЕСЬ",   font: '800 72px "Golos Text", sans-serif', color: "#FFFFFF" },
      { text: "ИДЕИ",    font: 'italic 400 78px "Times New Roman", serif', color: "#F5F2EC" },
      { text: "РОЖДАЮТ", font: '800 72px "Golos Text", sans-serif', color: "#FFFFFF" },
    ];
    const beat2 = [
      { text: "РЕАЛЬНЫЕ", font: '800 72px "Golos Text", sans-serif', color: "#FFFFFF" },
      { text: "ПРОЕКТЫ",  font: 'italic 400 78px "Times New Roman", serif', color: "#F5F2EC" },
      { text: "2026",     font: '800 72px "Golos Text", sans-serif', color: "#5CE1E6" },
    ];

    const fg = ctx.createLinearGradient(0, H - 280, 0, H);
    fg.addColorStop(0, "rgba(7,7,8,0)");
    fg.addColorStop(0.50, "rgba(7,7,8,0.88)");
    fg.addColorStop(1, "rgba(7,7,8,0.98)");
    ctx.fillStyle = fg;
    ctx.fillRect(0, H - 280, W, 280);

    function drawMeasuredWordRow(words, isBeat1) {
      const gap = 30;
      const widths = words.map(w => { ctx.font = w.font; return ctx.measureText(w.text).width; });
      const totalW = widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
      let curX = W / 2 - totalW / 2;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      for (let i = 0; i < words.length; i++) {
        const w = words[i];
        let wx = curX;
        curX += widths[i] + gap;
        let wa = 1;
        if (isBeat1) {
          if (t >= C_SWAP) continue;
          const ei = invLerp(B4 + 0.05 + i * 0.05, B4 + 0.36 + i * 0.05, t);
          if (ei <= 0) continue;
          wx += 160 * (1 - pow4Out(ei));
          wa = lerp(0.35, 1.0, pow4Out(ei));
          const exS = C_SWAP - 0.34 + i * 0.024;
          if (t > exS) {
            const eu = clamp01((t - exS) / 0.34);
            wx -= 210 * pow4In(eu);
            wa *= (1 - smoothstep(eu));
          }
        } else {
          if (t < C_SWAP) continue;
          const off = i * 0.048 * Math.pow(0.84, i);
          const eu = invLerp(C_SWAP + off, C_SWAP + off + 0.34, t);
          if (eu <= 0) continue;
          wx += 210 * (1 - pow4Out(eu));
          wa = lerp(0.35, 1.0, pow4Out(eu));
        }
        ctx.save();
        ctx.globalAlpha = clamp01(wa);
        ctx.font = w.font;
        ctx.fillStyle = w.color;
        ctx.fillText(w.text, wx, H - 108);
        ctx.restore();
      }
    }
    drawMeasuredWordRow(beat1, true);
    drawMeasuredWordRow(beat2, false);

    drawDust3D(ctx, cam, t, "220,235,255", 0.65);
    ctx.restore();

    return {
      dirBlurX: uIn < 1 ? -30 * (1 - pow4Out(uIn)) : 0,
      zoomBlur: uExit > 0 ? -0.042 * pow3In(uExit) : 0,
      chroma: (uIn < 1 ? 3.5 * (1 - pow4Out(uIn)) : 0) + (uExit > 0 ? 4.0 * pow3In(uExit) : 0),
      pixelate: Math.max(inPix, exitPix),
      bloom: 0.24,
      vignette: 0.38,
    };
  }

  // =========================================================================
  // 1D: 10.459s – 13.912s — Clean Giant "ИТОГИ ГОДА 2026" (NO stats pill!)
  //                         + Audio-reactive radial equalizer & halftone stars!
  // =========================================================================
  function draw1D(ctx, t) {
    const aud = getAudio(t);
    const uAll = invLerp(B6, B8, t);
    const uIn = invLerp(B6, B6 + 0.44, t);
    const inScale = lerp(1.18, 1.0, expoOut(uIn));
    const inAlpha = lerp(0.25, 1.0, expoOut(uIn));
    const inPix = 1 + 36 * pow2In(1 - uIn);

    const uExit = invLerp(B8 - 0.38, B8, t);
    const exitScale = 1 + 0.26 * pow3In(uExit);
    const exitAlpha = 1 - 0.78 * smoothstep(uExit);
    const exitPix = 1 + 38 * pow2In(uExit);

    const fl = camFloat(t, 1.05);
    const cam = {
      x: lerp(26, -24, aeBellSoft(uAll)) + fl.dx,
      y: lerp(-14, 18, aeBellSoft(uAll)) + fl.dy,
      zoom: logLerp(0.96, 1.05, aeBellSoft(uAll)) * fl.dZoom * inScale * exitScale,
      roll: lerp(0.012, -0.012, aeBellSoft(uAll)) + fl.dRoll,
    };

    ctx.fillStyle = "#070708";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha * exitAlpha;

    // Bayer-dithered action-photo contact sheet preview wall (replaced studio_photo2 -> studio_photo!)
    const step10D = Math.floor(t * 10);
    const previewKeys = ["event_open_doors", "studio_anim", "studio_design2", "studio_vr", "studio_sound", "studio_music"];
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, -280);
    for (let r = -1; r <= 1; r++) {
      for (let c = -2; c <= 2; c++) {
        const idx = Math.abs((r + 2) * 5 + (c + 3)) % previewKeys.length;
        const dim = cache.dithers[previewKeys[idx]];
        if (!dim) continue;
        const cx = c * 430, cy = r * 460;
        const dist = Math.hypot(cx / 860, cy / 520);
        ctx.save();
        ctx.globalAlpha = clamp(0.18 + 0.16 * (1 - dist * 0.4), 0.12, 0.34);
        roundRectPath(ctx, cx - 190, cy - 210, 380, 420, 14);
        ctx.clip();
        drawCover(ctx, dim, cx - 190, cy - 210, 380, 420, 1.05, 0, 0);
        ctx.restore();
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.lineWidth = 1;
        roundRectPath(ctx, cx - 190, cy - 210, 380, 420, 14);
        ctx.stroke();
      }
    }
    const vgD = ctx.createRadialGradient(0, 0, 220, 0, 0, 1180);
    vgD.addColorStop(0, "rgba(7,7,8,0.68)");
    vgD.addColorStop(0.55, "rgba(7,7,8,0.56)");
    vgD.addColorStop(1, "rgba(7,7,8,0.92)");
    ctx.fillStyle = vgD;
    ctx.fillRect(-1300, -820, 2600, 1640);

    // Subtle orbiting pixel sparks
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2 + (t - B6) * 0.18;
      const rad = 450 + (k % 3) * 56;
      const h = hash1(k * 29.7 + step10D * 7.3);
      if (h > 0.62) {
        const cols = ["#5CE1E6", "#FFFFFF", "#F5D000", "#1048D8", "#FF5E7E"];
        ctx.fillStyle = cols[Math.floor(hash1(h * 73.1) * cols.length)];
        ctx.globalAlpha = h > 0.84 ? 0.65 : 0.28;
        const sz = h > 0.86 ? 14 : 8;
        ctx.fillRect(Math.cos(a) * rad - sz / 2, Math.sin(a) * rad - sz / 2, sz, sz);
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Soft wide prismatic lens wash
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, -180);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.36 + aud.bass * 0.14;
    ctx.drawImage(cache.prismWarm, -560, -490, 1120, 980);
    ctx.globalAlpha = 0.34 + aud.mid * 0.14;
    ctx.drawImage(cache.prismCool, -580, -420, 1160, 940);
    ctx.restore();

    // Organic Pink/Magenta & Cyan Pixelized Zones + Halftone 3D Stars (ZERO equalizer!)
    drawPixelAuraZones(ctx, cam, t, {
      alpha: 0.74,
      cell: 18,
      worldZ: -160,
    });
    drawHalftoneStar3D(ctx, 320, 310, 94, t, {
      seed: 5.2, alpha: 0.84, dotStep: 5, audioBoost: aud.bass,
    });
    drawHalftoneStar3D(ctx, W - 320, H - 300, 98, t, {
      seed: 8.6, alpha: 0.84, dotStep: 5, audioBoost: aud.mid,
    });

    // Crisp optical aperture rings
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, -40);
    const rot = (t - B6) * 0.24;
    const rings = [
      { r: 305 * (1 + aud.bass * 0.04), dash: [10, 10], alpha: 0.36, dir: 1 },
      { r: 405 * (1 + aud.mid * 0.03),  dash: [3, 14],  alpha: 0.42, dir: -1 },
    ];
    for (const rg of rings) {
      ctx.save();
      ctx.rotate(rot * rg.dir);
      ctx.strokeStyle = `rgba(242,239,233,${rg.alpha})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash(rg.dash);
      ctx.beginPath();
      ctx.arc(0, 0, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // CLEAN Monumental "ИТОГИ ГОДА / 2026" — ZERO stats pill block below!
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, 35);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = 'italic 400 72px "Times New Roman", "Georgia", serif';
    ctx.fillStyle = "rgba(242,239,233,0.96)";
    ctx.fillText("ИТОГИ ГОДА", 0, -104);

    ctx.font = '800 264px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("2026", 0, 62);
    ctx.restore();

    drawDust3D(ctx, cam, t, "255,250,240", 0.75);
    ctx.restore();

    return {
      zoomBlur: (uIn < 1 ? -0.045 * (1 - expoOut(uIn)) : 0) + (uExit > 0 ? 0.065 * pow3In(uExit) : 0),
      chroma: (uIn < 1 ? 4.0 * (1 - expoOut(uIn)) : 0) + (uExit > 0 ? 5.5 * pow3In(uExit) : 0.4),
      pixelate: Math.max(inPix, exitPix),
      bloom: 0.34,
      vignette: 0.36,
    };
  }

  E.registerStage({
    name: "act1",
    t0: 0.0,
    t1: B8,
    draw(ctx, t) {
      if (t < B2) return draw1A(ctx, t);
      if (t < B4) return draw1B(ctx, t);
      if (t < B6) return draw1C(ctx, t);
      return draw1D(ctx, t);
    }
  });
})();
