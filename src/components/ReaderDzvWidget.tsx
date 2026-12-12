"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Bot, X, Send, ShieldCheck } from "lucide-react";
import { trackGaEvent } from "./GoogleAnalytics";

interface SourceRef {
  title: string;
  route: string;
  category: string;
}

interface ChatMsg {
  role: "user" | "assistant";
  text: string;
  sources?: SourceRef[];
}

const UI_COPY = {
  tr: {
    openLabel: "Yayınlanan Dosyalar Asistanını Aç",
    title: "Yayınlanan Dosyalar Asistanı",
    subtitle: "Sadece yayındaki içerikler · Metodoloji paylaşılmaz",
    closeLabel: "Kapat",
    welcome:
      "Merhaba. Bu sitede yalnızca yayımlanan özel dosyalar ve canlı radar verileri hakkında soru sorabilirsiniz.",
    loading: "Yayımlanan dosyalar taranıyor…",
    placeholder: "Yayımlanan dosyalarda bir soru sorun...",
    sendLabel: "Gönder",
    emptyErr: "Yanıt alınamadı.",
    netErr: "Bağlantı sırasında geçici bir sorun oluştu. Lütfen tekrar deneyin.",
    samples: [
      "23 ülkede vergi affı ve Londra offshore hattı nasıl işliyor?",
      "Hürmüz Boğazı deniz trafiği son durumu nedir?",
      "Narkotik yakalamalar ile finansal müsadere makası nedir?",
    ],
  },
  en: {
    openLabel: "Open Published Reports Assistant",
    title: "Published Reports Assistant",
    subtitle: "Published dossiers & live radars only · No methodology disclosed",
    closeLabel: "Close",
    welcome:
      "Hello. You can ask questions strictly about the published special dossiers and live radar data on this platform.",
    loading: "Searching published dossiers…",
    placeholder: "Ask a question about published reports...",
    sendLabel: "Send",
    emptyErr: "No response received.",
    netErr: "A temporary connection error occurred. Please try again.",
    samples: [
      "How do tax amnesties and London offshore pipelines compare across 23 countries?",
      "What is the latest status of Strait of Hormuz maritime traffic?",
      "What is the gap between drug seizures and financial confiscation?",
    ],
  },
} as const;

function detectEn(): boolean {
  if (typeof window === "undefined") return false;
  const saved = window.localStorage.getItem("site_lang");
  const docLang = document.documentElement.lang || "";
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  return urlLang === "en" || saved === "en-US" || docLang.toLowerCase().startsWith("en");
}

export default function ReaderDzvWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lang, setLang] = useState<"tr" | "en">("tr");
  const [messages, setMessages] = useState<ChatMsg[]>([
    { role: "assistant", text: UI_COPY.tr.welcome },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const active: "tr" | "en" = detectEn() ? "en" : "tr";
    setLang(active);
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].role === "assistant") {
        return [{ role: "assistant", text: UI_COPY[active].welcome }];
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const copy = UI_COPY[lang];

  async function ask(questionText?: string) {
    const q = (questionText ?? input).trim();
    if (!q || loading) return;

    const currentLang: "tr" | "en" = detectEn() ? "en" : lang;
    if (currentLang !== lang) setLang(currentLang);
    const activeCopy = UI_COPY[currentLang];
    trackGaEvent("dzv_ask", { question_len: q.length, lang: currentLang });

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    if (!questionText) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/dzv-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          lang: currentLang === "en" ? "en-US" : "tr",
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data?.answer || activeCopy.emptyErr,
          sources: Array.isArray(data?.sources) ? data.sources : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: activeCopy.netErr,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-slate-950/40 z-40"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}
      <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-50 font-sans notranslate" translate="no">
        {!open ? (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              trackGaEvent("dzv_open", { source: "fab" });
            }}
            title={copy.openLabel}
            aria-label={copy.openLabel}
            className="relative flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#0b1628] hover:bg-[#1e3a5f] text-white shadow-xl border-2 border-amber-400/70 opacity-90 hover:opacity-100 transition-all active:scale-95 cursor-pointer"
          >
            <Bot className="w-5 h-5 sm:w-6 sm:h-6 text-amber-300" />
            <span
              className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0b1628]"
              aria-hidden="true"
            />
          </button>
        ) : (
          <div className="w-[calc(100vw-1.5rem)] sm:w-[390px] max-h-[72dvh] flex flex-col bg-white rounded-2xl shadow-2xl border border-[#d9d4c9] overflow-hidden">
            {/* Header */}
            <div className="bg-[#0b1628] text-white px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-white/10 border border-amber-300/40 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold leading-tight truncate">
                    {copy.title}
                  </div>
                  <div className="text-[10px] text-slate-300 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-300 shrink-0" />
                    <span className="truncate">{copy.subtitle}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={copy.closeLabel}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
                <span>{copy.closeLabel}</span>
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#faf9f5] min-h-[160px] max-h-[38dvh]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-[#0b1628] text-white"
                      : "bg-white border border-[#e5e0d5] text-slate-800 shadow-xs"
                  }`}
                >
                  {m.text}
                </div>
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[92%]">
                    {m.sources.map((s) => (
                      <Link
                        key={s.route}
                        href={s.route}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 text-[#0b1628] border border-amber-200 text-[11px] font-medium transition-colors"
                      >
                        ↗ {s.title.length > 42 ? s.title.slice(0, 42) + "…" : s.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs text-slate-500 italic px-1">
                {copy.loading}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick sample questions */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-white border-t border-[#ece8df] flex flex-wrap gap-1.5">
              {copy.samples.map((sq) => (
                <button
                  key={sq}
                  type="button"
                  onClick={() => ask(sq)}
                  disabled={loading}
                  className="text-[11px] text-left px-2.5 py-1 rounded-full bg-[#f3f1eb] hover:bg-[#e7e4dc] text-[#0b1628] font-medium transition-colors cursor-pointer"
                >
                  {sq}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask();
            }}
            className="p-2.5 bg-white border-t border-[#e2dfd7] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={400}
              placeholder={copy.placeholder}
              className="flex-1 text-xs sm:text-sm px-3 py-2 rounded-lg border border-[#d6d1c6] bg-[#faf9f5] text-slate-900 focus:outline-none focus:border-[#0b1628]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={copy.sendLabel}
              className="p-2 rounded-lg bg-[#8b1e3f] hover:bg-[#701631] disabled:opacity-40 text-white transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
      </div>
    </>
  );
}
