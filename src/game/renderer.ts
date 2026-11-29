import {
  LANES,
  ROAD_HALF_WIDTH,
  ROAD_TILE_HEIGHT,
} from './simulation';
import type {
  EnemyCar,
  FloatingCallout,
  Particle,
  SimulationState,
} from './types';

const WORLD_HEIGHT = 15.0; // [-7.5 .. +7.5]

export class ParticleSystem {
  private readonly particles: Particle[];
  private readonly callouts: FloatingCallout[];
  private cursor = 0;
  private calloutCursor = 0;

  constructor(maxParticles = 140, maxCallouts = 16) {
    this.particles = Array.from({ length: maxParticles }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 0.1,
      color: '#FFFFFF',
    }));
    this.callouts = Array.from({ length: maxCallouts }, () => ({
      active: false,
      x: 0,
      y: 0,
      text: '',
      color: '#FFFFFF',
      life: 0,
      maxLife: 1,
    }));
  }

  public clear(): void {
    for (const p of this.particles) p.active = false;
    for (const c of this.callouts) c.active = false;
  }

  public spawnBurst(
    x: number,
    y: number,
    count: number,
    colors: string[],
    speedRange: [number, number],
    sizeRange: [number, number],
    lifeRange: [number, number]
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % this.particles.length;
      const angle = Math.random() * Math.PI * 2;
      const speed =
        speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.maxLife = lifeRange[0] + Math.random() * (lifeRange[1] - lifeRange[0]);
      p.life = p.maxLife;
      p.size = sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0]);
      p.color = colors[i % colors.length];
    }
  }

  public spawnExhaust(x: number, y: number, isBoosting: boolean): void {
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.particles.length;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 0.18;
    p.y = y;
    p.vx = (Math.random() - 0.5) * 0.6;
    p.vy = isBoosting ? -7.5 - Math.random() * 3.0 : -3.5 - Math.random() * 1.5;
    p.maxLife = isBoosting ? 0.24 : 0.16;
    p.life = p.maxLife;
    p.size = isBoosting ? 0.11 + Math.random() * 0.08 : 0.06;
    p.color = isBoosting
      ? Math.random() < 0.5
        ? '#FDBA74'
        : '#FF5A1F'
      : '#94A3B8';
  }

  public spawnCallout(x: number, y: number, text: string, color: string): void {
    const c = this.callouts[this.calloutCursor];
    this.calloutCursor = (this.calloutCursor + 1) % this.callouts.length;
    c.active = true;
    c.x = x;
    c.y = y;
    c.text = text;
    c.color = color;
    c.maxLife = 0.85;
    c.life = c.maxLife;
  }

  public update(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.18, dt);
      p.vy *= Math.pow(0.18, dt);
      p.life -= dt;
      if (p.life <= 0) p.active = false;
    }

    for (const c of this.callouts) {
      if (!c.active) continue;
      c.y += 1.45 * dt;
      c.life -= dt;
      if (c.life <= 0) c.active = false;
    }
  }

  public getParticles(): readonly Particle[] {
    return this.particles;
  }

  public getCallouts(): readonly FloatingCallout[] {
    return this.callouts;
  }
}

export interface ViewportTransform {
  pxPerUnit: number;
  centerX: number;
  centerY: number;
  width: number;
  height: number;
}

export function computeViewportTransform(
  width: number,
  height: number
): ViewportTransform {
  // Fit vertical WORLD_HEIGHT while guaranteeing road width + curb comfortably fits narrow mobile widths
  const byHeight = height / WORLD_HEIGHT;
  const minRoadSpanUnits = (ROAD_HALF_WIDTH + 0.75) * 2;
  const byWidth = width / minRoadSpanUnits;
  const pxPerUnit = Math.min(byHeight, byWidth);

  return {
    pxPerUnit,
    centerX: width * 0.5,
    centerY: height * 0.5,
    width,
    height,
  };
}

export function screenToWorldX(
  clientX: number,
  rect: DOMRect
): number {
  const vt = computeViewportTransform(rect.width, rect.height);
  const localX = clientX - rect.left;
  return (localX - vt.centerX) / vt.pxPerUnit;
}

