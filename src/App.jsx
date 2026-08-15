import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sky } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const planeCatalog = [
  { id: "A320", name: "Airbus A320-200", type: "Narrow-body", length: 37.6, wingspan: 35.8, maxSpeed: 260, acceleration: 120, climbRate: 1.55, turnRate: 1.8, color: "#f5f7fb", accent: "#dc2626", engines: 2 },
  { id: "B737", name: "Boeing 737-800", type: "Short-haul", length: 39.5, wingspan: 34.3, maxSpeed: 270, acceleration: 128, climbRate: 1.6, turnRate: 1.85, color: "#edf2ff", accent: "#0057b8", engines: 2 },
  { id: "A350", name: "Airbus A350-900", type: "Long-haul", length: 66.8, wingspan: 64.8, maxSpeed: 330, acceleration: 140, climbRate: 1.7, turnRate: 1.7, color: "#f7fbff", accent: "#1d4ed8", engines: 2 },
  { id: "B787", name: "Boeing 787 Dreamliner", type: "Wide-body", length: 63.0, wingspan: 60.1, maxSpeed: 320, acceleration: 138, climbRate: 1.68, turnRate: 1.72, color: "#eff7ff", accent: "#0f172a", engines: 2 },
  { id: "A380", name: "Airbus A380-800", type: "Superjumbo", length: 72.7, wingspan: 79.8, maxSpeed: 350, acceleration: 148, climbRate: 1.74, turnRate: 1.5, color: "#f3f7ff", accent: "#f59e0b", engines: 4 },
  { id: "A220", name: "Airbus A220-300", type: "Regional jet", length: 38.7, wingspan: 35.1, maxSpeed: 255, acceleration: 118, climbRate: 1.52, turnRate: 1.8, color: "#f8fafc", accent: "#0ea5e9", engines: 2 },
  { id: "CRJ700", name: "Bombardier CRJ700", type: "Regional", length: 30.1, wingspan: 23.2, maxSpeed: 235, acceleration: 110, climbRate: 1.45, turnRate: 1.9, color: "#f7f3ff", accent: "#7c3aed", engines: 2 },
  { id: "C172", name: "Cessna 172 Skyhawk", type: "Light aircraft", length: 8.3, wingspan: 11.0, maxSpeed: 140, acceleration: 84, climbRate: 1.8, turnRate: 2.2, color: "#ffffff", accent: "#16a34a", engines: 1 },
  { id: "P51", name: "P-51 Mustang", type: "Fighter", length: 9.8, wingspan: 11.3, maxSpeed: 185, acceleration: 92, climbRate: 2.0, turnRate: 2.4, color: "#f3f4f6", accent: "#111827", engines: 1 },
  { id: "F16", name: "F-16 Fighting Falcon", type: "Jet fighter", length: 15.1, wingspan: 9.4, maxSpeed: 215, acceleration: 100, climbRate: 2.1, turnRate: 2.7, color: "#e2e8f0", accent: "#dc2626", engines: 1 },
  { id: "MD11", name: "MD-11", type: "Freighter", length: 61.2, wingspan: 51.8, maxSpeed: 280, acceleration: 126, climbRate: 1.52, turnRate: 1.6, color: "#fff7ed", accent: "#f97316", engines: 3 },
  { id: "E190", name: "Embraer E190", type: "Regional jet", length: 36.2, wingspan: 28.7, maxSpeed: 250, acceleration: 118, climbRate: 1.55, turnRate: 1.82, color: "#f8fafc", accent: "#2563eb", engines: 2 }
];

const airlines = [
  "American Airlines", "Delta Air Lines", "United Airlines", "Southwest Airlines", "JetBlue Airways", "Alaska Airlines", "Air Canada",
  "WestJet", "Lufthansa", "Air France", "KLM Royal Dutch Airlines", "Iberia", "British Airways", "Virgin Atlantic", "Emirates",
  "Qatar Airways", "Etihad Airways", "Turkish Airlines", "Singapore Airlines", "Cathay Pacific", "ANA All Nippon Airways",
  "Japan Airlines", "Qantas", "Air New Zealand", "Korean Air", "Asiana Airlines", "Hawaiian Airlines", "Frontier Airlines",
  "Ryanair", "easyJet", "Aer Lingus", "SAS Scandinavian", "TAP Air Portugal", "Avianca", "LATAM Airlines", "Air India",
  "Garuda Indonesia", "Thai Airways", "Malaysia Airlines", "Swiss International", "Aegean Airlines", "American Eagle", "Air Europa"
];

