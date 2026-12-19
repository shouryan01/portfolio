interface Point {
  x: number;
  y: number;
}

interface Sample {
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  s: number; // normalized [0..1] along stem
}

interface LeafSpec {
  stem: StemSpec;
  at: number; // normalized position along stem
  side: -1 | 1;
  angleOffset: number;
  length: number;
  width: number;
  curve: number; // subtle asymmetry
  petiole: number;
  startT: number;
  endT: number;
  tone: 0 | 1 | 2;
  phase: number;
}

interface TendrilSpec {
  stem: StemSpec;
  at: number;
  baseAngleOffset: number;
  radius: number;
  turns: number;
  dir: -1 | 1;
  width: number;
  startT: number;
  endT: number;
  phase: number;
}

interface StemSpec {
  samples: Sample[];
  totalLength: number;
  baseWidth: number;
  tipWidth: number;
  startT: number;
  endT: number;
  swayScale: number;
  phase: number;
  tone: "primary" | "branch";
}

interface VinePalette {
  stemDark: string;
  stemMid: string;
  stemTip: string;
  tendril: string;
  leaves: [string, string, string];
  vein: string;
  petiole: string;
}

interface Scene {
  width: number;
  height: number;
  origin: Point;
  stems: StemSpec[];
  leaves: LeafSpec[];
  tendrils: TendrilSpec[];
}

const GROW_DURATION_MS = 3000;
const RETRACT_DURATION_MS = 1550;

const LIGHT_PALETTE: VinePalette = {
  stemDark: "#3e5e43",
  stemMid: "#537657",
  stemTip: "#789b72",
  tendril: "rgba(92, 128, 93, 0.72)",
  leaves: [
    "rgba(74, 112, 78, 0.9)",
    "rgba(102, 140, 99, 0.88)",
    "rgba(132, 166, 124, 0.85)"
  ],
  vein: "rgba(236, 245, 232, 0.52)",
  petiole: "rgba(74, 106, 78, 0.82)"
};

const DARK_PALETTE: VinePalette = {
  stemDark: "#46694a",
  stemMid: "#5e8762",
  stemTip: "#88b38a",
  tendril: "rgba(132, 174, 134, 0.68)",
  leaves: [
    "rgba(80, 122, 85, 0.88)",
    "rgba(106, 152, 109, 0.86)",
    "rgba(138, 182, 136, 0.82)"
  ],
  vein: "rgba(220, 242, 218, 0.34)",
  petiole: "rgba(98, 142, 101, 0.8)"
};

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const k = 1 - clamp01(t);
  return 1 - k * k * k;
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
}

function easeOutBackSoft(t: number): number {
  const x = clamp01(t);
  const c1 = 1.25;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

// Catmull-Rom interpolation through control points, resampled by arc length.
function sampleSpline(points: Point[], spacing = 5): { samples: Sample[]; totalLength: number } {
  const dense: Point[] = [];
  const n = points.length;
  if (n < 2) {
    return {
      samples: [{ x: points[0]?.x ?? 0, y: points[0]?.y ?? 0, tx: 1, ty: 0, nx: 0, ny: 1, s: 0 }],
      totalLength: 0
    };
  }

  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];
    const segDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const steps = Math.max(8, Math.ceil(segDist / 3));

    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      dense.push({ x, y });
    }
  }
  dense.push(points[n - 1]);

  const cumLen: number[] = [0];
  let total = 0;
  for (let i = 1; i < dense.length; i++) {
    total += Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y);
    cumLen.push(total);
  }

  if (total < 1) {
    return {
      samples: [{ x: points[0].x, y: points[0].y, tx: 1, ty: 0, nx: 0, ny: 1, s: 0 }],
      totalLength: 0
    };
  }

  const count = Math.max(12, Math.ceil(total / spacing));
  const rawPts: Point[] = [];
  let cursor = 0;

  for (let i = 0; i <= count; i++) {
    const target = (i / count) * total;
    while (cursor < cumLen.length - 2 && cumLen[cursor + 1] < target) cursor++;
    const segLen = cumLen[cursor + 1] - cumLen[cursor];
    const frac = segLen > 0 ? (target - cumLen[cursor]) / segLen : 0;
    const a = dense[cursor];
    const b = dense[cursor + 1];
    rawPts.push({
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac
    });
  }

  const samples: Sample[] = rawPts.map((pt, idx) => {
    const prev = rawPts[Math.max(0, idx - 1)];
    const next = rawPts[Math.min(rawPts.length - 1, idx + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    return {
      x: pt.x,
      y: pt.y,
      tx,
      ty,
      nx: -ty,
      ny: tx,
      s: idx / (rawPts.length - 1)
    };
  });

  return { samples, totalLength: total };
}

function sampleAt(samples: Sample[], s: number): Sample {
  const idx = clamp01(s) * (samples.length - 1);
  const i0 = Math.floor(idx);
  const i1 = Math.min(samples.length - 1, i0 + 1);
  const f = idx - i0;
  const a = samples[i0];
  const b = samples[i1];
  const tx = a.tx + (b.tx - a.tx) * f;
  const ty = a.ty + (b.ty - a.ty) * f;
  const len = Math.hypot(tx, ty) || 1;
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    tx: tx / len,
    ty: ty / len,
    nx: -ty / len,
    ny: tx / len,
    s: clamp01(s)
  };
}

