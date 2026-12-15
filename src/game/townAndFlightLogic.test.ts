import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRelativeDirectionCue,
  PLANE_WEIGHT,
  stepAeroplaneForces,
  stepMissionCountdown,
  type AeroplaneState,
} from './townAndFlightLogic';

test('getRelativeDirectionCue returns only non-compass classroom directions', () => {
  // Facing +X (yaw = 0)
  assert.equal(getRelativeDirectionCue(0, 0, 0, 20, 0), 'Go straight!');
  assert.equal(getRelativeDirectionCue(0, 0, 0, -20, 0), 'Turn around!');
  // +Z is to the right when facing +X
  assert.equal(getRelativeDirectionCue(0, 0, 0, 0, 20), 'Turn right!');
  // -Z is to the left when facing +X
  assert.equal(getRelativeDirectionCue(0, 0, 0, 0, -20), 'Turn left!');
});

test('stepAeroplaneForces accelerates with Thrust > Drag and lifts off when Lift > Weight', () => {
  let plane: AeroplaneState = {
    throttle: 0,
    speed: 0,
    altitude: 0,
    vy: 0,
    pitch: 0,
    yaw: 0,
    thrust: 0,
    drag: 0,
    lift: 0,
    weight: PLANE_WEIGHT,
    phase: 'parked',
  };

  // Run full throttle takeoff roll for ~2.5s
  for (let i = 0; i < 50; i++) {
    plane = stepAeroplaneForces(plane, {
      throttleUp: true,
      throttleDown: false,
      pitchUp: i > 30,
      pitchDown: false,
      dt: 0.05,
    });
  }

  assert.ok(plane.thrust > plane.drag, 'Thrust must exceed Drag during takeoff acceleration');
  assert.ok(plane.lift > plane.weight, 'Lift must exceed Weight after takeoff rotation');
  assert.ok(plane.altitude > 0, 'Plane should be airborne above runway');
  assert.equal(plane.phase, 'airborne');

  // Cut throttle so Drag slows speed and Weight pulls plane gently downward
  const highAlt = plane.altitude;
  for (let i = 0; i < 70; i++) {
    plane = stepAeroplaneForces(plane, {
      throttleUp: false,
      throttleDown: true,
      pitchUp: false,
      pitchDown: true,
      dt: 0.05,
    });
  }
  assert.ok(plane.altitude < highAlt, 'Plane descends when Lift drops below Weight');
});

test('stepMissionCountdown ticks down cleanly and detects 15-second expiration', () => {
  const step1 = stepMissionCountdown(15, 1.5);
  assert.equal(step1.expired, false);
  assert.equal(step1.nextRemaining, 13.5);

  const step2 = stepMissionCountdown(0.5, 0.8);
  assert.equal(step2.expired, true);
  assert.equal(step2.nextRemaining, 0);
});