function getAirlineColor(name) {
  const palette = {
    "American Airlines": "#f7b500",
    "Delta Air Lines": "#d71920",
    "United Airlines": "#0d4edb",
    "Southwest Airlines": "#f4aa00",
    "JetBlue Airways": "#0f6bff",
    "Alaska Airlines": "#0080c6",
    "Air Canada": "#ff5a36",
    "WestJet": "#f48024",
    "Lufthansa": "#d61b26",
    "Air France": "#0055a4",
    "KLM Royal Dutch Airlines": "#ff6600",
    "Iberia": "#0d5db2",
    "British Airways": "#003087",
    "Virgin Atlantic": "#e6186c",
    "Emirates": "#d71920",
    "Qatar Airways": "#5d0b7a",
    "Etihad Airways": "#f9bf2d",
    "Turkish Airlines": "#e30c0c",
    "Singapore Airlines": "#f8bf00",
    "Cathay Pacific": "#d71e4f",
    "ANA All Nippon Airways": "#193b73",
    "Japan Airlines": "#1d4ed8",
    "Qantas": "#d71e4f",
    "Air New Zealand": "#005f9d",
    "Korean Air": "#d71920",
    "Asiana Airlines": "#f7c948",
    "Hawaiian Airlines": "#0086d8",
    "Frontier Airlines": "#ff7a1a",
    "Ryanair": "#f6cd2d",
    "easyJet": "#ff6a00",
    "Aer Lingus": "#00a6d6",
    "SAS Scandinavian": "#d7263d",
    "TAP Air Portugal": "#0f61bf",
    "Avianca": "#1e3a8a",
    "LATAM Airlines": "#d62828",
    "Air India": "#0055a7",
    "Garuda Indonesia": "#ef5a22",
    "Thai Airways": "#f7b500",
    "Malaysia Airlines": "#ef4444",
    "Swiss International": "#d81e5b",
    "Aegean Airlines": "#0b4db4",
    "American Eagle": "#f7b500",
    "Air Europa": "#ff6b35"
  };

  return palette[name] || "#ffffff";
}

function RealisticPlane({ plane, airlineColor }) {
  const scale = 0.72;
  const bodyLength = plane.length * scale;
  const wingSpan = plane.wingspan * scale;

  return (
    <group scale={1.15}>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]}>
        <capsuleGeometry args={[0.72, bodyLength, 10, 16]} />
        <meshStandardMaterial color={plane.color} metalness={0.7} roughness={0.22} />
      </mesh>

      <mesh position={[0, 0.38, -bodyLength * 0.68]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.54, bodyLength * 0.28, 20]} />
        <meshStandardMaterial color={plane.color} metalness={0.6} roughness={0.28} />
      </mesh>

      <mesh position={[0, 0.3, bodyLength * 0.34]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.42, bodyLength * 0.2, 20]} />
        <meshStandardMaterial color={plane.color} metalness={0.6} roughness={0.28} />
      </mesh>

      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[wingSpan, 0.12, 4.8]} />
        <meshStandardMaterial color={airlineColor} metalness={0.8} roughness={0.18} />
      </mesh>

      <mesh position={[0, 0.3, -1.8]}>
        <boxGeometry args={[wingSpan * 0.54, 0.1, 2.1]} />
        <meshStandardMaterial color={airlineColor} metalness={0.8} roughness={0.18} />
      </mesh>

      <mesh position={[0, 1.1, -2.8]}>
        <boxGeometry args={[0.34, 1.6, 1.2]} />
        <meshStandardMaterial color={plane.accent} metalness={0.35} roughness={0.3} />
      </mesh>

      {[[-1.45, -0.1, 0.8], [1.45, -0.1, 0.8], [-1.45, -0.1, -1.5], [1.45, -0.1, -1.5]].map(([x, y, z], index) => (
        <mesh key={`gear-${index}`} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 1.2, 16]} />
          <meshStandardMaterial color="#2a2a2a" metalness={0.9} roughness={0.3} />
        </mesh>
      ))}

      {/* Cabin windows */}
      {[...Array(8)].map((_, i) => (
        <mesh key={`window-${i}`} position={[0.45, 0.28, -bodyLength * 0.2 + i * 2.2]}>
          <boxGeometry args={[0.3, 0.38, 0.08]} />
          <meshStandardMaterial color="#1a3a52" emissive="#0d5a9c" emissiveIntensity={0.6} transparent opacity={0.9} />
        </mesh>
      ))}

      <mesh position={[0, 0.2, 1.4]}>
        <boxGeometry args={[1.2, 0.6, 0.9]} />
        <meshStandardMaterial color="#dfeaf7" transparent opacity={0.82} />
      </mesh>
    </group>
  );
}

