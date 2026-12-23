/* ============================================================================
 * ACT 2 (13.9121s – 27.7251s | Bars 8–16 | House Beat 1) — MASTER v7
 * EDITORIAL MASONRY REELFOLIO "LOUPE" — VARIED SIZES + LONG DIAGONAL JUMPS!
 *   - Varied-width & varied-height masonry contact sheet (wide landscape, tall
 *     portrait, square, compact — zero monotonous uniform grid!)
 *   - 6 hero stops scattered FAR APART across the sheet so the liquid-glass
 *     droplet makes sweeping diagonal skip-flights over 2–4 intermediate cards!
 *   - Camera dramatically zooms OUT (~0.64x) & banks on flight, then zooms IN
 *     to frame each differently-sized card cleanly & morphs glass to its exact WxH!
 *   - ZERO captions popping under photos -> ONE clean permanent bottom-left
 *     editorial lockup: "МОМЕНТЫ ШКОЛЫ" (zero dots, zero slashes, zero top chrome!)
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T, BEAT,
    clamp, clamp01, lerp, invLerp, logLerp,
    aeBellFast, aeBellSoft, smoothstep,
    pow2In, pow4In, pow4Out, expoOut,
    applyLayer3D, camFloat, resetShadow, roundRectPath, drawCover, drawDust3D,
    getAudio, drawHalftoneStar3D, drawPixelAuraZones, hash1, cache
  } = E;

  const T0 = T.ACT2;   // 13.9121s (Bar 8)
  const T1 = T.ACT3;   // 27.7251s (Bar 16)
  const DUR = T1 - T0; // 13.8130s

  // Build an authentic varied-size editorial masonry sheet (9 columns x 6 rows = 54 cards!)
  // Every column has its own width & vertical stagger; every card has varied height (tall/square/wide)!
  const COL_WIDTHS = [390, 480, 330, 450, 355, 500, 345, 440, 380];
  const COL_STAGGER = [0, -140, 85, -75, 130, -110, 60, -155, 45];
  const GAP_X = 52;
  const GAP_Y = 50;

  // Curated pool of live kids/events/studio photos (NO empty rooms, NO studio_photo2, NO pink teacher)
  const FILLER_POOL = [
    "event_open_vr", "project_voronets2", "event_craft", "event_ded_moroz",
    "project_defense", "awards_diploma2", "studio_vr2", "event_marketing",
    "project_voronets", "studio_anim2", "event_chabrets2", "event_vgik",
    "awards_diploma1", "event_alekseevka", "studio_design", "awards_diploma3",
    "event_chabrets", "event_shag", "event_vgik_talk", "vid_30_kadrov",
  ];

  // 6 Hero Stops placed FAR APART across the 9x6 masonry sheet for dramatic skip-flights!
  // Path: (2,1) -> (6,3) -> (3,1) -> (7,2) -> (2,4) -> (5,2)
  // Every hop skips 2 to 4 columns and 1 to 3 rows diagonally, with cards always bleeding on all 4 sides!
  const HERO_DEFS = {
    "2,1": { order: 0, key: "event_open_doors", w: 460, h: 350, rgb: [242, 118, 68]  }, // wide cinema hall
    "6,3": { order: 1, key: "studio_anim",      w: 365, h: 485, rgb: [255, 158, 44]  }, // tall animation
    "3,1": { order: 2, key: "studio_design2",   w: 440, h: 410, rgb: [56, 200, 255]  }, // near-square design
    "7,2": { order: 3, key: "studio_music",     w: 430, h: 500, rgb: [255, 212, 60]  }, // tall electronic music
    "2,4": { order: 4, key: "studio_sound",     w: 480, h: 345, rgb: [75, 232, 122]  }, // wide sound studio
    "5,2": { order: 5, key: "studio_vr",        w: 490, h: 390, rgb: [255, 88, 154]  }, // wide-editorial VR/AR
  };

  // Compute non-overlapping masonry positions centered around col 4, row 2
  const GRID = [];
  const colCenterX = [];
  let runX = 0;
  for (let c = 0; c < COL_WIDTHS.length; c++) {
    colCenterX.push(runX + COL_WIDTHS[c] * 0.5);
    runX += COL_WIDTHS[c] + GAP_X;
  }
  const midX = colCenterX[4];
  for (let c = 0; c < colCenterX.length; c++) colCenterX[c] -= midX;

  const HEIGHT_PATTERNS = [310, 475, 370, 515, 335, 430, 395, 490, 325];

  for (let c = 0; c < COL_WIDTHS.length; c++) {
    const cwBase = COL_WIDTHS[c];
    // Precompute row heights for this column
    const rowH = [];
    for (let r = 0; r < 6; r++) {
      const hDef = HERO_DEFS[`${c},${r}`];
      if (hDef) {
        rowH.push(hDef.h);
      } else {
        const idx = (c * 5 + r * 3) % HEIGHT_PATTERNS.length;
        rowH.push(HEIGHT_PATTERNS[idx]);
      }
    }
    // Stack vertically from center
    const totalColH = rowH.reduce((a, b) => a + b, 0) + GAP_Y * (rowH.length - 1);
    let curY = -totalColH * 0.5 + COL_STAGGER[c];
    for (let r = 0; r < 6; r++) {
      const hDef = HERO_DEFS[`${c},${r}`];
      const h = rowH[r];
      // Slight width variation on non-hero cards inside the column for organic masonry feel
      const wVar = hDef ? hDef.w : Math.round(cwBase * lerp(0.84, 1.0, hash1(c * 29 + r * 17)));
      const xShift = hDef ? 0 : Math.round((hash1(c * 43 + r * 71) - 0.5) * (cwBase - wVar));
      const key = hDef ? hDef.key : FILLER_POOL[(c * 7 + r * 11) % FILLER_POOL.length];
      GRID.push({
        col: c,
        row: r,
        x: colCenterX[c] + xShift,
        y: curY + h * 0.5,
        w: wVar,
        h: h,
        key,
        heroOrder: hDef ? hDef.order : -1,
        rgb: hDef ? hDef.rgb : null,
      });
      curY += h + GAP_Y;
    }
  }

  const STOPS = [0, 1, 2, 3, 4, 5].map(ord => GRID.find(g => g.heroOrder === ord));

  const SLOT = 5 * BEAT;   // 2.1583s per stop
  const MOVE_DUR = 0.96;   // sweeping liquid-glass flight across multiple masonry cards!

  function evalDroplet(lt) {
    const kRaw = Math.floor(lt / SLOT);
    const k = clamp(kRaw, 0, 5);
    const inSlot = lt - k * SLOT;
    let x, y, vx = 0, vy = 0, settle = 1.0, travelAmt = 0.0, activeIdx = k;
    let wNow = STOPS[k].w, hNow = STOPS[k].h;
    let rgb = STOPS[k].rgb;

    if (k === 0 && lt < 0.56) {
      const p0 = STOPS[0];
      const u = clamp01(lt / 0.56);
      const e = expoOut(u);
      x = lerp(p0.x - 360, p0.x, e);
      y = lerp(p0.y - 310, p0.y, e);
      vx = (1 - e) * 860;
      vy = (1 - e) * 740;
      settle = smoothstep(invLerp(0.24, 0.56, lt));
      travelAmt = 1 - settle;
    } else if (k > 0 && inSlot < MOVE_DUR) {
      const prev = STOPS[k - 1];
      const curr = STOPS[k];
      const u = inSlot / MOVE_DUR;
      const e = aeBellFast(u);
      // Graceful curved flight arc across the masonry sheet
      const arcSign = (k % 2 === 0 ? -1 : 1);
      const arc = Math.sin(u * Math.PI) * 95 * arcSign;
      x = lerp(prev.x, curr.x, e);
      y = lerp(prev.y, curr.y, e) + arc;
      const eps = 0.015;
      const u2 = clamp01(u + eps);
      const e2 = aeBellFast(u2);
      const x2 = lerp(prev.x, curr.x, e2);
      const y2 = lerp(prev.y, curr.y, e2) + Math.sin(u2 * Math.PI) * 95 * arcSign;
      vx = (x2 - x) / (eps * MOVE_DUR);
      vy = (y2 - y) / (eps * MOVE_DUR);
      travelAmt = Math.sin(u * Math.PI);
      settle = u < 0.44 ? 1 - smoothstep(u / 0.44) : smoothstep((u - 0.56) / 0.44);
      activeIdx = u < 0.52 ? k - 1 : k;
      wNow = lerp(prev.w, curr.w, e);
      hNow = lerp(prev.h, curr.h, e);
      const cA = prev.rgb, cB = curr.rgb;
      rgb = [lerp(cA[0], cB[0], e), lerp(cA[1], cB[1], e), lerp(cA[2], cB[2], e)];
    } else {
      const p = STOPS[k];
      x = p.x;
      y = p.y;
      settle = 1.0;
      travelAmt = 0.0;
    }
    return { x, y, vx, vy, settle, travelAmt, activeIdx, wNow, hNow, rgb };
  }

  const lensCanvas = document.createElement("canvas");
  lensCanvas.width = W;
  lensCanvas.height = H;
  const lensCtx = lensCanvas.getContext("2d");

  const rimCanvas = document.createElement("canvas");
  rimCanvas.width = W;
  rimCanvas.height = H;
  const rimCtx = rimCanvas.getContext("2d");

  function drawContactSheet(ctx, cam, mode, focusStop, settle) {
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, 0);

    for (const item of GRID) {
      if (Math.abs(item.x - cam.x) > 2350 || Math.abs(item.y - cam.y) > 1650) continue;

      const isFocused = (focusStop && item === focusStop);
      const liftScale = (mode === "clear" && isFocused) ? lerp(1.0, 1.045, settle) : (mode === "clear" ? 1.03 : 1.0);
      const cornerRad = mode === "clear" ? 20 : 16;

      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.scale(liftScale, liftScale);

      ctx.save();
      roundRectPath(ctx, -item.w / 2, -item.h / 2, item.w, item.h, cornerRad);
      ctx.fillStyle = "#060608";
      ctx.fill();
      ctx.clip();

      const usePortrait = item.h > item.w * 1.08;
      const img = (mode === "dither")
        ? (cache.dithers[item.key] || cache.images[item.key + "_card"])
        : (usePortrait ? (cache.images[item.key + "_card"] || cache.images[item.key]) : (cache.images[item.key] || cache.images[item.key + "_card"]));

      if (img) {
        drawCover(ctx, img, -item.w / 2, -item.h / 2, item.w, item.h, mode === "clear" ? 1.06 : 1.02, 0, -0.02);
      }

      if (mode === "dither") {
        // Authentic Reelfolio Loupe radial depth fade into pure black!
        const dist = Math.hypot((item.x - cam.x) / 1220, (item.y - cam.y) / 840);
        const depthFade = clamp(dist * dist * 0.54, 0, 0.78);
        ctx.fillStyle = `rgba(0,0,0,${0.12 + depthFade})`;
        ctx.fillRect(-item.w / 2, -item.h / 2, item.w, item.h);
      }
      ctx.restore();
      ctx.restore();
    }
    ctx.restore();
  }

  E.registerStage({
    name: "act2_loupe",
    t0: T0,
    t1: T1,
    draw(ctx, t) {
      const aud = getAudio(t);
      const lt = t - T0;

      const uIn = invLerp(T0, T0 + 0.44, t);
      const inScale = lerp(0.84, 1.0, expoOut(uIn));
      const inAlpha = lerp(0.22, 1.0, expoOut(uIn));
      const inPix = 1 + 38 * pow2In(1 - uIn);

      const uExit = invLerp(T1 - 0.36, T1, t);
      const exitX = -240 * pow4In(uExit);
      const exitFade = 1 - smoothstep(invLerp(T1 - 0.34, T1, t));
      const exitPix = 1 + 38 * pow2In(uExit);

      const drop = evalDroplet(lt);
      const stop = STOPS[drop.activeIdx];

      // Adaptive settled zoom so EVERY differently-sized card (tall/wide/square) fills ~60% of frame cleanly!
      const targetZoomH = 620 / Math.max(300, drop.hNow);
      const targetZoomW = 860 / Math.max(320, drop.wNow);
      const settledZoom = clamp(Math.min(targetZoomH, targetZoomW), 1.18, 1.54) + aud.bass * 0.015;
      // Wide dramatic pull-out (~0.64x) during long diagonal flights so you see 5–6 varied columns whipping by!
      const travelZoom = 0.64;
      const camZoom = logLerp(settledZoom, travelZoom, smoothstep(drop.travelAmt)) * inScale;
      const travelTilt = clamp(-drop.vx * 0.000028, -0.068, 0.068) * smoothstep(drop.travelAmt);

      const dropLag = evalDroplet(Math.max(0, lt - 0.095));
      const fl = camFloat(t, 0.72);
      const cam = {
        x: lerp(drop.x, dropLag.x, 0.44) + fl.dx * 0.55,
        y: lerp(drop.y, dropLag.y, 0.44) + fl.dy * 0.55,
        zoom: camZoom * fl.dZoom,
        roll: travelTilt + fl.dRoll * 0.60,
      };

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalAlpha = inAlpha * exitFade;
      ctx.translate(exitX, 0);

      // Soft wide track-reactive ambient color wash behind sheet
      const [rr, gg, bb] = drop.rgb;
      const amb = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 1320);
      amb.addColorStop(0, `rgba(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)},${0.13 + aud.bass * 0.11})`);
      amb.addColorStop(0.55, `rgba(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)},0.03)`);
      amb.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = amb;
      ctx.fillRect(0, 0, W, H);

      // PASS 1: Varied-Size Masonry Bayer-Dithered Contact Sheet
      drawContactSheet(ctx, cam, "dither", stop, drop.settle);

      // Subtle Pink/Accent Pixelized Aura Zones softly shimmering in the dark margins
      drawPixelAuraZones(ctx, { x: fl.dx * 0.4, y: fl.dy * 0.4, zoom: 1.0, roll: cam.roll * 0.25 }, t, {
        alpha: 0.40,
        cell: 16,
        worldZ: -120,
        ambientTint: false,
        zones: [
          { x: -780, y: -360, r: 340, col: [Math.round(rr), Math.round(gg), Math.round(bb)], spd: 0.4, ph: 0.3 },
          { x:  780, y:  360, r: 360, col: [238, 48, 138], spd: 0.35, ph: 2.2 },
        ],
      });

      // Subtle Pinterest halftone 3D sparkle accents in outer dark margins
      drawHalftoneStar3D(ctx, 118, 138, 48, t, {
        seed: 3.7, alpha: 0.55, dotStep: 4, audioBoost: aud.bass,
      });
      drawHalftoneStar3D(ctx, W - 118, H - 150, 54, t, {
        seed: 8.2, alpha: 0.55, dotStep: 4, audioBoost: aud.mid,
      });

      // PASS 2: LIQUID-GLASS LOUPE DROPLET -> SQUIRCLE -> EXACT CARD (W x H)
      const sp = E.project3D(cam, drop.x, drop.y, 0);
      const speed = Math.hypot(drop.vx, drop.vy);
      const stretch = 1.0 + clamp(speed / 1950, 0, 0.62);
      const squash  = 1.0 / Math.sqrt(stretch);
      const velAngle = speed > 30 ? Math.atan2(drop.vy, drop.vx) : -0.45;

      const morphToCard = smoothstep(invLerp(0.28, 0.92, drop.settle));
      const cardScreenW = drop.wNow * cam.zoom * 1.045;
      const cardScreenH = drop.hNow * cam.zoom * 1.045;
      const baseDropR = 165 * cam.zoom;

      const drawLensShape = (c, expand = 0) => {
        c.save();
        c.translate(sp.x, sp.y);
        if (morphToCard < 0.995) c.rotate(velAngle * (1 - morphToCard));
        const rx = lerp(baseDropR * stretch, cardScreenW * 0.5, morphToCard) + expand;
        const ry = lerp(baseDropR * squash,  cardScreenH * 0.5, morphToCard) + expand;
        const squircleR = lerp(Math.min(rx, ry), 22 * cam.zoom, Math.pow(morphToCard, 1.35));
        roundRectPath(c, -rx, -ry, rx * 2, ry * 2, squircleR);
        c.restore();
      };

      // Elevated drop shadow under the liquid glass lens
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.92)";
      ctx.shadowBlur = lerp(48, 64, morphToCard);
      ctx.shadowOffsetY = lerp(22, 26, morphToCard);
      ctx.fillStyle = "#000000";
      drawLensShape(ctx, -2);
      ctx.fill();
      resetShadow(ctx);
      ctx.restore();

      // 2A. Convex Glass Rim Refraction Layer
      rimCtx.clearRect(0, 0, W, H);
      rimCtx.save();
      drawLensShape(rimCtx, 0);
      rimCtx.clip();
      const rimCam = {
        x: cam.x + (drop.x - cam.x) * 0.04,
        y: cam.y + (drop.y - cam.y) * 0.04,
        zoom: cam.zoom * lerp(1.24, 1.11, morphToCard),
        roll: cam.roll,
      };
      drawContactSheet(rimCtx, rimCam, "clear", stop, drop.settle);
      rimCtx.restore();

      // 2B. Crisp Core Magnified Interior Layer
      const rimThickness = lerp(24, 12, morphToCard) * cam.zoom;
      lensCtx.clearRect(0, 0, W, H);
      lensCtx.save();
      lensCtx.drawImage(rimCanvas, 0, 0);

      lensCtx.save();
      drawLensShape(lensCtx, -rimThickness);
      lensCtx.clip();
      const coreCam = {
        x: cam.x + (drop.x - cam.x) * 0.02,
        y: cam.y + (drop.y - cam.y) * 0.02,
        zoom: cam.zoom * lerp(1.10, 1.015, morphToCard),
        roll: cam.roll,
      };
      drawContactSheet(lensCtx, coreCam, "clear", stop, drop.settle);
      lensCtx.restore();

      // Glossy top-left curved glass specular & dark inner bevel shadow
      lensCtx.save();
      drawLensShape(lensCtx, 0);
      lensCtx.clip();
      lensCtx.translate(sp.x, sp.y);
      const rxNow = lerp(baseDropR * stretch, cardScreenW * 0.5, morphToCard);
      const ryNow = lerp(baseDropR * squash,  cardScreenH * 0.5, morphToCard);

      const innerBevel = lensCtx.createRadialGradient(0, 0, Math.min(rxNow, ryNow) * 0.64, 0, 0, Math.max(rxNow, ryNow) * 1.06);
      innerBevel.addColorStop(0, "rgba(0,0,0,0)");
      innerBevel.addColorStop(0.80, "rgba(0,0,0,0.06)");
      innerBevel.addColorStop(1.0, `rgba(0,0,0,${lerp(0.55, 0.22, morphToCard)})`);
      lensCtx.fillStyle = innerBevel;
      lensCtx.fillRect(-rxNow - 40, -ryNow - 40, rxNow * 2 + 80, ryNow * 2 + 80);

      const spec = lensCtx.createLinearGradient(-rxNow, -ryNow, rxNow * 0.25, ryNow * 0.25);
      spec.addColorStop(0.00, `rgba(255,255,255,${lerp(0.46, 0.20, morphToCard)})`);
      spec.addColorStop(0.20, `rgba(255,255,255,${lerp(0.14, 0.05, morphToCard)})`);
      spec.addColorStop(0.55, "rgba(255,255,255,0)");
      lensCtx.fillStyle = spec;
      lensCtx.fillRect(-rxNow - 20, -ryNow - 20, rxNow * 2 + 40, ryNow * 2 + 40);
      lensCtx.restore();

      ctx.drawImage(lensCanvas, 0, 0);

      // 2C. Vivid Optical RGB Chromatic Dispersion Fringe
      const morphPeak = Math.sin(morphToCard * Math.PI);
      const dispAmp = lerp(5.4, 2.2, morphToCard) + morphPeak * 4.0;
      const dispAlpha = lerp(0.76, 0.34, morphToCard) + morphPeak * 0.22;

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.save();
      ctx.translate(-dispAmp, -dispAmp * 0.42);
      drawLensShape(ctx, 1.5);
      ctx.strokeStyle = `rgba(62, 236, 255, ${clamp01(dispAlpha * 0.78)})`;
      ctx.lineWidth = lerp(4.2, 2.0, morphToCard);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(dispAmp, dispAmp * 0.42);
      drawLensShape(ctx, 1.5);
      ctx.strokeStyle = `rgba(255, 76, 98, ${clamp01(dispAlpha * 0.82)})`;
      ctx.lineWidth = lerp(4.2, 2.0, morphToCard);
      ctx.stroke();
      ctx.restore();
      drawLensShape(ctx, 0);
      ctx.strokeStyle = `rgba(255, 255, 255, ${lerp(0.86, 0.44, morphToCard)})`;
      ctx.lineWidth = lerp(2.4, 1.4, morphToCard);
      ctx.stroke();
      ctx.restore();

      // PASS 3: ZERO per-card captions! Instead: ONE clean permanent bottom-left editorial lockup!
      const uTitle = smoothstep(invLerp(0.16, 0.68, lt));
      if (uTitle > 0.01) {
        ctx.save();
        ctx.globalAlpha = uTitle;
        // Soft invisible corner gradient behind bottom-left typography for effortless readability
        const lg = ctx.createRadialGradient(210, H - 90, 40, 210, H - 90, 460);
        lg.addColorStop(0.0, "rgba(0,0,0,0.88)");
        lg.addColorStop(0.62, "rgba(0,0,0,0.52)");
        lg.addColorStop(1.0, "rgba(0,0,0,0)");
        ctx.fillStyle = lg;
        ctx.fillRect(0, H - 300, 720, 300);

        const slideY = 18 * (1 - uTitle);
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.shadowColor = "rgba(0,0,0,0.72)";
        ctx.shadowBlur = 18;
        ctx.font = '800 46px "Golos Text", "Bahnschrift", sans-serif';
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText("МОМЕНТЫ ШКОЛЫ", 74, H - 96 + slideY);

        ctx.font = 'italic 400 24px "Times New Roman", "Georgia", serif';
        ctx.fillStyle = "rgba(226, 232, 242, 0.86)";
        ctx.fillText("Живые кадры ШКИ Строитель", 74, H - 58 + slideY);
        resetShadow(ctx);
        ctx.restore();
      }

      drawDust3D(ctx, cam, t, "230,238,255", 0.35);
      ctx.restore();

      const velBlurX = clamp(-drop.vx * 0.007, -24, 24);
      const velBlurY = clamp(-drop.vy * 0.007, -24, 24);
      return {
        zoomBlur: uIn < 1 ? 0.05 * (1 - expoOut(uIn)) : 0,
        dirBlurX: velBlurX + (uExit > 0 ? -34 * pow4In(uExit) : 0),
        dirBlurY: velBlurY,
        chroma: (uIn < 1 ? 4.0 * (1 - expoOut(uIn)) : 0) + (uExit > 0 ? 5.0 * pow4In(uExit) : clamp(speed / 950, 0, 2.6)),
        pixelate: Math.max(inPix, exitPix),
        bloom: 0.22,
        vignette: 0.42,
      };
    }
  });
})();
