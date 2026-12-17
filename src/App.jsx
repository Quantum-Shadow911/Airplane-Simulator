import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  clamp,
  createFlightState,
  METERS_TO_FEET,
  normalizeHeading,
  stepFlight,
} from "./simulation/flightPhysics";

const planeCatalog = [
  { id: "A320", name: "Airbus A320-200", type: "Narrow-body", length: 37.6, wingspan: 35.8, maxSpeed: 260, acceleration: 120, stallSpeed: 55, takeoffSpeed: 72, color: "#f5f7fb", accent: "#dc2626", engines: 2 },
  { id: "B737", name: "Boeing 737-800", type: "Short-haul", length: 39.5, wingspan: 34.3, maxSpeed: 270, acceleration: 128, stallSpeed: 56, takeoffSpeed: 74, color: "#edf2ff", accent: "#0057b8", engines: 2 },
  { id: "A350", name: "Airbus A350-900", type: "Long-haul", length: 66.8, wingspan: 64.8, maxSpeed: 330, acceleration: 140, stallSpeed: 61, takeoffSpeed: 80, color: "#f7fbff", accent: "#1d4ed8", engines: 2 },
  { id: "B787", name: "Boeing 787 Dreamliner", type: "Wide-body", length: 63.0, wingspan: 60.1, maxSpeed: 320, acceleration: 138, stallSpeed: 60, takeoffSpeed: 78, color: "#eff7ff", accent: "#0f172a", engines: 2 },
  { id: "A380", name: "Airbus A380-800", type: "Superjumbo", length: 72.7, wingspan: 79.8, maxSpeed: 350, acceleration: 148, stallSpeed: 66, takeoffSpeed: 86, color: "#f3f7ff", accent: "#f59e0b", engines: 4 },
  { id: "A220", name: "Airbus A220-300", type: "Regional jet", length: 38.7, wingspan: 35.1, maxSpeed: 255, acceleration: 118, stallSpeed: 53, takeoffSpeed: 70, color: "#f8fafc", accent: "#0ea5e9", engines: 2 },
  { id: "CRJ700", name: "Bombardier CRJ700", type: "Regional", length: 30.1, wingspan: 23.2, maxSpeed: 235, acceleration: 110, stallSpeed: 51, takeoffSpeed: 68, color: "#f7f3ff", accent: "#7c3aed", engines: 2 },
  { id: "C172", name: "Cessna 172 Skyhawk", type: "Light aircraft", length: 8.3, wingspan: 11.0, maxSpeed: 140, acceleration: 84, stallSpeed: 42, takeoffSpeed: 58, color: "#ffffff", accent: "#16a34a", engines: 1 },
  { id: "P51", name: "P-51 Mustang", type: "Fighter", length: 9.8, wingspan: 11.3, maxSpeed: 185, acceleration: 92, stallSpeed: 49, takeoffSpeed: 66, color: "#f3f4f6", accent: "#111827", engines: 1 },
  { id: "F16", name: "F-16 Fighting Falcon", type: "Jet fighter", length: 15.1, wingspan: 9.4, maxSpeed: 215, acceleration: 100, stallSpeed: 52, takeoffSpeed: 70, color: "#e2e8f0", accent: "#dc2626", engines: 1 },
  { id: "MD11", name: "MD-11", type: "Freighter", length: 61.2, wingspan: 51.8, maxSpeed: 280, acceleration: 126, stallSpeed: 58, takeoffSpeed: 76, color: "#fff7ed", accent: "#f97316", engines: 3 },
  { id: "E190", name: "Embraer E190", type: "Regional jet", length: 36.2, wingspan: 28.7, maxSpeed: 250, acceleration: 118, stallSpeed: 52, takeoffSpeed: 69, color: "#f8fafc", accent: "#2563eb", engines: 2 }
];

const airlines = [
  "American Airlines", "Delta Air Lines", "United Airlines", "Southwest Airlines", "JetBlue Airways", "Alaska Airlines", "Air Canada",
  "WestJet", "Lufthansa", "Air France", "KLM Royal Dutch Airlines", "Iberia", "British Airways", "Virgin Atlantic", "Emirates",
  "Qatar Airways", "Etihad Airways", "Turkish Airlines", "Singapore Airlines", "Cathay Pacific", "ANA All Nippon Airways",
  "Japan Airlines", "Qantas", "Air New Zealand", "Korean Air", "Asiana Airlines", "Hawaiian Airlines", "Frontier Airlines",
  "Ryanair", "easyJet", "Aer Lingus", "SAS Scandinavian", "TAP Air Portugal", "Avianca", "LATAM Airlines", "Air India",
  "Garuda Indonesia", "Thai Airways", "Malaysia Airlines", "Swiss International", "Aegean Airlines", "American Eagle", "Air Europa"
];

const gameModes = [
  { id: "free", name: "Free Flight", detail: "Explore the Bay Area without a route." },
  { id: "tour", name: "San Francisco Scenic Tour", detail: "Fly through seven Bay Area landmarks." },
  { id: "challenge", name: "Landing Challenge", detail: "Practice alignment and smooth runway touchdowns." },
];