function buildCityBlocks() {
  const blocks = [];
  for (let i = 0; i < 85; i += 1) {
    const width = 5 + Math.random() * 9;
    const height = 12 + Math.random() * 52;
    const depth = 5 + Math.random() * 10;
    const x = -150 + Math.random() * 300;
    const z = -220 - Math.random() * 500;
    const y = height / 2;
    blocks.push({ x, y, z, width, height, depth });
  }
  return blocks;
}

function AirportScene() {
  const skyline = useMemo(() => buildCityBlocks(), []);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -18, -200]}>
        <planeGeometry args={[620, 860]} />
        <meshStandardMaterial color="#1a4d6d" metalness={0.6} roughness={0.4} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -10, -200]}>
        <planeGeometry args={[620, 760]} />
        <meshStandardMaterial color="#2a6fa3" metalness={0.5} roughness={0.45} />
      </mesh>

      <mesh position={[0, -2.5, -205]}>
        <boxGeometry args={[220, 3, 760]} />
        <meshStandardMaterial color="#6b7c59" roughness={0.8} metalness={0.1} />
      </mesh>

      {/* Main runway - realistic asphalt */}
      <mesh position={[0, 0.25, -98]}>
        <boxGeometry args={[60, 0.4, 320]} />
        <meshStandardMaterial color="#0a0e14" roughness={0.85} metalness={0.15} />
      </mesh>

      {/* Runway center markings - dashed lines */}
      {[...Array(20)].map((_, i) => (
        <mesh key={`mark-${i}`} position={[0, 0.36, -98 + (i - 10) * 32]}>
          <boxGeometry args={[22, 0.05, 16]} />
          <meshStandardMaterial color="#f8fafc" emissive="#ffffff" emissiveIntensity={0.2} />
        </mesh>
      ))}

      {/* Secondary runway */}
      <mesh position={[0, 0.25, -300]}>
        <boxGeometry args={[48, 0.4, 200]} />
        <meshStandardMaterial color="#0f1319" roughness={0.85} metalness={0.15} />
      </mesh>

      {/* Secondary runway markings */}
      {[...Array(14)].map((_, i) => (
        <mesh key={`mark2-${i}`} position={[0, 0.36, -300 + (i - 7) * 30]}>
          <boxGeometry args={[18, 0.05, 14]} />
          <meshStandardMaterial color="#f0f4f8" emissive="#ffffff" emissiveIntensity={0.2} />
        </mesh>
      ))}

      {/* Control Tower - modern design */}
      <mesh position={[0, 6, -215]}>
        <boxGeometry args={[120, 1.2, 2]} />
        <meshStandardMaterial color="#c41e3a" metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Tower top - white section */}
      <mesh position={[0, 7.2, -215]}>
        <boxGeometry args={[8, 0.6, 1.2]} />
        <meshStandardMaterial color="#f5f7fa" metalness={0.8} roughness={0.15} />
      </mesh>

      {/* Runway approach lights */}
      {[...Array(12)].map((_, i) => {
        const x = -26 + i * 5;
        return (
          <mesh key={`light-${i}`} position={[x, 0.6, -120]}>
            <cylinderGeometry args={[0.25, 0.25, 0.15, 8]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffff99" emissiveIntensity={0.8} />
          </mesh>
        );
      })}

      {/* Runway edge lights */}
      {[...Array(16)].map((_, i) => {
        return (
          <mesh key={`edge-l-${i}`} position={[-32, 0.5, -120 + i * 20]}>
            <cylinderGeometry args={[0.18, 0.18, 0.12, 8]} />
            <meshStandardMaterial color="#22ff22" emissive="#00dd00" emissiveIntensity={0.9} />
          </mesh>
        );
      })}

      {[...Array(16)].map((_, i) => {
        return (
          <mesh key={`edge-r-${i}`} position={[32, 0.5, -120 + i * 20]}>
            <cylinderGeometry args={[0.18, 0.18, 0.12, 8]} />
            <meshStandardMaterial color="#22ff22" emissive="#00dd00" emissiveIntensity={0.9} />
          </mesh>
        );
      })}

      {/* Terminal buildings - modern glass & steel */}
      <mesh position={[0, 16, -255]}>
        <boxGeometry args={[10, 28, 1.6]} />
        <meshStandardMaterial color="#c8d3e3" metalness={0.85} roughness={0.18} />
      </mesh>

      {/* Terminal windows */}
      {[...Array(12)].map((_, i) => (
        <mesh key={`terminal-win-${i}`} position={[0, 10 + i * 2.2, -255.3]}>
          <boxGeometry args={[8, 1.8, 0.1]} />
          <meshStandardMaterial color="#1a4a7a" transparent opacity={0.7} metalness={0.9} roughness={0.05} />
        </mesh>
      ))}

      <mesh position={[-18, 13, -270]}>
        <boxGeometry args={[14, 26, 1.4]} />
        <meshStandardMaterial color="#c8d3e3" metalness={0.85} roughness={0.18} />
      </mesh>

      {/* Terminal 2 windows */}
      {[...Array(10)].map((_, i) => (
        <mesh key={`terminal2-win-${i}`} position={[-18, 9 + i * 2.4, -270.3]}>
          <boxGeometry args={[12, 2, 0.1]} />
          <meshStandardMaterial color="#1a4a7a" transparent opacity={0.7} metalness={0.9} roughness={0.05} />
        </mesh>
      ))}

      <mesh position={[18, 14, -270]}>
        <boxGeometry args={[14, 28, 1.4]} />
        <meshStandardMaterial color="#c8d3e3" metalness={0.85} roughness={0.18} />
      </mesh>

      {/* Terminal 3 windows */}
      {[...Array(10)].map((_, i) => (
        <mesh key={`terminal3-win-${i}`} position={[18, 10 + i * 2.4, -270.3]}>
          <boxGeometry args={[12, 2, 0.1]} />
          <meshStandardMaterial color="#1a4a7a" transparent opacity={0.7} metalness={0.9} roughness={0.05} />
        </mesh>
      ))}

      {/* Tower beacon light */}
      <mesh position={[0, 18, -360]}>
        <cylinderGeometry args={[1.8, 1.8, 0.8, 12]} />
        <meshStandardMaterial color="#ffcc00" emissive="#ffaa00" emissiveIntensity={0.6} />
      </mesh>

      {/* City skyline - more realistic materials */}
      {skyline.map((block, idx) => (
        <mesh key={`skyline-${idx}`} position={[block.x, block.y, block.z]}>
          <boxGeometry args={[block.width, block.height, block.depth]} />
          <meshStandardMaterial 
            color={idx % 3 === 0 ? "#8b9aaa" : idx % 3 === 1 ? "#a6b5c5" : "#7a8a9a"} 
            metalness={0.4} 
            roughness={0.65} 
          />
        </mesh>
      ))}
    </>
  );
}

