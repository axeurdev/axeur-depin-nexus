"use client";

import { Line } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { LAND_DOTS } from "@/data/land-dots";
import { BASE_LINKS, BASE_NODE_MAP } from "@/data/network";
import { clamp } from "@/lib/format";
import { latLngToVec3 } from "@/lib/geo";
import type { HubNode } from "@/types/network";

export interface GlobeSceneProps {
  nodes: HubNode[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  spikeSignal: number;
  isSpiking: boolean;
  autoRotate: boolean;
  focusKey: number;
}

const DEG2RAD = Math.PI / 180;
const TWO_PI = Math.PI * 2;
const GLOBE_RADIUS = 2.0;
const DOT_RADIUS = 2.008;
const GRID_RADIUS = 2.004;
const WAVE_RADIUS = 2.026;
const MARKER_RADIUS = 2.022;
const ARC_RADIUS = 2.016;
const CAMERA_FOV = 38;
const PITCH_LIMIT = 0.86;
const AUTO_ROTATE_SPEED = 0.085;
const HOLD_ROTATE_SPEED = 0.024;
const DRAG_SENSITIVITY = 0.0052;

const BASE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const BASE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDir)), 0.0), 2.6);
    vec3 base = mix(vec3(0.010, 0.026, 0.043), vec3(0.020, 0.075, 0.110), rim);
    vec3 glow = vec3(0.02, 0.62, 0.82) * rim * 0.55;
    gl_FragColor = vec4(base + glow, 1.0);
  }