const scenicTour = [
  { name: "SFO departure", x: 0, z: -20 },
  { name: "San Francisco Bay", x: 30, z: -180 },
  { name: "Downtown skyline", x: -44, z: -324 },
  { name: "Coit Tower", x: -95, z: -390 },
  { name: "Alcatraz", x: -150, z: -480 },
  { name: "Golden Gate Bridge", x: 0, z: -520 },
  { name: "Marin Headlands", x: -180, z: -610 },
  { name: "Return to SFO", x: 0, z: 28 },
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

const RealisticPlane = memo(function RealisticPlane({ plane, airlineColor }) {
  const scale = 0.72;
  const bodyLength = plane.length * scale;
  const wingSpan = plane.wingspan * scale;
  const isLightAircraft = plane.id === "C172" || plane.id === "P51";
  const isFighter = plane.id === "F16";
  const wingShape = useMemo(() => {
    const half = wingSpan / 2;
    const shape = new THREE.Shape();
    const sweep = isFighter ? half * 0.72 : isLightAircraft ? half * 0.08 : half * 0.2;
    shape.moveTo(-half * 0.15, -1.5);
    shape.lineTo(half * 0.15, -1.5);
    shape.lineTo(half, sweep + 1.8);
    shape.lineTo(half * 0.9, sweep + 3.2);
    shape.lineTo(-half * 0.9, sweep + 3.2);
    shape.lineTo(-half, sweep + 1.8);
    shape.closePath();
    return shape;
  }, [isFighter, isLightAircraft, wingSpan]);
  const enginePositions = plane.id === "MD11"
    ? [-wingSpan * 0.28, wingSpan * 0.28]
    : plane.engines === 4
    ? [-wingSpan * 0.34, -wingSpan * 0.19, wingSpan * 0.19, wingSpan * 0.34]
    : plane.engines === 3
      ? [-wingSpan * 0.28, 0, wingSpan * 0.28]
      : plane.engines === 2
        ? [-wingSpan * 0.28, wingSpan * 0.28]
        : [];

  return (
    <group scale={1.15}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.5, 0]}>
        <capsuleGeometry args={[0.72, bodyLength, 10, 16]} />
        <meshStandardMaterial color={plane.color} metalness={0.35} roughness={0.34} />
      </mesh>

      <mesh position={[0, 0.5, -bodyLength * 0.53]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.58, bodyLength * 0.2, 20]} />
        <meshStandardMaterial color={plane.color} metalness={0.6} roughness={0.28} />
      </mesh>

      <mesh position={[0, isLightAircraft ? 1.3 : 0.34, -bodyLength * 0.08]} rotation={[Math.PI / 2, 0, 0]}>
        <shapeGeometry args={[wingShape]} />
        <meshStandardMaterial color={plane.id === "F16" ? plane.accent : "#e7edf5"} metalness={0.36} roughness={0.4} side={THREE.DoubleSide} />
      </mesh>

      <mesh position={[0, 0.65, bodyLength * 0.39]} rotation={[Math.PI / 2, 0, 0]}>
        <shapeGeometry args={[new THREE.Shape([
          new THREE.Vector2(-wingSpan * 0.26, -0.5),
          new THREE.Vector2(wingSpan * 0.26, -0.5),
          new THREE.Vector2(wingSpan * 0.31, 1.8),
          new THREE.Vector2(-wingSpan * 0.31, 1.8),
        ])]} />
        <meshStandardMaterial color={airlineColor} metalness={0.5} roughness={0.32} side={THREE.DoubleSide} />
      </mesh>

      <mesh position={[0, 1.15, bodyLength * 0.37]}>
        <boxGeometry args={[Math.max(0.35, wingSpan * 0.035), 1.6, Math.max(1.3, bodyLength * 0.16)]} />
        <meshStandardMaterial color={airlineColor} metalness={0.35} roughness={0.3} />
      </mesh>

      {!isLightAircraft && enginePositions.map((x, index) => (
        <group key={`engine-${index}`} position={[x, -0.35, -bodyLength * 0.08]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.72, 0.92, Math.max(3, bodyLength * 0.12), 16]} />
            <meshStandardMaterial color={airlineColor} metalness={0.55} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, -Math.max(1.5, bodyLength * 0.065)]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.67, 0.12, 8, 20]} />
            <meshStandardMaterial color="#202b38" metalness={0.65} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {plane.id === "MD11" && (
        <group position={[0, 1, bodyLength * 0.34]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.66, 0.86, Math.max(3, bodyLength * 0.12), 16]} />
            <meshStandardMaterial color={airlineColor} metalness={0.55} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, bodyLength * 0.065]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.62, 0.12, 8, 20]} />
            <meshStandardMaterial color="#202b38" metalness={0.65} roughness={0.3} />
          </mesh>
        </group>
      )}

      {isLightAircraft && (
        <>
          <mesh position={[0, 0.35, -bodyLength * 0.1]}>
            <boxGeometry args={[0.18, 0.18, bodyLength * 0.7]} />
            <meshStandardMaterial color="#202b38" metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.5, -bodyLength * 0.64]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 2.6, 10]} />
            <meshStandardMaterial color="#dbeafe" metalness={0.7} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={`strut-${side}`} position={[side * wingSpan * 0.3, 0.3, 0]} rotation={[0, 0, side * 0.25]}>
              <cylinderGeometry args={[0.07, 0.07, wingSpan * 0.64, 8]} />
              <meshStandardMaterial color="#64748b" metalness={0.5} />
            </mesh>
          ))}
        </>
      )}

      {/* Cabin windows */}
      {!isLightAircraft && [...Array(plane.id === "A380" ? 14 : 10)].map((_, i) => (
        [-1, 1].map((side) => (
          <mesh key={`window-${i}-${side}`} position={[side * 0.69, 0.72, -bodyLength * 0.34 + i * (bodyLength * 0.065)]}>
            <boxGeometry args={[0.045, 0.2, 0.38]} />
            <meshStandardMaterial color="#183c57" emissive="#0d5a9c" emissiveIntensity={0.25} />
          </mesh>
        ))
      ))}

      {plane.id === "A380" && (
        <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.52, bodyLength * 0.64, 6, 12]} />
          <meshStandardMaterial color={plane.color} roughness={0.35} />
        </mesh>
      )}

      <mesh position={[0, 0.54, -bodyLength * 0.24]}>
        <boxGeometry args={[1.4, 0.12, bodyLength * 0.28]} />
        <meshStandardMaterial color={airlineColor} metalness={0.42} roughness={0.34} />
      </mesh>

      <group name="landing-gear">
      {[[ -1.25, 0.2, bodyLength * 0.25], [1.25, 0.2, bodyLength * 0.25], [0, 0.2, -bodyLength * 0.22]].map(([x, y, z], index) => (
        <group key={`gear-${index}`} position={[x, y, z]}>
          <mesh>
            <cylinderGeometry args={[0.12, 0.12, 0.8, 12]} />
            <meshStandardMaterial color="#303a46" metalness={0.8} roughness={0.34} />
          </mesh>
          <mesh position={[0, -0.48, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.34, 0.34, 0.18, 16]} />
            <meshStandardMaterial color="#111827" roughness={0.8} />
          </mesh>
        </group>
      ))}
      </group>

      <mesh position={[0, 0.45, bodyLength * 0.12]}>
        <boxGeometry args={[0.95, 0.42, Math.max(0.7, bodyLength * 0.045)]} />
        <meshStandardMaterial color="#182c40" metalness={0.4} roughness={0.18} />
      </mesh>
    </group>
  );
});

