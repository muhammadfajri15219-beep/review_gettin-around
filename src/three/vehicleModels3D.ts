import * as THREE from 'three';

function makeWheel(radius = 0.36, width = 0.24): THREE.Group {
  const wheel = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.88, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.22, metalness: 0.88 });
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 18);
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 12);
  rimGeo.rotateX(Math.PI / 2);

  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  const rim = new THREE.Mesh(rimGeo, rimMat);
  wheel.add(tire, rim);
  return wheel;
}

export function addGroundContactShadow(group: THREE.Group, tex: THREE.Texture, sx = 2.6, sz = 1.6): void {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.02;
  group.add(disc);
}

/**
 * Builds composite 5-12 part procedural 3D vehicles oriented facing +X,
 * pivoted at bottom-center (y = 0) so wheels sit flush on the road.
 */
export function buildReal3DVehicle(id: string, shadowTex?: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9fd3f5,
    roughness: 0.1,
    metalness: 0.15,
    clearcoat: 0.9,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.2, metalness: 0.9 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xffd166,
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  switch (id) {
    case 'car': {
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: 0x2563eb,
        roughness: 0.24,
        metalness: 0.35,
        clearcoat: 0.85,
      });
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.56, 1.38), bodyMat);
      chassis.position.set(0, 0.56, 0);
      chassis.castShadow = true;

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 1.18), bodyMat);
      cabin.position.set(-0.12, 1.04, 0);
      cabin.castShadow = true;

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.36, 1.12), glassMat);
      windshield.position.set(-0.1, 1.02, 0);

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.82, 0.1, 1.4),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
      );
      stripe.position.set(0, 0.55, 0);

      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.88), chromeMat);
      grille.position.set(1.4, 0.48, 0);

      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.24), headlightMat);
      hlL.position.set(1.41, 0.58, -0.46);
      const hlR = hlL.clone();
      hlR.position.z = 0.46;

      const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.26), taillightMat);
      tlL.position.set(-1.41, 0.58, -0.45);
      const tlR = tlL.clone();
      tlR.position.z = 0.45;

      const positions: [number, number][] = [
        [0.86, -0.68],
        [0.86, 0.68],
        [-0.86, -0.68],
        [-0.86, 0.68],
      ];
      positions.forEach(([wx, wz]) => {
        const w = makeWheel(0.32, 0.22);
        w.position.set(wx, 0.32, wz);
        wheels.push(w);
        group.add(w);
      });

      group.add(chassis, cabin, windshield, stripe, grille, hlL, hlR, tlL, tlR);
      if (shadowTex) addGroundContactShadow(group, shadowTex, 3.2, 1.85);
      break;
    }

    case 'motorbike': {
      const tankMat = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.22, metalness: 0.4, clearcoat: 0.8 });
      const seatMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.8 });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 0.34), chromeMat);
      frame.position.set(0, 0.54, 0);
      frame.castShadow = true;

      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.3, 0.44), tankMat);
      tank.position.set(0.22, 0.78, 0);
      tank.castShadow = true;

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.38), seatMat);
      seat.position.set(-0.36, 0.74, 0);

      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.84, 10), chromeMat);
      fork.position.set(0.66, 0.66, 0);
      fork.rotation.z = 0.28;

      const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.68, 10), chromeMat);
      handlebar.rotation.x = Math.PI / 2;
      handlebar.position.set(0.54, 1.02, 0);

      const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), headlightMat);
      headlight.position.set(0.78, 0.84, 0);

      const fw = makeWheel(0.32, 0.16);
      fw.position.set(0.74, 0.32, 0);
      const rw = makeWheel(0.32, 0.18);
      rw.position.set(-0.68, 0.32, 0);
      wheels.push(fw, rw);
      group.add(frame, tank, seat, fork, handlebar, headlight, fw, rw);
      if (shadowTex) addGroundContactShadow(group, shadowTex, 2.1, 0.9);
      break;
    }

    case 'bicycle': {
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.32, metalness: 0.45 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
      const tube1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 10), frameMat);
      tube1.rotation.z = Math.PI / 2;
      tube1.position.set(0, 0.72, 0);
      const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.68, 10), frameMat);
      seatPost.position.set(-0.22, 0.62, 0);
      seatPost.rotation.z = 0.15;
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.16), darkMat);
      saddle.position.set(-0.26, 0.96, 0);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 10), chromeMat);
      stem.position.set(0.46, 0.66, 0);
      stem.rotation.z = 0.18;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.54, 10), darkMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(0.4, 1.0, 0);

      const makeSpokeWheel = (px: number) => {
        const wg = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 10, 24), darkMat);
        tire.castShadow = true;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 10), chromeMat);
        hub.rotation.x = Math.PI / 2;
        wg.add(tire, hub);
        wg.position.set(px, 0.38, 0);
        return wg;
      };
      const fw = makeSpokeWheel(0.62);
      const rw = makeSpokeWheel(-0.62);
      wheels.push(fw, rw);
      group.add(tube1, seatPost, saddle, stem, bar, fw, rw);
      if (shadowTex) addGroundContactShadow(group, shadowTex, 1.9, 0.75);
      break;
    }

    case 'tuk-tuk': {
      const redMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.25, clearcoat: 0.6 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });
      const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });

      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.44, 1.28), redMat);
      base.position.set(0, 0.46, 0);
      base.castShadow = true;
      const rearCab = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.85, 1.24), yellowMat);
      rearCab.position.set(-0.4, 1.06, 0);
      rearCab.castShadow = true;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.16, 1.3), blueMat);
      canopy.position.set(-0.04, 1.54, 0);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.64, 1.08), glassMat);
      windshield.position.set(0.74, 1.12, 0);
      windshield.rotation.z = 0.18;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), headlightMat);
      lamp.position.set(1.06, 0.64, 0);

      const fw = makeWheel(0.28, 0.18);
      fw.position.set(0.78, 0.28, 0);
      const rwl = makeWheel(0.28, 0.18);
      rwl.position.set(-0.68, 0.28, -0.62);
      const rwr = makeWheel(0.28, 0.18);
      rwr.position.set(-0.68, 0.28, 0.62);
      wheels.push(fw, rwl, rwr);
      group.add(base, rearCab, canopy, windshield, lamp, fw, rwl, rwr);
      if (shadowTex) addGroundContactShadow(group, shadowTex, 2.5, 1.65);
      break;
    }

    case 'bus':
    case 'minibus': {
      const isMini = id === 'minibus';
      const len = isMini ? 3.2 : 4.6;
      const h = isMini ? 1.45 : 1.75;
      const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.28, clearcoat: 0.6 });
      const stripeColor = isMini ? 0x2563eb : 0xdc2626;
      const body = new THREE.Mesh(new THREE.BoxGeometry(len, h, 1.58), whiteMat);
      body.position.set(0, h / 2 + 0.36, 0);
      body.castShadow = true;

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(len + 0.03, 0.34, 1.6),
        new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.4 })
      );
      stripe.position.set(0, 0.72, 0);

      const winStrip = new THREE.Mesh(new THREE.BoxGeometry(len - 0.36, 0.56, 1.62), glassMat);
      winStrip.position.set(0.05, h * 0.7 + 0.24, 0);

      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.66, 1.38), glassMat);
      frontGlass.position.set(len / 2 + 0.01, h * 0.68 + 0.22, 0);

      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.22), headlightMat);
      hlL.position.set(len / 2 + 0.02, 0.54, -0.52);
      const hlR = hlL.clone();
      hlR.position.z = 0.52;

      const wx = len * 0.32;
      [
        [wx, -0.78],
        [wx, 0.78],
        [-wx, -0.78],
        [-wx, 0.78],
      ].forEach(([px, pz]) => {
        const w = makeWheel(0.36, 0.24);
        w.position.set(px, 0.36, pz);
        wheels.push(w);
        group.add(w);
      });

      group.add(body, stripe, winStrip, frontGlass, hlL, hlR);
      if (shadowTex) addGroundContactShadow(group, shadowTex, len + 0.5, 2.0);
      break;
    }

    case 'train':
    case 'subway':
    case 'tram': {
      const mainColor = id === 'tram' ? 0x059669 : id === 'subway' ? 0xe2e8f0 : 0xf8fafc;
      const accentColor = id === 'tram' ? 0xfacc15 : id === 'subway' ? 0x2563eb : 0xdc2626;
      const bodyMat = new THREE.MeshPhysicalMaterial({ color: mainColor, roughness: 0.26, metalness: 0.25, clearcoat: 0.7 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.48, 1.48), bodyMat);
      body.position.set(0, 0.94, 0);
      body.castShadow = true;

      const accent = new THREE.Mesh(
        new THREE.BoxGeometry(4.44, 0.26, 1.5),
        new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35 })
      );
      accent.position.set(0, 0.45, 0);

      const windows = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.56, 1.52), glassMat);
      windows.position.set(0, 1.12, 0);

      const roofPod = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.2, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.5 })
      );
      roofPod.position.set(0, 1.76, 0);

      // Steel rail track strip beneath
      const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.8 });
      const rail1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 0.1), railMat);
      rail1.position.set(0, 0.04, -0.52);
      const rail2 = rail1.clone();
      rail2.position.z = 0.52;

      [-1.4, -0.5, 0.5, 1.4].forEach((wx) => {
        const wL = makeWheel(0.2, 0.12);
        wL.position.set(wx, 0.2, -0.56);
        const wR = makeWheel(0.2, 0.12);
        wR.position.set(wx, 0.2, 0.56);
        wheels.push(wL, wR);
        group.add(wL, wR);
      });

      group.add(body, accent, windows, roofPod, rail1, rail2);
      if (shadowTex) addGroundContactShadow(group, shadowTex, 4.8, 1.9);
      break;
    }

    case 'boat': {
      const hullMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, clearcoat: 0.75 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
      const cabinMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });

      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.56, 1.48), hullMat);
      hull.position.set(-0.2, 0.38, 0);
      hull.castShadow = true;

      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.1, 4), hullMat);
      bow.rotation.z = -Math.PI / 2;
      bow.rotation.x = Math.PI / 4;
      bow.scale.set(0.74, 1, 1.4);
      bow.position.set(1.85, 0.4, 0);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.16, 1.5), trimMat);
      stripe.position.set(-0.2, 0.48, 0);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 1.12), cabinMat);
      cabin.position.set(-0.25, 0.98, 0);
      cabin.castShadow = true;

      const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 1.16), glassMat);
      win.position.set(-0.2, 1.05, 0);

      const roofStack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.2, 0.36, 12),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
      );
      roofStack.position.set(-0.6, 1.5, 0);

      group.add(hull, bow, stripe, cabin, win, roofStack);
      if (shadowTex) addGroundContactShadow(group, shadowTex, 4.2, 1.9);
      break;
    }

    case 'aeroplane': {
      const fuselageMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.25, clearcoat: 0.85 });
      const tailMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 });
      const wingMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.5 });

      const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 2.8, 8, 16), fuselageMat);
      fuselage.rotation.z = Math.PI / 2;
      fuselage.position.set(0, 1.05, 0);
      fuselage.castShadow = true;

      const mainWings = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 4.2), wingMat);
      mainWings.position.set(0.1, 0.98, 0);
      mainWings.castShadow = true;

      const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.85, 0.09), tailMat);
      tailFin.position.set(-1.35, 1.52, 0);
      tailFin.rotation.z = 0.28;

      const tailPlane = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 1.65), wingMat);
      tailPlane.position.set(-1.38, 1.1, 0);

      const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.52), glassMat);
      cockpit.position.set(1.22, 1.22, 0);

      const engL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.65, 12), chromeMat);
      engL.rotation.z = Math.PI / 2;
      engL.position.set(0.28, 0.82, -0.95);
      const engR = engL.clone();
      engR.position.z = 0.95;

      group.add(fuselage, mainWings, tailFin, tailPlane, cockpit, engL, engR);
      if (shadowTex) addGroundContactShadow(group, shadowTex, 3.8, 3.8);
      break;
    }

    case 'walk':
    default: {
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });
      const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.7 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.28), shirtMat);
      torso.position.set(0, 1.05, 0);
      torso.castShadow = true;

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), skinMat);
      head.position.set(0, 1.6, 0);
      head.castShadow = true;

      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.2), pantsMat);
      legL.position.set(0.14, 0.42, -0.11);
      legL.rotation.z = -0.3;

      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.2), pantsMat);
      legR.position.set(-0.14, 0.42, 0.11);
      legR.rotation.z = 0.3;

      const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.21), shoeMat);
      shoeL.position.set(0.24, 0.1, -0.11);
      const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.21), shoeMat);
      shoeR.position.set(-0.22, 0.1, 0.11);

      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.52, 0.16), shirtMat);
      armL.position.set(-0.08, 1.02, -0.24);
      armL.rotation.z = 0.28;
      const armR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.52, 0.16), shirtMat);
      armR.position.set(0.08, 1.02, 0.24);
      armR.rotation.z = -0.28;

      group.add(torso, head, legL, legR, shoeL, shoeR, armL, armR);
      if (shadowTex) addGroundContactShadow(group, shadowTex, 1.1, 0.9);
      break;
    }
  }

  group.userData.wheels = wheels;
  return group;
}

