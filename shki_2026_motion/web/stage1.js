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
    getAudio, drawRotatingSHKIRing, drawHalftoneStar3D, drawHalftoneCrystal3D, drawHalftoneTorus3D, drawPixelAuraZones,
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

    // 5. Official 3D SHKI Ring Logo — PIXELATED EMERGENCE ("появление пиксельным"!)
    const uRing = invLerp(0.08, 1.55, t);
    if (cache.logos.ring_solid_light && uRing > 0) {
      ctx.save();
      applyLayer3D(ctx, cam, 0, -34, 48);
      const rScale = logLerp(1.10, 0.48, expoOut(clamp01(uRing))) * (1 + aud.bass * 0.025);
      ctx.rotate(lerp(-0.14, 0.04, aeBellSoft(uAll)));
      ctx.globalAlpha = smoothstep(clamp01(uRing * 1.9)) * 0.36;
      const rw = 2350 * rScale;
      const rh = 1285 * rScale;

      // Pixelized mosaic materialization: chunky 34px blocks dissolve smoothly to 1px crisp ring!
      const blockSz = Math.max(1, Math.round(lerp(34, 1, pow2Out(clamp01(uRing)))));
      if (blockSz > 1) {
        const ringSrc = draw1A._ringSrc || (draw1A._ringSrc = (() => {
          const c = document.createElement("canvas");
          c.width = 760; c.height = 416;
          return c;
        })());
        const ringTiny = draw1A._ringTiny || (draw1A._ringTiny = (() => {
          const c = document.createElement("canvas");
          c.width = 760; c.height = 416;
          return c;
        })());
        const cw = 760, ch = 416;
        const sw = Math.max(14, Math.round(cw / blockSz));
        const sh = Math.max(8, Math.round(ch / blockSz));
        const sCtx = ringSrc.getContext("2d");
        const tCtx = ringTiny.getContext("2d");
        sCtx.clearRect(0, 0, cw, ch);
        sCtx.drawImage(cache.logos.ring_solid_light, 0, 0, cw, ch);
        tCtx.clearRect(0, 0, sw, sh);
        tCtx.imageSmoothingEnabled = true;
        tCtx.drawImage(ringSrc, 0, 0, cw, ch, 0, 0, sw, sh);

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(ringTiny, 0, 0, sw, sh, -rw / 2, -rh / 2, rw, rh);
        ctx.restore();

        // Chromatic pixel sparks snapping into the ring outline while assembling
        if (uRing < 0.92) {
          const step12 = Math.floor(t * 12);
          const sparkA = (1 - smoothstep(invLerp(0.55, 0.92, uRing))) * 0.85;
          const spCols = ["#5CE1E6", "#FF4E8C", "#FFFFFF", "#F5D000"];
          for (let k = 0; k < 20; k++) {
            const ang = (k / 20) * Math.PI * 2 + step12 * 0.17;
            const px = Math.cos(ang) * rw * 0.42 + (hash1(k * 31 + step12) - 0.5) * 48 * (1 - uRing);
            const py = Math.sin(ang) * rh * 0.36 + (hash1(k * 57 + step12) - 0.5) * 40 * (1 - uRing);
            const sz = Math.max(8, blockSz * 0.85);
            ctx.fillStyle = spCols[k % spCols.length];
            ctx.globalAlpha = sparkA;
            ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
          }
        }
      } else {
        ctx.drawImage(cache.logos.ring_solid_light, -rw / 2, -rh / 2, rw, rh);
      }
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

    ctx.restore();

    // Variant C lockup cleanly anchored in BOTTOM-LEFT (keeps 3D SHKI ring & center 100% pure!)
    const uSub = invLerp(barT(1) - 0.55, barT(1) + 0.05, t);
    if (uSub > 0) {
      const eSub = expoOut(uSub);
      const sx = 92;
      const sy = H - 84 + 22 * (1 - eSub);
      ctx.save();
      ctx.globalAlpha = smoothstep(uSub);
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(0,0,0,0.88)";
      ctx.shadowBlur = 22;

      ctx.font = 'italic 400 58px "Times New Roman", "Georgia", serif';
      const cityTxt = "г. Строитель";
      const cityW = ctx.measureText(cityTxt).width;
      ctx.fillStyle = "#F5F2EC";
      ctx.textAlign = "left";
      ctx.fillText(cityTxt, sx, sy);

      const bx = sx + cityW + 26;
      const bw = 160, bh = 58;
      ctx.fillStyle = "#FFFFFF";
      roundRectPath(ctx, bx, sy - bh / 2, bw, bh, 10);
      ctx.fill();
      resetShadow(ctx);

      ctx.font = '800 40px "Golos Text", "Bahnschrift", sans-serif';
      ctx.fillStyle = "#07070A";
      ctx.textAlign = "center";
      ctx.fillText("2026", bx + bw / 2, sy + 2);
      ctx.restore();
    }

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

    // Clean dark backdrop — NO 3D stars in 1B (per user feedback!)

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
      c.width = 960; c.height = 160;
      return c;
    })());
    const pxWordCtx = pxWordCanvas.getContext("2d");
    const pxTinyCanvas = draw1B._pxTiny || (draw1B._pxTiny = (() => {
      const c = document.createElement("canvas");
      c.width = 960; c.height = 160;
      return c;
    })());
    const pxTinyCtx = pxTinyCanvas.getContext("2d");

    // 6 BIG BOLD WORDS emerging from silhouette inside SAFE margins (generous edge padding, ZERO stars, ZERO dots!)
    const words = [
      { text: "ТВОРЧЕСТВО",  x: -855, y: -280, align: "left",  dir: -1, size: 68, t0: B2 + 0.18, dur: 0.62, accent: "#F5D000", arcY: -36 },
      { text: "ПРОЕКТЫ",     x:  845, y:   28, align: "right", dir:  1, size: 76, t0: B2 + 0.44, dur: 0.56, accent: "#169C48", arcY:  28 },
      { text: "ИДЕИ",        x: -760, y:  252, align: "left",  dir: -1, size: 84, t0: B2 + 0.78, dur: 0.52, accent: "#5CE1E6", arcY:  42 },
      { text: "ВОЗМОЖНОСТИ", x:  855, y: -242, align: "right", dir:  1, size: 62, t0: B2 + 1.06, dur: 0.66, accent: "#FF4E8C", arcY: -26 },
      { text: "ТЕХНОЛОГИИ",  x: -855, y:  -18, align: "left",  dir: -1, size: 66, t0: B2 + 1.48, dur: 0.60, accent: "#5CE1E6", arcY: -18 },
      { text: "ПОБЕДЫ",      x:  850, y:  272, align: "right", dir:  1, size: 80, t0: B2 + 1.78, dur: 0.54, accent: "#F5D000", arcY:  34 },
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
        roundRectPath(ctx, curLeftX - 22, curY - 48, tw + 44, 96, 10);
        ctx.fill();
      }

      if (uRes < 0.99) {
        const blockSz = Math.max(1, Math.round(lerp(20, 1, pow2Out(uRes))));
        const cw = Math.min(920, Math.ceil(tw + 48));
        const ch = 148;
        const sw = Math.max(8, Math.round(cw / blockSz));
        const sh = Math.max(4, Math.round(ch / blockSz));

        pxWordCtx.clearRect(0, 0, cw, ch);
        pxWordCtx.font = fontStr;
        pxWordCtx.textAlign = "left";
        pxWordCtx.textBaseline = "middle";
        pxWordCtx.fillStyle = uRes < 0.42 ? w.accent : "#FFFFFF";
        pxWordCtx.fillText(w.text, 24, ch / 2);

        pxTinyCtx.clearRect(0, 0, sw, sh);
        pxTinyCtx.imageSmoothingEnabled = true;
        pxTinyCtx.drawImage(pxWordCanvas, 0, 0, cw, ch, 0, 0, sw, sh);

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pxTinyCanvas, 0, 0, sw, sh, curLeftX - 24, curY - ch / 2, cw, ch);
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

    const fl = camFloat(t, 0.85);
    const cam = {
      x: lerp(-46, 48, aeBellSoft(uAll)) + fl.dx * 0.7,
      y: lerp(-8, 12, aeBellSoft(uAll)) + fl.dy * 0.6,
      zoom: logLerp(0.94, 1.00, aeBellSoft(uAll)) * fl.dZoom * exitScale,
      roll: lerp(-0.010, 0.009, aeBellSoft(uAll)) + fl.dRoll * 0.7,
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

    // Moody dark atmospheric optical glow & soft bokeh orbs (Hajime CV / Photo 4 gallery vibe!)
    ctx.save();
    const bgGlow = ctx.createRadialGradient(W * 0.48, H * 0.46, 60, W * 0.48, H * 0.46, 980);
    bgGlow.addColorStop(0.0, `rgba(26, 98, 185, ${0.26 + aud.bass * 0.14})`);
    bgGlow.addColorStop(0.45, `rgba(18, 128, 120, ${0.14 + aud.mid * 0.10})`);
    bgGlow.addColorStop(0.78, "rgba(10, 14, 24, 0.55)");
    bgGlow.addColorStop(1.0, "rgba(4, 4, 6, 0.96)");
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Soft floating out-of-focus bokeh circles in background
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, -210);
    const bokehPts = [
      [-860, -340, 56], [-420, -390, 44], [120, -410, 62], [790, -360, 50],
      [-840,  160, 64], [860,  190, 58], [620,  290, 46], [-210,  260, 52],
    ];
    for (let i = 0; i < bokehPts.length; i++) {
      const [bx, by, br] = bokehPts[i];
      const dx = Math.sin(t * 0.7 + i * 1.9) * 18;
      const dy = Math.cos(t * 0.6 + i * 2.3) * 14;
      const bg = ctx.createRadialGradient(bx + dx, by + dy, 4, bx + dx, by + dy, br);
      bg.addColorStop(0, "rgba(225,235,250,0.14)");
      bg.addColorStop(0.6, "rgba(180,210,240,0.06)");
      bg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx + dx, by + dy, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // ALL 6 SHKI STUDIOS — CV Bounding-Box / Plexus Collage (matching User Photo 4, ZERO pink photo, ZERO top clip!)
    const studios = [
      { key: "studio_sound",        x: -590, y: -206, z: -20, w: 425, h: 242, tag: "Звукорежиссура",      id: "01", labelPos: "top",    t0: B4 + 0.00 },
      { key: "studio_vr",           x:  -15, y: -222, z:  28, w: 440, h: 248, tag: "VR и AR",             id: "02", labelPos: "top",    t0: B4 + 0.08 },
      { key: "studio_design2",      x:  555, y: -198, z: -10, w: 420, h: 242, tag: "Дизайн",              id: "03", labelPos: "top",    t0: B4 + 0.16 },
      { key: "studio_music",        x: -505, y:  104, z:  50, w: 425, h: 242, tag: "Электронная музыка",  id: "04", labelPos: "bottom", t0: B4 + 0.24 },
      { key: "studio_anim",         x:   48, y:  114, z:  76, w: 440, h: 248, tag: "3D и анимация",       id: "05", labelPos: "bottom", t0: B4 + 0.32 },
      { key: "site_studio_photo_1", x:  585, y:  118, z:  36, w: 430, h: 242, tag: "Фото и видео студия", id: "06", labelPos: "bottom", t0: B4 + 0.40 },
    ];

    // Floating translucent CV reticle squares ("+") like Photo 4
    const reticles = [
      { x: -855, y:  -18, z: -45, w: 108, h: 156, id: "297" },
      { x: -292, y:  -78, z:  12, w: 112, h: 108, id: "512" },
      { x:  296, y: -102, z:   8, w: 120, h: 104, id: "685" },
      { x:  858, y: -215, z: -30, w: 104, h: 152, id: "339" },
      { x:  856, y:  142, z:  18, w: 108, h: 108, id: "539" },
    ];

    // 1. Thin 1px Plexus connection lines between studio cards & CV reticles
    ctx.save();
    const sProjs = studios.map(c => E.project3D(cam, c.x, c.y, c.z));
    const rProjs = reticles.map(r => E.project3D(cam, r.x, r.y, r.z));
    ctx.strokeStyle = "rgba(220, 240, 255, 0.22)";
    ctx.lineWidth = 1.1;
    const links = [
      [sProjs[0], sProjs[1]], [sProjs[1], sProjs[2]],
      [sProjs[3], sProjs[4]], [sProjs[4], sProjs[5]],
      [sProjs[0], sProjs[3]], [sProjs[1], sProjs[4]], [sProjs[2], sProjs[5]],
      [rProjs[0], sProjs[0]], [rProjs[0], sProjs[3]],
      [rProjs[1], sProjs[1]], [rProjs[2], sProjs[4]],
      [rProjs[3], sProjs[2]], [rProjs[4], sProjs[5]],
    ];
    for (const [pA, pB] of links) {
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Render empty CV telemetry reticle boxes ("+")
    for (let i = 0; i < reticles.length; i++) {
      const r = reticles[i];
      const uR = smoothstep(invLerp(B4 + 0.12 + i * 0.06, B4 + 0.45 + i * 0.06, t));
      if (uR <= 0.01) continue;
      ctx.save();
      applyLayer3D(ctx, cam, r.x, r.y + Math.sin(t * 1.4 + i * 1.8) * 6, r.z);
      ctx.globalAlpha = 0.72 * uR;
      ctx.fillStyle = "rgba(195, 225, 240, 0.08)";
      ctx.fillRect(-r.w / 2, -r.h / 2, r.w, r.h);
      ctx.strokeStyle = "rgba(220, 242, 255, 0.46)";
      ctx.lineWidth = 1.0;
      ctx.strokeRect(-r.w / 2, -r.h / 2, r.w, r.h);
      // Center "+" crosshair
      ctx.strokeStyle = "rgba(240, 248, 255, 0.72)";
      ctx.beginPath();
      ctx.moveTo(-7, 0); ctx.lineTo(7, 0);
      ctx.moveTo(0, -7); ctx.lineTo(0, 7);
      ctx.stroke();
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(210, 236, 255, 0.76)";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(r.id, -r.w / 2, -r.h / 2 - 5);
      ctx.restore();
    }

    // 3. Render all 6 Studio CV Photo Cards sorted back-to-front by z!
    const sortedStudios = [...studios].sort((a, b) => a.z - b.z);
    for (const c of sortedStudios) {
      if (t < c.t0) continue;
      const u = clamp01((t - c.t0) / 0.38);
      const slideX = 110 * (1 - pow4Out(u));
      const a = clamp01(lerp(0.25, 1.0, pow4Out(u)));

      ctx.save();
      applyLayer3D(ctx, cam, c.x + slideX, c.y, c.z);
      ctx.globalAlpha = a;

      // Crisp dark shadow under layered studio frame
      ctx.shadowColor = "rgba(0,0,0,0.78)";
      ctx.shadowBlur = 36;
      ctx.shadowOffsetY = 16;
      ctx.fillStyle = "#0E0F12";
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      resetShadow(ctx);

      ctx.save();
      ctx.beginPath();
      ctx.rect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.clip();
      const img = cache.images[c.key];
      if (img) drawCover(ctx, img, -c.w / 2, -c.h / 2, c.w, c.h, lerp(1.04, 1.12, uAll), 0, -0.02);

      // Dark legibility gradient strictly at the card's label edge (top for row 1, bottom for row 2!)
      if (c.labelPos === "top") {
        const cg = ctx.createLinearGradient(0, -c.h / 2, 0, -c.h / 2 + 104);
        cg.addColorStop(0, "rgba(0,0,0,0.88)");
        cg.addColorStop(0.65, "rgba(0,0,0,0.52)");
        cg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = cg;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, 104);
      } else {
        const cg = ctx.createLinearGradient(0, c.h / 2 - 104, 0, c.h / 2);
        cg.addColorStop(0, "rgba(0,0,0,0)");
        cg.addColorStop(0.35, "rgba(0,0,0,0.52)");
        cg.addColorStop(1, "rgba(0,0,0,0.88)");
        ctx.fillStyle = cg;
        ctx.fillRect(-c.w / 2, c.h / 2 - 104, c.w, 104);
      }
      ctx.restore();

      // Sharp 1.5px crisp white editorial bounding box (Photo 4 aesthetic!)
      ctx.strokeStyle = `rgba(255,255,255,${0.72 + aud.rms * 0.22})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-c.w / 2, -c.h / 2, c.w, c.h);

      // Clean CV index number directly above top-left corner
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(190, 232, 255, 0.85)";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(c.id, -c.w / 2, -c.h / 2 - 5);

      // Large crisp studio title (guaranteed 100% unobstructed!)
      ctx.font = '800 28px "Golos Text", "Bahnschrift", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "left";
      ctx.shadowColor = "rgba(0,0,0,0.85)";
      ctx.shadowBlur = 12;
      if (c.labelPos === "top") {
        ctx.textBaseline = "top";
        ctx.fillText(c.tag, -c.w / 2 + 18, -c.h / 2 + 16);
      } else {
        ctx.textBaseline = "bottom";
        ctx.fillText(c.tag, -c.w / 2 + 18, c.h / 2 - 16);
      }
      resetShadow(ctx);
      ctx.restore();
    }

    // Bottom Kinetic Waterfall Word Cut — ENLARGED to match Act 1A monumental scale!
    const C_SWAP = barT(5);
    const beat1 = [
      { text: "ЗДЕСЬ",   font: '800 100px "Golos Text", sans-serif', color: "#FFFFFF" },
      { text: "ИДЕИ",    font: 'italic 400 106px "Times New Roman", serif', color: "#F5F2EC" },
      { text: "РОЖДАЮТ", font: '800 100px "Golos Text", sans-serif', color: "#FFFFFF" },
    ];
    const beat2 = [
      { text: "РЕАЛЬНЫЕ", font: '800 96px "Golos Text", sans-serif', color: "#FFFFFF" },
      { text: "ПРОЕКТЫ",  font: 'italic 400 102px "Times New Roman", serif', color: "#F5F2EC" },
      { text: "2026",     font: '800 96px "Golos Text", sans-serif', color: "#5CE1E6" },
    ];

    const fg = ctx.createLinearGradient(0, H - 290, 0, H);
    fg.addColorStop(0, "rgba(7,7,8,0)");
    fg.addColorStop(0.45, "rgba(7,7,8,0.88)");
    fg.addColorStop(1, "rgba(7,7,8,0.98)");
    ctx.fillStyle = fg;
    ctx.fillRect(0, H - 290, W, 290);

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

    // Organic Pink/Magenta & Cyan Pixelized Zones + Rich 3D Halftone Constellation (Stars + Crystal + Torus Ring!)
    drawPixelAuraZones(ctx, cam, t, {
      alpha: 0.74,
      cell: 18,
      worldZ: -160,
    });
    drawHalftoneStar3D(ctx, 270, 255, 108, t, {
      seed: 5.2, alpha: 0.88, dotStep: 5, audioBoost: aud.bass,
    });
    drawHalftoneStar3D(ctx, W - 270, H - 255, 112, t, {
      seed: 8.6, alpha: 0.88, dotStep: 5, audioBoost: aud.mid,
    });
    drawHalftoneTorus3D(ctx, W - 285, 255, 98, t, {
      seed: 3.4, alpha: 0.88, dotStep: 5, audioBoost: aud.mid,
    });
    drawHalftoneCrystal3D(ctx, 280, H - 250, 104, t, {
      seed: 7.1, alpha: 0.88, dotStep: 5, audioBoost: aud.bass,
    });
    drawHalftoneCrystal3D(ctx, 138, H / 2 + 24, 52, t, {
      seed: 12.3, alpha: 0.72, dotStep: 4, audioBoost: aud.high,
    });
    drawHalftoneStar3D(ctx, W - 140, H / 2 - 22, 56, t, {
      seed: 14.8, alpha: 0.72, dotStep: 4, audioBoost: aud.high,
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
    ctx.font = 'italic 400 84px "Times New Roman", "Georgia", serif';
    ctx.fillStyle = "rgba(242,239,233,0.96)";
    ctx.fillText("ИТОГИ ГОДА", 0, -114);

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
