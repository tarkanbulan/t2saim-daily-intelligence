import { getEws23Countries, getEwsLiveOsint } from "@/lib/ews";
import { EwsCalendarClient } from "@/components/EwsCalendarClient";

export const dynamic = "force-dynamic";

export default function EwsTakvimPage() {
  const countries = getEws23Countries();
  const osint = getEwsLiveOsint();
  const todayStr = new Date().toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <EwsCalendarClient
      countries={countries}
      todayStr={todayStr}
      osint={osint}
    />
  );
}
