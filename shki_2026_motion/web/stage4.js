/* ============================================================================
 * ACT 4 (41.5380s – 48.4445s | Bars 24–28 | MASSIVE DROP 1 — WINS & GRANTS!) — v6
 *   - PIN 3 Electric Cobalt (#0047FF) Swiss Op-Art Glyph Matrix (◎ <-> ✳)
 *   - REAL SHKI 2026 PHOTOS TINTED ELECTRIC COBALT BLUE on the background
 *   - Floating 3D camera parallax (camFloat) + real FFT audio pulse on glyphs
 *   - Glowing Pink/Magenta & Cyan Bayer-Pixelated Aura Zones + 3D Halftone Stars
 *   - ZERO dots (•), ZERO slashes (//), ZERO equalizers!
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T, BAR, beatPulse,
    clamp, clamp01, lerp, invLerp,
    aeBellSoft, smoothstep,
    pow2In, pow4In, expoOut,
    applyLayer3D, camFloat, roundRectPath, drawCover,
    getAudio, drawHalftoneStar3D, drawHalftoneMedal3D, drawHalftoneTrophy3D, drawPixelAuraZones, cache
  } = E;

  const T0 = T.DROP1;       // 41.5380s (Bar 24 — DROP 1!)
  const T1 = T.ACT5A;       // 48.4445s (Bar 28 — Silky Pixel Transition into КОЛЛАБОРАЦИИ!)

  // EXACT OFFICIAL 2026 COLLEGIUM PRESENTATION DATA & PHOTOS (16.12.2026)
  const STATS = [
    {
      num: "1 240 298 ₽",
      label: "ГРАНТЫ И ПРЕМИИ 2026",
      detail: "Росмолодёжь 821 280 ₽ и М.Арт 419 018 ₽",
      photo: "pptx_bely_gorod"
    },
    {
      num: "66% ПОБЕД",
      label: "65 УЧАСТИЙ В КОНКУРСАХ",
      detail: "Мастер звука, ВеснуШКИ, Код искусства",
      photo: "pptx_diploma_kid1"
    },
    {
      num: "242 СТУДИЙЦА",
      label: "110 МЕРОПРИЯТИЙ И 100+ ЭКСКУРСИЙ",
      detail: "388 билетов по Пушкинской карте",
      photo: "pptx_hall_crowd"
    },
    {
      num: "6 ДИПЛОМОВ РФ",
      label: "ИСКУССТВО ИНТЕЛЛЕКТА",
      detail: "Выставка «Смоленск 2126» и «Нейрокод»",
      photo: "pptx_ai_smolensk"
    },
  ];

  // Offscreen duotone cobalt photo canvas
  const duoCanvas = document.createElement("canvas");
  duoCanvas.width = 960;
  duoCanvas.height = 540;
  const duoCtx = duoCanvas.getContext("2d", { alpha: false });

  E.registerStage({
    name: "act4_cobalt_wins",
    t0: T0,
    t1: T1,
    draw(ctx, t) {
      const aud = getAudio(t);
      const lt = t - T0;
      const kick = beatPulse(t, 96, 0.16);

      const uIn = invLerp(T0, T0 + 0.36, t);
      const inScale = lerp(1.16, 1.0, expoOut(uIn));
      const inPix = 1 + 40 * pow2In(1 - uIn);

      const uExit = invLerp(T1 - 0.36, T1, t);
      const exitX = -220 * pow4In(uExit);
      const exitFade = 1 - smoothstep(invLerp(T1 - 0.34, T1, t));
      const exitPix = 1 + 38 * pow2In(uExit);

      const barIdx = clamp(Math.floor(lt / BAR), 0, 3);
      const barTLocal = lt - barIdx * BAR;
      const barU = barTLocal / BAR;
      const st = STATS[barIdx];

      const cutInPix  = barIdx > 0 ? (1 + 26 * pow2In(clamp01(1 - barTLocal / 0.18))) : 1;
      const cutOutPix = barIdx < 3 ? (1 + 26 * pow2In(clamp01((barTLocal - (BAR - 0.18)) / 0.18))) : 1;

      // Floating 3D camera drift for rich depth parallax!
      const fl = camFloat(t, 0.95);
      const cam = {
        x: fl.dx,
        y: fl.dy,
        zoom: inScale * fl.dZoom * (1 + kick * 0.012),
        roll: fl.dRoll,
      };

      // 1. Solid Electric Cobalt Base (#0047FF)
      ctx.fillStyle = "#0047FF";
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalAlpha = exitFade;
      ctx.translate(exitX, 0);

      // 2. REAL SHKI 2026 PHOTO TINTED ELECTRIC COBALT BLUE ON THE BACKGROUND!
      const bgImg = cache.images[st.photo];
      if (bgImg) {
        duoCtx.fillStyle = "#002A99";
        duoCtx.fillRect(0, 0, 960, 540);
        duoCtx.save();
        duoCtx.filter = "grayscale(100%) contrast(135%) brightness(105%)";
        drawCover(duoCtx, bgImg, 0, 0, 960, 540, lerp(1.04, 1.14, aeBellSoft(barU)), 0, -0.04);
        duoCtx.filter = "none";
        duoCtx.globalCompositeOperation = "multiply";
        duoCtx.fillStyle = "#0058FF";
        duoCtx.fillRect(0, 0, 960, 540);
        duoCtx.globalCompositeOperation = "screen";
        duoCtx.fillStyle = "rgba(0, 62, 240, 0.42)";
        duoCtx.fillRect(0, 0, 960, 540);
        duoCtx.restore();

        ctx.save();
        applyLayer3D(ctx, { x: cam.x * 0.5, y: cam.y * 0.5, zoom: 1.06, roll: cam.roll * 0.45 }, 0, 0, -200);
        ctx.globalAlpha = 0.64;
        ctx.drawImage(duoCanvas, -1120, -640, 2240, 1280);
        ctx.restore();
      }

      // 2.5 LUSH Hot-Pink / Magenta Bayer-Pixelated Aura Clouds wrapping around ALL 4 corner 3D elements!
      drawPixelAuraZones(ctx, cam, t, {
        alpha: 0.94,
        cell: 16,
        worldZ: -110,
        zones: [
          { x: -755, y: -325, r: 540, col: [255, 36, 152], spd: 0.44, ph: 0.3 + barIdx },
          { x:  755, y:  325, r: 560, col: [255, 36, 152], spd: 0.40, ph: 2.1 + barIdx },
          { x:  745, y: -325, r: 490, col: [248, 52, 174], spd: 0.48, ph: 3.9 + barIdx },
          { x: -745, y:  325, r: 490, col: [248, 52, 174], spd: 0.42, ph: 5.2 + barIdx },
        ],
      });

      // 3. Full-bleed Pin 3 Swiss Grid (32x18) of crisp white ◎ <-> ✳ glyphs floating in 3D!
      const cols = 34, rows = 20;
      const spanW = 2240, spanH = 1280;
      const cw = spanW / cols, ch = spanH / rows;
      const waveT = lt * 3.8 + barIdx * 1.4;

      ctx.save();
      applyLayer3D(ctx, cam, 0, 0, -45);
      ctx.strokeStyle = "rgba(255,255,255,0.88)";
      ctx.fillStyle = "rgba(255,255,255,0.88)";

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = (c + 0.5) * cw - spanW / 2;
          const cy = (r + 0.5) * ch - spanH / 2;
          const dx = (c - cols / 2) * 0.24;
          const dy = (r - rows / 2) * 0.24;
          const dist = Math.hypot(dx, dy);
          const val = (Math.sin(dx * 0.95 + dy * 0.72 - waveT) + Math.cos(dist * 1.25 - waveT * 1.3)) * 0.5;
          const rad = 13.5 + kick * 2.2 + aud.bass * 2.4;

          if (val > 0.14) {
            const spokes = 8;
            const rot = val * 1.3 + lt * 1.1;
            const sr = rad * lerp(0.75, 1.12, clamp01((val - 0.14) / 0.86));
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            for (let k = 0; k < spokes; k++) {
              const a = rot + (k * Math.PI) / spokes;
              ctx.moveTo(cx - Math.cos(a) * sr, cy - Math.sin(a) * sr);
              ctx.lineTo(cx + Math.cos(a) * sr, cy + Math.sin(a) * sr);
            }
            ctx.stroke();
          } else {
            const rr = rad * lerp(0.58, 0.96, clamp01((0.14 - val) / 1.14));
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(cx, cy, rr, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx, cy, rr * 0.40, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();

      // 4. Clean Architectural Black Swiss Stat Slab floating in 3D parallax (ENLARGED for fast effortless reading!)
      const uCard = clamp01(barTLocal / 0.22);
      const cardScale = lerp(1.08, 1.0, expoOut(uCard)) * (1 + kick * 0.012);
      const slabW = 1380;
      const slabH = 416;

      ctx.save();
      applyLayer3D(ctx, cam, 0, 0, 38);
      ctx.scale(cardScale, cardScale);

      ctx.fillStyle = "rgba(0,0,0,0.48)";
      roundRectPath(ctx, -slabW / 2 + 16, -slabH / 2 + 16, slabW, slabH, 16);
      ctx.fill();

      ctx.fillStyle = "rgba(6,6,10,0.95)";
      roundRectPath(ctx, -slabW / 2, -slabH / 2, slabW, slabH, 16);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.6;
      roundRectPath(ctx, -slabW / 2, -slabH / 2, slabW, slabH, 16);
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '800 136px "Golos Text", "Bahnschrift", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(st.num, 0, -54);

      ctx.font = '800 42px "Golos Text", sans-serif';
      ctx.fillStyle = "#5CE1E6";
      ctx.fillText(st.label, 0, 60);

      ctx.font = '600 32px "Golos Text", sans-serif';
      ctx.fillStyle = "rgba(245,242,236,0.94)";
      ctx.fillText(st.detail, 0, 128);
      ctx.restore();

      // 5. Lush Pink/Magenta Halos + Refined 4-corner 3D accents (LEFT Medal, RIGHT Trophy Cup, diagonal Stars!)
      const pinkHalos = [
        [196, 222, 290],
        [W - 196, H - 220, 300],
        [W - 205, 205, 250],
        [205, H - 205, 250],
      ];
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (const [hx, hy, hr] of pinkHalos) {
        const pg = ctx.createRadialGradient(hx, hy, hr * 0.08, hx, hy, hr * (1 + aud.bass * 0.12));
        pg.addColorStop(0.0, "rgba(255, 42, 158, 0.58)");
        pg.addColorStop(0.48, "rgba(235, 32, 142, 0.28)");
        pg.addColorStop(1.0, "rgba(235, 32, 142, 0)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(hx, hy, hr * (1 + aud.bass * 0.12), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      drawHalftoneMedal3D(ctx, 196, 222, 86, t, {
        seed: 1.5 + barIdx, rySpeed: 1.05, alpha: 0.94, dotStep: 4, audioBoost: aud.bass,
      });
      drawHalftoneTrophy3D(ctx, W - 196, H - 220, 90, t, {
        seed: 4.8 + barIdx, rySpeed: -0.96, alpha: 0.94, dotStep: 4, audioBoost: aud.mid,
      });
      drawHalftoneStar3D(ctx, W - 205, 205, 66, t, {
        seed: 8.3 + barIdx, rxSpeed: 0.34, rySpeed: 0.64, alpha: 0.88, dotStep: 4, audioBoost: aud.high,
      });
      drawHalftoneStar3D(ctx, 205, H - 205, 66, t, {
        seed: 2.9 + barIdx, rxSpeed: -0.34, rySpeed: 0.60, alpha: 0.88, dotStep: 4, audioBoost: aud.high,
      });

      ctx.restore();

      return {
        zoomBlur: uIn < 1 ? -0.045 * (1 - expoOut(uIn)) : 0,
        dirBlurX: uExit > 0 ? -32 * pow4In(uExit) : 0,
        chroma: kick * 1.6 + (uIn < 1 ? 4.0 * (1 - expoOut(uIn)) : 0) + (uExit > 0 ? 4.5 * pow4In(uExit) : 0),
        pixelate: Math.max(inPix, exitPix, cutInPix, cutOutPix),
        bloom: 0.14,
        vignette: 0.18,
        matteLift: 0.0,
      };
    }
  });
})();
