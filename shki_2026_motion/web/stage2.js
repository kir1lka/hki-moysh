/* ============================================================================
 * ACT 2 (13.9121s – 27.7251s | Bars 8–16 | House Beat 1) — MASTER v2
 * REELFOLIO "LOUPE" — ЖИВЫЕ ФОТО ДЕТЕЙ И МЕРОПРИЯТИЙ ШКИ (БЕЗ ПУСТЫХ СТУДИЙ!)
 *   - ALL 6 Hero Cards are vibrant real photos of KIDS CREATING & EVENTS from Z:\ archive!
 *   - MUCH BIGGER hero card size (520x610, filling ~72% of screen height!)
 *   - ZERO empty studio chairs, ZERO tiny avatar bubble clutter, ZERO dots/slashes!
 *   - Ultra-smooth continuous ambient glow (ZERO jumping background ball!)
 *   - Silky pixelization transitions entering from Act 1 & exiting into Act 3!
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T, BEAT,
    clamp, clamp01, lerp, invLerp, logLerp,
    aeBellFast, aeBellSoft, smoothstep,
    pow2In, pow4In, pow4Out, expoOut,
    applyLayer3D, resetShadow, roundRectPath, drawCover, drawDust3D, cache
  } = E;

  const T0 = T.ACT2;   // 13.9121s (Bar 8)
  const T1 = T.ACT3;   // 27.7251s (Bar 16)
  const DUR = T1 - T0; // 13.8130s

  // MUCH BIGGER Cards so kids' faces & creative work shine large & crisp!
  const CARD_W = 510;
  const CARD_H = 595;
  const GAP_X = 76;
  const GAP_Y = 72;
  const STEP_X = CARD_W + GAP_X; // 586
  const STEP_Y = CARD_H + GAP_Y; // 667

  // Infinite 5x5 contact sheet — 100% real kids, workshops, events, diplomas & live creativity!
  const GRID = [
    // Row -2 (top bleed)
    { col: -2, row: -2, key: "event_marketing" },
    { col: -1, row: -2, key: "event_craft" },
    { col:  0, row: -2, key: "event_ded_moroz" },
    { col:  1, row: -2, key: "project_defense" },
    { col:  2, row: -2, key: "awards_diploma2" },

    // Row -1 (Hero Row A — ALL REAL KIDS CREATING!)
    { col: -2, row: -1, key: "shki_hall_vr" },
    { col: -1, row: -1, key: "studio_photo2",   code: "ФВ", title: "Фото и видео",       sub: "Грант 821 280 ₽ и «Улицы Победы»", rgb: [165, 110, 255] },
    { col:  0, row: -1, key: "studio_anim",     code: "АН", title: "Анимация и 3D",      sub: "Спектакль «Осколки реальности»",   rgb: [255, 155, 40]  },
    { col:  1, row: -1, key: "studio_design2",  code: "ДЗ", title: "Дизайн",             sub: "400 000 ₽ на игру «Белый город»",  rgb: [56, 200, 255]  },
    { col:  2, row: -1, key: "project_voronets" },

    // Row 0 (Hero Row B — ALL REAL KIDS CREATING!)
    { col: -2, row:  0, key: "event_vgik" },
    { col: -1, row:  0, key: "studio_vr",       code: "ВР", title: "VR и AR технологии", sub: "Виртуальные миры и 3D-печать",     rgb: [255, 105, 160] },
    { col:  0, row:  0, key: "studio_sound",    code: "ЗВ", title: "Звукорежиссура",     sub: "Победы в «Мастерах звука»",        rgb: [75, 232, 122]  },
    { col:  1, row:  0, key: "studio_music",    code: "ЭЛ", title: "Электронная музыка", sub: "Саунд-дизайн и «Культурный знак»", rgb: [255, 212, 60]  },
    { col:  2, row:  0, key: "awards_diploma1" },

    // Row +1
    { col: -2, row:  1, key: "event_open_doors" },
    { col: -1, row:  1, key: "event_chabrets" },
    { col:  0, row:  1, key: "project_voronets2" },
    { col:  1, row:  1, key: "event_alekseevka" },
    { col:  2, row:  1, key: "event_shag" },

    // Row +2
    { col: -2, row:  2, key: "studio_anim2" },
    { col: -1, row:  2, key: "studio_vr2" },
    { col:  0, row:  2, key: "event_chabrets2" },
    { col:  1, row:  2, key: "studio_photo" },
    { col:  2, row:  2, key: "awards_diploma3" },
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
  const MOVE_DUR = 0.82;   // extra silky liquid roll!

  function evalDroplet(lt) {
    const kRaw = Math.floor(lt / SLOT);
    const k = clamp(kRaw, 0, 5);
    const inSlot = lt - k * SLOT;
    let x, y, vx = 0, vy = 0, settle = 1.0, activeIdx = k;
    let rgb = STOPS[k].rgb;

    if (k === 0 && lt < 0.50) {
      const p0 = cardPos(STOPS[0]);
      const u = clamp01(lt / 0.50);
      const e = expoOut(u);
      x = p0.x;
      y = lerp(p0.y - 320, p0.y, e);
      vy = (1 - e) * 780;
      settle = smoothstep(invLerp(0.18, 0.50, lt));
    } else if (k > 0 && inSlot < MOVE_DUR) {
      const prev = cardPos(STOPS[k - 1]);
      const curr = cardPos(STOPS[k]);
      const u = inSlot / MOVE_DUR;
      const e = aeBellFast(u);
      x = lerp(prev.x, curr.x, e);
      y = lerp(prev.y, curr.y, e);
      const eps = 0.015;
      const e2 = aeBellFast(clamp01(u + eps));
      vx = (lerp(prev.x, curr.x, e2) - x) / (eps * MOVE_DUR);
      vy = (lerp(prev.y, curr.y, e2) - y) / (eps * MOVE_DUR);
      settle = u < 0.5 ? 1 - smoothstep(u * 2.2) : smoothstep((u - 0.52) / 0.48);
      activeIdx = u < 0.52 ? k - 1 : k;
      // Smooth continuous RGB color blend so background NEVER snaps!
      const cA = STOPS[k - 1].rgb, cB = STOPS[k].rgb;
      rgb = [lerp(cA[0], cB[0], e), lerp(cA[1], cB[1], e), lerp(cA[2], cB[2], e)];
    } else {
      const p = cardPos(STOPS[k]);
      x = p.x;
      y = p.y;
      settle = 1.0;
    }
    return { x, y, vx, vy, settle, activeIdx, rgb };
  }

  const lensCanvas = document.createElement("canvas");
  lensCanvas.width = W;
  lensCanvas.height = H;
  const lensCtx = lensCanvas.getContext("2d");

  function drawContactSheet(ctx, cam, mode, focusStop, settle) {
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, 0);

    if (mode === "dither") {
      ctx.fillStyle = "rgba(255,255,255,0.20)";
      for (let r = -3; r <= 3; r++) {
        for (let c = -3; c <= 3; c++) {
          ctx.beginPath();
          ctx.arc((c + 0.5) * STEP_X, (r + 0.5) * STEP_Y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    for (const item of GRID) {
      const pos = cardPos(item);
      if (Math.abs(pos.x - cam.x) > 1650 || Math.abs(pos.y - cam.y) > 1250) continue;

      const isFocused = (focusStop && item === focusStop);
      const liftScale = (mode === "clear" && isFocused) ? lerp(1.0, 1.055, settle) : (mode === "clear" ? 1.035 : 1.0);

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.scale(liftScale, liftScale);

      if (mode === "clear" && isFocused) {
        ctx.shadowColor = "rgba(0,0,0,0.78)";
        ctx.shadowBlur = 46;
        ctx.shadowOffsetY = 20;
      }

      ctx.save();
      roundRectPath(ctx, -CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 18);
      ctx.fillStyle = "#0e0e11";
      ctx.fill();
      resetShadow(ctx);
      ctx.clip();

      const img = (mode === "dither")
        ? (cache.dithers[item.key] || cache.images[item.key + "_card"])
        : (cache.images[item.key + "_card"] || cache.images[item.key]);

      if (img) {
        drawCover(ctx, img, -CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, mode === "clear" ? 1.06 : 1.01, 0, 0);
      }

      if (mode === "dither") {
        const dist = Math.hypot(pos.x - cam.x, pos.y - cam.y);
        const fade = clamp(dist / 1400, 0, 0.65);
        ctx.fillStyle = `rgba(7,7,8,${0.22 + fade * 0.55})`;
        ctx.fillRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H);
      }
      ctx.restore();

      ctx.strokeStyle = mode === "clear" ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.09)";
      ctx.lineWidth = mode === "clear" ? 2.0 : 1.0;
      roundRectPath(ctx, -CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 18);
      ctx.stroke();

      ctx.restore();
    }
    ctx.restore();
  }

  E.registerStage({
    name: "act2_loupe",
    t0: T0,
    t1: T1,
    draw(ctx, t) {
      const lt = t - T0;
      const uAll = clamp01(lt / DUR);

      const uIn = invLerp(T0, T0 + 0.44, t);
      const inScale = lerp(0.82, 1.0, expoOut(uIn));
      const inAlpha = lerp(0.22, 1.0, expoOut(uIn));
      const inPix = 1 + 38 * pow2In(1 - uIn);

      const uExit = invLerp(T1 - 0.36, T1, t);
      const exitX = -240 * pow4In(uExit);
      const exitFade = 1 - smoothstep(invLerp(T1 - 0.34, T1, t));
      const exitPix = 1 + 38 * pow2In(uExit);

      const drop = evalDroplet(lt);
      const stop = STOPS[drop.activeIdx];

      // Extra smooth damped camera inertia (no jittery kick jerk!)
      const dropLag = evalDroplet(Math.max(0, lt - 0.10));
      const cam = {
        x: lerp(drop.x, dropLag.x, 0.48),
        y: lerp(drop.y, dropLag.y, 0.48) + 46,
        zoom: logLerp(1.16, 1.22, aeBellSoft(uAll)) * inScale,
        roll: clamp(-drop.vx * 0.000014, -0.020, 0.020),
      };

      ctx.fillStyle = "#070708";
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalAlpha = inAlpha * exitFade;
      ctx.translate(exitX, 0);

      // Ultra-soft wide continuous color wash (ZERO hard jumping ball!)
      const [rr, gg, bb] = drop.rgb;
      const amb = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1300);
      amb.addColorStop(0, `rgba(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)},0.16)`);
      amb.addColorStop(0.65, `rgba(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)},0.04)`);
      amb.addColorStop(1, "rgba(7,7,8,0)");
      ctx.fillStyle = amb;
      ctx.fillRect(0, 0, W, H);

      // PASS 1: 4px Bayer-dithered contact sheet
      drawContactSheet(ctx, cam, "dither", stop, drop.settle);

      // PASS 2: Liquid-Glass Loupe Droplet
      const sp = E.project3D(cam, drop.x, drop.y, 0);
      const speed = Math.hypot(drop.vx, drop.vy);
      const stretch = 1.0 + clamp(speed / 2600, 0, 0.32);
      const squash  = 1.0 / Math.sqrt(stretch);
      const velAngle = speed > 20 ? Math.atan2(drop.vy, drop.vx) : 0;

      const morphToCard = smoothstep(invLerp(0.32, 0.90, drop.settle));
      const cardScreenW = CARD_W * cam.zoom * 1.055;
      const cardScreenH = CARD_H * cam.zoom * 1.055;
      const baseDropR = 215 * cam.zoom;

      const drawLensShape = (c, expand = 0) => {
        c.save();
        c.translate(sp.x, sp.y);
        if (morphToCard < 0.99) c.rotate(velAngle * (1 - morphToCard));
        const rx = lerp(baseDropR * stretch, cardScreenW * 0.5, morphToCard) + expand;
        const ry = lerp(baseDropR * squash,  cardScreenH * 0.5, morphToCard) + expand;
        const cornerR = lerp(Math.min(rx, ry), 20 * cam.zoom, morphToCard);
        roundRectPath(c, -rx, -ry, rx * 2, ry * 2, cornerR);
        c.restore();
      };

      lensCtx.clearRect(0, 0, W, H);
      lensCtx.save();
      drawLensShape(lensCtx, 0);
      lensCtx.clip();

      const lensCam = {
        x: cam.x + (drop.x - cam.x) * 0.03,
        y: cam.y + (drop.y - cam.y) * 0.03,
        zoom: cam.zoom * lerp(1.08, 1.02, morphToCard),
        roll: cam.roll,
      };
      drawContactSheet(lensCtx, lensCam, "clear", stop, drop.settle);

      lensCtx.save();
      lensCtx.translate(sp.x, sp.y);
      const rxNow = lerp(baseDropR * stretch, cardScreenW * 0.5, morphToCard);
      const ryNow = lerp(baseDropR * squash,  cardScreenH * 0.5, morphToCard);

      const innerRim = lensCtx.createRadialGradient(0, 0, Math.min(rxNow, ryNow) * 0.62, 0, 0, Math.max(rxNow, ryNow) * 1.08);
      innerRim.addColorStop(0, "rgba(0,0,0,0)");
      innerRim.addColorStop(0.84, "rgba(0,0,0,0.05)");
      innerRim.addColorStop(1.0, `rgba(0,0,0,${lerp(0.42, 0.14, morphToCard)})`);
      lensCtx.fillStyle = innerRim;
      lensCtx.fillRect(-rxNow - 40, -ryNow - 40, rxNow * 2 + 80, ryNow * 2 + 80);

      const spec = lensCtx.createLinearGradient(-rxNow, -ryNow, rxNow * 0.35, ryNow * 0.35);
      spec.addColorStop(0.0, `rgba(255,255,255,${lerp(0.36, 0.14, morphToCard)})`);
      spec.addColorStop(0.28, "rgba(255,255,255,0.04)");
      spec.addColorStop(1.0, "rgba(255,255,255,0)");
      lensCtx.fillStyle = spec;
      lensCtx.fillRect(-rxNow - 20, -ryNow - 20, rxNow * 2 + 40, ryNow * 2 + 40);
      lensCtx.restore();
      lensCtx.restore();

      ctx.drawImage(lensCanvas, 0, 0);

      // Crisp RGB Chromatic Dispersion Rim
      const dispAlpha = lerp(0.58, 0.24, morphToCard);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.save();
      ctx.translate(-3.0, -1.2);
      drawLensShape(ctx, 1.5);
      ctx.strokeStyle = `rgba(76, 242, 255, ${dispAlpha * 0.70})`;
      ctx.lineWidth = lerp(3.0, 1.6, morphToCard);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(3.0, 1.2);
      drawLensShape(ctx, 1.5);
      ctx.strokeStyle = `rgba(255, 75, 128, ${dispAlpha * 0.70})`;
      ctx.lineWidth = lerp(3.0, 1.6, morphToCard);
      ctx.stroke();
      ctx.restore();
      drawLensShape(ctx, 0);
      ctx.strokeStyle = `rgba(255, 255, 255, ${lerp(0.76, 0.42, morphToCard)})`;
      ctx.lineWidth = lerp(2.2, 1.4, morphToCard);
      ctx.stroke();
      ctx.restore();

      // PASS 3: Larger, ultra-clean Reelfolio Caption Below Focused Card (ZERO dots, ZERO slashes!)
      const metaAlpha = smoothstep(invLerp(0.32, 0.85, drop.settle));
      if (metaAlpha > 0.01) {
        const leftX = sp.x - cardScreenW * 0.5;
        const rightX = sp.x + cardScreenW * 0.5;
        const metaY = sp.y + cardScreenH * 0.5 + 26;
        const slideY = 12 * (1 - metaAlpha);
        const accentHex = `rgb(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)})`;

        ctx.save();
        ctx.globalAlpha = metaAlpha;

        ctx.fillStyle = "rgba(7,7,8,0.92)";
        roundRectPath(ctx, leftX - 24, metaY - 12 + slideY, cardScreenW + 48, 108, 12);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.lineWidth = 1.2;
        roundRectPath(ctx, leftX - 24, metaY - 12 + slideY, cardScreenW + 48, 108, 12);
        ctx.stroke();

        ctx.fillStyle = accentHex;
        roundRectPath(ctx, leftX - 24, metaY + 2 + slideY, 5, 80, 2);
        ctx.fill();

        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = '800 38px "Golos Text", "Bahnschrift", sans-serif';
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(stop.title, leftX - 4, metaY + 2 + slideY);

        ctx.font = '600 22px "Golos Text", sans-serif';
        ctx.fillStyle = "rgba(242,239,233,0.82)";
        ctx.fillText(stop.sub, leftX - 4, metaY + 52 + slideY);

        ctx.textAlign = "right";
        ctx.font = '700 26px "JetBrains Mono", monospace';
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(`0${drop.activeIdx + 1} / 06`, rightX + 6, metaY + 8 + slideY);
        ctx.restore();
      }

      drawDust3D(ctx, cam, t, "230,238,255", 0.45);
      ctx.restore();

      const velBlurX = clamp(-drop.vx * 0.008, -20, 20);
      const velBlurY = clamp(-drop.vy * 0.008, -20, 20);
      return {
        zoomBlur: uIn < 1 ? 0.05 * (1 - expoOut(uIn)) : 0,
        dirBlurX: velBlurX + (uExit > 0 ? -34 * pow4In(uExit) : 0),
        dirBlurY: velBlurY,
        chroma: (uIn < 1 ? 4.0 * (1 - expoOut(uIn)) : 0) + (uExit > 0 ? 5.0 * pow4In(uExit) : clamp(speed / 1100, 0, 1.8)),
        pixelate: Math.max(inPix, exitPix),
        bloom: 0.24,
        vignette: 0.40,
      };
    }
  });
})();
