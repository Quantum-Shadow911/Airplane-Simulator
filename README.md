# San Francisco Air Ops

A browser-based 3D arcade flight simulator built with React, Three.js, React Three Fiber, and Vite. Choose an aircraft and airline, take off from a stylized SFO, and fly over a deterministic procedural Bay Area scene.

## Features

- 12 selectable aircraft with aircraft-specific dimensions, engine counts, maximum speeds, acceleration, and takeoff/stall speeds. Light aircraft and the F-16 use different procedural silhouettes; the A380 and MD-11 have distinct engine layouts.
- 43 airline selections that apply airline color schemes to the tail, fuselage accents, wings, and engine nacelles. Airline names are searchable.
- A fixed-step arcade flight model with throttle, drag, lift, gravity, stall warnings, banked turns, rudder, brakes, flaps, retractable landing gear, fuel, and flight time.
- Scoring for safe landings based on touchdown speed, descent rate, attitude, runway alignment, and lateral offset.
- Chase, cockpit, side, and top-down cameras with smoothed transitions.
- A generated San Francisco-inspired environment with downtown towers, Coit Tower, a suspension bridge, island landmarks, water, runway markings, taxiway/apron details, terminal buildings, and a vertical control tower.
- Collision objects share the same deterministic city data as the rendered buildings.
- Responsive flight HUD, aircraft/airline search, crash recovery, restart, and keyboard controls.
- Free Flight, Scenic Tour, and Landing Challenge modes.
- Clear, cloudy, fog, and light-rain weather presets with matching atmosphere and limited handling effects.
- Morning, afternoon, sunset, and night lighting.
- Touch flight controls for phones and tablets.
- Saved game-mode, weather, and time settings in local storage.

The scenery and aircraft are procedural; the skyline and landmarks are stylized rather than geographic replicas. This is an arcade simulator, not a certified or aerodynamically accurate flight model.

## Requirements

- Node.js 18 or newer
- npm
- A modern browser with WebGL enabled

## Install and run

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Build and tests

```bash
npm test
npm run build
npm run preview
```

The test suite covers unit conversions, heading normalization, takeoff, touchdown scoring, landing-gear safety, and pause behavior.

## Controls

| Key | Action |
| --- | --- |
| W / S | Increase / decrease throttle |
| Up / Down | Pitch up / down |
| A / D | Bank left / right |
| Q / E | Rudder left / right |
| G | Toggle landing gear |
| F | Toggle flaps |
| Space | Brakes |
| C | Cycle chase, cockpit, side, and top cameras |
| P | Pause / resume |
| R | Reset the current flight |

Takeoff requires throttle, enough runway speed, and a positive pitch input. Land by aligning with the runway, lowering the gear, managing approach speed and descent, and touching down gently. L does not force a landing.

## Aircraft

Airbus A320-200, Boeing 737-800, Airbus A350-900, Boeing 787 Dreamliner, Airbus A380-800, Airbus A220-300, Bombardier CRJ700, Cessna 172 Skyhawk, P-51 Mustang, F-16 Fighting Falcon, MD-11, and Embraer E190.

## Airlines

The selector retains all 43 airline choices in `src/App.jsx`. Brand-inspired color treatments are original and text-based; the project does not use external logo assets.

## Technology

- React 18
- Three.js 0.156
- React Three Fiber 8
- Vite 5
- Node's built-in test runner

## GitHub Pages deployment

Vite uses a relative asset base (`./`) so the build works from a repository subpath. The Actions workflow runs `npm ci`, the physics tests, and `npm run build`, then deploys `dist` to GitHub Pages.

To deploy:

1. Push to the repository's `main` branch or run the **Deploy to GitHub Pages** workflow manually.
2. In repository settings, enable **Pages** with **GitHub Actions** as the source.
3. Open the Pages URL reported by the deployment workflow.

## Known limitations

- The Bay Area layout is a compact stylized scene, not a navigationally accurate map.
- Sound, AI aircraft, bridge traffic, boats, and fullscreen graphic capture are not yet implemented.
- Aircraft handling is intentionally arcade-oriented; stall and lift are simplified and are not suitable for real-world training.
- WebGL support is required.