function buildCityBlocks() {
  const blocks = [];
  let seed = 1984;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 85; i += 1) {
    const width = 5 + random() * 9;
    const height = 12 + random() * 52;
    const depth = 5 + random() * 10;
    const x = -150 + random() * 300;
    const z = -220 - random() * 500;
    const y = height / 2;
    blocks.push({ x, y, z, width, height, depth, color: ["#70879b", "#9aa9b5", "#b2a995", "#677c87"][i % 4] });
  }
  return blocks;
}

const SkyDome = memo(function SkyDome() {
  const { geometry, material } = useMemo(() => {
    const radius = 1500;
    const skyGeometry = new THREE.SphereGeometry(radius, 32, 16);
    const positions = skyGeometry.attributes.position;
    const colors = new Float32Array(positions.count * 3);
    const horizon = new THREE.Color("#c6e4ef");
    const zenith = new THREE.Color("#4e91c3");
    const color = new THREE.Color();
    for (let index = 0; index < positions.count; index += 1) {
      const height = positions.getY(index) / radius;
      color.lerpColors(horizon, zenith, clamp((height + 0.06) / 0.9, 0, 1));
      color.toArray(colors, index * 3);
    }
    skyGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return {
      geometry: skyGeometry,
      material: new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    };
  }, []);

  return <mesh geometry={geometry} material={material} renderOrder={-1} frustumCulled={false} />;
});

const WeatherScene = memo(function WeatherScene({ weather, timeOfDay }) {
  const rainRef = useRef();
  const rain = useMemo(() => {
    const positions = new Float32Array(600 * 3);
    let seed = 1447;
    for (let i = 0; i < 600; i += 1) {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      positions[i * 3] = (seed / 4294967296) * 360 - 180;
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      positions[i * 3 + 1] = (seed / 4294967296) * 130 + 10;
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      positions[i * 3 + 2] = (seed / 4294967296) * 700 - 650;
    }
    return positions;
  }, []);
  useFrame((_, delta) => {
    if (!rainRef.current || weather !== "rain") return;
    rainRef.current.position.y -= delta * 18;
    if (rainRef.current.position.y < -25) rainRef.current.position.y = 0;
  });
  const cloudPositions = [[-80, 55, -130], [40, 68, -260], [-150, 48, -430], [150, 72, -600]];
  return (
    <>
      {(weather === "cloudy" || weather === "fog" || weather === "rain") &&
        cloudPositions.map(([x, y, z], index) => (
          <group key={index} position={[x, y, z]} scale={weather === "fog" ? [18, 8, 12] : [14, 7, 10]}>
            {[[-8,0,0],[0,1,0],[8,-1,0],[3,3,1]].map((p, i) => (
              <mesh key={i} position={p}>
                <sphereGeometry args={[weather === "fog" ? 5 : 4, 12, 8]} />
                <meshBasicMaterial color={weather === "fog" ? "#c7d0ce" : "#d4dde2"} transparent opacity={weather === "fog" ? 0.48 : 0.82} depthWrite={false} />
              </mesh>
            ))}
          </group>
        ))}
      {weather === "rain" && (
        <points ref={rainRef}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={rain.length / 3} array={rain} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial color="#b9daf0" size={0.42} transparent opacity={0.72} depthWrite={false} />
        </points>
      )}
    </>
  );
});

const CityBuildings = memo(function CityBuildings({ blocks }) {
  const meshRef = useRef();
  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.66, metalness: 0.28 }), []);

  useEffect(() => {
    if (!meshRef.current) return;
    const transform = new THREE.Object3D();
    blocks.forEach((block, index) => {
      transform.position.set(block.x, block.y, block.z);
      transform.scale.set(block.width, block.height, block.depth);
      transform.updateMatrix();
      meshRef.current.setMatrixAt(index, transform.matrix);
      meshRef.current.setColorAt(index, new THREE.Color(block.color));
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
    meshRef.current.computeBoundingSphere();
  }, [blocks]);

  return <instancedMesh ref={meshRef} args={[geometry, material, blocks.length]} />;
});

