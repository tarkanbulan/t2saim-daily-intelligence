import fs from "fs";
import path from "path";

export type VectorType = "A" | "B" | "C";

export interface InterdictionFeedStatus {
  id: string;
  name: string;
  vector: VectorType;
  url: string;
  status: string;
  itemsFetched: number;
}

export interface InterdictionAlert {
  id: string;
  date: string;
  vector: VectorType;
  vectorLabel: string;
  severity: "critical" | "high" | "medium";
  agency: string;
  title: string;
  summary: string;
  country: string;
  iso3: string;
  lat: number;
  lon: number;
  entities: string[];
  sourceName: string;
  sourceUrl: string;
}

export interface InterdictionPayload {
  schemaVersion: string;
  updatedAtUtc: string;
  updatedAtTsi: string;
  generator: string;
  scheduleTsi: string;
  summary: {
    totalAlerts: number;
    vectorA: number;
    vectorB: number;
    vectorC: number;
    countriesCovered: number;
  };
  feeds: InterdictionFeedStatus[];
  alerts: InterdictionAlert[];
}

export function getInterdictionRadarData(): InterdictionPayload | null {
  const filePath = path.join(
    process.cwd(),
    "content",
    "interdiction",
    "latest.json"
  );
  if (!fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw) as InterdictionPayload;
  } catch {
    return null;
  }
}
