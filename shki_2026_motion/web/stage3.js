/* ============================================================================
 * ACT 3 (27.7251s – 41.5380s | Bars 16–24 | Sub-Bass Riser -> Pre-Drop Breath!) — MASTER v3
 *   3A (27.73–34.63s | Bars 16–20): FULL-COLOR PIN 2 ("Grid Displacement Effect")!
 *   3B (34.63–38.95s): Smooth Photo Strobe (replaced studio_photo2!) ->
 *                      ORGANICALLY SCATTERED 3D Photo Dome (no rigid 4x4 grid!)
 *                      + proper Russian declension (СОБЫТИЕ/СОБЫТИЯ/СОБЫТИЙ)
 *   3C (38.95–41.54s | 2.59s LONGER HOLD!): Live Track-Reactive Stillness Before
 *                      Climax (Radial EQ + Wave Ribbons + Halftone 3D Stars) ->
 *                      Pixel Implosion -> DROP 1 at exact 41.5380s!
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T, BAR, BEAT, barT, beatPulse,
    clamp, clamp01, lerp, invLerp, logLerp,
    aeBellSoft, smoothstep,
    pow2In, pow3In, pow4In, pow4Out, expoOut,
    applyLayer3D, camFloat, roundRectPath, drawCover, hash1,
    ruPlural, getAudio, drawHalftoneStar3D, drawPixelAuraZones, cache
  } = E;

  const T0 = T.ACT3;                    // 27.7251s (Bar 16)
  const T_B20 = barT(20);               // 34.6316s (Bar 20)
  const T_STILL = T.STILL - 2 * BEAT;   // 38.9481s (+0.86s LONGER stillness hold before DROP 1!)
  const T1 = T.DROP1;                   // 41.5380s (Bar 24 — MASSIVE DROP 1 locked to beat!)

  // 4 FULL-COLOR Hero Milestones (1 FULL BAR = 1.727s each)
  const PIN2_BEATS = [
    { key: "event_vgik_talk",  month: "ФЕВРАЛЬ", title: "МАСТЕРА ВГИК В ШКИ",   sub: "Творческая встреча и мастер-класс" },
    { key: "project_voronets", month: "АПРЕЛЬ",  title: "КОМИКС «ВОРОНЕЦ»",     sub: "Авторская презентация студийцев" },
    { key: "project_defense",  month: "МАЙ",     title: "ЗАЩИТА ПРОЕКТОВ",      sub: "Итоговые работы студийцев ШКИ" },
    { key: "event_chabrets",   month: "ИЮЛЬ",    title: "ФЕСТИВАЛЬ «ЧАБРЕЦ»",   sub: "Творческая площадка всего округа" },
  ];

  const colorPlate = document.createElement("canvas");
  colorPlate.width = 1600;
  colorPlate.height = 900;
  const colorCtx = colorPlate.getContext("2d", { alpha: false });

  // =========================================================================
  // 3A: 27.725s – 34.632s — FULL-COLOR Grid Displacement + Big Readable Text!
  // =========================================================================
  function draw3A(ctx, t) {
    const lt = t - T0;
    const uAll = clamp01(lt / (T_B20 - T0));
    const uIn = invLerp(T0, T0 + 0.40, t);
    const inX = 220 * (1 - pow4Out(uIn));
    const inAlpha = lerp(0.30, 1.0, pow4Out(uIn));
    const inPix = 1 + 38 * pow2In(1 - uIn);

    const slotDur = BAR;
    const idx = clamp(Math.floor(lt / slotDur), 0, PIN2_BEATS.length - 1);
    const slotT = lt - idx * slotDur;
    const slotU = slotT / slotDur;
    const item = PIN2_BEATS[idx];
    const kick = beatPulse(t, 64, 0.16);

    const cutInPix  = 1 + 30 * pow2In(clamp01(1 - slotT / 0.26));
    const cutOutPix = 1 + 30 * pow2In(clamp01((slotT - (slotDur - 0.24)) / 0.24));

    ctx.fillStyle = "#060608";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha;
    ctx.translate(inX, 0);

    colorCtx.fillStyle = "#060608";
    colorCtx.fillRect(0, 0, 1600, 900);
    const img = cache.images[item.key];
    if (img) {
      colorCtx.save();
      colorCtx.filter = "contrast(110%) saturate(112%)";
      drawCover(colorCtx, img, 0, 0, 1600, 900, lerp(1.04, 1.14, aeBellSoft(slotU)), (idx % 2 === 0 ? -0.015 : 0.015) * slotU, -0.04);
      colorCtx.filter = "none";
      colorCtx.restore();
      const mg = colorCtx.createRadialGradient(800, 450, 320, 800, 450, 860);
      mg.addColorStop(0, "rgba(6,6,8,0)");
      mg.addColorStop(0.75, "rgba(6,6,8,0.18)");
      mg.addColorStop(1.0, "rgba(6,6,8,0.88)");
      colorCtx.fillStyle = mg;
      colorCtx.fillRect(0, 0, 1600, 900);
    }

    const step10 = Math.floor(t * 10);
    const cols = 16, rows = 9;
    const bw = 1600 / cols, bh = 900 / rows;
    const dispStrength = (0.28 + 0.52 * kick + (slotU < 0.20 ? (1 - slotU / 0.20) * 1.1 : 0));

    const fl = camFloat(t, 0.90);
    const cam = {
      x: lerp(-24, 24, idx / 3) + fl.dx * 0.65,
      y: lerp(12, -14, uAll) + fl.dy * 0.65,
      zoom: logLerp(1.04, 1.12, aeBellSoft(uAll)) * fl.dZoom,
      roll: (idx % 2 === 0 ? 1 : -1) * 0.010 * (1 - slotU * 0.4) + fl.dRoll * 0.7,
    };

    ctx.save();
    applyLayer3D(ctx, cam, 0, -28, 0);
    const ox = -800, oy = -450;
    ctx.drawImage(colorPlate, ox, oy);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const h = hash1(r * 73 + c * 19 + step10 * 11.7 + idx * 5);
        const edgeDist = Math.hypot((c - cols / 2) / (cols / 2), (r - rows / 2) / (rows / 2));
        const prob = 0.10 + edgeDist * 0.18 + kick * 0.10;
        if (h < prob) {
          const spanC = h < prob * 0.35 ? 2 : 1;
          const spanR = h < prob * 0.25 ? 2 : 1;
          const dx = (hash1(h * 91.3) - 0.5) * 76 * dispStrength;
          const dy = (hash1(h * 47.7) - 0.5) * 42 * dispStrength;
          const sx = c * bw, sy = r * bh;
          const sw = Math.min(1600 - sx, bw * spanC);
          const sh = Math.min(900 - sy, bh * spanR);
          ctx.drawImage(colorPlate, sx, sy, sw, sh, ox + sx + dx, oy + sy + dy, sw, sh);
          if (h < prob * 0.38) {
            ctx.strokeStyle = "rgba(255,255,255,0.26)";
            ctx.lineWidth = 1;
            ctx.strokeRect(ox + sx + dx, oy + sy + dy, sw, sh);
          }
        }
      }
    }
    ctx.restore();

    // Lower-Third Editorial Title Block
    const uTxt = clamp01(slotT / 0.24);
    const txSlide = 42 * (1 - pow4Out(uTxt));
    ctx.save();
    const grad = ctx.createLinearGradient(0, H - 310, 0, H);
    grad.addColorStop(0, "rgba(6,6,8,0)");
    grad.addColorStop(0.45, "rgba(6,6,8,0.88)");
    grad.addColorStop(1, "rgba(6,6,8,0.98)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, H - 310, W, 310);

    ctx.fillStyle = "#FFFFFF";
    roundRectPath(ctx, 88 + txSlide, H - 234, 196, 44, 6);
    ctx.fill();
    ctx.font = '800 22px "Golos Text", sans-serif';
    ctx.fillStyle = "#060608";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(item.month, 88 + 98 + txSlide, H - 212);

    ctx.textAlign = "left";
    ctx.font = '800 78px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(item.title, 88 + txSlide, H - 134);

    ctx.font = '600 32px "Golos Text", sans-serif';
    ctx.fillStyle = "rgba(245,242,236,0.90)";
    ctx.fillText(item.sub, 88 + txSlide, H - 62);
    ctx.restore();

    ctx.restore();

    return {
      dirBlurX: uIn < 1 ? -30 * (1 - pow4Out(uIn)) : 0,
      chroma: 1.4 + kick * 1.8 + (uIn < 1 ? 3.5 * (1 - pow4Out(uIn)) : 0),
      pixelate: Math.max(inPix, cutInPix, cutOutPix),
      bloom: 0.22,
      vignette: 0.36,
    };
  }

  // =========================================================================
  // 3B: 34.632s – 38.948s — Photo Strobe (NO studio_photo2!) ->
  //                         ORGANICALLY SCATTERED 3D Photo Constellation!
  // =========================================================================
  const DOME_KEYS = [
    "awards_diploma3", "studio_vr", "event_open_doors", "awards_diploma1",
    "project_voronets", "studio_anim", "event_vgik", "studio_music",
    "event_chabrets", "studio_design", "awards_diploma2", "studio_sound",
    "event_craft", "project_voronets2", "event_marketing", "event_alekseevka",
  ];

  // Hand-crafted + seeded organic 3D scatter (varied sizes, random tilt, depth layers, non-grid!)
  const SCATTER_LAYOUT = [
    { x: -790, y: -360, z:  110, sc: 1.08, tilt: -0.14, order: 0  },
    { x:  690, y: -330, z:  145, sc: 1.02, tilt:  0.16, order: 3  },
    { x: -240, y: -410, z:  -45, sc: 0.94, tilt:  0.07, order: 6  },
    { x:  295, y: -375, z:   55, sc: 0.88, tilt: -0.09, order: 1  },
    { x: -840, y:   25, z:   85, sc: 1.12, tilt:  0.11, order: 4  },
    { x:  830, y:   60, z:  125, sc: 1.06, tilt: -0.12, order: 7  },
    { x: -465, y: -155, z: -120, sc: 0.82, tilt: -0.06, order: 10 },
    { x:  495, y: -145, z:  -95, sc: 0.85, tilt:  0.08, order: 13 },
    { x: -490, y:  210, z:  -75, sc: 0.86, tilt:  0.10, order: 2  },
    { x:  460, y:  245, z:  -50, sc: 0.84, tilt: -0.08, order: 8  },
    { x: -765, y:  375, z:  135, sc: 1.04, tilt: -0.15, order: 5  },
    { x:  745, y:  385, z:  115, sc: 1.10, tilt:  0.13, order: 9  },
    { x: -165, y:  415, z:   35, sc: 0.96, tilt: -0.05, order: 11 },
    { x:  215, y:  390, z:  -15, sc: 0.92, tilt:  0.09, order: 14 },
    { x:  -35, y: -250, z: -175, sc: 0.78, tilt: -0.04, order: 12 },
    { x:   75, y:  255, z: -155, sc: 0.80, tilt:  0.06, order: 15 },
  ];

  const DOME_SLOTS = SCATTER_LAYOUT.map((p, i) => ({
    key: DOME_KEYS[i],
    x: p.x,
    y: p.y,
    z: p.z,
    scBase: p.sc,
    tilt: p.tilt,
    enterAt: (p.order / 16) * 1.68,
  }));

  function draw3B(ctx, t) {
    const aud = getAudio(t);
    const lt = t - T_B20;
    const dur = T_STILL - T_B20;
    const strobeDur = BAR * 0.75; // 1.295s snappy 4-word strobe -> leaves ~3.02s for rich 3D dome!

    if (lt < strobeDur) {
      const nFlash = 8;
      const fIdx = clamp(Math.floor((lt / strobeDur) * nFlash), 0, nFlash - 1);
      const fu = ((lt / strobeDur) * nFlash) - fIdx;
      const key = DOME_KEYS[fIdx % DOME_KEYS.length];
      const img = cache.images[key];
      const roll = (fIdx % 2 === 0 ? 1 : -1) * 0.025;
      const zScale = logLerp(1.04, 1.18, fu);

      ctx.fillStyle = "#060608";
      ctx.fillRect(0, 0, W, H);
      if (img) {
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.rotate(roll);
        ctx.scale(zScale, zScale);
        drawCover(ctx, img, -W / 2, -H / 2, W, H, 1.0, 0, 0);
        ctx.restore();
      }
      const tickWords = ["365 ДНЕЙ", "6 СТУДИЙ", "170 СОБЫТИЙ", "ПОБЕДЫ 2026"];
      const tw = tickWords[Math.floor((lt / strobeDur) * 4) % 4];
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.fillRect(0, H / 2 - 64, W, 128);
      ctx.font = '800 80px "Golos Text", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tw, W / 2, H / 2);
      ctx.restore();

      const flashPix = 1 + 22 * pow2In(clamp01(1 - fu * 3.0));
      return {
        zoomBlur: 0.03 * (1 - fu),
        chroma: 3.5 + 2.0 * (1 - fu),
        pixelate: flashPix,
        bloom: 0.22,
        vignette: 0.36,
      };
    }

    // Organic Scattered 3D Photo Constellation!
    const dmT = lt - strobeDur;
    const dmDur = dur - strobeDur;
    const uDome = clamp01(dmT / dmDur);
    const shakeAmp = lerp(1.0, 6.5, pow2In(uDome));

    const fl = camFloat(t, 1.1);
    const cam = {
      x: Math.sin(t * 72.3) * shakeAmp + fl.dx,
      y: Math.cos(t * 88.7) * shakeAmp + fl.dy,
      zoom: logLerp(1.06, 0.78, aeBellSoft(uDome)) * fl.dZoom,
      roll: Math.sin(uDome * Math.PI) * 0.032 + fl.dRoll,
    };

    ctx.fillStyle = "#040406";
    ctx.fillRect(0, 0, W, H);

    // Organic Pink/Cobalt Pixelized Aura Zones behind scattered 3D photos (ZERO equalizer!)
    drawPixelAuraZones(ctx, cam, t, {
      alpha: 0.72,
      cell: 18,
      worldZ: -200,
    });

    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, -280);
    ctx.strokeStyle = `rgba(92, 225, 230, ${0.12 + 0.14 * uDome})`;
    ctx.lineWidth = 1.2;
    for (let r = 240; r <= 1200; r += 210) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Painter's sort back-to-front by Z so deeper cards tuck cleanly behind foreground cards!
    const sorted = [...DOME_SLOTS].sort((a, b) => a.z - b.z);
    for (let i = 0; i < sorted.length; i++) {
      const s = sorted[i];
      if (dmT < s.enterAt) continue;
      const u = clamp01((dmT - s.enterAt) / 0.28);
      const sc = lerp(1.52, 1.0, expoOut(u)) * s.scBase;
      const a = clamp01(u * 2.6);
      const cw = 380, ch = 232;
      // Gentle organic drift outward/float
      const driftX = Math.sin(t * 1.5 + i * 2.1) * 8;
      const driftY = Math.cos(t * 1.3 + i * 1.7) * 7;

      ctx.save();
      applyLayer3D(ctx, cam, s.x + driftX, s.y + driftY, s.z);
      ctx.rotate(s.tilt + Math.sin(t * 1.1 + i) * 0.015);
      ctx.scale(sc, sc);
      ctx.globalAlpha = a;

      ctx.save();
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 12);
      ctx.fillStyle = "#111";
      ctx.fill();
      ctx.clip();
      const img = cache.images[s.key];
      if (img) drawCover(ctx, img, -cw / 2, -ch / 2, cw, ch, 1.05, 0, 0);
      ctx.restore();

      ctx.strokeStyle = `rgba(255,255,255,${0.32 + aud.bass * 0.22})`;
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 12);
      ctx.stroke();
      ctx.restore();
    }

    const countShown = Math.min(170, Math.floor(lerp(18, 170, pow2In(uDome))));
    const wordEv = ruPlural(countShown, "СОБЫТИЕ", "СОБЫТИЯ", "СОБЫТИЙ");
    ctx.save();
    ctx.fillStyle = "rgba(4,4,6,0.90)";
    ctx.strokeStyle = "rgba(255,255,255,0.48)";
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, W / 2 - 295, H / 2 - 64, 590, 128, 14);
    ctx.fill();
    ctx.stroke();
    ctx.font = '800 58px "Golos Text", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${countShown} ${wordEv}`, W / 2, H / 2 - 10);
    ctx.font = '700 22px "Golos Text", sans-serif';
    ctx.fillStyle = "#5CE1E6";
    ctx.fillText("ШКИ СТРОИТЕЛЬ 2026", W / 2, H / 2 + 36);
    ctx.restore();

    return {
      zoomBlur: 0.014 + 0.042 * pow2In(uDome),
      chroma: 2.2 + 3.2 * pow2In(uDome),
      pixelate: 1 + 20 * pow2In(clamp01(1 - dmT / 0.24)),
      bloom: 0.28,
      vignette: 0.44,
    };
  }

  // =========================================================================
  // 3C: 38.948s – 41.538s (2.59s LONGER HOLD!) — Track-Reactive Stillness
  //     with Radial EQ, Wave Ribbons & Halftone 3D Stars -> DROP 1!
  // =========================================================================
  function draw3C(ctx, t) {
    const aud = getAudio(t);
    const lt = t - T_STILL;
    const dur = T1 - T_STILL; // 2.5899s (almost 1 full second longer for comfortable reading!)

    ctx.fillStyle = "#050508";
    ctx.fillRect(0, 0, W, H);

    // Quick crisp implosion of the scattered 3D cards (0.00–0.32s)
    const uImp = clamp01(lt / 0.32);
    if (uImp < 1.0) {
      const pull = pow3In(uImp);
      const camImp = { x: 0, y: 0, zoom: logLerp(0.78, 0.45, pull), roll: pull * 0.22 };
      for (const s of DOME_SLOTS) {
        const px = lerp(s.x, 0, pull);
        const py = lerp(s.y, 0, pull);
        const cw = 380 * s.scBase * (1 - pull * 0.85);
        const ch = 232 * s.scBase * (1 - pull * 0.85);
        ctx.save();
        applyLayer3D(ctx, camImp, px, py, lerp(s.z, 0, pull));
        ctx.rotate(s.tilt * (1 - pull));
        ctx.globalAlpha = 1 - pull;
        const img = cache.images[s.key];
        if (img) drawCover(ctx, img, -cw / 2, -ch / 2, cw, ch, 1, 0, 0);
        ctx.restore();
      }
    }

    const uBgIn = smoothstep(invLerp(0.14, 0.55, lt));
    const uCalm = invLerp(0.24, dur - 0.42, lt);
    const uIgnite = invLerp(dur - 0.44, dur, lt);
    const fl = camFloat(t, 1.0);
    const cam = {
      x: lerp(-26, 28, smoothstep(uCalm)) + fl.dx,
      y: lerp(18, -16, smoothstep(uCalm)) + fl.dy,
      zoom: lerp(0.95, 1.05, smoothstep(uCalm)) * fl.dZoom,
      roll: lerp(-0.014, 0.012, smoothstep(uCalm)) + fl.dRoll,
    };

    // 1. DARKER Monochrome Pixelated Bayer SHKI backdrop + Pink/Magenta & Cobalt Pixelized Zones (ZERO equalizer!)
    if (uBgIn > 0.01) {
      ctx.save();
      ctx.globalAlpha = uBgIn * (1 - 0.55 * pow3In(uIgnite));

      const bgStill = cache.dithers["shki_hall_vr"];
      if (bgStill) {
        ctx.save();
        applyLayer3D(ctx, { x: cam.x * 0.5, y: cam.y * 0.5, zoom: 1.0, roll: cam.roll * 0.5 }, 0, 0, -280);
        ctx.globalAlpha = 0.26;
        ctx.filter = "grayscale(90%) contrast(120%) brightness(82%)";
        drawCover(ctx, bgStill, -1240, -720, 2480, 1440, 1.05, 0, 0);
        ctx.filter = "none";
        const vgs = ctx.createRadialGradient(0, 0, 160, 0, 0, 1180);
        vgs.addColorStop(0, "rgba(5,5,8,0.48)");
        vgs.addColorStop(0.58, "rgba(5,5,8,0.68)");
        vgs.addColorStop(1, "rgba(5,5,8,0.96)");
        ctx.fillStyle = vgs;
        ctx.fillRect(-1240, -720, 2480, 1440);
        ctx.restore();
      }

      // Moody cobalt/magenta glow + crisp Bayer-pixelated pink/cobalt zones!
      const rg = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 1080);
      rg.addColorStop(0, `rgba(0, 71, 255, ${0.22 + aud.bass * 0.16})`);
      rg.addColorStop(0.45, `rgba(220, 38, 128, ${0.14 + aud.mid * 0.14})`);
      rg.addColorStop(1, "rgba(5,5,8,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);

      drawPixelAuraZones(ctx, cam, t, {
        alpha: 0.86,
        cell: 18,
        worldZ: -175,
        zones: [
          { x: -620, y: -220, r: 460, col: [242, 48, 142], spd: 0.44, ph: 0.4 },
          { x:  630, y:  230, r: 480, col: [232, 40, 134], spd: 0.38, ph: 2.0 },
          { x:  560, y: -240, r: 410, col: [0, 88, 255],   spd: 0.50, ph: 3.7 },
          { x: -560, y:  250, r: 410, col: [36, 132, 255], spd: 0.42, ph: 5.1 },
        ],
      });

      // Rotating thin optical motion rings around center
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(lt * 0.35);
      ctx.strokeStyle = "rgba(92,225,230,0.34)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([12, 16]);
      ctx.beginPath();
      ctx.arc(0, 0, 390 * (1 + aud.bass * 0.04), 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-lt * 0.72);
      ctx.strokeStyle = "rgba(255,78,140,0.32)";
      ctx.setLineDash([4, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, 470 * (1 + aud.mid * 0.04), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Pinterest Halftone 3D 4-Point Stars flanking the hero text!
      drawHalftoneStar3D(ctx, 255, 290, 114, t, {
        seed: 2.8, rxSpeed: 0.75, rySpeed: 1.12, rzSpeed: 0.32,
        alpha: 0.90, dotStep: 5, audioBoost: aud.bass,
      });
      drawHalftoneStar3D(ctx, W - 255, H - 290, 118, t, {
        seed: 6.4, rxSpeed: -0.68, rySpeed: 1.04, rzSpeed: -0.36,
        alpha: 0.90, dotStep: 5, audioBoost: aud.mid,
      });
      drawHalftoneStar3D(ctx, W - 290, 235, 58, t, {
        seed: 11.1, rxSpeed: 1.1, rySpeed: -1.3, rzSpeed: 0.4,
        alpha: 0.68, dotStep: 4, audioBoost: aud.high,
      });
      ctx.restore();
    }

    // Hero Typography — floats in true 3D camera parallax & holds cleanly ~1.95s!
    if (lt >= 0.22) {
      const uT = clamp01((lt - 0.22) / 0.24);
      const scaleTxt = (1 - 0.22 * pow3In(uIgnite));
      ctx.save();
      applyLayer3D(ctx, cam, 0, -18, 36);
      ctx.scale(scaleTxt, scaleTxt);
      ctx.globalAlpha = smoothstep(uT) * (1 - 0.72 * pow3In(uIgnite));
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.font = '700 32px "Golos Text", sans-serif';
      ctx.fillStyle = "#5CE1E6";
      ctx.fillText("2026", 0, -104);

      ctx.font = '800 106px "Golos Text", "Bahnschrift", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("ГЛАВНЫЕ ПОБЕДЫ", 0, -6);

      ctx.font = 'italic 400 56px "Times New Roman", serif';
      ctx.fillStyle = "rgba(242,239,233,0.92)";
      ctx.fillText("и достижения ШКИ", 0, 82);
      ctx.restore();
    }

    // Cobalt drop ignition implosion ring right before 41.538s!
    if (uIgnite > 0) {
      ctx.save();
      const ringR = lerp(460, 56, pow3In(uIgnite));
      ctx.strokeStyle = `rgba(0, 71, 255, ${0.95 * uIgnite})`;
      ctx.lineWidth = lerp(2.5, 16, pow3In(uIgnite));
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    return {
      zoomBlur: uImp < 1 ? 0.065 * (1 - uImp) : (uIgnite > 0 ? -0.06 * pow3In(uIgnite) : 0),
      chroma: uImp < 1 ? 5.0 * (1 - uImp) : (uIgnite > 0 ? 6.0 * pow3In(uIgnite) : (0.4 + aud.bass * 0.9)),
      pixelate: Math.max(1 + 26 * pow2In(1 - uImp), 1 + 42 * pow2In(uIgnite)),
      bloom: 0.36,
      vignette: 0.40,
    };
  }

  E.registerStage({
    name: "act3_riser",
    t0: T0,
    t1: T1,
    draw(ctx, t) {
      if (t < T_B20) return draw3A(ctx, t);
      if (t < T_STILL) return draw3B(ctx, t);
      return draw3C(ctx, t);
    }
  });
})();
