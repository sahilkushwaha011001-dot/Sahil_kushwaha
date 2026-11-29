import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampPlayerX,
  computeHorizontalMove,
  createSimulationState,
  DESPAWN_Y,
  INITIAL_SPAWN_INTERVAL,
  LANES,
  MIN_SPAWN_INTERVAL,
  pickSafeSpawnLane,
  ROAD_LIMIT,
  ROAD_TILE_HEIGHT,
  SPAWN_Y,
  spawnEnemyCar,
  stepSimulation,
} from './simulation';
import type { InputState } from './types';

const idleInput: InputState = {
  left: false,
  right: false,
  boost: false,
  pointerActive: false,
  pointerWorldX: 0,
};

test('clampPlayerX constrains player within road limits', () => {
  assert.equal(clampPlayerX(-10), -ROAD_LIMIT);
  assert.equal(clampPlayerX(10), ROAD_LIMIT);
  assert.equal(clampPlayerX(1.25), 1.25);
});

test('computeHorizontalMove prioritizes keyboard and supports touch drag target', () => {
  assert.equal(computeHorizontalMove(0, { ...idleInput, left: true }), -1);
  assert.equal(computeHorizontalMove(0, { ...idleInput, right: true }), 1);
  const touchRight = computeHorizontalMove(-1.5, {
    ...idleInput,
    pointerActive: true,
    pointerWorldX: 1.5,
  });
  assert.equal(touchRight, 1);
});

test('road tiles loop seamlessly when scrolling past -ROAD_TILE_HEIGHT', () => {
  const sim = createSimulationState(0, 'playing');
  sim.road1Y = -ROAD_TILE_HEIGHT + 0.05;
  sim.road2Y = 0.05;
  stepSimulation(sim, 0.04, idleInput, () => 0.5);
  assert.ok(sim.road1Y > 10, `expected road1Y to wrap above road2Y, got ${sim.road1Y}`);
});

test('pickSafeSpawnLane never creates an unavoidable 3-lane wall', () => {
  const sim = createSimulationState(0, 'playing');
  spawnEnemyCar(sim, () => 0.1, LANES[0], 'sedan');
  spawnEnemyCar(sim, () => 0.1, LANES[2], 'sedan');
  const thirdLane = pickSafeSpawnLane(sim.enemies, () => 0.5);
  assert.equal(thirdLane, null);
});

test('passing an enemy awards +10 score and increments carsPassed', () => {
  const sim = createSimulationState(0, 'playing');
  sim.enemies = [];
  const enemy = spawnEnemyCar(sim, () => 0.1, LANES[2], 'sedan');
  assert.ok(enemy);
  enemy.y = DESPAWN_Y + 0.05;

  const events = stepSimulation(sim, 0.05, idleInput, () => 0.1);
  assert.equal(sim.score, 10);
  assert.equal(sim.carsPassed, 1);
  assert.equal(sim.enemies.length, 0);
  assert.ok(events.some((e) => e.type === 'score' && e.points === 10));
});

test('difficulty ramps enemy speed and reduces spawn interval down to floor', () => {
  const sim = createSimulationState(0, 'playing');
  sim.spawnTimer = INITIAL_SPAWN_INTERVAL;
  const beforeSpeed = sim.enemyBaseSpeed;
  const beforeInterval = sim.spawnInterval;

  stepSimulation(sim, 0.05, idleInput, () => 0.2);
  assert.ok(sim.enemyBaseSpeed > beforeSpeed);
  assert.ok(sim.spawnInterval < beforeInterval);

  sim.spawnInterval = MIN_SPAWN_INTERVAL;
  sim.spawnTimer = MIN_SPAWN_INTERVAL;
  stepSimulation(sim, 0.05, idleInput, () => 0.2);
  assert.equal(sim.spawnInterval, MIN_SPAWN_INTERVAL);
});

test('colliding 3 times depletes armor and transitions to gameover', () => {
  const sim = createSimulationState(0, 'playing');

  for (let hit = 1; hit <= 3; hit++) {
    sim.player.invulnTimer = 0;
    sim.hitstopTimer = 0;
    const car = spawnEnemyCar(sim, () => 0.1, sim.player.x, 'sedan');
    assert.ok(car);
    car.y = sim.player.y;
    const events = stepSimulation(sim, 0.02, idleInput, () => 0.1);
    assert.ok(events.some((e) => e.type === 'hit'));
    assert.equal(sim.player.armor, 3 - hit);
    sim.enemies = [];
  }

  assert.equal(sim.pendingGameOver, true);
  // Step past 0.48s game over delay
  for (let i = 0; i < 12; i++) {
    stepSimulation(sim, 0.05, idleInput, () => 0.1);
  }
  assert.equal(sim.phase, 'gameover');
});

test('title preview survives without input and never decrements armor', () => {
  const sim = createSimulationState(0, 'title');
  const car = spawnEnemyCar(sim, () => 0.1, 0, 'sedan');
  assert.ok(car);
  car.y = sim.player.y;
  stepSimulation(sim, 0.04, idleInput, () => 0.1);
  assert.equal(sim.player.armor, 3);
  assert.equal(sim.phase, 'title');
  assert.equal(sim.score, 0);
});
