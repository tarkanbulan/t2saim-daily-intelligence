import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const ALLOWED_CATEGORIES = new Set([
  "Hata Bildirimi",
  "Ağır Eleştiri",
  "Yeni Araştırma Konusu",
  "Belge / İhbar İpucu",
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// In-memory sliding window rate limit: 4 req / 10 minutes per IP
const rateMap = new Map<string, number[]>();
const WINDOW_MS = 10 * 60_000;
const MAX_REQ = 4;

function checkLimit(ip: string): boolean {
  const now = Date.now();
  const prev = (rateMap.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (prev.length >= MAX_REQ) {
    rateMap.set(ip, prev);
    return false;
  }
  prev.push(now);
  rateMap.set(ip, prev);
  if (rateMap.size > 400) {
    const first = rateMap.keys().next().value;
    if (first) rateMap.delete(first);
  }
  return true;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(req: NextRequest) {
  let isEn = false;
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    if (!checkLimit(ip)) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Çok sık gönderim yapıldı. Lütfen 10 dakika sonra tekrar deneyin.",
        },
        { status: 429 }
      );
    }

    const fd = await req.formData();
    const rawLang = String(fd.get("lang") || "").toLowerCase();
    isEn = rawLang.startsWith("en");

    const honeypot = String(fd.get("website") || "").trim();
    if (honeypot) {
      return NextResponse.json(
        { ok: false, message: "Invalid submission." },
        { status: 400 }
      );
    }

    const email = String(fd.get("email") || "").trim();
    if (!EMAIL_RE.test(email) || email.length > 160) {
      return NextResponse.json(
        {
          ok: false,
          message: isEn
            ? "A valid e-mail address is required."
            : "Geçerli bir e-posta adresi girmeniz zorunludur.",
        },
        { status: 400 }
      );
    }

    const name = String(fd.get("name") || "").trim().slice(0, 80);
    const categoryRaw = String(fd.get("category") || "Hata Bildirimi").trim();
    const category = ALLOWED_CATEGORIES.has(categoryRaw)
      ? categoryRaw
      : "Hata Bildirimi";
    const subject = String(fd.get("subject") || "").trim().slice(0, 140);
    const message = String(fd.get("message") || "").trim().slice(0, 3000);

    const audioEntry = fd.get("audio");
    const imageEntry = fd.get("image");
    const audioFile = audioEntry instanceof File && audioEntry.size > 0 ? audioEntry : null;
    const imageFile = imageEntry instanceof File && imageEntry.size > 0 ? imageEntry : null;

    if (message.length < 10 && !audioFile && !imageFile) {
      return NextResponse.json(
        {
          ok: false,
          message: isEn
            ? "Please enter at least 10 characters or attach an audio/image file."
            : "En az 10 karakter metin yazın veya ses/görsel dosyası ekleyin.",
        },
        { status: 400 }
      );
    }

    if (audioFile) {
      if (!audioFile.type.startsWith("audio/") || audioFile.size > 2.5 * 1024 * 1024) {
        return NextResponse.json(
          {
            ok: false,
            message: isEn
              ? "Invalid or oversized audio file (max 2.5 MB)."
              : "Geçersiz veya 2,5 MB sınırını aşan ses dosyası.",
          },
          { status: 400 }
        );
      }
    }

    if (imageFile) {
      if (!imageFile.type.startsWith("image/") || imageFile.size > 1.5 * 1024 * 1024) {
        return NextResponse.json(
          {
            ok: false,
            message: isEn
              ? "Invalid or oversized image file (max 1.5 MB)."
              : "Geçersiz veya 1,5 MB sınırını aşan görsel dosyası.",
          },
          { status: 400 }
        );
      }
    }

    const totalSize = (audioFile?.size || 0) + (imageFile?.size || 0) + message.length;
    if (totalSize > 4 * 1024 * 1024) {
      return NextResponse.json(
        {
          ok: false,
          message: isEn
            ? "Total submission size exceeds 4 MB limit."
            : "Toplam gönderi boyutu 4 MB sınırını aşıyor.",
        },
        { status: 400 }
      );
    }

    const toEmail = process.env.FEEDBACK_TO_EMAIL || "tarkanbulan@gmail.com";
    const fullSubject = `[T2SAIM_FEEDBACK][${category}] ${subject || email}`;
    const receivedAt = new Date().toISOString();

    const attachments: { filename: string; content: string }[] = [];
    if (audioFile) {
      const buf = Buffer.from(await audioFile.arrayBuffer());
      attachments.push({
        filename: audioFile.name || "sesli-bildirim.webm",
        content: buf.toString("base64"),
      });
    }
    if (imageFile) {
      const buf = Buffer.from(await imageFile.arrayBuffer());
      attachments.push({
        filename: imageFile.name || "kanit-gorsel.jpg",
        content: buf.toString("base64"),
      });
    }

    const textBody = [
      `T2SAIM Açık Eleştiri & Hata Bildirim Kutusu`,
      `Tarih (UTC): ${receivedAt}`,
      `Gönderen E-posta: ${email}`,
      `Gönderen Ad/Rumuz: ${name || "(belirtilmedi)"}`,
      `Kategori: ${category}`,
      `Konu: ${subject || "(konusuz)"}`,
      `Ekler: Ses=${audioFile ? audioFile.name : "yok"} | Görsel=${imageFile ? imageFile.name : "yok"}`,
      ``,
      `--- MESAJ ---`,
      message || "(Yalnızca ses/görsel eki gönderildi)",
    ].join("\n");

    const htmlBody = `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#111827;">
        <h2 style="color:#8b1e3f;border-bottom:2px solid #e5e7eb;padding-bottom:8px;">
          [T2SAIM_FEEDBACK] ${escapeHtml(category)}
        </h2>
        <p><strong>Tarih (UTC):</strong> ${escapeHtml(receivedAt)}</p>
        <p><strong>Gönderen E-posta:</strong> ${escapeHtml(email)}</p>
        <p><strong>Ad / Rumuz:</strong> ${escapeHtml(name || "(belirtilmedi)")}</p>
        <p><strong>Konu:</strong> ${escapeHtml(subject || "(konusuz)")}</p>
        <p><strong>Ekler:</strong> Ses: ${escapeHtml(audioFile ? audioFile.name : "yok")} · Görsel: ${escapeHtml(imageFile ? imageFile.name : "yok")}</p>
        <div style="margin-top:16px;padding:14px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;white-space:pre-wrap;">${escapeHtml(message || "(Yalnızca ses/görsel eki gönderildi)")}</div>
      </div>
    `;

    const resendKey = (process.env.RESEND_API_KEY || "").trim();
    const webhookUrl = (process.env.FEEDBACK_WEBHOOK_URL || "").trim();

    if (resendKey) {
      const fromAddr =
        (process.env.FEEDBACK_FROM_EMAIL || "").trim() ||
        "T2SAIM Katki Kutusu <onboarding@resend.dev>";

      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [toEmail],
          reply_to: email,
          subject: fullSubject,
          text: textBody,
          html: htmlBody,
          attachments: attachments.length > 0 ? attachments : undefined,
        }),
      });

      if (!resendRes.ok) {
        return NextResponse.json(
          {
            ok: false,
            message: isEn
              ? "Mail provider rejected the relay request. Please verify server mail configuration."
              : "E-posta aktarım sağlayıcısı isteği reddetti (HTTP " + resendRes.status + ").",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        deliveredTo: toEmail,
        mode: "resend",
        message: isEn
          ? "Your submission was verified and forwarded to the editorial review inbox."
          : "Bildiriminiz doğrulandı ve tarkanbulan@gmail.com inceleme kutusuna iletildi.",
      });
    }

    if (webhookUrl) {
      const hookRes = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receivedAt,
          toEmail,
          senderEmail: email,
          senderName: name,
          category,
          subject,
          message,
          attachments: attachments.map((a) => ({
            filename: a.filename,
            sizeBytes: Math.round((a.content.length * 3) / 4),
          })),
        }),
      });

      if (!hookRes.ok) {
        return NextResponse.json(
          {
            ok: false,
            message: "Webhook relay returned HTTP " + hookRes.status,
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        mode: "webhook",
        message: isEn
          ? "Your submission was recorded by the editorial intake webhook."
          : "Bildiriminiz araştırma masası alım hattına başarıyla kaydedildi.",
      });
    }

    const mailtoUrl = `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(
      fullSubject
    )}&body=${encodeURIComponent(textBody)}`;

    return NextResponse.json(
      {
        ok: false,
        configRequired: true,
        mailtoUrl,
        message: isEn
          ? "Server-side RESEND_API_KEY is not configured yet on Vercel. Use the direct e-mail button below so nothing is lost."
          : "Vercel üzerinde otomatik aktarım anahtarı (RESEND_API_KEY) henüz tanımlı olmadığı için doğrudan e-posta aktarılamadı (sahte başarı üretilmez). Aşağıdaki tek tık e-posta düğmesiyle gönderebilirsiniz.",
      },
      { status: 503 }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        message: isEn
          ? "Unexpected server error while processing submission."
          : "Bildirim işlenirken beklenmeyen bir sunucu hatası oluştu.",
      },
      { status: 500 }
    );
  }
}
