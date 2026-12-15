import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Plane,
  RotateCcw,
  Timer,
  Volume2,
} from 'lucide-react';
import {
  PLANE_WEIGHT,
  TAKEOFF_SPEED,
  getRelativeDirectionCue,
  stepAeroplaneForces,
  stepMissionCountdown,
  type AeroplaneState,
  type FlightPhase,
} from '../game/townAndFlightLogic';
import {
  addDaylightSkyAndSun,
  afterDraw,
  createAsphaltTexture,
  createContactShadowTexture,
  createGrassTexture,
  detectSoftwareWebGL,
  setupStudioSceneAndRenderer,
} from '../three/webglUtils';
import { build3DLandmarkBuilding, buildReal3DVehicle } from '../three/vehicleModels3D';
import { nativeVoice } from '../utils/nativeVoice';
import { soundFx } from '../utils/soundFx';

type VehicleChoice = 'car' | 'motorbike' | 'bicycle' | 'tuk-tuk' | 'aeroplane';

interface MissionTarget3D {
  id: string;
  landmark: string;
  imperativeCue: string;
  ruleReminder: string;
  x: number;
  z: number;
  color: number;
}

// Strictly non-compass directions (go straight, turn left, turn right, turn around, stop)
const TOWN_MISSIONS_3D: MissionTarget3D[] = [
  {
    id: 'm1',
    landmark: 'Park',
    imperativeCue: 'Go straight ahead, then turn left to the Park!',
    ruleReminder: 'You must watch for pedestrians at zebra crossings.',
    x: 52,
    z: -28,
    color: 0x059669,
  },
  {
    id: 'm2',
    landmark: 'Train Station',
    imperativeCue: 'Turn left and go straight ahead to the Train Station!',
    ruleReminder: 'You mustn’t wander off in crowded stations.',
    x: -52,
    z: -28,
    color: 0x2563eb,
  },
  {
    id: 'm3',
    landmark: 'School',
    imperativeCue: 'Turn left, go straight, then turn left to the School!',
    ruleReminder: 'You must stop at red traffic lights.',
    x: 52,
    z: 28,
    color: 0xf59e0b,
  },
  {
    id: 'm4',
    landmark: 'Library',
    imperativeCue: 'Turn right and go straight ahead to the Library!',
    ruleReminder: 'You must wear a seatbelt or helmet.',
    x: -52,
    z: 28,
    color: 0x7c3aed,
  },
  {
    id: 'm5',
    landmark: 'Harbour Pier',
    imperativeCue: 'Final Stop: Turn toward the pier and stop at the Harbour Pier!',
    ruleReminder: 'You must be responsible and careful.',
    x: 0,
    z: 35,
    color: 0x0284c7,
  },
];

interface PatrolHazard3D {
  mesh: THREE.Group;
  x: number;
  z: number;
  vx: number;
  vz: number;
  halfW: number;
  halfD: number;
  kind: 'bus' | 'tram' | 'pedestrian';
  minBound: number;
  maxBound: number;
  axis: 'x' | 'z';
}

interface CoinStar3D {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  taken: boolean;
}

interface BurstParticle3D {
  mesh: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface Stage6TownDash3DProps {
  paused: boolean;
  onAward: (points: number) => void;
  onEndGame: (summary: { won: boolean; score: number; missionsCleared: number; heartsLeft: number }) => void;
  resetSignal: number;
}

const MAX_BURST_PARTICLES = 28;
const WORLD_HALF_X = 82;
const WORLD_HALF_Z = 60;
const MISSION_TIME_SEC = 15.0;

function createArrowMesh(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 8), mat);
  shaft.position.y = 0.5;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 10), mat);
  head.position.y = 1.2;
  g.add(shaft, head);
  return g;
}

