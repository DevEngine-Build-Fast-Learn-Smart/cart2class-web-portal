"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Clock, ExternalLink } from "lucide-react";

type StoreKind = "apple" | "play";

interface AppDownloadButtonsProps {
  appStoreUrl: string;
  playStoreUrl: string;
  unpublishedTitle?: string;
  unpublishedMessage?: string;
  size?: "sm" | "md";
  align?: "left" | "center";
  className?: string;
}

function normalizeHttpUrl(raw?: string): string | null {
  const trimmed = (raw || "").trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

const DEFAULT_TITLE = "Coming Soon to Mobile";
const DEFAULT_MESSAGE =
  "The Cart2Class mobile app is currently finishing final store review and will be available for download shortly. Thank you for your patience — please check back soon or contact your school administrator for early access.";

const STORE_META: Record<
  StoreKind,
  {
    name: string;
    topLabel: string;
    buttonLabel: string;
    iconSrc: string;
    iconAlt: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  apple: {
    name: "Apple App Store",
    topLabel: "Download on the",
    buttonLabel: "App Store",
    iconSrc: "/images/app-store.png",
    iconAlt: "Apple App Store",
    badgeBg: "bg-sky-50 ring-sky-200/80",
    badgeText: "text-sky-800",
  },
  play: {
    name: "Google Play Store",
    topLabel: "GET IT ON",
    buttonLabel: "Google Play",
    iconSrc: "/images/play-store.png",
    iconAlt: "Google Play Store",
    badgeBg: "bg-emerald-50 ring-emerald-200/80",
    badgeText: "text-emerald-800",
  },
};

export function AppDownloadButtons({
  appStoreUrl,
  playStoreUrl,
  unpublishedTitle,
  unpublishedMessage,
  size = "md",
  align = "left",
  className = "",
}: AppDownloadButtonsProps) {
  const [modalStore, setModalStore] = useState<StoreKind | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!modalStore) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalStore(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalStore]);

  const appleHref = normalizeHttpUrl(appStoreUrl);
  const playHref = normalizeHttpUrl(playStoreUrl);

  const btnSizing =
    size === "sm"
      ? "h-11 px-3.5 gap-2.5 rounded-xl"
      : "h-12 px-4 gap-3 rounded-xl";
  const iconSizing = size === "sm" ? "h-6 w-6 p-0.5" : "h-7 w-7 p-0.5";
  const labelSizing = size === "sm" ? "text-[13px]" : "text-sm";
  const subLabelSizing = size === "sm" ? "text-[9px]" : "text-[10px]";

  const renderButton = (kind: StoreKind, href: string | null) => {
    const meta = STORE_META[kind];
    const inner = (
      <>
        <span
          className={`grid shrink-0 place-items-center overflow-hidden rounded-lg bg-white shadow-sm ${iconSizing}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={meta.iconSrc}
            alt={meta.iconAlt}
            className="h-full w-full object-contain"
          />
        </span>
        <span className="flex flex-col items-start text-left leading-none">
          <span
            className={`font-semibold uppercase tracking-wide text-slate-300 ${subLabelSizing}`}
          >
            {meta.topLabel}
          </span>
          <span className={`mt-0.5 font-extrabold tracking-tight text-white ${labelSizing}`}>
            {meta.buttonLabel}
          </span>
        </span>
        {href ? (
          <ExternalLink className="ml-1 h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:text-white" />
        ) : (
          <span className="ml-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-200">
            Soon
          </span>
        )}
      </>
    );

    const sharedClasses = `group inline-flex items-center justify-center border border-[#0F2440] bg-[#0F2440] text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#183459] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer ${btnSizing}`;

    if (href) {
      return (
        <a
          key={kind}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={sharedClasses}
          aria-label={`Download Cart2Class on ${meta.name}`}
        >
          {inner}
        </a>
      );
    }

    return (
      <button
        key={kind}
        type="button"
        onClick={() => setModalStore(kind)}
        className={sharedClasses}
        aria-label={`${meta.name} — Coming soon`}
      >
        {inner}
      </button>
    );
  };

  const activeMeta = modalStore ? STORE_META[modalStore] : null;
  const displayTitle = (unpublishedTitle || "").trim() || DEFAULT_TITLE;
  const displayMessage = (unpublishedMessage || "").trim() || DEFAULT_MESSAGE;

  const modal =
    mounted && modalStore && activeMeta
      ? createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="app-coming-soon-title"
            onClick={() => setModalStore(null)}
          >
            <div
              className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setModalStore(null)}
                aria-label="Close message"
                className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto grid h-16 w-16 place-items-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeMeta.iconSrc}
                  alt={activeMeta.iconAlt}
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 bg-amber-50 text-amber-800 ring-amber-200/80">
                <Clock className="h-3.5 w-3.5" />
                {activeMeta.name} · Coming Soon
              </div>

              <h3
                id="app-coming-soon-title"
                className="mt-3 text-xl font-extrabold tracking-tight text-[#0F1F38]"
              >
                {displayTitle}
              </h3>

              <p className="mt-2.5 whitespace-pre-line text-sm leading-6 text-slate-600">
                {displayMessage}
              </p>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => setModalStore(null)}
                  className="inline-flex h-10 min-w-[120px] items-center justify-center rounded-xl bg-[#0F2440] px-6 text-sm font-bold text-white transition hover:bg-[#183459] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div
        className={`flex flex-wrap items-center gap-3 ${
          align === "center" ? "justify-center" : "justify-start"
        } ${className}`}
      >
        {renderButton("apple", appleHref)}
        {renderButton("play", playHref)}
      </div>
      {modal}
    </>
  );
}
