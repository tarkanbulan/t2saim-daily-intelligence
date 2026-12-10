import { notFound } from "next/navigation";
import { getAllSpecialTopics, getSpecialTopicBySlug } from "@/lib/specials";
import SpecialWhatsappShareBar from "@/components/SpecialWhatsappShareBar";
import { Calendar } from "lucide-react";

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
      <section className="bg-white border border-[#e2dfd7] rounded-xl p-5 sm:p-7 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8b1e3f] font-bold">
            <Calendar className="w-4 h-4 shrink-0" />
            <span>ÖZEL KONU · {item.publishDate}</span>
          </div>

          <SpecialWhatsappShareBar
            title={item.title}
            summary={item.summary}
            publishDate={item.publishDate}
            route={item.route}
            slug={item.slug}
            fullscreenHref={item.file}
          />
        </div>

        <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#121417] leading-snug">
          {item.title}
        </h1>
        <p className="text-xs sm:text-sm text-[#4a5568] leading-relaxed">
          {item.summary}
        </p>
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
