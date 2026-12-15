export type FlightPhase = 'parked' | 'takeoff-roll' | 'airborne';

export interface AeroplaneState {
  throttle: number; // 0..1
  speed: number; // m/s forward airspeed
  altitude: number; // meters above runway (0 = on ground)
  vy: number; // vertical speed m/s
  pitch: number; // radians (+ nose up)
  yaw: number; // radians
  thrust: number; // Newtons-like scaled force
  drag: number;
  lift: number;
  weight: number;
  phase: FlightPhase;
}

export interface AeroplaneInput {
  throttleUp: boolean;
  throttleDown: boolean;
  pitchUp: boolean;
  pitchDown: boolean;
  dt: number;
}

export const PLANE_WEIGHT = 100; // Constant downward force (Weight = m * g)
export const TAKEOFF_SPEED = 12.0; // Speed where Lift can exceed Weight

/**
 * Computes relative egocentric movement cue (no cardinal compass directions).
 * Forward vector in our Three.js world is (cos(yaw), -sin(yaw)).
 */
export function getRelativeDirectionCue(
  px: number,
  pz: number,
  yaw: number,
  tx: number,
  tz: number
): 'Go straight!' | 'Turn left!' | 'Turn right!' | 'Turn around!' {
  const dx = tx - px;
  const dz = tz - pz;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.001) return 'Go straight!';

  const fx = Math.cos(yaw);
  const fz = -Math.sin(yaw);
  // Right vector = forward x up(0,1,0) => (-fz, 0, fx) = (sin(yaw), 0, cos(yaw))
  const rx = Math.sin(yaw);
  const rz = Math.cos(yaw);

  const forwardDot = (dx * fx + dz * fz) / dist;
  const rightDot = (dx * rx + dz * rz) / dist;

  if (forwardDot > 0.78) return 'Go straight!';
  if (forwardDot < -0.78) return 'Turn around!';
  return rightDot > 0 ? 'Turn right!' : 'Turn left!';
}

/**
 * Advances 4-forces aeroplane aerodynamics:
 * 1. Thrust (Gaya Dorong): proportional to throttle
 * 2. Drag (Gaya Hambat): quadratic air resistance + induced pitch drag
 * 3. Lift (Gaya Angkat): airflow speed^2 * angle-of-attack factor
 * 4. Weight (Gaya Berat): constant gravity downward
 */
export function stepAeroplaneForces(
  prev: AeroplaneState,
  input: AeroplaneInput
): AeroplaneState {
  const dt = Math.min(Math.max(input.dt, 0), 0.08);
  let throttle = prev.throttle;
  if (input.throttleUp) throttle = Math.min(1, throttle + 0.55 * dt);
  if (input.throttleDown) throttle = Math.max(0, throttle - 0.65 * dt);

  // Target pitch angle (radians)
  let targetPitch = 0;
  if (input.pitchUp && prev.speed >= TAKEOFF_SPEED * 0.72) {
    targetPitch = 0.28; // Pull nose up to climb
  } else if (input.pitchDown && prev.altitude > 0.05) {
    targetPitch = -0.22; // Nose down to descend
  } else if (prev.altitude > 0.2 && prev.speed >= TAKEOFF_SPEED) {
    targetPitch = 0.06; // Gentle level cruise angle of attack
  }
  const pitch = prev.pitch + (targetPitch - prev.pitch) * Math.min(1, 6 * dt);

  // 1. Thrust (0 .. 185)
  const thrust = throttle * 185;

  // 2. Drag (parasitic v^2 drag + induced drag from pitch + airbrake/wheel brake when throttling down)
  const inducedDrag = Math.abs(pitch) * prev.speed * 1.8;
  const brakeDrag = input.throttleDown ? (prev.altitude <= 0.05 ? 28 : 26) : 0;
  const drag = 0.38 * prev.speed * prev.speed + inducedDrag + brakeDrag;

  // Horizontal acceleration F_net = Thrust - Drag
  const netForward = thrust - drag;
  const mass = 6.5;
  const speed = Math.max(0, Math.min(28, prev.speed + (netForward / mass) * dt));

  // 3. Lift (scales with speed^2 and angle of attack; exceeds PLANE_WEIGHT = 100 near TAKEOFF_SPEED)
  const angleFactor = 1.0 + Math.max(-0.55, pitch * 2.2);
  const lift = Math.min(185, 0.72 * speed * speed * angleFactor);
  const weight = PLANE_WEIGHT;

  // Vertical motion (Lift vs Weight with air damping)
  let vy = prev.vy;
  let altitude = prev.altitude;
  const verticalNet = lift - weight;

  if (altitude <= 0.001) {
    if (verticalNet > 2 && pitch > 0.04) {
      vy = (verticalNet / mass) * dt * 2.4;
      altitude += vy * dt;
    } else {
      vy = 0;
      altitude = 0;
    }
  } else {
    vy = vy * Math.pow(0.28, dt) + (verticalNet / mass) * dt * 2.2;
    vy = Math.max(-9, Math.min(9, vy));
    // Gentle altitude cap at 26m so plane stays framed inside town sky
    if (altitude > 24 && vy > 0) vy *= 0.4;
    altitude = Math.max(0, Math.min(26, altitude + vy * dt));
    if (altitude === 0) vy = 0;
  }

  let phase: FlightPhase = 'parked';
  if (altitude > 0.15) phase = 'airborne';
  else if (speed > 0.6) phase = 'takeoff-roll';

  return {
    ...prev,
    throttle,
    speed,
    altitude,
    vy,
    pitch,
    thrust: Math.round(thrust),
    drag: Math.round(drag),
    lift: Math.round(lift),
    weight,
    phase,
  };
}

export function stepMissionCountdown(
  remainingSec: number,
  dt: number
): { nextRemaining: number; expired: boolean } {
  const next = remainingSec - dt;
  if (next <= 0) {
    return { nextRemaining: 0, expired: true };
  }
  return { nextRemaining: next, expired: false };
}