const InstancedShapes = memo(function InstancedShapes({ items, shape = "box", materialOptions }) {
  const meshRef = useRef();
  const geometry = useMemo(() => {
    if (shape === "sphere") return new THREE.SphereGeometry(0.5, 8, 6);
    if (shape === "cylinder") return new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
    return new THREE.BoxGeometry(1, 1, 1);
  }, [shape]);
  const material = useMemo(() => new THREE.MeshStandardMaterial(materialOptions), [materialOptions]);

  useEffect(() => {
    if (!meshRef.current) return;
    const transform = new THREE.Object3D();
    items.forEach((item, index) => {
      transform.position.set(...item.position);
      transform.rotation.set(...(item.rotation || [0, 0, 0]));
      transform.scale.set(...item.scale);
      transform.updateMatrix();
      meshRef.current.setMatrixAt(index, transform.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    meshRef.current.computeBoundingSphere();
  }, [items]);

  return <instancedMesh ref={meshRef} args={[geometry, material, items.length]} />;
});

const AirportScene = memo(function AirportScene({ skyline }) {
  const mainRunwayMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#252a30", roughness: 0.92 }), []);
  const runwayMarkings = useMemo(() => [
    ...Array.from({ length: 9 }, (_, i) => ({ position: [0, 0.47, -226 + i * 32], scale: [1.2, 0.05, 14] })),
    ...[-1, 1].map((side) => ({ position: [side * 28, 0.47, -98], scale: [0.8, 0.05, 304] })),
    ...[-1, 1].flatMap((side) => Array.from({ length: 8 }, (_, i) => ({
      position: [(i - 3.5) * 5.2, 0.48, side === -1 ? -247 : 51],
      scale: [2, 0.05, 18],
    }))),
    ...Array.from({ length: 5 }, (_, i) => ({ position: [0, 0.47, -260 - i * 32], scale: [1.2, 0.05, 14] })),
  ], []);
  const airportLights = useMemo(() => [
    ...Array.from({ length: 12 }, (_, i) => ({ position: [-26 + i * 5, 0.55, -258], scale: [0.5, 0.36, 0.5] })),
    ...[-1, 1].flatMap((side) => Array.from({ length: 16 }, (_, i) => ({
      position: [side * 31, 0.55, -245 + i * 20],
      scale: [0.52, 0.52, 0.52],
    }))),
  ], []);
  const terminalWindows = useMemo(() => [
    ...Array.from({ length: 12 }, (_, i) => ({ position: [0, 10 + i * 2.2, -255.3], scale: [8, 1.8, 0.1] })),
    ...Array.from({ length: 10 }, (_, i) => ({ position: [-18, 9 + i * 2.4, -270.3], scale: [12, 2, 0.1] })),
    ...Array.from({ length: 10 }, (_, i) => ({ position: [18, 10 + i * 2.4, -270.3], scale: [12, 2, 0.1] })),
  ], []);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -9, -310]}>
        <planeGeometry args={[1100, 1200]} />
        <meshStandardMaterial color="#1e6a87" metalness={0.28} roughness={0.3} />
      </mesh>

      <mesh position={[0, -1.1, -280]}>
        <boxGeometry args={[620, 2, 900]} />
        <meshStandardMaterial color="#72806b" roughness={0.92} metalness={0.02} />
      </mesh>

      <mesh position={[51, 0.12, -112]}>
        <boxGeometry args={[12, 0.22, 250]} />
        <meshStandardMaterial color="#343a3e" roughness={0.9} />
      </mesh>
      <mesh position={[74, 0.08, -245]}>
        <boxGeometry args={[112, 0.16, 86]} />
        <meshStandardMaterial color="#3c4246" roughness={0.9} />
      </mesh>

      {/* Main runway - realistic asphalt */}
      <mesh position={[0, 0.25, -98]}>
        <boxGeometry args={[60, 0.4, 320]} />
        <primitive object={mainRunwayMaterial} attach="material" />
      </mesh>

      <InstancedShapes items={runwayMarkings} materialOptions={{ color: "#f5f6ef", emissive: "#ffffff", emissiveIntensity: 0.12 }} />

      {/* Secondary runway */}
      <mesh position={[0, 0.25, -300]}>
        <boxGeometry args={[48, 0.4, 200]} />
        <meshStandardMaterial color="#0f1319" roughness={0.85} metalness={0.15} />
      </mesh>

      {/* Secondary runway markings */}
      {/* A vertical air traffic control tower, with an elevated glazed cab. */}
      <mesh position={[44, 18, -210]}>
        <boxGeometry args={[5, 34, 5]} />
        <meshStandardMaterial color="#d5dde3" metalness={0.28} roughness={0.55} />
      </mesh>
      <mesh position={[44, 37, -210]}>
        <boxGeometry args={[11, 5, 11]} />
        <meshStandardMaterial color="#203d50" metalness={0.6} roughness={0.18} />
      </mesh>
      <mesh position={[44, 40, -210]}>
        <boxGeometry args={[12, 1, 12]} />
        <meshStandardMaterial color="#e5edf2" metalness={0.35} roughness={0.35} />
      </mesh>

      <InstancedShapes items={airportLights} shape="sphere" materialOptions={{ color: "#dcecff", emissive: "#9dcaff", emissiveIntensity: 0.85 }} />

      {/* Terminal buildings - modern glass & steel */}
      <mesh position={[0, 16, -255]}>
        <boxGeometry args={[10, 28, 1.6]} />
        <meshStandardMaterial color="#c8d3e3" metalness={0.85} roughness={0.18} />
      </mesh>

      {/* Terminal windows */}
      <InstancedShapes items={terminalWindows} materialOptions={{ color: "#1a4a7a", metalness: 0.7, roughness: 0.12, emissive: "#071d32", emissiveIntensity: 0.3 }} />

      <mesh position={[-18, 13, -270]}>
        <boxGeometry args={[14, 26, 1.4]} />
        <meshStandardMaterial color="#c8d3e3" metalness={0.85} roughness={0.18} />
      </mesh>

      <mesh position={[18, 14, -270]}>
        <boxGeometry args={[14, 28, 1.4]} />
        <meshStandardMaterial color="#c8d3e3" metalness={0.85} roughness={0.18} />
      </mesh>

      <CityBuildings blocks={skyline} />

      {/* Salesforce Tower-inspired crown and taper */}
      <mesh position={[-44, 49, -324]}>
        <cylinderGeometry args={[10, 14, 96, 12]} />
        <meshStandardMaterial color="#aebbc4" metalness={0.42} roughness={0.43} />
      </mesh>
      <mesh position={[-44, 99, -324]}>
        <coneGeometry args={[9, 8, 12]} />
        <meshStandardMaterial color="#d8e0e5" metalness={0.35} roughness={0.42} />
      </mesh>
      {/* Transamerica Pyramid-inspired tapered landmark */}
      <mesh position={[48, 35, -340]}>
        <coneGeometry args={[15, 70, 4]} />
        <meshStandardMaterial color="#e8e4d9" metalness={0.24} roughness={0.62} />
      </mesh>
      {/* Coit Tower on a hill */}
      <mesh position={[-95, 22, -390]}>
        <cylinderGeometry args={[4, 5.5, 28, 12]} />
        <meshStandardMaterial color="#ece9df" roughness={0.72} />
      </mesh>
      <mesh position={[-95, 37, -390]}>
        <coneGeometry args={[4.5, 5, 12]} />
        <meshStandardMaterial color="#e7e2d4" roughness={0.7} />
      </mesh>

      {/* Golden Gate suspension bridge across the bay. */}
      <mesh position={[0, 15, -520]}>
        <boxGeometry args={[260, 2, 7]} />
        <meshStandardMaterial color="#bd442b" roughness={0.68} metalness={0.16} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`bridge-barrier-${side}`} position={[0, 16.4, -520 + side * 3.7]}>
          <boxGeometry args={[260, 0.8, 0.45]} />
          <meshStandardMaterial color="#d35a3c" roughness={0.62} />
        </mesh>
      ))}
      {[-104, 104].map((x) => (
        <group key={`bridge-tower-${x}`} position={[x, 0, -520]}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[0, 34, side * 3]}>
              <boxGeometry args={[4.2, 68, 3.2]} />
              <meshStandardMaterial color="#c9472f" roughness={0.58} />
            </mesh>
          ))}
          <mesh position={[0, 35, 0]}>
            <boxGeometry args={[7, 3.2, 8]} />
            <meshStandardMaterial color="#d65236" roughness={0.56} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={`cross-${side}`} position={[0, 49, side * 3]}>
              <boxGeometry args={[6.5, 2, 3.5]} />
              <meshStandardMaterial color="#d65236" roughness={0.56} />
            </mesh>
          ))}
        </group>
      ))}
      {[0, 1].map((span) => {
        const startX = span === 0 ? -104 : 104;
        const endX = span === 0 ? 104 : 245;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(startX, 68, -520),
          new THREE.Vector3((startX + endX) / 2, 24, -520),
          new THREE.Vector3(endX, 16, -520),
        ]);
        return (
          <group key={`cables-${span}`}>
            <mesh>
              <tubeGeometry args={[curve, 48, 0.55, 6, false]} />
              <meshStandardMaterial color="#e16b4b" roughness={0.6} />
            </mesh>
            {[...Array(13)].map((_, i) => {
              const x = startX + ((endX - startX) * i) / 12;
              const t = i / 12;
              const y = span === 0 ? 68 - 44 * Math.sin(t * Math.PI / 2) : 68 - 52 * t;
              return (
                <mesh key={i} position={[x, (y + 15) / 2, -520]}>
                  <cylinderGeometry args={[0.12, 0.12, Math.max(0.4, y - 15), 6]} />
                  <meshStandardMaterial color="#e16b4b" roughness={0.6} />
                </mesh>
              );
            })}
          </group>
        );
      })}
      <mesh position={[114, 1, -482]}>
        <boxGeometry args={[52, 2, 42]} />
        <meshStandardMaterial color="#6f806a" roughness={0.92} />
      </mesh>
      <mesh position={[-150, 1, -365]}>
        <boxGeometry args={[74, 2, 36]} />
        <meshStandardMaterial color="#718267" roughness={0.9} />
      </mesh>
    </>
  );
});

