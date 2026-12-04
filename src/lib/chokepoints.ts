import fs from "fs";
import path from "path";

export type ChokepointStatus =
  | "CRITICAL_STRESS"
  | "ELEVATED_STRESS"
  | "REROUTING_SPIKE"
  | "NORMAL";

export interface ChokepointDay {
  date: string;
  total: number;
  tanker: number;
  container: number;
  capacity: number;
}

export interface ChokepointItem {
  id: string;
  nameEn: string;
  nameTr: string;
  lat: number;
  lon: number;
  cargo: string;
  latestDate: string;
  latestTotal: number;
  latestTanker: number;
  latestContainer: number;
  latestCapacity: number;
  avg7Total: number;
  avg90Total: number;
  pctChange7v90: number;
  avg7Tanker: number;
  avg90Tanker: number;
  tankerPctChange: number;
  status: ChokepointStatus;
  statusLabel: string;
  trend30: ChokepointDay[];
}

export interface EnergyFxQuote {
  symbol: string;
  label: string;
  unit: string;
  price: number;
  pctChange: number | null;
}

export interface EnergyFxBand {
  tcmbDate: string | null;
  usdTry: number | null;
  eurTry: number | null;
  quotes: EnergyFxQuote[];
}

export interface ChokepointPayload {
  schemaVersion: string;
  source: string;
  sourceUrl: string;
  updatedAtUtc: string;
  updatedAtTsi: string;
  latestObservationDate: string;
  scheduleTsi: string;
  energyFx?: EnergyFxBand;
  summary: {
    totalChokepoints: number;
    criticalStress: number;
    elevatedStress: number;
    reroutingSpike: number;
    normal: number;
  };
  chokepoints: ChokepointItem[];
}

export function getChokepointRadarData(): ChokepointPayload | null {
  const filePath = path.join(
    process.cwd(),
    "content",
    "chokepoints",
    "latest.json"
  );
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as ChokepointPayload;
  } catch {
    return null;
  }
}