function PreviewPlane({ plane, airline }) {
  const groupRef = useRef();

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.position.set(0, 17 + Math.sin(t * 2.2) * 1.6, 16);
    groupRef.current.rotation.set(0.18, t * 0.9, -0.25);
  });

  return (
    <group ref={groupRef}>
      <RealisticPlane plane={plane} airlineColor={getAirlineColor(airline)} />
    </group>
  );
}

function FlightScene({ plane, airline, onCrash, resetToken, onStateUpdate }) {
  const planeRef = useRef();
  const keys = useRef({});
  const cityBlocks = useMemo(() => buildCityBlocks(), []);
  const { camera } = useThree();

  const stateRef = useRef({
    x: 0,
    y: 3.2,
    z: 28,
    speed: 0,
    yaw: 0,
    pitch: 0.2,
    roll: 0,
    crashed: false,
    phase: "ground",
    score: 0,
    landings: 0,
    smoothLanding: false,
    landingQuality: "none",
    fuel: 100,
    engineHealth: 100,
    stalWarning: false
  });

  useEffect(() => {
    const onKeyDown = (event) => {
      const key = event.key.toLowerCase();
      keys.current[key] = true;
      if (event.key === "ArrowUp") keys.current.arrowup = true;
      if (event.key === "ArrowDown") keys.current.arrowdown = true;
      if (event.key === "ArrowLeft") keys.current.arrowleft = true;
      if (event.key === "ArrowRight") keys.current.arrowright = true;
    };

    const onKeyUp = (event) => {
      const key = event.key.toLowerCase();
      keys.current[key] = false;
      if (event.key === "ArrowUp") keys.current.arrowup = false;
      if (event.key === "ArrowDown") keys.current.arrowdown = false;
      if (event.key === "ArrowLeft") keys.current.arrowleft = false;
      if (event.key === "ArrowRight") keys.current.arrowright = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    stateRef.current = {
      x: 0,
      y: 3.2,
      z: 28,
      speed: 0,
      yaw: 0,
      pitch: 0.2,
      roll: 0,
      crashed: false,
      phase: "ground",
      score: 0,
      landings: 0,
      smoothLanding: false,
      landingQuality: "none",
      fuel: 100,
      engineHealth: 100,
      stalWarning: false
    };
  }, [plane.id, resetToken]);

  useFrame((_, delta) => {
    if (!planeRef.current || stateRef.current.crashed) return;

    const s = stateRef.current;
    const input = keys.current;

    const throttleInput = (input.w || input.arrowup ? 1 : 0) - (input.s || input.arrowdown ? 1 : 0);
    const yawInput = (input.d || input.arrowright ? 1 : 0) - (input.a || input.arrowleft ? 1 : 0);
    const climbInput = (input.r ? 1 : 0) - (input.f ? 1 : 0);
    const landingInput = input.l ? 1 : 0;

    // Fuel consumption
    s.fuel = Math.max(0, s.fuel - (s.speed * 0.008 * delta));
    if (s.fuel <= 0) {
      s.speed *= 0.92; // Glide descent with no fuel
    }

    if (landingInput && s.phase !== "ground") {
      s.phase = "landing";
    }

    if (s.phase === "ground") {
      s.speed = clamp(s.speed + throttleInput * plane.acceleration * delta * 0.12, 0, plane.maxSpeed);
      s.y = 3.2;
      s.pitch = clamp(s.pitch + climbInput * plane.climbRate * delta * 0.8, -0.6, 0.8);

      if (s.speed > 105 && s.pitch > 0.12) {
        s.phase = "takeoff";
        s.fuel = 100;
        s.engineHealth = 100;
      }
    } else {
      s.speed = clamp(s.speed + throttleInput * plane.acceleration * delta * 0.18, 40, plane.maxSpeed);
      s.pitch += climbInput * plane.climbRate * delta * 0.9;
      s.pitch = clamp(s.pitch, -1.25, 1.25);

      // Stall detection - too slow or too steep angle
      const minSpeed = s.phase === "landing" ? 25 : 55;
      s.stalWarning = s.speed < minSpeed || (s.pitch > 0.85 && s.speed < 120);
      
      if (s.stalWarning) {
        s.speed *= 0.98; // Lose speed during stall
      }
    }

    s.yaw += yawInput * plane.turnRate * delta * 0.9;
    s.roll = THREE.MathUtils.lerp(s.roll, yawInput * 1.1, 0.14);

    const forwardX = Math.sin(s.yaw);
    const forwardZ = Math.cos(s.yaw);

    s.x += forwardX * s.speed * delta * 0.16;
    s.z -= forwardZ * s.speed * delta * 0.16;

    if (s.phase === "takeoff") {
      s.y += 18 * delta;
      if (s.y > 12) s.phase = "airborne";
    } else if (s.phase === "airborne") {
      const lift = Math.max(0, Math.sin(s.pitch) * (s.speed * 0.22 + 12));
      s.y += lift * delta - 7.2 * delta;
      if (landingInput) s.phase = "landing";
    } else if (s.phase === "landing") {
      s.y -= 12 * delta;
      s.speed = clamp(s.speed - 30 * delta, 0, plane.maxSpeed);
      s.pitch = clamp(s.pitch, -0.5, 0.3); // Flatten out for landing
      
      // Improved landing zone detection
      const onMainRunway = Math.abs(s.x) < 32 && s.z > -180 && s.z < 50;
      const onSecondaryRunway = Math.abs(s.x) < 26 && s.z > -350 && s.z < -220;
      const landingZoneOK = onMainRunway || onSecondaryRunway;
      
      if (s.y <= 3.2 && landingZoneOK && s.speed < 12) {
        s.y = 3.2;
        s.speed = 0;
        s.phase = "ground";
        
        // Score landing based on quality
        const speedQuality = Math.max(0, 100 - Math.abs(s.speed) * 10);
        const smoothness = Math.max(0, 100 - Math.abs(s.pitch) * 50);
        const landingScore = (speedQuality + smoothness) / 2;
        
        s.score += Math.round(landingScore * 50);
        s.landings += 1;
        
        if (landingScore > 85) {
          s.landingQuality = "perfect";
        } else if (landingScore > 70) {
          s.landingQuality = "good";
        } else if (landingScore > 50) {
          s.landingQuality = "fair";
        } else {
          s.landingQuality = "rough";
        }
      }
    }

    if (s.phase === "ground") {
      s.y = 3.2;
      s.pitch = Math.max(s.pitch - 0.02, 0);
    }

    // Send state to parent for HUD display
    if (onStateUpdate) {
      onStateUpdate(stateRef.current);
    }

    let hitBuilding = false;
    for (const block of cityBlocks) {
      const dx = Math.abs(s.x - block.x);
      const dz = Math.abs(s.z - block.z);
      const dy = Math.abs(s.y - block.y);
      if (dx < block.width / 2 + 4 && dz < block.depth / 2 + 4 && dy < block.height / 2 + 4) {
        hitBuilding = true;
        break;
      }
    }

    if (hitBuilding || s.y <= 2 || s.z < -730) {
      s.crashed = true;
      onCrash();
      return;
    }

    planeRef.current.position.set(s.x, s.y, s.z);
    planeRef.current.rotation.set(s.pitch, s.yaw, s.roll);

    const chase = new THREE.Vector3(s.x - Math.sin(s.yaw) * 18, s.y + 8, s.z + 24);
    camera.position.lerp(chase, 0.08);
    camera.lookAt(s.x, s.y + 2, s.z - 20);
  });

  return (
    <group ref={planeRef} position={[0, 3.2, 28]}>
      <RealisticPlane plane={plane} airlineColor={getAirlineColor(airline)} />
    </group>
  );
}

function FlightInstruments({ flightState, plane }) {
  const speedKnots = Math.round(flightState.speed);
  const altitudeFt = Math.round(flightState.y * 10.7639); // meters to feet
  const headingDeg = Math.round((flightState.yaw * 180) / Math.PI) % 360;
  const speedWarning = speedKnots > plane.maxSpeed * 0.95;
  const fuelPercent = Math.round(flightState.fuel);
  const lowFuel = flightState.fuel < 20;
  
  return (
    <div style={{ position: "absolute", top: 20, left: 20, background: "rgba(10,18,26,0.72)", border: "1px solid rgba(255,255,255,0.18)", borderRadius: 18, color: "#fff", padding: "18px 20px", width: 380, boxShadow: "0 20px 40px rgba(0,0,0,0.22)", fontFamily: "monospace" }}>
      <div style={{ fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: "#a7d8ff", marginBottom: 12 }}>Flight instrument panel</div>
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>{plane.name}</div>
      <div style={{ fontSize: 14, color: "#dbe9ff", marginBottom: 16, opacity: 0.9 }}>{plane.type}</div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 14, marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 9, letterSpacing: "0.12em", opacity: 0.6, textTransform: "uppercase", marginBottom: 4 }}>Airspeed</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: speedWarning ? "#ff6b6b" : "#fff" }}>{speedKnots.toString().padStart(3, '0')} knots</div>
        </div>
        <div>
          <div style={{ fontSize: 9, letterSpacing: "0.12em", opacity: 0.6, textTransform: "uppercase", marginBottom: 4 }}>Altitude</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{altitudeFt.toString().padStart(5, '0')} ft</div>
        </div>
        <div>
          <div style={{ fontSize: 9, letterSpacing: "0.12em", opacity: 0.6, textTransform: "uppercase", marginBottom: 4 }}>Heading</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{headingDeg.toString().padStart(3, '0')}°</div>
        </div>
        <div>
          <div style={{ fontSize: 9, letterSpacing: "0.12em", opacity: 0.6, textTransform: "uppercase", marginBottom: 4 }}>Fuel</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: lowFuel ? "#ff9a6b" : "#fff" }}>{fuelPercent.toString().padStart(3, '0')}%</div>
        </div>
      </div>

      <div style={{ height: "1px", background: "rgba(255,255,255,0.1)", marginBottom: 10 }} />
      
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        <div>
          <div style={{ fontSize: 9, letterSpacing: "0.12em", opacity: 0.6, textTransform: "uppercase" }}>Phase</div>
          <div style={{ fontSize: 14, fontWeight: 700, textTransform: "capitalize" }}>{flightState.phase}</div>
        </div>
        <div>
          <div style={{ fontSize: 9, letterSpacing: "0.12em", opacity: 0.6, textTransform: "uppercase" }}>Score</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#4ade80" }}>{flightState.score.toString().padStart(5, '0')}</div>
        </div>
        <div>
          <div style={{ fontSize: 9, letterSpacing: "0.12em", opacity: 0.6, textTransform: "uppercase" }}>Landings</div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{flightState.landings}</div>
        </div>
      </div>

      {flightState.stalWarning && (
        <div style={{ marginTop: 10, padding: 8, background: "rgba(255, 107, 107, 0.15)", borderLeft: "3px solid #ff6b6b", fontSize: 12, color: "#ff9a9a" }}>
          ⚠️ STALL WARNING
        </div>
      )}

      {lowFuel && (
        <div style={{ marginTop: 10, padding: 8, background: "rgba(255, 154, 107, 0.15)", borderLeft: "3px solid #ff9a6b", fontSize: 12, color: "#ffb88a" }}>
          ⚠️ LOW FUEL
        </div>
      )}
    </div>
  );
}