const PreviewPlane = memo(function PreviewPlane({ plane, airline }) {
  const groupRef = useRef();

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.position.set(-8, 8 + Math.sin(t * 1.8) * 0.6, 4);
    groupRef.current.rotation.set(0.08, t * 0.45, -0.08);
    groupRef.current.scale.setScalar(2.2);
  });

  return (
    <group ref={groupRef}>
      <RealisticPlane plane={plane} airlineColor={getAirlineColor(airline)} />
    </group>
  );
});

const FlightScene = memo(function FlightScene({ plane, airline, onCrash, onReset, resetToken, onStateUpdate, skyline, mode, weather }) {
  const planeRef = useRef();
  const keys = useRef({});
  const throttleTarget = useRef(null);
  const stateRef = useRef(createFlightState());
  const cameraMode = useRef(0);
  const paused = useRef(false);
  const cameraTarget = useRef(new THREE.Vector3());
  const snapshotClock = useRef(0);
  const accumulator = useRef(0);
  const forwardRef = useRef(new THREE.Vector3());
  const rightRef = useRef(new THREE.Vector3());
  const desiredCameraRef = useRef(new THREE.Vector3());
  const tourIndexRef = useRef(0);
  const { camera } = useThree();
  const cameraNames = ["CHASE", "COCKPIT", "SIDE", "TOP"];

  useEffect(() => {
    const onKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
      if (key === "w" || key === "s") throttleTarget.current = null;
      if (!event.repeat && key === "c") cameraMode.current = (cameraMode.current + 1) % cameraNames.length;
      if (!event.repeat && key === "p") paused.current = !paused.current;
      if (!event.repeat && key === "g") stateRef.current.gearDown = !stateRef.current.gearDown;
      if (!event.repeat && key === "f") stateRef.current.flaps = !stateRef.current.flaps;
      if (!event.repeat && key === "r") onReset();
      keys.current[key] = true;
    };
    const onKeyUp = (event) => { keys.current[event.key.toLowerCase()] = false; };
    const onThrottleInput = (event) => {
      throttleTarget.current = Math.max(0, Math.min(1, Number(event.detail)));
    };
    const onBlur = () => { keys.current = {}; };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("sim-throttle", onThrottleInput);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("sim-throttle", onThrottleInput);
    };
  }, [onReset]);

  useEffect(() => {
    stateRef.current = createFlightState();
    throttleTarget.current = null;
    keys.current = {};
    accumulator.current = 0;
    snapshotClock.current = 0;
    tourIndexRef.current = 0;
  }, [plane.id, resetToken]);

  useFrame((_, delta) => {
    if (!planeRef.current) return;
    const state = stateRef.current;
    const frameDelta = Math.min(delta, 0.25);
    if (!paused.current && !state.crashed) {
      accumulator.current += frameDelta;
      while (accumulator.current >= 1 / 60) {
        stepFlight(state, {
          throttleUp: keys.current.w,
          throttleDown: keys.current.s,
          throttleTarget: throttleTarget.current,
          pitch: Number(keys.current.arrowup) - Number(keys.current.arrowdown),
          roll: Number(keys.current.d) - Number(keys.current.a),
          rudder: Number(keys.current.e) - Number(keys.current.q) + (weather === "rain" ? 0.035 : weather === "cloudy" ? 0.018 : 0),
          brakes: keys.current[" "],
          paused: paused.current,
        }, plane, 1 / 60);
        accumulator.current -= 1 / 60;
      }
    }

    planeRef.current.position.set(state.x, state.y, state.z);
    planeRef.current.rotation.set(state.pitch, state.heading, state.roll);
    const landingGear = planeRef.current.getObjectByName("landing-gear");
    if (landingGear) landingGear.visible = state.gearDown;

    const forward = forwardRef.current.set(Math.sin(state.heading), 0, -Math.cos(state.heading));
    const right = rightRef.current.set(Math.cos(state.heading), 0, Math.sin(state.heading));
    const desiredCamera = desiredCameraRef.current;
    if (cameraMode.current === 0) {
      desiredCamera.set(state.x + right.x * 14 - forward.x * 4, state.y + 5.5, state.z + right.z * 14 - forward.z * 4);
      cameraTarget.current.set(state.x, state.y + 1.2, state.z);
    } else if (cameraMode.current === 1) {
      const cockpitOffset = plane.length * 0.72 * 0.58;
      desiredCamera.set(state.x + forward.x * cockpitOffset, state.y + 1.15, state.z + forward.z * cockpitOffset);
      cameraTarget.current.set(state.x + forward.x * 80, state.y + 0.2, state.z + forward.z * 80);
    } else if (cameraMode.current === 2) {
      desiredCamera.set(state.x + right.x * 28, state.y + 4, state.z + right.z * 28);
      cameraTarget.current.set(state.x, state.y + 2, state.z);
    } else {
      desiredCamera.set(state.x, state.y + 68, state.z + 1);
      cameraTarget.current.set(state.x, state.y, state.z);
    }
    const smoothing = 1 - Math.exp(-5.5 * frameDelta);
    camera.position.lerp(desiredCamera, smoothing);
    camera.lookAt(cameraTarget.current);

    if (mode === "tour" && tourIndexRef.current < scenicTour.length) {
      const waypoint = scenicTour[tourIndexRef.current];
      if (Math.hypot(state.x - waypoint.x, state.z - waypoint.z) < 45) {
        tourIndexRef.current += 1;
      }
    }

    snapshotClock.current += frameDelta;
    if (snapshotClock.current >= 0.1) {
      snapshotClock.current = 0;
      onStateUpdate({
        ...state,
        heading: normalizeHeading(state.heading),
        cameraName: cameraNames[cameraMode.current],
        paused: paused.current,
        mode,
        tourIndex: tourIndexRef.current,
        weather,
      });
    }

    const hitBuilding = skyline.some((block) =>
      Math.abs(state.x - block.x) < block.width / 2 + 2
      && Math.abs(state.z - block.z) < block.depth / 2 + 2
      && Math.abs(state.y - block.y) < block.height / 2 + 2
    );
    const bridgeHit = Math.abs(state.z + 520) < 4
      && Math.abs(state.x) < 132
      && state.y > 13
      && state.y < 70;
    if (!state.crashed && (hitBuilding || bridgeHit || state.y < 0 || Math.abs(state.x) > 520 || state.z < -850)) {
      state.crashed = true;
    }
    if (state.crashed && !state.crashReported) {
      state.crashReported = true;
      onCrash();
    }
  });

  return (
    <group ref={planeRef} position={[0, 3.2, 28]} scale={2}>
      <RealisticPlane plane={plane} airlineColor={getAirlineColor(airline)} />
    </group>
  );
});

