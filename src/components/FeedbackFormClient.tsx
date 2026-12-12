"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Mail,
  Mic,
  Send,
  Square,
  Trash2,
} from "lucide-react";
import { trackGaEvent } from "./GoogleAnalytics";

const CATEGORIES = [
  { value: "Hata Bildirimi", en: "Error / Data Bug Report" },
  { value: "Ağır Eleştiri", en: "Severe Criticism" },
  { value: "Yeni Araştırma Konusu", en: "New Research Topic" },
  { value: "Belge / İhbar İpucu", en: "Document / Tip Lead" },
] as const;

type CategoryValue = (typeof CATEGORIES)[number]["value"];

async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Geçersiz görsel formatı.");
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Görsel okunamadı."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Görsel çözümlenemedi."));
    el.src = dataUrl;
  });

  const maxDim = 1400;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", 0.82)
  );
  if (!blob) return file;

  const baseName = file.name.replace(/\.[^.]+$/, "") || "kanit-gorsel";
  return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
}

export default function FeedbackFormClient() {
  const [isEn, setIsEn] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<CategoryValue>("Hata Bildirimi");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  // Voice recording & upload
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string>("");
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const recChunksRef = useRef<Blob[]>([]);

  // Image upload & preview
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");

  // Submission status
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    kind: "success" | "config" | "error";
    text: string;
    mailtoUrl?: string;
  } | null>(null);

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

  useEffect(() => {
    return () => {
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [audioUrl, imagePreview]);

  function clearAudio() {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioFile(null);
    setAudioUrl("");
    setRecSeconds(0);
  }

  function clearImage() {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview("");
  }

  async function startRecording() {
    setStatusMsg(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setStatusMsg({
        kind: "error",
        text: isEn
          ? "Microphone recording is unavailable in this browser; please attach an audio file instead."
          : "Bu tarayıcıda canlı mikrofon kaydı desteklenmiyor; ses dosyası yükleyebilirsiniz.",
      });
      return;
    }

    try {
      clearAudio();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recTimerRef.current) {
          window.clearInterval(recTimerRef.current);
          recTimerRef.current = null;
        }
        const rawType = recorder.mimeType || "audio/webm";
        const ext = rawType.includes("mp4") ? "m4a" : "webm";
        const blob = new Blob(recChunksRef.current, { type: rawType });
        if (blob.size > 2.5 * 1024 * 1024) {
          setStatusMsg({
            kind: "error",
            text: isEn
              ? "Audio recording exceeded 2.5 MB. Please record a shorter clip."
              : "Ses kaydı 2,5 MB sınırını aştı. Lütfen daha kısa bir kayıt alın.",
          });
          setRecording(false);
          return;
        }
        const f = new File([blob], `t2saim-sesli-bildirim.${ext}`, {
          type: rawType,
        });
        setAudioFile(f);
        setAudioUrl(URL.createObjectURL(blob));
        setRecording(false);
      };

      mediaRecRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecSeconds(0);

      recTimerRef.current = window.setInterval(() => {
        setRecSeconds((prev) => {
          if (prev + 1 >= 90) {
            mediaRecRef.current?.stop();
            return 90;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setStatusMsg({
        kind: "error",
        text: isEn
          ? "Microphone permission was denied or unavailable."
          : "Mikrofon izni reddedildi veya aygıt bulunamadı.",
      });
    }
  }

  function stopRecording() {
    if (mediaRecRef.current && recording) {
      mediaRecRef.current.stop();
    }
  }

  async function handleAudioUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);
    if (!file.type.startsWith("audio/")) {
      setStatusMsg({
        kind: "error",
        text: isEn ? "Please choose a valid audio file." : "Lütfen geçerli bir ses dosyası seçin.",
      });
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setStatusMsg({
        kind: "error",
        text: isEn ? "Audio file must be <= 2.5 MB." : "Ses dosyası en fazla 2,5 MB olabilir.",
      });
      return;
    }
    clearAudio();
    setAudioFile(file);
    setAudioUrl(URL.createObjectURL(file));
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);
    try {
      const processed = await compressImageFile(file);
      if (processed.size > 1.5 * 1024 * 1024) {
        setStatusMsg({
          kind: "error",
          text: isEn ? "Image exceeds 1.5 MB after compression." : "Görsel sıkıştırmaya rağmen 1,5 MB sınırını aştı.",
        });
        return;
      }
      clearImage();
      setImageFile(processed);
      setImagePreview(URL.createObjectURL(processed));
    } catch {
      setStatusMsg({
        kind: "error",
        text: isEn ? "Could not read selected image." : "Seçilen görsel işlenemedi.",
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setStatusMsg({
        kind: "error",
        text: isEn
          ? "A valid e-mail address is required so we can follow up."
          : "Yalnızca geçerli e-posta adresini girenlerden bildirim kabul edilmektedir.",
      });
      return;
    }

    if (message.trim().length < 10 && !audioFile && !imageFile) {
      setStatusMsg({
        kind: "error",
        text: isEn
          ? "Please write at least 10 characters or attach a voice recording / image."
          : "Lütfen en az 10 karakter yazılı açıklama girin veya ses kaydı / görsel ekleyin.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("email", email.trim());
      fd.append("name", name.trim());
      fd.append("category", category);
      fd.append("subject", subject.trim());
      fd.append("message", message.trim());
      fd.append("website", website);
      fd.append("lang", isEn ? "en-US" : "tr");
      if (audioFile) fd.append("audio", audioFile);
      if (imageFile) fd.append("image", imageFile);

      const res = await fetch("/api/feedback", {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data?.ok) {
        trackGaEvent("feedback_submit", {
          category,
          has_audio: Boolean(audioFile),
          has_image: Boolean(imageFile),
        });
        setStatusMsg({
          kind: "success",
          text:
            data.message ||
            (isEn
              ? "Your submission was verified and delivered to our review inbox."
              : "Bildiriminiz doğrulandı ve inceleme e-posta kutusuna iletildi."),
        });
        setSubject("");
        setMessage("");
        clearAudio();
        clearImage();
      } else if (res.status === 503 && data?.configRequired) {
        setStatusMsg({
          kind: "config",
          text:
            data.message ||
            (isEn
              ? "Automated mail relay key is not yet activated on the server. Use the direct e-mail button below without losing your message."
              : "Sunucu e-posta aktarım anahtarı (RESEND_API_KEY) henüz tanımlanmadığı için otomatik gönderim kapalı. Aşağıdaki tek tık e-posta bağlantısıyla doğrudan gönderebilirsiniz."),
          mailtoUrl: data.mailtoUrl,
        });
      } else {
        setStatusMsg({
          kind: "error",
          text:
            data?.message ||
            (isEn
              ? "Submission could not be completed. Please try again."
              : "Bildirim gönderilemedi. Lütfen tekrar deneyin."),
        });
      }
    } catch {
      setStatusMsg({
        kind: "error",
        text: isEn
          ? "Network error while sending submission."
          : "Gönderim sırasında ağ bağlantısı hatası oluştu.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#e2dfd7] rounded-2xl p-4 sm:p-7 shadow-sm space-y-5"
    >
      {/* Hidden anti-spam honeypot */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      {/* Category selection */}
      <div className="space-y-2">
        <label className="block text-xs font-mono font-bold uppercase tracking-wider text-[#1e3a5f]">
          {isEn ? "1. Submission Type" : "1. Bildirim Türü"}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CATEGORIES.map((c) => {
            const active = category === c.value;
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={`px-3 py-2.5 rounded-lg border text-xs font-semibold text-center transition-colors cursor-pointer ${
                  active
                    ? "bg-[#8b1e3f] border-[#8b1e3f] text-white shadow-xs"
                    : "bg-[#faf9f6] border-[#e2dfd7] text-[#121417] hover:border-[#1e3a5f]"
                }`}
              >
                {isEn ? c.en : c.value}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mandatory E-mail Gate + Optional Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="fb-email"
            className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#1e3a5f]"
          >
            <Mail className="w-3.5 h-3.5 text-[#8b1e3f]" />
            <span>
              {isEn ? "2. Your E-mail (Required) *" : "2. E-posta Adresiniz (Zorunlu) *"}
            </span>
          </label>
          <input
            id="fb-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="adiniz@ornek.com"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#cbd5e1] bg-[#faf9f6] text-sm text-[#121417] focus:outline-none focus:border-[#1e3a5f]"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="fb-name"
            className="block text-xs font-mono font-bold text-[#64748b]"
          >
            {isEn ? "Name or Alias (Optional)" : "Ad / Rumuz (İsteğe Bağlı)"}
          </label>
          <input
            id="fb-name"
            type="text"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isEn ? "Researcher / Reader" : "Araştırmacı / Okur"}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#cbd5e1] bg-[#faf9f6] text-sm text-[#121417] focus:outline-none focus:border-[#1e3a5f]"
          />
        </div>
      </div>

      {/* Text mode */}
      <div className="space-y-3">
        <div className="space-y-1.5">
          <label
            htmlFor="fb-subject"
            className="block text-xs font-mono font-bold text-[#1e3a5f]"
          >
            {isEn ? "3. Subject / Target Dossier Link" : "3. Konu Başlığı / İlgili Haber Linki"}
          </label>
          <input
            id="fb-subject"
            type="text"
            maxLength={140}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={
              isEn
                ? "e.g., Error on Dossier #29 OR investigate X port"
                : "Örn: Özel Dosya #29'daki X verisi hatalı / Şu konuyu araştırın"
            }
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#cbd5e1] bg-[#faf9f6] text-sm text-[#121417] focus:outline-none focus:border-[#1e3a5f]"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="fb-msg"
            className="block text-xs font-mono font-bold text-[#1e3a5f]"
          >
            {isEn
              ? "Written Criticism, Error Detail, or Research Topic (Up to 3,000 chars)"
              : "Yazılı Eleştiri, Hata Ayrıntısı veya Araştırma Önerisi (En fazla 3.000 karakter)"}
          </label>
          <textarea
            id="fb-msg"
            rows={5}
            maxLength={3000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              isEn
                ? "Write your strongest criticism, point out missing/wrong numbers, or propose a hidden topic..."
                : "Hiç çekinmeden en sert eleştirinizi, yanlış/eksik bulduğunuz sayıyı, kaynak hatasını veya bizden gizlendiğini düşündüğünüz yeni araştırma konusunu yazın..."
            }
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#cbd5e1] bg-[#faf9f6] text-sm text-[#121417] focus:outline-none focus:border-[#1e3a5f]"
          />
        </div>
      </div>

      {/* Voice + Visual attachments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Voice Panel */}
        <div className="rounded-xl border border-[#e2dfd7] bg-[#faf9f6] p-4 space-y-3">
          <div className="text-xs font-mono font-bold text-[#1e3a5f] flex items-center justify-between">
            <span>
              {isEn ? "4A. Voice Message (Max 90s / 2.5 MB)" : "4A. Sesli Not (Maks. 90 sn / 2,5 MB)"}
            </span>
            {recording && (
              <span className="text-[#8b1e3f] animate-pulse">
                ● {recSeconds}s / 90s
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!recording ? (
              <button
                type="button"
                onClick={startRecording}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#8b1e3f] hover:bg-[#701631] text-white text-xs font-semibold cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{isEn ? "Record Voice" : "Mikrofonla Kaydet"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>{isEn ? "Stop Recording" : "Kaydı Durdur"}</span>
              </button>
            )}

            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#cbd5e1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#1e3a5f] cursor-pointer">
              <span>{isEn ? "Attach Audio" : "Ses Dosyası Seç"}</span>
              <input
                type="file"
                accept="audio/*"
                onChange={handleAudioUpload}
                className="hidden"
              />
            </label>
          </div>

          {audioUrl && (
            <div className="space-y-2 pt-1">
              <audio controls src={audioUrl} className="w-full h-9" />
              <div className="flex items-center justify-between text-[11px] font-mono text-[#4a5568]">
                <span className="truncate">{audioFile?.name}</span>
                <button
                  type="button"
                  onClick={clearAudio}
                  className="inline-flex items-center gap-1 text-[#8b1e3f] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  {isEn ? "Remove" : "Kaldır"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Visual Image Panel */}
        <div className="rounded-xl border border-[#e2dfd7] bg-[#faf9f6] p-4 space-y-3">
          <div className="text-xs font-mono font-bold text-[#1e3a5f]">
            {isEn ? "4B. Visual / Screenshot (Auto-optimized <= 1.5 MB)" : "4B. Görsel / Belge Ekran Görüntüsü (<= 1,5 MB)"}
          </div>

          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1e3a5f] bg-white hover:bg-slate-50 text-xs font-semibold text-[#1e3a5f] cursor-pointer">
            <ImagePlus className="w-3.5 h-3.5" />
            <span>{isEn ? "Select Image" : "Görsel Yükle"}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </label>

          {imagePreview && (
            <div className="space-y-2 pt-1">
              <img
                src={imagePreview}
                alt="Önizleme"
                className="max-h-36 rounded-lg border border-[#e2dfd7] object-contain"
              />
              <div className="flex items-center justify-between text-[11px] font-mono text-[#4a5568]">
                <span className="truncate">{imageFile?.name}</span>
                <button
                  type="button"
                  onClick={clearImage}
                  className="inline-flex items-center gap-1 text-[#8b1e3f] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  {isEn ? "Remove" : "Kaldır"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Status Box */}
      {statusMsg && (
        <div
          className={`rounded-xl border p-4 text-xs sm:text-sm space-y-2.5 ${
            statusMsg.kind === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-950"
              : statusMsg.kind === "config"
              ? "bg-amber-50 border-amber-300 text-amber-950"
              : "bg-red-50 border-red-300 text-red-950"
          }`}
        >
          <div className="flex items-start gap-2 font-semibold">
            {statusMsg.kind === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{statusMsg.text}</span>
          </div>
          {statusMsg.mailtoUrl && (
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={statusMsg.mailtoUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#8b1e3f] hover:bg-[#701631] text-white text-xs font-semibold"
              >
                <Mail className="w-3.5 h-3.5" />
                {isEn
                  ? "Open Direct E-mail (tarkanbulan@gmail.com)"
                  : "Doğrudan E-posta İle Gönder (tarkanbulan@gmail.com)"}
              </a>
              {audioUrl && (
                <a
                  href={audioUrl}
                  download={audioFile?.name || "t2saim-ses.webm"}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1e3a5f] text-white text-xs font-semibold"
                >
                  {isEn ? "Download Recorded Audio" : "Ses Kaydını İndir & Ekle"}
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Submit */}
      <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[#efede7]">
        <p className="text-[11px] text-[#64748b] leading-relaxed">
          {isEn
            ? "Only verified e-mail submissions are accepted to prevent automated spam. All messages are reviewed in weekly/4-hour audit cycles."
            : "Otomatik spam'i önlemek için yalnızca geçerli e-posta adresiyle gönderilen yazılı, sesli ve görsel katkılar işleme alınır."}
        </p>
        <button
          type="submit"
          disabled={submitting || recording}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1e3a5f] hover:bg-[#162c48] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>
            {submitting
              ? isEn
                ? "Sending..."
                : "Gönderiliyor..."
              : isEn
              ? "Send to Research Team"
              : "Araştırma Masasına Gönder"}
          </span>
        </button>
      </div>
    </form>
  );
}
