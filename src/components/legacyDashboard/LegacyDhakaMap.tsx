import { useMemo } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { getHealthAdvice, getMarkerColor } from "@/utils/environment";
import { LegacyRiskBadge } from "@/components/legacyDashboard/LegacyRiskBadge";

type AreaItem = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  aqi: number;
  waterRisk: string;
  wasteLevel: string;
  note: string;
  environmentalScore: number;
};

type ViewMode = "air" | "water" | "waste" | "combined";

const DHAKA_CENTER: [number, number] = [23.8103, 90.4125];

export function LegacyDhakaMap({ areas, viewMode }: { areas: AreaItem[]; viewMode: ViewMode }) {
  const bounds = useMemo(
    () => [
      [23.66, 90.31],
      [23.91, 90.49],
    ] as [number, number][],
    [],
  );

  return (
    <div className="legacy-map-wrap">
      <MapContainer
        center={DHAKA_CENTER}
        zoom={12}
        minZoom={11}
        maxZoom={15}
        maxBounds={bounds}
        scrollWheelZoom
        className="legacy-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {areas.map((area) => {
          const markerColor = getMarkerColor(area, viewMode, area.environmentalScore);

          return (
            <CircleMarker
              key={area.id}
              center={[area.latitude, area.longitude]}
              radius={10}
              pathOptions={{
                color: markerColor,
                fillColor: markerColor,
                fillOpacity: 0.75,
                weight: 2,
              }}
            >
              <Popup>
                <div className="legacy-popup">
                  <div className="legacy-popup-head">
                    <h3>{area.name}</h3>
                    <LegacyRiskBadge score={area.environmentalScore} />
                  </div>
                  <p>
                    <strong>AQI:</strong> {area.aqi}
                  </p>
                  <p>
                    <strong>Water risk:</strong> {area.waterRisk}
                  </p>
                  <p>
                    <strong>Waste level:</strong> {area.wasteLevel}
                  </p>
                  <p>
                    <strong>Environmental score:</strong> {area.environmentalScore}/100
                  </p>
                  <p>{area.note}</p>
                  <p className="legacy-health-advice">{getHealthAdvice(area.environmentalScore)}</p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
