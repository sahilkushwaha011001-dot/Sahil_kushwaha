import type {
  EnemyArchetype,
  EnemyCar,
  InputState,
  SceneryProp,
  SimEvent,
  SimulationState,
  RunSnapshot,
} from './types';

export const LANES = [-2.0, 0.0, 2.0] as const;
export const ROAD_LIMIT = 2.45;
export const ROAD_HALF_WIDTH = 3.15;
export const ROAD_TILE_HEIGHT = 20;
export const SPAWN_Y = 8.8;
export const DESPAWN_Y = -8.8;
export const PLAYER_SPEED = 8.4;
export const INITIAL_ROAD_SPEED = 6.0;
export const INITIAL_ENEMY_SPEED = 5.2;
export const INITIAL_SPAWN_INTERVAL = 1.45;
export const MIN_SPAWN_INTERVAL = 0.62;
export const MAX_ENEMY_SPEED = 12.5;

const ARCHETYPE_SPECS: Record<
  EnemyArchetype,
  {
    width: number;
    height: number;
    speedMultiplier: number;
    colors: Array<{ body: string; accent: string }>;
  }
> = {
  sedan: {
    width: 0.92,
    height: 1.72,
    speedMultiplier: 1.0,
    colors: [
      { body: '#3B6E8C', accent: '#93C5FD' },
      { body: '#475569', accent: '#CBD5E1' },
      { body: '#2D6A4F', accent: '#95D5B2' },
    ],
  },
  truck: {
    width: 1.08,
    height: 2.38,
    speedMultiplier: 0.78,
    colors: [
      { body: '#B45309', accent: '#FDE68A' },
      { body: '#7C2D12', accent: '#FDBA74' },
    ],
  },
  weaver: {
    width: 0.9,
    height: 1.68,
    speedMultiplier: 1.1,
    colors: [
      { body: '#BE123C', accent: '#FDA4AF' },
      { body: '#9F1239', accent: '#FECDD3' },
    ],
  },
  sprinter: {
    width: 0.86,
    height: 1.62,
    speedMultiplier: 1.36,
    colors: [
      { body: '#D97706', accent: '#FEF3C7' },
      { body: '#0F766E', accent: '#99F6E4' },
    ],
  },
};

function createInitialScenery(): SceneryProp[] {
  const props: SceneryProp[] = [];
  for (let i = 0; i < 14; i++) {
    const y = -9 + i * 1.45;
    const sideLeft = -ROAD_HALF_WIDTH - 1.15 - (i % 3) * 0.65;
    const sideRight = ROAD_HALF_WIDTH + 1.15 + ((i + 1) % 3) * 0.65;
    props.push({
      x: sideLeft,
      y,
      kind: i % 3 === 0 ? 'lamp' : 'tree',
      scale: 0.85 + (i % 4) * 0.12,
    });
    props.push({
      x: sideRight,
      y: y + 0.5,
      kind: (i + 1) % 3 === 0 ? 'lamp' : 'tree',
      scale: 0.88 + ((i + 2) % 4) * 0.1,
    });
  }
  return props;
}

export function createSimulationState(bestScore = 0, phase: SimulationState['phase'] = 'title'): SimulationState {
  const state: SimulationState = {
    phase,
    player: {
      x: 0,
      y: -4.1,
      vx: 0,
      width: 0.92,
      height: 1.72,
      steerAngle: 0,
      armor: 3,
      maxArmor: 3,
      invulnTimer: 0,
      hitFlashTimer: 0,
      nitro: 100,
      maxNitro: 100,
      isBoosting: false,
      squashX: 1,
      squashY: 1,
    },
    enemies: [],
    road1Y: 0,
    road2Y: ROAD_TILE_HEIGHT,
    scenery: createInitialScenery(),
    skidMarks: [],
    roadSpeed: INITIAL_ROAD_SPEED,
    enemyBaseSpeed: INITIAL_ENEMY_SPEED,
    spawnTimer: 1.25,
    spawnInterval: INITIAL_SPAWN_INTERVAL,
    nextEnemyId: 1,
    score: 0,
    bestScore,
    carsPassed: 0,
    nearMisses: 0,
    topSpeedKmh: 120,
    currentSpeedKmh: 120,
    distanceKm: 0,
    elapsedSeconds: 0,
    hitstopTimer: 0,
    trauma: 0,
    gameOverDelayTimer: 0,
    pendingGameOver: false,
  };

  // Seed one distant side-lane cruiser so the highway immediately feels alive
  const lead = spawnEnemyCar(state, () => 0.1, LANES[0], 'sedan');
  if (lead) {
    lead.y = 5.6;
  }

  return state;
}

