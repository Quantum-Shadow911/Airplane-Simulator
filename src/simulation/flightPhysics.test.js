import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateLandingScore,
  createFlightState,
  KNOTS_TO_METERS_PER_SECOND,
  normalizeHeading,
  stepFlight,
} from "./flightPhysics.js";

const cessna = {
  maxSpeed: 140,
  acceleration: 84,
  stallSpeed: 42,
  takeoffSpeed: 58,
  engines: 1,
};

test("heading normalization handles negative and multi-turn angles", () => {
  assert.equal(normalizeHeading(-Math.PI / 2), Math.PI * 1.5);
  assert.equal(normalizeHeading(Math.PI * 5), Math.PI);
});

test("flight state advances with consistent knot-to-meter movement", () => {
  const state = createFlightState();
  state.phase = "airborne";
  state.y = 100;
  state.speed = 100;
  state.pitch = 0;
  stepFlight(state, { throttleUp: false, throttleDown: false, pitch: 0, roll: 0, rudder: 0 }, cessna, 0.05);
  assert.ok(state.z < 28);
  assert.ok(Math.abs((28 - state.z) - 100 * KNOTS_TO_METERS_PER_SECOND * 0.05) < 0.1);
});

test("throttle moves the aircraft along the runway before takeoff", () => {
  const state = createFlightState();
  const startZ = state.z;
  for (let frame = 0; frame < 60 * 5; frame += 1) {
    stepFlight(state, { throttleUp: true, pitch: 0, roll: 0, rudder: 0 }, cessna, 1 / 60);
  }
  assert.equal(state.phase, "ground");
  assert.ok(state.speed > 0);
  assert.ok(state.z < startZ);
});

test("throttle target slider smoothly changes engine power", () => {
  const state = createFlightState();
  stepFlight(state, { throttleTarget: 0.8 }, cessna, 0.05);
  assert.ok(state.throttle > 0 && state.throttle < 0.8);
  for (let frame = 0; frame < 20; frame += 1) stepFlight(state, { throttleTarget: 0.8 }, cessna, 0.05);
  assert.ok(Math.abs(state.throttle - 0.8) < 0.01);
});

test("takeoff requires airspeed and positive pitch; pitch controls lift", () => {
  const state = createFlightState();
  for (let frame = 0; frame < 60 * 20; frame += 1) {
    stepFlight(state, {
      throttleUp: true,
      throttleDown: false,
      pitch: 1,
      roll: 0,
      rudder: 0,
    }, cessna, 1 / 60);
  }
  assert.equal(state.phase, "airborne");
  assert.ok(state.speed >= cessna.takeoffSpeed);
  assert.ok(state.y > 3.2);
});

test("landing score uses the touchdown speed and rewards a stable approach", () => {
  const smooth = calculateLandingScore({
    speed: 50,
    targetSpeed: 50,
    verticalSpeed: -1,
    pitch: 0.02,
    roll: 0.01,
    headingError: 0.01,
    lateralOffset: 1,
  });
  const rough = calculateLandingScore({
    speed: 100,
    targetSpeed: 50,
    verticalSpeed: -10,
    pitch: 0.4,
    roll: 0.3,
    headingError: 1,
    lateralOffset: 20,
  });
  assert.ok(smooth.score > rough.score);
  assert.equal(smooth.quality, "perfect");
});

test("landing is only accepted on the runway with the gear down", () => {
  const state = createFlightState();
  Object.assign(state, {
    phase: "airborne",
    y: 3.21,
    z: -100,
    speed: 55,
    verticalSpeed: -1,
    throttle: 0,
  });
  stepFlight(state, { throttleUp: false, throttleDown: false, pitch: 0, roll: 0, rudder: 0 }, cessna, 0.05);
  assert.equal(state.phase, "ground");
  assert.equal(state.landings, 1);
  assert.equal(state.speed > 0, true);

  const gearUp = createFlightState();
  Object.assign(gearUp, { phase: "airborne", y: 3.21, z: -100, speed: 55, verticalSpeed: -1, gearDown: false });
  stepFlight(gearUp, { throttleUp: false, throttleDown: false, pitch: 0, roll: 0, rudder: 0 }, cessna, 0.05);
  assert.equal(gearUp.crashed, true);
});

test("pause does not mutate flight state", () => {
  const state = createFlightState();
  const before = { ...state };
  stepFlight(state, { paused: true, throttleUp: true }, cessna, 0.05);
  assert.deepEqual(state, before);
});