function CockpitView({ flightState, plane }) {
  const speedKnots = Math.round(flightState.speed);
  const altitudeFt = Math.round(flightState.y * METERS_TO_FEET);
  const headingDeg = Math.round(normalizeHeading(flightState.heading) * 180 / Math.PI) % 360;
  const pitchDeg = Math.round(flightState.pitch * 180 / Math.PI);
  const rollDeg = Math.round(flightState.roll * 180 / Math.PI);
  const vsi = Math.round(flightState.verticalSpeed * METERS_TO_FEET * 60);
  const direction = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(headingDeg / 45) % 8];
  const minutes = Math.floor(flightState.flightTime / 60).toString().padStart(2, "0");
  const seconds = Math.floor(flightState.flightTime % 60).toString().padStart(2, "0");
  const tourWaypoint = flightState.mode === "tour"
    ? scenicTour[Math.min(flightState.tourIndex || 0, scenicTour.length - 1)]
    : null;
  
  return (
    <div className="flight-hud">
      <header className="hud-header">
        <div><span className="hud-kicker">SAN FRANCISCO · FLIGHT DECK</span><strong>{plane.name}</strong></div>
        <div className="hud-phase">{flightState.paused ? "PAUSED" : flightState.phase.toUpperCase()}</div>
      </header>
      <section className="hud-primary">
        <div><span>AIRSPEED</span><strong>{speedKnots}</strong><small>KT</small></div>
        <div><span>ALTITUDE</span><strong>{altitudeFt.toLocaleString()}</strong><small>FT</small></div>
        <div><span>HEADING</span><strong>{headingDeg.toString().padStart(3, "0")}°</strong><small>{direction}</small></div>
      </section>
      <section className="hud-secondary">
        <span>V/S <b>{vsi > 0 ? "+" : ""}{vsi.toLocaleString()} FPM</b></span>
        <span>THR <b>{Math.round(flightState.throttle * 100)}%</b></span>
        <span>FUEL <b>{Math.round(flightState.fuel)}%</b></span>
        <span>GEAR <b>{flightState.gearDown ? "DOWN" : "UP"}</b></span>
        <span>FLAPS <b>{flightState.flaps ? "DEPLOYED" : "UP"}</b></span>
        <span>TIME <b>{minutes}:{seconds}</b></span>
      </section>
      <label className="throttle-control">
        <span>ENGINE THROTTLE <b>{Math.round(flightState.throttle * 100)}%</b></span>
        <input aria-label="Engine throttle" type="range" min="0" max="100" step="1"
          value={Math.round(flightState.throttle * 100)}
          onChange={(event) => window.dispatchEvent(new CustomEvent("sim-throttle", { detail: Number(event.target.value) / 100 }))} />
      </label>
      <footer className="hud-footer">
        <span>{flightState.cameraName} CAMERA</span>
        <span>LANDINGS {flightState.landings} · SCORE {flightState.score}</span>
      </footer>
      {tourWaypoint && (
        <aside className="tour-waypoint">
          <span>TOUR {Math.min((flightState.tourIndex || 0) + 1, scenicTour.length)} / {scenicTour.length}</span>
          <strong>{tourWaypoint.name}</strong>
        </aside>
      )}
      {(flightState.stallWarning || flightState.fuel < 20) && (
        <div className="hud-warning">{flightState.stallWarning ? "STALL WARNING" : ""}{flightState.stallWarning && flightState.fuel < 20 ? " · " : ""}{flightState.fuel < 20 ? "LOW FUEL" : ""}</div>
      )}
      {flightState.landingQuality !== "none" && <div className="landing-feedback">{flightState.landingQuality.toUpperCase()} LANDING</div>}
    </div>
  );
}

