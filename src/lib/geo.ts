const DEG2RAD = Math.PI / 180;

/** Converts geographic coordinates to a Y-up unit-sphere vector. */
export function latLngToVec3(
  lat: number,
  lng: number,
  radius = 1,
): [number, number, number] {
  const latRad = lat * DEG2RAD;
  const lngRad = lng * DEG2RAD;
  const cosLat = Math.cos(latRad);
  return [
    cosLat * Math.cos(lngRad) * radius,
    Math.sin(latRad) * radius,
    cosLat * Math.sin(lngRad) * radius,
  ];
}
