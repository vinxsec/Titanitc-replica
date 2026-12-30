import * as THREE from 'three';

const FUNNEL_RAKE = (9.5 * Math.PI) / 180; // Backward tilt (~9.5 degrees)
const FUNNEL_Z_POSITIONS = [52.0, 22.0, -8.0, -38.0];

function createFunnel(zPos, baseY = 18.2) {
  const group = new THREE.Group();
  group.name = `funnel-${zPos}`;

  const radius = 3.1;
  const height = 18.5;
  const blackCapHeight = 4.2;

  const buffMat = new THREE.MeshStandardMaterial({
    color: '#c89666', // White Star Buff
    roughness: 0.62,
    metalness: 0.12,
  });

  const blackMat = new THREE.MeshStandardMaterial({
    color: '#111317',
    roughness: 0.55,
    metalness: 0.25,
  });

  const buffBody = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.04, height - blackCapHeight, 24, 1, false),
    buffMat
  );
  buffBody.scale.set(0.78, 1.0, 1.25); // Elliptical funnel cross-section
  buffBody.position.y = (height - blackCapHeight) * 0.5;
  buffBody.castShadow = true;
  group.add(buffBody);

  const blackCap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.02, radius, blackCapHeight, 24, 1, false),
    blackMat
  );
  blackCap.scale.set(0.78, 1.0, 1.25);
  blackCap.position.y = height - blackCapHeight * 0.5;
  blackCap.castShadow = true;
  group.add(blackCap);

  // Thin steam pipe running up the aft face
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, height * 0.88, 10), blackMat);
  pipe.position.set(0, height * 0.44, -radius * 1.28);
  group.add(pipe);

  group.position.set(0, baseY, zPos);
  group.rotation.x = -FUNNEL_RAKE;
  return group;
}

function createMast(zPos, height, baseY = 10.5) {
  const group = new THREE.Group();
  const mastMat = new THREE.MeshStandardMaterial({
    color: '#6e4b32',
    roughness: 0.78,
    metalness: 0.08,
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, height, 10), mastMat);
  pole.position.y = height * 0.5;
  pole.castShadow = true;
  group.add(pole);

  // Crow's nest ring near the upper third
  const crowsNest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.8, 0.9, 14),
    new THREE.MeshStandardMaterial({ color: '#1b1d21', roughness: 0.7 })
  );
  crowsNest.position.y = height * 0.62;
  group.add(crowsNest);

  group.position.set(0, baseY, zPos);
  return group;
}

function createInstancedPortholes() {
  const geometry = new THREE.CylinderGeometry(0.26, 0.26, 0.25, 10);
  geometry.rotateZ(Math.PI / 2);

  const material = new THREE.MeshStandardMaterial({
    color: '#ffdf9e',
    emissive: '#ffbe55',
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const rows = [
    { y: 4.8, count: 42, zStart: -96, zEnd: 96, halfWidth: 13.7 },
    { y: 11.2, count: 34, zStart: -78, zEnd: 78, halfWidth: 12.7 },
    { y: 14.3, count: 28, zStart: -68, zEnd: 68, halfWidth: 11.5 },
  ];

  const totalInstances = rows.reduce((sum, r) => sum + r.count * 2, 0);
  const instanced = new THREE.InstancedMesh(geometry, material, totalInstances);
  instanced.name = 'portholes';

  const dummy = new THREE.Object3D();
  let idx = 0;

  for (const row of rows) {
    for (let i = 0; i < row.count; i++) {
      const t = row.count === 1 ? 0.5 : i / (row.count - 1);
      const z = THREE.MathUtils.lerp(row.zStart, row.zEnd, t);
      const taper = 1.0 - Math.pow(Math.abs(z) / 130, 2.4) * 0.35;
      const xBase = row.halfWidth * taper;

      // Starboard
      dummy.position.set(xBase, row.y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      instanced.setMatrixAt(idx++, dummy.matrix);

      // Port
      dummy.position.set(-xBase, row.y, z);
      dummy.updateMatrix();
      instanced.setMatrixAt(idx++, dummy.matrix);
    }
  }

  instanced.instanceMatrix.needsUpdate = true;
  return instanced;
}

function createInstancedLifeboats() {
  const hullGeo = new THREE.BoxGeometry(1.5, 1.05, 5.2);
  const mat = new THREE.MeshStandardMaterial({
    color: '#d8d5ce',
    roughness: 0.78,
    metalness: 0.05,
  });

  const boatPositions = [-58, -48, -36, -26, -14, -4, 8, 18, 30, 40];
  const instanced = new THREE.InstancedMesh(hullGeo, mat, boatPositions.length * 2);
  instanced.name = 'lifeboats';
  instanced.castShadow = true;

  const dummy = new THREE.Object3D();
  let idx = 0;

  for (const z of boatPositions) {
    // Starboard Boat Deck edge
    dummy.position.set(9.9, 18.7, z);
    dummy.updateMatrix();
    instanced.setMatrixAt(idx++, dummy.matrix);

    // Port Boat Deck edge
    dummy.position.set(-9.9, 18.7, z);
    dummy.updateMatrix();
    instanced.setMatrixAt(idx++, dummy.matrix);
  }

  instanced.instanceMatrix.needsUpdate = true;
  return instanced;
}

export function createDetails() {
  const group = new THREE.Group();
  group.name = 'titanic-details';

  for (const zPos of FUNNEL_Z_POSITIONS) {
    group.add(createFunnel(zPos));
  }

  // Fore and aft masts
  group.add(createMast(96.0, 38.0, 10.8));
  group.add(createMast(-88.0, 34.0, 10.8));

  group.add(createInstancedPortholes());
  group.add(createInstancedLifeboats());

  return group;
}
