import * as THREE from 'three';
import { getWaveHeight } from './ocean.js';

/**
 * Samples Gerstner wave heights around the hull and applies damped
 * heave (Y), pitch (X), and roll (Z) to the parent ship group.
 */
export function createBuoyancyController(options = {}) {
  const {
    halfLength = 115.0, // Sample distance forward/aft from center along Z
    halfWidth = 12.5, // Sample distance port/starboard from center along X
    heaveLerp = 0.05, // Vertical inertia (lower = heavier)
    tiltLerp = 0.04, // Angular inertia
    pitchScale = 0.35, // Dampens bow/stern climb on long swells
    rollScale = 0.35, // Dampens side-to-side listing
  } = options;

  const tmpPos = new THREE.Vector3();

  function sampleWorldHeight(shipGroup, localX, localZ, time) {
    tmpPos.set(localX, 0, localZ);
    shipGroup.localToWorld(tmpPos);
    return getWaveHeight(tmpPos.x, tmpPos.z, time);
  }

  return function updateBuoyancy(shipGroup, time, delta = 1 / 60) {
    if (!shipGroup) return;

    const hBow = sampleWorldHeight(shipGroup, 0, halfLength, time);
    const hStern = sampleWorldHeight(shipGroup, 0, -halfLength, time);
    const hPort = sampleWorldHeight(shipGroup, -halfWidth, 0, time);
    const hStar = sampleWorldHeight(shipGroup, halfWidth, 0, time);

    const frameFactor = Math.min(delta * 60, 2.5);
    const yFactor = 1.0 - Math.pow(1.0 - heaveLerp, frameFactor);
    const rotFactor = 1.0 - Math.pow(1.0 - tiltLerp, frameFactor);

    // 1. Heave (mean waterline height)
    const targetY = (hBow + hStern + hPort + hStar) * 0.25;
    shipGroup.position.y = THREE.MathUtils.lerp(shipGroup.position.y, targetY, yFactor);

    // 2. Pitch (bow up/down along Z; negative X rotation lifts +Z in right-handed coords)
    const pitchSlope = Math.atan2(hBow - hStern, halfLength * 2.0);
    const targetPitch = -pitchSlope * pitchScale;
    shipGroup.rotation.x = THREE.MathUtils.lerp(shipGroup.rotation.x, targetPitch, rotFactor);

    // 3. Roll (port/starboard tilt along X)
    const rollSlope = Math.atan2(hPort - hStar, halfWidth * 2.0);
    const targetRoll = rollSlope * rollScale;
    shipGroup.rotation.z = THREE.MathUtils.lerp(shipGroup.rotation.z, targetRoll, rotFactor);
  };
}
