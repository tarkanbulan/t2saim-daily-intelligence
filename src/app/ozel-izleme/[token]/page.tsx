import type { Metadata } from "next";
import { notFound } from "next/navigation";

const VALID_TOKEN = "6e6b2796bf56aaebf094f1517efcebf6";

export const metadata: Metadata = {
  title: "T2SAIM · Özel Gösterim",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default async function OzelIzlemePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (token !== VALID_TOKEN) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-5xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <h1 className="text-lg sm:text-xl font-semibold tracking-wide text-slate-100">
            T2SAIM · PROMETEUS
          </h1>
          <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
            Özel Erişim · Yalnızca Bağlantı İle
          </span>
        </header>

        <div className="overflow-hidden rounded-xl border border-slate-800 bg-black shadow-2xl">
          <video
            controls
            playsInline
            preload="metadata"
            controlsList="nodownload"
            className="w-full max-h-[80vh] bg-black"
          >
            <source
              src={`/private-stream/${VALID_TOKEN}.mp4`}
              type="video/mp4"
            />
            Tarayıcınız HTML5 video oynatmayı desteklemiyor.
          </video>
        </div>
      </div>
    </main>
  );
}
