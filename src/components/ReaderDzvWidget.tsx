"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { MessageSquare, X, Send, BookOpen, ShieldCheck } from "lucide-react";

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

const SAMPLE_QUESTIONS = [
  "VUB diplomasında YÖK'ün %70 şartı nedir?",
  "Erdoğan ve İmamoğlu dosyalarındaki kurumsal simetri farkı ne?",
  "Hürmüz Boğazı deniz trafiği son durumu nedir?",
];

export default function ReaderDzvWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      text: "Merhaba. Bu sitede yalnızca yayımlanan özel dosyalar ve canlı radar verileri hakkında soru sorabilirsiniz.",
    },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  async function ask(questionText?: string) {
    const q = (questionText ?? input).trim();
    if (!q || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    if (!questionText) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/dzv-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data?.answer || "Yanıt alınamadı.",
          sources: Array.isArray(data?.sources) ? data.sources : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Bağlantı sırasında geçici bir sorun oluştu. Lütfen tekrar deneyin.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 font-sans">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Yayınlanan Dosyalar Asistanını Aç"
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-[#1e3a5f] hover:bg-[#162c48] text-white shadow-xl border border-white/15 transition-transform active:scale-95"
        >
          <MessageSquare className="w-4 h-4 text-amber-300" />
          <span className="text-xs sm:text-sm font-semibold tracking-tight">
            Yayınlananlarda Sor
          </span>
        </button>
      ) : (
        <div className="w-[calc(100vw-2rem)] sm:w-[390px] max-h-[78vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-[#d9d4c9] overflow-hidden">
          {/* Header */}
          <div className="bg-[#1e3a5f] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
              <div>
                <div className="text-xs sm:text-sm font-bold leading-tight">
                  Yayınlanan Dosyalar Rehberi
                </div>
                <div className="text-[10px] text-slate-300 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-300" />
                  Sadece yayındaki içerikler · Metodoloji paylaşılmaz
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Kapat"
              className="p-1 rounded-lg hover:bg-white/15 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#faf9f5] min-h-[240px] max-h-[46vh]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-[#1e3a5f] text-white"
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
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 text-[#1e3a5f] border border-amber-200 text-[11px] font-medium transition-colors"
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
                Yayımlanan dosyalar taranıyor…
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick sample questions */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-white border-t border-[#ece8df] flex flex-wrap gap-1.5">
              {SAMPLE_QUESTIONS.map((sq) => (
                <button
                  key={sq}
                  type="button"
                  onClick={() => ask(sq)}
                  disabled={loading}
                  className="text-[11px] text-left px-2.5 py-1 rounded-full bg-[#f3f1eb] hover:bg-[#e7e4dc] text-[#1e3a5f] font-medium transition-colors"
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
              placeholder="Yayımlanan dosyalarda bir soru sorun..."
              className="flex-1 text-xs sm:text-sm px-3 py-2 rounded-lg border border-[#d6d1c6] bg-[#faf9f5] text-slate-900 focus:outline-none focus:border-[#1e3a5f]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Gönder"
              className="p-2 rounded-lg bg-[#8b1e3f] hover:bg-[#701631] disabled:opacity-40 text-white transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