function getOrigin(btn: HTMLElement | null, width: number, height: number): Point {
  if (btn) {
    const rect = btn.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.5
      };
    }
  }
  return { x: width - 38, y: height - 38 };
}

function buildScene(width: number, height: number, origin: Point, seed: number): Scene {
  const rand = createRng(seed);
  const isCompact = width < 680;
  // Side gutter available outside the centered 640px .shell column
  const sideSpace = Math.max(0, (width - 640) * 0.5);
  const edgePad = isCompact ? 10 : 18;
  const swayRoom = isCompact ? 22 : Math.min(110, Math.max(40, sideSpace * 0.62));

  const stems: StemSpec[] = [];
  const leaves: LeafSpec[] = [];
  const tendrils: TendrilSpec[] = [];

  const registerStem = (
    points: Point[],
    baseWidth: number,
    tipWidth: number,
    startT: number,
    endT: number,
    tone: "primary" | "branch"
  ): StemSpec => {
    const { samples, totalLength } = sampleSpline(points, isCompact ? 6 : 5);
    const stem: StemSpec = {
      samples,
      totalLength,
      baseWidth,
      tipWidth,
      startT,
      endT,
      swayScale: tone === "primary" ? 1.6 : 3.2,
      phase: rand() * Math.PI * 2,
      tone
    };
    stems.push(stem);
    return stem;
  };

  const populateLeaves = (
    stem: StemSpec,
    count: number,
    minS: number,
    maxS: number,
    sizeScale: number,
    alternatingStart: -1 | 1 = 1
  ) => {
    for (let i = 0; i < count; i++) {
      const basePos = count === 1 ? (minS + maxS) * 0.5 : minS + ((maxS - minS) * i) / (count - 1);
      const at = clamp01(basePos + (rand() - 0.5) * 0.035);
      const side: -1 | 1 = (i % 2 === 0 ? alternatingStart : -alternatingStart) as -1 | 1;
      const tipFactor = 1 - Math.pow(at, 1.35) * 0.48;
      const length = (13 + rand() * 8) * sizeScale * tipFactor;
      const width = length * (0.44 + rand() * 0.14);
      const stemReachT = stem.startT + (stem.endT - stem.startT) * at;
      const startT = Math.min(0.86, stemReachT + 0.015 + rand() * 0.025);
      const endT = Math.min(1, startT + 0.13 + rand() * 0.05);

      leaves.push({
        stem,
        at,
        side,
        angleOffset: (0.62 + rand() * 0.42) * side,
        length,
        width,
        curve: (rand() - 0.5) * 0.36,
        petiole: (3.2 + rand() * 2.8) * sizeScale * tipFactor,
        startT,
        endT,
        tone: (at > 0.7 ? 2 : rand() > 0.45 ? 1 : 0) as 0 | 1 | 2,
        phase: rand() * Math.PI * 2
      });
    }
  };

  const addTendril = (stem: StemSpec, at: number, side: -1 | 1, radiusScale = 1) => {
    const reachT = stem.startT + (stem.endT - stem.startT) * at;
    const startT = Math.min(0.84, reachT + 0.02);
    tendrils.push({
      stem,
      at,
      baseAngleOffset: side * (0.55 + rand() * 0.5),
      radius: (10 + rand() * 8) * radiusScale,
      turns: 1.55 + rand() * 0.7,
      dir: side,
      width: isCompact ? 0.85 : 1.0,
      startT,
      endT: Math.min(1, startT + 0.17 + rand() * 0.05),
      phase: rand() * Math.PI * 2
    });
  };

  const spawnBranch = (
    parent: StemSpec,
    at: number,
    side: -1 | 1,
    len: number,
    bendDeg: number,
    leafCount: number,
    leafScale: number
  ) => {
    const anchor = sampleAt(parent.samples, at);
    const parentAngle = Math.atan2(anchor.ty, anchor.tx);
    const initAngle = parentAngle + side * (0.48 + rand() * 0.32);
    const bendRad = (bendDeg * Math.PI) / 180;
    const pts: Point[] = [{ x: anchor.x, y: anchor.y }];

    const steps = 4;
    for (let i = 1; i <= steps; i++) {
      const f = i / steps;
      const curAngle = initAngle + bendRad * Math.pow(f, 1.25) + Math.sin(f * Math.PI * 1.4) * 0.14 * side;
      const r = (len * f);
      // Keep branches gracefully inside viewport bounds
      const x = Math.min(width - 6, Math.max(6, anchor.x + Math.cos(curAngle) * r));
      const y = Math.min(height - 6, Math.max(6, anchor.y + Math.sin(curAngle) * r));
      pts.push({ x, y });
    }

    const reachT = parent.startT + (parent.endT - parent.startT) * at;
    const startT = Math.min(0.76, reachT + 0.015);
    const endT = Math.min(0.96, startT + 0.2 + rand() * 0.07);
    const branch = registerStem(
      pts,
      Math.max(1.25, parent.baseWidth * (0.58 - at * 0.14)),
      0.55,
      startT,
      endT,
      "branch"
    );

    if (leafCount > 0) {
      populateLeaves(branch, leafCount, 0.26, 0.94, leafScale, side);
    }
    if (rand() > 0.35) {
      addTendril(branch, 0.96, -side as -1 | 1, isCompact ? 0.72 : 0.88);
    }
  };

  // --- Vine A: Right edge climbing up and sweeping across the top ---
  const rightPts: Point[] = [{ x: origin.x, y: origin.y }];
  const climbSegments = isCompact ? 5 : 7;
  const topReachX = isCompact ? width * (0.28 + rand() * 0.18) : width * (0.14 + rand() * 0.14);

  for (let i = 1; i <= climbSegments; i++) {
    const f = i / climbSegments;
    const y = origin.y - (origin.y - (edgePad + 4 + rand() * 14)) * f;
    const wave = Math.sin(f * Math.PI * (2.1 + rand() * 0.6)) * swayRoom * 0.48;
    const drift = swayRoom * 0.28 * Math.sin(f * Math.PI);
    const x = Math.min(width - edgePad, Math.max(width - swayRoom - edgePad, width - edgePad - drift + wave));
    rightPts.push({ x, y });
  }

  const topSpan = rightPts[rightPts.length - 1].x - topReachX;
  const topSegments = isCompact ? 4 : 6;
  for (let i = 1; i <= topSegments; i++) {
    const f = i / topSegments;
    const x = rightPts[rightPts.length - 1].x - (topSpan * i) / topSegments;
    const baseY = edgePad + (isCompact ? 6 : 14) + Math.sin(f * Math.PI * 2.4 + rand() * 0.4) * (isCompact ? 8 : 16);
    const drop = Math.sin(f * Math.PI) * (isCompact ? 8 : 18);
    const y = Math.max(edgePad - 2, baseY + drop * 0.45);
    rightPts.push({ x, y });
  }

  const rightVine = registerStem(rightPts, isCompact ? 2.6 : 3.2, 0.72, 0.0, 0.74, "primary");
  populateLeaves(rightVine, isCompact ? 11 : 17, 0.07, 0.96, isCompact ? 0.78 : 1.0, -1);

  if (isCompact) {
    spawnBranch(rightVine, 0.24, -1, 52 + rand() * 22, -18, 3, 0.68);
    spawnBranch(rightVine, 0.52, -1, 46 + rand() * 20, -24, 3, 0.64);
    spawnBranch(rightVine, 0.78, -1, 42 + rand() * 18, 16, 2, 0.62);
    addTendril(rightVine, 0.38, -1, 0.72);
    addTendril(rightVine, 0.68, 1, 0.68);
    addTendril(rightVine, 0.98, -1, 0.75);
  } else {
    const branchRange = Math.min(180, Math.max(85, sideSpace * 0.85));
    spawnBranch(rightVine, 0.14, -1, branchRange * (0.65 + rand() * 0.25), -26, 4, 0.84);
    spawnBranch(rightVine, 0.31, -1, branchRange * (0.78 + rand() * 0.22), 20, 5, 0.86);
    spawnBranch(rightVine, 0.47, -1, branchRange * (0.62 + rand() * 0.2), -22, 4, 0.8);
    spawnBranch(rightVine, 0.64, -1, 88 + rand() * 38, -18, 4, 0.78);
    spawnBranch(rightVine, 0.81, -1, 76 + rand() * 36, 16, 3, 0.74);
    addTendril(rightVine, 0.22, -1, 0.95);
    addTendril(rightVine, 0.4, 1, 0.82);
    addTendril(rightVine, 0.56, -1, 0.92);
    addTendril(rightVine, 0.74, -1, 0.85);
    addTendril(rightVine, 0.99, -1, 0.92);
  }

  // --- Vine B: Bottom edge creeping left and climbing up the left edge ---
  const bottomPts: Point[] = [{ x: origin.x, y: origin.y }];
  const leftTurnX = edgePad + (isCompact ? 6 : 16 + rand() * 14);
  const bottomSpan = origin.x - leftTurnX;
  const bottomSegments = isCompact ? 5 : 7;

  for (let i = 1; i <= bottomSegments; i++) {
    const f = i / bottomSegments;
    const x = origin.x - bottomSpan * f;
    const wave = Math.sin(f * Math.PI * (2.2 + rand() * 0.5)) * (isCompact ? 9 : 18);
    const lift = Math.sin(f * Math.PI) * (isCompact ? 8 : 20);
    const y = Math.min(height - edgePad, Math.max(height - (isCompact ? 42 : 76), origin.y - lift * 0.55 + wave * 0.65));
    bottomPts.push({ x, y });
  }

  const leftTopY = isCompact ? height * (0.36 + rand() * 0.16) : height * (0.14 + rand() * 0.16);
  const leftSegments = isCompact ? 4 : 6;
  const leftStartY = bottomPts[bottomPts.length - 1].y;
  for (let i = 1; i <= leftSegments; i++) {
    const f = i / leftSegments;
    const y = leftStartY - (leftStartY - leftTopY) * f;
    const wave = Math.sin(f * Math.PI * 2.2 + rand() * 0.5) * swayRoom * 0.44;
    const drift = Math.sin(f * Math.PI) * swayRoom * 0.25;
    const x = Math.max(edgePad, Math.min(swayRoom + edgePad, edgePad + drift + wave));
    bottomPts.push({ x, y });
  }

  const bottomVine = registerStem(bottomPts, isCompact ? 2.4 : 3.0, 0.68, 0.03, 0.78, "primary");
  populateLeaves(bottomVine, isCompact ? 10 : 16, 0.08, 0.96, isCompact ? 0.76 : 0.96, 1);

  if (isCompact) {
    spawnBranch(bottomVine, 0.28, 1, 48 + rand() * 18, 18, 3, 0.64);
    spawnBranch(bottomVine, 0.6, 1, 44 + rand() * 16, -20, 2, 0.62);
    spawnBranch(bottomVine, 0.84, 1, 38 + rand() * 14, 18, 2, 0.6);
    addTendril(bottomVine, 0.44, 1, 0.68);
    addTendril(bottomVine, 0.74, -1, 0.65);
    addTendril(bottomVine, 0.98, 1, 0.72);
  } else {
    const leftBranchRange = Math.min(170, Math.max(80, sideSpace * 0.82));
    spawnBranch(bottomVine, 0.16, 1, 82 + rand() * 32, 24, 3, 0.78);
    spawnBranch(bottomVine, 0.34, 1, 90 + rand() * 34, -18, 4, 0.8);
    spawnBranch(bottomVine, 0.56, 1, leftBranchRange * (0.68 + rand() * 0.22), 20, 4, 0.84);
    spawnBranch(bottomVine, 0.74, 1, leftBranchRange * (0.76 + rand() * 0.22), -24, 4, 0.82);
    spawnBranch(bottomVine, 0.89, 1, leftBranchRange * (0.55 + rand() * 0.22), 14, 3, 0.74);
    addTendril(bottomVine, 0.25, 1, 0.88);
    addTendril(bottomVine, 0.45, -1, 0.8);
    addTendril(bottomVine, 0.65, 1, 0.92);
    addTendril(bottomVine, 0.83, -1, 0.84);
    addTendril(bottomVine, 0.99, 1, 0.9);
  }

  // --- Vine C: Delicate diagonal flourish right out of the origin leaf ---
  const cornerLen = isCompact ? 74 : Math.min(165, Math.max(105, sideSpace * 0.78));
  const cornerPts: Point[] = [
    { x: origin.x, y: origin.y },
    { x: origin.x - cornerLen * 0.28, y: origin.y - cornerLen * 0.42 },
    { x: origin.x - cornerLen * 0.62, y: origin.y - cornerLen * 0.58 + (rand() - 0.5) * 18 },
    { x: origin.x - cornerLen * 0.84, y: origin.y - cornerLen * 0.92 }
  ];
  const cornerVine = registerStem(cornerPts, isCompact ? 1.8 : 2.1, 0.58, 0.06, 0.44, "branch");
  populateLeaves(cornerVine, isCompact ? 4 : 6, 0.22, 0.92, isCompact ? 0.72 : 0.88, -1);
  addTendril(cornerVine, 0.97, -1, isCompact ? 0.7 : 0.88);

  return { width, height, origin, stems, leaves, tendrils };
}

