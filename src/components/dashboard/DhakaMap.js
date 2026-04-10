"use client";

import { useMemo } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { getHealthAdvice, getMarkerColor } from "@/utils/environment";
import RiskBadge from "@/components/dashboard/RiskBadge";

const DHAKA_CENTER = [23.8103, 90.4125];

export default function DhakaMap({ areas, viewMode }) {
  const bounds = useMemo(
    () => [
      [23.66, 90.31],
      [23.91, 90.49],
    ],
    [],
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-lg">
      <MapContainer
        center={DHAKA_CENTER}
        zoom={12}
        minZoom={11}
        maxZoom={15}
        maxBounds={bounds}
        scrollWheelZoom
        className="h-[420px] w-full"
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
                <div className="min-w-[220px] space-y-2 text-sm text-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900">{area.name}</h3>
                    <RiskBadge score={area.environmentalScore} />
                  </div>
                  <p>
                    <span className="font-semibold">AQI:</span> {area.aqi}
                  </p>
                  <p>
                    <span className="font-semibold">Water risk:</span> {area.waterRisk}
                  </p>
                  <p>
                    <span className="font-semibold">Waste level:</span> {area.wasteLevel}
                  </p>
                  <p>
                    <span className="font-semibold">Environmental score:</span>{" "}
                    {area.environmentalScore}/100
                  </p>
                  <p className="text-slate-600">{area.note}</p>
                  <p className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                    {getHealthAdvice(area.environmentalScore)}
                  </p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
