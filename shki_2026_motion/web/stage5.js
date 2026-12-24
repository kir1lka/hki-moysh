/* ============================================================================
 * ACT 5 (48.4445s – 69.1639s | Bars 28–40 | 12 FULL BARS = 20.72 SECONDS!) — v9
 *   5A (48.44–58.80s | 6 Full Bars = 10.36s): ПРОЕКТЫ И КОЛЛАБОРАЦИИ!
 *      - Pure 360-degree SOFT CIRCULAR PHOTO ORBS (ZERO flat top/bottom crop!)
 *      - Dynamic DIAGONAL ZIG-ZAG PATH with real camera DWELL STOPS & SWOOPS:
 *        Stop 1 -> UP-RIGHT Stop 2 -> DOWN-RIGHT Stop 3 -> UP-RIGHT Stop 4!
 *      - Luminous curved Bezier flight conduits + animated travelling light comets
 *        + sleek rotating optical orbit rings around each circular node!
 *   5B (58.80–69.16s | 6 Full Bars = 10.36s): ПРЕПОДАВАТЕЛИ — AWWWARDS EDITORIAL
 *      SPLIT-SCREEN KINETIC PROFILE REVEAL (1 FULL BAR = 1.73s PER TEACHER!)
 *      - Left 40%: Large glossy rounded editorial portrait + glowing pixel aura +
 *        giant stylized index number (01..06)
 *      - Right 60%: Vertical Swiss trim-path divider + studio badge pill +
 *        MASSIVE 104px two-line Teacher Name + 40px 2026 Achievement highlight +
 *        6 sleek progress indicator pills along bottom!
 * ============================================================================ */
