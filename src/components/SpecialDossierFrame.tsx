"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpecialDossierFrameProps {
  src: string;
  title: string;
}

export default function SpecialDossierFrame({
  src,
  title,
}: SpecialDossierFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const [frameHeight, setFrameHeight] = useState<number>(1200);

  const measureAndSync = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc || !doc.body) return;
      const winY = doc.defaultView?.scrollY || 0;
      const bodyScroll = doc.body.scrollHeight || 0;
      const bodyRect = Math.ceil(doc.body.getBoundingClientRect().height || 0);
      let maxBottom = 0;
      const children = doc.body.children;
      for (let i = 0; i < children.length; i += 1) {
        const rect = children[i].getBoundingClientRect();
        const b = Math.ceil((rect?.bottom || 0) + winY);
        if (b > maxBottom) maxBottom = b;
      }
      let baseH = Math.max(bodyScroll, bodyRect, maxBottom, 600);
      const docH = doc.documentElement?.scrollHeight || 0;
      if (baseH <= 650 && docH > baseH) {
        baseH = docH;
      }
      const next = baseH + 48;
      setFrameHeight((prev) => (Math.abs(prev - next) > 4 ? next : prev));
    } catch {
      // Cross-origin fallback: leave current height untouched
    }
  }, []);

  const handleLoad = useCallback(() => {
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }

    const iframe = iframeRef.current;
    if (!iframe) return;

    try {
      const doc = iframe.contentDocument;
      if (!doc || !doc.head || !doc.body) return;

      if (!doc.getElementById("t2saim-embed-unstick")) {
        const hasOwnDark =
          doc.head.innerHTML.includes("dark-mode") ||
          doc.body.innerHTML.includes("dark-mode");
        const fallbackDarkCss = hasOwnDark
          ? ""
          : `
          body.dark-mode, html.dark body {
            background: #0f172a !important;
            color: #e2e8f0 !important;
          }
          body.dark-mode main, body.dark-mode section, body.dark-mode article,
          body.dark-mode .card, body.dark-mode table, body.dark-mode .bg-white {
            background-color: #1e293b !important;
            color: #e2e8f0 !important;
            border-color: #334155 !important;
          }
          body.dark-mode th, body.dark-mode td, body.dark-mode p, body.dark-mode li,
          body.dark-mode h1, body.dark-mode h2, body.dark-mode h3, body.dark-mode h4 {
            color: #e2e8f0 !important;
          }
          body.dark-mode a { color: #38bdf8 !important; }
        `;
        const style = doc.createElement("style");
        style.id = "t2saim-embed-unstick";
        style.textContent = `
          header, nav, .sticky, [class*="sticky"] {
            position: static !important;
            top: auto !important;
          }
          html, body {
            overflow-x: hidden !important;
            overflow-y: visible !important;
            height: auto !important;
            min-height: 0 !important;
          }
          ${fallbackDarkCss}
        `;
        doc.head.appendChild(style);
      }

      const handleAnchorClick = (e: MouseEvent) => {
        const target = e.target as HTMLElement | null;
        const anchor = target?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
        if (!anchor) return;
        const hash = anchor.getAttribute("href");
        if (!hash || hash === "#") return;
        const id = decodeURIComponent(hash.slice(1));
        const dest = doc.getElementById(id);
        if (!dest) return;
        e.preventDefault();
        const frameTop = iframe.getBoundingClientRect().top + window.scrollY;
        const destTop = dest.getBoundingClientRect().top;
        window.scrollTo({
          top: Math.max(0, frameTop + destTop - 24),
          behavior: "smooth",
        });
      };

      const handleDocClick = () => {
        window.setTimeout(measureAndSync, 90);
      };

      const syncTheme = (isDark: boolean) => {
        try {
          doc.body.classList.toggle("dark-mode", isDark);
          doc.documentElement.classList.toggle("dark", isDark);
        } catch {
          // ignore
        }
      };
      syncTheme(document.documentElement.classList.contains("dark"));

      const onThemeEvt = (evt: Event) => {
        const ce = evt as CustomEvent<{ dark?: boolean }>;
        const isDark =
          typeof ce?.detail?.dark === "boolean"
            ? ce.detail.dark
            : document.documentElement.classList.contains("dark");
        syncTheme(isDark);
        window.setTimeout(measureAndSync, 80);
      };
      window.addEventListener("t2saim-theme-change", onThemeEvt);

      doc.addEventListener("click", handleAnchorClick);
      doc.addEventListener("click", handleDocClick);

      const resizeObs =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => measureAndSync())
          : null;
      resizeObs?.observe(doc.body);

      const mutObs =
        typeof MutationObserver !== "undefined"
          ? new MutationObserver(() => measureAndSync())
          : null;
      mutObs?.observe(doc.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "style"],
      });

      const onWinResize = () => measureAndSync();
      window.addEventListener("resize", onWinResize);

      const cw = iframe.contentWindow;
      const onInnerLoadOrResize = () => measureAndSync();
      try {
        cw?.addEventListener("load", onInnerLoadOrResize);
        cw?.addEventListener("resize", onInnerLoadOrResize);
      } catch {
        // ignore
      }

      const timers = [100, 350, 900, 1800, 3500].map((ms) =>
        window.setTimeout(measureAndSync, ms)
      );

      measureAndSync();

      cleanupRef.current = () => {
        window.removeEventListener("t2saim-theme-change", onThemeEvt);
        doc.removeEventListener("click", handleAnchorClick);
        doc.removeEventListener("click", handleDocClick);
        resizeObs?.disconnect();
        mutObs?.disconnect();
        window.removeEventListener("resize", onWinResize);
        try {
          cw?.removeEventListener("load", onInnerLoadOrResize);
          cw?.removeEventListener("resize", onInnerLoadOrResize);
        } catch {
          // ignore
        }
        timers.forEach((t) => window.clearTimeout(t));
      };
    } catch {
      // Cross-origin or sandbox fallback
    }
  }, [measureAndSync]);

  useEffect(() => {
    const checkHydratedLoad = () => {
      try {
        const doc = iframeRef.current?.contentDocument;
        if (
          !cleanupRef.current &&
          doc?.readyState === "complete" &&
          doc.body &&
          doc.body.childElementCount > 0
        ) {
          handleLoad();
          return true;
        }
      } catch {
        // ignore
      }
      return false;
    };

    checkHydratedLoad();
    const fallbackTimers = [100, 350, 900, 2000, 4000].map((ms) =>
      window.setTimeout(() => {
        if (!checkHydratedLoad()) {
          measureAndSync();
        }
      }, ms)
    );

    return () => {
      fallbackTimers.forEach((t) => window.clearTimeout(t));
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
    };
  }, [src, handleLoad, measureAndSync]);

  return (
    <iframe
      ref={iframeRef}
      src={src}
      title={title}
      scrolling="no"
      onLoad={handleLoad}
      style={{ height: frameHeight ? `${frameHeight}px` : "1200px" }}
      className="w-full block border-0 overflow-hidden bg-white"
    />
  );
}
