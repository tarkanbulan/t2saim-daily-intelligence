import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllSpecialTopics, getSpecialTopicBySlug } from "@/lib/specials";
import { buildOgImageUrl } from "@/lib/og";
import JsonLd from "@/components/JsonLd";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import SpecialWhatsappShareBar from "@/components/SpecialWhatsappShareBar";
import SpecialDossierFrame from "@/components/SpecialDossierFrame";
import { Calendar } from "lucide-react";

export function generateStaticParams() {
  return getAllSpecialTopics()
    .filter((item) => item.route.startsWith("/ozel-konular/"))
    .map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = getSpecialTopicBySlug(slug);
  if (!item) return {};
  return buildPageMetadata({
    title: item.title,
    description: item.summary,
    path: item.route,
    ogCategory: "ÖZEL KONU",
    ogDate: item.publishDate,
    type: "article",
    publishedTime: item.publishDate,
  });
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

  const ogImg = buildOgImageUrl({
    title: item.title,
    summary: item.summary,
    date: item.publishDate,
    category: "ÖZEL KONU",
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      <JsonLd
        data={buildArticleJsonLd({
          title: item.title,
          description: item.summary,
          path: item.route,
          datePublished: item.publishDate,
          imageUrl: ogImg,
          section: "Özel İnceleme Dosyası",
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Özel Konular", path: "/ozel-konular" },
          { name: item.title, path: item.route },
        ])}
      />
      <section className="bg-white border border-[#e2dfd7] rounded-xl p-4 sm:p-6 shadow-sm space-y-2.5">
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
        <SpecialDossierFrame src={item.file} title={item.title} />
      </div>
    </div>
  );
}