function drawStemSegment(
  ctx: CanvasRenderingContext2D,
  stem: StemSpec,
  localProgress: number,
  palette: VinePalette,
  swayTime: number,
  swayStrength: number
) {
  if (localProgress <= 0.002) return;
  const maxIdx = Math.max(1, Math.floor((stem.samples.length - 1) * localProgress));
  const chunk = 4;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (let i = 0; i < maxIdx; i += chunk) {
    const end = Math.min(maxIdx, i + chunk);
    const frac = i / (stem.samples.length - 1);
    const width = stem.baseWidth + (stem.tipWidth - stem.baseWidth) * Math.pow(frac, 0.85);
    ctx.strokeStyle =
      frac < 0.36 ? palette.stemDark : frac < 0.72 ? palette.stemMid : palette.stemTip;
    ctx.lineWidth = width;
    ctx.beginPath();

    for (let j = i; j <= end; j++) {
      const p = stem.samples[j];
      const sway =
        swayStrength *
        stem.swayScale *
        Math.pow(p.s, 1.4) *
        Math.sin(swayTime * 0.85 + p.s * 3.8 + stem.phase);
      const px = p.x + p.nx * sway;
      const py = p.y + p.ny * sway;
      if (j === i) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }

    if (end === maxIdx && localProgress < 1) {
      const exactIdx = (stem.samples.length - 1) * localProgress;
      const fracTail = exactIdx - maxIdx;
      const a = stem.samples[maxIdx];
      const b = stem.samples[Math.min(stem.samples.length - 1, maxIdx + 1)];
      const sx = a.x + (b.x - a.x) * fracTail;
      const sy = a.y + (b.y - a.y) * fracTail;
      const sway =
        swayStrength *
        stem.swayScale *
        Math.pow(a.s, 1.4) *
        Math.sin(swayTime * 0.85 + a.s * 3.8 + stem.phase);
      ctx.lineTo(sx + a.nx * sway, sy + a.ny * sway);
    }

    ctx.stroke();
  }
}