(() => {
  const E = window.SHKI;
  const {
    W, H, T, BAR,
    clamp, clamp01, lerp, invLerp, logLerp,
    aeBellFast, aeBellSoft, smoothstep,
    pow2In, pow3Out, pow4In, pow4Out, expoOut,
    applyLayer3D, camFloat, project3D, resetShadow, roundRectPath, drawCover, hash1,
    getAudio, drawPixelAuraZones, cache
  } = E;

  const T0 = T.ACT5A;       // 48.4445s (Bar 28 — ПРОЕКТЫ И КОЛЛАБОРАЦИИ!)
  const T_MID = T.ACT5B;    // 58.8042s (Bar 34 — ПРЕПОДАВАТЕЛИ!)
  const T1 = T.ACT6;        // 69.1639s (Bar 40 — FINALE!)

  // =========================================================================
  // 5A: 48.444s – 58.804s (10.36s) — SOFT CIRCULAR ORBS + DIAGONAL ZIG-ZAG STOPS!
  // =========================================================================
  // Diagonal constellation: Stop 1 (lower-left) -> Stop 2 (higher-right) -> Stop 3 (lower-right) -> Stop 4 (higher-right)!
  const SCAN_NODES = [
    {
      id: "01", key: "pptx_bely_gorod",
      x: -1180, y:  120, z: 20, diam: 620,
      city: "ИГРА «БЕЛЫЙ ГОРОД»",
      sub: "ТОП-10 из 500+ на М.Арт и грант 419 018 ₽",
      accent: [255, 86, 152],
    },
    {
      id: "02", key: "pptx_vr_headsets",
      x:  -220, y: -235, z: 52, diam: 620,
      city: "VR 360° И 3D ГОРОДА",
      sub: "Панорамы округа для VR и Яндекс Карты",
      accent: [72, 222, 245],
    },
    {
      id: "03", key: "pptx_vgik_exchange",
      x:   760, y:  145, z: 24, diam: 620,
      city: "МОСКВА И СТАРЫЙ ОСКОЛ",
      sub: "Детский форум, Алгоритм успеха и Культурный знак",
      accent: [255, 188, 56],
    },
    {
      id: "04", key: "pptx_syazd_ekb",
      x:  1740, y: -205, z: 48, diam: 620,
      city: "ЕКАТЕРИНБУРГ И ВГИК",
      sub: "IV Всероссийский съезд ШКИ и обмен опытом",
      accent: [120, 148, 255],
    },
  ];

  // Subtle ambient starfield/telemetry dots in 3D space around the zig-zag corridor
  const SPACE_DOTS = [];
  for (let i = 0; i < 36; i++) {
    SPACE_DOTS.push({
      wx: lerp(-1650, 2250, hash1(i * 37.3 + 4)),
      wy: lerp(-580, 520,   hash1(i * 61.9 + 7)),
      wz: lerp(-160, 140,   hash1(i * 19.7 + 2)),
      sz: lerp(3, 8, hash1(i * 13.1 + 9)),
      isPink: i % 3 === 0,
    });
  }

  // TRUE SQUARE 740x740 canvas for 100% pure 360-degree soft feathered circular orbs (ZERO flat top/bottom crop!)
  const orbCanvas = document.createElement("canvas");
  orbCanvas.width = 740;
  orbCanvas.height = 740;
  const orbCtx = orbCanvas.getContext("2d");

  function drawSoftCircularOrb(ctx, img, diam) {
    if (!img) return;
    orbCtx.clearRect(0, 0, 740, 740);
    orbCtx.save();
    orbCtx.filter = "contrast(110%) saturate(104%)";
    drawCover(orbCtx, img, 0, 0, 740, 740, 1.06, 0, -0.04);
    orbCtx.filter = "none";

    // Guaranteed 12px zero-alpha perimeter margin on ALL 4 sides (358 < 370) -> ZERO straight crop edges ever!
    orbCtx.globalCompositeOperation = "destination-in";
    const rg = orbCtx.createRadialGradient(370, 370, 195, 370, 370, 358);
    rg.addColorStop(0.00, "rgba(255,255,255,1.0)");
    rg.addColorStop(0.62, "rgba(255,255,255,0.98)");
    rg.addColorStop(0.84, "rgba(255,255,255,0.48)");
    rg.addColorStop(0.95, "rgba(255,255,255,0.10)");
    rg.addColorStop(1.00, "rgba(255,255,255,0.0)");
    orbCtx.fillStyle = rg;
    orbCtx.fillRect(0, 0, 740, 740);
    orbCtx.restore();

    ctx.drawImage(orbCanvas, -diam / 2, -diam / 2, diam, diam);
  }

  // Quadratic Bezier point evaluator for luminous node-to-node flight conduits
  function quadPt(p0, pc, p1, u) {
    const inv = 1 - u;
    return {
      x: inv * inv * p0.x + 2 * inv * u * pc.x + u * u * p1.x,
      y: inv * inv * p0.y + 2 * inv * u * pc.y + u * u * p1.y,
    };
  }

  function eval5APath(lt, dur) {
    const slot = dur / SCAN_NODES.length; // ~2.158s per stop across 5 bars
    const moveDur = 1.08;                 // extra-silky C1-continuous diagonal flight!
    const k = clamp(Math.floor(lt / slot), 0, SCAN_NODES.length - 1);
    const inSlot = lt - k * slot;

    let x, y, zoom, bank = 0, travelAmt = 0;
    let activeEdge = -1, edgeU = 0;
    let rgb = SCAN_NODES[k].accent;

    if (k > 0 && inSlot < moveDur) {
      const prev = SCAN_NODES[k - 1];
      const curr = SCAN_NODES[k];
      const u = clamp01(inSlot / moveDur);
      // Buttery-smooth AE Soft Bell (zero harsh mid-velocity jerk!)
      const e = aeBellSoft(u);
      const midArcY = (k % 2 === 1 ? -46 : 46) * Math.sin(u * Math.PI);
      x = lerp(prev.x, curr.x, e);
      y = lerp(prev.y, curr.y, e) + midArcY;
      travelAmt = Math.pow(Math.sin(u * Math.PI), 1.4);
      // Gentle cinematic pull-out during flight (1.06 -> 0.89 -> 1.06, zero abrupt jump!)
      zoom = logLerp(1.06, 0.89, travelAmt);
      const dySign = Math.sign(curr.y - prev.y);
      bank = dySign * 0.016 * travelAmt;
      activeEdge = k - 1;
      edgeU = e;
      rgb = [
        lerp(prev.accent[0], curr.accent[0], e),
        lerp(prev.accent[1], curr.accent[1], e),
        lerp(prev.accent[2], curr.accent[2], e),
      ];
    } else {
      const curr = SCAN_NODES[k];
      const dwellU = k === 0 ? clamp01(inSlot / slot) : clamp01((inSlot - moveDur) / Math.max(0.01, slot - moveDur));
      // Zero position jump at slot boundaries: smooth sine breath starts & ends at exact 0!
      x = curr.x;
      y = curr.y;
      zoom = 1.06 + Math.sin(dwellU * Math.PI) * 0.032;
      travelAmt = 0;
    }
    return { x, y, zoom, bank, travelAmt, activeEdge, edgeU, activeIdx: k, rgb };
  }

  function draw5A(ctx, t) {
    const aud = getAudio(t);
    const lt = t - T0;
    const dur = T_MID - T0; // 8.6331s (5 full bars)

    const uIn = invLerp(T0, T0 + 0.42, t);
    const inX = 220 * (1 - pow4Out(uIn));
    const inAlpha = lerp(0.30, 1.0, pow4Out(uIn));
    const inPix = 1 + 38 * pow2In(1 - uIn);

    const uExit = invLerp(T_MID - 0.38, T_MID, t);
    const exitX = -220 * pow4In(uExit);
    const exitFade = 1 - smoothstep(invLerp(T_MID - 0.36, T_MID, t));
    const exitPix = 1 + 38 * pow2In(uExit);

    // Critically-damped smooth Steadicam blend across 3 micro-samples for liquid-smooth flight curves!
    const path = eval5APath(lt, dur);
    const pathLag1 = eval5APath(Math.max(0, lt - 0.075), dur);
    const pathLag2 = eval5APath(Math.max(0, lt - 0.150), dur);
    const smoothX = path.x * 0.50 + pathLag1.x * 0.34 + pathLag2.x * 0.16;
    const smoothY = path.y * 0.50 + pathLag1.y * 0.34 + pathLag2.y * 0.16;
    const smoothZoom = path.zoom * 0.55 + pathLag1.zoom * 0.30 + pathLag2.zoom * 0.15;
    const smoothBank = path.bank * 0.55 + pathLag1.bank * 0.30 + pathLag2.bank * 0.15;

    const fl = camFloat(t, 0.58);
    const cam = {
      x: smoothX + fl.dx * 0.55,
      y: smoothY + 42 + fl.dy * 0.55,
      zoom: smoothZoom * fl.dZoom,
      roll: smoothBank + fl.dRoll * 0.50,
    };

    ctx.fillStyle = "#040407";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = inAlpha * exitFade;
    ctx.translate(inX + exitX, 0);

    // 0. Dark Monochrome Bayer Texture + Glowing Accent & Magenta Pixelized Aura Zones
    const bg5A = cache.dithers["shki_hall_vr"];
    if (bg5A) {
      ctx.save();
      applyLayer3D(ctx, { x: fl.dx * 0.4, y: fl.dy * 0.4, zoom: 1.0, roll: fl.dRoll * 0.35 }, 0, 0, -320);
      ctx.globalAlpha = 0.16;
      ctx.filter = "grayscale(90%) contrast(120%) brightness(76%)";
      drawCover(ctx, bg5A, -1240, -720, 2480, 1440, 1.05, 0, 0);
      ctx.filter = "none";
      const vg5 = ctx.createRadialGradient(0, 0, 160, 0, 0, 1220);
      vg5.addColorStop(0, "rgba(4,4,7,0.48)");
      vg5.addColorStop(0.60, "rgba(4,4,7,0.74)");
      vg5.addColorStop(1, "rgba(4,4,7,0.96)");
      ctx.fillStyle = vg5;
      ctx.fillRect(-1240, -720, 2480, 1440);
      ctx.restore();
    }

    const [ar, ag, ab] = path.rgb;
    drawPixelAuraZones(ctx, { x: fl.dx, y: fl.dy, zoom: fl.dZoom, roll: fl.dRoll }, t, {
      alpha: 0.78,
      cell: 18,
      worldZ: -180,
      zones: [
        { x: -640, y: -250, r: 460, col: [255, 42, 148], spd: 0.42, ph: 0.5 },
        { x:  650, y:  240, r: 460, col: [Math.round(ar), Math.round(ag), Math.round(ab)], spd: 0.36, ph: 2.3 },
        { x:  580, y: -260, r: 380, col: [72, 222, 245], spd: 0.46, ph: 4.1 },
        { x: -580, y:  250, r: 390, col: [Math.round(ar), Math.round(ag), Math.round(ab)], spd: 0.38, ph: 5.4 },
      ],
    });

    // Subtle 3D constellation coordinate micro-squares in background depth
    ctx.save();
    for (let i = 0; i < SPACE_DOTS.length; i++) {
      const sd = SPACE_DOTS[i];
      const pr = project3D(cam, sd.wx, sd.wy, sd.wz);
      if (pr.x < 20 || pr.x > W - 20 || pr.y < 20 || pr.y > H - 150) continue;
      ctx.fillStyle = sd.isPink ? "rgba(255, 78, 152, 0.52)" : "rgba(180, 232, 255, 0.42)";
      ctx.fillRect(pr.x - sd.sz / 2, pr.y - sd.sz / 2, sd.sz, sd.sz);
    }
    ctx.restore();

    // 1. LUMINOUS CURVED BEZIER FLIGHT CONDUITS + TRAVELLING LIGHT COMETS between Diagonal Stops!
    const projNodes = SCAN_NODES.map(n => project3D(cam, n.x, n.y, n.z));
    ctx.save();
    for (let i = 0; i < projNodes.length - 1; i++) {
      const a = projNodes[i];
      const b = projNodes[i + 1];
      const nA = SCAN_NODES[i], nB = SCAN_NODES[i + 1];
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5 + (i % 2 === 0 ? -150 : 150) * ((a.scale + b.scale) * 0.5);
      const ctrl = { x: midX, y: midY };

      const isActive = (path.activeEdge === i);
      const isVisited = (path.activeIdx > i);
      const colGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      colGrad.addColorStop(0, `rgb(${nA.accent[0]},${nA.accent[1]},${nA.accent[2]})`);
      colGrad.addColorStop(1, `rgb(${nB.accent[0]},${nB.accent[1]},${nB.accent[2]})`);

      // Outer glowing conduit ribbon
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.strokeStyle = colGrad;
      ctx.globalAlpha = isActive ? 0.52 : (isVisited ? 0.28 : 0.16);
      ctx.lineWidth = isActive ? 14 : 8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
      ctx.stroke();
      ctx.restore();

      // Crisp inner animated dashed flight rail
      ctx.save();
      ctx.strokeStyle = isActive ? "#FFFFFF" : "rgba(225, 240, 255, 0.65)";
      ctx.lineWidth = isActive ? 2.6 : 1.6;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -lt * 76;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Geometric waypoint chevrons/diamonds spaced cleanly along the curve
      for (const frac of [0.32, 0.50, 0.68]) {
        const pt = quadPt(a, ctrl, b, frac);
        const ptNext = quadPt(a, ctrl, b, frac + 0.02);
        const ang = Math.atan2(ptNext.y - pt.y, ptNext.x - pt.x);
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(ang);
        ctx.strokeStyle = isActive ? "#FFFFFF" : "rgba(200, 232, 255, 0.72)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-8, -7);
        ctx.lineTo(6, 0);
        ctx.lineTo(-8, 7);
        ctx.stroke();
        ctx.restore();
      }

      // Bright travelling light-comet shooting along the curve!
      const cometU = isActive ? path.edgeU : ((lt * 0.42 + i * 0.33) % 1.0);
      const cp = quadPt(a, ctrl, b, cometU);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const cg = ctx.createRadialGradient(cp.x, cp.y, 2, cp.x, cp.y, isActive ? 34 : 20);
      cg.addColorStop(0, "rgba(255,255,255,1)");
      cg.addColorStop(0.4, `rgba(${nB.accent[0]},${nB.accent[1]},${nB.accent[2]},0.85)`);
      cg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, isActive ? 34 : 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 2. PURE 360-DEGREE SOFT CIRCULAR PHOTO ORBS + SLEEK ROTATING ORBITAL RINGS!
    for (let i = 0; i < SCAN_NODES.length; i++) {
      const n = SCAN_NODES[i];
      if (Math.abs(n.x - cam.x) > 2200) continue;
      const p = projNodes[i];
      const focus = clamp01(1 - Math.hypot(p.x - W / 2, p.y - (H / 2 - 42)) / 780);
      const [nr, ng, nb] = n.accent;

      ctx.save();
      applyLayer3D(ctx, cam, n.x, n.y, n.z);

      // Soft colored atmospheric halo behind circular orb
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const og = ctx.createRadialGradient(0, 0, n.diam * 0.25, 0, 0, n.diam * 0.62);
      og.addColorStop(0.0, `rgba(${nr},${ng},${nb},${0.28 + focus * 0.24})`);
      og.addColorStop(0.65, `rgba(${nr},${ng},${nb},${0.10 + focus * 0.12})`);
      og.addColorStop(1.0, "rgba(0,0,0,0)");
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(0, 0, n.diam * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Pure soft circular feathered photo orb (ZERO top/bottom flat edges!)
      drawSoftCircularOrb(ctx, cache.images[n.key], n.diam);

      // Sleek rotating concentric optical rings orbiting the circular photo
      const rRing = n.diam * 0.495;
      ctx.save();
      ctx.rotate(lt * 0.24 * (i % 2 === 0 ? 1 : -1) + i);
      ctx.strokeStyle = `rgba(${nr},${ng},${nb},${0.35 + focus * 0.50})`;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([48, 22, 12, 22]);
      ctx.beginPath();
      ctx.arc(0, 0, rRing, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-lt * 0.42 * (i % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = `rgba(255,255,255,${0.22 + focus * 0.40})`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, rRing + 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Crisp node number badge pinned cleanly on upper-right rim of the orbit ring
      const bx = Math.cos(-0.68) * (rRing + 18);
      const by = Math.sin(-0.68) * (rRing + 18);
      ctx.fillStyle = `rgb(${nr},${ng},${nb})`;
      ctx.beginPath();
      ctx.arc(bx, by, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '800 20px "JetBrains Mono", monospace';
      ctx.fillStyle = "#060608";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(n.id, bx, by + 1);

      ctx.restore();
    }

    // 3. BIG CRISP PROJECT & COLLABORATION CAPTION CARDS directly below each Circular Orb!
    ctx.save();
    for (let i = 0; i < SCAN_NODES.length; i++) {
      const n = SCAN_NODES[i];
      const p = projNodes[i];
      if (p.x < -460 || p.x > W + 460) continue;
      const focus = clamp01(1 - Math.hypot(p.x - W / 2, p.y - (H / 2 - 42)) / 740);
      const [nr, ng, nb] = n.accent;
      ctx.save();
      ctx.globalAlpha = lerp(0.45, 1.0, focus);
      const boxY = Math.min(H - 208, p.y + 305 * p.scale);
      ctx.fillStyle = "rgba(5,5,9,0.92)";
      ctx.strokeStyle = `rgba(${nr},${ng},${nb},${0.65 + focus * 0.35})`;
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, p.x - 365, boxY - 54, 730, 114, 14);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '800 42px "Golos Text", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(n.city, p.x, boxY - 14);

      ctx.font = '600 26px "Golos Text", sans-serif';
      ctx.fillStyle = `rgb(${Math.min(255, nr + 50)},${Math.min(255, ng + 50)},${Math.min(255, nb + 50)})`;
      ctx.fillText(n.sub, p.x, boxY + 30);
      ctx.restore();
    }
    ctx.restore();

    // 4. CLEAN BOTTOM TITLE ("ПРОЕКТЫ И КОЛЛАБОРАЦИИ")
    const fg = ctx.createLinearGradient(0, H - 155, 0, H);
    fg.addColorStop(0, "rgba(4,4,7,0)");
    fg.addColorStop(0.55, "rgba(4,4,7,0.88)");
    fg.addColorStop(1, "rgba(4,4,7,0.98)");
    ctx.fillStyle = fg;
    ctx.fillRect(0, H - 155, W, 155);

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '800 68px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("ПРОЕКТЫ И КОЛЛАБОРАЦИИ", W / 2, H - 64);
    ctx.restore();

    ctx.restore();

    return {
      dirBlurX: (uIn < 1 ? -30 * (1 - pow4Out(uIn)) : 0) + (uExit > 0 ? -34 * pow4In(uExit) : 0),
      chroma: 0.9 + path.travelAmt * 1.6 + (uIn < 1 ? 3.8 * (1 - pow4Out(uIn)) : 0) + (uExit > 0 ? 4.5 * pow4In(uExit) : 0),
      pixelate: Math.max(inPix, exitPix),
      bloom: 0.24,
      vignette: 0.34,
    };
  }

  // =========================================================================
  // 5B: 58.804s – 69.164s (10.36s = 6 FULL BARS, 1.73s PER TEACHER!)
  //     AWWWARDS EDITORIAL SPLIT-SCREEN KINETIC PROFILE REVEAL!
  //     - ZERO cramped 6-card fan or cursor over faces!
  //     - Left 40%: Large glossy rounded editorial portrait + giant 01..06 index
  //     - Right 60%: Vertical Swiss trim-path rule + Studio Pill + MASSIVE 104px
  //       Teacher Name (2 lines!) + HUGE 40px 2026 Achievement (2 lines!) +
  //       sleek 6-pill progress indicator along bottom!
  // =========================================================================
  const TEAM = [
    {
      id: "01", key: "site_teacher_photo",
      first: "НИКИТА", last: "ПОЛЬШИН",
      studio: "ФОТО И ВИДЕОПРОИЗВОДСТВО",
      win1: "Грант Росмолодёжи 821 280 ₽",
      win2: "и наставник «Большой перемены»",
      rgb: [184, 128, 255],
    },
    {
      id: "02", key: "site_teacher_anim",
      first: "НИКОЛАЙ", last: "СОЛДАТОВ",
      studio: "АНИМАЦИЯ И 3D ГРАФИКА",
      win1: "Мультфильмы о космосе",
      win2: "и 3D-модели города Строитель",
      rgb: [255, 166, 52],
    },
    {
      id: "03", key: "site_teacher_design",
      first: "ДАРЬЯ", last: "КИРЬЯНОВА",
      studio: "СТУДИЯ ДИЗАЙНА",
      win1: "Дипломы I и III степени",
      win2: "на выставке «Смоленск 2126»",
      rgb: [58, 210, 255],
    },
    {
      id: "04", key: "site_teacher_vr",
      first: "КИРИЛЛ", last: "БЛИНОВ",
      studio: "VR И AR ТЕХНОЛОГИИ",
      win1: "Панорамы 360° для VR-шлемов",
      win2: "и диплом «Код памяти»",
      rgb: [255, 78, 152],
    },
    {
      id: "05", key: "site_teacher_sound",
      first: "НИКИТА", last: "БЛИНОВ",
      studio: "ЗВУКОРЕЖИССУРА",
      win1: "Проект в ПФКИ «Музконтент»",
      win2: "и мастер-класс в «Алгоритме успеха»",
      rgb: [76, 236, 132],
    },
    {
      id: "06", key: "site_teacher_music",
      first: "АЛЕКСАНДР", last: "СПИЦЫН",
      studio: "ЭЛЕКТРОННАЯ МУЗЫКА",
      win1: "Авторские музыкальные проекты",
      win2: "и лауреаты всероссийских конкурсов",
      rgb: [255, 214, 64],
    },
  ];

  function draw5B(ctx, t) {
    const aud = getAudio(t);
    const lt = t - T_MID;
    const dur = T1 - T_MID; // 10.3597s = 6 * BAR (1.7266s per teacher!)
    const slotDur = dur / TEAM.length;
    const idx = clamp(Math.floor(lt / slotDur), 0, TEAM.length - 1);
    const localT = lt - idx * slotDur;
    const slotU = clamp01(localT / slotDur);
    const m = TEAM[idx];
    const [mr, mg, mb] = m.rgb;
    const accentHex = `rgb(${mr},${mg},${mb})`;

    // Smooth entry/exit transitions + snappy 0.16s pixel dissolve between mentors (leaves 1.40s razor-sharp reading!)
    const uIn = invLerp(T_MID, T_MID + 0.36, t);
    const inPix = 1 + 38 * pow2In(1 - uIn);
    const uExit = invLerp(T1 - 0.36, T1, t);
    const exitFade = 1 - smoothstep(invLerp(T1 - 0.34, T1, t));
    const exitPix = 1 + 38 * pow2In(uExit);

    const cutInPix  = idx > 0 ? (1 + 26 * pow2In(clamp01(1 - localT / 0.16))) : 1;
    const cutOutPix = idx < TEAM.length - 1 ? (1 + 26 * pow2In(clamp01((localT - (slotDur - 0.15)) / 0.15))) : 1;

    const uReveal = clamp01(localT / 0.28);
    const eRev = expoOut(uReveal);

    ctx.fillStyle = "#06060A";
    ctx.fillRect(0, 0, W, H);

    const fl = camFloat(t, 0.55);
    const cam = { x: fl.dx * 0.5, y: fl.dy * 0.5, zoom: fl.dZoom, roll: fl.dRoll * 0.45 };

    ctx.save();
    ctx.globalAlpha = exitFade;

    // 1. Subtle Dark Monochrome Bayer Texture + Rich Mentor-Colored + Pink Bayer-Pixelated Aura Clouds!
    const bg5B = cache.dithers["shki_hall_vr"];
    if (bg5B) {
      ctx.save();
      applyLayer3D(ctx, { x: cam.x * 0.4, y: cam.y * 0.4, zoom: 1.0, roll: cam.roll * 0.4 }, 0, 0, -300);
      ctx.globalAlpha = 0.14;
      ctx.filter = "grayscale(90%) contrast(120%) brightness(74%)";
      drawCover(ctx, bg5B, -1240, -720, 2480, 1440, 1.04, 0, 0);
      ctx.filter = "none";
      const vg = ctx.createRadialGradient(0, 0, 200, 0, 0, 1220);
      vg.addColorStop(0, "rgba(6,6,10,0.42)");
      vg.addColorStop(0.65, "rgba(6,6,10,0.78)");
      vg.addColorStop(1, "rgba(6,6,10,0.96)");
      ctx.fillStyle = vg;
      ctx.fillRect(-1240, -720, 2480, 1440);
      ctx.restore();
    }

    drawPixelAuraZones(ctx, cam, t, {
      alpha: 0.82,
      cell: 18,
      worldZ: -175,
      zones: [
        { x: -560, y: -120, r: 520, col: [mr, mg, mb], spd: 0.40, ph: 0.4 + idx },
        { x: -520, y:  290, r: 440, col: [255, 42, 148], spd: 0.36, ph: 2.0 + idx },
        { x:  690, y: -270, r: 420, col: [mr, mg, mb], spd: 0.44, ph: 3.8 + idx },
        { x:  640, y:  310, r: 400, col: [72, 222, 245], spd: 0.38, ph: 5.1 + idx },
      ],
    });

    // Subtle floating 3D parallax container for split-screen editorial layout
    ctx.save();
    applyLayer3D(ctx, cam, 0, 0, 18);

    // Pure clean editorial portrait — ZERO index numbers or watermarks on/behind photo!

    // 3. LEFT PANE (40%): LARGE GLOSSY EDITORIAL PORTRAIT FRAME (580x760) — ZERO cursor blocking face!
    const px = -530;
    const py = -12;
    const pw = 580;
    const ph = 760;
    const pSlideX = -65 * (1 - eRev);

    ctx.save();
    ctx.translate(px + pSlideX, py);

    // Rich mentor-colored outer backlight glow
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const bgHalo = ctx.createRadialGradient(0, 0, 120, 0, 0, 460);
    bgHalo.addColorStop(0, `rgba(${mr},${mg},${mb},${0.34 + aud.bass * 0.14})`);
    bgHalo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bgHalo;
    ctx.fillRect(-460, -460, 920, 920);
    ctx.restore();

    // Deep drop shadow
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = 54;
    ctx.shadowOffsetY = 26;
    ctx.fillStyle = "#111116";
    roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 26);
    ctx.fill();
    resetShadow(ctx);

    // Portrait image inside clipped rounded editorial card with gentle continuous breath-zoom
    ctx.save();
    roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 26);
    ctx.clip();
    const img = cache.images[m.key + "_card"] || cache.images[m.key];
    if (img) {
      drawCover(ctx, img, -pw / 2, -ph / 2, pw, ph, lerp(1.03, 1.09, aeBellSoft(slotU)), 0, -0.06);
    }
    // Subtle dark gradient at very bottom of portrait for depth
    const pg = ctx.createLinearGradient(0, ph * 0.22, 0, ph / 2);
    pg.addColorStop(0, "rgba(0,0,0,0)");
    pg.addColorStop(1, "rgba(6,6,10,0.68)");
    ctx.fillStyle = pg;
    ctx.fillRect(-pw / 2, ph * 0.22, pw, ph * 0.28);
    ctx.restore();

    // Crisp mentor-accent glowing frame border (ZERO corner numbers!)
    ctx.strokeStyle = `rgba(${mr},${mg},${mb},0.92)`;
    ctx.lineWidth = 3.0;
    roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 26);
    ctx.stroke();
    ctx.restore();

    // 4. VERTICAL SWISS TRIM-PATH DIVIDER LINE (slicing cleanly from top to bottom!)
    const divX = -175;
    const divHalfH = 380 * expoOut(clamp01(localT / 0.26));
    ctx.save();
    ctx.strokeStyle = `rgba(${mr},${mg},${mb},0.55)`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(divX, -12 - divHalfH);
    ctx.lineTo(divX, -12 + divHalfH);
    ctx.stroke();
    ctx.restore();

    // 5. RIGHT PANE (60%): MASSIVE, ULTRA-READABLE EDITORIAL TYPOGRAPHY CANVAS!
    const rx = -110; // left edge of right typography column (spans -110 .. +880 = 990px wide!)
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    // 5A. Studio Role Pill Badge
    const pillSlide = 36 * (1 - eRev);
    ctx.font = '800 28px "Golos Text", sans-serif';
    const pillW = ctx.measureText(m.studio).width + 52;
    ctx.fillStyle = `rgba(${mr},${mg},${mb},0.18)`;
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, rx + pillSlide, -315, pillW, 56, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accentHex;
    ctx.fillText(m.studio, rx + 26 + pillSlide, -286);

    // 5B. MASSIVE TWO-LINE TEACHER NAME (104px ExtraBold — matches Act 1A scale!)
    const uName1 = expoOut(clamp01(localT / 0.24));
    const uName2 = expoOut(clamp01((localT - 0.05) / 0.24));

    // Masked line 1 (First Name)
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx - 10, -238, 1020, 126);
    ctx.clip();
    ctx.font = '800 104px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(m.first, rx, -172 + 110 * (1 - uName1));
    ctx.restore();

    // Masked line 2 (Last Name)
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx - 10, -118, 1020, 134);
    ctx.clip();
    ctx.font = '800 108px "Golos Text", "Bahnschrift", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(m.last, rx, -50 + 115 * (1 - uName2));
    ctx.restore();

    // 5C. Clean STATIC architectural divider line (NO duplicate second timer bar!)
    const divReveal = expoOut(clamp01((localT - 0.06) / 0.24));
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(rx, 46, 920 * divReveal, 2);
    ctx.fillStyle = accentHex;
    ctx.fillRect(rx, 45, 136 * divReveal, 4);

    // 5D. HUGE CRYSTAL-READABLE 2026 ACHIEVEMENT HIGHLIGHT (44px SemiBold, 2 crisp lines!)
    const uWin = smoothstep(clamp01((localT - 0.10) / 0.24));
    ctx.save();
    ctx.globalAlpha = uWin;
    const winY = 26 * (1 - uWin);
    ctx.font = '700 44px "Golos Text", sans-serif';
    ctx.fillStyle = "#F5F7FC";
    ctx.fillText(m.win1, rx, 124 + winY);

    ctx.font = '600 40px "Golos Text", sans-serif';
    ctx.fillStyle = `rgb(${Math.min(255, mr + 55)},${Math.min(255, mg + 55)},${Math.min(255, mb + 55)})`;
    ctx.fillText(m.win2, rx, 188 + winY);
    ctx.restore();

    // 5E. Sleek 6-Mentor Progress Pill Bar along bottom of right pane
    const barY = 318;
    let curBarX = rx;
    for (let i = 0; i < TEAM.length; i++) {
      const isMe = (i === idx);
      const bw = isMe ? 155 : 68;
      const bh = 10;
      ctx.fillStyle = isMe ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.16)";
      roundRectPath(ctx, curBarX, barY, bw, bh, 5);
      ctx.fill();
      if (isMe) {
        ctx.fillStyle = accentHex;
        roundRectPath(ctx, curBarX, barY, Math.max(12, bw * slotU), bh, 5);
        ctx.fill();
      } else if (i < idx) {
        ctx.fillStyle = "rgba(255,255,255,0.52)";
        roundRectPath(ctx, curBarX, barY, bw, bh, 5);
        ctx.fill();
      }
      curBarX += bw + 14;
    }

    ctx.restore(); // end right pane
    ctx.restore(); // end 3D layer
    ctx.restore(); // end exitFade

    return {
      dirBlurX: (uIn < 1 ? -28 * (1 - pow4Out(uIn)) : 0) + (uExit > 0 ? -34 * pow4In(uExit) : 0),
      chroma: 0.6 + (uIn < 1 ? 3.5 * (1 - pow4Out(uIn)) : 0) + (uExit > 0 ? 4.5 * pow4In(uExit) : 0),
      pixelate: Math.max(inPix, exitPix, cutInPix, cutOutPix),
      bloom: 0.24,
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
