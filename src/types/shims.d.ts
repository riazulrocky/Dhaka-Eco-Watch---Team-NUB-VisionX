declare module "@/utils/environment" {
  type RiskLevel = "low" | "medium" | "high";

  export function aqiToAirRisk(aqi: number): number;
  export function levelToRisk(level: string): number;
  export function calculateEnvironmentalScore(area: {
    aqi: number;
    waterRisk: string;
    wasteLevel: string;
  }): number;
  export function getScoreColor(score: number): "green" | "yellow" | "red";
  export function getRiskBadgeClass(score: number): string;
  export function getMarkerColor(
    area: { aqi: number; waterRisk: string; wasteLevel: string },
    mode: "air" | "water" | "waste" | "combined",
    score: number,
  ): string;
  export function getHealthAdvice(score: number): string;
  export function sortBySafest<T extends { environmentalScore: number; aqi: number }>(areas: T[]): T[];
  export function sortByHighestRisk<T extends { environmentalScore: number; aqi: number }>(areas: T[]): T[];
  export function updateWaterRisk(level: RiskLevel | string): RiskLevel | string;
  export function updateWasteRisk(level: RiskLevel | string): RiskLevel | string;
}

declare module "react-leaflet" {
  import * as React from "react";
  export const MapContainer: React.ComponentType<any>;
  export const TileLayer: React.ComponentType<any>;
  export const CircleMarker: React.ComponentType<any>;
  export const Popup: React.ComponentType<any>;
}
