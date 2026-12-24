/* ============================================================================
 * ACT 5 (48.4445s – 69.1639s | Bars 28–40 | 12 FULL BARS = 20.72 SECONDS!)
 *   5A (48.44–58.80s | 6 Full Bars = 10.36s): PIN 5 — КОЛЛАБОРАЦИИ!
 *      - MUCH BIGGER, CLOSER, SLOWER LEFT-TO-RIGHT 3D SWEEP (~2.6s per spotlight!)
 *      - Removed ALL side/edge text — ONLY clean bold "КОЛЛАБОРАЦИИ" at bottom +
 *        big readable titles under each zoomed close-up plate!
 *      - Live Pin 5 red/white x:/y: reticles + sweeping dashed white orbital arcs!
 *   5B (58.80–69.16s | 6 Full Bars = 10.36s): ПРЕПОДАВАТЕЛИ (Reelfolio HOVER + CURSOR)!
 *      - ULTRA-SMOOTH CONTINUOUS SPRING WEIGHTS (ZERO abrupt binary card snaps!)
 *      - 1.62s PER TEACHER (nearly 2x SLOWER for effortless reading!)
 *      - Removed "Команда ШКИ" & all side clutter text!
 *      - HUGE CENTERED TEACHER ФИО (64px Bold!) + clean studio subtitle below!
 *      - Ultra-soft wide continuous background wash (ZERO jumping colored ball!)
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T,
    clamp, clamp01, lerp, invLerp, logLerp,
    aeBellFast, aeBellSoft, smoothstep,
    pow2In, pow3Out, pow4In, pow4Out, expoOut,
    applyLayer3D, camFloat, project3D, resetShadow, roundRectPath, drawCover, hash1,
    getAudio, drawHalftoneStar3D, drawPixelAuraZones, cache
  } = E;

  const T0 = T.ACT5A;       // 48.4445s (Bar 28 — КОЛЛАБОРАЦИИ!)
  const T_MID = T.ACT5B;    // 58.8042s (Bar 34 — ПРЕПОДАВАТЕЛИ!)
  const T1 = T.ACT6;        // 69.1639s (Bar 40 — FINALE!)

  // =========================================================================
  // 5A: 48.444s – 58.804s (10.36s) — PIN 5: BIG CLOSE-UP LEFT-TO-RIGHT КОЛЛАБОРАЦИИ!
  // =========================================================================
  // 4 HUGE CLOSE-UP PLATES FROM OFFICIAL COLLEGIUM PRESENTATION (~2.59s PER PLATE — SUPER READABLE!)
  const SCAN_PLATES = [
    { key: "pptx_bely_gorod",    x: -950, y: -62, z: 20,  w: 960, h: 590, city: "ИГРА «БЕЛЫЙ ГОРОД»",    sub: "ТОП-10 из 500+ на М.Арт и грант 419 018 ₽" },
    { key: "pptx_vr_headsets",   x: 50,   y: -70, z: 45,  w: 960, h: 600, city: "VR 360° И 3D ГОРОДА",   sub: "Панорамы округа для VR и Яндекс Карты" },
    { key: "pptx_vgik_exchange", x: 1050, y: -52, z: 25,  w: 960, h: 590, city: "МОСКВА И СТАРЫЙ ОСКОЛ", sub: "Детский форум, Алгоритм успеха и Культурный знак" },
    { key: "pptx_syazd_ekb",     x: 2050, y: -62, z: 40,  w: 960, h: 600, city: "ЕКАТЕРИНБУРГ И ВГИК",   sub: "IV Всероссийский съезд ШКИ и обмен опытом" },
  ];

  const TRACK_PTS = [];
  for (let i = 0; i < 32; i++) {
    TRACK_PTS.push({
      wx: lerp(-1400, 2500, hash1(i * 37.3 + 4)),
      wy: lerp(-380, 290,   hash1(i * 61.9 + 7)),
      wz: lerp(-120, 150,   hash1(i * 19.7 + 2)),
      isRed: i % 3 === 0,
      hasLabel: i % 2 === 0,
    });
  }

  const splatCanvas = document.createElement("canvas");
  splatCanvas.width = 960;
  splatCanvas.height = 600;
  const splatCtx = splatCanvas.getContext("2d");

  function drawGaussianSplatPlate(ctx, img, w, h) {
    if (!img) return;
    splatCtx.clearRect(0, 0, 960, 600);
    splatCtx.save();
    splatCtx.filter = "contrast(112%) saturate(96%)";
    drawCover(splatCtx, img, 0, 0, 960, 600, 1.04, 0, -0.04);
    splatCtx.filter = "none";

    splatCtx.globalCompositeOperation = "destination-in";
    const rg = splatCtx.createRadialGradient(480, 300, 150, 480, 300, 475);
    rg.addColorStop(0.0, "rgba(255,255,255,1)");
    rg.addColorStop(0.68, "rgba(255,255,255,0.96)");
    rg.addColorStop(0.90, "rgba(255,255,255,0.40)");
    rg.addColorStop(1.0, "rgba(255,255,255,0)");
    splatCtx.fillStyle = rg;
    splatCtx.fillRect(0, 0, 960, 600);
    splatCtx.restore();

    ctx.drawImage(splatCanvas, -w / 2, -h / 2, w, h);
  }

  function draw5A(ctx, t) {
    const aud = getAudio(t);
    const lt = t - T0;
    const dur = T_MID - T0; // 10.3597s!
    const uAll = clamp01(lt / dur);

    const uIn = invLerp(T0, T0 + 0.42, t);
    const inX = 220 * (1 - pow4Out(uIn));
    const inAlpha = lerp(0.30, 1.0, pow4Out(uIn));
    const inPix = 1 + 38 * pow2In(1 - uIn);

    const uExit = invLerp(T_MID - 0.38, T_MID, t);
    const exitX = -220 * pow4In(uExit);
    const exitFade = 1 - smoothstep(invLerp(T_MID - 0.36, T_MID, t));
    const exitPix = 1 + 38 * pow2In(uExit);

    // Smooth, unhurried, CLOSE-UP left-to-right 3D dolly + floating 3D camera drift!
    const fl = camFloat(t, 0.90);
    const cam = {
      x: lerp(-950, 2050, aeBellSoft(uAll)) + fl.dx * 0.75,
      y: lerp(-20, -30, aeBellSoft(uAll)) + fl.dy,
      zoom: logLerp(1.14, 1.22, Math.sin(uAll * Math.PI) * 0.5 + 0.5) * fl.dZoom,
      roll: fl.dRoll,
    };

    ctx.fillStyle = "#040406";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha * exitFade;
    ctx.translate(inX + exitX, 0);

    // 0. Dark Monochrome Bayer Texture + Glowing Pink/Magenta & Cobalt Pixelized Aura Zones!
    const bg5A = cache.dithers["shki_hall_vr"];
    if (bg5A) {
      ctx.save();
      applyLayer3D(ctx, { x: fl.dx * 0.5, y: fl.dy * 0.5, zoom: 1.0, roll: fl.dRoll * 0.4 }, 0, 0, -320);
      ctx.globalAlpha = 0.18;
      ctx.filter = "grayscale(90%) contrast(120%) brightness(78%)";
      drawCover(ctx, bg5A, -1240, -720, 2480, 1440, 1.05, 0, 0);
      ctx.filter = "none";
      const vg5 = ctx.createRadialGradient(0, 0, 160, 0, 0, 1220);
      vg5.addColorStop(0, "rgba(4,4,6,0.48)");
      vg5.addColorStop(0.60, "rgba(4,4,6,0.72)");
      vg5.addColorStop(1, "rgba(4,4,6,0.96)");
      ctx.fillStyle = vg5;
      ctx.fillRect(-1240, -720, 2480, 1440);
      ctx.restore();
    }

    drawPixelAuraZones(ctx, { x: fl.dx, y: fl.dy, zoom: fl.dZoom, roll: fl.dRoll }, t, {
      alpha: 0.78,
      cell: 18,
      worldZ: -180,
      zones: [
        { x: -640, y: -260, r: 440, col: [238, 48, 138], spd: 0.42, ph: 0.5 },
        { x:  650, y:  240, r: 460, col: [36, 118, 255], spd: 0.36, ph: 2.3 },
        { x:  580, y: -270, r: 380, col: [215, 36, 125], spd: 0.46, ph: 4.1 },
        { x: -580, y:  250, r: 390, col: [72, 215, 232], spd: 0.38, ph: 5.4 },
      ],
    });

    // Clean dark backdrop without corner stars so Pin 5 reticles & plates stand out cleanly

    // 1. Huge Close-Up 3D Gaussian-Splat Plates
    for (let i = 0; i < SCAN_PLATES.length; i++) {
      const pl = SCAN_PLATES[i];
      if (Math.abs(pl.x - cam.x) > 1800) continue;
      ctx.save();
      applyLayer3D(ctx, cam, pl.x, pl.y, pl.z);
      drawGaussianSplatPlate(ctx, cache.images[pl.key], pl.w, pl.h);
      ctx.restore();
    }

    // 2. Sweeping Dashed White 3D Orbital Arcs (Pin 5 signature!)
    const projPlates = SCAN_PLATES.map(pl => project3D(cam, pl.x, pl.y, pl.z));
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.62)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 9]);
    ctx.lineDashOffset = -lt * 46;

    for (let k = 0; k < 4; k++) {
      const oc = project3D(cam, -950 + k * 1000, -40, 10);
      if (oc.x < -700 || oc.x > W + 700) continue;
      ctx.save();
      ctx.translate(oc.x, oc.y);
      ctx.rotate(-0.18 + k * 0.22 + lt * 0.03);
      ctx.beginPath();
      ctx.ellipse(0, 0, 560 * oc.scale, 220 * oc.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < projPlates.length - 1; i++) {
      const a = projPlates[i], b = projPlates[i + 1];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 180, b.x, b.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 3. Pin 5 Live 3D-to-2D Red/White Tracking Reticles + `x: / y:` Coordinates!
    ctx.save();
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    for (let i = 0; i < TRACK_PTS.length; i++) {
      const tp = TRACK_PTS[i];
      const p = project3D(cam, tp.wx, tp.wy, tp.wz);
      if (p.x < 40 || p.x > W - 140 || p.y < 50 || p.y > H - 190) continue;

      const sz = tp.isRed ? 12 : 9;
      ctx.strokeStyle = tp.isRed ? "#E03C31" : "rgba(255,255,255,0.82)";
      ctx.lineWidth = tp.isRed ? 1.8 : 1.2;
      ctx.strokeRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
      if (tp.isRed) {
        ctx.fillStyle = "#E03C31";
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      }
      if (tp.hasLabel) {
        ctx.fillStyle = tp.isRed ? "#FF8A80" : "rgba(255,255,255,0.82)";
        ctx.fillText(`x:${Math.round(p.x)} y:${Math.round(p.y)}`, p.x + sz + 5, p.y);
      }
    }

    // BIG, CRISP, READABLE Project & Collaboration Labels directly under each close-up plate!
    for (let i = 0; i < SCAN_PLATES.length; i++) {
      const pl = SCAN_PLATES[i];
      const p = projPlates[i];
      if (p.x < -440 || p.x > W + 440) continue;
      // Smooth proximity focus boost when plate is near screen center!
      const focus = clamp01(1 - Math.abs(p.x - W / 2) / 680);
      ctx.save();
      ctx.globalAlpha = lerp(0.50, 1.0, focus);
      const boxY = p.y + 248 * p.scale;
      ctx.fillStyle = "rgba(0,0,0,0.92)";
      ctx.strokeStyle = "#1B56C9";
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, p.x - 360, boxY - 54, 720, 114, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '800 42px "Golos Text", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(pl.city, p.x, boxY - 14);

      ctx.font = '600 26px "Golos Text", sans-serif';
      ctx.fillStyle = "#8BB8FF";
      ctx.fillText(pl.sub, p.x, boxY + 30);
      ctx.restore();
    }
    ctx.restore();

    // 4. ULTRA-CLEAN ENLARGED BOTTOM LABEL (ZERO side/extra text!)
    const fg = ctx.createLinearGradient(0, H - 175, 0, H);
    fg.addColorStop(0, "rgba(0,0,0,0)");
    fg.addColorStop(0.55, "rgba(0,0,0,0.86)");
    fg.addColorStop(1, "rgba(0,0,0,0.98)");
    ctx.fillStyle = fg;
    ctx.fillRect(0, H - 175, W, 175);

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '800 72px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("ПРОЕКТЫ И КОЛЛАБОРАЦИИ", W / 2, H - 72);
    ctx.restore();

    ctx.restore();

    return {
      dirBlurX: (uIn < 1 ? -30 * (1 - pow4Out(uIn)) : 0) + (uExit > 0 ? -34 * pow4In(uExit) : 0),
      chroma: 0.9 + (uIn < 1 ? 3.8 * (1 - pow4Out(uIn)) : 0) + (uExit > 0 ? 4.5 * pow4In(uExit) : 0),
      pixelate: Math.max(inPix, exitPix),
      bloom: 0.22,
      vignette: 0.34,
    };
  }

  // =========================================================================
  // 5B: 58.804s – 69.164s (10.36s!) — ПРЕПОДАВАТЕЛИ (ULTRA-SMOOTH HOVER + HUGE ФИО!)
  //   - Continuous liquid-smooth card weights (ZERO abrupt binary snaps!)
  //   - 1.62s per mentor (almost 2x slower so every name is super easy to read!)
  //   - Removed "Команда ШКИ" & all edge text!
  //   - HUGE centered teacher ФИО (64px) + clean studio name below!
  //   - Ultra-soft wide continuous background wash (ZERO jumping ball!)
  // =========================================================================
  // All 6 SHKI Mentors enriched with their real 2026 Collegium Presentation achievements!
  const TEAM = [
    { key: "site_teacher_photo",  name: "Никита Польшин",   studio: "Фото и видеопроизводство", win: "Грант Росмолодёжи 821 280 ₽ и Большая перемена", rgb: [176, 124, 255] },
    { key: "site_teacher_anim",   name: "Николай Солдатов", studio: "Анимация и 3D графика",    win: "Мультфильмы о космосе и 3D-модели города",        rgb: [255, 160, 40]  },
    { key: "site_teacher_design", name: "Дарья Кирьянова",  studio: "Дизайн",                   win: "Дипломы I и III степени «Смоленск 2126»",         rgb: [56, 200, 255]  },
    { key: "site_teacher_vr",     name: "Кирилл Блинов",    studio: "VR и AR технологии",       win: "Панорамы 360° для VR и диплом «Код памяти»",      rgb: [255, 108, 160] },
    { key: "site_teacher_sound",  name: "Никита Блинов",    studio: "Звукорежиссура",           win: "Проект в ПФКИ «Музконтент» и Алгоритм успеха",    rgb: [75, 232, 122]  },
    { key: "site_teacher_music",  name: "Александр Спицын", studio: "Электронная музыка",       win: "Музыкальные проекты и лауреаты конкурсов РФ",     rgb: [255, 212, 60]  },
  ];

  function drawOversizedCursor(ctx, x, y, scale, clickRipple, accent) {
    if (clickRipple > 0 && clickRipple < 1) {
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.globalAlpha = (1 - clickRipple) * 0.78;
      ctx.lineWidth = 3 * (1 - clickRipple) + 1;
      ctx.beginPath();
      ctx.arc(x, y, lerp(14, 92, expoOut(clickRipple)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.shadowColor = "rgba(0,0,0,0.48)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 10;

    const s = 5.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 21 * s);
    ctx.lineTo(5.6 * s, 16.0 * s);
    ctx.lineTo(9.4 * s, 23.6 * s);
    ctx.lineTo(12.6 * s, 22.0 * s);
    ctx.lineTo(8.8 * s, 14.5 * s);
    ctx.lineTo(15.6 * s, 14.5 * s);
    ctx.closePath();
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    resetShadow(ctx);
    ctx.strokeStyle = "#111114";
    ctx.lineWidth = 4.0;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }

  function draw5B(ctx, t) {
    const aud = getAudio(t);
    const lt = t - T_MID;
    const dur = T1 - T_MID; // 10.3597s!
    const uAll = clamp01(lt / dur);

    const uIn = invLerp(T_MID, T_MID + 0.42, t);
    const inX = 220 * (1 - pow4Out(uIn));
    const inAlpha = lerp(0.30, 1.0, pow4Out(uIn));
    const inPix = 1 + 38 * pow2In(1 - uIn);

    const uExit = invLerp(T1 - 0.38, T1, t);
    const exitX = -220 * pow4In(uExit);
    const exitFade = 1 - smoothstep(invLerp(T1 - 0.36, T1, t));
    const exitPix = 1 + 38 * pow2In(uExit);

    const cardBaseX = (i) => lerp(285, 1635, i / 5);
    const cardBaseY = (i) => 382 + Math.pow((i - 2.5) / 2.5, 2) * 40;
    const cardBaseRot = (i) => ((i - 2.5) / 2.5) * 0.075;

    // 1.56s per mentor across 6 mentors (9.36s total, smooth entry 0.55s + smooth exit 0.45s!)
    const entryDur = 0.55;
    const stepDur = 1.56;
    const moveDur = 0.52; // extra silky glide between cards!

    let curX, curY, curScale = 1.0, clickRipple = 0;
    // Continuous floating index in [0..5] for LIQUID-SMOOTH card weights & background RGB!
    let focusFloat = 0.0;
    let enterStrength = 1.0;

    if (lt < entryDur) {
      const u = lt / entryDur;
      curX = cardBaseX(0) + 18;
      curY = lerp(1240, cardBaseY(0) + 40, pow3Out(u));
      focusFloat = 0.0;
      enterStrength = smoothstep(invLerp(0.25, 0.95, u));
    } else if (lt < entryDur + 6 * stepDur) {
      const mT = lt - entryDur;
      const k = clamp(Math.floor(mT / stepDur), 0, 5);
      const inK = mT - k * stepDur;
      if (k === 0) {
        focusFloat = 0.0;
        curX = cardBaseX(0) + 18;
        curY = cardBaseY(0) + 40;
      } else if (inK < moveDur) {
        const u = aeBellFast(inK / moveDur);
        focusFloat = lerp(k - 1, k, u);
        curX = lerp(cardBaseX(k - 1) + 18, cardBaseX(k) + 18, u);
        curY = lerp(cardBaseY(k - 1) + 40, cardBaseY(k) + 40, u) - Math.sin(u * Math.PI) * 18;
      } else {
        focusFloat = k;
        curX = cardBaseX(k) + 18;
        curY = cardBaseY(k) + 40;
      }
      const clickAt = k === 0 ? 0.04 : moveDur;
      const ct = inK - clickAt;
      if (ct >= 0 && ct < 0.11) curScale = lerp(1.0, 0.85, pow2In(ct / 0.11));
      else if (ct >= 0.11 && ct < 0.34) curScale = lerp(0.85, 1.0, expoOut((ct - 0.11) / 0.23));
      if (ct >= 0 && ct < 0.45) clickRipple = ct / 0.45;
    } else {
      const u = clamp01((lt - (entryDur + 6 * stepDur)) / 0.45);
      curX = lerp(cardBaseX(5) + 18, -220, pow4In(u));
      curY = cardBaseY(5) + 40;
      focusFloat = 5.0;
    }

    // Continuously blended RGB color across mentors (ZERO sudden color jumps!)
    const iLo = clamp(Math.floor(focusFloat), 0, 5);
    const iHi = clamp(Math.ceil(focusFloat), 0, 5);
    const frac = focusFloat - iLo;
    const rgbNow = [
      lerp(TEAM[iLo].rgb[0], TEAM[iHi].rgb[0], frac),
      lerp(TEAM[iLo].rgb[1], TEAM[iHi].rgb[1], frac),
      lerp(TEAM[iLo].rgb[2], TEAM[iHi].rgb[2], frac),
    ];
    const accentNow = `rgb(${Math.round(rgbNow[0])},${Math.round(rgbNow[1])},${Math.round(rgbNow[2])})`;

    ctx.fillStyle = "#060608";
    ctx.fillRect(0, 0, W, H);

    const fl = camFloat(t, 0.58);
    const cam5B = { x: fl.dx * 0.6, y: fl.dy * 0.6, zoom: fl.dZoom, roll: fl.dRoll * 0.55 };

    ctx.save();
    ctx.globalAlpha = inAlpha * exitFade;
    ctx.translate(inX + exitX, 0);

    // Subtle Dark Monochrome Bayer School Texture behind mentor fan
    const bg5B = cache.dithers["shki_hall_vr"];
    if (bg5B) {
      ctx.save();
      applyLayer3D(ctx, { x: cam5B.x * 0.5, y: cam5B.y * 0.5, zoom: 1.0, roll: cam5B.roll * 0.5 }, 0, 0, -300);
      ctx.globalAlpha = 0.16;
      ctx.filter = "grayscale(90%) contrast(120%) brightness(78%)";
      drawCover(ctx, bg5B, -1240, -720, 2480, 1440, 1.04, 0, 0);
      ctx.filter = "none";
      const vg5b = ctx.createRadialGradient(0, 0, 180, 0, 0, 1220);
      vg5b.addColorStop(0, "rgba(6,6,8,0.44)");
      vg5b.addColorStop(0.62, "rgba(6,6,8,0.72)");
      vg5b.addColorStop(1, "rgba(6,6,8,0.96)");
      ctx.fillStyle = vg5b;
      ctx.fillRect(-1240, -720, 2480, 1440);
      ctx.restore();
    }

    // Smooth Bayer-Pixelated Aura Zones tinted with active mentor accent + pink/cyan!
    drawPixelAuraZones(ctx, cam5B, t, {
      alpha: 0.72,
      cell: 18,
      worldZ: -180,
      zones: [
        { x: -640, y: -250, r: 440, col: [Math.round(rgbNow[0]), Math.round(rgbNow[1]), Math.round(rgbNow[2])], spd: 0.40, ph: 0.4 },
        { x:  660, y:  250, r: 460, col: [238, 48, 138], spd: 0.36, ph: 2.2 },
        { x:  600, y: -270, r: 390, col: [Math.round(rgbNow[0]), Math.round(rgbNow[1]), Math.round(rgbNow[2])], spd: 0.44, ph: 4.0 },
        { x: -600, y:  270, r: 380, col: [72, 215, 232], spd: 0.38, ph: 5.3 },
      ],
    });

    // Clean gallery framing — ZERO distracting edge stars in 5B!

    // Gentle floating 3D drift applied to mentor fan + cursor so nothing sits stiffly static!
    ctx.save();
    ctx.translate(W / 2 + fl.dx * 0.38, H / 2 + fl.dy * 0.38);
    ctx.rotate(fl.dRoll * 0.35);
    ctx.scale(fl.dZoom, fl.dZoom);
    ctx.translate(-W / 2, -H / 2);

    // Compute CONTINUOUS smooth hover weight per card (eliminates abrupt card snapping 100%!)
    const weights = TEAM.map((_, i) => Math.exp(-Math.pow(focusFloat - i, 2) / 0.22) * enterStrength);
    // Draw back-to-front sorted by weight so the rising card glides seamlessly over neighbors!
    const drawOrder = [0, 1, 2, 3, 4, 5].sort((a, b) => weights[a] - weights[b]);
    const cw = 316, ch = 438;

    for (const i of drawOrder) {
      const m = TEAM[i];
      const w = weights[i]; // smooth 0.0 -> 1.0!
      // Smooth continuous parting of neighbors away from focusFloat
      const delta = i - focusFloat;
      const partX = Math.tanh(delta * 1.4) * 52 * (1 - w * 0.7) * enterStrength;
      const liftY = lerp(16, -64, w);
      const sc = lerp(0.93, 1.18, w);
      const rot = cardBaseRot(i) * (1 - w);

      const px = cardBaseX(i) + partX;
      const py = cardBaseY(i) + liftY;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.scale(sc, sc);

      ctx.shadowColor = "rgba(0,0,0,0.72)";
      ctx.shadowBlur = lerp(24, 52, w);
      ctx.shadowOffsetY = lerp(10, 26, w);
      ctx.fillStyle = "#111115";
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 18);
      ctx.fill();
      resetShadow(ctx);

      ctx.save();
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 18);
      ctx.clip();
      const img = cache.images[m.key + "_card"] || cache.images[m.key];
      if (img) drawCover(ctx, img, -cw / 2, -ch / 2, cw, ch, lerp(1.0, 1.07, w), 0, -0.08);
      const dimAlpha = lerp(0.46, 0.0, w);
      if (dimAlpha > 0.01) {
        ctx.fillStyle = `rgba(7,7,8,${dimAlpha})`;
        ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
      }
      ctx.restore();

      const borderCol = `rgba(${Math.round(lerp(255, m.rgb[0], w))},${Math.round(lerp(255, m.rgb[1], w))},${Math.round(lerp(255, m.rgb[2], w))},${lerp(0.14, 0.92, w)})`;
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = lerp(1.1, 2.8, w);
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 18);
      ctx.stroke();
      ctx.restore();
    }

    // HUGE, CENTERED, CRYSTAL-READABLE TEACHER ФИО + CLEAN STUDIO NAME (ZERO "Команда ШКИ" / edge clutter!)
    // Smooth cross-dissolve + gentle Y float between mentors as focusFloat glides!
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < TEAM.length; i++) {
      const w = weights[i];
      if (w < 0.04) continue;
      const m = TEAM[i];
      const textAlpha = smoothstep(invLerp(0.18, 0.85, w));
      if (textAlpha <= 0.01) continue;
      const dy = (1 - textAlpha) * 24;
      const mCol = `rgb(${m.rgb[0]},${m.rgb[1]},${m.rgb[2]})`;

      ctx.save();
      ctx.globalAlpha = textAlpha;
      // Huge 76px teacher ФИО centered below cards!
      ctx.font = '800 76px "Golos Text", "Bahnschrift", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(m.name, W / 2, H - 196 + dy);

      // Clean studio title right underneath (ZERO dots, ZERO slashes!)
      ctx.font = '700 36px "Golos Text", sans-serif';
      ctx.fillStyle = mCol;
      ctx.fillText(m.studio, W / 2, H - 122 + dy);

      // Real 2026 Collegium presentation achievement highlight
      ctx.font = '600 28px "Golos Text", sans-serif';
      ctx.fillStyle = "rgba(242, 245, 252, 0.92)";
      ctx.fillText(m.win, W / 2, H - 68 + dy);
      ctx.restore();
    }
    ctx.restore();

    // Oversized Cursor gliding smoothly on top
    drawOversizedCursor(ctx, curX, curY, curScale, clickRipple, accentNow);
    ctx.restore(); // close floating 3D camera transform

    ctx.restore();

    return {
      dirBlurX: (uIn < 1 ? -30 * (1 - pow4Out(uIn)) : 0) + (uExit > 0 ? -34 * pow4In(uExit) : 0),
      chroma: (uIn < 1 ? 3.8 * (1 - pow4Out(uIn)) : 0) + (uExit > 0 ? 4.5 * pow4In(uExit) : 0.3),
      pixelate: Math.max(inPix, exitPix),
      bloom: 0.22,
      vignette: 0.34,
    };
  }

  E.registerStage({
    name: "act5_collab_and_team",
    t0: T0,
    t1: T1,
    draw(ctx, t) {
      if (t < T_MID) return draw5A(ctx, t);
      return draw5B(ctx, t);
    }
  });
})();