`;

function makeLinearIndex(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function buildLandGeometry(): THREE.BufferGeometry {
  const positions = new Float32Array(LAND_DOTS.length * 3);
  LAND_DOTS.forEach(([x, y, z], index) => {
    positions[index * 3] = x * DOT_RADIUS;
    positions[index * 3 + 1] = y * DOT_RADIUS;
    positions[index * 3 + 2] = z * DOT_RADIUS;
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geometry;
}

function buildGraticuleGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const push = (lat: number, lng: number) => {
    const [x, y, z] = latLngToVec3(lat, lng, GRID_RADIUS);
    positions.push(x, y, z);
  };

  const longitudeSegments = 120;
  for (let lat = -60; lat <= 60; lat += 30) {
    for (let i = 0; i < longitudeSegments; i++) {
      const lng0 = (i / longitudeSegments) * 360 - 180;
      const lng1 = ((i + 1) / longitudeSegments) * 360 - 180;
      push(lat, lng0);
      push(lat, lng1);
    }
  }

  const latitudeSegments = 72;
  for (let lng = -180; lng < 180; lng += 30) {
    for (let i = 0; i < latitudeSegments; i++) {
      const lat0 = -88 + (i / latitudeSegments) * 176;
      const lat1 = -88 + ((i + 1) / latitudeSegments) * 176;
      push(lat0, lng);
      push(lat1, lng);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  return geometry;
}

function buildStarGeometry(): THREE.BufferGeometry {
  const count = 440;
  const rand = makeLinearIndex(0x5eedc0de);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * 22;
    positions[i * 3 + 1] = (rand() - 0.5) * 13;
    positions[i * 3 + 2] = -4.5 - rand() * 17;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geometry;
}

function buildRingGeometry(radius: number, segments = 180): THREE.BufferGeometry {
  const positions: number[] = [];
  for (let i = 0; i < segments; i++) {
    const angle0 = (i / segments) * TWO_PI;
    const angle1 = ((i + 1) / segments) * TWO_PI;
    positions.push(
      Math.cos(angle0) * radius,
      0,
      Math.sin(angle0) * radius,
      Math.cos(angle1) * radius,
      0,
      Math.sin(angle1) * radius,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  return geometry;
}

function buildArcCurve(fromId: string, toId: string): THREE.QuadraticBezierCurve3 {
  const from = BASE_NODE_MAP[fromId];
  const to = BASE_NODE_MAP[toId];
  const start = new THREE.Vector3(...latLngToVec3(from.lat, from.lng, ARC_RADIUS));
  const end = new THREE.Vector3(...latLngToVec3(to.lat, to.lng, ARC_RADIUS));
  const angle = start.angleTo(end);
  const control = start
    .clone()
    .add(end)
    .normalize()
    .multiplyScalar(ARC_RADIUS + 0.22 + angle * 0.56);
  return new THREE.QuadraticBezierCurve3(start, control, end);
}

const LAND_GEOMETRY = buildLandGeometry();
const GRATICULE_GEOMETRY = buildGraticuleGeometry();
const STAR_GEOMETRY = buildStarGeometry();
const ORBIT_GEOMETRY_LARGE = buildRingGeometry(2.48);
const ORBIT_GEOMETRY_SMALL = buildRingGeometry(2.35);

const TMP_WORLD = new THREE.Vector3();
const TMP_VIEW = new THREE.Vector3();
const TMP_NORMAL = new THREE.Vector3();
const TMP_LABEL = new THREE.Vector3();
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);

function shortestAngle(diff: number): number {
  return Math.atan2(Math.sin(diff), Math.cos(diff));
}

function supportsWebGL(): boolean {
  try {
    const probe = document.createElement("canvas");
    return Boolean(probe.getContext("webgl2") ?? probe.getContext("webgl"));
  } catch {
    return false;
  }
}

export function GlobeScene(props: GlobeSceneProps) {
  const [webglReady] = useState(supportsWebGL);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const labelElsRef = useRef<Map<string, HTMLDivElement>>(new Map());

  if (!webglReady) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#04080d] px-6 text-center">
        <p className="max-w-xs font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
          WebGL is unavailable — enable hardware acceleration to view the live
          mesh.
        </p>
      </div>
    );
  }

  const selected = props.nodes.find((node) => node.id === props.selectedId);
  const activeHoveredId =
    hoveredId && props.nodes.some((node) => node.id === hoveredId)
      ? hoveredId
      : null;
  const labelNodes = props.nodes.filter(
    (node) => node.id === props.selectedId || node.id === activeHoveredId,
  );

  return (
    <div
      className={`absolute inset-0 touch-pan-y select-none ${
        activeHoveredId
          ? "cursor-pointer"
          : "cursor-grab active:cursor-grabbing"
      }`}
    >
      <Canvas
        dpr={[1, 1.75]}
        camera={{
          position: [0, 0, 7],
          fov: CAMERA_FOV,
          near: 0.1,
          far: 100,
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        fallback={
          <div className="flex h-full w-full items-center justify-center bg-[#04080d] px-6 text-center">
            <p className="max-w-xs font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
              WebGL is unavailable — enable hardware acceleration to view the
              live mesh.
            </p>
          </div>
        }
      >
        <GlobeContents
          {...props}
          focusLat={selected?.lat ?? null}
          focusLng={selected?.lng ?? null}
          hoveredId={activeHoveredId}
          onHover={setHoveredId}
          labelElsRef={labelElsRef}
        />
      </Canvas>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        {labelNodes.map((node) => {
          const isSelected = node.id === props.selectedId;
          const statusColor = node.status === "active" ? "#00f0ff" : "#f5a524";
          return (
            <div
              key={node.id}
              ref={(element) => {
                if (element) labelElsRef.current.set(node.id, element);
                else labelElsRef.current.delete(node.id);
              }}
              style={{ opacity: 0, visibility: "hidden" }}
              className="absolute left-0 top-0 will-change-transform"
            >
              <div
                className={`flex items-center gap-2 whitespace-nowrap rounded-lg border px-2.5 py-1.5 font-mono text-[10px] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.9)] backdrop-blur-xl ${
                  isSelected
                    ? "border-emerald-300/35 bg-[#03110f]/92 text-emerald-50"
                    : "border-cyan-300/30 bg-[#031019]/92 text-cyan-50"
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: statusColor }}
                />
                <span className="font-semibold tracking-[0.12em] text-white">
                  {node.city.toUpperCase()}
                </span>
                <span className="text-slate-500">·</span>
                <span
                  className={isSelected ? "text-emerald-200" : "text-cyan-100"}
                >
                  {node.latencyMs.toFixed(1)} ms
                </span>
                {isSelected ? (
                  <span className="ml-0.5 rounded bg-emerald-300/10 px-1.5 py-0.5 text-[8px] uppercase tracking-[0.14em] text-emerald-300">
                    Selected
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface GlobeContentsProps extends GlobeSceneProps {
  focusLat: number | null;
  focusLng: number | null;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  labelElsRef: RefObject<Map<string, HTMLDivElement>>;
}

function GlobeContents({
  nodes,
  selectedId,
  onSelect,
  spikeSignal,
  isSpiking,
  autoRotate,
  focusKey,
  focusLat,
  focusLng,
  hoveredId,
  onHover,
  labelElsRef,
}: GlobeContentsProps) {
  const outerRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const dragMovedRef = useRef(false);
  const autoRotateRef = useRef(autoRotate);
  const { gl } = useThree();

  const controls = useRef({
    yaw: 0.26,
    pitch: 0.16,
    targetYaw: null as number | null,
    targetPitch: 0.16,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    if (focusLat === null || focusLng === null) return;
    const state = controls.current;
    state.targetYaw = focusLng * DEG2RAD - Math.PI / 2;
    state.targetPitch = clamp(focusLat * DEG2RAD * 0.55, -0.5, 0.5);
    state.velYaw = 0;
    state.velPitch = 0;
  }, [selectedId, focusKey, focusLat, focusLng]);

  useEffect(() => {
    const canvas = gl.domElement;
    const state = controls.current;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      state.dragging = true;
      state.startX = event.clientX;
      state.startY = event.clientY;
      state.lastX = event.clientX;
      state.lastY = event.clientY;
      state.velYaw = 0;
      state.velPitch = 0;
      state.targetYaw = null;
      dragMovedRef.current = false;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture can fail when the pointer is already released.
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!state.dragging) return;
      const dx = event.clientX - state.lastX;
      const dy = event.clientY - state.lastY;
      state.lastX = event.clientX;
      state.lastY = event.clientY;
      if (
        Math.hypot(event.clientX - state.startX, event.clientY - state.startY) >
        4
      ) {
        dragMovedRef.current = true;
      }
      state.velYaw = dx * DRAG_SENSITIVITY;
      state.velPitch = dy * DRAG_SENSITIVITY * 0.8;
      state.yaw += state.velYaw;
      state.pitch = clamp(state.pitch + state.velPitch, -PITCH_LIMIT, PITCH_LIMIT);
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!state.dragging) return;
      state.dragging = false;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      window.setTimeout(() => {
        dragMovedRef.current = false;
      }, 0);
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerUp);

    return () => {
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [gl]);

  useFrame((cameraState, delta) => {
    const state = controls.current;
    const dt = Math.min(delta, 0.05);
    let { yaw, pitch } = state;
    const { camera, size } = cameraState;

    if (!state.dragging) {
      if (state.targetYaw !== null) {
        const diff = shortestAngle(state.targetYaw - yaw);
        const blend = 1 - Math.exp(-dt * 4.3);
        yaw += diff * blend;
        pitch += (state.targetPitch - pitch) * blend;
        if (Math.abs(diff) < 0.002 && Math.abs(state.targetPitch - pitch) < 0.002) {
          state.targetYaw = null;
        }
      } else {
        if (Math.abs(state.velYaw) > 0.00005 || Math.abs(state.velPitch) > 0.00005) {
          yaw += state.velYaw;
          pitch = clamp(pitch + state.velPitch, -PITCH_LIMIT, PITCH_LIMIT);
          const decay = Math.pow(0.0025, dt);
          state.velYaw *= decay;
          state.velPitch *= decay;
        }
        if (autoRotateRef.current) {
          yaw += (selectedId ? HOLD_ROTATE_SPEED : AUTO_ROTATE_SPEED) * dt;
        }
      }
    }

    state.yaw = yaw;
    state.pitch = pitch;
    if (spinRef.current) spinRef.current.rotation.y = yaw;
    if (outerRef.current) outerRef.current.rotation.x = pitch;

    const labels = labelElsRef.current;
    if (!labels || labels.size === 0) return;

    for (const node of nodes) {
      const element = labels.get(node.id);
      if (!element) continue;
      TMP_LABEL.set(...latLngToVec3(node.lat, node.lng, MARKER_RADIUS));
      TMP_LABEL.applyAxisAngle(Y_AXIS, yaw);
      TMP_LABEL.applyAxisAngle(X_AXIS, pitch);
      TMP_NORMAL.copy(TMP_LABEL).normalize();
      TMP_VIEW.copy(camera.position).sub(TMP_LABEL).normalize();
      const facing = TMP_NORMAL.dot(TMP_VIEW) > 0.07;
      if (!facing) {
        element.style.opacity = "0";
        element.style.visibility = "hidden";
        continue;
      }
      TMP_LABEL.project(camera);
      const x = (TMP_LABEL.x * 0.5 + 0.5) * size.width;
      const y = (-TMP_LABEL.y * 0.5 + 0.5) * size.height;
      element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, calc(-100% - 18px))`;
      element.style.opacity = "1";
      element.style.visibility = "visible";
    }
  });

  const visibleIdsKey = nodes.map((node) => node.id).join("|");
  const arcs = useMemo(() => {
    const ids = visibleIdsKey ? visibleIdsKey.split("|") : [];
    const activeIds = new Set(ids);
    const list: Array<{
      key: string;
      from: string;
      to: string;
      selected: boolean;
    }> = [];

    for (const [from, to] of BASE_LINKS) {
      if (activeIds.has(from) && activeIds.has(to)) {
        list.push({ key: `base-${from}-${to}`, from, to, selected: false });
      }
    }
    if (selectedId && activeIds.has(selectedId)) {
      for (const id of ids) {
        if (id !== selectedId) {
          list.push({
            key: `selected-${selectedId}-${id}`,
            from: selectedId,
            to: id,
            selected: true,
          });
        }
      }
    }
    return list;
  }, [visibleIdsKey, selectedId]);

  return (
    <>
      <CameraRig />
      <Stars autoRotate={autoRotate} />
      <GlowHalo />

      <group ref={outerRef}>
        <group ref={spinRef}>
          <GlobeBody />
          <LandDots />
          <Graticule />
          <PulseField nodes={nodes} spikeSignal={spikeSignal} />

          {arcs.map((arc, index) => (
            <RouteArc
              key={arc.key}
              fromId={arc.from}
              toId={arc.to}
              selected={arc.selected}
              index={index}
              isSpiking={isSpiking}
            />
          ))}

          {nodes.map((node) => (
            <NodeMarker
              key={node.id}
              node={node}
              selected={node.id === selectedId}
              hovered={node.id === hoveredId}
              onHover={onHover}
              onSelect={onSelect}
              dragMovedRef={dragMovedRef}
            />
          ))}
        </group>
      </group>

      <OrbitRings autoRotate={autoRotate} />
    </>
  );
}

function CameraRig() {
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const halfFov = (CAMERA_FOV * DEG2RAD) / 2;
    const z = clamp(
      2.42 / (Math.tan(halfFov) * Math.max(0.55, Math.min(1, aspect))),
      6.3,
      10.2,
    );
    camera.position.set(0, 0, z);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  return null;
}

function Stars({ autoRotate }: { autoRotate: boolean }) {
  const ref = useRef<THREE.Points>(null);
  useFrame((_, delta) => {
    if (autoRotate && ref.current) {
      ref.current.rotation.z += Math.min(delta, 0.05) * 0.008;
    }
  });
  return (
    <points ref={ref} geometry={STAR_GEOMETRY} frustumCulled={false}>
      <pointsMaterial
        color="#a5dcf4"
        size={0.075}
        sizeAttenuation
        transparent
        opacity={0.5}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

function GlowHalo() {
  const texture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const gradient = context.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2,
    );
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(0.42, "rgba(0,0,0,0)");
    gradient.addColorStop(0.58, "rgba(0,190,255,0.16)");
    gradient.addColorStop(0.7, "rgba(0,220,255,0.2)");
    gradient.addColorStop(0.84, "rgba(16,185,129,0.07)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    const next = new THREE.CanvasTexture(canvas);
    next.colorSpace = THREE.SRGBColorSpace;
    return next;
  }, []);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  if (!texture) return null;

  return (
    <sprite position={[0, 0, -0.6]} scale={[5.55, 5.55, 1]}>
      <spriteMaterial
        map={texture}
        transparent
        opacity={0.9}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </sprite>
  );
}

function GlobeBody() {
  return (
    <mesh>
      <sphereGeometry args={[GLOBE_RADIUS - 0.012, 72, 72]} />
      <shaderMaterial
        vertexShader={BASE_VERTEX_SHADER}
        fragmentShader={BASE_FRAGMENT_SHADER}
      />
    </mesh>
  );
}

function LandDots() {
  return (
    <points geometry={LAND_GEOMETRY} frustumCulled={false}>
      <pointsMaterial
        color="#4fdcff"
        size={0.019}
        sizeAttenuation
        transparent
        opacity={0.86}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

function Graticule() {
  return (
    <lineSegments geometry={GRATICULE_GEOMETRY} frustumCulled={false}>
      <lineBasicMaterial
        color="#2c9dbb"
        transparent
        opacity={0.17}
        depthWrite={false}
        toneMapped={false}
      />
    </lineSegments>
  );
}

interface OrbitRingsProps {
  autoRotate: boolean;
}

function OrbitRings({ autoRotate }: OrbitRingsProps) {
  return (
    <>
      <group rotation={[1.22, 0.12, 0.34]}>
        <lineSegments geometry={ORBIT_GEOMETRY_LARGE}>
          <lineBasicMaterial
            color="#2a8aa4"
            transparent
            opacity={0.26}
            depthWrite={false}
            toneMapped={false}
          />
        </lineSegments>
        <Satellite
          radius={2.48}
          speed={0.24}
          offset={0.5}
          color="#67e8f9"
          autoRotate={autoRotate}
        />
        <Satellite
          radius={2.48}
          speed={0.24}
          offset={3.6}
          color="#34d399"
          autoRotate={autoRotate}
        />
      </group>
      <group rotation={[-1.16, -0.24, -0.52]}>
        <lineSegments geometry={ORBIT_GEOMETRY_SMALL}>
          <lineBasicMaterial
            color="#1f6f88"
            transparent
            opacity={0.22}
            depthWrite={false}
            toneMapped={false}
          />
        </lineSegments>
        <Satellite
          radius={2.35}
          speed={-0.18}
          offset={1.8}
          color="#5eead4"
          autoRotate={autoRotate}
        />
      </group>
    </>
  );
}

interface SatelliteProps {
  radius: number;
  speed: number;
  offset: number;
  color: string;
  autoRotate: boolean;
}

function Satellite({ radius, speed, offset, color, autoRotate }: SatelliteProps) {
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const angle = offset + (autoRotate ? clock.elapsedTime * speed : 0);
    ref.current.position.set(
      Math.cos(angle) * radius,
      0,
      Math.sin(angle) * radius,
    );
  });

  return (
    <group
      ref={ref}
      position={[Math.cos(offset) * radius, 0, Math.sin(offset) * radius]}
    >
      <mesh>
        <sphereGeometry args={[0.032, 12, 12]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.085, 12, 12]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

interface RouteArcProps {
  fromId: string;
  toId: string;
  selected: boolean;
  index: number;
  isSpiking: boolean;
}

function RouteArc({ fromId, toId, selected, index, isSpiking }: RouteArcProps) {
  const curve = useMemo(() => buildArcCurve(fromId, toId), [fromId, toId]);
  const points = useMemo(
    () => curve.getPoints(selected ? 54 : 34),
    [curve, selected],
  );
  const packetRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!selected || !packetRef.current) return;
    const speed = (0.2 + (index % 4) * 0.032) * (isSpiking ? 1.85 : 1);
    const t = (clock.elapsedTime * speed + index * 0.173) % 1;
    curve.getPoint(t, packetRef.current.position);
  });

  return (
    <>
      <Line
        points={points}
        color={selected ? "#34dcf7" : "#1d7e9a"}
        lineWidth={selected ? 1.25 : 0.9}
        transparent
        opacity={selected ? 0.5 : 0.26}
        depthWrite={false}
        toneMapped={false}
      />
      {selected ? (
        <group ref={packetRef}>
          <mesh>
            <sphereGeometry args={[0.026, 10, 10]} />
            <meshBasicMaterial color="#d9fdff" toneMapped={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.07, 10, 10]} />
            <meshBasicMaterial
              color="#34dcf7"
              transparent
              opacity={0.25}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        </group>
      ) : null}
    </>
  );
}

interface NodeMarkerProps {
  node: HubNode;
  selected: boolean;
  hovered: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  dragMovedRef: RefObject<boolean>;
}

function NodeMarker({
  node,
  selected,
  hovered,
  onHover,
  onSelect,
  dragMovedRef,
}: NodeMarkerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const arcRef = useRef<THREE.Mesh>(null);
  const facingRef = useRef(true);

  const position = useMemo(
    () => new THREE.Vector3(...latLngToVec3(node.lat, node.lng, MARKER_RADIUS)),
    [node.lat, node.lng],
  );
  const quaternion = useMemo(
    () =>
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        position.clone().normalize(),
      ),
    [position],
  );

  useFrame(({ camera, clock }) => {
    const group = groupRef.current;
    if (!group) return;

    group.getWorldPosition(TMP_WORLD);
    TMP_NORMAL.copy(TMP_WORLD).normalize();
    TMP_VIEW.copy(camera.position).sub(TMP_WORLD).normalize();
    const isFront = TMP_NORMAL.dot(TMP_VIEW) > 0.07;

    if (isFront !== facingRef.current) {
      facingRef.current = isFront;
      if (!isFront && hovered) onHover(null);
    }
    group.visible = isFront;

    if (!isFront) return;

    const time = clock.elapsedTime;
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.1 + node.lng * 0.08 + node.lat * 0.05);

    if (ringRef.current) {
      const baseScale = selected ? 1.38 : hovered ? 1.2 : 0.95;
      ringRef.current.scale.setScalar(baseScale + pulse * 0.16);
      const material = ringRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = selected ? 0.95 : hovered ? 0.85 : 0.42 + pulse * 0.2;
    }
    if (arcRef.current) {
      arcRef.current.rotation.z = time * 0.9;
    }
  });

  const statusColor = node.status === "active" ? "#00f0ff" : "#f5a524";
  const ringColor = selected ? "#34d399" : statusColor;

  const handlePointerOver = (event: { stopPropagation: () => void; nativeEvent: PointerEvent }) => {
    event.stopPropagation();
    if (!facingRef.current) return;
    if (event.nativeEvent.pointerType === "touch") return;
    onHover(node.id);
  };

  const handlePointerOut = () => {
    onHover(null);
  };

  const handleClick = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    if (!facingRef.current || dragMovedRef.current) return;
    onSelect(node.id);
  };

  return (
    <group ref={groupRef} position={position} quaternion={quaternion}>
      {/* Large invisible hit target so small markers stay easy to click. */}
      <mesh
        position={[0, 0, 0.06]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <sphereGeometry args={[0.15, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* Tether down to the surface */}
      <mesh position={[0, 0, 0.022]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.05, 6]} />
        <meshBasicMaterial color={ringColor} transparent opacity={0.6} toneMapped={false} />
      </mesh>

      {/* Pulsing outer ring */}
      <mesh ref={ringRef} position={[0, 0, 0.06]}>
        <ringGeometry args={[0.062, 0.077, 40]} />
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* Selected halo arc */}
      {selected ? (
        <>
          <mesh position={[0, 0, 0.054]}>
            <ringGeometry args={[0.1, 0.112, 48]} />
            <meshBasicMaterial
              color="#34d399"
              transparent
              opacity={0.24}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
          <mesh ref={arcRef} position={[0, 0, 0.058]}>
            <ringGeometry args={[0.125, 0.137, 48, 1, 0, Math.PI * 1.35]} />
            <meshBasicMaterial
              color="#7dfbe0"
              transparent
              opacity={0.92}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        </>
      ) : null}

      {/* Soft halo */}
      <mesh position={[0, 0, 0.06]}>
        <sphereGeometry args={[selected ? 0.12 : 0.09, 16, 16]} />
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={selected ? 0.28 : 0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* Core */}
      <mesh
        position={[0, 0, 0.06]}
        scale={selected ? 1.48 : hovered ? 1.25 : 1}
      >
        <sphereGeometry args={[0.032, 16, 16]} />
        <meshBasicMaterial
          color={selected ? "#ecfffb" : statusColor}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

interface WaveRing {
  origin: THREE.Vector3;
  u: THREE.Vector3;
  v: THREE.Vector3;
  start: number;
  duration: number;
  maxAngle: number;
  color: [number, number, number];
  strength: number;
}

const WAVE_SEGMENTS = 72;
const MAX_WAVES = 16;

function PulseField({
  nodes,
  spikeSignal,
}: {
  nodes: HubNode[];
  spikeSignal: number;
}) {
  const { clock } = useThree();
  const wavesRef = useRef<WaveRing[]>([]);
  const handledSignalRef = useRef(0);
  const geometry = useMemo(() => {
    const next = new THREE.BufferGeometry();
    const position = new THREE.BufferAttribute(
      new Float32Array(MAX_WAVES * WAVE_SEGMENTS * 2 * 3),
      3,
    );
    const color = new THREE.BufferAttribute(
      new Float32Array(MAX_WAVES * WAVE_SEGMENTS * 2 * 3),
      3,
    );
    position.setUsage(THREE.DynamicDrawUsage);
    color.setUsage(THREE.DynamicDrawUsage);
    next.setAttribute("position", position);
    next.setAttribute("color", color);
    next.setDrawRange(0, 0);
    return next;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    if (spikeSignal === 0 || spikeSignal === handledSignalRef.current) return;
    handledSignalRef.current = spikeSignal;
    const now = clock.elapsedTime;
    const nextWaves: WaveRing[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3(1, 0, 0);

    nodes.slice(0, 8).forEach((node, nodeIndex) => {
      const origin = new THREE.Vector3(
        ...latLngToVec3(node.lat, node.lng, 1),
      ).normalize();
      const reference = Math.abs(origin.y) > 0.9 ? side : up;
      const u = new THREE.Vector3().crossVectors(origin, reference).normalize();
      const v = new THREE.Vector3().crossVectors(origin, u).normalize();

      nextWaves.push({
        origin,
        u,
        v,
        start: now + nodeIndex * 0.11,
        duration: 2.1,
        maxAngle: 2.55,
        color: [0.0, 0.8, 1.0],
        strength: 1.0,
      });
      nextWaves.push({
        origin,
        u,
        v,
        start: now + nodeIndex * 0.11 + 0.36,
        duration: 1.7,
        maxAngle: 1.9,
        color: [0.08, 0.94, 0.64],
        strength: 0.8,
      });
    });
    wavesRef.current = nextWaves;
  }, [spikeSignal, nodes, clock]);

  useFrame(() => {
    const waves = wavesRef.current;
    const position = geometry.getAttribute("position") as THREE.BufferAttribute;
    const color = geometry.getAttribute("color") as THREE.BufferAttribute;
    if (!(position.array instanceof Float32Array) || !(color.array instanceof Float32Array)) {
      return;
    }
    const posArray = position.array;
    const colArray = color.array;
    const elapsed = clock.elapsedTime;
    let segmentIndex = 0;

    for (const wave of waves) {
      const t = (elapsed - wave.start) / wave.duration;
      if (t < 0 || t >= 1) continue;

      const eased = 1 - Math.pow(1 - t, 2.3);
      const theta = 0.035 + eased * wave.maxAngle;
      const sinTheta = Math.sin(theta);
      const cosTheta = Math.cos(theta);
      const fade = Math.pow(1 - t, 1.55) * wave.strength;
      const r = wave.color[0] * fade;
      const g = wave.color[1] * fade;
      const b = wave.color[2] * fade;
      const { origin, u, v } = wave;

      for (let j = 0; j < WAVE_SEGMENTS; j++) {
        const phi0 = (j / WAVE_SEGMENTS) * TWO_PI;
        const phi1 = ((j + 1) / WAVE_SEGMENTS) * TWO_PI;
        const cos0 = Math.cos(phi0);
        const sin0 = Math.sin(phi0);
        const cos1 = Math.cos(phi1);
        const sin1 = Math.sin(phi1);

        const dir0x = u.x * cos0 + v.x * sin0;
        const dir0y = u.y * cos0 + v.y * sin0;
        const dir0z = u.z * cos0 + v.z * sin0;
        const dir1x = u.x * cos1 + v.x * sin1;
        const dir1y = u.y * cos1 + v.y * sin1;
        const dir1z = u.z * cos1 + v.z * sin1;

        const base = segmentIndex * 6;
        posArray[base] = (origin.x * cosTheta + dir0x * sinTheta) * WAVE_RADIUS;
        posArray[base + 1] = (origin.y * cosTheta + dir0y * sinTheta) * WAVE_RADIUS;
        posArray[base + 2] = (origin.z * cosTheta + dir0z * sinTheta) * WAVE_RADIUS;
        posArray[base + 3] = (origin.x * cosTheta + dir1x * sinTheta) * WAVE_RADIUS;
        posArray[base + 4] = (origin.y * cosTheta + dir1y * sinTheta) * WAVE_RADIUS;
        posArray[base + 5] = (origin.z * cosTheta + dir1z * sinTheta) * WAVE_RADIUS;

        colArray[base] = r;
        colArray[base + 1] = g;
        colArray[base + 2] = b;
        colArray[base + 3] = r;
        colArray[base + 4] = g;
        colArray[base + 5] = b;
        segmentIndex++;
      }
    }

    geometry.setDrawRange(0, segmentIndex * 2);
    position.needsUpdate = true;
    color.needsUpdate = true;
  });

  return (
    <lineSegments geometry={geometry} frustumCulled={false} renderOrder={3}>
      <lineBasicMaterial
        vertexColors
        transparent
        opacity={1}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </lineSegments>
  );
}
