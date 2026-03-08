import { NextRequest, NextResponse } from "next/server";
import { fetchOpenChargeMapStations, FALLBACK_STATIONS } from "@/lib/charging-stations";
import type { ChargingStation } from "@/lib/charging-context";

type Body = {
  latitude: number;
  longitude: number;
  radiusKm?: number;
};

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Rayon de la Terre en km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

type StationWithDistance = ChargingStation & { distanceKm: number };

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { latitude, longitude, radiusKm = 50 } = body;

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  let allStations: ChargingStation[] = [];

  try {
    // Essayer de récupérer les stations depuis OpenChargeMap
    allStations = await fetchOpenChargeMapStations();
  } catch {
    // En cas d'erreur, utiliser les stations de fallback
    allStations = FALLBACK_STATIONS;
  }

  // Calculer la distance pour chaque station et filtrer par rayon
  const stationsWithDistance: StationWithDistance[] = allStations
    .map((station) => ({
      ...station,
      distanceKm: calculateDistance(latitude, longitude, station.latitude, station.longitude),
    }))
    .filter((station) => station.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  // Grouper par rayons
  const byRadius = {
    within5km: stationsWithDistance.filter((s) => s.distanceKm <= 5),
    within10km: stationsWithDistance.filter((s) => s.distanceKm <= 10),
    within25km: stationsWithDistance.filter((s) => s.distanceKm <= 25),
    within50km: stationsWithDistance.filter((s) => s.distanceKm <= 50),
    within100km: stationsWithDistance.filter((s) => s.distanceKm <= 100),
    all: stationsWithDistance,
  };

  return NextResponse.json({
    userLocation: { latitude, longitude },
    radiusKm,
    totalFound: stationsWithDistance.length,
    byRadius: {
      within5km: byRadius.within5km.length,
      within10km: byRadius.within10km.length,
      within25km: byRadius.within25km.length,
      within50km: byRadius.within50km.length,
      within100km: byRadius.within100km.length,
    },
    stations: stationsWithDistance,
  });
}
