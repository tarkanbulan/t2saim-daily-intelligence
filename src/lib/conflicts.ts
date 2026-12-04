import fs from "fs";
import path from "path";

export type ConflictLevel =
  | "AKTIF_CATISMA"
  | "TIRMANMA_GERILIM"
  | "ATESKES_DEESKALASYON";

export interface ConflictEvent {
  id: string;
  date: string;
  level: ConflictLevel;
  levelLabel: string;
  theater: string;
  country: string;
  iso3: string;
  lat: number;
  lon: number;
  chokepointImpact: string;
  sourceName: string;
  title: string;
  sourceUrl: string;
}

export interface ConflictPayload {
  schemaVersion: string;
  updatedAtUtc: string;
  updatedAtTsi: string;
  scheduleTsi: string;
  summary: {
    totalEvents: number;
    activeConflict: number;
    escalation: number;
    deescalation: number;
    theatersCovered: number;
  };
  theaters: { theater: string; status: string; count: number }[];
  events: ConflictEvent[];
}

export function getConflictRadarData(): ConflictPayload | null {
  const filePath = path.join(process.cwd(), "content", "conflicts", "latest.json");
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as ConflictPayload;
  } catch {
    return null;
  }
}