export function Stage6TownDash3D({
  paused,
  onAward,
  onEndGame,
  resetSignal,
}: Stage6TownDash3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const onAwardRef = useRef(onAward);
  onAwardRef.current = onAward;
  const onEndGameRef = useRef(onEndGame);
  onEndGameRef.current = onEndGame;

  const [vehicle, setVehicle] = useState<VehicleChoice>('car');
  const vehicleRef = useRef<VehicleChoice>('car');
  vehicleRef.current = vehicle;

  const [camMode, setCamMode] = useState<'chase' | 'overhead'>('chase');
  const camModeRef = useRef<'chase' | 'overhead'>('chase');
  camModeRef.current = camMode;

  const [hud, setHud] = useState({
    score: 0,
    hearts: 3,
    missionIdx: 0,
    speed: 0,
    timeLeft: MISSION_TIME_SEC,
    relativeCue: 'Go straight!' as string,
    lightState: 'GO' as 'GO' | 'WAIT' | 'STOP',
    alertText: TOWN_MISSIONS_3D[0].imperativeCue,
    isPlane: false,
    altitude: 0,
    throttlePct: 0,
    thrust: 0,
    drag: 0,
    lift: 0,
    weight: PLANE_WEIGHT,
    flightPhase: 'parked' as FlightPhase,
  });

  const keysHeld = useRef<Set<string>>(new Set());
  const hornJustPressed = useRef(false);
  const swapVehicleFnRef = useRef<((v: VehicleChoice) => void) | null>(null);
  const resetFnRef = useRef<(() => void) | null>(null);

  const simRef = useRef({
    px: -26,
    pz: 0,
    speed: 0,
    yaw: 0, // 0 faces forward along +X
    hearts: 3,
    score: 0,
    missionIdx: 0,
    timeLeft: MISSION_TIME_SEC,
    invulnTimer: 1.6,
    hitstop: 0,
    trauma: 0,
    lightTimer: 0,
    lightState: 'GO' as 'GO' | 'WAIT' | 'STOP',
    ended: false,
    redLightCooldown: 0,
    lastHudSync: 0,
    plane: {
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
    } as AeroplaneState,
  });

  useEffect(() => {
    swapVehicleFnRef.current?.(vehicle);
  }, [vehicle]);

  useEffect(() => {
    resetFnRef.current?.();
  }, [resetSignal]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' ', 'e', 'q'].includes(k)) {
        e.preventDefault();
        if (k === ' ' && !keysHeld.current.has(' ') && vehicleRef.current !== 'aeroplane') {
          hornJustPressed.current = true;
        }
        keysHeld.current.add(k);
      } else if (k === 'c') {
        setCamMode((m) => (m === 'chase' ? 'overhead' : 'chase'));
      } else if (k === 'r') {
        resetFnRef.current?.();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.current.delete(e.key.toLowerCase());
    };
    const clearInputs = () => {
      keysHeld.current.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const { renderer, scene, envTexture } = setupStudioSceneAndRenderer(container, isSoftwareGl);
    addDaylightSkyAndSun(scene, isSoftwareGl, 92);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.density = 0.0038;
    }

    const camera = new THREE.PerspectiveCamera(
      54,
      (container.clientWidth || 960) / (container.clientHeight || 520),
      0.3,
      520
    );
    camera.position.set(-37, 6.4, 0);
    camera.lookAt(-18, 1.2, 0);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const grassTex = createGrassTexture(maxAniso);
    grassTex.repeat.set(40, 40);
    const roadTex = createAsphaltTexture(maxAniso, true);
    const roadCrossTex = createAsphaltTexture(maxAniso, false);
    const shadowTex = createContactShadowTexture();

    const disposables: { dispose: () => void }[] = [
      envTexture,
      grassTex,
      roadTex,
      roadCrossTex,
      shadowTex,
    ];

    // Expanded real-life terrain fading smoothly to horizon fog
    const groundGeo = new THREE.PlaneGeometry(480, 480);
    const groundMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    disposables.push(groundGeo, groundMat);

    // 3 Wide East-West Boulevards at Z = -28, 0, +28 (8m wide x 156m long)
    const ewRoadTex = roadTex.clone();
    ewRoadTex.needsUpdate = true;
    ewRoadTex.repeat.set(1, 22);
    disposables.push(ewRoadTex);
    const ewRoadMat = new THREE.MeshStandardMaterial({ map: ewRoadTex, roughness: 0.85 });
    const ewRoadGeo = new THREE.PlaneGeometry(8.2, 156);
    disposables.push(ewRoadGeo, ewRoadMat);

    [-28, 0, 28].forEach((rz) => {
      const road = new THREE.Mesh(ewRoadGeo, ewRoadMat);
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = Math.PI / 2;
      road.position.set(0, 0.02, rz);
      road.receiveShadow = true;
      scene.add(road);
    });

    // 3 Wide North-South Avenues at X = -52, 0, +52 (8m wide x 104m long)
    const nsRoadTex = roadTex.clone();
    nsRoadTex.needsUpdate = true;
    nsRoadTex.repeat.set(1, 14);
    disposables.push(nsRoadTex);
    const nsRoadMat = new THREE.MeshStandardMaterial({ map: nsRoadTex, roughness: 0.85 });
    const nsRoadGeo = new THREE.PlaneGeometry(8.2, 104);
    disposables.push(nsRoadGeo, nsRoadMat);

    [-52, 0, 52].forEach((rx) => {
      const road = new THREE.Mesh(nsRoadGeo, nsRoadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(rx, 0.025, 0);
      road.receiveShadow = true;
      scene.add(road);
    });

    // Clean intersection patches
    const crossGeo = new THREE.PlaneGeometry(8.4, 8.4);
    const crossMat = new THREE.MeshStandardMaterial({ map: roadCrossTex, roughness: 0.85 });
    disposables.push(crossGeo, crossMat);
    [-52, 0, 52].forEach((ix) => {
      [-28, 0, 28].forEach((iz) => {
        const patch = new THREE.Mesh(crossGeo, crossMat);
        patch.rotation.x = -Math.PI / 2;
        patch.position.set(ix, 0.03, iz);
        scene.add(patch);
      });
    });

    // Concrete sidewalk curb blocks along the 4 inner city blocks
    const curbGeo = new THREE.BoxGeometry(40, 0.22, 18);
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.88 });
    disposables.push(curbGeo, curbMat);
    [
      [-26, -14],
      [26, -14],
      [-26, 14],
      [26, 14],
    ].forEach(([bx, bz]) => {
      const pad = new THREE.Mesh(curbGeo, curbMat);
      pad.position.set(bx, 0.11, bz);
      pad.receiveShadow = true;
      scene.add(pad);
    });

    // Instanced real-life city houses/shops on the 4 city blocks
    const houseCoords: [number, number, number, number][] = [
      [-36, -14, 7.5, 0x3b82f6],
      [-26, -14, 10.2, 0xeab308],
      [-16, -14, 6.8, 0xef4444],
      [16, -14, 8.5, 0x10b981],
      [26, -14, 11.0, 0x6366f1],
      [36, -14, 7.2, 0xf97316],
      [-36, 14, 8.8, 0x0ea5e9],
      [-26, 14, 6.5, 0xec4899],
      [-16, 14, 9.6, 0x8b5cf6],
      [16, 14, 7.4, 0x14b8a6],
      [26, 14, 10.5, 0xf59e0b],
      [36, 14, 8.0, 0x2563eb],
    ];
    const bldgBodyGeo = new THREE.BoxGeometry(6.8, 1, 8.5);
    const bldgBodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
    const bldgRoofGeo = new THREE.BoxGeometry(7.2, 0.7, 8.9);
    const bldgRoofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    const bodyInst = new THREE.InstancedMesh(bldgBodyGeo, bldgBodyMat, houseCoords.length);
    const roofInst = new THREE.InstancedMesh(bldgRoofGeo, bldgRoofMat, houseCoords.length);
    const dummy = new THREE.Object3D();
    houseCoords.forEach(([hx, hz, hh, col], i) => {
      dummy.position.set(hx, hh / 2 + 0.2, hz);
      dummy.scale.set(1, hh, 1);
      dummy.updateMatrix();
      bodyInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(hx, hh + 0.55, hz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      roofInst.setMatrixAt(i, dummy.matrix);
      roofInst.setColorAt(i, new THREE.Color(col));
    });
    bodyInst.instanceMatrix.needsUpdate = true;
    roofInst.instanceMatrix.needsUpdate = true;
    if (roofInst.instanceColor) roofInst.instanceColor.needsUpdate = true;
    bodyInst.computeBoundingSphere();
    roofInst.computeBoundingSphere();
    scene.add(bodyInst, roofInst);
    disposables.push(bldgBodyGeo, bldgBodyMat, bldgRoofGeo, bldgRoofMat);

    // Airport Runway for Aeroplane Takeoff (Z = -48, X from -78 to +16)
    const runwayGeo = new THREE.PlaneGeometry(94, 11);
    const runwayMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const runway = new THREE.Mesh(runwayGeo, runwayMat);
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(-31, 0.03, -48);
    runway.receiveShadow = true;
    scene.add(runway);
    disposables.push(runwayGeo, runwayMat);

    // Runway white centerline & threshold stripes
    const rwMarkGeo = new THREE.PlaneGeometry(3.8, 0.5);
    const rwMarkMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    disposables.push(rwMarkGeo, rwMarkMat);
    for (let x = -72; x <= 10; x += 8) {
      const m = new THREE.Mesh(rwMarkGeo, rwMarkMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.04, -48);
      scene.add(m);
    }

    // Airport Control Tower & Terminal near runway start (-66, -59)
    const tower = build3DLandmarkBuilding('Airport', 0x0ea5e9, 7.5, 9.5, 6.0);
    tower.position.set(-64, 0, -58.5);
    scene.add(tower);

    // Zebra crossings at center intersection
    const stripeGeo = new THREE.PlaneGeometry(1.2, 0.56);
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    disposables.push(stripeGeo, stripeMat);
    [-4.8, 4.8].forEach((zx) => {
      for (let i = -3; i <= 3; i++) {
        const st = new THREE.Mesh(stripeGeo, stripeMat);
        st.rotation.x = -Math.PI / 2;
        st.position.set(zx, 0.035, i * 1.02);
        scene.add(st);
      }
    });

    // Harbour Water Channel along Z = +48
    const waterGeo = new THREE.PlaneGeometry(420, 20);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x2b8cbe,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 0.9,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.015, 48);
    scene.add(water);
    disposables.push(waterGeo, waterMat);

    const pierMesh = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.35, 9.0),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
    );
    pierMesh.position.set(0, 0.18, 37.5);
    scene.add(pierMesh);

    const mooredBoat = buildReal3DVehicle('boat', shadowTex);
    mooredBoat.position.set(7.5, 0.05, 44.0);
    mooredBoat.scale.setScalar(1.25);
    scene.add(mooredBoat);

    // Instanced Trees & Streetlights
    const treePositions: [number, number, number][] = [];
    for (let x = -84; x <= 84; x += 14) {
      treePositions.push([x, -36, 0.95 + ((Math.abs(x) % 5) * 0.06)]);
      if (Math.abs(x) > 12) treePositions.push([x, -7.5, 0.9]);
      if (Math.abs(x) > 12) treePositions.push([x, 7.5, 0.95]);
    }
    treePositions.push([46, -34, 1.15], [58, -34, 1.2], [58, -22, 1.05], [46, -22, 1.0]);

    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.0, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
    const crownGeo = new THREE.ConeGeometry(1.45, 3.0, 9);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
    const treePalette = [new THREE.Color(0x2f855a), new THREE.Color(0x38a169), new THREE.Color(0x276749)];
    treePositions.forEach(([tx, tz, sc], idx) => {
      dummy.position.set(tx, 1.0 * sc, tz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tx, 3.05 * sc, tz);
      dummy.updateMatrix();
      crownInst.setMatrixAt(idx, dummy.matrix);
      crownInst.setColorAt(idx, treePalette[idx % treePalette.length]);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    crownInst.computeBoundingSphere();
    scene.add(trunkInst, crownInst);
    disposables.push(trunkGeo, trunkMat, crownGeo, crownMat);

    // Streetlight poles along main avenues
    const lampCoords: [number, number][] = [
      [-40, -5], [-16, -5], [16, -5], [40, -5],
      [-40, 5], [-16, 5], [16, 5], [40, 5],
    ];
    const lampPostGeo = new THREE.CylinderGeometry(0.1, 0.14, 4.4, 8);
    const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.6 });
    const lampBulbGeo = new THREE.SphereGeometry(0.28, 8, 8);
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 0.8,
    });
    const postInst = new THREE.InstancedMesh(lampPostGeo, lampPostMat, lampCoords.length);
    const bulbInst = new THREE.InstancedMesh(lampBulbGeo, lampBulbMat, lampCoords.length);
    lampCoords.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 2.2, lz);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      postInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 4.45, lz);
      dummy.updateMatrix();
      bulbInst.setMatrixAt(i, dummy.matrix);
    });
    postInst.instanceMatrix.needsUpdate = true;
    bulbInst.instanceMatrix.needsUpdate = true;
    postInst.computeBoundingSphere();
    bulbInst.computeBoundingSphere();
    scene.add(postInst, bulbInst);
    disposables.push(lampPostGeo, lampPostMat, lampBulbGeo, lampBulbMat);

    // 5 Composite 3D Landmark Buildings
    TOWN_MISSIONS_3D.forEach((m) => {
      const b = build3DLandmarkBuilding(m.landmark, m.color, 7.6, 5.4, 5.4);
      const offsetZ = m.z < 0 ? -5.0 : 5.0;
      b.position.set(m.x, 0, m.z + offsetZ);
      if (m.z > 0) b.rotation.y = Math.PI;
      scene.add(b);
    });

    // Center Traffic Light Pole at (5.2, -5.2)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 });
    const poleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.8, 10), poleMat);
    poleMesh.position.set(5.2, 2.4, -5.2);
    const housingMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.1, 0.85), poleMat);
    housingMesh.position.set(5.2, 4.5, -5.2);
    scene.add(poleMesh, housingMesh);

    const redLampMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x000000 });
    const waitLampMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x000000 });
    const goLampMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.8 });
    const bulbGeo = new THREE.SphereGeometry(0.28, 12, 12);
    disposables.push(poleMat, bulbGeo, redLampMat, waitLampMat, goLampMat);

    const redBulb = new THREE.Mesh(bulbGeo, redLampMat);
    redBulb.position.set(5.2, 5.15, -4.75);
    const waitBulb = new THREE.Mesh(bulbGeo, waitLampMat);
    waitBulb.position.set(5.2, 4.5, -4.75);
    const goBulb = new THREE.Mesh(bulbGeo, goLampMat);
    goBulb.position.set(5.2, 3.85, -4.75);
    scene.add(redBulb, waitBulb, goBulb);

    // Active Mission Beacon Ring (Ground + Sky Waypoint Ring for Aeroplane mode!)
    const beaconGroup = new THREE.Group();
    const ringGeo = new THREE.TorusGeometry(2.8, 0.2, 12, 32);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.2,
    });
    const beaconRing = new THREE.Mesh(ringGeo, ringMat);
    beaconRing.rotation.x = Math.PI / 2;
    beaconRing.position.y = 0.25;

    const skyRingGeo = new THREE.TorusGeometry(4.2, 0.28, 12, 36);
    const skyRing = new THREE.Mesh(skyRingGeo, ringMat);
    skyRing.position.y = 10.5;

    const beamGeo = new THREE.CylinderGeometry(1.3, 1.3, 24, 18, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beaconBeam = new THREE.Mesh(beamGeo, beamMat);
    beaconBeam.position.y = 12.0;
    beaconGroup.add(beaconRing, skyRing, beaconBeam);
    beaconGroup.position.set(TOWN_MISSIONS_3D[0].x, 0, TOWN_MISSIONS_3D[0].z);
    scene.add(beaconGroup);
    disposables.push(ringGeo, skyRingGeo, ringMat, beamGeo, beamMat);

    // 8 Spinning Golden Starchamp Coins
    const coinGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.2, 16);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.75,
    });
    disposables.push(coinGeo, coinMat);

    const starCoords: [number, number][] = [
      [-12, 0],
      [24, 0],
      [0, -28],
      [0, 28],
      [-28, -28],
      [28, 28],
      [-52, 0],
      [52, 0],
    ];
    const coins: CoinStar3D[] = starCoords.map(([cx, cz]) => {
      const m = new THREE.Mesh(coinGeo, coinMat);
      m.position.set(cx, 1.0, cz);
      scene.add(m);
      return { mesh: m, x: cx, z: cz, taken: false };
    });

    // 3 Patrol Hazards (Bus, Tram, Pedestrian at crosswalk)
    const busMesh = buildReal3DVehicle('bus', shadowTex);
    busMesh.position.set(-28, 0, -28);
    scene.add(busMesh);

    const tramMesh = buildReal3DVehicle('tram', shadowTex);
    tramMesh.position.set(34, 0, 28);
    tramMesh.rotation.y = Math.PI;
    scene.add(tramMesh);

    const pedMesh = buildReal3DVehicle('walk', shadowTex);
    pedMesh.position.set(4.8, 0, -4.4);
    pedMesh.rotation.y = -Math.PI / 2;
    scene.add(pedMesh);

    const hazards: PatrolHazard3D[] = [
      { mesh: busMesh, x: -28, z: -28, vx: 9.0, vz: 0, halfW: 2.4, halfD: 1.0, kind: 'bus', minBound: -68, maxBound: 68, axis: 'x' },
      { mesh: tramMesh, x: 34, z: 28, vx: -8.5, vz: 0, halfW: 2.4, halfD: 1.0, kind: 'tram', minBound: -68, maxBound: 68, axis: 'x' },
      { mesh: pedMesh, x: 4.8, z: -4.4, vx: 0, vz: 3.0, halfW: 0.7, halfD: 0.7, kind: 'pedestrian', minBound: -5.2, maxBound: 5.2, axis: 'z' },
    ];

    // Pooled 3D Burst Particles
    const particleGeo = new THREE.SphereGeometry(0.28, 8, 8);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    disposables.push(particleGeo, particleMat);
    const burstPool: BurstParticle3D[] = Array.from({ length: MAX_BURST_PARTICLES }, () => {
      const mesh = new THREE.Mesh(particleGeo, particleMat);
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.45 };
    });
    let burstCursor = 0;

    const spawnBurst3D = (x: number, y: number, z: number, count: number, colorHex: number) => {
      particleMat.color.setHex(colorHex);
      for (let i = 0; i < count; i++) {
        const p = burstPool[burstCursor];
        burstCursor = (burstCursor + 1) % MAX_BURST_PARTICLES;
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 4.5 + Math.random() * 6.5;
        p.active = true;
        p.vx = Math.cos(ang) * spd;
        p.vz = Math.sin(ang) * spd;
        p.vy = 3.5 + Math.random() * 5;
        p.life = 0.42;
        p.maxLife = 0.42;
        p.mesh.position.set(x, y, z);
        p.mesh.scale.setScalar(1);
        p.mesh.visible = true;
      }
    };

    // Player Vehicle Holder + 4 Forces of Flight 3D Arrows
    const playerHolder = new THREE.Group();
    const forceArrowsGroup = new THREE.Group();
    const thrustArrow = createArrowMesh(0x2563eb); // Blue Thrust (+X local)
    thrustArrow.rotation.z = -Math.PI / 2;
    thrustArrow.position.set(1.6, 1.05, 0);

    const dragArrow = createArrowMesh(0xf97316); // Orange Drag (-X local)
    dragArrow.rotation.z = Math.PI / 2;
    dragArrow.position.set(-1.6, 1.05, 0);

    const liftArrow = createArrowMesh(0x10b981); // Emerald Lift (+Y local)
    liftArrow.position.set(0, 1.65, 0);

    const weightArrow = createArrowMesh(0xef4444); // Rose Weight (-Y local)
    weightArrow.rotation.z = Math.PI;
    weightArrow.position.set(0, 0.65, 0);

    forceArrowsGroup.add(thrustArrow, dragArrow, liftArrow, weightArrow);
    forceArrowsGroup.visible = false;
    playerHolder.add(forceArrowsGroup);

    const modelHolder = new THREE.Group();
    playerHolder.add(modelHolder);
    playerHolder.position.set(simRef.current.px, 0, simRef.current.pz);
    scene.add(playerHolder);

    const mountPlayerVehicle = (choice: VehicleChoice) => {
      while (modelHolder.children.length > 0) {
        const c = modelHolder.children[0];
        modelHolder.remove(c);
        c.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry?.dispose();
            const mat = m.material;
            if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
            else mat?.dispose();
          }
        });
      }
      const model = buildReal3DVehicle(choice, shadowTex);
      modelHolder.add(model);

      const s = simRef.current;
      if (choice === 'aeroplane') {
        s.px = -64;
        s.pz = -48;
        s.yaw = 0;
        s.speed = 0;
        s.plane = {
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
        forceArrowsGroup.visible = true;
      } else {
        if (s.plane.altitude > 0 || s.pz < -38) {
          s.px = -26;
          s.pz = 0;
          s.yaw = 0;
        }
        s.plane.altitude = 0;
        s.plane.pitch = 0;
        modelHolder.rotation.z = 0;
        forceArrowsGroup.visible = false;
      }
      s.timeLeft = MISSION_TIME_SEC;
      playerHolder.position.set(s.px, s.plane.altitude, s.pz);
    };
    mountPlayerVehicle(vehicleRef.current);
    swapVehicleFnRef.current = mountPlayerVehicle;

    const doReset = () => {
      const s = simRef.current;
      const isPlane = vehicleRef.current === 'aeroplane';
      s.px = isPlane ? -64 : -26;
      s.pz = isPlane ? -48 : 0;
      s.speed = 0;
      s.yaw = 0;
      s.hearts = 3;
      s.score = 0;
      s.missionIdx = 0;
      s.timeLeft = MISSION_TIME_SEC;
      s.invulnTimer = 1.6;
      s.hitstop = 0;
      s.trauma = 0;
      s.lightTimer = 0;
      s.lightState = 'GO';
      s.ended = false;
      s.redLightCooldown = 0;
      s.plane = {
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

      coins.forEach((c) => {
        c.taken = false;
        c.mesh.visible = true;
      });
      hazards[0].x = -28;
      hazards[1].x = 34;
      hazards[2].z = -4.4;

      beaconGroup.position.set(TOWN_MISSIONS_3D[0].x, 0, TOWN_MISSIONS_3D[0].z);
      ringMat.color.setHex(TOWN_MISSIONS_3D[0].color);
      ringMat.emissive.setHex(TOWN_MISSIONS_3D[0].color);
      beamMat.color.setHex(TOWN_MISSIONS_3D[0].color);

      setHud({
        score: 0,
        hearts: 3,
        missionIdx: 0,
        speed: 0,
        timeLeft: MISSION_TIME_SEC,
        relativeCue: getRelativeDirectionCue(s.px, s.pz, s.yaw, TOWN_MISSIONS_3D[0].x, TOWN_MISSIONS_3D[0].z),
        lightState: 'GO',
        alertText: isPlane
          ? 'Hold W (Thrust) to speed up on Runway, then Space/E (Lift) to take off!'
          : TOWN_MISSIONS_3D[0].imperativeCue,
        isPlane,
        altitude: 0,
        throttlePct: 0,
        thrust: 0,
        drag: 0,
        lift: 0,
        weight: PLANE_WEIGHT,
        flightPhase: 'parked',
      });
    };
    resetFnRef.current = doReset;

    const handleResize = () => {
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const spinVehicleWheels = (grp: THREE.Group, dist: number) => {
      const wheels = grp.userData.wheels as THREE.Object3D[] | undefined;
      if (!wheels) return;
      for (let i = 0; i < wheels.length; i++) {
        wheels[i].rotation.z -= dist * 2.2;
      }
    };

    const camTargetPos = new THREE.Vector3();
    const camLookTarget = new THREE.Vector3();
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      elapsed += dt;

      const s = simRef.current;
      const isPlane = vehicleRef.current === 'aeroplane';

      if (!pausedRef.current && !s.ended) {
        if (s.trauma > 0) s.trauma = Math.max(0, s.trauma - dt * 2.2);

        if (s.hitstop > 0) {
          s.hitstop = Math.max(0, s.hitstop - dt);
        } else {
          if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
          if (s.redLightCooldown > 0) s.redLightCooldown = Math.max(0, s.redLightCooldown - dt);

          // 15-second Mission Countdown
          const cd = stepMissionCountdown(s.timeLeft, dt);
          s.timeLeft = cd.nextRemaining;
          if (cd.expired) {
            s.hearts = Math.max(0, s.hearts - 1);
            s.timeLeft = MISSION_TIME_SEC;
            s.trauma = 0.55;
            soundFx.playWrong();
            const m = TOWN_MISSIONS_3D[s.missionIdx];
            setHud((prev) => ({
              ...prev,
              hearts: s.hearts,
              timeLeft: MISSION_TIME_SEC,
              alertText: `Time's up! 15s reset — ${m?.imperativeCue ?? 'Keep going!'}`,
            }));
            if (s.hearts <= 0) {
              s.ended = true;
              onEndGameRef.current({
                won: false,
                score: s.score,
                missionsCleared: s.missionIdx,
                heartsLeft: 0,
              });
            }
          }

          // Traffic light cycle: GO (5.5s) -> WAIT (1.5s) -> STOP (3.2s)
          s.lightTimer += dt;
          const cycle = s.lightTimer % 10.2;
          s.lightState = cycle < 5.5 ? 'GO' : cycle < 7.0 ? 'WAIT' : 'STOP';

          redLampMat.emissive.setHex(s.lightState === 'STOP' ? 0xef4444 : 0x000000);
          redLampMat.emissiveIntensity = s.lightState === 'STOP' ? 2.2 : 0;
          waitLampMat.emissive.setHex(s.lightState === 'WAIT' ? 0xf59e0b : 0x000000);
          waitLampMat.emissiveIntensity = s.lightState === 'WAIT' ? 2.0 : 0;
          goLampMat.emissive.setHex(s.lightState === 'GO' ? 0x10b981 : 0x000000);
          goLampMat.emissiveIntensity = s.lightState === 'GO' ? 1.8 : 0;

          const fwdUp = keysHeld.current.has('arrowup') || keysHeld.current.has('w');
          const fwdDown = keysHeld.current.has('arrowdown') || keysHeld.current.has('s');
          const steerLeft = keysHeld.current.has('arrowleft') || keysHeld.current.has('a');
          const steerRight = keysHeld.current.has('arrowright') || keysHeld.current.has('d');
          const climbKey = keysHeld.current.has(' ') || keysHeld.current.has('e');
          const descendKey = keysHeld.current.has('q');

          if (isPlane) {
            const steerIn = (steerLeft ? 1 : 0) - (steerRight ? 1 : 0);
            s.plane = stepAeroplaneForces(s.plane, {
              throttleUp: fwdUp,
              throttleDown: fwdDown,
              pitchUp: climbKey,
              pitchDown: descendKey,
              dt,
            });
            const planeTurnRate = s.plane.phase === 'airborne' ? 1.55 : 0.95;
            if (steerIn !== 0 && s.plane.speed > 0.8) {
              s.yaw += steerIn * planeTurnRate * dt;
            }
            s.speed = s.plane.speed;

            const vx = Math.cos(s.yaw) * s.plane.speed;
            const vz = -Math.sin(s.yaw) * s.plane.speed;
            s.px = Math.max(-WORLD_HALF_X, Math.min(WORLD_HALF_X, s.px + vx * dt));
            s.pz = Math.max(-WORLD_HALF_Z, Math.min(WORLD_HALF_Z, s.pz + vz * dt));

            playerHolder.position.set(s.px, s.plane.altitude, s.pz);
            playerHolder.rotation.y = s.yaw;
            modelHolder.rotation.z = s.plane.pitch;
            modelHolder.rotation.x = steerIn * -0.22 * (s.plane.phase === 'airborne' ? 1 : 0);

            // Scale 3D Force Vector Arrows proportionally to live forces
            thrustArrow.scale.setScalar(0.35 + (s.plane.thrust / 185) * 1.35);
            dragArrow.scale.setScalar(0.25 + Math.min(1.35, (s.plane.drag / 160) * 1.35));
            liftArrow.scale.setScalar(0.25 + Math.min(1.4, (s.plane.lift / 160) * 1.4));
            weightArrow.scale.setScalar(0.95);
            forceArrowsGroup.visible = true;
          } else {
            forceArrowsGroup.visible = false;
            modelHolder.rotation.set(0, 0, 0);

            const maxFwd =
              vehicleRef.current === 'motorbike'
                ? 21
                : vehicleRef.current === 'car'
                  ? 18.5
                  : vehicleRef.current === 'tuk-tuk'
                    ? 15.5
                    : 13;

            const accelRate = 32;
            const turnRate = 2.75;
            const fwdIn = (fwdUp ? 1 : 0) - (fwdDown ? 1 : 0);
            const steerIn = (steerLeft ? 1 : 0) - (steerRight ? 1 : 0);
            const braking = keysHeld.current.has(' ');

            if (hornJustPressed.current) {
              hornJustPressed.current = false;
              soundFx.playHorn();
              spawnBurst3D(s.px, 1.4, s.pz, 6, 0x38bdf8);
            }

            if (braking) {
              s.speed *= Math.pow(0.015, dt);
            } else if (fwdIn !== 0) {
              s.speed += fwdIn * accelRate * dt;
            } else {
              s.speed *= Math.pow(0.06, dt);
            }

            s.speed = Math.max(-maxFwd * 0.45, Math.min(maxFwd, s.speed));

            const turnFactor = Math.abs(s.speed) > 0.5 ? Math.sign(s.speed) : 1;
            if (steerIn !== 0) {
              s.yaw += steerIn * turnRate * turnFactor * dt;
            }

            const vx = Math.cos(s.yaw) * s.speed;
            const vz = -Math.sin(s.yaw) * s.speed;
            s.px = Math.max(-WORLD_HALF_X, Math.min(WORLD_HALF_X, s.px + vx * dt));
            s.pz = Math.max(-WORLD_HALF_Z, Math.min(WORLD_HALF_Z, s.pz + vz * dt));

            playerHolder.position.set(s.px, 0, s.pz);
            playerHolder.rotation.y = s.yaw;
            if (modelHolder.children[0]) {
              spinVehicleWheels(modelHolder.children[0] as THREE.Group, s.speed * dt);
            }
          }
          playerHolder.visible = true;

          // Update Patrol Hazards (only collide if grounded below 2m)
          const grounded = !isPlane || s.plane.altitude < 2.2;
          hazards.forEach((hz) => {
            hz.x += hz.vx * dt;
            hz.z += hz.vz * dt;
            if (hz.axis === 'x') {
              if (hz.x < hz.minBound) {
                hz.x = hz.minBound;
                hz.vx = Math.abs(hz.vx);
              } else if (hz.x > hz.maxBound) {
                hz.x = hz.maxBound;
                hz.vx = -Math.abs(hz.vx);
              }
              hz.mesh.rotation.y = hz.vx >= 0 ? 0 : Math.PI;
              spinVehicleWheels(hz.mesh, Math.abs(hz.vx) * dt);
            } else {
              if (hz.z < hz.minBound) {
                hz.z = hz.minBound;
                hz.vz = Math.abs(hz.vz);
              } else if (hz.z > hz.maxBound) {
                hz.z = hz.maxBound;
                hz.vz = -Math.abs(hz.vz);
              }
              hz.mesh.rotation.y = hz.vz >= 0 ? -Math.PI / 2 : Math.PI / 2;
            }
            hz.mesh.position.set(hz.x, 0, hz.z);

            if (
              grounded &&
              s.invulnTimer <= 0 &&
              Math.abs(s.px - hz.x) < hz.halfW + 1.05 &&
              Math.abs(s.pz - hz.z) < hz.halfD + 0.95
            ) {
              s.hearts = Math.max(0, s.hearts - 1);
              s.invulnTimer = 1.5;
              s.hitstop = 0.055;
              s.trauma = 0.72;
              s.speed = -s.speed * 0.45;
              soundFx.playBump();
              spawnBurst3D(s.px, 1.1, s.pz, 14, 0xdc2626);
              setHud((prev) => ({
                ...prev,
                hearts: s.hearts,
                alertText: `Careful! You mustn't bump into ${hz.kind}s!`,
              }));
              if (s.hearts <= 0) {
                s.ended = true;
                onEndGameRef.current({
                  won: false,
                  score: s.score,
                  missionsCleared: s.missionIdx,
                  heartsLeft: 0,
                });
              }
            }
          });

          // Red light violation at center intersection (0, 0) for grounded vehicles
          if (
            grounded &&
            Math.hypot(s.px, s.pz) < 4.5 &&
            s.lightState === 'STOP' &&
            Math.abs(s.speed) > 4.2 &&
            s.redLightCooldown <= 0 &&
            s.invulnTimer <= 0
          ) {
            s.hearts = Math.max(0, s.hearts - 1);
            s.redLightCooldown = 2.0;
            s.invulnTimer = 1.3;
            s.hitstop = 0.05;
            s.trauma = 0.65;
            soundFx.playWrong();
            spawnBurst3D(s.px, 1.2, s.pz, 12, 0xef4444);
            setHud((prev) => ({
              ...prev,
              hearts: s.hearts,
              alertText: 'STOP sign violation! You must stop on red lights (Hold Space)!',
            }));
            if (s.hearts <= 0) {
              s.ended = true;
              onEndGameRef.current({
                won: false,
                score: s.score,
                missionsCleared: s.missionIdx,
                heartsLeft: 0,
              });
            }
          }

          // Collect 3D Coins
          coins.forEach((c) => {
            if (c.taken) return;
            c.mesh.rotation.y += 2.6 * dt;
            c.mesh.position.y = 1.0 + Math.sin(elapsed * 3.0 + c.x) * 0.16;
            if (Math.hypot(s.px - c.x, s.pz - c.z) < (isPlane ? 5.2 : 2.5)) {
              c.taken = true;
              c.mesh.visible = false;
              s.score += 5;
              soundFx.playGrab();
              onAwardRef.current(5);
              spawnBurst3D(c.x, 1.2, c.z, 10, 0xfacc15);
            }
          });

          // Check Mission Target (ground ring OR sky ring for plane)
          const target = TOWN_MISSIONS_3D[s.missionIdx];
          if (target) {
            beaconRing.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.09);
            skyRing.rotation.y += 1.2 * dt;
            const captureRadius = isPlane ? 6.8 : 4.2;
            if (Math.hypot(s.px - target.x, s.pz - target.z) < captureRadius) {
              const speedBonus = Math.max(0, Math.ceil(s.timeLeft));
              const gained = 25 + speedBonus;
              s.score += gained;
              soundFx.playCorrect();
              onAwardRef.current(gained);
              spawnBurst3D(target.x, isPlane ? 10.5 : 1.5, target.z, 18, 0x10b981);

              if (s.missionIdx + 1 >= TOWN_MISSIONS_3D.length) {
                s.ended = true;
                soundFx.playVictory();
                onEndGameRef.current({
                  won: true,
                  score: s.score,
                  missionsCleared: TOWN_MISSIONS_3D.length,
                  heartsLeft: s.hearts,
                });
              } else {
                s.missionIdx += 1;
                s.timeLeft = MISSION_TIME_SEC;
                const nextT = TOWN_MISSIONS_3D[s.missionIdx];
                beaconGroup.position.set(nextT.x, 0, nextT.z);
                ringMat.color.setHex(nextT.color);
                ringMat.emissive.setHex(nextT.color);
                beamMat.color.setHex(nextT.color);
                nativeVoice.speak(nextT.imperativeCue).catch(() => {});
                setHud((prev) => ({
                  ...prev,
                  missionIdx: s.missionIdx,
                  score: s.score,
                  timeLeft: MISSION_TIME_SEC,
                  alertText: `${nextT.imperativeCue} (${nextT.ruleReminder})`,
                }));
              }
            }
          }
        }

        // Update pooled burst particles
        burstPool.forEach((p) => {
          if (!p.active) return;
          p.life -= dt;
          if (p.life <= 0) {
            p.active = false;
            p.mesh.visible = false;
            return;
          }
          p.vy -= 12 * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y = Math.max(0.1, p.mesh.position.y + p.vy * dt);
          p.mesh.position.z += p.vz * dt;
          p.mesh.scale.setScalar(Math.max(0.1, p.life / p.maxLife));
        });

        // Throttled HUD sync
        if (now - s.lastHudSync > 110) {
          s.lastHudSync = now;
          const activeTarget = TOWN_MISSIONS_3D[s.missionIdx] ?? TOWN_MISSIONS_3D[0];
          const relCue = getRelativeDirectionCue(s.px, s.pz, s.yaw, activeTarget.x, activeTarget.z);
          setHud((prev) => ({
            ...prev,
            score: s.score,
            hearts: s.hearts,
            missionIdx: s.missionIdx,
            speed: Math.round(Math.abs(s.speed) * 4.5),
            timeLeft: Number(s.timeLeft.toFixed(1)),
            relativeCue: relCue,
            lightState: s.lightState,
            isPlane,
            altitude: Number(s.plane.altitude.toFixed(1)),
            throttlePct: Math.round(s.plane.throttle * 100),
            thrust: s.plane.thrust,
            drag: s.plane.drag,
            lift: s.plane.lift,
            weight: s.plane.weight,
            flightPhase: s.plane.phase,
          }));
        }
      }

      // Exponential damped 3D Camera (Chase vs Overhead) + subtle speed FOV kick + shake
      const damp = 1 - Math.exp(-8 * dt);
      const planeAlt = isPlane ? s.plane.altitude : 0;
      if (camModeRef.current === 'chase') {
        const backDist = isPlane ? 13.0 : 11.0;
        const tx = s.px - Math.cos(s.yaw) * backDist;
        const tz = s.pz + Math.sin(s.yaw) * backDist;
        camTargetPos.set(tx, (isPlane ? 5.6 : 6.4) + planeAlt, tz);
        camera.position.lerp(camTargetPos, damp);

        const lookAhead = isPlane ? 10.0 : 8.0;
        camLookTarget.set(
          s.px + Math.cos(s.yaw) * lookAhead,
          1.2 + planeAlt,
          s.pz - Math.sin(s.yaw) * lookAhead
        );
      } else {
        camTargetPos.set(s.px * 0.35, 68, s.pz * 0.35 + 48);
        camera.position.lerp(camTargetPos, damp);
        camLookTarget.set(s.px * 0.35, 0, s.pz * 0.35);
      }

      const shake = s.trauma * s.trauma * 0.55;
      if (shake > 0.01) {
        camera.position.x += (Math.random() - 0.5) * shake;
        camera.position.y += (Math.random() - 0.5) * shake;
      }

      const targetFov = camModeRef.current === 'chase' ? 54 + Math.min(10, Math.abs(s.speed) * 0.4) : 50;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov += (targetFov - camera.fov) * damp;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(camLookTarget);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(renderer, tick, (id) => {
          timeoutId = id;
        });
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      tick();
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      ro.disconnect();
      swapVehicleFnRef.current = null;
      resetFnRef.current = null;

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          const mat = m.material;
          if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
          else mat?.dispose();
        }
      });
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  const currentMission = TOWN_MISSIONS_3D[hud.missionIdx] ?? TOWN_MISSIONS_3D[0];

  const holdKey = (key: string, down: boolean) => {
    if (down) keysHeld.current.add(key);
    else keysHeld.current.delete(key);
  };

  return (
    <div className="space-y-4">
      {/* Compact Top Game Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">
            3D Vehicle:
          </span>
          {(['car', 'motorbike', 'bicycle', 'tuk-tuk', 'aeroplane'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVehicle(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                vehicle === v ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {v === 'aeroplane' && <Plane className="w-3.5 h-3.5" />}
              {v}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="text-sm font-bold text-slate-900 tabular-nums mr-1">
            Mission {hud.missionIdx + 1}/{TOWN_MISSIONS_3D.length} · Score: {hud.score}
          </div>
          <button
            type="button"
            onClick={() => setCamMode((m) => (m === 'chase' ? 'overhead' : 'chase'))}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            {camMode === 'chase' ? 'Chase Cam [C]' : 'Overhead Cam [C]'}
          </button>
          <button
            type="button"
            onClick={() => resetFnRef.current?.()}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart [R]
          </button>
        </div>
      </div>

      {/* Main 3D WebGL Stage with Unobstructed Perimeter HUD Overlay */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-300 bg-[#CBE1F5] max-w-[1100px] mx-auto aspect-[4/3] sm:aspect-[16/9] max-h-[calc(100vh-245px)]">
        <div
          ref={mountRef}
          data-testid="town-dash-3d-canvas"
          className="w-full h-full"
        />

        {/* Non-blocking perimeter HUD (zero backdrop-blur over WebGL) */}
        <div className="absolute inset-0 pointer-events-none p-2 sm:p-3 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            {/* Top-left Relative GPS Imperative Cue + Native Speaker Button */}
            <div className="bg-slate-900/90 text-white px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl max-w-[215px] sm:max-w-md shadow-sm flex items-start gap-2">
              <div>
                <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  Target: {currentMission.landmark} · {hud.relativeCue}
                </div>
                <div className="text-xs sm:text-sm font-bold leading-snug">{hud.alertText}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  nativeVoice.speak(`${hud.relativeCue} ${currentMission.imperativeCue}`).catch(() => {});
                }}
                aria-label="Speak GPS direction"
                className="pointer-events-auto h-7 w-7 sm:h-8 sm:w-8 shrink-0 rounded-lg bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>

            {/* Top-right 15s Countdown, Traffic Signal & Safety Hearts */}
            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 sm:gap-2">
              <div
                aria-label={`Mission countdown: ${Math.ceil(hud.timeLeft)} seconds`}
                className={`px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl text-[11px] sm:text-xs font-extrabold tabular-nums flex items-center gap-1 text-white ${
                  hud.timeLeft <= 3.5
                    ? 'bg-red-700/95'
                    : hud.timeLeft <= 6.5
                      ? 'bg-amber-600/95'
                      : 'bg-blue-700/95'
                }`}
              >
                <Timer className="w-3.5 h-3.5" />
                {Math.ceil(hud.timeLeft)}s
              </div>

              {!hud.isPlane && (
                <div
                  className={`px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl text-[11px] sm:text-xs font-extrabold tracking-wider text-white ${
                    hud.lightState === 'GO'
                      ? 'bg-emerald-700/95'
                      : hud.lightState === 'WAIT'
                        ? 'bg-amber-600/95'
                        : 'bg-red-700/95'
                  }`}
                >
                  LIGHT: {hud.lightState}
                </div>
              )}

              <div
                className="bg-slate-900/90 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl flex items-center gap-1 sm:gap-1.5"
                aria-label={`Lives remaining: ${hud.hearts}`}
              >
                {[0, 1, 2].map((i) => (
                  <svg key={i} viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true">
                    <path
                      d="M12 21s-7-4.5-9.5-8.5C.5 9 2.5 5 6.5 5c2.2 0 3.9 1.1 5.5 3 1.6-1.9 3.3-3 5.5-3 4 0 6 4 4 7.5C19 16.5 12 21 12 21z"
                      fill={i < hud.hearts ? '#EF4444' : 'none'}
                      stroke={i < hud.hearts ? '#FFFFFF' : '#64748B'}
                      strokeWidth="2"
                    />
                  </svg>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Perimeter: Speedometer + 4 Forces of Flight Panel (desktop overlay) */}
          <div className="flex items-end justify-between gap-2">
            <div className="bg-slate-900/90 text-white px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg font-mono text-[11px] sm:text-xs font-bold tabular-nums whitespace-nowrap">
              {hud.isPlane
                ? `${hud.speed} KM/H · ALT ${hud.altitude}M · ${hud.flightPhase.toUpperCase()}`
                : `${hud.speed} KM/H · SPACE BRAKE/HONK`}
            </div>

            {hud.isPlane && (
              <div
                data-testid="flight-forces-hud"
                className="hidden sm:block bg-slate-900/90 text-white p-2.5 rounded-xl text-xs font-mono space-y-1 min-w-[220px]"
              >
                <div className="font-sans font-bold text-[11px] text-amber-300 uppercase tracking-wider">
                  4 Forces of Flight · Throttle {hud.throttlePct}%
                </div>
                <div className="grid grid-cols-2 gap-x-2.5 gap-y-0.5 tabular-nums">
                  <span className="text-blue-300">Thrust: {hud.thrust}</span>
                  <span className="text-orange-300">Drag: {hud.drag}</span>
                  <span className="text-emerald-300">Lift: {hud.lift}</span>
                  <span className="text-rose-300">Weight: {hud.weight}</span>
                </div>
                <div className="text-[10px] text-slate-300 font-sans">
                  {hud.lift >= hud.weight
                    ? 'Lift ≥ Weight: Ready to Climb [Space/E]!'
                    : `Reach ${Math.round(TAKEOFF_SPEED * 4.5)} KM/H for Lift > Weight`}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Compact 4 Forces Strip (keeps 3D canvas completely clear on phones) */}
      {hud.isPlane && (
        <div className="sm:hidden bg-slate-900 text-white px-3.5 py-2.5 rounded-2xl text-xs font-mono space-y-1">
          <div className="flex items-center justify-between gap-2 font-sans font-bold text-[11px] text-amber-300 uppercase tracking-wider">
            <span>4 Forces of Flight</span>
            <span>Throttle {hud.throttlePct}%</span>
          </div>
          <div className="grid grid-cols-4 gap-2 tabular-nums text-[11px]">
            <span className="text-blue-300">T:{hud.thrust}</span>
            <span className="text-orange-300">D:{hud.drag}</span>
            <span className="text-emerald-300">L:{hud.lift}</span>
            <span className="text-rose-300">W:{hud.weight}</span>
          </div>
        </div>
      )}

      {/* Classroom Smartboard / Touch Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl px-4 py-3">
        <div className="text-xs text-slate-600 font-medium">
          {vehicle === 'aeroplane' ? (
            <>
              <span className="font-bold text-slate-900">W/S</span> Thrust ± (Dorong/Hambat) ·{' '}
              <span className="font-bold text-slate-900">A/D</span> Turn Left/Right ·{' '}
              <span className="font-bold text-slate-900">Space/E</span> Climb (Lift ↑) ·{' '}
              <span className="font-bold text-slate-900">Q</span> Descend
            </>
          ) : (
            <>
              Steer with <span className="font-bold text-slate-900">W/S Go Straight/Reverse · A/D Turn Left/Right</span> · Brake &amp; Honk with{' '}
              <span className="font-bold text-slate-900">Space</span> · Camera <span className="font-bold text-slate-900">C</span>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {vehicle === 'aeroplane' && (
            <>
              <button
                type="button"
                aria-label="Climb Lift Up"
                onPointerDown={() => holdKey('e', true)}
                onPointerUp={() => holdKey('e', false)}
                onPointerLeave={() => holdKey('e', false)}
                className="h-10 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Climb (Lift ↑)
              </button>
              <button
                type="button"
                aria-label="Descend"
                onPointerDown={() => holdKey('q', true)}
                onPointerUp={() => holdKey('q', false)}
                onPointerLeave={() => holdKey('q', false)}
                className="h-10 px-3 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Descend ↓
              </button>
            </>
          )}
          <button
            type="button"
            aria-label="Turn Left"
            onPointerDown={() => holdKey('arrowleft', true)}
            onPointerUp={() => holdKey('arrowleft', false)}
            onPointerLeave={() => holdKey('arrowleft', false)}
            className="h-10 w-10 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Go Straight"
            onPointerDown={() => holdKey('arrowup', true)}
            onPointerUp={() => holdKey('arrowup', false)}
            onPointerLeave={() => holdKey('arrowup', false)}
            className="h-10 w-10 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Reverse or Slow Down"
            onPointerDown={() => holdKey('arrowdown', true)}
            onPointerUp={() => holdKey('arrowdown', false)}
            onPointerLeave={() => holdKey('arrowdown', false)}
            className="h-10 w-10 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 cursor-pointer"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Turn Right"
            onPointerDown={() => holdKey('arrowright', true)}
            onPointerUp={() => holdKey('arrowright', false)}
            onPointerLeave={() => holdKey('arrowright', false)}
            className="h-10 w-10 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
