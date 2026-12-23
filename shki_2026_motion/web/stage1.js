/* ============================================================================
 * ACT 1 (0.000s – 13.9121s | Bars 0–8 | Acapella Intro) — MASTER v2
 *   1A (0.00–3.55s):  Bayer-Dithered Amphitheater + Prismatic Lens + 3D Ring + Waterfall
 *   1B (3.55–7.01s):  PIN 1 — 6 BIG WORDS streaming out of the Mosaic Silhouette via
 *                     chunky pixel-to-crisp emergence (3 Left + 3 Right, ZERO dots!)
 *   1C (7.01–10.46s): Silky Pixel-Transition -> 2.5D Real SHKI Kids & Spaces + Waterfall Cut
 *   1D (10.46–13.91s): Silky Pixel-Transition -> Clean Giant "ИТОГИ ГОДА 2026" +
 *                     immediately readable bold summary line (NO tiny late pills!)
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T, BAR, BEAT, barT,
    clamp, clamp01, lerp, invLerp, logLerp,
    aeBellSoft, smoothstep,
    pow2In, pow2Out, pow3In, pow4In, pow4Out, expoOut,
    applyLayer3D, resetShadow, roundRectPath, drawCover, drawDust3D,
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

  // =========================================================================
  // 1A: 0.000s – 3.552s — Bayer Amphitheater + Prismatic Lens + 3D Ring
  // =========================================================================
  function draw1A(ctx, t) {
    const uAll = invLerp(0.0, B2, t);
    const uExit = invLerp(B2 - 0.36, B2, t);
    const exitScale = 1 + 0.22 * pow3In(uExit);
    const exitAlpha = 1 - 0.78 * smoothstep(uExit);
    const exitPix = 1 + 36 * pow2In(uExit);

    const cam = {
      x: lerp(-18, 16, aeBellSoft(uAll)),
      y: lerp(10, -8, aeBellSoft(uAll)),
      zoom: logLerp(0.94, 1.06, aeBellSoft(uAll)) * exitScale,
      roll: lerp(-0.009, 0.006, aeBellSoft(uAll)),
    };

    ctx.fillStyle = "#070708";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = exitAlpha;

    // Smooth Bayer-dithered SHKI amphitheater backdrop
    const step10 = Math.floor(t * 10);
    const bgDith = cache.dithers["shki_hall_vr"];
    if (bgDith) {
      ctx.save();
      applyLayer3D(ctx, cam, 0, 0, -320);
      ctx.globalAlpha = lerp(0.18, 0.36, smoothstep(invLerp(0.0, 1.4, t)));
      drawCover(ctx, bgDith, -1240, -720, 2480, 1440, 1.04, 0, 0);
      const vg = ctx.createRadialGradient(0, 0, 180, 0, 0, 1280);
      vg.addColorStop(0, "rgba(7,7,8,0.42)");
      vg.addColorStop(0.55, "rgba(7,7,8,0.52)");
      vg.addColorStop(1, "rgba(7,7,8,0.92)");
      ctx.fillStyle = vg;
      ctx.fillRect(-1240, -720, 2480, 1440);
      ctx.restore();
    }

    // Gentle perimeter pixel sparks
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, -180);
    const pCell = 40;
    const pCols = 52, pRows = 30;
    const uGridIn = expoOut(invLerp(0.05, 1.4, t));
    for (let r = 0; r < pRows; r++) {
      for (let c = 0; c < pCols; c++) {
        const px = (c - pCols / 2 + 0.5) * pCell;
        const py = (r - pRows / 2 + 0.5) * pCell;
        const dNorm = Math.hypot(px / 760, py / 440);
        if (dNorm > 0.42 && dNorm < 1.32 && ((c + r) % 2 === 0)) {
          ctx.fillStyle = `rgba(255,255,255,${0.09 * uGridIn * clamp01(1.32 - dNorm)})`;
          ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
        }
        const h = hash1(c * 83 + r * 41 + step10 * 13.7);
        if (dNorm > 0.48 && dNorm < 1.24 && h > 0.972) {
          const cols = ["#E62020", "#F5D000", "#1048D8", "#5CE1E6", "#FFFFFF"];
          ctx.fillStyle = cols[Math.floor(hash1(h * 119.3) * cols.length)];
          ctx.globalAlpha = 0.48 * uGridIn * clamp01(1.26 - dNorm);
          ctx.fillRect(px - 10, py - 10, 20, 20);
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.restore();

    // Soft wide prismatic brandbook wash (gentle, smooth — zero hard ball!)
    const uPrism = invLerp(0.04, 1.65, t);
    const pScale = logLerp(0.55, 1.55, aeBellSoft(uPrism));
    ctx.save();
    applyLayer3D(ctx, cam, 0, -20, -240);
    ctx.rotate(lerp(-0.36, -0.18, aeBellSoft(uAll)));
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = smoothstep(uPrism) * 0.48;
    ctx.drawImage(cache.prismWarm, -620 * pScale, -520 * pScale, 1240 * pScale, 920 * pScale);
    ctx.globalAlpha = smoothstep(uPrism) * 0.44;
    ctx.drawImage(cache.prismCool, -640 * pScale, -280 * pScale, 1280 * pScale, 920 * pScale);
    ctx.restore();

    // Official 3D SHKI Ring Logo
    const uRing = invLerp(0.16, 1.50, t);
    if (cache.logos.ring_solid_light && uRing > 0) {
      ctx.save();
      applyLayer3D(ctx, cam, 0, -34, 48);
      const rScale = logLerp(1.16, 0.48, expoOut(uRing));
      ctx.rotate(lerp(-0.14, 0.03, aeBellSoft(uAll)));
      ctx.globalAlpha = smoothstep(clamp01(uRing * 1.8)) * 0.22;
      const rw = 2350 * rScale;
      const rh = 1285 * rScale;
      ctx.drawImage(cache.logos.ring_solid_light, -rw / 2, -rh / 2, rw, rh);
      ctx.restore();
    }

    // Editorial Waterfall Entry
    const lines = [
      { text: "ШКОЛА",       t0: B0 + 0.06, dur: 0.24, yOff: 80, y: -146, font: '800 124px "Golos Text", "Bahnschrift", sans-serif', color: "#F5F2EC" },
      { text: "КРЕАТИВНЫХ",  t0: B0 + 0.43, dur: 0.22, yOff: 62, y: -22,  font: 'italic 400 120px "Times New Roman", "Georgia", serif', color: "#FFFFFF" },
      { text: "ИНДУСТРИЙ",   t0: B0 + 0.86, dur: 0.22, yOff: 58, y: 102,  font: '800 124px "Golos Text", "Bahnschrift", sans-serif', color: "#F5F2EC" },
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
      ctx.font = ln.font;
      ctx.fillStyle = ln.color;
      ctx.fillText(ln.text, 0, ln.y + dy);
      ctx.restore();
    }

    // Clean subtitle (ZERO dots, ZERO slashes!)
    const uSub = invLerp(barT(1), barT(1) + 0.55, t);
    if (uSub > 0) {
      const ruleW = 360 * expoOut(uSub);
      ctx.strokeStyle = "rgba(255,255,255,0.40)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-ruleW, 295);
      ctx.lineTo(ruleW, 295);
      ctx.stroke();

      ctx.globalAlpha = smoothstep(uSub);
      ctx.font = '700 28px "Golos Text", sans-serif';
      ctx.fillStyle = "rgba(245,242,236,0.95)";
      ctx.fillText("Город Строитель, Итоги 2026", 0, 342);
    }
    ctx.restore();

    drawDust3D(ctx, cam, t, "245,240,232", 0.8);
    ctx.restore();

    return {
      zoomBlur: uExit > 0 ? 0.055 * pow3In(uExit) : 0,
      chroma: uExit > 0 ? 5.0 * pow3In(uExit) : 0.4,
      pixelate: Math.max(1 + 24 * pow2In(clamp01(1 - t / 0.35)), exitPix),
      bloom: 0.34,
      vignette: 0.36,
    };
  }

  // =========================================================================
  // 1B: 3.552s – 7.006s — PIN 1: 6 BIG WORDS streaming from Mosaic Silhouette!
  // =========================================================================
  function draw1B(ctx, t) {
    const uAll = invLerp(B2, B4, t);
    const uIn = invLerp(B2, B2 + 0.42, t);
    const inScale = lerp(0.84, 1.0, expoOut(uIn));
    const inAlpha = lerp(0.25, 1.0, expoOut(uIn));
    const inPix = 1 + 36 * pow2In(1 - uIn);

    const uExit = invLerp(B4 - 0.36, B4, t);
    const exitX = -220 * pow4In(uExit);
    const exitFade = 1 - smoothstep(invLerp(B4 - 0.34, B4, t));
    const exitPix = 1 + 38 * pow2In(uExit);

    const cam = {
      x: lerp(-12, 14, aeBellSoft(uAll)),
      y: lerp(6, -10, aeBellSoft(uAll)),
      zoom: logLerp(0.98, 1.08, aeBellSoft(uAll)) * inScale,
      roll: lerp(0.007, -0.006, aeBellSoft(uAll)),
    };

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha * exitFade;
    ctx.translate(exitX, 0);

    // Wide ultra-soft subtle ambient wash (zero hard ball!)
    ctx.save();
    const rg = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 1100);
    rg.addColorStop(0, "rgba(16, 72, 216, 0.14)");
    rg.addColorStop(0.6, "rgba(16, 40, 120, 0.05)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const cellW = W / SIL_COLS;
    const cellH = H / SIL_ROWS;
    const step12 = Math.floor(t * 12);
    const waveSpeed = 0.34;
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
        if (band < 0.046) {
          const fadeDist = clamp01(1.0 - p.d / 1.55);
          const accent = hash1(p.seed + Math.floor(t * 6) * 7.1);
          if (accent > 0.94)      ctx.fillStyle = `rgba(245, 208, 0, ${0.95 * fadeDist})`;
          else if (accent > 0.89) ctx.fillStyle = `rgba(230, 32, 32, ${0.95 * fadeDist})`;
          else                    ctx.fillStyle = `rgba(225, 244, 255, ${0.86 * fadeDist})`;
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

    // 6 BIG WORDS streaming out of BOTH sides of the mosaic silhouette! (User photo 1 feedback!)
    const words = [
      { text: "ТВОРЧЕСТВО",  x: -830, y: -225, align: "left",  dir: -1, t0: B2 + 0.25, accent: "#F5D000" },
      { text: "ВОЗМОЖНОСТИ", x: 830,  y: -225, align: "right", dir:  1, t0: B2 + 0.55, accent: "#E62020" },
      { text: "ТЕХНОЛОГИИ",  x: -830, y: -15,  align: "left",  dir: -1, t0: B2 + 0.90, accent: "#1048D8" },
      { text: "ПРОЕКТЫ",     x: 830,  y: -15,  align: "right", dir:  1, t0: B2 + 1.25, accent: "#169C48" },
      { text: "ИДЕИ",        x: -830, y: 195,  align: "left",  dir: -1, t0: B2 + 1.60, accent: "#5CE1E6" },
      { text: "ПОБЕДЫ",      x: 830,  y: 195,  align: "right", dir:  1, t0: B2 + 1.95, accent: "#F5D000" },
    ];
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, 34);
    for (let wi = 0; wi < words.length; wi++) {
      const w = words[wi];
      if (t < w.t0) continue;
      const dtW = t - w.t0;
      const uFly = clamp01(dtW / 0.58);
      const flyEase = expoOut(uFly);
      const uRes = clamp01(dtW / 0.72);
      const resEase = smoothstep(uRes);

      ctx.font = '800 56px "Golos Text", "Bahnschrift", sans-serif';
      const tw = ctx.measureText(w.text).width;

      const finalLeftX = w.align === "left" ? w.x : (w.x - tw);
      const startLeftX = w.dir < 0 ? (-tw * 0.65 - 25) : (-tw * 0.35 + 25);
      const curLeftX = lerp(startLeftX, finalLeftX, flyEase);

      // Chromatic pixel stream connecting silhouette body to emerging word
      if (dtW < 0.90) {
        const trailFade = 1 - smoothstep(invLerp(0.36, 0.90, dtW));
        for (let k = 0; k < 18; k++) {
          const kf = k / 18;
          const tx = lerp(w.dir * 82, curLeftX + tw * 0.5, kf) + (hash1(k * 31 + wi * 7 + step12) - 0.5) * 28;
          const ty = w.y + (hash1(k * 53 + wi * 13 + step12) - 0.5) * 44 * (1 - resEase * 0.55);
          const sz = lerp(16, 6, kf) * (1 - resEase * 0.30);
          ctx.fillStyle = MONDRIAN[Math.floor(hash1(k * 19 + step12 * 5 + wi) * 5)];
          ctx.globalAlpha = trailFade * (0.88 - kf * 0.42);
          ctx.fillRect(tx - sz / 2, ty - sz / 2, sz, sz);
        }
        ctx.globalAlpha = 1;
      }

      const backA = smoothstep(invLerp(0.35, 0.80, uRes));
      if (backA > 0.01) {
        ctx.fillStyle = `rgba(0,0,0,${0.78 * backA})`;
        roundRectPath(ctx, curLeftX - 18, w.y - 38, tw + 36, 76, 8);
        ctx.fill();
      }

      if (uRes < 0.99) {
        const blockSz = Math.max(1, Math.round(lerp(18, 1, pow2Out(uRes))));
        const cw = Math.min(620, Math.ceil(tw + 40));
        const ch = 104;
        const sw = Math.max(8, Math.round(cw / blockSz));
        const sh = Math.max(4, Math.round(ch / blockSz));

        pxWordCtx.clearRect(0, 0, cw, ch);
        pxWordCtx.font = '800 56px "Golos Text", "Bahnschrift", sans-serif';
        pxWordCtx.textAlign = "left";
        pxWordCtx.textBaseline = "middle";
        pxWordCtx.fillStyle = uRes < 0.42 ? w.accent : "#FFFFFF";
        pxWordCtx.fillText(w.text, 20, ch / 2);

        pxTinyCtx.clearRect(0, 0, sw, sh);
        pxTinyCtx.imageSmoothingEnabled = true;
        pxTinyCtx.drawImage(pxWordCanvas, 0, 0, cw, ch, 0, 0, sw, sh);

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pxTinyCanvas, 0, 0, sw, sh, curLeftX - 20, w.y - ch / 2, cw, ch);
        const nSp = Math.round(14 * (1 - uRes));
        for (let s = 0; s < nSp; s++) {
          const sx = curLeftX + hash1(s * 41 + step12 * 3 + wi) * tw;
          const sy = w.y + (hash1(s * 71 + step12 * 9 + wi) - 0.5) * 44;
          ctx.fillStyle = MONDRIAN[Math.floor(hash1(s * 17 + step12) * 5)];
          ctx.fillRect(sx, sy, Math.max(6, blockSz * 0.92), Math.max(6, blockSz * 0.92));
        }
        ctx.restore();
      } else {
        ctx.save();
        ctx.font = '800 56px "Golos Text", "Bahnschrift", sans-serif';
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        const sqX = w.align === "left" ? curLeftX - 34 : curLeftX + tw + 20;
        ctx.fillStyle = w.accent;
        ctx.fillRect(sqX, w.y - 7, 14, 14);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(w.text, curLeftX, w.y);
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
  // 1C: 7.006s – 10.459s — Silky Pixel Transition -> 2.5D Real SHKI Kids & Spaces
  // =========================================================================
  function draw1C(ctx, t) {
    const uAll = invLerp(B4, B6, t);
    const uIn = invLerp(B4, B4 + 0.40, t);
    const inX = 220 * (1 - pow4Out(uIn));
    const inAlpha = lerp(0.30, 1.0, pow4Out(uIn));
    const inPix = 1 + 38 * pow2In(1 - uIn);

    const uExit = invLerp(B6 - 0.36, B6, t);
    const exitScale = lerp(1.0, 0.84, pow3In(uExit));
    const exitAlpha = 1 - 0.78 * smoothstep(uExit);
    const exitPix = 1 + 36 * pow2In(uExit);

    const cam = {
      x: lerp(-52, 56, aeBellSoft(uAll)),
      y: lerp(-8, 8, aeBellSoft(uAll)),
      zoom: logLerp(0.97, 1.07, aeBellSoft(uAll)) * exitScale,
      roll: lerp(-0.008, 0.006, aeBellSoft(uAll)),
    };

    ctx.fillStyle = "#08080A";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha * exitAlpha;
    ctx.translate(inX, 0);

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

      ctx.strokeStyle = "rgba(255,255,255,0.24)";
      ctx.lineWidth = 1.25;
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
  // 1D: 10.459s – 13.912s — Clean Giant "ИТОГИ ГОДА 2026" + Immediate Readable Summary!
  //   (User photo 2 feedback: NO tiny late-popping pills! Everything readable right away!)
  // =========================================================================
  function draw1D(ctx, t) {
    const uAll = invLerp(B6, B8, t);
    const uIn = invLerp(B6, B6 + 0.44, t);
    const inScale = lerp(1.18, 1.0, expoOut(uIn));
    const inAlpha = lerp(0.25, 1.0, expoOut(uIn));
    const inPix = 1 + 36 * pow2In(1 - uIn);

    const uExit = invLerp(B8 - 0.38, B8, t);
    const exitScale = 1 + 0.26 * pow3In(uExit);
    const exitAlpha = 1 - 0.78 * smoothstep(uExit);
    const exitPix = 1 + 38 * pow2In(uExit);

    const cam = {
      x: lerp(10, -8, aeBellSoft(uAll)),
      y: lerp(-6, 8, aeBellSoft(uAll)),
      zoom: logLerp(0.96, 1.05, aeBellSoft(uAll)) * inScale * exitScale,
      roll: lerp(0.006, -0.006, aeBellSoft(uAll)),
    };

    ctx.fillStyle = "#070708";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha * exitAlpha;

    // Bayer-dithered action-photo contact sheet preview wall (foreshadows Act 2 Loupe!)
    const step10D = Math.floor(t * 10);
    const previewKeys = ["studio_photo2", "studio_anim", "studio_design2", "studio_vr", "studio_sound", "studio_music"];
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
    const vgD = ctx.createRadialGradient(0, -20, 220, 0, -20, 1180);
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
        ctx.fillRect(Math.cos(a) * rad - sz / 2, Math.sin(a) * rad - 20 - sz / 2, sz, sz);
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Soft wide prismatic lens wash (zero hard glowing ball!)
    ctx.save();
    applyLayer3D(ctx, cam, 0, -20, -180);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.42;
    ctx.drawImage(cache.prismWarm, -560, -490, 1120, 980);
    ctx.globalAlpha = 0.38;
    ctx.drawImage(cache.prismCool, -580, -420, 1160, 940);
    ctx.restore();

    // Crisp optical aperture rings
    ctx.save();
    applyLayer3D(ctx, cam, 0, -30, -40);
    const rot = (t - B6) * 0.24;
    const rings = [
      { r: 305, dash: [10, 10], alpha: 0.32, dir: 1 },
      { r: 395, dash: [3, 14],  alpha: 0.38, dir: -1 },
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

    // Hero "ИТОГИ ГОДА / 2026" + ONE BIG IMMEDIATELY-READABLE SUMMARY BAR (visible full 3.4s!)
    ctx.save();
    applyLayer3D(ctx, cam, 0, -52, 35);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = 'italic 400 66px "Times New Roman", "Georgia", serif';
    ctx.fillStyle = "rgba(242,239,233,0.95)";
    ctx.fillText("ИТОГИ ГОДА", 0, -108);

    ctx.font = '800 240px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("2026", 0, 52);

    // Big bold summary line visible IMMEDIATELY on entry (ZERO tiny slow capsules, ZERO dots!)
    const uSum = clamp01((t - (B6 + 0.12)) / 0.32);
    if (uSum > 0) {
      const sy = 260 + 28 * (1 - pow4Out(uSum));
      ctx.globalAlpha = smoothstep(uSum);
      ctx.fillStyle = "rgba(8,8,12,0.82)";
      roundRectPath(ctx, -640, sy - 42, 1280, 84, 12);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 1.4;
      roundRectPath(ctx, -640, sy - 42, 1280, 84, 12);
      ctx.stroke();

      ctx.font = '800 36px "Golos Text", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("6 СТУДИЙ, 1 221 280 ₽ ГРАНТОВ, 15+ ПОБЕД", 0, sy + 2);
    }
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
