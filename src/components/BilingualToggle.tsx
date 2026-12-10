"use client";

import { useEffect, useState } from "react";

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: {
      translate?: {
        TranslateElement?: new (
          opts: { pageLanguage: string; includedLanguages: string; autoDisplay: boolean },
          id: string
        ) => unknown;
      };
    };
  }
}

function setGoogTransCookie(val: string) {
  document.cookie = `googtrans=${val}; path=/; SameSite=Lax`;
  const host = window.location.hostname;
  if (host && host !== "localhost" && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    document.cookie = `googtrans=${val}; domain=.${host}; path=/; SameSite=Lax`;
  }
}

export default function BilingualToggle() {
  const [lang, setLang] = useState<"tr" | "en">("tr");

  useEffect(() => {
    const saved = window.localStorage.getItem("site_lang");
    const urlLang = new URLSearchParams(window.location.search).get("lang");
    const active = urlLang === "en" || saved === "en-US" ? "en" : "tr";
    setLang(active);
    document.documentElement.lang = active === "en" ? "en-US" : "tr";

    if (active === "en") {
      setGoogTransCookie("/tr/en");
    }

    // Load hidden Google Translate element once so full-site US English works seamlessly
    if (!document.getElementById("gt-script")) {
      window.googleTranslateElementInit = () => {
        if (window.google?.translate?.TranslateElement) {
          new window.google.translate.TranslateElement(
            { pageLanguage: "tr", includedLanguages: "en,tr", autoDisplay: false },
            "google_translate_hidden"
          );
        }
      };
      const sc = document.createElement("script");
      sc.id = "gt-script";
      sc.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      sc.async = true;
      document.body.appendChild(sc);
    }
  }, []);

  function switchLang(next: "tr" | "en") {
    if (next === lang) return;
    setLang(next);
    if (next === "en") {
      window.localStorage.setItem("site_lang", "en-US");
      document.documentElement.lang = "en-US";
      setGoogTransCookie("/tr/en");
    } else {
      window.localStorage.setItem("site_lang", "tr");
      document.documentElement.lang = "tr";
      setGoogTransCookie("/tr/tr");
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    }
    window.location.reload();
  }

  return (
    <div className="inline-flex items-center rounded-lg border border-[#0b1628] overflow-hidden text-[11px] font-mono font-bold shadow-sm notranslate" translate="no">
      <div id="google_translate_hidden" className="hidden" aria-hidden="true" />
      <button
        type="button"
        onClick={() => switchLang("tr")}
        aria-pressed={lang === "tr"}
        className={`px-2.5 py-1.5 transition-colors cursor-pointer ${
          lang === "tr"
            ? "bg-[#0b1628] text-white"
            : "bg-white text-[#0b1628] hover:bg-slate-100"
        }`}
      >
        TR
      </button>
      <button
        type="button"
        onClick={() => switchLang("en")}
        aria-pressed={lang === "en"}
        className={`px-2.5 py-1.5 transition-colors cursor-pointer border-l border-[#0b1628] ${
          lang === "en"
            ? "bg-[#991b1b] text-white"
            : "bg-white text-[#0b1628] hover:bg-slate-100"
        }`}
      >
        EN (US)
      </button>
    </div>
  );
}