export function clampPlayerX(x: number): number {
  return Math.max(-ROAD_LIMIT, Math.min(ROAD_LIMIT, x));
}

export function computeHorizontalMove(
  playerX: number,
  input: InputState
): number {
  let move = 0;
  if (input.left) move -= 1;
  if (input.right) move += 1;

  if (move === 0 && input.pointerActive) {
    const delta = input.pointerWorldX - playerX;
    if (Math.abs(delta) > 0.06) {
      move = Math.max(-1, Math.min(1, delta * 1.8));
    }
  }
  return move;
}

export function pickSafeSpawnLane(
  enemies: EnemyCar[],
  rng: () => number = Math.random
): number | null {
  const nearTop = enemies.filter((e) => e.y > SPAWN_Y - 3.9);
  const blockedLanes = new Set<number>();

  for (const e of nearTop) {
    let closestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < LANES.length; i++) {
      const d = Math.abs(e.x - LANES[i]);
      if (d < bestDist) {
        bestDist = d;
        closestIdx = i;
      }
    }
    blockedLanes.add(closestIdx);
  }

  // Never allow all 3 lanes to be occupied near the same vertical band
  if (blockedLanes.size >= LANES.length - 1) {
    return null;
  }

  const available: number[] = [];
  for (let i = 0; i < LANES.length; i++) {
    if (!blockedLanes.has(i)) available.push(i);
  }
  if (available.length === 0) return null;
  const pick = available[Math.floor(rng() * available.length) % available.length];
  return LANES[pick];
}

export function pickArchetype(
  elapsedSeconds: number,
  rng: () => number = Math.random
): EnemyArchetype {
  const roll = rng();
  if (elapsedSeconds < 10) {
    return roll < 0.72 ? 'sedan' : 'truck';
  }
  if (elapsedSeconds < 25) {
    if (roll < 0.48) return 'sedan';
    if (roll < 0.74) return 'truck';
    return 'weaver';
  }
  if (roll < 0.36) return 'sedan';
  if (roll < 0.58) return 'truck';
  if (roll < 0.82) return 'weaver';
  return 'sprinter';
}

export function spawnEnemyCar(
  sim: SimulationState,
  rng: () => number = Math.random,
  forcedLaneX?: number,
  forcedArchetype?: EnemyArchetype
): EnemyCar | null {
  const laneX =
    forcedLaneX !== undefined ? forcedLaneX : pickSafeSpawnLane(sim.enemies, rng);
  if (laneX === null) return null;

  const archetype = forcedArchetype ?? pickArchetype(sim.elapsedSeconds, rng);
  const spec = ARCHETYPE_SPECS[archetype];
  const palette =
    spec.colors[Math.floor(rng() * spec.colors.length) % spec.colors.length];

  const enemy: EnemyCar = {
    id: sim.nextEnemyId++,
    archetype,
    x: laneX,
    y: SPAWN_Y,
    targetLaneX: laneX,
    laneChangeState: 'idle',
    laneChangeTimer: 0,
    width: spec.width,
    height: spec.height,
    speedMultiplier: spec.speedMultiplier,
    color: palette.body,
    accentColor: palette.accent,
    nearMissChecked: false,
    hitFlashTimer: 0,
    entryTelegraphTimer: archetype === 'sprinter' ? 0.38 : 0,
  };

  sim.enemies.push(enemy);
  return enemy;
}

