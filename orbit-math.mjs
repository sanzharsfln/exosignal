export const orbitRadius = 3.8;

export function position(phase, inclination) {
  const angle = (phase - 0.5) * 2 * Math.PI;
  const tilt = inclination * Math.PI / 180;
  return {
    x: orbitRadius * Math.sin(angle),
    y: orbitRadius * Math.cos(angle) * Math.cos(tilt),
    z: orbitRadius * Math.cos(angle) * Math.sin(tilt),
  };
}

export function blockedLight(phase, inclination, radius) {
  const { x, y, z } = position(phase, inclination);
  const distance = Math.hypot(x, y);
  if (z <= 0 || distance >= 1 + radius) return 0;
  // Integrate concentric stellar rings with linear limb darkening.
  // The brighter center produces a rounded transit instead of a flat floor.
  const rings = 160, coefficient = .75;
  let blocked = 0, previousArea = 0, total = 0;
  for (let i = 1; i <= rings; i++) {
    const outer = i / rings, inner = (i - 1) / rings;
    const intensity = 1 - coefficient * (1 - Math.sqrt(1 - ((inner + outer) / 2) ** 2));
    const area = overlapArea(distance, outer, radius);
    blocked += intensity * (area - previousArea);
    total += intensity * Math.PI * (outer ** 2 - inner ** 2);
    previousArea = area;
  }
  return Math.max(0, blocked / total);
}

function overlapArea(distance, starRadius, radius) {
  if (distance >= starRadius + radius) return 0;
  if (distance <= Math.abs(starRadius - radius)) return Math.PI * Math.min(starRadius, radius) ** 2;
  const clamp = value => Math.max(-1, Math.min(1, value));
  const starAngle = Math.acos(clamp((distance ** 2 + starRadius ** 2 - radius ** 2) / (2 * distance * starRadius)));
  const planetAngle = Math.acos(clamp((distance ** 2 + radius ** 2 - starRadius ** 2) / (2 * distance * radius)));
  const triangle = Math.sqrt(Math.max(0, (-distance + starRadius + radius) * (distance + starRadius - radius) *
    (distance - starRadius + radius) * (distance + starRadius + radius))) / 2;
  return Math.max(0, starRadius ** 2 * starAngle + radius ** 2 * planetAngle - triangle);
}
