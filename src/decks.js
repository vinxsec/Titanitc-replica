import * as THREE from 'three';

function createDeckShape(halfWidth, halfLength, bowRoundness = 0.28, sternRoundness = 0.22) {
  const shape = new THREE.Shape();

  // Start at stern center (-Y in 2D shape space -> aft after rotation)
  shape.moveTo(0, -halfLength);

  // Starboard side aft -> forward
  shape.lineTo(halfWidth, -halfLength * (1 - sternRoundness));
  shape.lineTo(halfWidth, halfLength * (1 - bowRoundness));
  shape.quadraticCurveTo(halfWidth * 0.92, halfLength, 0, halfLength);

  // Port side forward -> aft
  shape.quadraticCurveTo(
    -halfWidth * 0.92,
    halfLength,
    -halfWidth,
    halfLength * (1 - bowRoundness)
  );
  shape.lineTo(-halfWidth, -halfLength * (1 - sternRoundness));
  shape.closePath();

  return shape;
}

function makeExtrudedTier({
  halfWidth,
  halfLength,
  height,
  yOffset,
  zOffset = 0,
  color = '#e8e6e1',
  bowRoundness = 0.28,
  sternRoundness = 0.22,
  bevel = 0.12,
}) {
  const shape = createDeckShape(halfWidth, halfLength, bowRoundness, sternRoundness);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 16,
  });

  // Map 2D (x, y) -> 3D (x, z) with thickness along +Y
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
    metalness: 0.08,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, yOffset, zOffset);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeTeakDeckCap(halfWidth, halfLength, yOffset, zOffset = 0) {
  const shape = createDeckShape(halfWidth * 0.985, halfLength * 0.99, 0.26, 0.2);
  const geometry = new THREE.ShapeGeometry(shape, 16);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.MeshStandardMaterial({
    color: '#4a3222',
    roughness: 0.88,
    metalness: 0.04,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, yOffset + 0.04, zOffset);
  mesh.receiveShadow = true;
  return mesh;
}

function createWheelhouseBridge(yOffset, zOffset) {
  const bridgeGroup = new THREE.Group();
  bridgeGroup.name = 'bridge';

  const cabinMat = new THREE.MeshStandardMaterial({
    color: '#e8e6e1',
    roughness: 0.65,
    metalness: 0.1,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#1b2b38',
    roughness: 0.15,
    metalness: 0.7,
  });

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2.8, 5.2), cabinMat);
  cabin.position.set(0, yOffset + 1.4, zOffset);
  cabin.castShadow = true;
  bridgeGroup.add(cabin);

  // Wing extensions overhanging the Boat Deck
  const wings = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.6, 2.4), cabinMat);
  wings.position.set(0, yOffset + 2.4, zOffset + 1.1);
  bridgeGroup.add(wings);

  const glazing = new THREE.Mesh(new THREE.BoxGeometry(15.7, 0.9, 5.35), glassMat);
  glazing.position.set(0, yOffset + 2.0, zOffset);
  bridgeGroup.add(glazing);

  return bridgeGroup;
}

export function createSuperstructure() {
  const group = new THREE.Group();
  group.name = 'titanic-superstructure';

  // Forecastle & aft poop deck (sit just above the sheer line)
  group.add(
    makeExtrudedTier({
      halfWidth: 11.2,
      halfLength: 36.0,
      height: 2.2,
      yOffset: 8.6,
      zOffset: 92.0,
      bowRoundness: 0.45,
      sternRoundness: 0.1,
    })
  );
  group.add(makeTeakDeckCap(11.0, 35.0, 10.8, 92.0));

  // Main / Shelter & Promenade superstructure tiers
  group.add(
    makeExtrudedTier({
      halfWidth: 12.6,
      halfLength: 92.0,
      height: 3.4,
      yOffset: 9.4,
      zOffset: -2.0,
      bowRoundness: 0.22,
      sternRoundness: 0.22,
    })
  );
  group.add(makeTeakDeckCap(12.5, 91.0, 12.8, -2.0));

  // Upper Promenade / A-Deck block
  group.add(
    makeExtrudedTier({
      halfWidth: 11.4,
      halfLength: 78.0,
      height: 3.0,
      yOffset: 12.8,
      zOffset: -4.0,
      color: '#f0eee9',
      bowRoundness: 0.18,
      sternRoundness: 0.18,
    })
  );
  group.add(makeTeakDeckCap(11.3, 77.0, 15.8, -4.0));

  // Boat Deck (supports funnels, lifeboats, and bridge)
  group.add(
    makeExtrudedTier({
      halfWidth: 9.8,
      halfLength: 64.0,
      height: 2.4,
      yOffset: 15.8,
      zOffset: -6.0,
      color: '#f2f0eb',
      bowRoundness: 0.16,
      sternRoundness: 0.16,
    })
  );
  group.add(makeTeakDeckCap(9.7, 63.0, 18.2, -6.0));

  // Bridge / Wheelhouse near the forward Boat Deck edge
  group.add(createWheelhouseBridge(18.2, 50.0));

  return group;
}
