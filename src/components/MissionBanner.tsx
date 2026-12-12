"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageSquarePlus, ShieldCheck } from "lucide-react";

export default function MissionBanner() {
  const [isEn, setIsEn] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("site_lang");
    const docLang = document.documentElement.lang || "";
    const urlLang = new URLSearchParams(window.location.search).get("lang");
    setIsEn(
      urlLang === "en" ||
        saved === "en-US" ||
        docLang.toLowerCase().startsWith("en")
    );
  }, []);

  return (
    <section
      aria-label={
        isEn
          ? "T2SAIM Non-Profit Scientific Reporting & Open Criticism Box"
          : "T2SAIM Bilimsel Tarafsızlık ve Açık Eleştiri Bildirimi"
      }
      className="mb-5 sm:mb-6 rounded-xl border border-[#d6cfc2] bg-gradient-to-r from-[#f7f4ec] via-white to-[#f2f6fb] px-4 py-3.5 sm:px-5 sm:py-4 shadow-xs"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <ShieldCheck className="w-5 h-5 text-[#8b1e3f] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-[13px] text-[#1f2937] leading-relaxed">
            {isEn ? (
              <>
                This is the reporting platform of the{" "}
                <strong className="text-[#1e3a5f]">
                  non-profit T2SAIM methodology
                </strong>
                , guided by scientific impartiality and the{" "}
                <strong className="text-[#8b1e3f]">
                  Universal Declaration of Human Rights
                </strong>
                . We welcome all error reports, harshest criticisms, suggestions,
                and new research topics — our goal is to uncover what is hidden.
              </>
            ) : (
              <>
                Bu sayfa, bilimsel tarafsızlık ilkesiyle{" "}
                <strong className="text-[#8b1e3f]">
                  İnsan Hakları Evrensel Beyannamesi
                </strong>
                &apos;ni şiar edinmiş,{" "}
                <strong className="text-[#1e3a5f]">
                  kâr amacı gütmeyen T2SAIM metodolojisinin
                </strong>{" "}
                raporlama sayfasıdır. Gördüğünüz tüm hatalara, en ağır
                eleştirilerinize, önerilerinize ve yeni araştırma konularına
                açığız — amaç bizden gizleneni birlikte bulmaktır.
              </>
            )}
          </p>
        </div>

        <Link
          href="/katki-ve-elestiri"
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#8b1e3f] hover:bg-[#701631] text-white text-xs font-semibold transition-colors shadow-xs"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
          <span>
            {isEn ? "Submit Criticism / Tip" : "Eleştiri / Öneri / Konu Gönder"}
          </span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </section>
  );
}
