export const KNOTS_TO_METERS_PER_SECOND = 0.514444;
export const METERS_TO_FEET = 3.28084;

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function normalizeHeading(radians) {
  const fullTurn = Math.PI * 2;
  return ((radians % fullTurn) + fullTurn) % fullTurn;
}

export function createFlightState() {
  return {
    x: 0,
    y: 3.2,
    z: 28,
    speed: 0,
    heading: 0,
    pitch: 0,
    roll: 0,
    verticalSpeed: 0,
    throttle: 0,
    phase: "ground",
    fuel: 100,
    flightTime: 0,
    score: 0,
    landings: 0,
    landingQuality: "none",
    stallWarning: false,
    gearDown: true,
    flaps: false,
    crashed: false,
  };
}

export function calculateLandingScore({
  speed,
  targetSpeed,
  verticalSpeed,
  pitch,
  roll,
  headingError,
  lateralOffset,
}) {
  const speedScore = clamp(100 - Math.abs(speed - targetSpeed) * 1.5, 0, 100);
  const descentScore = clamp(100 - Math.abs(verticalSpeed) * 15, 0, 100);
  const attitudeScore = clamp(100 - (Math.abs(pitch) + Math.abs(roll)) * 150, 0, 100);
  const alignmentScore = clamp(100 - Math.abs(headingError) * 90 - Math.abs(lateralOffset) * 1.4, 0, 100);
  const score = Math.round((speedScore + descentScore + attitudeScore + alignmentScore) / 4);

  return {
    score,
    quality: score >= 90 ? "perfect" : score >= 75 ? "good" : score >= 55 ? "fair" : "rough",
  };
}

export function stepFlight(state, controls, plane, delta) {
  if (state.crashed || controls.paused) return;

  const dt = clamp(delta, 0, 0.05);
  const throttleRate = Number.isFinite(controls.throttleTarget)
    ? clamp(controls.throttleTarget - state.throttle, -0.8 * dt, 0.8 * dt) / Math.max(dt, 0.001)
    : controls.throttleUp ? 0.55 : controls.throttleDown ? -0.55 : 0;
  state.throttle = clamp(state.throttle + throttleRate * dt, 0, 1);
  state.flightTime += dt;
  state.fuel = Math.max(0, state.fuel - state.throttle * (plane.engines >= 4 ? 0.13 : 0.07) * dt);

  const stallSpeed = plane.stallSpeed ?? plane.maxSpeed * 0.38;
  const takeoffSpeed = plane.takeoffSpeed ?? stallSpeed * 1.35;
  const accelerationMps2 = (plane.acceleration ?? 90) / 30;
  const speedMps = state.speed * KNOTS_TO_METERS_PER_SECOND;

  if (controls.pitch !== 0) state.pitch += controls.pitch * 0.42 * dt;
  else state.pitch *= Math.exp(-0.035 * dt);
  state.pitch = clamp(state.pitch, -0.42, 0.48);
  state.roll += (controls.roll * 0.72 - state.roll) * (1 - Math.exp(-2.8 * dt));
  state.roll = clamp(state.roll, -0.78, 0.78);

  if (state.phase === "ground") {
    const braking = controls.brakes ? 18 : 0;
    const drag = 0.12 + speedMps * 0.004;
    const acceleration = (state.fuel > 0 ? state.throttle * accelerationMps2 : 0) - drag - braking;
    state.speed = clamp(state.speed + acceleration * dt / KNOTS_TO_METERS_PER_SECOND, 0, plane.maxSpeed);
    // Ground speed must move the aircraft too. Previously the throttle and
    // airspeed instruments changed while the plane stayed fixed on the runway.
    const groundSpeedMps = state.speed * KNOTS_TO_METERS_PER_SECOND;
    const steeringAuthority = clamp(groundSpeedMps / 12, 0, 1);
    state.heading = normalizeHeading(state.heading + controls.rudder * 0.22 * steeringAuthority * dt);
    state.x += Math.sin(state.heading) * groundSpeedMps * dt;
    state.z -= Math.cos(state.heading) * groundSpeedMps * dt;
    state.y = 3.2;
    state.verticalSpeed = 0;

    if (state.speed >= takeoffSpeed && state.pitch > 0.06 && state.gearDown) {
      state.phase = "airborne";
      state.verticalSpeed = 2;
    }
  } else {
    const engineAcceleration = state.fuel > 0 ? state.throttle * accelerationMps2 : 0;
    const dragMps2 = 0.7 + speedMps * 0.006 + (controls.brakes ? 3 : 0);
    state.speed = clamp(
      state.speed + (engineAcceleration - dragMps2) * dt / KNOTS_TO_METERS_PER_SECOND,
      0,
      plane.maxSpeed
    );

    const bankTurnRate = speedMps > 1 ? (9.81 * Math.tan(state.roll)) / speedMps : 0;
    state.heading = normalizeHeading(state.heading + (bankTurnRate + controls.rudder * 0.22) * dt);

    const liftRatio = (state.speed / Math.max(stallSpeed, 1)) ** 2
      * clamp(0.78 + state.pitch * 1.55 + (state.flaps ? 0.14 : 0), 0.2, 1.8);
    const verticalAcceleration = (liftRatio - 1) * 3.2 - state.verticalSpeed * 0.34;
    state.verticalSpeed = clamp(state.verticalSpeed + verticalAcceleration * dt, -18, 18);

    const currentSpeedMps = state.speed * KNOTS_TO_METERS_PER_SECOND;
    state.x += Math.sin(state.heading) * currentSpeedMps * dt;
    state.z -= Math.cos(state.heading) * currentSpeedMps * dt;
    state.y += state.verticalSpeed * dt;
    state.stallWarning = state.speed < stallSpeed;

    if (state.y <= 3.2) {
      const onRunway = Math.abs(state.x) <= 27 && state.z >= -258 && state.z <= 62;
      const runwayHeading = Math.min(
        state.heading,
        Math.abs(state.heading - Math.PI),
        Math.PI * 2 - state.heading
      );
      const landingSpeed = state.speed;
      const landingAttitudeOK = Math.abs(state.pitch) <= 0.2 && Math.abs(state.roll) <= 0.2;
      const safeDescent = state.verticalSpeed >= -5.5;

      if (onRunway && state.gearDown && runwayHeading <= 0.2 && landingAttitudeOK && safeDescent
        && landingSpeed >= stallSpeed * 0.75 && landingSpeed <= stallSpeed * 1.5) {
        const result = calculateLandingScore({
          speed: landingSpeed,
          targetSpeed: stallSpeed * 1.15,
          verticalSpeed: state.verticalSpeed,
          pitch: state.pitch,
          roll: state.roll,
          headingError: runwayHeading,
          lateralOffset: state.x,
        });
        state.score += result.score;
        state.landings += 1;
        state.landingQuality = result.quality;
        state.phase = "ground";
        state.y = 3.2;
        state.verticalSpeed = 0;
        state.speed = landingSpeed;
        state.pitch = 0;
        state.roll = 0;
        state.stallWarning = false;
      } else {
        state.crashed = true;
      }
    }
  }
}
