/* ============================================================================
 * ACT 4 (41.5380s – 48.4445s | Bars 24–28 | MASSIVE DROP 1 — WINS & GRANTS!)
 *   - PIN 3 Electric Cobalt (#0047FF) Swiss Op-Art Glyph Matrix (◎ <-> ✳)
 *   - REAL SHKI 2026 PHOTOS TINTED ELECTRIC COBALT BLUE layered directly on the
 *     background behind the white glyph matrix (User photo 3 feedback!)
 *   - 4B CV clutter scene COMPLETELY REMOVED (User photo 4 feedback!)
 *   - ZERO dots (•), ZERO slashes (//), clean big readable achievement stats +
 *     silky pixelization transitions between every stat and into Act 5!
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T, BAR, beatPulse,
    clamp, clamp01, lerp, invLerp,
    aeBellSoft, smoothstep,
    pow2In, pow4In, expoOut,
    roundRectPath, drawCover, cache
  } = E;

  const T0 = T.DROP1;       // 41.5380s (Bar 24 — DROP 1!)
  const T1 = T.ACT5A;       // 48.4445s (Bar 28 — Silky Pixel Transition into КОЛЛАБОРАЦИИ!)

  const STATS = [
    {
      num: "1 221 280 ₽",
      label: "ГРАНТЫ И ПРЕМИИ 2026",
      detail: "Росмолодёжь 821 280 ₽ и М.Арт 400 000 ₽",
      photo: "event_open_doors"
    },
    {
      num: "6 ДИПЛОМОВ",
      label: "ВСЕРОССИЙСКИЙ «НЕЙРОКОД»",
      detail: "Союз дизайнеров России, выставка в Смоленске",
      photo: "awards_diploma1"
    },
    {
      num: "ТОП-10 ИЗ 500+",
      label: "ИГРА «БЕЛЫЙ ГОРОД»",
      detail: "Сергей Хованов, лауреат М.Арт, тираж 100 экземпляров",
      photo: "studio_design2"
    },
    {
      num: "15+ ПОБЕД РФ",
      label: "ВСЕРОССИЙСКИЕ КОНКУРСЫ",
      detail: "Мастера звука, ВеснуШКИ, Сделано нами, Культурный знак",
      photo: "awards_diploma3"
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

      // Smooth pixel transition between the 4 stat cards!
      const cutInPix  = barIdx > 0 ? (1 + 28 * pow2In(clamp01(1 - barTLocal / 0.24))) : 1;
      const cutOutPix = barIdx < 3 ? (1 + 28 * pow2In(clamp01((barTLocal - (BAR - 0.22)) / 0.22))) : 1;

      // 1. Solid Electric Cobalt Base (#0047FF)
      ctx.fillStyle = "#0047FF";
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalAlpha = exitFade;
      ctx.translate(exitX, 0);

      // 2. REAL SHKI 2026 PHOTO TINTED ELECTRIC COBALT BLUE ON THE BACKGROUND! (User photo 3!)
      const bgImg = cache.images[st.photo];
      if (bgImg) {
        duoCtx.fillStyle = "#002A99";
        duoCtx.fillRect(0, 0, 960, 540);
        duoCtx.save();
        duoCtx.filter = "grayscale(100%) contrast(135%) brightness(105%)";
        drawCover(duoCtx, bgImg, 0, 0, 960, 540, lerp(1.04, 1.14, aeBellSoft(barU)), 0, -0.04);
        duoCtx.filter = "none";
        // Electric cobalt duotone tint overlay
        duoCtx.globalCompositeOperation = "multiply";
        duoCtx.fillStyle = "#0058FF";
        duoCtx.fillRect(0, 0, 960, 540);
        duoCtx.globalCompositeOperation = "screen";
        duoCtx.fillStyle = "rgba(0, 62, 240, 0.42)";
        duoCtx.fillRect(0, 0, 960, 540);
        duoCtx.restore();

        ctx.save();
        ctx.globalAlpha = 0.62;
        ctx.drawImage(duoCanvas, 0, 0, W, H);
        ctx.restore();
      }

      // 3. Full-bleed Pin 3 Swiss Grid (32x18) of crisp white ◎ <-> ✳ glyphs over blue photo!
      const cols = 32, rows = 18;
      const cw = W / cols, ch = H / rows;
      const waveT = lt * 3.8 + barIdx * 1.4;

      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(inScale * (1 + kick * 0.015), inScale * (1 + kick * 0.015));
      ctx.translate(-W / 2, -H / 2);
      ctx.strokeStyle = "rgba(255,255,255,0.88)";
      ctx.fillStyle = "rgba(255,255,255,0.88)";

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = (c + 0.5) * cw;
          const cy = (r + 0.5) * ch;
          const dx = (c - cols / 2) * 0.24;
          const dy = (r - rows / 2) * 0.24;
          const dist = Math.hypot(dx, dy);
          const val = (Math.sin(dx * 0.95 + dy * 0.72 - waveT) + Math.cos(dist * 1.25 - waveT * 1.3)) * 0.5;
          const rad = 14.0 + kick * 2.0;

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

      // 4. Clean Architectural Black Swiss Stat Slab (ZERO slashes, ZERO dots!)
      const uCard = clamp01(barTLocal / 0.24);
      const cardScale = lerp(1.10, 1.0, expoOut(uCard)) * (1 + kick * 0.010);
      const slabW = 1280;
      const slabH = 380;

      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(cardScale, cardScale);

      ctx.fillStyle = "rgba(0,0,0,0.45)";
      roundRectPath(ctx, -slabW / 2 + 16, -slabH / 2 + 16, slabW, slabH, 14);
      ctx.fill();

      ctx.fillStyle = "rgba(6,6,10,0.94)";
      roundRectPath(ctx, -slabW / 2, -slabH / 2, slabW, slabH, 14);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, -slabW / 2, -slabH / 2, slabW, slabH, 14);
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '800 132px "Golos Text", "Bahnschrift", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(st.num, 0, -42);

      ctx.font = '800 34px "Golos Text", sans-serif';
      ctx.fillStyle = "#5CE1E6";
      ctx.fillText(st.label, 0, 62);

      ctx.font = '600 26px "Golos Text", sans-serif';
      ctx.fillStyle = "rgba(245,242,236,0.92)";
      ctx.fillText(st.detail, 0, 122);
      ctx.restore();

      ctx.restore();

      return {
        zoomBlur: uIn < 1 ? -0.045 * (1 - expoOut(uIn)) : 0,
        dirBlurX: uExit > 0 ? -32 * pow4In(uExit) : 0,
        chroma: kick * 1.6 + (uIn < 1 ? 4.0 * (1 - expoOut(uIn)) : 0) + (uExit > 0 ? 4.5 * pow4In(uExit) : 0),
        pixelate: Math.max(inPix, exitPix, cutInPix, cutOutPix),
        bloom: 0.12,
        vignette: 0.16,
        matteLift: 0.0,
      };
    }
  });
})();
