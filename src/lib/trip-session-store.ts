type TripSession = {
  tripId: string;
  status: "paused" | "active" | "completed";
  pausedAt: string;
  segmentIndex?: number;
  batteryPctBefore?: number;
  batteryPctAfter?: number;
  didRecharge?: boolean;
  notes?: string;
  remainingCoords?: [number, number][];
  distanceKm?: number;
  logbook?: Array<{
    id_segment: number;
    distance_km: number;
    conso_reelle_kwh?: number;
    conso_theorique_kwh?: number;
    cout_eur?: number;
    meteo?: { temperature_c?: number; pluie_mmh?: number };
  }>;
  realTripData?: {
    totalDistanceKm: number;
    totalEnergyUsedKwh: number;
    totalCostEur: number;
    totalStops: number;
    totalRecharges: number;
    totalRechargeKwh: number;
    totalRechargeCostEur: number;
    stops: Array<{
      segmentIndex: number;
      reason: string;
      batteryBefore: number;
      batteryAfter: number;
      didRecharge: boolean;
      timestamp: string;
    }>;
  };
};

const store = new Map<string, TripSession>();

export function saveTripSession(session: TripSession) {
  store.set(session.tripId, session);
  return session;
}

export function getTripSession(tripId: string) {
  return store.get(tripId) ?? null;
}

export function markTripActive(tripId: string, batteryPctAfter?: number) {
  const cur = store.get(tripId);
  if (!cur) return null;
  const next: TripSession = {
    ...cur,
    status: "active",
    batteryPctAfter: batteryPctAfter ?? cur.batteryPctAfter ?? cur.batteryPctBefore,
  };
  store.set(tripId, next);
  return next;
}

export function getTripHistory(tripId: string) {
  const cur = store.get(tripId);
  if (!cur) return null;
  const distance = Number(cur.distanceKm ?? 0);
  return {
    distance_validee_km: distance,
    segments_valides: distance > 0 ? cur.logbook ?? [] : [],
  };
}

export function updateRealTripData(tripId: string, stopData: {
  segmentIndex: number;
  reason: string;
  batteryBefore: number;
  batteryAfter: number;
  didRecharge: boolean;
}) {
  const cur = store.get(tripId);
  if (!cur) return null;

  const existingData = cur.realTripData || {
    totalDistanceKm: 0,
    totalEnergyUsedKwh: 0,
    totalCostEur: 0,
    totalStops: 0,
    totalRecharges: 0,
    totalRechargeKwh: 0,
    totalRechargeCostEur: 0,
    stops: [],
  };

  const rechargeKwh = stopData.didRecharge ? (stopData.batteryAfter - stopData.batteryBefore) * 0.75 : 0;
  const rechargeCost = rechargeKwh * 0.35;

  const updated: TripSession = {
    ...cur,
    realTripData: {
      ...existingData,
      totalStops: existingData.totalStops + 1,
      totalRecharges: existingData.totalRecharges + (stopData.didRecharge ? 1 : 0),
      totalRechargeKwh: existingData.totalRechargeKwh + rechargeKwh,
      totalRechargeCostEur: existingData.totalRechargeCostEur + rechargeCost,
      stops: [
        ...existingData.stops,
        {
          ...stopData,
          timestamp: new Date().toISOString(),
        },
      ],
    },
  };

  store.set(tripId, updated);
  return updated;
}

export function completeTripSession(tripId: string) {
  const cur = store.get(tripId);
  if (!cur) return null;
  const updated: TripSession = {
    ...cur,
    status: "completed",
  };
  store.set(tripId, updated);
  return updated;
}

export function getRealTripData(tripId: string) {
  const cur = store.get(tripId);
  return cur?.realTripData ?? null;
}
