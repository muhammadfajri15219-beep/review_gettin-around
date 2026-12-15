import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  addDaylightSkyAndSun,
  afterDraw,
  createAsphaltTexture,
  createContactShadowTexture,
  createGrassTexture,
  detectSoftwareWebGL,
  setupStudioSceneAndRenderer,
} from '../three/webglUtils';
import {
  build3DLandmarkBuilding,
  build3DTree,
  buildReal3DVehicle,
} from '../three/vehicleModels3D';

export function Title3DScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const { renderer, scene, envTexture } = setupStudioSceneAndRenderer(container, isSoftwareGl);
    addDaylightSkyAndSun(scene, isSoftwareGl, 52);

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 1280) / (container.clientHeight || 720),
      0.2,
      400
    );
    // Offset camera so the bustling town sits cleanly on the right two-thirds
    // leaving the left-third calm for the Getting Around title lockup
    camera.position.set(-14, 11.5, 24);
    camera.lookAt(7, 2.2, -1);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const grassTex = createGrassTexture(maxAniso);
    const roadTex = createAsphaltTexture(maxAniso, true);
    const roadTexCross = createAsphaltTexture(maxAniso, false);
    const shadowTex = createContactShadowTexture();

    const disposables: { dispose: () => void }[] = [
      envTexture,
      grassTex,
      roadTex,
      roadTexCross,
      shadowTex,
    ];

    // Extended daylight meadow ground fading into horizon fog
    const groundGeo = new THREE.PlaneGeometry(240, 240);
    const groundMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    disposables.push(groundGeo, groundMat);

    // East-West Avenue
    const ewRoadTex = roadTex.clone();
    ewRoadTex.needsUpdate = true;
    ewRoadTex.repeat.set(1, 9);
    const ewGeo = new THREE.PlaneGeometry(5.8, 66);
    const ewMat = new THREE.MeshStandardMaterial({ map: ewRoadTex, roughness: 0.85 });
    const ewRoad = new THREE.Mesh(ewGeo, ewMat);
    ewRoad.rotation.x = -Math.PI / 2;
    ewRoad.rotation.z = Math.PI / 2;
    ewRoad.position.set(6, 0.02, 4);
    ewRoad.receiveShadow = true;
    scene.add(ewRoad);
    disposables.push(ewRoadTex, ewGeo, ewMat);

    // North-South Avenue
    const nsRoadTex = roadTex.clone();
    nsRoadTex.needsUpdate = true;
    nsRoadTex.repeat.set(1, 7);
    const nsGeo = new THREE.PlaneGeometry(5.6, 48);
    const nsMat = new THREE.MeshStandardMaterial({ map: nsRoadTex, roughness: 0.85 });
    const nsRoad = new THREE.Mesh(nsGeo, nsMat);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.set(10, 0.025, 0);
    nsRoad.receiveShadow = true;
    scene.add(nsRoad);
    disposables.push(nsRoadTex, nsGeo, nsMat);

    // Intersection patch
    const crossGeo = new THREE.PlaneGeometry(6.0, 6.0);
    const crossMat = new THREE.MeshStandardMaterial({ map: roadTexCross, roughness: 0.85 });
    const crossPatch = new THREE.Mesh(crossGeo, crossMat);
    crossPatch.rotation.x = -Math.PI / 2;
    crossPatch.position.set(10, 0.03, 4);
    scene.add(crossPatch);
    disposables.push(crossGeo, crossMat);

    // Waterfront river strip at Z = -16
    const riverGeo = new THREE.PlaneGeometry(160, 7.2);
    const riverMat = new THREE.MeshPhysicalMaterial({
      color: 0x2b8cbe,
      roughness: 0.14,
      metalness: 0.15,
      clearcoat: 0.9,
    });
    const river = new THREE.Mesh(riverGeo, riverMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(8, 0.02, -16);
    scene.add(river);
    disposables.push(riverGeo, riverMat);

    // Landmarks in background right
    const school = build3DLandmarkBuilding('School', 0xf59e0b, 6.8, 4.6, 5.2);
    school.position.set(18.5, 0, -4.5);
    school.rotation.y = -0.3;
    scene.add(school);

    const station = build3DLandmarkBuilding('Station', 0x2563eb, 7.2, 4.8, 5.0);
    station.position.set(2.0, 0, -5.5);
    station.rotation.y = 0.2;
    scene.add(station);

    // Trees framing the town blocks
    const treeCoords: [number, number, number][] = [
      [15.8, 10.5, 1.05],
      [21.0, 9.5, 0.9],
      [25.5, -2.0, 1.15],
      [4.5, 11.2, 0.95],
      [-2.5, -9.0, 1.1],
      [12.5, -9.8, 1.0],
      [24.0, 11.0, 1.15],
    ];
    treeCoords.forEach(([tx, tz, sc]) => {
      const tree = build3DTree(sc);
      tree.position.set(tx, 0, tz);
      scene.add(tree);
    });

    // Moving 3D vehicles
    const car = buildReal3DVehicle('car', shadowTex);
    car.position.set(0, 0, 5.4);
    scene.add(car);

    const bus = buildReal3DVehicle('bus', shadowTex);
    bus.position.set(20, 0, 2.6);
    bus.rotation.y = Math.PI;
    scene.add(bus);

    const tuktuk = buildReal3DVehicle('tuk-tuk', shadowTex);
    tuktuk.position.set(8.6, 0, 13);
    tuktuk.rotation.y = Math.PI / 2;
    scene.add(tuktuk);

    const boat = buildReal3DVehicle('boat', shadowTex);
    boat.position.set(-4, 0.04, -16);
    scene.add(boat);

    const plane = buildReal3DVehicle('aeroplane');
    plane.position.set(8, 11.5, -18);
    plane.scale.setScalar(1.15);
    scene.add(plane);

    const spinWheels = (v: THREE.Group, deltaRot: number) => {
      const wheels = v.userData.wheels as THREE.Object3D[] | undefined;
      if (!wheels) return;
      for (let i = 0; i < wheels.length; i++) {
        wheels[i].rotation.z -= deltaRot;
      }
    };

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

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

      // Car cruising East (+X)
      car.position.x += 5.4 * dt;
      if (car.position.x > 34) car.position.x = -16;
      spinWheels(car, 5.4 * dt * 2.4);

      // Bus cruising West (-X)
      bus.position.x -= 4.2 * dt;
      if (bus.position.x < -16) bus.position.x = 34;
      spinWheels(bus, 4.2 * dt * 2.1);

      // Tuk-tuk cruising North (-Z)
      tuktuk.position.z -= 3.4 * dt;
      if (tuktuk.position.z < -12) tuktuk.position.z = 22;
      spinWheels(tuktuk, 3.4 * dt * 2.5);

      // Boat gliding on canal
      boat.position.x += 2.6 * dt;
      boat.position.y = 0.04 + Math.sin(elapsed * 2.2) * 0.06;
      if (boat.position.x > 34) boat.position.x = -18;

      // Aeroplane gentle sky cruise
      plane.position.x = 10 + Math.cos(elapsed * 0.35) * 20;
      plane.position.z = -18 + Math.sin(elapsed * 0.35) * 9;
      plane.position.y = 11.2 + Math.sin(elapsed * 1.1) * 0.55;
      plane.rotation.y = -elapsed * 0.35 - Math.PI / 2;
      plane.rotation.x = 0.08;

      // Gentle breathing camera orbit
      camera.position.x = -14 + Math.sin(elapsed * 0.25) * 1.2;
      camera.position.y = 11.5 + Math.cos(elapsed * 0.2) * 0.35;
      camera.lookAt(7, 2.2, -1);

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

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mat = mesh.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none"
    />
  );
}
