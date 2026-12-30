import * as THREE from 'three';

// Shared wave parameters: [dirX, dirZ, steepness, wavelength]
// Keeping these in one place guarantees the JS buoyancy matches the GPU shader.
const WAVES = [
  { dir: [1.0, 0.25], steepness: 0.14, wavelength: 48.0 },
  { dir: [0.65, 0.75], steepness: 0.1, wavelength: 28.0 },
  { dir: [-0.3, 0.95], steepness: 0.08, wavelength: 16.0 },
  { dir: [0.2, -0.95], steepness: 0.05, wavelength: 10.0 },
];

/**
 * Pure JavaScript height calculation for buoyancy sampling.
 * Uses the exact same math as the GLSL vertex shader below.
 */
export function getWaveHeight(x, z, time) {
  let y = 0;

  for (const w of WAVES) {
    const k = (2.0 * Math.PI) / w.wavelength;
    const c = Math.sqrt(9.8 / k); // Deep-water wave speed
    const len = Math.hypot(w.dir[0], w.dir[1]);
    const dx = w.dir[0] / len;
    const dz = w.dir[1] / len;

    const f = k * (dx * x + dz * z - c * time);
    const a = w.steepness / k;

    y += a * Math.sin(f);
  }

  return y;
}

const vertexShader = /* glsl */ `
  uniform float uTime;

  varying vec3 vWorldPos;
  varying float vWaveHeight;

  struct Wave {
    vec2 dir;
    float steepness;
    float wavelength;
  };

  vec3 gerstnerWave(Wave w, vec3 p, inout vec3 tangent, inout vec3 binormal) {
    float k = 6.28318530718 / w.wavelength;
    float c = sqrt(9.8 / k);
    vec2 d = normalize(w.dir);
    float f = k * (dot(d, p.xz) - c * uTime);
    float a = w.steepness / k;

    // Accumulate analytical tangent & binormal for crisp wave normals
    tangent += vec3(
      -d.x * d.x * (w.steepness * sin(f)),
       d.x * (w.steepness * cos(f)),
      -d.x * d.y * (w.steepness * sin(f))
    );
    binormal += vec3(
      -d.x * d.y * (w.steepness * sin(f)),
       d.y * (w.steepness * cos(f)),
      -d.y * d.y * (w.steepness * sin(f))
    );

    return vec3(
      d.x * (a * cos(f)),
      a * sin(f),
      d.y * (a * cos(f))
    );
  }

  void main() {
    vec3 gridPoint = position;
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 p = gridPoint;

    Wave w1 = Wave(vec2(${WAVES[0].dir[0].toFixed(2)}, ${WAVES[0].dir[1].toFixed(2)}), ${WAVES[0].steepness.toFixed(2)}, ${WAVES[0].wavelength.toFixed(1)});
    Wave w2 = Wave(vec2(${WAVES[1].dir[0].toFixed(2)}, ${WAVES[1].dir[1].toFixed(2)}), ${WAVES[1].steepness.toFixed(2)}, ${WAVES[1].wavelength.toFixed(1)});
    Wave w3 = Wave(vec2(${WAVES[2].dir[0].toFixed(2)}, ${WAVES[2].dir[1].toFixed(2)}), ${WAVES[2].steepness.toFixed(2)}, ${WAVES[2].wavelength.toFixed(1)});
    Wave w4 = Wave(vec2(${WAVES[3].dir[0].toFixed(2)}, ${WAVES[3].dir[1].toFixed(2)}), ${WAVES[3].steepness.toFixed(2)}, ${WAVES[3].wavelength.toFixed(1)});

    p += gerstnerWave(w1, gridPoint, tangent, binormal);
    p += gerstnerWave(w2, gridPoint, tangent, binormal);
    p += gerstnerWave(w3, gridPoint, tangent, binormal);
    p += gerstnerWave(w4, gridPoint, tangent, binormal);

    vWaveHeight = p.y;
    vec4 worldPosition = modelMatrix * vec4(p, 1.0);
    vWorldPos = worldPosition.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uFoamColor;
  uniform vec3 uSkyColor;

  varying vec3 vWorldPos;
  varying float vWaveHeight;

  void main() {
    // Reconstruct surface normal from screen-space derivatives
    vec3 dx = dFdx(vWorldPos);
    vec3 dy = dFdy(vWorldPos);
    vec3 normal = normalize(cross(dx, dy));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 sunDir = normalize(uSunDir);

    // Fresnel effect: darker looking straight down, reflective at grazing angles
    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 4.0);

    // Mix deep North Atlantic indigo with lighter teal-blue near wave crests
    float crestFactor = smoothstep(-2.0, 2.2, vWaveHeight);
    vec3 waterColor = mix(uDeepColor, uShallowColor, crestFactor * 0.65);
    waterColor = mix(waterColor, uSkyColor, fresnel * 0.55);

    // Subtle moonlight / specular glint on the swells
    vec3 halfVec = normalize(sunDir + viewDir);
    float spec = pow(max(dot(normal, halfVec), 0.0), 96.0);
    waterColor += vec3(0.85, 0.90, 1.0) * spec * 0.9;

    // Faint sea foam on the sharpest peaks
    float foam = smoothstep(1.6, 2.4, vWaveHeight);
    waterColor = mix(waterColor, uFoamColor, foam * 0.45);

    // Fade distant horizon smoothly into night mist
    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(180.0, 480.0, dist);
    waterColor = mix(waterColor, uSkyColor * 0.4, fogFactor);

    gl_FragColor = vec4(waterColor, 1.0);
  }
`;

export function createOcean() {
  const geometry = new THREE.PlaneGeometry(1000, 1000, 220, 220);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.4, 0.6, -0.7) },
      uDeepColor: { value: new THREE.Color('#04101f') }, // North Atlantic dark abyss
      uShallowColor: { value: new THREE.Color('#0c2d48') },
      uFoamColor: { value: new THREE.Color('#b8c9d9') },
      uSkyColor: { value: new THREE.Color('#132338') },
    },
    vertexShader,
    fragmentShader,
  });

  const mesh = new THREE.Mesh(geometry, material);

  return {
    mesh,
    update(time) {
      material.uniforms.uTime.value = time;
    },
  };
}
