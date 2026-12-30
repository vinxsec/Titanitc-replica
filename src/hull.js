import * as THREE from 'three';

const HULL_LENGTH = 269.0; // Approximate waterline-scale length along Z
const HALF_LENGTH = HULL_LENGTH * 0.5;
const MAX_HALF_BEAM = 14.2; // Half-width at midship

const Z_SLICES = 48;
const RING_SEGMENTS = 24;

// Normalized width profile from stern (-1) to bow (+1)
function getBeamFactor(t) {
  if (t > 0.42) {
    const u = (1.0 - t) / 0.58;
    return Math.pow(Math.max(0, u), 0.72);
  }
  if (t < -0.55) {
    const u = (t + 1.0) / 0.45;
    return Math.pow(Math.max(0, u), 0.62);
  }
  return 1.0;
}

// Vertical cross-section profile: s in [0, 1] from keel bottom to sheer rail
function getCrossSectionPoint(t, s, out) {
  const beam = MAX_HALF_BEAM * getBeamFactor(t);

  // Sheer line rises slightly toward bow and stern
  const sheerLift = Math.pow(Math.abs(t), 2.2) * 2.4;
  const topY = 9.2 + sheerLift;

  // Keel rises near the bow and stern counter
  const keelLift = Math.pow(Math.abs(t), 3.0) * 4.2;
  const bottomY = -6.2 + keelLift;

  const y = THREE.MathUtils.lerp(bottomY, topY, s);

  // Flat-ish bottom rounding into vertical sides
  const sideCurve = Math.pow(Math.min(1.0, s / 0.35), 0.45);
  const x = beam * sideCurve;

  out.set(x, y);
}

function buildHullBufferGeometry() {
  const positions = [];
  const colors = [];
  const indices = [];

  const redColor = new THREE.Color('#6b1d1d');
  const blackColor = new THREE.Color('#111317');
  const pt = new THREE.Vector2();

  // Build starboard (+X) and port (-X) rings along Z
  const ringVertexCount = RING_SEGMENTS * 2 + 1;

  for (let i = 0; i <= Z_SLICES; i++) {
    const v = i / Z_SLICES;
    const t = v * 2.0 - 1.0; // -1 (stern) to +1 (bow)
    const z = t * HALF_LENGTH;

    // Starboard side: bottom -> top
    for (let j = 0; j <= RING_SEGMENTS; j++) {
      const s = j / RING_SEGMENTS;
      getCrossSectionPoint(t, s, pt);
      const y = pt.y;
      positions.push(pt.x, y, z);

      const c = y < 0 ? redColor : blackColor;
      colors.push(c.r, c.g, c.b);
    }

    // Port side: top -> bottom (skip duplicate keel seam if desired, or keep symmetric)
    for (let j = RING_SEGMENTS - 1; j >= 0; j--) {
      const s = j / RING_SEGMENTS;
      getCrossSectionPoint(t, s, pt);
      const y = pt.y;
      positions.push(-pt.x, y, z);

      const c = y < 0 ? redColor : blackColor;
      colors.push(c.r, c.g, c.b);
    }
  }

  const stride = RING_SEGMENTS * 2;

  for (let i = 0; i < Z_SLICES; i++) {
    for (let j = 0; j < stride; j++) {
      const a = i * ringVertexCount + j;
      const b = (i + 1) * ringVertexCount + j;
      const c = (i + 1) * ringVertexCount + (j + 1);
      const d = i * ringVertexCount + (j + 1);

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}

function buildSheerStripe(offsetSide) {
  const points = [];
  const pt = new THREE.Vector2();

  for (let i = 0; i <= Z_SLICES; i++) {
    const t = (i / Z_SLICES) * 2.0 - 1.0;
    const z = t * HALF_LENGTH;
    getCrossSectionPoint(t, 0.96, pt);
    points.push(new THREE.Vector3(offsetSide * (pt.x + 0.08), pt.y, z));
  }

  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, 96, 0.14, 6, false);
  const material = new THREE.MeshStandardMaterial({
    color: '#c9a227',
    roughness: 0.35,
    metalness: 0.75,
  });

  return new THREE.Mesh(geometry, material);
}

export function createHull() {
  const group = new THREE.Group();
  group.name = 'titanic-hull';

  const hullGeometry = buildHullBufferGeometry();
  const hullMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.65,
    metalness: 0.15,
    side: THREE.DoubleSide, // Safe check while tuning winding; tighten later
  });

  const hullMesh = new THREE.Mesh(hullGeometry, hullMaterial);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  group.add(hullMesh);

  group.add(buildSheerStripe(1));
  group.add(buildSheerStripe(-1));

  return group;
}
