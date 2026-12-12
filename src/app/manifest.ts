import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "T2SAIM · Günlük Stratejik İstihbarat | Daily Strategic Intelligence",
    short_name: "T2SAIM OSINT",
    description:
      "Açık kaynak stratejik istihbarat (OSINT), 28 deniz boğazı uydu AIS, 8 cephe çatışma haritası, OFAC/FinCEN yaptırım radarı ve 23 ülke makro-adli erken uyarı takvimi.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8f7f4",
    theme_color: "#0b1628",
    lang: "tr",
    icons: [
      {
        src: "/opengraph-image",
        sizes: "1200x630",
        type: "image/png",
      },
    ],
  };
}
