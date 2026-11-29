export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type EnemyArchetype = 'sedan' | 'truck' | 'weaver' | 'sprinter';

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  width: number;
  height: number;
  steerAngle: number;
  armor: number;
  maxArmor: number;
  invulnTimer: number;
  hitFlashTimer: number;
  nitro: number;
  maxNitro: number;
  isBoosting: boolean;
  squashX: number;
  squashY: number;
}

export interface EnemyCar {
  id: number;
  archetype: EnemyArchetype;
  x: number;
  y: number;
  targetLaneX: number;
  laneChangeState: 'idle' | 'telegraphing' | 'changing' | 'done';
  laneChangeTimer: number;
  width: number;
  height: number;
  speedMultiplier: number;
  color: string;
  accentColor: string;
  nearMissChecked: boolean;
  hitFlashTimer: number;
  entryTelegraphTimer: number;
}

export interface RoadTile {
  y: number;
}

export interface SceneryProp {
  x: number;
  y: number;
  kind: 'tree' | 'lamp' | 'sign';
  scale: number;
}

export interface SkidMark {
  x: number;
  y: number;
  alpha: number;
  width: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface FloatingCallout {
  active: boolean;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RunSnapshot {
  score: number;
  bestScore: number;
  carsPassed: number;
  nearMisses: number;
  topSpeedKmh: number;
  distanceKm: number;
  elapsedSeconds: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  boost: boolean;
  pointerActive: boolean;
  pointerWorldX: number;
}

export interface SimEvent {
  type: 'score' | 'nearMiss' | 'hit' | 'gameOver' | 'telegraph' | 'boostStart';
  x: number;
  y: number;
  points?: number;
}

export interface SimulationState {
  phase: GamePhase;
  player: PlayerState;
  enemies: EnemyCar[];
  road1Y: number;
  road2Y: number;
  scenery: SceneryProp[];
  skidMarks: SkidMark[];
  roadSpeed: number;
  enemyBaseSpeed: number;
  spawnTimer: number;
  spawnInterval: number;
  nextEnemyId: number;
  score: number;
  bestScore: number;
  carsPassed: number;
  nearMisses: number;
  topSpeedKmh: number;
  currentSpeedKmh: number;
  distanceKm: number;
  elapsedSeconds: number;
  hitstopTimer: number;
  trauma: number;
  gameOverDelayTimer: number;
  pendingGameOver: boolean;
}
