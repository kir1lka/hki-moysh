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
    applyLayer3D, resetShadow, roundRectPath, drawCover, drawDust3D, hash1, cache
  } = E;

  const T0 = T.ACT6;        // 69.1639s (Bar 40)
  const T_MID = barT(44);   // 76.0704s (Bar 44 — 3D Cinema Wall)
  const T_LOCK = barT(46);  // 79.5236s (Bar 46 — Clean Grand Monolith!)
  const T_END = T.END;      // 82.9768s (Bar 48 — Final Beat)
  const T1 = T.OUTRO;       // 83.8268s (Clean fade tail)

  // 4 SLOWER, SUPER-READABLE FULL-BAR BEATS (1.727s EACH — 2x slower than v1!)
  const BEATS_6A = [
    { style: "cobalt", text: "ИЗ «Я ТАК НЕ УМЕЮ»",    sub: "Первый шаг в мир креатива",       key: "studio_anim" },
    { style: "photo",  text: "В «ВАУ, Я ЭТО СДЕЛАЛ!»", sub: "Реальные проекты и победы",       key: "awards_diploma1" },
    { style: "photo",  text: "НОВЫЙ УРОВЕНЬ",          sub: "6 студий и одна сильная команда", key: "event_chabrets" },
    { style: "cobalt", text: "ДАЛЬШЕ БУДЕТ ГРОМЧЕ!",   sub: "ШКИ Строитель 2026",              key: "studio_vr" },
  ];

  const MONDRIAN = ["#E62020", "#F5D000", "#1048D8", "#169C48", "#FFFFFF", "#0D0D11"];

  const duo6 = document.createElement("canvas");
  duo6.width = 960;
  duo6.height = 540;
  const duo6Ctx = duo6.getContext("2d", { alpha: false });

  // =========================================================================
  // 6A: 69.164s – 76.070s — 4 Full-Bar Readable Finale Beats + Pixel Transitions!
  // =========================================================================
  function draw6A(ctx, t) {
    const lt = t - T0;
    const kick = beatPulse(t, 160, 0.16);
    const idx = clamp(Math.floor(lt / BAR), 0, 3);
    const localT = lt - idx * BAR;
    const u = localT / BAR;
    const ch = BEATS_6A[idx];

    const uIn = invLerp(T0, T0 + 0.36, t);
    const inPix = 1 + 38 * pow2In(1 - uIn);

    const cutInPix  = idx > 0 ? (1 + 32 * pow2In(clamp01(1 - localT / 0.26))) : 1;
    const cutOutPix = 1 + 32 * pow2In(clamp01((localT - (BAR - 0.24)) / 0.24));

    const punchScale = lerp(1.08, 1.0, expoOut(clamp01(localT / 0.26))) * (1 + kick * 0.012);

    ctx.save();
    if (ch.style === "cobalt") {
      ctx.fillStyle = "#0047FF";
      ctx.fillRect(0, 0, W, H);
      // Blue-tinted real SHKI photo behind white op-art glyphs!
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
        ctx.globalAlpha = 0.60;
        ctx.drawImage(duo6, 0, 0, W, H);
        ctx.restore();
      }
      const cols = 28, rows = 16;
      const cw = W / cols, chH = H / rows;
      ctx.strokeStyle = "rgba(255,255,255,0.86)";
      ctx.fillStyle = "#FFFFFF";
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = (c + 0.5) * cw, cy = (r + 0.5) * chH;
          const v = Math.sin(c * 0.45 + r * 0.35 - lt * 6.0 + idx);
          if (v > 0) {
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
              const a = lt * 1.8 + (k * Math.PI) / 6;
              ctx.moveTo(cx - Math.cos(a) * 14, cy - Math.sin(a) * 14);
              ctx.lineTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
            }
            ctx.stroke();
          } else {
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(cx, cy, 12, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    } else {
      ctx.fillStyle = "#050507";
      ctx.fillRect(0, 0, W, H);
      const img = cache.images[ch.key];
      if (img) {
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(lerp(1.04, 1.12, aeBellSoft(u)), lerp(1.04, 1.12, aeBellSoft(u)));
        drawCover(ctx, img, -W / 2, -H / 2, W, H, 1.04, 0, -0.06);
        ctx.fillStyle = "rgba(5,5,8,0.34)";
        ctx.fillRect(-W / 2, -H / 2, W, H);
        ctx.restore();
      }
    }

    // Lower-third on photo beats (keeps smiling faces 100% clear!), centered on cobalt beats
    const isPhoto = ch.style === "photo";
    const slabCenterY = isPhoto ? (H - 185) : (H / 2);
    const slabW = 1380;
    const slabH = isPhoto ? 204 : 260;

    ctx.save();
    ctx.translate(W / 2, slabCenterY);
    ctx.scale(punchScale, punchScale);
    ctx.fillStyle = ch.style === "cobalt" ? "rgba(5,5,8,0.94)" : "rgba(5,5,8,0.90)";
    roundRectPath(ctx, -slabW / 2, -slabH / 2, slabW, slabH, 14);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -slabW / 2, -slabH / 2, slabW, slabH, 14);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = isPhoto ? '800 74px "Golos Text", "Bahnschrift", sans-serif' : '800 84px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(ch.text, 0, isPhoto ? -24 : -26);

    ctx.font = '600 28px "Golos Text", sans-serif';
    ctx.fillStyle = ch.style === "cobalt" ? "#5CE1E6" : "#FFD43B";
    ctx.fillText(ch.sub, 0, isPhoto ? 48 : 64);
    ctx.restore();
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
  const WALL_KEYS = [
    "shki_hall_vr", "awards_diploma1", "studio_photo2", "studio_vr",
    "project_voronets", "studio_anim", "studio_music", "event_chabrets",
    "awards_diploma2", "studio_sound", "event_alekseevka", "studio_design2",
  ];
  const WALL_ACCENTS = ["#FF5E7E", "#FFD43B", "#0047FF", "#4BE87A", "#38C8FF", "#FF9F1C"];

  function draw6B_Wall(ctx, t) {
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

    const cam = {
      x: lerp(-70, 50, aeBellSoft(uAll)) * (1 - coll),
      y: lerp(18, -14, aeBellSoft(uAll)) * (1 - coll),
      zoom: logLerp(1.04, 0.80, aeBellSoft(uAll)) * inScale * lerp(1.0, 1.38, coll),
      roll: lerp(-0.018, 0.016, aeBellSoft(uAll)) * (1 - coll),
    };

    ctx.fillStyle = "#050507";
    ctx.fillRect(0, 0, W, H);

    const cols = 4, rows = 3;
    const cw = 430, ch = 285, gx = 468, gy = 322;
    const step10 = Math.floor(t * 10);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const baseX = (c - 1.5) * gx;
        const baseY = (r - 1.0) * gy;
        const dist = Math.hypot(baseX / 800, baseY / 450);
        const wx = lerp(baseX, 0, coll * 0.90);
        const wy = lerp(baseY, 0, coll * 0.90);
        const wz = lerp(-80 + dist * dist * 160, 120, coll);
        const cardScale = lerp(1.0, 0.18, coll);
        const tilt = (baseX / 1000) * -0.09 * (1 - coll);

        const cardTrigger = (c * 0.14 + r * 0.16);
        const isPixelized = uPixelWave > cardTrigger;

        ctx.save();
        applyLayer3D(ctx, cam, wx, wy, wz);
        ctx.rotate(tilt);
        ctx.scale(cardScale, cardScale);
        ctx.globalAlpha = 1 - coll * 0.82;

        ctx.save();
        roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 12);
        ctx.fillStyle = "#0d0d11";
        ctx.fill();
        ctx.clip();

        if (!isPixelized) {
          const img = cache.images[WALL_KEYS[idx]];
          if (img) drawCover(ctx, img, -cw / 2, -ch / 2, cw, ch, 1.05, 0, 0);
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
        ctx.lineWidth = isPixelized ? 2.2 : 1.6;
        roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 12);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (uCollapse < 0.7) {
      const a = 1 - smoothstep(invLerp(0.35, 0.70, uCollapse));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = "#050507";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, W / 2 - 410, H / 2 - 60, 820, 120, 12);
      ctx.fill();
      ctx.stroke();
      ctx.font = '800 58px "Golos Text", "Bahnschrift", sans-serif';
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
  // 6B-2: 79.524s – 83.827s — 100% CLEAN GRAND MONOLITH CLOSING!
  //   - REMOVED pixel square mess above ШКИ СТРОИТЕЛЬ!
  //   - ZERO dots, ZERO slashes, ZERO arrows, ZERO links!
  // =========================================================================
  function draw6B_Monolith(ctx, t) {
    const lt = t - T_LOCK;
    const dur = T1 - T_LOCK;
    const uAll = clamp01(lt / dur);

    const uIn = clamp01(lt / 0.50);
    const inScale = lerp(0.84, 1.0, expoOut(uIn));
    const inAlpha = lerp(0.25, 1.0, expoOut(uIn));
    const inPix = 1 + 40 * pow2In(1 - uIn);

    const finalHit = Math.exp(-Math.max(0, t - T_END) * 4.5) * (t >= T_END ? 1 : 0);
    const endFade = 1 - smoothstep(invLerp(T1 - 0.55, T1, t));

    const cam = {
      x: 0,
      y: lerp(10, -4, aeBellSoft(uAll)),
      zoom: logLerp(0.96, 1.03, aeBellSoft(uAll)) * inScale * (1 + finalHit * 0.016),
      roll: lerp(-0.008, 0, aeBellSoft(clamp01(lt / 2.2))),
    };

    ctx.fillStyle = "#050507";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha * endFade;

    // 1. Bayer-dithered SHKI amphitheater backdrop
    const bgDith = cache.dithers["shki_hall_vr"];
    if (bgDith) {
      ctx.save();
      applyLayer3D(ctx, cam, 0, 0, -320);
      ctx.globalAlpha = 0.30;
      drawCover(ctx, bgDith, -1240, -720, 2480, 1440, 1.05, 0, 0);
      const vg = ctx.createRadialGradient(0, 0, 200, 0, 0, 1220);
      vg.addColorStop(0, "rgba(5,5,7,0.44)");
      vg.addColorStop(0.58, "rgba(5,5,7,0.68)");
      vg.addColorStop(1, "rgba(5,5,7,0.96)");
      ctx.fillStyle = vg;
      ctx.fillRect(-1240, -720, 2480, 1440);
      ctx.restore();
    }

    // 2. Soft wide prismatic brandbook wash (ZERO harsh circle ball!)
    ctx.save();
    applyLayer3D(ctx, cam, 0, -10, -210);
    ctx.globalCompositeOperation = "screen";
    const pSc = lerp(1.15, 1.48, aeBellSoft(uAll));
    ctx.rotate(lerp(-0.30, -0.16, uAll));
    ctx.globalAlpha = 0.44;
    ctx.drawImage(cache.prismWarm, -580 * pSc, -460 * pSc, 1160 * pSc, 860 * pSc);
    ctx.globalAlpha = 0.40;
    ctx.drawImage(cache.prismCool, -600 * pSc, -300 * pSc, 1200 * pSc, 860 * pSc);
    ctx.restore();

    // 3. Official 3D SHKI Ring Logo gracefully behind clean typography
    if (cache.logos.ring_solid_light) {
      ctx.save();
      applyLayer3D(ctx, cam, 0, -10, 15);
      const rScale = logLerp(0.64, 0.56, expoOut(uIn));
      ctx.rotate(lerp(-0.12, -0.02, aeBellSoft(uAll)));
      ctx.globalAlpha = 0.22;
      const rw = 2350 * rScale;
      const rh = 1285 * rScale;
      ctx.drawImage(cache.logos.ring_solid_light, -rw / 2, -rh / 2, rw, rh);
      ctx.restore();
    }

    // 4. 100% CLEAN GRAND TYPOGRAPHY (NO messy pixel blob above, NO dots, NO links!)
    ctx.save();
    applyLayer3D(ctx, cam, 0, 6, 60);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = '800 120px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("ШКИ СТРОИТЕЛЬ", 0, -96);

    ctx.font = 'italic 400 52px "Times New Roman", "Georgia", serif';
    ctx.fillStyle = "rgba(245,242,236,0.94)";
    ctx.fillText("Школа креативных индустрий", 0, -6);

    const uBar = invLerp(0.24, 0.80, lt);
    if (uBar > 0) {
      const bw = 560 * expoOut(uBar);
      const bh = 90;
      const by = 110;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.65)";
      ctx.shadowBlur = 36;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = "#FFFFFF";
      roundRectPath(ctx, -bw / 2, by - bh / 2, bw, bh, 8);
      ctx.fill();
      resetShadow(ctx);

      if (uBar > 0.45) {
        ctx.fillStyle = "#0047FF";
        ctx.fillRect(-bw / 2, by - bh / 2, 10, bh);
        ctx.fillStyle = "#FF5E7E";
        ctx.fillRect(bw / 2 - 10, by - bh / 2, 10, bh);

        ctx.globalAlpha = smoothstep(invLerp(0.45, 0.92, uBar));
        ctx.font = '800 50px "Golos Text", "Bahnschrift", sans-serif';
        ctx.fillStyle = "#070708";
        ctx.fillText("ИТОГИ 2026", 0, by + 2);
      }
      ctx.restore();
    }

    const uFoot = invLerp(0.65, 1.30, lt);
    if (uFoot > 0) {
      ctx.globalAlpha = smoothstep(uFoot) * 0.90;
      ctx.font = '600 26px "Golos Text", sans-serif';
      ctx.fillStyle = "#F2EFE9";
      ctx.fillText("Творчество, технологии, возможности", 0, 214);
    }
    ctx.restore();

    drawDust3D(ctx, cam, t, "255,248,238", 0.75);
    ctx.restore();

    return {
      zoomBlur: uIn < 1 ? 0.055 * (1 - expoOut(uIn)) : 0,
      chroma: (uIn < 1 ? 4.5 * (1 - expoOut(uIn)) : 0) + finalHit * 3.5 + 0.3,
      pixelate: inPix,
      bloom: 0.30,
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
