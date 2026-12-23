/* ============================================================================
 * ACT 3 (27.7251s – 41.5380s | Bars 16–24 | Sub-Bass Riser -> Pre-Drop Breath!) — MASTER v2
 *   3A (27.73–34.63s | Bars 16–20): FULL-COLOR PIN 2 ("Grid Displacement Effect")!
 *      - FULL VIBRANT COLOR (NO B&W per user feedback!)
 *      - 2x SLOWER READING TIME: 4 hero milestones x 1 full bar (1.73s each!)
 *      - MUCH BIGGER READABLE TEXT (78px title / 32px subtitle) + smooth pixel cuts!
 *   3B (34.63–39.81s | Bars 20–23): Smooth Hyper-Strobe -> 8mm Fisheye 3D Dome (16 photos!)
 *   3C (39.81–41.54s | Bar 23):     Stillness Before Climax -> Pixel Implosion -> DROP 1!
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T, BAR, barT, beatPulse,
    clamp, clamp01, lerp, invLerp, logLerp,
    aeBellSoft, smoothstep,
    pow2In, pow3In, pow4In, pow4Out, expoOut,
    applyLayer3D, roundRectPath, drawCover, hash1, cache
  } = E;

  const T0 = T.ACT3;        // 27.7251s (Bar 16)
  const T_B20 = barT(20);   // 34.6316s (Bar 20)
  const T_STILL = T.STILL;  // 39.8114s (Bar 23)
  const T1 = T.DROP1;       // 41.5380s (Bar 24 — MASSIVE DROP 1!)

  // 4 FULL-COLOR Hero Milestones (1 FULL BAR = 1.727s each -> 2x more reading time!)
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

    const slotDur = BAR; // 1.7266s per milestone (2x slower & super easy to read!)
    const idx = clamp(Math.floor(lt / slotDur), 0, PIN2_BEATS.length - 1);
    const slotT = lt - idx * slotDur;
    const slotU = slotT / slotDur;
    const item = PIN2_BEATS[idx];
    const kick = beatPulse(t, 64, 0.16);

    // Smooth pixelization transition between each of the 4 milestones!
    const cutInPix  = 1 + 30 * pow2In(clamp01(1 - slotT / 0.26));
    const cutOutPix = 1 + 30 * pow2In(clamp01((slotT - (slotDur - 0.24)) / 0.24));

    ctx.fillStyle = "#060608";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha;
    ctx.translate(inX, 0);

    // Render FULL RICH COLOR real photo onto colorPlate (NO B&W!)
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

    // Smooth Pin 2 Quadtree / Block Grid Displacement in FULL COLOR!
    const step10 = Math.floor(t * 10);
    const cols = 16, rows = 9;
    const bw = 1600 / cols, bh = 900 / rows;
    const dispStrength = (0.28 + 0.52 * kick + (slotU < 0.20 ? (1 - slotU / 0.20) * 1.1 : 0));

    const cam = {
      x: lerp(-16, 16, idx / 3),
      y: lerp(6, -8, uAll),
      zoom: logLerp(1.04, 1.12, aeBellSoft(uAll)),
      roll: (idx % 2 === 0 ? 1 : -1) * 0.008 * (1 - slotU * 0.4),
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

    // MUCH BIGGER, ULTRA-READABLE Lower-Third Editorial Title Block!
    const uTxt = clamp01(slotT / 0.24);
    const txSlide = 42 * (1 - pow4Out(uTxt));
    ctx.save();
    const grad = ctx.createLinearGradient(0, H - 310, 0, H);
    grad.addColorStop(0, "rgba(6,6,8,0)");
    grad.addColorStop(0.45, "rgba(6,6,8,0.88)");
    grad.addColorStop(1, "rgba(6,6,8,0.98)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, H - 310, W, 310);

    // Big Month Badge
    ctx.fillStyle = "#FFFFFF";
    roundRectPath(ctx, 88 + txSlide, H - 234, 196, 44, 6);
    ctx.fill();
    ctx.font = '800 22px "Golos Text", sans-serif';
    ctx.fillStyle = "#060608";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(item.month, 88 + 98 + txSlide, H - 212);

    // Huge Razor-Clear Milestone Title (78px!)
    ctx.textAlign = "left";
    ctx.font = '800 78px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(item.title, 88 + txSlide, H - 134);

    // Big Crisp Subtitle (32px!)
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
  // 3B: 34.632s – 39.811s — Hyper-Strobe -> 8mm Fisheye 3D Curved Mosaic Dome!
  // =========================================================================
  const DOME_KEYS = [
    "shki_hall_vr", "studio_vr", "studio_photo2", "awards_diploma1",
    "project_voronets", "studio_anim", "event_vgik", "studio_music",
    "event_chabrets", "studio_design2", "awards_diploma2", "studio_sound",
    "event_open_doors", "studio_vr2", "event_shag", "event_alekseevka",
  ];

  const DOME_SLOTS = [];
  for (let i = 0; i < 16; i++) {
    const r = Math.floor(i / 4);
    const c = i % 4;
    const gx = (c - 1.5) * 430;
    const gy = (r - 1.5) * 265;
    const dist = Math.hypot(gx / 650, gy / 400);
    DOME_SLOTS.push({
      key: DOME_KEYS[i],
      x: gx,
      y: gy,
      z: -120 + dist * dist * 240,
      tilt: (gx / 960) * -0.14 * (gy >= 0 ? 1 : -1),
      enterAt: (i / 16) * 2.35,
    });
  }

  function draw3B(ctx, t) {
    const lt = t - T_B20;
    const dur = T_STILL - T_B20;

    // Bar 20 (1.73s): Smooth Energetic 4-Beat Photo Strobe with clean big titles
    if (lt < BAR) {
      const nFlash = 8;
      const fIdx = clamp(Math.floor((lt / BAR) * nFlash), 0, nFlash - 1);
      const fu = ((lt / BAR) * nFlash) - fIdx;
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
      const tw = tickWords[Math.floor((lt / BAR) * 4) % 4];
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

    // Bars 21–22 (3.45s): 8mm Fisheye 3D Curved Mosaic Dome Stacking!
    const dmT = lt - BAR;
    const dmDur = dur - BAR;
    const uDome = clamp01(dmT / dmDur);
    const shakeAmp = lerp(1.0, 7.5, pow2In(uDome));

    const cam = {
      x: Math.sin(t * 72.3) * shakeAmp,
      y: Math.cos(t * 88.7) * shakeAmp,
      zoom: logLerp(1.10, 0.74, aeBellSoft(uDome)),
      roll: Math.sin(uDome * Math.PI) * 0.028,
    };

    ctx.fillStyle = "#040406";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, -280);
    ctx.strokeStyle = `rgba(92, 225, 230, ${0.14 + 0.14 * uDome})`;
    ctx.lineWidth = 1.2;
    for (let r = 240; r <= 1200; r += 190) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * 1400, Math.sin(ang) * 1400);
      ctx.stroke();
    }
    ctx.restore();

    for (let i = 0; i < DOME_SLOTS.length; i++) {
      const s = DOME_SLOTS[i];
      if (dmT < s.enterAt) continue;
      const u = clamp01((dmT - s.enterAt) / 0.28);
      const sc = lerp(1.55, 1.0, expoOut(u));
      const a = clamp01(u * 2.5);
      const cw = 395, ch = 236;

      ctx.save();
      applyLayer3D(ctx, cam, s.x, s.y, s.z);
      ctx.rotate(s.tilt);
      ctx.scale(sc, sc);
      ctx.globalAlpha = a;

      ctx.save();
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 10);
      ctx.fillStyle = "#111";
      ctx.fill();
      ctx.clip();
      const img = cache.images[s.key];
      if (img) drawCover(ctx, img, -cw / 2, -ch / 2, cw, ch, 1.04, 0, 0);
      ctx.restore();

      ctx.strokeStyle = "rgba(255,255,255,0.34)";
      ctx.lineWidth = 1.4;
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 10);
      ctx.stroke();
      ctx.restore();
    }

    const countShown = Math.min(170, Math.floor(lerp(18, 170, pow2In(uDome))));
    ctx.save();
    ctx.fillStyle = "rgba(4,4,6,0.86)";
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, W / 2 - 280, H / 2 - 64, 560, 128, 14);
    ctx.fill();
    ctx.stroke();
    ctx.font = '800 58px "Golos Text", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${countShown} СОБЫТИЙ`, W / 2, H / 2 - 10);
    ctx.font = '700 22px "Golos Text", sans-serif';
    ctx.fillStyle = "#5CE1E6";
    ctx.fillText("ШКИ СТРОИТЕЛЬ 2026", W / 2, H / 2 + 36);
    ctx.restore();

    return {
      zoomBlur: 0.015 + 0.045 * pow2In(uDome),
      chroma: 2.5 + 3.5 * pow2In(uDome),
      pixelate: 1 + 22 * pow2In(clamp01(1 - dmT / 0.25)),
      bloom: 0.28,
      vignette: 0.46,
    };
  }

  // =========================================================================
  // 3C: 39.811s – 41.538s — STILLNESS BEFORE CLIMAX -> Pixel Implosion -> DROP 1!
  // =========================================================================
  function draw3C(ctx, t) {
    const lt = t - T_STILL;
    const dur = T1 - T_STILL;

    ctx.fillStyle = "#040406";
    ctx.fillRect(0, 0, W, H);

    const uImp = clamp01(lt / 0.44);
    if (uImp < 1.0) {
      const pull = pow3In(uImp);
      const cam = { x: 0, y: 0, zoom: logLerp(0.74, 0.45, pull), roll: pull * 0.22 };
      for (const s of DOME_SLOTS) {
        const px = lerp(s.x, 0, pull);
        const py = lerp(s.y, 0, pull);
        const cw = 395 * (1 - pull * 0.85);
        const ch = 236 * (1 - pull * 0.85);
        ctx.save();
        applyLayer3D(ctx, cam, px, py, lerp(s.z, 0, pull));
        ctx.globalAlpha = 1 - pull;
        const img = cache.images[s.key];
        if (img) drawCover(ctx, img, -cw / 2, -ch / 2, cw, ch, 1, 0, 0);
        ctx.restore();
      }
    }

    const uCalm = invLerp(0.30, 1.35, lt);
    const uIgnite = invLerp(1.26, dur, lt);

    // Architectural Bayer-dithered amphitheater backdrop
    const bgStill = cache.dithers["shki_hall_vr"];
    if (bgStill && lt >= 0.22) {
      ctx.save();
      ctx.globalAlpha = clamp01((lt - 0.22) * 2.2) * 0.24;
      drawCover(ctx, bgStill, 0, 0, W, H, 1.06, 0, 0);
      const vgs = ctx.createRadialGradient(W / 2, H / 2, 180, W / 2, H / 2, 1080);
      vgs.addColorStop(0, "rgba(4,4,6,0.68)");
      vgs.addColorStop(0.55, "rgba(4,4,6,0.72)");
      vgs.addColorStop(1, "rgba(4,4,6,0.96)");
      ctx.fillStyle = vgs;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    if (lt >= 0.34) {
      const uT = clamp01((lt - 0.34) / 0.22);
      const scaleTxt = lerp(0.94, 1.03, smoothstep(uCalm)) * (1 - 0.22 * pow3In(uIgnite));
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(scaleTxt, scaleTxt);
      ctx.globalAlpha = clamp01(uT * 2.2) * (1 - 0.72 * pow3In(uIgnite));
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.font = '700 30px "Golos Text", sans-serif';
      ctx.fillStyle = "#5CE1E6";
      ctx.fillText("2026", 0, -98);

      ctx.font = '800 100px "Golos Text", "Bahnschrift", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("ГЛАВНЫЕ ПОБЕДЫ", 0, -6);

      ctx.font = 'italic 400 54px "Times New Roman", serif';
      ctx.fillStyle = "rgba(242,239,233,0.90)";
      ctx.fillText("и достижения ШКИ", 0, 78);
      ctx.restore();
    }

    if (uIgnite > 0) {
      ctx.save();
      const ringR = lerp(420, 56, pow3In(uIgnite));
      ctx.strokeStyle = `rgba(0, 71, 255, ${0.95 * uIgnite})`;
      ctx.lineWidth = lerp(2, 14, pow3In(uIgnite));
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    return {
      zoomBlur: uImp < 1 ? 0.065 * (1 - uImp) : (uIgnite > 0 ? -0.06 * pow3In(uIgnite) : 0),
      chroma: uImp < 1 ? 5.0 * (1 - uImp) : (uIgnite > 0 ? 6.0 * pow3In(uIgnite) : 0.4),
      pixelate: Math.max(1 + 26 * pow2In(1 - uImp), 1 + 42 * pow2In(uIgnite)),
      bloom: 0.36,
      vignette: 0.44,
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