function AppHUD({ plane, airline, started, setStarted, crashed, onRestart, flightState }) {
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 20 }}>
      {started && flightState ? <FlightInstruments flightState={flightState} plane={plane} /> : 
      <div style={{ position: "absolute", top: 20, left: 20, background: "rgba(10,18,26,0.72)", border: "1px solid rgba(255,255,255,0.18)", borderRadius: 18, color: "#fff", padding: "18px 20px", width: 340, boxShadow: "0 20px 40px rgba(0,0,0,0.22)" }}>
        <div style={{ fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: "#a7d8ff", marginBottom: 7 }}>Flight deck</div>
        <div style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>{plane.name}</div>
        <div style={{ fontSize: 15, color: "#dbe9ff", marginBottom: 16 }}>{airline}</div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
          <div>
            <div style={{ fontSize: 10, letterSpacing: "0.12em", opacity: 0.7, textTransform: "uppercase" }}>Type</div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{plane.type}</div>
          </div>
          <div>
            <div style={{ fontSize: 10, letterSpacing: "0.12em", opacity: 0.7, textTransform: "uppercase" }}>Status</div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{crashed ? "Down" : started ? "Airborne" : "Ready"}</div>
          </div>
          <div>
            <div style={{ fontSize: 10, letterSpacing: "0.12em", opacity: 0.7, textTransform: "uppercase" }}>Engines</div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{plane.engines}</div>
          </div>
        </div>
      </div>
      }

      {started && !crashed ? (
        <div style={{ position: "absolute", right: 20, bottom: 18, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8, pointerEvents: "auto" }}>
          <div style={{ background: "rgba(8,12,20,0.58)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, padding: "12px 14px", color: "#dfeafe", fontSize: 12, lineHeight: 1.7, fontFamily: "monospace" }}>
            <div><strong>FLIGHT CONTROLS:</strong></div>
            <div>W / ↑ Throttle Up</div>
            <div>S / ↓ Throttle Down</div>
            <div>R Climb • F Descend</div>
            <div>A / ← Turn Left</div>
            <div>D / → Turn Right</div>
            <div><strong style={{ color: "#4ade80" }}>L Land</strong></div>
          </div>
          <button onClick={() => { setStarted(false); }} style={{ border: "none", borderRadius: 999, padding: "12px 18px", fontSize: 15, fontWeight: 700, background: "#fff", color: "#0b1323", cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.3)", pointerEvents: "auto" }}>Return to Menu</button>
        </div>
      ) : null}

      {crashed && flightState ? (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(8,12,18,0.52)", pointerEvents: "auto" }}>
          <div style={{ width: 480, background: "rgba(14,22,32,0.94)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 24, padding: 30, color: "#fff", textAlign: "center", boxShadow: "0 24px 60px rgba(0,0,0,0.42)" }}>
            <div style={{ fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase", color: "#ff9a9a", marginBottom: 10 }}>Flight activity</div>
            <h2 style={{ margin: 0, fontSize: 38 }}>Crash detected</h2>
            <p style={{ margin: "14px 0 22px", color: "#d9e6f8", lineHeight: 1.6 }}>The aircraft struck terrain or a structure. Review your flight data below.</p>
            
            <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: 12, padding: 16, marginBottom: 20 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
                <div>
                  <div style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.7, marginBottom: 4 }}>Total Score</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: "#4ade80" }}>{flightState.score}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.7, marginBottom: 4 }}>Landings</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: "#60a5fa" }}>{flightState.landings}</div>
                </div>
              </div>
            </div>
            
            <button onClick={onRestart} style={{ border: "none", borderRadius: 999, background: "linear-gradient(135deg, #f97316, #ef4444)", color: "#fff", fontWeight: 800, padding: "14px 26px", fontSize: 17, cursor: "pointer", pointerEvents: "auto" }}>Restart flight</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function App() {
  const [started, setStarted] = useState(false);
  const [crashed, setCrashed] = useState(false);
  const [selectedPlaneId, setSelectedPlaneId] = useState(planeCatalog[0].id);
  const [selectedAirline, setSelectedAirline] = useState(airlines[0]);
  const [resetToken, setResetToken] = useState(0);
  const [flightState, setFlightState] = useState(null);

  const selectedPlane = planeCatalog.find((plane) => plane.id === selectedPlaneId) || planeCatalog[0];

  const startFlight = () => {
    setCrashed(false);
    setStarted(true);
    setResetToken((token) => token + 1);
  };

  const restartFlight = () => {
    setCrashed(false);
    setStarted(true);
    setResetToken((token) => token + 1);
  };

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#09121f", overflow: "hidden", fontFamily: "Inter, Arial, sans-serif" }}>
      <Canvas camera={{ position: [0, 8, 26], fov: 58 }}>
        <color attach="background" args={["#87ceeb"]} />
        <fog attach="fog" args={["#b0d8f5", 50, 280]} />
        <Sky sunPosition={[100, 45, 80]} inclination={0.5} azimuth={0.35} distance={450000} turbidity={6} rayleigh={2} mieCoefficient={0.004} mieDirectionalG={0.78} />
        <ambientLight intensity={1.3} />
        <directionalLight position={[30, 40, 20]} intensity={2.2} color="#fff8e1" shadow={{ mapSize: [2048, 2048] }} />
        <directionalLight position={[-20, 25, -30]} intensity={0.5} color="#e3d5f5" />
        <AirportScene />
        {started ? (
          <FlightScene 
            key={resetToken} 
            plane={selectedPlane} 
            airline={selectedAirline} 
            onCrash={() => setCrashed(true)} 
            resetToken={resetToken}
            onStateUpdate={setFlightState}
          />
        ) : (
          <PreviewPlane plane={selectedPlane} airline={selectedAirline} />
        )}
      </Canvas>

      <AppHUD 
        plane={selectedPlane} 
        airline={selectedAirline} 
        started={started} 
        setStarted={setStarted} 
        crashed={crashed} 
        onRestart={restartFlight}
        flightState={flightState}
      />

      {!started ? (
        <div style={{ position: "absolute", inset: 0, zIndex: 30, display: "flex", justifyContent: "center", alignItems: "center", background: "linear-gradient(180deg, rgba(7,14,22,0.82) 0%, rgba(8,15,24,0.62) 100%)", padding: 24 }}>
          <div style={{ width: "min(1260px, 100%)", maxHeight: "92vh", overflowY: "auto", background: "rgba(15,23,42,0.85)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 28, padding: 24, boxShadow: "0 30px 80px rgba(0,0,0,0.52)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 18, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase", color: "#9cd3ff", marginBottom: 8 }}>Flight selection</div>
                <h1 style={{ margin: 0, color: "#fff", fontSize: 42 }}>San Francisco Air Ops</h1>
              </div>
              <button onClick={startFlight} style={{ border: "none", borderRadius: 999, background: "linear-gradient(135deg, #4f8cff 0%, #7a5cff 100%)", color: "#fff", padding: "14px 28px", fontSize: 17, fontWeight: 800, cursor: "pointer", boxShadow: "0 18px 30px rgba(86, 118, 255, 0.38)" }}>Start flight</button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.05fr 1.2fr", gap: 24 }}>
              <div style={{ background: "rgba(13,18,29,0.9)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 22, padding: 18 }}>
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.14em", color: "#a7d6ff", marginBottom: 14, textTransform: "uppercase" }}>Aircraft</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                  {planeCatalog.map((plane) => {
                    const isSelected = plane.id === selectedPlaneId;
                    return (
                      <button key={plane.id} onClick={() => setSelectedPlaneId(plane.id)} style={{ textAlign: "left", background: isSelected ? "rgba(79,140,255,0.18)" : "rgba(255,255,255,0.04)", border: isSelected ? "1px solid rgba(120,183,255,0.8)" : "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 12, color: "#fff", cursor: "pointer" }}>
                        <div style={{ fontWeight: 800, fontSize: 15 }}>{plane.name}</div>
                        <div style={{ fontSize: 12, opacity: 0.72 }}>{plane.type}</div>
                        <div style={{ fontSize: 11, marginTop: 8, opacity: 0.84 }}>Max: {plane.maxSpeed} knots</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ background: "rgba(13,18,29,0.9)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 22, padding: 18 }}>
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.14em", color: "#a7d6ff", marginBottom: 14, textTransform: "uppercase" }}>Airline</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {airlines.map((airline) => {
                    const isSelected = airline === selectedAirline;
                    return (
                      <button key={airline} onClick={() => setSelectedAirline(airline)} style={{ borderRadius: 999, padding: "9px 12px", border: isSelected ? "1px solid rgba(255,255,255,0.35)" : "1px solid rgba(255,255,255,0.08)", background: isSelected ? getAirlineColor(airline) : "rgba(255,255,255,0.04)", color: isSelected ? "#06111d" : "#fff", fontWeight: 700, cursor: "pointer" }}>
                        {airline}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div style={{ marginTop: 18, padding: 18, borderRadius: 18, background: "linear-gradient(135deg, rgba(255,255,255,0.05), rgba(148,163,184,0.12))", border: "1px solid rgba(255,255,255,0.08)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 12, letterSpacing: "0.12em", textTransform: "uppercase", color: "#9cc7fb" }}>Selected aircraft</div>
                <div style={{ color: "#fff", fontWeight: 800, fontSize: 24 }}>{selectedPlane.name}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, letterSpacing: "0.12em", textTransform: "uppercase", color: "#9cc7fb" }}>Current airline</div>
                <div style={{ color: "#fff", fontWeight: 800, fontSize: 24 }}>{selectedAirline}</div>
              </div>
              <button onClick={startFlight} style={{ border: "none", borderRadius: 999, padding: "14px 24px", background: "#f8fafc", fontWeight: 800, fontSize: 17, color: "#0f172a", cursor: "pointer" }}>Launch aircraft</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

