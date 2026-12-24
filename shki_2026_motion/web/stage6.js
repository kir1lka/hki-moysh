/* ============================================================================
 * ACT 6 (69.1639s – 83.8268s | Bars 40–48+ | READABLE FINALE + CLEAN MONOLITH!)
 *   6A (69.16–76.07s | 4 Full Bars): 2x SLOWER — 4 full-bar beats (1.73s each!)
 *      with silky pixelization transitions & cobalt blue-photo backgrounds!
 *   6B-1 (76.07–79.52s | 2 Bars): Smooth 3D Cinema Wall of 12 best kids/events
 *      swept cleanly by a pixel-mosaic wave into pixel transition!
 *   6B-2 (79.52–83.83s | 2.5 Bars): 100% CLEAN GRAND MONOLITH CLOSING —
 *      REMOVED pixel square mess above ШКИ СТРОИТЕЛЬ!
 *      ZERO dots, ZERO slashes, ZERO arrows, ZERO links, soft smooth wash!
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T, BAR, barT, beatPulse,
    clamp, clamp01, lerp, invLerp, logLerp,
    aeBellSoft, smoothstep,
    pow2In, pow3In, pow4Out, expoOut,
    applyLayer3D, camFloat, resetShadow, roundRectPath, drawCover, drawDust3D, hash1,
    getAudio, drawRotatingSHKIRing, drawHalftoneStar3D, drawPixelAuraZones, cache
  } = E;

  const T0 = T.ACT6;        // 69.1639s (Bar 40)
  const T_MID = barT(44);   // 76.0704s (Bar 44 — 3D Cinema Wall)
  const T_LOCK = barT(46);  // 79.5236s (Bar 46 — Clean Grand Monolith!)
  const T_END = T.END;      // 82.9768s (Bar 48 — Final Beat)
  const T1 = T.OUTRO;       // 83.8268s (Clean fade tail)

  // 4 READABLE FULL-BAR FINALE BEATS powered by real Collegium Presentation stories & photos!
  const BEATS_6A = [
    { style: "cobalt", text: "УЧИМСЯ, СОЗДАВАЯ",       sub: "От идеи до реального продукта в ШКИ",         key: "pptx_yandex_pano" },
    { style: "photo",  text: "КОМАНДА ПРОФИ",          sub: "100% педагогов прошли повышение квалификации", key: "pptx_team_award" },
    { style: "photo",  text: "В ДИАЛОГЕ С ГОРОДОМ",    sub: "Фестивали, квесты и медиасопровождение",       key: "pptx_city_event" },
    { style: "cobalt", text: "ДО НОВЫХ ИДЕЙ!",         sub: "Дальше будет только громче",                   key: "pptx_3d_shki" },
  ];

  const MONDRIAN = ["#E62020", "#F5D000", "#1048D8", "#169C48", "#FFFFFF", "#0D0D11"];

  const duo6 = document.createElement("canvas");
  duo6.width = 960;
  duo6.height = 540;
  const duo6Ctx = duo6.getContext("2d", { alpha: false });

  // =========================================================================
  // 6A: 69.164s – 76.070s — 4 Full-Bar Readable Finale Beats (v6 style:
  //     floating 3D camera + Bayer-pixelated pink/cyan aura zones + halftone stars!)
  // =========================================================================
  function draw6A(ctx, t) {
    const aud = getAudio(t);
    const lt = t - T0;
    const kick = beatPulse(t, 160, 0.16);
    const idx = clamp(Math.floor(lt / BAR), 0, 3);
    const localT = lt - idx * BAR;
    const u = localT / BAR;
    const ch = BEATS_6A[idx];

    const uIn = invLerp(T0, T0 + 0.36, t);
    const inPix = 1 + 38 * pow2In(1 - uIn);

    const cutInPix  = idx > 0 ? (1 + 28 * pow2In(clamp01(1 - localT / 0.18))) : 1;
    const cutOutPix = 1 + 28 * pow2In(clamp01((localT - (BAR - 0.18)) / 0.18));

    const punchScale = lerp(1.08, 1.0, expoOut(clamp01(localT / 0.26))) * (1 + kick * 0.012);
    const fl = camFloat(t, 0.90);
    const cam = { x: fl.dx, y: fl.dy, zoom: fl.dZoom, roll: fl.dRoll };

    ctx.save();
    if (ch.style === "cobalt") {
      ctx.fillStyle = "#0047FF";
      ctx.fillRect(0, 0, W, H);
      const bgImg = cache.images[ch.key];
      if (bgImg) {
        duo6Ctx.fillStyle = "#002A99";
        duo6Ctx.fillRect(0, 0, 960, 540);
        duo6Ctx.save();
        duo6Ctx.filter = "grayscale(100%) contrast(132%) brightness(105%)";
        drawCover(duo6Ctx, bgImg, 0, 0, 960, 540, lerp(1.04, 1.12, aeBellSoft(u)), 0, -0.04);
        duo6Ctx.filter = "none";
        duo6Ctx.globalCompositeOperation = "multiply";
        duo6Ctx.fillStyle = "#0058FF";
        duo6Ctx.fillRect(0, 0, 960, 540);
        duo6Ctx.globalCompositeOperation = "screen";
        duo6Ctx.fillStyle = "rgba(0, 62, 240, 0.42)";
        duo6Ctx.fillRect(0, 0, 960, 540);
        duo6Ctx.restore();
        ctx.save();
        applyLayer3D(ctx, { x: cam.x * 0.5, y: cam.y * 0.5, zoom: 1.06, roll: cam.roll * 0.45 }, 0, 0, -200);
        ctx.globalAlpha = 0.62;
        ctx.drawImage(duo6, -1120, -640, 2240, 1280);
        ctx.restore();
      }

      // Glowing pink/cyan Bayer-pixelated aura zones at cobalt edges!
      drawPixelAuraZones(ctx, cam, t, {
        alpha: 0.68,
        cell: 18,
        worldZ: -120,
        zones: [
          { x: -740, y: -320, r: 420, col: [255, 58, 152], spd: 0.48, ph: 0.6 + idx },
          { x:  740, y:  320, r: 440, col: [255, 58, 152], spd: 0.42, ph: 2.3 + idx },
          { x:  720, y: -300, r: 360, col: [92, 232, 245], spd: 0.50, ph: 4.1 + idx },
          { x: -720, y:  310, r: 360, col: [92, 232, 245], spd: 0.44, ph: 5.5 + idx },
        ],
      });

      const cols = 30, rows = 18;
      const spanW = 2240, spanH = 1280;
      const cw = spanW / cols, chH = spanH / rows;
      ctx.save();
      applyLayer3D(ctx, cam, 0, 0, -40);
      ctx.strokeStyle = "rgba(255,255,255,0.86)";
      ctx.fillStyle = "#FFFFFF";
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = (c + 0.5) * cw - spanW / 2, cy = (r + 0.5) * chH - spanH / 2;
          const v = Math.sin(c * 0.45 + r * 0.35 - lt * 6.0 + idx);
          const rad = 13.5 + aud.bass * 2.5;
          if (v > 0) {
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
              const a = lt * 1.8 + (k * Math.PI) / 6;
              ctx.moveTo(cx - Math.cos(a) * rad, cy - Math.sin(a) * rad);
              ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
            }
            ctx.stroke();
          } else {
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(cx, cy, rad * 0.85, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    } else {
      ctx.fillStyle = "#050507";
      ctx.fillRect(0, 0, W, H);
      const img = cache.images[ch.key];
      if (img) {
        ctx.save();
        applyLayer3D(ctx, { x: cam.x * 0.45, y: cam.y * 0.45, zoom: lerp(1.06, 1.14, aeBellSoft(u)) * fl.dZoom, roll: cam.roll * 0.4 }, 0, 0, -140);
        drawCover(ctx, img, -1080, -610, 2160, 1220, 1.02, 0, -0.06);
        ctx.fillStyle = "rgba(5,5,8,0.34)";
        ctx.fillRect(-1080, -610, 2160, 1220);
        ctx.restore();
      }
      // Subtle pink/cyan Bayer-pixelated corner glow over photo edges
      drawPixelAuraZones(ctx, cam, t, {
        alpha: 0.46,
        cell: 18,
        worldZ: -80,
        zones: [
          { x: -820, y: -390, r: 340, col: [242, 48, 142], spd: 0.42, ph: 1.0 + idx },
          { x:  820, y: -370, r: 340, col: [72, 215, 232], spd: 0.38, ph: 3.1 + idx },
        ],
      });
    }

    // Lower-third on photo beats (keeps faces clear!), centered on cobalt beats — ENLARGED unified typography!
    const isPhoto = ch.style === "photo";
    const slabWorldY = isPhoto ? (H / 2 - 190) : 0;
    const slabW = 1480;
    const slabH = isPhoto ? 236 : 294;

    ctx.save();
    applyLayer3D(ctx, cam, 0, slabWorldY, 36);
    ctx.scale(punchScale, punchScale);
    ctx.fillStyle = ch.style === "cobalt" ? "rgba(5,5,8,0.94)" : "rgba(5,5,8,0.92)";
    roundRectPath(ctx, -slabW / 2, -slabH / 2, slabW, slabH, 16);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, -slabW / 2, -slabH / 2, slabW, slabH, 16);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = isPhoto ? '800 92px "Golos Text", "Bahnschrift", sans-serif' : '800 106px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(ch.text, 0, isPhoto ? -28 : -32);

    ctx.font = '600 36px "Golos Text", sans-serif';
    ctx.fillStyle = ch.style === "cobalt" ? "#5CE1E6" : "#FFD43B";
    ctx.fillText(ch.sub, 0, isPhoto ? 56 : 72);
    ctx.restore();

    // Tumbling 3D Halftone Stars accenting only cobalt beats (keeps full-bleed photo beats 100% clean!)
    if (!isPhoto) {
      drawHalftoneStar3D(ctx, 185, 190, 82, t, {
        seed: 2.5 + idx, rxSpeed: 0.34, rySpeed: 0.64, alpha: 0.88, dotStep: 4, audioBoost: aud.bass,
      });
      drawHalftoneStar3D(ctx, W - 185, H - 195, 84, t, {
        seed: 6.8 + idx, rxSpeed: -0.34, rySpeed: 0.60, alpha: 0.88, dotStep: 4, audioBoost: aud.mid,
      });
    }

    ctx.restore();

    return {
      zoomBlur: localT < 0.22 ? 0.04 * (1 - localT / 0.22) : 0,
      chroma: 2.2 * (1 - clamp01(localT / 0.26)) + kick * 1.2,
      pixelate: Math.max(inPix, cutInPix, cutOutPix),
      bloom: ch.style === "cobalt" ? 0.12 : 0.22,
      vignette: ch.style === "cobalt" ? 0.16 : 0.34,
    };
  }

  // =========================================================================
  // 6B-1: 76.070s – 79.524s — Smooth 3D Cinema Wall of Real Kids & Events!
  // =========================================================================
  // 14 ORGANICALLY SCATTERED, VARIED-SIZE 3D PHOTO CARDS FROM THE PRESENTATION (NO rigid 4x3 grid!)
  const WALL_CARDS = [
    { key: "pptx_bely_gorod",    x: -760, y: -330, z:  110, w: 430, h: 270, tilt: -0.11, trig: 0.04 },
    { key: "pptx_vr_headsets",   x: -185, y: -365, z:  -45, w: 410, h: 260, tilt:  0.06, trig: 0.14 },
    { key: "pptx_ai_smolensk",   x:  340, y: -335, z:   85, w: 345, h: 310, tilt: -0.08, trig: 0.28 },
    { key: "pptx_syazd_ekb",     x:  785, y: -295, z:  -20, w: 420, h: 275, tilt:  0.12, trig: 0.36 },
    { key: "pptx_hall_crowd",    x: -825, y:   15, z:  -80, w: 445, h: 275, tilt:  0.09, trig: 0.12 },
    { key: "pptx_vgik_exchange", x:  795, y:   45, z:   95, w: 435, h: 270, tilt: -0.10, trig: 0.42 },
    { key: "pptx_sergey_cert",   x: -735, y:  345, z:   70, w: 340, h: 325, tilt: -0.09, trig: 0.22 },
    { key: "pptx_3d_city",       x: -240, y:  360, z:  -65, w: 430, h: 260, tilt:  0.07, trig: 0.32 },
    { key: "pptx_team_award",    x:  285, y:  340, z:  115, w: 440, h: 275, tilt: -0.06, trig: 0.46 },
    { key: "pptx_3d_shki",       x:  765, y:  345, z:   30, w: 425, h: 265, tilt:  0.11, trig: 0.56 },
    { key: "pptx_anim_space",    x: -445, y: -150, z: -140, w: 390, h: 245, tilt:  0.05, trig: 0.18 },
    { key: "pptx_city_event",    x:  465, y: -125, z: -130, w: 400, h: 250, tilt: -0.07, trig: 0.38 },
    { key: "pptx_diploma_kid2",  x: -435, y:  185, z: -115, w: 395, h: 245, tilt: -0.08, trig: 0.26 },
    { key: "pptx_yandex_pano",   x:  445, y:  175, z: -105, w: 410, h: 250, tilt:  0.08, trig: 0.50 },
  ];
  const WALL_ACCENTS = ["#FF5E7E", "#FFD43B", "#0047FF", "#4BE87A", "#38C8FF", "#FF9F1C"];

  function draw6B_Wall(ctx, t) {
    const aud = getAudio(t);
    const lt = t - T_MID;
    const dur = T_LOCK - T_MID;
    const uAll = clamp01(lt / dur);

    const uIn = invLerp(T_MID, T_MID + 0.38, t);
    const inScale = lerp(1.16, 1.0, expoOut(uIn));
    const inPix = 1 + 36 * pow2In(1 - uIn);

    const uPixelWave = invLerp(0.42, 0.86, uAll);
    const uCollapse = invLerp(0.76, 1.0, uAll);
    const coll = pow3In(uCollapse);
    const outPix = 1 + 40 * pow2In(uCollapse);

    const fl = camFloat(t, 1.0);
    const cam = {
      x: (lerp(-70, 50, aeBellSoft(uAll)) + fl.dx) * (1 - coll),
      y: (lerp(18, -14, aeBellSoft(uAll)) + fl.dy) * (1 - coll),
      zoom: logLerp(1.02, 0.82, aeBellSoft(uAll)) * fl.dZoom * inScale * lerp(1.0, 1.38, coll),
      roll: (lerp(-0.018, 0.016, aeBellSoft(uAll)) + fl.dRoll) * (1 - coll),
    };

    ctx.fillStyle = "#050507";
    ctx.fillRect(0, 0, W, H);

    // Glowing Pink/Magenta & Cobalt Bayer-Pixelated Aura Zones behind scattered 3D cards!
    drawPixelAuraZones(ctx, cam, t, {
      alpha: 0.78 * (1 - coll * 0.6),
      cell: 18,
      worldZ: -210,
    });
    drawHalftoneStar3D(ctx, 130, 150, 72, t, {
      seed: 1.7, alpha: 0.82 * (1 - coll), dotStep: 4, audioBoost: aud.bass,
    });
    drawHalftoneStar3D(ctx, W - 130, H - 150, 76, t, {
      seed: 5.4, alpha: 0.82 * (1 - coll), dotStep: 4, audioBoost: aud.mid,
    });

    const step10 = Math.floor(t * 10);
    // Sort back-to-front by z so deeper scattered photos layer naturally behind foreground photos!
    const sortedCards = WALL_CARDS.map((card, idx) => ({ ...card, idx })).sort((a, b) => a.z - b.z);

    for (const card of sortedCards) {
      const idx = card.idx;
      const driftX = Math.sin(t * 1.15 + idx * 1.9) * 14;
      const driftY = Math.cos(t * 1.05 + idx * 1.5) * 11;
      const wx = lerp(card.x + driftX, 0, coll * 0.90);
      const wy = lerp(card.y + driftY, 0, coll * 0.90);
      const wz = lerp(card.z, 120, coll);
      const cardScale = lerp(1.0, 0.18, coll);
      const tilt = (card.tilt + Math.sin(t * 0.9 + idx) * 0.018) * (1 - coll);
      const cw = card.w, ch = card.h;

      const isPixelized = uPixelWave > card.trig;

      ctx.save();
      applyLayer3D(ctx, cam, wx, wy, wz);
      ctx.rotate(tilt);
      ctx.scale(cardScale, cardScale);
      ctx.globalAlpha = 1 - coll * 0.82;

      // Crisp dark shadow under layered scattered photo cards
      ctx.fillStyle = "rgba(0,0,0,0.62)";
      roundRectPath(ctx, -cw / 2 + 8, -ch / 2 + 12, cw, ch, 14);
      ctx.fill();

      ctx.save();
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 14);
      ctx.fillStyle = "#0d0d11";
      ctx.fill();
      ctx.clip();

      if (!isPixelized) {
        const img = cache.images[card.key];
        if (img) drawCover(ctx, img, -cw / 2, -ch / 2, cw, ch, 1.05, 0, -0.04);
      } else {
        const mc = 10, mr = 7;
        const tw = cw / mc, th = ch / mr;
        for (let my = 0; my < mr; my++) {
          for (let mx = 0; mx < mc; mx++) {
            const h = hash1(idx * 97 + mx * 31 + my * 17 + step10 * 13);
            ctx.fillStyle = MONDRIAN[Math.floor(h * MONDRIAN.length)];
            ctx.fillRect(-cw / 2 + mx * tw + 2, -ch / 2 + my * th + 2, tw - 4, th - 4);
          }
        }
      }
      ctx.restore();

      ctx.strokeStyle = isPixelized ? "#FFFFFF" : WALL_ACCENTS[idx % WALL_ACCENTS.length];
      ctx.lineWidth = isPixelized ? 2.2 : 1.8;
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 14);
      ctx.stroke();
      ctx.restore();
    }

    if (uCollapse < 0.7) {
      const a = 1 - smoothstep(invLerp(0.35, 0.70, uCollapse));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = "#050507";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.6;
      roundRectPath(ctx, W / 2 - 580, H / 2 - 78, 1160, 156, 16);
      ctx.fill();
      ctx.stroke();
      ctx.font = '800 84px "Golos Text", "Bahnschrift", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ТВОЙ ТВОРЧЕСКИЙ ГОД", W / 2, H / 2);
      ctx.restore();
    }

    return {
      zoomBlur: (uIn < 1 ? -0.045 * (1 - expoOut(uIn)) : 0) + coll * 0.075,
      chroma: 1.5 + coll * 5.5,
      pixelate: Math.max(inPix, outPix),
      bloom: 0.28,
      vignette: 0.36,
    };
  }

  // =========================================================================
  // 6B-2: 79.524s – 83.827s — SEAMLESS LOOP ENDING MATCHING ACT 1A!
  //   - REMOVED "ИТОГИ 2026" pill -> mirrors Act 1A ("ШКОЛА КРЕАТИВНЫХ ИНДУСТРИЙ"
  //     + True 3D Spinning SHKI Ring + Audio EQ + Halftone 3D Stars + smooth dark fade!)
  // =========================================================================
  function draw6B_Monolith(ctx, t) {
    const aud = getAudio(t);
    const lt = t - T_LOCK;
    const dur = T1 - T_LOCK;
    const uAll = clamp01(lt / dur);

    const uIn = clamp01(lt / 0.50);
    const inScale = lerp(0.86, 1.0, expoOut(uIn));
    const inAlpha = lerp(0.25, 1.0, expoOut(uIn));
    const inPix = 1 + 40 * pow2In(1 - uIn);

    const finalHit = Math.exp(-Math.max(0, t - T_END) * 4.5) * (t >= T_END ? 1 : 0);
    // Smooth dark + pixelization dissolve into darkness matching Act 1A's pixel emergence!
    const uEndOut = invLerp(T1 - 0.70, T1, t);
    const endFade = 1 - smoothstep(uEndOut);
    const endPix = 1 + 38 * pow2In(uEndOut);

    const fl = camFloat(t, 1.05);
    const cam = {
      x: lerp(24, -24, aeBellSoft(uAll)) + fl.dx,
      y: lerp(-14, 16, aeBellSoft(uAll)) + fl.dy,
      zoom: logLerp(1.03, 0.96, aeBellSoft(uAll)) * fl.dZoom * inScale * (1 + finalHit * 0.016),
      roll: lerp(0.010, -0.012, aeBellSoft(uAll)) + fl.dRoll,
    };

    ctx.fillStyle = "#070708";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha * endFade;

    // 1. DARKER Monochrome Pixelated Bayer SHKI amphitheater backdrop (matches Act 1A loop!)
    const bgDith = cache.dithers["shki_hall_vr"];
    if (bgDith) {
      ctx.save();
      applyLayer3D(ctx, { x: cam.x * 0.5, y: cam.y * 0.5, zoom: 1.0, roll: cam.roll * 0.5 }, 0, 0, -280);
      ctx.globalAlpha = 0.26;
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

    // 2. Soft Wide Prismatic Lens Wash
    ctx.save();
    applyLayer3D(ctx, cam, 0, -20, -240);
    ctx.globalCompositeOperation = "screen";
    const pSc = lerp(1.22, 1.0, aeBellSoft(uAll)) * (1 + aud.bass * 0.08);
    ctx.rotate(lerp(-0.16, -0.34, aeBellSoft(uAll)));
    ctx.globalAlpha = 0.30 + 0.14 * aud.rms;
    ctx.drawImage(cache.prismWarm, -620 * pSc, -520 * pSc, 1240 * pSc, 920 * pSc);
    ctx.globalAlpha = 0.28 + 0.14 * aud.mid;
    ctx.drawImage(cache.prismCool, -640 * pSc, -280 * pSc, 1280 * pSc, 920 * pSc);
    ctx.restore();

    // 3. Organic Pink/Magenta & Cobalt-Cyan Pixelized Aura Zones (exact match with Act 1A, ZERO equalizer!)
    drawPixelAuraZones(ctx, cam, t, {
      alpha: 0.78,
      cell: 18,
      worldZ: -170,
    });

    // 4. Halftone 3D 4-Point Stars (matches Act 1A!)
    drawHalftoneStar3D(ctx, 255, 248, 122, t, {
      seed: 1.4, rxSpeed: 0.65, rySpeed: 1.05, rzSpeed: 0.28,
      alpha: 0.88, dotStep: 5, audioBoost: aud.bass,
    });
    drawHalftoneStar3D(ctx, W - 260, H - 270, 108, t, {
      seed: 4.7, rxSpeed: -0.58, rySpeed: 0.96, rzSpeed: -0.34,
      alpha: 0.84, dotStep: 5, audioBoost: aud.mid,
    });

    // 5. Official 3D SHKI Ring Logo (matches Act 1A loop!)
    if (cache.logos.ring_solid_light) {
      ctx.save();
      applyLayer3D(ctx, cam, 0, -34, 48);
      const rScale = logLerp(0.56, 0.48, expoOut(uIn)) * (1 + aud.bass * 0.025);
      ctx.rotate(lerp(0.04, -0.14, aeBellSoft(uAll)));
      ctx.globalAlpha = 0.24;
      const rw = 2350 * rScale;
      const rh = 1285 * rScale;
      ctx.drawImage(cache.logos.ring_solid_light, -rw / 2, -rh / 2, rw, rh);
      ctx.restore();
    }

    // 6. Exact Loop-Matched Opening Typography (NO "ИТОГИ 2026"!)
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, 28);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.72)";
    ctx.shadowBlur = 28;

    ctx.font = '800 124px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#F5F2EC";
    ctx.fillText("ШКОЛА", 0, -146);

    ctx.font = 'italic 400 120px "Times New Roman", "Georgia", serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("КРЕАТИВНЫХ", 0, -22);

    ctx.font = '800 124px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#F5F2EC";
    ctx.fillText("ИНДУСТРИЙ", 0, 102);
    resetShadow(ctx);

    ctx.restore();

    // Exact Loop-Matched Variant C lockup cleanly anchored in BOTTOM-LEFT!
    const uSub = invLerp(0.18, 0.72, lt);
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
      zoomBlur: uIn < 1 ? 0.055 * (1 - expoOut(uIn)) : 0,
      chroma: (uIn < 1 ? 4.5 * (1 - expoOut(uIn)) : 0) + finalHit * 3.5 + 0.35,
      pixelate: Math.max(inPix, endPix),
      bloom: 0.34,
      vignette: 0.34,
    };
  }

  E.registerStage({
    name: "act6_finale",
    t0: T0,
    t1: T1,
    draw(ctx, t) {
      if (t < T_MID) return draw6A(ctx, t);
      if (t < T_LOCK) return draw6B_Wall(ctx, t);
      return draw6B_Monolith(ctx, t);
    }
  });
})();