function TouchControls() {
  const press = (key, pressed) => {
    window.dispatchEvent(new KeyboardEvent(pressed ? "keydown" : "keyup", { key, bubbles: true }));
  };
  const controlButton = (label, key) => (
    <button
      key={key}
      onPointerDown={(event) => { event.preventDefault(); press(key, true); }}
      onPointerUp={(event) => { event.preventDefault(); press(key, false); }}
      onPointerLeave={() => press(key, false)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {label}
    </button>
  );
  return (
    <div className="touch-controls" aria-label="Touch flight controls">
      <div>{controlButton("W", "w")}{controlButton("S", "s")}</div>
      <div>{controlButton("←", "a")}{controlButton("↑", "ArrowUp")}{controlButton("↓", "ArrowDown")}{controlButton("→", "d")}</div>
      <div>{controlButton("GEAR", "g")}{controlButton("FLAPS", "f")}{controlButton("BRAKE", " ")}</div>
    </div>
  );
}

function AppHUD({ plane, airline, started, setStarted, crashed, onRestart, flightState }) {
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 20 }}>
      {/* Show cockpit view when flying */}
      {started && flightState && <CockpitView flightState={flightState} plane={plane} />}

      {/* Pre-flight info panel */}
      {!started && !crashed && (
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
              <div style={{ fontSize: 15, fontWeight: 700 }}>Ready</div>
            </div>
            <div>
              <div style={{ fontSize: 10, letterSpacing: "0.12em", opacity: 0.7, textTransform: "uppercase" }}>Engines</div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{plane.engines}</div>
            </div>
          </div>
        </div>
      )}

      {/* Control hints overlay */}
      {started && !crashed && (
        <div style={{ position: "absolute", bottom: 20, right: 20, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12, pointerEvents: "auto", zIndex: 101 }}>
          <div style={{ background: "rgba(8,12,20,0.85)", border: "2px solid rgba(255,255,255,0.2)", borderRadius: 12, padding: "14px 16px", color: "#dfeafe", fontSize: 11, lineHeight: 1.8, fontFamily: "monospace", width: 200 }}>
            <div style={{ fontWeight: 700, color: "#4ade80", marginBottom: 8 }}>FLIGHT CONTROLS:</div>
            <div>Throttle slider or W / S</div>
            <div>↑ / ↓ · Pitch (after speed builds)</div>
            <div>A / D · Bank turn</div>
            <div>Q / E · Rudder</div>
            <div>G · Gear · F · Flaps</div>
            <div>SPACE · Brakes</div>
            <div>C · Camera · P · Pause</div>
            <div>R · Reset aircraft</div>
          </div>
          <button 
            onClick={() => { setStarted(false); }} 
            style={{ 
              border: "none", 
              borderRadius: 8, 
              padding: "10px 16px", 
              fontSize: 12, 
              fontWeight: 700, 
              background: "rgba(255,255,255,0.15)", 
              color: "#fff", 
              cursor: "pointer", 
              pointerEvents: "auto"
            }}
          >
            ← MENU
          </button>
        </div>
      )}
      {started && !crashed && <TouchControls />}

      {started && !crashed && (
        <div className="aircraft-position-marker" aria-label={`${plane.name} in flight`}>
          <svg viewBox="0 0 180 120" aria-hidden="true">
            <path d="M86 112 L94 112 L98 43 L128 67 L128 76 L99 68 L101 96 L112 104 L112 109 L94 103 L86 103 L68 109 L68 104 L79 96 L81 68 L52 76 L52 67 L82 43 Z" />
          </svg>
        </div>
      )}

      {crashed && flightState && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(8,12,18,0.75)", pointerEvents: "auto", zIndex: 102 }}>
          <div style={{ width: "min(500px, calc(100vw - 32px))", background: "rgba(14,22,32,0.95)", border: "2px solid rgba(255,100,100,0.3)", borderRadius: 24, padding: 32, color: "#fff", textAlign: "center", boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>
            <div style={{ fontSize: 13, letterSpacing: "0.2em", textTransform: "uppercase", color: "#ff9a9a", marginBottom: 12, fontWeight: 700 }}>⚠️ FLIGHT TERMINATED</div>
            <h2 style={{ margin: 0, fontSize: 42, marginBottom: 16, color: "#ff6b6b" }}>CRASH DETECTED</h2>
            <p style={{ margin: "0 0 24px", color: "#d9e6f8", lineHeight: 1.7, fontSize: 14 }}>
              Aircraft contacted terrain or a visible structure. Flight ended at {Math.round(flightState.y * METERS_TO_FEET).toLocaleString()} ft.
            </p>
            
            <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: 12, padding: 18, marginBottom: 20, border: "1px solid rgba(255,255,255,0.1)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
                <div>
                  <div style={{ fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.7, marginBottom: 6 }}>Final Score</div>
                  <div style={{ fontSize: 32, fontWeight: 800, color: "#4ade80" }}>{flightState.score}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.7, marginBottom: 6 }}>Landings</div>
                  <div style={{ fontSize: 32, fontWeight: 800, color: "#60a5fa" }}>{flightState.landings}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.7, marginBottom: 6 }}>Flight Time</div>
                  <div style={{ fontSize: 32, fontWeight: 800, color: "#ffd700" }}>{Math.floor(flightState.flightTime / 60)}:{Math.floor(flightState.flightTime % 60).toString().padStart(2, "0")}</div>
                </div>
              </div>
            </div>
            
            <button 
              onClick={onRestart} 
              style={{ 
                border: "none", 
                borderRadius: 8, 
                background: "linear-gradient(135deg, #f97316, #ef4444)", 
                color: "#fff", 
                fontWeight: 800, 
                padding: "14px 32px", 
                fontSize: 16, 
                cursor: "pointer",
                pointerEvents: "auto",
                marginRight: 12,
                display: "inline-block"
              }}
            >
              RESTART FLIGHT
            </button>
            <button 
              onClick={() => setStarted(false)} 
              style={{ 
                border: "1px solid rgba(255,255,255,0.2)", 
                borderRadius: 8, 
                background: "rgba(255,255,255,0.05)", 
                color: "#fff", 
                fontWeight: 700, 
                padding: "14px 32px", 
                fontSize: 16, 
                cursor: "pointer",
                pointerEvents: "auto",
                display: "inline-block"
              }}
            >
              RETURN TO MENU
            </button>
          </div>
        </div>
      )}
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
  const [aircraftSearch, setAircraftSearch] = useState("");
  const [airlineSearch, setAirlineSearch] = useState("");
  const [gameMode, setGameMode] = useState(() => localStorage.getItem("sf-airops-mode") || "free");
  const [weather, setWeather] = useState(() => localStorage.getItem("sf-airops-weather") || "clear");
  const [timeOfDay, setTimeOfDay] = useState(() => localStorage.getItem("sf-airops-time") || "afternoon");
  const skyline = useMemo(() => buildCityBlocks(), []);

  const selectedPlane = planeCatalog.find((plane) => plane.id === selectedPlaneId) || planeCatalog[0];
  const visibleAircraft = planeCatalog.filter((plane) => plane.name.toLowerCase().includes(aircraftSearch.toLowerCase()));
  const visibleAirlines = airlines.filter((airline) => airline.toLowerCase().includes(airlineSearch.toLowerCase()));
  const handleCrash = useCallback(() => setCrashed(true), []);

  useEffect(() => {
    localStorage.setItem("sf-airops-mode", gameMode);
    localStorage.setItem("sf-airops-weather", weather);
    localStorage.setItem("sf-airops-time", timeOfDay);
  }, [gameMode, weather, timeOfDay]);

  const startFlight = () => {
    setCrashed(false);
    setStarted(true);
    setResetToken((token) => token + 1);
  };

  const restartFlight = useCallback(() => {
    setCrashed(false);
    setStarted(true);
    setResetToken((token) => token + 1);
  }, []);

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#09121f", overflow: "hidden", fontFamily: "Inter, Arial, sans-serif" }}>
      <Canvas dpr={0.7} camera={{ position: [0, 8, 26], fov: 58 }}>
        <color attach="background" args={[weather === "fog" ? "#9aa9a8" : timeOfDay === "night" ? "#07101e" : timeOfDay === "sunset" ? "#9b7e91" : "#87ceeb"]} />
        <fog attach="fog" args={[weather === "fog" ? "#a9b5b2" : timeOfDay === "sunset" ? "#b69a9d" : "#b0d8f5", weather === "fog" ? 20 : 50, weather === "fog" ? 150 : 280]} />
        <SkyDome />
        <WeatherScene weather={weather} timeOfDay={timeOfDay} />
        <ambientLight intensity={timeOfDay === "night" ? 0.32 : timeOfDay === "sunset" ? 0.75 : 1.3} />
        <directionalLight position={timeOfDay === "sunset" ? [-100, 18, 20] : timeOfDay === "morning" ? [-30, 28, 60] : [30, 40, 20]} intensity={timeOfDay === "night" ? 0.3 : timeOfDay === "sunset" ? 1.5 : 2.2} color={timeOfDay === "sunset" ? "#ffb477" : timeOfDay === "night" ? "#7e91bd" : "#fff8e1"} />
        <directionalLight position={[-20, 25, -30]} intensity={timeOfDay === "night" ? 0.12 : 0.5} color="#e3d5f5" />
        <AirportScene skyline={skyline} />
        {started ? (
          <FlightScene 
            key={resetToken} 
            plane={selectedPlane} 
            airline={selectedAirline} 
            onCrash={handleCrash}
            onReset={restartFlight}
            resetToken={resetToken}
            onStateUpdate={setFlightState}
            skyline={skyline}
            mode={gameMode}
            weather={weather}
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
        <div className="selection-overlay" style={{ position: "absolute", inset: 0, zIndex: 30, display: "flex", justifyContent: "flex-end", alignItems: "center", background: "linear-gradient(90deg, rgba(7,14,22,0.08) 0%, rgba(7,14,22,0.18) 28%, rgba(8,15,24,0.72) 44%, rgba(8,15,24,0.92) 100%)", padding: 24 }}>
          <div className="selection-card" style={{ width: "min(920px, 64vw)", maxHeight: "92vh", overflowY: "auto", background: "rgba(15,23,42,0.88)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 28, padding: 24, boxShadow: "0 30px 80px rgba(0,0,0,0.52)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 18, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase", color: "#9cd3ff", marginBottom: 8 }}>Flight selection</div>
                <h1 style={{ margin: 0, color: "#fff", fontSize: 42 }}>San Francisco Air Ops</h1>
              </div>
              <button onClick={startFlight} style={{ border: "none", borderRadius: 999, background: "linear-gradient(135deg, #4f8cff 0%, #7a5cff 100%)", color: "#fff", padding: "14px 28px", fontSize: 17, fontWeight: 800, cursor: "pointer", boxShadow: "0 18px 30px rgba(86, 118, 255, 0.38)" }}>Start flight</button>
            </div>

            <div className="mode-settings">
              <div className="mode-list" role="radiogroup" aria-label="Game mode">
                {gameModes.map((mode) => (
                  <button
                    key={mode.id}
                    role="radio"
                    aria-checked={gameMode === mode.id}
                    className={gameMode === mode.id ? "active" : ""}
                    onClick={() => setGameMode(mode.id)}
                  >
                    <strong>{mode.name}</strong>
                    <span>{mode.detail}</span>
                  </button>
                ))}
              </div>
              <div className="setting-selects">
                <label>Weather
                  <select value={weather} onChange={(event) => setWeather(event.target.value)}>
                    <option value="clear">Clear</option>
                    <option value="cloudy">Cloudy</option>
                    <option value="fog">Fog</option>
                    <option value="rain">Light rain</option>
                  </select>
                </label>
                <label>Time
                  <select value={timeOfDay} onChange={(event) => setTimeOfDay(event.target.value)}>
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="sunset">Sunset</option>
                    <option value="night">Night</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="selection-grid">
              <div style={{ background: "rgba(13,18,29,0.9)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 22, padding: 18 }}>
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.14em", color: "#a7d6ff", marginBottom: 14, textTransform: "uppercase" }}>Aircraft</div>
                <input aria-label="Search aircraft" placeholder="Search aircraft" value={aircraftSearch} onChange={(event) => setAircraftSearch(event.target.value)} className="selector-search" />
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                  {visibleAircraft.map((plane) => {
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
                <input aria-label="Search airlines" placeholder="Search airlines" value={airlineSearch} onChange={(event) => setAirlineSearch(event.target.value)} className="selector-search" />
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {visibleAirlines.map((airline) => {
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

