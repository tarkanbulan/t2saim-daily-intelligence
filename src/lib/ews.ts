import fs from "node:fs";
import path from "node:path";

export interface EwsOsintSignal {
  date: string;
  title: string;
  source: string;
  url: string;
}

export interface EwsOsintPayload {
  updatedAtTsi: string;
  scheduleTsi: string;
  countriesWithSignals: number;
  totalSignals: number;
  byCountry: Record<string, EwsOsintSignal[]>;
}

export function getEwsLiveOsint(): EwsOsintPayload | null {
  const p = path.join(process.cwd(), "content", "ews", "osint_live.json");
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, "utf-8")) as EwsOsintPayload;
  } catch {
    return null;
  }
}

export interface EwsSr7AchScenarios {
  a: number;
  b: number;
  c: number;
  dominantLabel: string;
}

export interface EwsSr7DossierCard {
  slug: string;
  route: string;
  title: string;
  type: "sr7_v2" | "special";
  achScenarios: EwsSr7AchScenarios | null;
  nSim: number | null;
  abbrCount: number | null;
}

export interface EwsSr7FeaturedDossier {
  slug: string;
  route: string;
  countryIso2: string;
  affectedIso2s: string[];
  badge: string;
  title: string;
  summary: string;
  nSim: number | null;
  abbrCount: number | null;
  achScenarios: EwsSr7AchScenarios | null;
  markovNote: string;
  sealHashPrefix: string;
}

export interface EwsCriticalWatchItem {
  code: string;
  subject: string;
  dateIso: string;
  highlight: string;
  queueStatus: string;
}

export interface EwsShadowLiquidityCountry {
  nStocks: number;
  nWithPre08: number;
  herdingPre08: number;
  herdingPost08: number;
  deltaHerding: number;
  pctStocksHerdingUp: number;
  extCrashBleedPct: number;
  shadowYrVolZSpread: number;
  meanAbsorptionIdx: number;
  pctHighAbsorption?: number | null;
  medianVolAnnPct?: number | null;
}

export interface EwsNonInvestmentPolicy {
  enforced: boolean;
  tickersExposed: number;
  investmentSignalsAllowed: boolean;
  role: string;
  badge: string;
  statement: string;
}

export interface EwsChokepointShock {
  chokepoint: string;
  latestDate: string;
  avg30dVessels: number | null;
  devVs5yPct: number | null;
}

export interface EwsFredShockSeries {
  label: string;
  latestDate: string;
  value: number | null;
  zVsHist: number | null;
}

export interface EwsPhysicalShockStrip {
  chokepoints: EwsChokepointShock[];
  fredEnergyAndCredit: Record<string, EwsFredShockSeries>;
  source: string;
}

export interface EwsAnnex3Layer {
  bisDsrPct: number | null;
  bisDsrQ: string | null;
  bisDsrTier: string;
  bisRealHouse: {
    latestQ: string;
    realYoyPct: number | null;
    real3yPct: number | null;
  } | null;
  bisLdi: {
    latestQ: string;
    ldiRatio: number | null;
    ldiDelta1y: number | null;
  } | null;
  wui74y: {
    latestQ: string;
    wuiVal: number | null;
    wuiZ74y: number | null;
  } | null;
  suddenStopDosage: {
    year: number;
    nhnPctGdp: number | null;
    nhnAbsPctGdp: number | null;
    nhnDelta1yPctGdp: number | null;
    suddenStopAlert: boolean;
    inParasiteBand: boolean;
  } | null;
}

export interface EwsValidationSuite {
  verifiedDate: string;
  macroMoa3: {
    rocAuc: number;
    prAuc: number;
    bssVsClim: number;
    fdm01Dprime: number;
    rankBssVsClim: number;
    e1Top25HitPct: number;
    scope: string;
    verdict: string;
  };
  stockCrashDd45: {
    nTotal: number;
    nBlindOos: number;
    scope: string;
    kumoRocAuc: number;
    kumoPrAuc: number;
    kumoBss: number;
    kumoTop25HitPct: number;
    kumoDprime: number;
    linearRocAuc: number;
    linearTop25HitPct: number;
    verdict: string;
  };
  shortTerm3mRejected: {
    nBlindQuarters: number;
    scope: string;
    linearRocAuc: number;
    kumoRocAuc: number;
    linearBss: number;
    kumoBss: number;
    linearTop25HitPct: number;
    kumoTop25HitPct: number;
    verdict: string;
  };
  herdingLockIn: {
    totalStocks: number;
    totalWithPre08: number;
    pctHerdingUp: number;
    meanDeltaHerding: number;
    topCountries: string[];
    lehmanTStat: number;
    lehmanPVal: string;
    trBistEventStudy: {
      nStocks: number;
      activeMonths: number;
      inactiveMonths: number;
      activeRetMoPct: number;
      inactiveRetMoPct: number;
      retPVal: number;
      volBoostPct: number;
      volPVal: string;
      caveat: string;
    };
  };
}

