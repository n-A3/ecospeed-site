"use client";

import { useState } from "react";
import type { ChargingStation } from "@/lib/charging-context";

type StationWithDistance = ChargingStation & { distanceKm: number };

type NearbyResponse = {
  userLocation: { latitude: number; longitude: number };
  radiusKm: number;
  totalFound: number;
  byRadius: {
    within5km: number;
    within10km: number;
    within25km: number;
    within50km: number;
    within100km: number;
  };
  stations: StationWithDistance[];
};

export default function NearbyStations() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [nearbyData, setNearbyData] = useState<NearbyResponse | null>(null);
  const [selectedRadius, setSelectedRadius] = useState<number>(50);
  const [filterRadius, setFilterRadius] = useState<"all" | "5" | "10" | "25" | "50" | "100">("all");

  const getCurrentLocation = () => {
    setLoading(true);
    setError("");

    if (!navigator.geolocation) {
      setError("La géolocalisation n'est pas supportée par votre navigateur");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation({ lat: latitude, lon: longitude });

        try {
          const response = await fetch("/api/charging-stations/nearby", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ latitude, longitude, radiusKm: selectedRadius }),
          });

          if (!response.ok) {
            throw new Error("Erreur lors de la récupération des bornes");
          }

          const data = (await response.json()) as NearbyResponse;
          setNearbyData(data);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Erreur de chargement");
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        setError(`Erreur de géolocalisation: ${err.message}`);
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const filteredStations = nearbyData?.stations.filter((station) => {
    if (filterRadius === "all") return true;
    const maxDist = parseInt(filterRadius);
    return station.distanceKm <= maxDist;
  }) ?? [];

  return (
    <div className="nearby-stations">
      <h2>🗺️ Bornes de recharge à proximité</h2>

      <div className="nearby-controls">
        <div className="nearby-inline">
          <label>Rayon de recherche:</label>
          <select value={selectedRadius} onChange={(e) => setSelectedRadius(Number(e.target.value))}>
            <option value={5}>5 km</option>
            <option value={10}>10 km</option>
            <option value={25}>25 km</option>
            <option value={50}>50 km</option>
            <option value={100}>100 km</option>
          </select>
          <button type="button" onClick={getCurrentLocation} disabled={loading}>
            {loading ? "📍 Localisation..." : "📍 Me localiser"}
          </button>
        </div>

        {userLocation && (
          <p className="user-location">
            📍 Votre position: {userLocation.lat.toFixed(4)}, {userLocation.lon.toFixed(4)}
          </p>
        )}
      </div>

      {error && <p className="nearby-error">{error}</p>}

      {nearbyData && (
        <>
          <div className="nearby-summary">
            <h3>📊 Résumé</h3>
            <div className="summary-grid">
              <div className="summary-item">
                <span className="summary-label">&lt; 5 km:</span>
                <span className="summary-value">{nearbyData.byRadius.within5km} bornes</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">&lt; 10 km:</span>
                <span className="summary-value">{nearbyData.byRadius.within10km} bornes</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">&lt; 25 km:</span>
                <span className="summary-value">{nearbyData.byRadius.within25km} bornes</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">&lt; 50 km:</span>
                <span className="summary-value">{nearbyData.byRadius.within50km} bornes</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">&lt; 100 km:</span>
                <span className="summary-value">{nearbyData.byRadius.within100km} bornes</span>
              </div>
              <div className="summary-item summary-total">
                <span className="summary-label">Total trouvé:</span>
                <span className="summary-value">{nearbyData.totalFound} bornes</span>
              </div>
            </div>
          </div>

          <div className="nearby-filter">
            <label>Filtrer par distance:</label>
            <div className="filter-buttons">
              <button
                type="button"
                className={filterRadius === "all" ? "active" : ""}
                onClick={() => setFilterRadius("all")}
              >
                Toutes
              </button>
              <button
                type="button"
                className={filterRadius === "5" ? "active" : ""}
                onClick={() => setFilterRadius("5")}
              >
                &lt; 5 km
              </button>
              <button
                type="button"
                className={filterRadius === "10" ? "active" : ""}
                onClick={() => setFilterRadius("10")}
              >
                &lt; 10 km
              </button>
              <button
                type="button"
                className={filterRadius === "25" ? "active" : ""}
                onClick={() => setFilterRadius("25")}
              >
                &lt; 25 km
              </button>
              <button
                type="button"
                className={filterRadius === "50" ? "active" : ""}
                onClick={() => setFilterRadius("50")}
              >
                &lt; 50 km
              </button>
              <button
                type="button"
                className={filterRadius === "100" ? "active" : ""}
                onClick={() => setFilterRadius("100")}
              >
                &lt; 100 km
              </button>
            </div>
          </div>

          <div className="stations-list">
            <h3>🔌 Bornes trouvées ({filteredStations.length})</h3>
            {filteredStations.length === 0 ? (
              <p>Aucune borne trouvée dans ce rayon</p>
            ) : (
              <div className="stations-grid">
                {filteredStations.map((station, idx) => (
                  <div key={idx} className="station-card">
                    <div className="station-header">
                      <h4>{station.name}</h4>
                      <span className={`station-status ${station.status === "Dispo" ? "available" : "unavailable"}`}>
                        {station.status}
                      </span>
                    </div>
                    <div className="station-details">
                      <p className="station-distance">📏 {station.distanceKm.toFixed(2)} km</p>
                      <p className="station-power">⚡ {station.powerKw} kW</p>
                      {station.operator && <p className="station-operator">🏢 {station.operator}</p>}
                      {station.price && <p className="station-price">💰 {station.price}</p>}
                      {station.address && <p className="station-address">📍 {station.address}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
