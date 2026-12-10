import type { GeoPoint, RoadSegment } from './types';

export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Direct great-circle distance (km) between two points. */
export function pointDistance(a: GeoPoint, b: GeoPoint): number {
  return haversineKm(a, b);
}

/**
 * Estimates whether the straight line between two points runs near a road
 * segment (corridor distance in km). Used to decide which roads a route uses.
 */
export function nearSegment(a: GeoPoint, b: GeoPoint, seg: RoadSegment): boolean {
  const midA: GeoPoint = { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 };
  return haversineKm(a, seg.from) < 40 || haversineKm(midA, seg.to) < 40;
}

/**
 * Route estimation: picks the open road segments that best connect origin to
 * destination, applies detour factor, and returns distance, time and risk.
 * Routes are never planned through blocked or damaged segments.
 */
export interface RouteEstimate {
  path: Array<GeoPoint & { label: string }>;
  distanceKm: number;
  etaMinutes: number;
  riskScore: number;
  blockedAvoided: string[];
}

export function estimateRoute(
  origin: GeoPoint,
  originLabel: string,
  destination: GeoPoint,
  destinationLabel: string,
  roads: RoadSegment[],
  hazardSeverity: number,
): RouteEstimate {
  const usable = roads.filter((r) => r.status === 'open');
  const blockedAvoided = roads
    .filter((r) => r.status !== 'open')
    .map((r) => r.name);

  const directKm = haversineKm(origin, destination);
  const viaRoads = usable.filter((r) => serves(r, origin, destination));
  let roadKm = 0;
  let roadMinutes = 0;
  for (const seg of viaRoads) {
    roadKm += seg.baselineKm;
    roadMinutes += seg.baselineMinutes;
  }

  const detour = 1.25;
  const distanceKm = Math.max(directKm * detour, roadKm);
  const baseMinutes = Math.max(distanceKm / 1.1, roadMinutes) + 12;
  const riskBase = Math.min(90, hazardSeverity * 0.55 + directKm * 0.35);
  const openRatio = usable.length / Math.max(roads.length, 1);
  const riskScore = Math.round(Math.min(100, riskBase * (1.35 - openRatio * 0.5)));

  const path = [{ ...origin, label: originLabel }];
  const mid = usable.find((r) => serves(r, origin, destination));
  if (mid) {
    path.push({ ...mid.to, label: mid.name });
  }
  path.push({ ...destination, label: destinationLabel });

  return {
    path,
    distanceKm: Math.round(distanceKm * 10) / 10,
    etaMinutes: Math.round(baseMinutes * (1 + riskScore / 300)),
    riskScore,
    blockedAvoided,
  };
}

function serves(seg: RoadSegment, a: GeoPoint, b: GeoPoint): boolean {
  return haversineKm(a, seg.from) < 55 && haversineKm(b, seg.to) < 75;
}
