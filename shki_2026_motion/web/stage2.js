/* ============================================================================
 * ACT 2 (13.9121s – 27.7251s | Bars 8–16 | House Beat 1) — MASTER v3
 * FAITHFUL REELFOLIO "LOUPE" + TRACK-REACTIVE AUDIO BACKDROP!
 *   - Pure deep black (#000000) darkroom contact sheet bleeding off all 4 edges
 *   - Portrait cards (~3:4 aspect ratio, 360x470) with NO hard outline on dithered
 *     cards + radial depth fade into black (exact reelfolio.io/templates/loupe look!)
 *   - Dynamic camera zoom-OUT (~5.5 cols + 3° tilt) during droplet travel ->
 *     zoom-IN (centered card ~56% height + neighbors + upright 0° level) on settle!
 *   - True Liquid-Glass Droplet -> Squircle -> Card morph with convex perimeter
 *     refraction + vivid RGB chromatic dispersion rim + glossy glass specular!
 *   - Clean borderless Reelfolio caption directly below card (Title + Sub / 01 / 06)
 *   - Replaced ugly outdoor studio_photo2 -> studio_photo!
 *   - Subtle track-reactive equalizer & beat-pulsing gutter nodes + halftone stars!
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T, BEAT,
    clamp, clamp01, lerp, invLerp, logLerp,
    aeBellFast, aeBellSoft, smoothstep,
    pow2In, pow4In, pow4Out, expoOut,
    applyLayer3D, camFloat, resetShadow, roundRectPath, drawCover, drawDust3D,
    getAudio, drawHalftoneStar3D, drawPixelAuraZones, cache
  } = E;

  const T0 = T.ACT2;   // 13.9121s (Bar 8)
  const T1 = T.ACT3;   // 27.7251s (Bar 16)
  const DUR = T1 - T0; // 13.8130s

  // True Reelfolio Loupe portrait card proportions (~3:4) so settled card is ~56% H
  // with full dithered neighbors on left/right and top/bottom rows peeking cleanly!
  const CARD_W = 368;
  const CARD_H = 482;
  const GAP_X = 56;
  const GAP_Y = 58;
  const STEP_X = CARD_W + GAP_X; // 424
  const STEP_Y = CARD_H + GAP_Y; // 540

  // Dense 7x5 infinite contact sheet (bleeds cleanly off all 4 edges even when zoomed out!)
  const GRID = [
    // Row -2 (top bleed)
    { col: -3, row: -2, key: "awards_diploma3" },
    { col: -2, row: -2, key: "event_marketing" },
    { col: -1, row: -2, key: "event_craft" },
    { col:  0, row: -2, key: "event_ded_moroz" },
    { col:  1, row: -2, key: "project_defense" },
    { col:  2, row: -2, key: "awards_diploma2" },
    { col:  3, row: -2, key: "studio_vr2" },

    // Row -1 (Hero Row A — ALL REAL KIDS & EVENTS, natural cinema colors!)
    { col: -3, row: -1, key: "event_open_vr" },
    { col: -2, row: -1, key: "project_voronets2" },
    { col: -1, row: -1, key: "event_open_doors", code: "ФВ", title: "Фото и видео",       sub: "Грант 821 280 ₽ и «Улицы Победы»", rgb: [242, 112, 68]  },
    { col:  0, row: -1, key: "studio_anim",     code: "АН", title: "Анимация и 3D",      sub: "Спектакль «Осколки реальности»",   rgb: [255, 155, 40]  },
    { col:  1, row: -1, key: "studio_design2",  code: "ДЗ", title: "Дизайн",             sub: "400 000 ₽ на игру «Белый город»",  rgb: [56, 200, 255]  },
    { col:  2, row: -1, key: "project_voronets" },
    { col:  3, row: -1, key: "studio_anim2" },

    // Row 0 (Hero Row B — ALL REAL KIDS CREATING!)
    { col: -3, row:  0, key: "event_chabrets2" },
    { col: -2, row:  0, key: "event_vgik" },
    { col: -1, row:  0, key: "studio_vr",       code: "ВР", title: "VR и AR технологии", sub: "Виртуальные миры и 3D-печать",     rgb: [255, 92, 154]  },
    { col:  0, row:  0, key: "studio_sound",    code: "ЗВ", title: "Звукорежиссура",     sub: "Победы в «Мастерах звука»",        rgb: [75, 232, 122]  },
    { col:  1, row:  0, key: "studio_music",    code: "ЭЛ", title: "Электронная музыка", sub: "Саунд-дизайн и «Культурный знак»", rgb: [255, 212, 60]  },
    { col:  2, row:  0, key: "awards_diploma1" },
    { col:  3, row:  0, key: "event_alekseevka" },

    // Row +1
    { col: -3, row:  1, key: "studio_design" },
    { col: -2, row:  1, key: "awards_diploma3" },
    { col: -1, row:  1, key: "event_chabrets" },
    { col:  0, row:  1, key: "project_voronets2" },
    { col:  1, row:  1, key: "event_alekseevka" },
    { col:  2, row:  1, key: "event_shag" },
    { col:  3, row:  1, key: "event_vgik_talk" },

    // Row +2
    { col: -3, row:  2, key: "project_defense" },
    { col: -2, row:  2, key: "studio_anim2" },
    { col: -1, row:  2, key: "studio_vr2" },
    { col:  0, row:  2, key: "event_chabrets2" },
    { col:  1, row:  2, key: "studio_design" },
    { col:  2, row:  2, key: "awards_diploma3" },
    { col:  3, row:  2, key: "event_craft" },
  ];

  const cardPos = (c) => ({ x: c.col * STEP_X, y: c.row * STEP_Y });

  const STOPS = [
    GRID.find(g => g.code === "ФВ"),
    GRID.find(g => g.code === "АН"),
    GRID.find(g => g.code === "ДЗ"),
    GRID.find(g => g.code === "ЭЛ"),
    GRID.find(g => g.code === "ЗВ"),
    GRID.find(g => g.code === "ВР"),
  ];

  const SLOT = 5 * BEAT;   // 2.1583s per stop
  const MOVE_DUR = 0.88;   // silky liquid glass travel with camera pull-out & push-in!

  function evalDroplet(lt) {
    const kRaw = Math.floor(lt / SLOT);
    const k = clamp(kRaw, 0, 5);
    const inSlot = lt - k * SLOT;
    let x, y, vx = 0, vy = 0, settle = 1.0, travelAmt = 0.0, activeIdx = k;
    let rgb = STOPS[k].rgb;

    if (k === 0 && lt < 0.56) {
      const p0 = cardPos(STOPS[0]);
      const u = clamp01(lt / 0.56);
      const e = expoOut(u);
      x = lerp(p0.x - 180, p0.x, e);
      y = lerp(p0.y - 260, p0.y, e);
      vx = (1 - e) * 420;
      vy = (1 - e) * 620;
      settle = smoothstep(invLerp(0.24, 0.56, lt));
      travelAmt = 1 - settle;
    } else if (k > 0 && inSlot < MOVE_DUR) {
      const prev = cardPos(STOPS[k - 1]);
      const curr = cardPos(STOPS[k]);
      const u = inSlot / MOVE_DUR;
      const e = aeBellFast(u);
      // Slight curved organic trajectory between cards
      const arc = Math.sin(u * Math.PI) * 34;
      x = lerp(prev.x, curr.x, e);
      y = lerp(prev.y, curr.y, e) - arc;
      const eps = 0.015;
      const u2 = clamp01(u + eps);
      const e2 = aeBellFast(u2);
      const x2 = lerp(prev.x, curr.x, e2);
      const y2 = lerp(prev.y, curr.y, e2) - Math.sin(u2 * Math.PI) * 34;
      vx = (x2 - x) / (eps * MOVE_DUR);
      vy = (y2 - y) / (eps * MOVE_DUR);
      // Bell-shaped travel intensity: 0 at start -> 1 at peak mid-glide -> 0 on settle
      travelAmt = Math.sin(u * Math.PI);
      settle = u < 0.45 ? 1 - smoothstep(u / 0.45) : smoothstep((u - 0.56) / 0.44);
      activeIdx = u < 0.52 ? k - 1 : k;
      const cA = STOPS[k - 1].rgb, cB = STOPS[k].rgb;
      rgb = [lerp(cA[0], cB[0], e), lerp(cA[1], cB[1], e), lerp(cA[2], cB[2], e)];
    } else {
      const p = cardPos(STOPS[k]);
      x = p.x;
      y = p.y;
      settle = 1.0;
      travelAmt = 0.0;
    }
    return { x, y, vx, vy, settle, travelAmt, activeIdx, rgb };
  }

  const lensCanvas = document.createElement("canvas");
  lensCanvas.width = W;
  lensCanvas.height = H;
  const lensCtx = lensCanvas.getContext("2d");

  const rimCanvas = document.createElement("canvas");
  rimCanvas.width = W;
  rimCanvas.height = H;
  const rimCtx = rimCanvas.getContext("2d");

  function drawContactSheet(ctx, cam, mode, focusStop, settle, aud) {
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, 0);

    // Subtle track-reactive crosshairs / micro-equalizer sparks in black gutters (dither pass only)
    if (mode === "dither") {
      for (let r = -3; r <= 3; r++) {
        for (let c = -4; c <= 4; c++) {
          const gx = (c + 0.5) * STEP_X;
          const gy = (r + 0.5) * STEP_Y;
          const bi = Math.abs(c * 3 + r * 5) % 24;
          const bv = aud ? aud.bands[bi] : 0.25;
          const a = 0.14 + bv * 0.34;
          const s = 3.5 + bv * 4.5;
          ctx.strokeStyle = `rgba(255,255,255,${a})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(gx - s, gy);
          ctx.lineTo(gx + s, gy);
          ctx.moveTo(gx, gy - s);
          ctx.lineTo(gx, gy + s);
          ctx.stroke();
        }
      }
    }

    for (const item of GRID) {
      const pos = cardPos(item);
      if (Math.abs(pos.x - cam.x) > 1950 || Math.abs(pos.y - cam.y) > 1450) continue;

      const isFocused = (focusStop && item === focusStop);
      const liftScale = (mode === "clear" && isFocused) ? lerp(1.0, 1.045, settle) : (mode === "clear" ? 1.03 : 1.0);
      const cornerRad = mode === "clear" ? 20 : 18;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.scale(liftScale, liftScale);

      ctx.save();
      roundRectPath(ctx, -CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, cornerRad);
      ctx.fillStyle = "#060608";
      ctx.fill();
      ctx.clip();

      const img = (mode === "dither")
        ? (cache.dithers[item.key] || cache.images[item.key + "_card"])
        : (cache.images[item.key + "_card"] || cache.images[item.key]);

      if (img) {
        drawCover(ctx, img, -CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, mode === "clear" ? 1.06 : 1.02, 0, -0.02);
      }

      if (mode === "dither") {
        // Authentic Reelfolio Loupe radial depth fade: edge cards darken smoothly into pure black!
        const dist = Math.hypot((pos.x - cam.x) / 1080, (pos.y - cam.y) / 760);
        const depthFade = clamp(dist * dist * 0.56, 0, 0.78);
        ctx.fillStyle = `rgba(0,0,0,${0.12 + depthFade})`;
        ctx.fillRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H);
      }
      ctx.restore();

      // Notice: NO hard white stroke on dithered inactive cards — matches real Reelfolio Loupe!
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
      const uAll = clamp01(lt / DUR);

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

      // SIGNATURE REELFOLIO LOUPE CAMERA:
      //  - Zooms OUT (~0.76x, showing ~5.5 cols) + subtle ~3° diagonal tilt while traveling!
      //  - Zooms IN (~1.24x, centered portrait card ~58% frame height + 2 neighbors + upright 0° tilt) when settled!
      const dropLag = evalDroplet(Math.max(0, lt - 0.09));
      const settledZoom = 1.24 + aud.bass * 0.014;
      const travelZoom = 0.76;
      const camZoom = logLerp(settledZoom, travelZoom, smoothstep(drop.travelAmt)) * inScale;
      const travelTilt = clamp(-drop.vx * 0.000038, -0.052, 0.052) * smoothstep(drop.travelAmt);

      const fl = camFloat(t, 0.72);
      const cam = {
        x: lerp(drop.x, dropLag.x, 0.42) + fl.dx * 0.55,
        y: lerp(drop.y, dropLag.y, 0.42) + lerp(36, 0, drop.travelAmt) + fl.dy * 0.55,
        zoom: camZoom * fl.dZoom,
        roll: travelTilt + fl.dRoll * 0.65,
      };

      // Pure deep black darkroom ground (authentic Reelfolio Loupe!)
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalAlpha = inAlpha * exitFade;
      ctx.translate(exitX, 0);

      // Soft wide track-reactive ambient color wash behind sheet
      const [rr, gg, bb] = drop.rgb;
      const amb = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 1280);
      amb.addColorStop(0, `rgba(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)},${0.13 + aud.bass * 0.11})`);
      amb.addColorStop(0.55, `rgba(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)},0.03)`);
      amb.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = amb;
      ctx.fillRect(0, 0, W, H);

      // PASS 1: Coarse Bayer-Dithered Contact Sheet with Radial Depth Fade
      drawContactSheet(ctx, cam, "dither", stop, drop.settle, aud);

      // Subtle Pink/Accent Pixelized Aura Zones softly shimmering in the dark margins (ZERO equalizer!)
      drawPixelAuraZones(ctx, { x: cam.x * 0.04, y: cam.y * 0.04, zoom: 1.0, roll: cam.roll * 0.3 }, t, {
        alpha: 0.42,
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
        seed: 3.7, alpha: 0.52, dotStep: 4, audioBoost: aud.bass,
      });
      drawHalftoneStar3D(ctx, W - 118, H - 150, 52, t, {
        seed: 8.2, alpha: 0.52, dotStep: 4, audioBoost: aud.mid,
      });

      // PASS 2: LIQUID-GLASS LOUPE DROPLET -> SQUIRCLE -> CRISP CARD
      const sp = E.project3D(cam, drop.x, drop.y, 0);
      const speed = Math.hypot(drop.vx, drop.vy);
      // Pronounced liquid-glass droplet stretch along travel vector!
      const stretch = 1.0 + clamp(speed / 1700, 0, 0.52);
      const squash  = 1.0 / Math.sqrt(stretch);
      const velAngle = speed > 25 ? Math.atan2(drop.vy, drop.vx) : -0.45;

      const morphToCard = smoothstep(invLerp(0.28, 0.92, drop.settle));
      const cardScreenW = CARD_W * cam.zoom * 1.045;
      const cardScreenH = CARD_H * cam.zoom * 1.045;
      const baseDropR = 162 * cam.zoom;

      const drawLensShape = (c, expand = 0) => {
        c.save();
        c.translate(sp.x, sp.y);
        if (morphToCard < 0.995) c.rotate(velAngle * (1 - morphToCard));
        const rx = lerp(baseDropR * stretch, cardScreenW * 0.5, morphToCard) + expand;
        const ry = lerp(baseDropR * squash,  cardScreenH * 0.5, morphToCard) + expand;
        // Authentic squircle relaxation: oval -> extra-rounded squircle -> sleek card corner!
        const squircleR = lerp(Math.min(rx, ry), 22 * cam.zoom, Math.pow(morphToCard, 1.35));
        roundRectPath(c, -rx, -ry, rx * 2, ry * 2, squircleR);
        c.restore();
      };

      // Soft elevated drop shadow under the liquid glass lens
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.92)";
      ctx.shadowBlur = lerp(48, 62, morphToCard);
      ctx.shadowOffsetY = lerp(22, 26, morphToCard);
      ctx.fillStyle = "#000000";
      drawLensShape(ctx, -2);
      ctx.fill();
      resetShadow(ctx);
      ctx.restore();

      // 2A. Convex Glass Rim Refraction Layer (magnified bent pixels around outer 18–26px!)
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
      drawContactSheet(rimCtx, rimCam, "clear", stop, drop.settle, aud);
      rimCtx.restore();

      // 2B. Crisp Core Magnified Interior Layer (inset inside the refractive glass rim!)
      const rimThickness = lerp(24, 12, morphToCard) * cam.zoom;
      lensCtx.clearRect(0, 0, W, H);
      lensCtx.save();
      // First paint the refracted edge ring across the full lens
      lensCtx.drawImage(rimCanvas, 0, 0);

      // Now composite the crystal-clear magnified center over the interior
      lensCtx.save();
      drawLensShape(lensCtx, -rimThickness);
      lensCtx.clip();
      const coreCam = {
        x: cam.x + (drop.x - cam.x) * 0.02,
        y: cam.y + (drop.y - cam.y) * 0.02,
        zoom: cam.zoom * lerp(1.10, 1.015, morphToCard),
        roll: cam.roll,
      };
      drawContactSheet(lensCtx, coreCam, "clear", stop, drop.settle, aud);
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

      // 2C. Vivid Optical RGB Chromatic Dispersion Fringe (strongest during droplet-to-squircle morph!)
      const morphPeak = Math.sin(morphToCard * Math.PI); // peaks during landing morph!
      const dispAmp = lerp(5.2, 2.2, morphToCard) + morphPeak * 3.8;
      const dispAlpha = lerp(0.74, 0.34, morphToCard) + morphPeak * 0.22;

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      // Cyan/Blue outer fringe
      ctx.save();
      ctx.translate(-dispAmp, -dispAmp * 0.42);
      drawLensShape(ctx, 1.5);
      ctx.strokeStyle = `rgba(62, 236, 255, ${clamp01(dispAlpha * 0.78)})`;
      ctx.lineWidth = lerp(4.2, 2.0, morphToCard);
      ctx.stroke();
      ctx.restore();
      // Warm Red/Amber opposite fringe (distinct Reelfolio dispersion look!)
      ctx.save();
      ctx.translate(dispAmp, dispAmp * 0.42);
      drawLensShape(ctx, 1.5);
      ctx.strokeStyle = `rgba(255, 76, 98, ${clamp01(dispAlpha * 0.82)})`;
      ctx.lineWidth = lerp(4.2, 2.0, morphToCard);
      ctx.stroke();
      ctx.restore();
      // Subtle top-rim glass specular catchlight
      drawLensShape(ctx, 0);
      ctx.strokeStyle = `rgba(255, 255, 255, ${lerp(0.84, 0.44, morphToCard)})`;
      ctx.lineWidth = lerp(2.4, 1.4, morphToCard);
      ctx.stroke();
      ctx.restore();

      // PASS 3: Authentic Minimal Reelfolio Caption Directly Below Card (fades in ONLY once settled!)
      const metaAlpha = smoothstep(invLerp(0.70, 0.96, drop.settle));
      if (metaAlpha > 0.01) {
        const leftX = sp.x - cardScreenW * 0.5;
        const rightX = sp.x + cardScreenW * 0.5;
        const metaY = sp.y + cardScreenH * 0.5 + 24;
        const slideY = 10 * (1 - metaAlpha);

        ctx.save();
        ctx.globalAlpha = metaAlpha;

        // Soft invisible gradient shadow behind text ONLY so letters stay razor-crisp over dithered bottom row
        const tg = ctx.createRadialGradient(sp.x, metaY + 34, 40, sp.x, metaY + 34, cardScreenW * 0.82);
        tg.addColorStop(0, "rgba(0,0,0,0.88)");
        tg.addColorStop(0.68, "rgba(0,0,0,0.62)");
        tg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = tg;
        ctx.fillRect(leftX - 80, metaY - 18, cardScreenW + 160, 128);

        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = '700 34px "Golos Text", "Bahnschrift", sans-serif';
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(stop.title, leftX, metaY + slideY);

        ctx.font = '500 21px "Golos Text", sans-serif';
        ctx.fillStyle = "rgba(195, 200, 212, 0.80)";
        ctx.fillText(stop.sub, leftX, metaY + 44 + slideY);

        ctx.textAlign = "right";
        ctx.font = '600 24px "JetBrains Mono", monospace';
        ctx.fillStyle = "rgba(210, 214, 224, 0.78)";
        ctx.fillText(`0${drop.activeIdx + 1} / 06`, rightX, metaY + 6 + slideY);
        ctx.restore();
      }

      drawDust3D(ctx, cam, t, "230,238,255", 0.35);
      ctx.restore();

      const velBlurX = clamp(-drop.vx * 0.008, -22, 22);
      const velBlurY = clamp(-drop.vy * 0.008, -22, 22);
      return {
        zoomBlur: uIn < 1 ? 0.05 * (1 - expoOut(uIn)) : 0,
        dirBlurX: velBlurX + (uExit > 0 ? -34 * pow4In(uExit) : 0),
        dirBlurY: velBlurY,
        chroma: (uIn < 1 ? 4.0 * (1 - expoOut(uIn)) : 0) + (uExit > 0 ? 5.0 * pow4In(uExit) : clamp(speed / 950, 0, 2.2)),
        pixelate: Math.max(inPix, exitPix),
        bloom: 0.22,
        vignette: 0.42,
      };
    }
  });
})();
