import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllSpecialTopics, getSpecialTopicBySlug } from "@/lib/specials";
import SpecialWhatsappShareBar from "@/components/SpecialWhatsappShareBar";
import { ArrowLeft, Calendar, ExternalLink } from "lucide-react";

export function generateStaticParams() {
  return getAllSpecialTopics()
    .filter((item) => item.route.startsWith("/ozel-konular/"))
    .map((item) => ({ slug: item.slug }));
}

export default async function OzelKonuDetayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getSpecialTopicBySlug(slug);

  if (!item) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#e2dfd7] rounded-xl p-5 sm:p-7 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8b1e3f] font-bold mb-1.5">
            <Calendar className="w-4 h-4" />
            <span>ÖZEL KONU · {item.publishDate}</span>
          </div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#121417]">
            {item.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#4a5568] mt-1">{item.summary}</p>
        </div>

        <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/ozel-konular"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#e2dfd7] bg-[#faf9f6] text-xs font-mono font-semibold text-[#1e3a5f] hover:bg-[#efede7]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Tüm Özel Konular
            </Link>
            <a
              href={item.file}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1e3a5f] text-white text-xs font-mono font-semibold hover:bg-[#162c48]"
            >
              Tam Ekran Aç
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <SpecialWhatsappShareBar
            title={item.title}
            summary={item.summary}
            publishDate={item.publishDate}
            route={item.route}
            slug={item.slug}
          />
        </div>
      </section>

      <div className="bg-white border border-[#e2dfd7] rounded-xl overflow-hidden shadow-sm">
        <iframe
          src={item.file}
          title={item.title}
          className="w-full h-[82vh] min-h-[680px] border-0"
        />
      </div>
    </div>
  );
}
