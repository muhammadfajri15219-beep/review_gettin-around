import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  addDaylightSkyAndSun,
  afterDraw,
  createAsphaltTexture,
  createContactShadowTexture,
  createGrassTexture,
  detectSoftwareWebGL,
  setupStudioSceneAndRenderer,
} from '../three/webglUtils';
import { buildReal3DVehicle } from '../three/vehicleModels3D';

interface Vehicle3DPreviewProps {
  vehicleId: string;
  className?: string;
}

function disposeObjectSubtree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    }
  });
}

export function Vehicle3DPreview({ vehicleId, className = '' }: Vehicle3DPreviewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const vehicleHolderRef = useRef<THREE.Group | null>(null);
  const plinthMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const roadSlabRef = useRef<THREE.Mesh | null>(null);
  const shadowTexRef = useRef<THREE.Texture | null>(null);
  const activeIdRef = useRef(vehicleId);
  activeIdRef.current = vehicleId;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const { renderer, scene, envTexture } = setupStudioSceneAndRenderer(container, isSoftwareGl);
    addDaylightSkyAndSun(scene, isSoftwareGl, 12);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      38,
      (container.clientWidth || 440) / (container.clientHeight || 220),
      0.1,
      120
    );
    camera.position.set(4.1, 2.35, 4.3);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.8;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(0, 0.72, 0);
    controls.update();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const grassTex = createGrassTexture(maxAniso);
    const roadTex = createAsphaltTexture(maxAniso, true);
    const shadowTex = createContactShadowTexture();
    shadowTexRef.current = shadowTex;

    const disposables: { dispose: () => void }[] = [envTexture, grassTex, roadTex, shadowTex];

    // Grass surround
    const grassGeo = new THREE.CircleGeometry(42, 32);
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 });
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.02;
    grass.receiveShadow = true;
    scene.add(grass);
    disposables.push(grassGeo, grassMat);

    // Circular plinth disc (road or water tinted dynamically)
    const plinthGeo = new THREE.CylinderGeometry(3.4, 3.6, 0.14, 36);
    const plinthMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b4452,
      roughness: 0.72,
      metalness: 0.05,
      clearcoat: 0.15,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.07;
    plinth.receiveShadow = true;
    scene.add(plinth);
    plinthMatRef.current = plinthMat;
    disposables.push(plinthGeo, plinthMat);

    // Asphalt road strip on plinth (hidden for boat/aeroplane)
    const roadStripTex = roadTex.clone();
    roadStripTex.needsUpdate = true;
    roadStripTex.repeat.set(1, 2);
    const roadSlabGeo = new THREE.BoxGeometry(5.6, 0.03, 2.5);
    const roadSlabMat = new THREE.MeshStandardMaterial({ map: roadStripTex, roughness: 0.85 });
    const roadSlab = new THREE.Mesh(roadSlabGeo, roadSlabMat);
    roadSlab.position.y = 0.005;
    roadSlab.receiveShadow = true;
    scene.add(roadSlab);
    roadSlabRef.current = roadSlab;
    disposables.push(roadStripTex, roadSlabGeo, roadSlabMat);

    const holder = new THREE.Group();
    scene.add(holder);
    vehicleHolderRef.current = holder;

    const populateVehicle = (id: string) => {
      while (holder.children.length > 0) {
        const child = holder.children[0];
        holder.remove(child);
        disposeObjectSubtree(child);
      }
      const model = buildReal3DVehicle(id, shadowTex);
      // Scale larger vehicles gently so all 12 fit comfortably inside inspect framing
      if (id === 'bus' || id === 'train' || id === 'subway' || id === 'tram') {
        model.scale.setScalar(0.84);
      } else if (id === 'aeroplane') {
        model.scale.setScalar(0.86);
        model.position.y = 0.45;
      } else if (id === 'walk') {
        model.scale.setScalar(1.15);
      }
      holder.add(model);

      if (plinthMatRef.current && roadSlabRef.current) {
        if (id === 'boat') {
          plinthMatRef.current.color.setHex(0x2b8cbe);
          plinthMatRef.current.roughness = 0.12;
          plinthMatRef.current.clearcoat = 0.9;
          roadSlabRef.current.visible = false;
        } else if (id === 'aeroplane') {
          plinthMatRef.current.color.setHex(0x475569);
          plinthMatRef.current.roughness = 0.8;
          plinthMatRef.current.clearcoat = 0.05;
          roadSlabRef.current.visible = true;
        } else {
          plinthMatRef.current.color.setHex(0x475569);
          plinthMatRef.current.roughness = 0.78;
          plinthMatRef.current.clearcoat = 0.1;
          roadSlabRef.current.visible = true;
        }
      }
    };

    populateVehicle(activeIdRef.current);

    const handleResize = () => {
      const w = container.clientWidth || 440;
      const h = container.clientHeight || 220;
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
    let dragging = false;

    const onStart = () => {
      dragging = true;
    };
    const onEnd = () => {
      dragging = false;
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      elapsed += dt;

      if (!dragging) {
        holder.rotation.y += 0.42 * dt;
      }

      const activeModel = holder.children[0];
      if (activeModel) {
        if (activeIdRef.current === 'boat') {
          activeModel.position.y = Math.sin(elapsed * 2.4) * 0.05;
          activeModel.rotation.z = Math.sin(elapsed * 1.8) * 0.03;
        } else if (activeIdRef.current === 'aeroplane') {
          activeModel.position.y = 0.45 + Math.sin(elapsed * 2.0) * 0.09;
          activeModel.rotation.x = Math.sin(elapsed * 1.4) * 0.04;
        }
        const wheels = activeModel.userData.wheels as THREE.Object3D[] | undefined;
        if (wheels) {
          for (let i = 0; i < wheels.length; i++) {
            wheels[i].rotation.z -= 1.8 * dt;
          }
        }
      }

      controls.update();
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
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      controls.dispose();
      disposeObjectSubtree(scene);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      sceneRef.current = null;
      vehicleHolderRef.current = null;
      plinthMatRef.current = null;
      roadSlabRef.current = null;
      shadowTexRef.current = null;
    };
  }, []);

  // Swap 3D vehicle model without recreating WebGL context
  useEffect(() => {
    const holder = vehicleHolderRef.current;
    const shadowTex = shadowTexRef.current;
    if (!holder || !shadowTex) return;

    while (holder.children.length > 0) {
      const child = holder.children[0];
      holder.remove(child);
      disposeObjectSubtree(child);
    }
    holder.rotation.y = 0;

    const model = buildReal3DVehicle(vehicleId, shadowTex);
    if (vehicleId === 'bus' || vehicleId === 'train' || vehicleId === 'subway' || vehicleId === 'tram') {
      model.scale.setScalar(0.84);
    } else if (vehicleId === 'aeroplane') {
      model.scale.setScalar(0.86);
      model.position.y = 0.45;
    } else if (vehicleId === 'walk') {
      model.scale.setScalar(1.15);
    }
    holder.add(model);

    if (plinthMatRef.current && roadSlabRef.current) {
      if (vehicleId === 'boat') {
        plinthMatRef.current.color.setHex(0x2b8cbe);
        plinthMatRef.current.roughness = 0.12;
        plinthMatRef.current.clearcoat = 0.9;
        roadSlabRef.current.visible = false;
      } else {
        plinthMatRef.current.color.setHex(0x475569);
        plinthMatRef.current.roughness = 0.78;
        plinthMatRef.current.clearcoat = 0.1;
        roadSlabRef.current.visible = true;
      }
    }
  }, [vehicleId]);

  return (
    <div className={`relative overflow-hidden bg-[#CFE4F7] ${className}`}>
      <div
        ref={mountRef}
        data-testid="vehicle-3d-preview"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />
      <div className="pointer-events-none absolute bottom-2 right-2.5 px-2 py-0.5 rounded bg-slate-900/75 text-[11px] font-semibold text-white">
        3D · Drag to Rotate
      </div>
    </div>
  );
}