export interface EwsSr7CountryData {
  iso2: string;
  country: string;
  mfri23c: number | null;
  mfriAlert: string;
  local4thHook: string;
  bisYoyPct: number | null;
  nhnGdpPct: number | null;
  activeSensors: number;
  sensorsTriggered: string[];
  cleanStressHits: number;
  cleanTotal: number;
  quarantined: number;
  recentCronCode: string;
  recentCronDate: string | null;
  latestCronHighlight: string | null;
  topHeadline: string;
  darkMatter2025: {
    year: number;
    gdpUsdB: number | null;
    reservesUsdB: number | null;
    nohUsdB: number | null;
    m2PctGdp: number | null;
    reservoirHPct: number | null;
    siphonRegime: number | null;
  } | null;
  shadowLiquidity?: EwsShadowLiquidityCountry | null;
  annex3Layer?: EwsAnnex3Layer | null;
  dossiers: EwsSr7DossierCard[];
}

export interface EwsSr7HubPayload {
  generatedUtc: string;
  cronFts5Total: number;
  latestSeal: {
    date_utc?: string;
    file?: string;
    sha256?: string;
    tsa_name?: string;
    tsa_time?: string;
    granted?: boolean;
    calendarSha256?: string;
  };
  validationSuite?: EwsValidationSuite | null;
  nonInvestmentPolicy?: EwsNonInvestmentPolicy | null;
  physicalShockStrip?: EwsPhysicalShockStrip | null;
  featuredDossiers: EwsSr7FeaturedDossier[];
  criticalWatchlist24h: EwsCriticalWatchItem[];
  byIso2: Record<string, EwsSr7CountryData>;
}

export function getEwsSr7Hub(): EwsSr7HubPayload | null {
  const p = path.join(process.cwd(), "content", "ews", "ews_sr7_hub.json");
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, "utf-8")) as EwsSr7HubPayload;
  } catch {
    return null;
  }
}

export interface EwsCountryForecast {
  iso2: string;
  iso3: string;
  countryName: string;
  v270Score2025: number;
  forward1yScore: number;
  deltaScore: number;
  flag: string;
  flagLevel: "black" | "red" | "orange" | "yellow";
  primaryCrisisCode: string;
  primaryCrisisLabel: string;
  achH1Fund: number;
  achH2Debt: number;
  achH3Fx: number;
  achH4Real: number;
  dominantActionLabel: string;
  dominantActionProb: number;
  institutions: {
    pillar: string;
    name: string;
    url: string;
  }[];
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function detectFlagLevel(flag: string): "black" | "red" | "orange" | "yellow" {
  const upper = flag.toUpperCase();
  if (upper.includes("SİYAH") || upper.includes("SIYAH")) return "black";
  if (upper.includes("KIRMIZI")) return "red";
  if (upper.includes("TURUNCU")) return "orange";
  return "yellow";
}

export function getEws23Countries(): EwsCountryForecast[] {
  const ewsDir = path.join(process.cwd(), "content", "ews");
  const forecastPath = path.join(
    ewsDir,
    "07_KANONIK_23_ULKE_1Y_EWS_ACH_LAMP_1M_AMMCMC_FORECAST_V280.csv"
  );
  const instPath = path.join(
    ewsDir,
    "09_KANONIK_23_ULKE_138_RESMI_KURUM_GUNLUK_TAKIP_MATRISI_V280.csv"
  );

  if (!fs.existsSync(forecastPath)) return [];

  const instMap = new Map<
    string,
    { pillar: string; name: string; url: string }[]
  >();
  if (fs.existsSync(instPath)) {
    const instLines = fs
      .readFileSync(instPath, "utf-8")
      .split(/\r?\n/)
      .filter(Boolean);
    for (let i = 1; i < instLines.length; i++) {
      const cols = parseCsvLine(instLines[i]);
      if (cols.length < 9) continue;
      const iso3 = cols[2];
      const list = instMap.get(iso3) ?? [];
      list.push({
        pillar: cols[6],
        name: cols[7],
        url: cols[8].split("|")[0].trim(),
      });
      instMap.set(iso3, list);
    }
  }

  const lines = fs
    .readFileSync(forecastPath, "utf-8")
    .split(/\r?\n/)
    .filter(Boolean);

  const countries: EwsCountryForecast[] = [];
  for (let i = 1; i < lines.length; i++) {
    const c = parseCsvLine(lines[i]);
    if (c.length < 21) continue;
    const v270 = Number(c[4]);
    const fwd = Number(c[5]);
    const iso3 = c[2];
    countries.push({
      iso2: c[1],
      iso3,
      countryName: c[3],
      v270Score2025: v270,
      forward1yScore: fwd,
      deltaScore: Number((fwd - v270).toFixed(2)),
      flag: c[6],
      flagLevel: detectFlagLevel(c[6]),
      primaryCrisisCode: c[7],
      primaryCrisisLabel: c[8],
      achH1Fund: Math.round(Number(c[9]) * 100),
      achH2Debt: Math.round(Number(c[10]) * 100),
      achH3Fx: Math.round(Number(c[11]) * 100),
      achH4Real: Math.round(Number(c[12]) * 100),
      dominantActionLabel: c[19],
      dominantActionProb: Math.round(Number(c[20]) * 100),
      institutions: instMap.get(iso3) ?? [],
    });
  }

  return countries.sort((a, b) => b.forward1yScore - a.forward1yScore);
}