export function build3DTree(scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * scale, 0.32 * scale, 1.8 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 })
  );
  trunk.position.y = 0.9 * scale;
  trunk.castShadow = true;

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.82 });
  const crown1 = new THREE.Mesh(new THREE.ConeGeometry(1.35 * scale, 2.1 * scale, 9), foliageMat);
  crown1.position.y = 2.45 * scale;
  crown1.castShadow = true;

  const crown2 = new THREE.Mesh(
    new THREE.ConeGeometry(1.0 * scale, 1.65 * scale, 9),
    new THREE.MeshStandardMaterial({ color: 0x38a169, roughness: 0.8 })
  );
  crown2.position.y = 3.45 * scale;
  crown2.castShadow = true;

  tree.add(trunk, crown1, crown2);
  return tree;
}

export function build3DLandmarkBuilding(
  label: string,
  accentHex: number,
  width = 6.5,
  height = 4.6,
  depth = 5.0
): THREE.Group {
  const b = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.45 });
  const winMat = new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, roughness: 0.12, metalness: 0.2, clearcoat: 0.8 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  base.position.y = height / 2;
  base.castShadow = true;
  base.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.55, depth + 0.4), roofMat);
  roof.position.y = height + 0.27;
  roof.castShadow = true;

  const entrance = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 2.0, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
  );
  entrance.position.set(0, 1.0, depth / 2 + 0.06);

  // Side windows
  const winRow = new THREE.Mesh(new THREE.BoxGeometry(width - 1.2, 0.9, depth + 0.08), winMat);
  winRow.position.y = height * 0.65;

  // Floating clean sign plaque on roof front
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 64;
  const sctx = signCanvas.getContext('2d')!;
  sctx.fillStyle = '#0f172a';
  sctx.fillRect(0, 0, 256, 64);
  sctx.fillStyle = '#ffffff';
  sctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.fillText(label.toUpperCase(), 128, 34);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.85),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signMesh.position.set(0, height + 1.05, depth / 2 + 0.05);

  b.add(base, roof, entrance, winRow, signMesh);
  return b;
}
