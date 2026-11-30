/**
 * Great-circle distance between two WGS84 coordinates (km) and a simple
 * equirectangular projection used to draw geographic graphs.
 */
export interface GeoPoint {
  lat: number;
  lon: number;
}

const EARTH_RADIUS_KM = 6371;

export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toRad;
  const dLon = (b.lon - a.lon) * toRad;
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(s)));
}

export interface Projection {
  latTop: number;
  lonLeft: number;
  /** pixels per km */
  scale: number;
  /** reference latitude for the longitude shrink factor */
  refLat: number;
}

export function makeProjector(p: Projection): (lat: number, lon: number) => { x: number; y: number } {
  const kmPerDegLat = 111.32;
  const kmPerDegLon = 111.32 * Math.cos((p.refLat * Math.PI) / 180);
  return (lat: number, lon: number) => ({
    x: (lon - p.lonLeft) * kmPerDegLon * p.scale,
    y: (p.latTop - lat) * kmPerDegLat * p.scale,
  });
}