function drawTendril(
  ctx: CanvasRenderingContext2D,
  tendril: TendrilSpec,
  localProgress: number,
  palette: VinePalette,
  swayTime: number,
  swayStrength: number
) {
  if (localProgress <= 0.01) return;
  const eased = easeOutCubic(localProgress);
  const anchor = sampleAt(tendril.stem.samples, tendril.at);
  const stemSway =
    swayStrength *
    tendril.stem.swayScale *
    Math.pow(anchor.s, 1.4) *
    Math.sin(swayTime * 0.85 + anchor.s * 3.8 + tendril.stem.phase);
  const ax = anchor.x + anchor.nx * stemSway;
  const ay = anchor.y + anchor.ny * stemSway;
  const baseAngle = Math.atan2(anchor.ty, anchor.tx) + tendril.baseAngleOffset;

  const lead = tendril.radius * 0.9;
  const sway = swayStrength * 2.1 * Math.sin(swayTime * 1.15 + tendril.phase);

  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(baseAngle + sway * 0.025);
  ctx.strokeStyle = palette.tendril;
  ctx.lineWidth = tendril.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);

  // Smooth lead-in growing first before coiling smoothly (C1 tangent at spiral start)
  const leadFrac = clamp01(eased / 0.25);
  ctx.lineTo(lead * leadFrac, 0);

  if (eased > 0.25) {
    const coilProgress = (eased - 0.25) / 0.75;
    const steps = Math.max(8, Math.ceil(44 * coilProgress));
    const totalTheta = Math.PI * 2 * tendril.turns * coilProgress;
    const cx0 = lead;
    const cy0 = tendril.dir * tendril.radius;

    for (let i = 1; i <= steps; i++) {
      const f = i / steps;
      const theta = f * totalTheta;
      const decay = 1 - f * 0.78;
      const r = tendril.radius * decay;
      const angle = -tendril.dir * Math.PI * 0.5 + tendril.dir * theta;
      const x = cx0 + Math.cos(angle) * r;
      const y = cy0 + Math.sin(angle) * r;
      ctx.lineTo(x, y);
    }
  }

  ctx.stroke();
  ctx.restore();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  leaf: LeafSpec,
  localProgress: number,
  palette: VinePalette,
  swayTime: number,
  swayStrength: number
) {
  if (localProgress <= 0.005) return;
  const scale = Math.max(0, easeOutBackSoft(localProgress));
  if (scale <= 0.01) return;

  const anchor = sampleAt(leaf.stem.samples, leaf.at);
  const stemSway =
    swayStrength *
    leaf.stem.swayScale *
    Math.pow(anchor.s, 1.4) *
    Math.sin(swayTime * 0.85 + anchor.s * 3.8 + leaf.stem.phase);

  const ax = anchor.x + anchor.nx * stemSway;
  const ay = anchor.y + anchor.ny * stemSway;

  const breeze = swayStrength * 0.095 * Math.sin(swayTime * 1.05 + leaf.phase);
  // Leaves start folded slightly back along the stem and swing open as they unfurl
  const unfurlSwing = (1 - easeOutCubic(localProgress)) * -0.45 * leaf.side;
  const angle = Math.atan2(anchor.ty, anchor.tx) + leaf.angleOffset + breeze + unfurlSwing;

  const len = leaf.length * scale;
  const w = leaf.width * scale;
  const petiole = leaf.petiole * Math.min(1, scale * 1.15);
  const bend = leaf.curve * w;

  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);

  // Tiny petiole stalk connecting stem to leaf base
  ctx.strokeStyle = palette.petiole;
  ctx.lineWidth = Math.max(0.7, 1.05 * scale);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(petiole, 0);
  ctx.stroke();

  // Organic pointed leaf blade
  ctx.translate(petiole, 0);
  ctx.fillStyle = palette.leaves[leaf.tone];
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.24, -w * 0.68 + bend * 0.3, len * 0.66, -w * 0.56 + bend, len, bend * 0.45);
  ctx.bezierCurveTo(len * 0.68, w * 0.58 + bend, len * 0.24, w * 0.66 + bend * 0.3, 0, 0);
  ctx.closePath();
  ctx.fill();

  // Subtle central midrib + lateral veins once leaf opens past bud stage
  if (localProgress > 0.2) {
    const veinAlpha = clamp01((localProgress - 0.2) / 0.4);
    ctx.globalAlpha = veinAlpha;
    ctx.strokeStyle = palette.vein;
    ctx.lineWidth = Math.max(0.55, 0.8 * scale);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(len * 0.04, 0);
    ctx.quadraticCurveTo(len * 0.48, bend * 0.45, len * 0.86, bend * 0.38);

    // Two delicate pairs of lateral veins
    for (const f of [0.32, 0.56]) {
      const vx = len * f;
      const vy = bend * 0.42 * f;
      const span = w * (f < 0.45 ? 0.34 : 0.25);
      ctx.moveTo(vx, vy);
      ctx.quadraticCurveTo(vx + len * 0.07, vy - span * 0.65, vx + len * 0.14, vy - span);
      ctx.moveTo(vx, vy);
      ctx.quadraticCurveTo(vx + len * 0.07, vy + span * 0.65, vx + len * 0.14, vy + span);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function getPalette(): VinePalette {
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? DARK_PALETTE
    : LIGHT_PALETTE;
}

function renderScene(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  progress: number,
  swayTime: number,
  reducedMotion: boolean
) {
  ctx.clearRect(0, 0, scene.width, scene.height);
  if (progress <= 0.001) return;

  const palette = getPalette();
  const swayStrength = reducedMotion ? 0 : Math.min(1, progress * 1.4);

  // Draw stems first so leaves nestle cleanly over them
  for (const stem of scene.stems) {
    const local = clamp01((progress - stem.startT) / (stem.endT - stem.startT));
    drawStemSegment(ctx, stem, easeInOutSine(local), palette, swayTime, swayStrength);
  }

  // Draw curling tendrils
  for (const tendril of scene.tendrils) {
    const local = clamp01((progress - tendril.startT) / (tendril.endT - tendril.startT));
    drawTendril(ctx, tendril, local, palette, swayTime, swayStrength);
  }

  // Draw botanical leaves on top
  for (const leaf of scene.leaves) {
    const local = clamp01((progress - leaf.startT) / (leaf.endT - leaf.startT));
    drawLeaf(ctx, leaf, local, palette, swayTime, swayStrength);
  }
}

export function initVines() {
  const btn = document.getElementById("leaf-toggle") as HTMLButtonElement | null;
  const canvas = document.getElementById("vines-canvas") as HTMLCanvasElement | null;
  if (!btn || !canvas || btn.dataset.vinesBound) return;
  btn.dataset.vinesBound = "1";

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let seed = 4207;
  let scene: Scene | null = null;
  let isOpen = false;
  let progress = 0; // raw timeline [0..1]
  let rafId = 0;
  let lastTs = 0;
  let swayTime = 0;
  let resizeTimer = 0;

  function resizeCanvas(rebuild = true) {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (rebuild && (scene || isOpen || progress > 0)) {
      scene = buildScene(width, height, getOrigin(btn, width, height), seed);
      renderScene(ctx, scene, progress, swayTime, reducedMotionQuery.matches);
    }
  }

  function updateButtonState() {
    if (!btn) return;
    btn.classList.toggle("is-grown", isOpen);
    btn.setAttribute("aria-pressed", isOpen ? "true" : "false");
    btn.setAttribute("aria-label", isOpen ? "Clear vines" : "Grow vines");
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTs = 0;
  }

  function tick(ts: number) {
    rafId = 0;
    if (!ctx || !scene) return;
    const dt = lastTs ? Math.min(50, ts - lastTs) : 16.7;
    lastTs = ts;
    swayTime += dt * 0.001;

    const target = isOpen ? 1 : 0;
    if (reducedMotionQuery.matches) {
      progress = target;
    } else if (progress < target) {
      progress = Math.min(1, progress + dt / GROW_DURATION_MS);
    } else if (progress > target) {
      progress = Math.max(0, progress - dt / RETRACT_DURATION_MS);
    }

    renderScene(ctx, scene, progress, swayTime, reducedMotionQuery.matches);

    if (progress === 0 && !isOpen) {
      stopLoop();
      ctx.clearRect(0, 0, scene.width, scene.height);
      return;
    }

    if (reducedMotionQuery.matches && progress === target) {
      stopLoop();
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  btn.addEventListener("click", () => {
    const nextOpen = !isOpen;
    if (nextOpen && progress <= 0.001) {
      // Fresh organic variation each time vines sprout anew
      seed = (Math.floor(Math.random() * 1_000_000) + 1) | 0;
      scene = buildScene(window.innerWidth, window.innerHeight, getOrigin(btn, window.innerWidth, window.innerHeight), seed);
    } else if (!scene) {
      scene = buildScene(window.innerWidth, window.innerHeight, getOrigin(btn, window.innerWidth, window.innerHeight), seed);
    }

    isOpen = nextOpen;
    updateButtonState();

    if (reducedMotionQuery.matches) {
      progress = isOpen ? 1 : 0;
      if (ctx && scene) {
        renderScene(ctx, scene, progress, swayTime, true);
      }
      stopLoop();
      return;
    }

    startLoop();
  });

  // Immediately recolor vines if light/dark theme toggles while vines are visible
  const themeObserver = new MutationObserver(() => {
    if (ctx && scene && progress > 0.001) {
      renderScene(ctx, scene, progress, swayTime, reducedMotionQuery.matches);
    }
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"]
  });

  window.addEventListener(
    "resize",
    () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeCanvas(true);
      }, 80);
    },
    { passive: true }
  );

  resizeCanvas(false);
  updateButtonState();
}