export function checkCarOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  // Slightly forgiving arcade hitbox (84% width, 86% height) for crisp fair dodges
  const halfW = (aw + bw) * 0.42;
  const halfH = (ah + bh) * 0.43;
  return Math.abs(ax - bx) < halfW && Math.abs(ay - by) < halfH;
}

export function buildRunSnapshot(sim: SimulationState): RunSnapshot {
  return {
    score: sim.score,
    bestScore: Math.max(sim.bestScore, sim.score),
    carsPassed: sim.carsPassed,
    nearMisses: sim.nearMisses,
    topSpeedKmh: Math.round(sim.topSpeedKmh),
    distanceKm: Number(sim.distanceKm.toFixed(2)),
    elapsedSeconds: Math.round(sim.elapsedSeconds),
  };
}

export function stepSimulation(
  sim: SimulationState,
  rawDt: number,
  input: InputState,
  rng: () => number = Math.random
): SimEvent[] {
  const events: SimEvent[] = [];
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  if (sim.phase === 'paused' || sim.phase === 'gameover') {
    return events;
  }

  // Decay trauma & visual flash timers in real dt even during hitstop
  sim.trauma = Math.max(0, sim.trauma - dt * 1.85);
  sim.player.hitFlashTimer = Math.max(0, sim.player.hitFlashTimer - dt);
  sim.player.squashX += (1 - sim.player.squashX) * Math.min(1, dt * 14);
  sim.player.squashY += (1 - sim.player.squashY) * Math.min(1, dt * 14);

  for (const enemy of sim.enemies) {
    enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
  }

  // Pending game over beat (0.45s slow-mo crash beat before modal appears)
  if (sim.pendingGameOver) {
    sim.gameOverDelayTimer -= dt;
    if (sim.gameOverDelayTimer <= 0) {
      sim.pendingGameOver = false;
      sim.phase = 'gameover';
      sim.bestScore = Math.max(sim.bestScore, sim.score);
      events.push({ type: 'gameOver', x: sim.player.x, y: sim.player.y });
    }
    return events;
  }

  // Hitstop freeze
  if (sim.hitstopTimer > 0) {
    sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
    return events;
  }

  const isTitlePreview = sim.phase === 'title';

  // Nitro boost logic
  const wantsBoost = !isTitlePreview && input.boost && sim.player.nitro > (sim.player.isBoosting ? 2 : 14);
  if (wantsBoost && !sim.player.isBoosting) {
    events.push({ type: 'boostStart', x: sim.player.x, y: sim.player.y });
  }
  sim.player.isBoosting = wantsBoost;
  if (sim.player.isBoosting) {
    sim.player.nitro = Math.max(0, sim.player.nitro - 36 * dt);
  } else {
    sim.player.nitro = Math.min(sim.player.maxNitro, sim.player.nitro + 16 * dt);
  }

  const speedFactor = sim.player.isBoosting ? 1.52 : 1.0;

  if (!isTitlePreview) {
    sim.elapsedSeconds += dt;
  }

  // Player movement
  if (isTitlePreview) {
    // Gentle scenic idle sway in center lane during title preview
    const targetX = Math.sin(performance.now() * 0.0008) * 0.45;
    sim.player.vx = (targetX - sim.player.x) * 2.5;
    sim.player.x = clampPlayerX(sim.player.x + sim.player.vx * dt);
    sim.player.steerAngle = sim.player.vx * 0.06;
  } else {
    const move = computeHorizontalMove(sim.player.x, input);
    const targetVx = move * PLAYER_SPEED;
    sim.player.vx += (targetVx - sim.player.vx) * Math.min(1, dt * 16);
    sim.player.x = clampPlayerX(sim.player.x + sim.player.vx * dt);
    const targetTilt = (sim.player.vx / PLAYER_SPEED) * 0.14;
    sim.player.steerAngle += (targetTilt - sim.player.steerAngle) * Math.min(1, dt * 14);
    sim.player.invulnTimer = Math.max(0, sim.player.invulnTimer - dt);
  }

  // Road scrolling (matches RacingGame.cs road1 & road2 loop)
  const effectiveRoadSpeed = sim.roadSpeed * speedFactor;
  sim.road1Y -= effectiveRoadSpeed * dt;
  sim.road2Y -= effectiveRoadSpeed * dt;

  if (sim.road1Y < -ROAD_TILE_HEIGHT) {
    sim.road1Y = sim.road2Y + ROAD_TILE_HEIGHT;
  }
  if (sim.road2Y < -ROAD_TILE_HEIGHT) {
    sim.road2Y = sim.road1Y + ROAD_TILE_HEIGHT;
  }

  // Scenery scrolling
  for (const prop of sim.scenery) {
    prop.y -= effectiveRoadSpeed * dt;
    if (prop.y < -10) {
      prop.y += 20.3;
    }
  }

  // Skid marks fade & scroll
  for (let i = sim.skidMarks.length - 1; i >= 0; i--) {
    const mark = sim.skidMarks[i];
    mark.y -= effectiveRoadSpeed * dt;
    mark.alpha -= dt * 0.45;
    if (mark.alpha <= 0 || mark.y < -10) {
      sim.skidMarks.splice(i, 1);
    }
  }

  // Telemetry speed & distance
  sim.currentSpeedKmh = Math.round(115 + (effectiveRoadSpeed - INITIAL_ROAD_SPEED) * 16);
  if (!isTitlePreview) {
    if (sim.currentSpeedKmh > sim.topSpeedKmh) {
      sim.topSpeedKmh = sim.currentSpeedKmh;
    }
    sim.distanceKm += (sim.currentSpeedKmh / 3600) * dt;
  }

  // Enemy spawning (matches RacingGame.cs timer + difficulty ramp)
  sim.spawnTimer += dt * (sim.player.isBoosting ? 1.25 : 1.0);
  if (sim.spawnTimer >= sim.spawnInterval) {
    const spawned = spawnEnemyCar(sim, rng);
    if (spawned) {
      sim.spawnTimer = 0;
      if (!isTitlePreview) {
        sim.enemyBaseSpeed = Math.min(MAX_ENEMY_SPEED, sim.enemyBaseSpeed + 0.06);
        sim.roadSpeed = Math.min(13.5, sim.roadSpeed + 0.04);
        sim.spawnInterval = Math.max(MIN_SPAWN_INTERVAL, sim.spawnInterval - 0.008);
      }
    } else {
      // Wait briefly before retrying if all corridors near spawnY were busy
      sim.spawnTimer = sim.spawnInterval - 0.12;
    }
  }

  // Update enemies
  for (let i = sim.enemies.length - 1; i >= 0; i--) {
    const enemy = sim.enemies[i];
    if (enemy.entryTelegraphTimer > 0) {
      enemy.entryTelegraphTimer = Math.max(0, enemy.entryTelegraphTimer - dt);
    }

    const eSpeed = sim.enemyBaseSpeed * enemy.speedMultiplier * (sim.player.isBoosting ? 1.38 : 1.0);
    enemy.y -= eSpeed * dt;

    // Weaver lane-change behavior with visible 0.55s turn-signal telegraph
    if (enemy.archetype === 'weaver') {
      if (enemy.laneChangeState === 'idle' && enemy.y < 5.2 && enemy.y > 0.8) {
        const currentIdx = LANES.findIndex((lx) => Math.abs(lx - enemy.x) < 0.3);
        const candidates: number[] = [];
        if (currentIdx > 0) candidates.push(LANES[currentIdx - 1]);
        if (currentIdx < LANES.length - 1) candidates.push(LANES[currentIdx + 1]);

        const safeCandidates = candidates.filter(
          (cx) =>
            !sim.enemies.some(
              (other) =>
                other.id !== enemy.id &&
                Math.abs(other.x - cx) < 1.1 &&
                Math.abs(other.y - enemy.y) < 3.4
            )
        );

        if (safeCandidates.length > 0 && rng() < 0.55) {
          enemy.targetLaneX =
            safeCandidates[Math.floor(rng() * safeCandidates.length) % safeCandidates.length];
          enemy.laneChangeState = 'telegraphing';
          enemy.laneChangeTimer = 0.55;
          events.push({ type: 'telegraph', x: enemy.x, y: enemy.y });
        } else {
          enemy.laneChangeState = 'done';
        }
      } else if (enemy.laneChangeState === 'telegraphing') {
        enemy.laneChangeTimer -= dt;
        if (enemy.laneChangeTimer <= 0) {
          enemy.laneChangeState = 'changing';
        }
      } else if (enemy.laneChangeState === 'changing') {
        const dx = enemy.targetLaneX - enemy.x;
        const step = Math.sign(dx) * Math.min(Math.abs(dx), 3.6 * dt);
        enemy.x += step;
        if (Math.abs(enemy.targetLaneX - enemy.x) < 0.03) {
          enemy.x = enemy.targetLaneX;
          enemy.laneChangeState = 'done';
        }
      }
    }

    if (!isTitlePreview) {
      // Near miss bonus check
      if (!enemy.nearMissChecked && enemy.y < sim.player.y - 1.15) {
        enemy.nearMissChecked = true;
        const horizGap = Math.abs(enemy.x - sim.player.x);
        if (horizGap < 1.52 && sim.player.invulnTimer <= 0) {
          const bonus = sim.player.isBoosting ? 20 : 15;
          sim.score += bonus;
          sim.nearMisses += 1;
          sim.bestScore = Math.max(sim.bestScore, sim.score);
          events.push({
            type: 'nearMiss',
            x: (enemy.x + sim.player.x) * 0.5,
            y: sim.player.y + 0.6,
            points: bonus,
          });
        }
      }

      // Collision check
      if (
        sim.player.invulnTimer <= 0 &&
        checkCarOverlap(
          sim.player.x,
          sim.player.y,
          sim.player.width,
          sim.player.height,
          enemy.x,
          enemy.y,
          enemy.width,
          enemy.height
        )
      ) {
        sim.player.armor = Math.max(0, sim.player.armor - 1);
        sim.player.invulnTimer = 1.1;
        sim.player.hitFlashTimer = 0.08;
        sim.player.squashX = 1.24;
        sim.player.squashY = 0.78;
        sim.hitstopTimer = 0.065;
        sim.trauma = Math.min(1, sim.trauma + 0.85);
        enemy.hitFlashTimer = 0.1;

        // Add tire skid marks
        sim.skidMarks.push(
          { x: sim.player.x - 0.28, y: sim.player.y - 0.3, alpha: 0.7, width: 0.12 },
          { x: sim.player.x + 0.28, y: sim.player.y - 0.3, alpha: 0.7, width: 0.12 }
        );

        // Push enemy slightly away so player isn't trapped on next frame
        enemy.y += 1.4;

        events.push({
          type: 'hit',
          x: (sim.player.x + enemy.x) * 0.5,
          y: (sim.player.y + enemy.y) * 0.5,
        });

        if (sim.player.armor <= 0) {
          sim.pendingGameOver = true;
          sim.gameOverDelayTimer = 0.48;
          sim.trauma = 1.0;
        }
      }
    }

    // Despawn & Score (+10 matching RacingGame.cs, x2 if boosting)
    if (enemy.y < DESPAWN_Y) {
      sim.enemies.splice(i, 1);
      if (!isTitlePreview) {
        const pts = sim.player.isBoosting ? 20 : 10;
        sim.score += pts;
        sim.carsPassed += 1;
        sim.bestScore = Math.max(sim.bestScore, sim.score);
        events.push({
          type: 'score',
          x: sim.player.x,
          y: sim.player.y + 0.9,
          points: pts,
        });
      }
    }
  }

  return events;
}