function worldToScreen(
  wx: number,
  wy: number,
  vt: ViewportTransform
): [number, number] {
  return [vt.centerX + wx * vt.pxPerUnit, vt.centerY - wy * vt.pxPerUnit];
}

let cachedBgWidth = 0;
let cachedBgHeight = 0;
let cachedBgGrad: CanvasGradient | null = null;
let cachedLampCanvas: HTMLCanvasElement | null = null;

function getLampSprite(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedLampCanvas) return cachedLampCanvas;
  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (gctx) {
    const half = size * 0.5;
    const glow = gctx.createRadialGradient(half, half, 2, half, half, half);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    gctx.fillStyle = glow;
    gctx.fillRect(0, 0, size, size);
  }
  cachedLampCanvas = c;
  return c;
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sim: SimulationState,
  fx: ParticleSystem,
  timeNowMs: number
): void {
  const vt = computeViewportTransform(width, height);
  const u = vt.pxPerUnit;

  // Camera shake from decaying trauma^2
  const shakeMag = sim.trauma * sim.trauma * 0.24 * u;
  const shakeX = shakeMag > 0.2 ? (Math.random() * 2 - 1) * shakeMag : 0;
  const shakeY = shakeMag > 0.2 ? (Math.random() * 2 - 1) * shakeMag : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // 1. Coastal / Twilight Terrain Backdrop (60% neutral surface)
  if (!cachedBgGrad || cachedBgWidth !== width || cachedBgHeight !== height) {
    cachedBgWidth = width;
    cachedBgHeight = height;
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, '#12161E');
    g.addColorStop(0.55, '#171C25');
    g.addColorStop(1, '#141820');
    cachedBgGrad = g;
  }
  ctx.fillStyle = cachedBgGrad;
  ctx.fillRect(-20, -20, width + 40, height + 40);

  // Subtle shoulder gravel strips flanking highway
  const roadLeftPx = vt.centerX - ROAD_HALF_WIDTH * u;
  const roadWidthPx = ROAD_HALF_WIDTH * 2 * u;
  const shoulderPx = 0.65 * u;

  ctx.fillStyle = '#1D222C';
  ctx.fillRect(roadLeftPx - shoulderPx, -20, roadWidthPx + shoulderPx * 2, height + 40);

  // 2. Scrolling Asphalt Road Tiles
  ctx.fillStyle = '#242934';
  ctx.fillRect(roadLeftPx, -20, roadWidthPx, height + 40);

  // Subtle tire wear bands along each of the 3 lanes
  ctx.fillStyle = 'rgba(12, 15, 21, 0.26)';
  for (const laneX of LANES) {
    const lx = vt.centerX + laneX * u;
    ctx.fillRect(lx - 0.56 * u, -20, 1.12 * u, height + 40);
  }

  // Scrolling road tile features (rumble curbs, lane dashes, subtle asphalt seams)
  const drawRoadTile = (tileY: number) => {
    const [, topPx] = worldToScreen(0, tileY + ROAD_TILE_HEIGHT * 0.5, vt);
    const tileHeightPx = ROAD_TILE_HEIGHT * u;

    // Alternating painted rumble curbs (ivory & burnt vermilion)
    const curbSegments = 16;
    const segH = tileHeightPx / curbSegments;
    const curbW = 0.16 * u;
    for (let i = 0; i < curbSegments; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#E8E1D3' : '#C84B31';
      const sy = topPx + i * segH;
      ctx.fillRect(roadLeftPx - curbW * 0.5, sy, curbW, segH + 1);
      ctx.fillRect(roadLeftPx + roadWidthPx - curbW * 0.5, sy, curbW, segH + 1);
    }

    // Crisp outer solid edge lines
    ctx.fillStyle = 'rgba(244, 239, 230, 0.78)';
    ctx.fillRect(roadLeftPx + 0.12 * u, topPx, 0.06 * u, tileHeightPx + 1);
    ctx.fillRect(
      roadLeftPx + roadWidthPx - 0.18 * u,
      topPx,
      0.06 * u,
      tileHeightPx + 1
    );

    // Dashed lane dividers between (-2, 0) and (0, +2) -> at x = -1 and x = +1
    const dashCount = 10;
    const dashStep = tileHeightPx / dashCount;
    const dashLen = dashStep * 0.48;
    ctx.fillStyle = 'rgba(244, 239, 230, 0.68)';
    for (let d = 0; d < dashCount; d++) {
      const dy = topPx + d * dashStep + dashStep * 0.25;
      ctx.fillRect(vt.centerX - 1.0 * u - 0.04 * u, dy, 0.08 * u, dashLen);
      ctx.fillRect(vt.centerX + 1.0 * u - 0.04 * u, dy, 0.08 * u, dashLen);
    }

    // Subtle transverse expansion seam every 10 units
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.fillRect(roadLeftPx, topPx, roadWidthPx, 1.5);
  };

  drawRoadTile(sim.road1Y);
  drawRoadTile(sim.road2Y);

  // Highway steel guardrails
  ctx.fillStyle = '#3B4252';
  ctx.fillRect(roadLeftPx - 0.44 * u, -20, 0.08 * u, height + 40);
  ctx.fillRect(roadLeftPx + roadWidthPx + 0.36 * u, -20, 0.08 * u, height + 40);

  // 3. Skid Marks
  for (const mark of sim.skidMarks) {
    const [mx, my] = worldToScreen(mark.x, mark.y, vt);
    ctx.fillStyle = `rgba(10, 12, 16, ${mark.alpha.toFixed(2)})`;
    ctx.fillRect(mx - (mark.width * u) / 2, my - 0.35 * u, mark.width * u, 0.7 * u);
  }

  // 4. Scenery Props (Trees & Highway Lamps)
  const lampSprite = getLampSprite();
  for (const prop of sim.scenery) {
    const [px, py] = worldToScreen(prop.x, prop.y, vt);
    if (px < -60 || px > width + 60 || py < -80 || py > height + 80) continue;

    if (prop.kind === 'lamp') {
      // Warm sodium highway lamp pool (cached sprite)
      const r = 1.35 * u;
      if (lampSprite) {
        ctx.drawImage(lampSprite, px - r, py - r, r * 2, r * 2);
      }

      // Lamp mast
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.arc(px, py, 0.09 * u, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const r = 0.44 * prop.scale * u;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.arc(px + 0.1 * u, py + 0.12 * u, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1E3A2F';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2B4C3E';
      ctx.beginPath();
      ctx.arc(px - r * 0.15, py - r * 0.15, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Enemy Entry Telegraphs (Sprinter high-beam warning at top edge)
  for (const enemy of sim.enemies) {
    if (enemy.entryTelegraphTimer > 0) {
      const [ex] = worldToScreen(enemy.x, 0, vt);
      const alpha = Math.min(1, enemy.entryTelegraphTimer * 2.4);
      const beamGrad = ctx.createLinearGradient(ex, 0, ex, 2.8 * u);
      beamGrad.addColorStop(0, `rgba(253, 224, 71, ${(0.55 * alpha).toFixed(2)})`);
      beamGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(ex - 0.55 * u, 0, 1.1 * u, 2.8 * u);
    }
  }

  // 6. Enemy Cars
  for (const enemy of sim.enemies) {
    drawEnemyCar(ctx, enemy, vt, timeNowMs);
  }

  // 7. Player Car
  drawPlayerCar(ctx, sim, vt, timeNowMs);

  // 8. Pooled Particles
  for (const p of fx.getParticles()) {
    if (!p.active) continue;
    const [px, py] = worldToScreen(p.x, p.y, vt);
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.size * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 9. Nitro Speed Lines
  if (sim.player.isBoosting && sim.phase === 'playing') {
    ctx.strokeStyle = 'rgba(254, 215, 170, 0.28)';
    ctx.lineWidth = 2;
    const t = timeNowMs * 0.02;
    for (let i = 0; i < 10; i++) {
      const lx = roadLeftPx + ((i * 97) % Math.max(10, Math.floor(roadWidthPx)));
      const ly = ((t * 14 + i * 113) % (height + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly + 42);
      ctx.stroke();
    }
  }

  // 10. Floating World Score / Near-Miss Callouts
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(0.42 * u)}px "Barlow Condensed", sans-serif`;
  for (const c of fx.getCallouts()) {
    if (!c.active) continue;
    const [cx, cy] = worldToScreen(c.x, c.y, vt);
    const alpha = Math.min(1, (c.life / c.maxLife) * 1.4);
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(12, 14, 19, 0.9)';
    ctx.strokeText(c.text, cx, cy);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, cx, cy);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

function drawPlayerCar(
  ctx: CanvasRenderingContext2D,
  sim: SimulationState,
  vt: ViewportTransform,
  timeNowMs: number
): void {
  const { player } = sim;
  // Invulnerability blink
  if (player.invulnTimer > 0 && Math.floor(timeNowMs / 75) % 2 === 0 && player.hitFlashTimer <= 0) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    drawPlayerBody(ctx, sim, vt);
    ctx.restore();
    return;
  }
  drawPlayerBody(ctx, sim, vt);
}

function drawPlayerBody(
  ctx: CanvasRenderingContext2D,
  sim: SimulationState,
  vt: ViewportTransform
): void {
  const { player } = sim;
  const u = vt.pxPerUnit;
  const [px, py] = worldToScreen(player.x, player.y, vt);
  const w = player.width * u;
  const h = player.height * u;

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(player.steerAngle);
  ctx.scale(player.squashX, player.squashY);

  // Headlight beams forward (upward on screen = -Y, lightweight dual-cone without per-frame gradient allocation)
  ctx.fillStyle = 'rgba(254, 243, 199, 0.08)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.38, -h * 0.46);
  ctx.lineTo(-w * 0.96, -h * 2.1);
  ctx.lineTo(w * 0.96, -h * 2.1);
  ctx.lineTo(w * 0.38, -h * 0.46);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.36, -h * 0.46);
  ctx.lineTo(-w * 0.68, -h * 1.25);
  ctx.lineTo(w * 0.68, -h * 1.25);
  ctx.lineTo(w * 0.36, -h * 0.46);
  ctx.closePath();
  ctx.fill();

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  roundRectPath(ctx, -w * 0.5 + 0.08 * u, -h * 0.5 + 0.1 * u, w, h, w * 0.22);
  ctx.fill();

  // Tires
  ctx.fillStyle = '#0B0D12';
  const tireW = w * 0.16;
  const tireH = h * 0.21;
  ctx.fillRect(-w * 0.54, -h * 0.34, tireW, tireH);
  ctx.fillRect(w * 0.38, -h * 0.34, tireW, tireH);
  ctx.fillRect(-w * 0.54, h * 0.14, tireW, tireH);
  ctx.fillRect(w * 0.38, h * 0.14, tireW, tireH);

  // Main GT chassis
  ctx.fillStyle = player.hitFlashTimer > 0 ? '#FFFFFF' : '#FF5A1F';
  roundRectPath(ctx, -w * 0.5, -h * 0.5, w, h, w * 0.24);
  ctx.fill();

  // Subtle chassis outline
  ctx.strokeStyle = 'rgba(15, 18, 25, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (player.hitFlashTimer <= 0) {
    // Twin ivory racing stripes
    ctx.fillStyle = '#F4EFE6';
    ctx.fillRect(-w * 0.14, -h * 0.48, w * 0.09, h * 0.96);
    ctx.fillRect(w * 0.05, -h * 0.48, w * 0.09, h * 0.96);

    // Cabin / Wraparound windshield
    ctx.fillStyle = '#18202C';
    roundRectPath(ctx, -w * 0.37, -h * 0.18, w * 0.74, h * 0.44, w * 0.14);
    ctx.fill();

    // Roof panel
    ctx.fillStyle = '#E04812';
    roundRectPath(ctx, -w * 0.31, -h * 0.04, w * 0.62, h * 0.22, w * 0.08);
    ctx.fill();

    // Rear carbon wing
    ctx.fillStyle = '#111827';
    roundRectPath(ctx, -w * 0.48, h * 0.36, w * 0.96, h * 0.09, 3);
    ctx.fill();

    // Headlights
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(-w * 0.38, -h * 0.49, w * 0.18, h * 0.05);
    ctx.fillRect(w * 0.2, -h * 0.49, w * 0.18, h * 0.05);

    // Taillights
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-w * 0.38, h * 0.45, w * 0.2, h * 0.05);
    ctx.fillRect(w * 0.18, h * 0.45, w * 0.2, h * 0.05);
  }

  ctx.restore();
}

function drawEnemyCar(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyCar,
  vt: ViewportTransform,
  timeNowMs: number
): void {
  const u = vt.pxPerUnit;
  const [ex, ey] = worldToScreen(enemy.x, enemy.y, vt);
  const w = enemy.width * u;
  const h = enemy.height * u;

  ctx.save();
  ctx.translate(ex, ey);

  // Subtle lean during lane change
  if (enemy.laneChangeState === 'changing') {
    const dir = Math.sign(enemy.targetLaneX - enemy.x);
    ctx.rotate(dir * 0.09);
  }

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  roundRectPath(ctx, -w * 0.5 + 0.08 * u, -h * 0.5 + 0.1 * u, w, h, w * 0.18);
  ctx.fill();

  // Tires
  ctx.fillStyle = '#090B10';
  const tireW = w * 0.14;
  const tireH = h * 0.17;
  ctx.fillRect(-w * 0.53, -h * 0.33, tireW, tireH);
  ctx.fillRect(w * 0.39, -h * 0.33, tireW, tireH);
  ctx.fillRect(-w * 0.53, h * 0.17, tireW, tireH);
  ctx.fillRect(w * 0.39, h * 0.17, tireW, tireH);

  // Enemy vehicles drive downward (oncoming/slower relative flow facing down: front at +h/2)
  const isFlashing = enemy.hitFlashTimer > 0;
  ctx.fillStyle = isFlashing ? '#FFFFFF' : enemy.color;
  roundRectPath(
    ctx,
    -w * 0.5,
    -h * 0.5,
    w,
    h,
    enemy.archetype === 'truck' ? w * 0.1 : w * 0.22
  );
  ctx.fill();

  ctx.strokeStyle = 'rgba(10, 12, 18, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (!isFlashing) {
    if (enemy.archetype === 'truck') {
      // Cargo container grooves + cab front at bottom (+Y)
      ctx.fillStyle = enemy.accentColor;
      roundRectPath(ctx, -w * 0.42, -h * 0.44, w * 0.84, h * 0.62, 4);
      ctx.fill();

      ctx.strokeStyle = 'rgba(124, 45, 18, 0.35)';
      ctx.lineWidth = 1.5;
      for (let g = -0.32; g <= 0.08; g += 0.12) {
        ctx.beginPath();
        ctx.moveTo(-w * 0.36, h * g);
        ctx.lineTo(w * 0.36, h * g);
        ctx.stroke();
      }

      // Cab windshield (facing down)
      ctx.fillStyle = '#18202C';
      roundRectPath(ctx, -w * 0.38, h * 0.24, w * 0.76, h * 0.15, 4);
      ctx.fill();
    } else {
      // Cabin glass
      ctx.fillStyle = '#161E2B';
      roundRectPath(ctx, -w * 0.36, -h * 0.22, w * 0.72, h * 0.46, w * 0.12);
      ctx.fill();

      // Roof accent
      ctx.fillStyle = enemy.accentColor;
      roundRectPath(ctx, -w * 0.28, -h * 0.14, w * 0.56, h * 0.2, w * 0.07);
      ctx.fill();

      if (enemy.archetype === 'sprinter') {
        // Center hood stripe
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(-w * 0.06, h * 0.22, w * 0.12, h * 0.25);
      }
    }

    // Forward headlights (at bottom +h/2 since enemy travels downward)
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-w * 0.36, h * 0.45, w * 0.17, h * 0.045);
    ctx.fillRect(w * 0.19, h * 0.45, w * 0.17, h * 0.045);

    // Rear taillights (at top -h/2)
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(-w * 0.36, -h * 0.49, w * 0.18, h * 0.045);
    ctx.fillRect(w * 0.18, -h * 0.49, w * 0.18, h * 0.045);
  }

  // Amber turn-signal blinker telegraph on weaver before lane change
  if (
    enemy.archetype === 'weaver' &&
    (enemy.laneChangeState === 'telegraphing' || enemy.laneChangeState === 'changing')
  ) {
    const blinkOn = Math.floor(timeNowMs / 95) % 2 === 0;
    if (blinkOn) {
      const dir = Math.sign(enemy.targetLaneX - enemy.x);
      const bx = dir > 0 ? w * 0.48 : -w * 0.48;
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(bx, h * 0.36, 0.11 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, -h * 0.36, 0.11 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
