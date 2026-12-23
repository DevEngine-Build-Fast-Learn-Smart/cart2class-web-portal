"use client";

import { useEffect, useState } from "react";
import { Download, Loader2, Printer, QrCode, RefreshCw, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPortalSettings } from "@/lib/portal-settings";

type IssueType = "student" | "mission" | "assignment" | "store";
type IssuedCode = { payload: string; label: string; subtitle: string; expiresAt: string | null; reference: string };
type Target = { id: string; label: string; subtitle: string };

const download = (dataUrl: string, filename: string) => {
  const anchor = document.createElement("a");
  anchor.href = dataUrl;
  anchor.download = filename;
  anchor.click();
};

const safeName = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "cart2class-code";

async function qrData(payload: string) {
  const QRCode = (await import("qrcode")).default;
  return QRCode.toDataURL(payload, {
    width: 1800,
    margin: 4,
    errorCorrectionLevel: "H",
    color: { dark: "#142B4A", light: "#FFFFFFFF" }
  });
}

type PdfDoc = InstanceType<(typeof import("jspdf"))["jsPDF"]>;

/**
 * Draws the QR code as crisp vector squares instead of a huge bitmap. This keeps
 * PDFs tiny (KBs, not 10+ MB) and the code prints sharp at any size. A 4-module
 * quiet zone is kept inside `size`, matching the PNG export.
 */
async function drawVectorQr(pdf: PdfDoc, payload: string, x: number, y: number, size: number) {
  const QRCode = (await import("qrcode")).default;
  const { modules } = QRCode.create(payload, { errorCorrectionLevel: "H" });
  const count = modules.size;
  const quiet = 4;
  const cell = size / (count + quiet * 2);
  pdf.setFillColor(255, 255, 255);
  pdf.rect(x, y, size, size, "F");
  pdf.setFillColor(20, 43, 74); // #142B4A
  for (let row = 0; row < count; row += 1) {
    let col = 0;
    while (col < count) {
      if (!modules.get(row, col)) {
        col += 1;
        continue;
      }
      const start = col;
      while (col < count && modules.get(row, col)) col += 1;
      // Tiny overlap avoids hairline gaps between neighbouring squares in some viewers.
      pdf.rect(x + (quiet + start) * cell, y + (quiet + row) * cell, (col - start) * cell + 0.02, cell + 0.02, "F");
    }
  }
}

const LEGACY_COMPLIANCE_NOTICE = "CART2CLASS PLATFORM · COPPA & FERPA COMPLIANT · AUTHORIZED SCHOOL BADGES";
const DEFAULT_COMPLIANCE_NOTICE = "CART2CLASS LEARNING PROGRAM · KEEP PRIVATE · DO NOT SHARE PUBLICLY";

function complianceNotice(value?: string) {
  const text = (value || "").trim();
  return !text || text === LEGACY_COMPLIANCE_NOTICE ? DEFAULT_COMPLIANCE_NOTICE : text;
}

function formatToken(raw: string, mode: string | undefined, max = 20) {
  if (!raw) return "";
  if (mode === "masked") return `****${raw.slice(-4)}`;
  if (mode === "full" || raw.length <= max) return raw;
  return `${raw.slice(0, 8)}...${raw.slice(-6)}`;
}

type QrCopy = { badge: string; status: string; heading: string; body: string; sheetTitle: string; cardBadge: string; cardHint: string; cardFooter: string };

function qrCopy(type: IssueType | undefined): QrCopy {
  if (type === "store") {
    return {
      badge: "STORE CHECK-IN SIGN",
      status: "ACTIVE STORE CHECK-IN CODE",
      heading: "HOW STUDENTS CHECK IN",
      body: "Display this sign near the store entrance. During a mission, students scan it\nwith the Cart2Class app to check in at this store.",
      sheetTitle: "Store check-in signs",
      cardBadge: "STORE CHECK-IN",
      cardHint: "Scan with the Cart2Class app to check in",
      cardFooter: "Display at the store entrance"
    };
  }
  if (type === "mission" || type === "assignment") {
    return {
      badge: "MISSION REFERENCE CODE",
      status: "ACTIVE MISSION CODE",
      heading: "FOR TEACHERS",
      body: "Reference code for this mission. Students start their assigned missions from\nthe home screen of the Cart2Class app after signing in with their card.",
      sheetTitle: "Mission reference codes",
      cardBadge: "MISSION CODE",
      cardHint: "Teacher reference for this mission",
      cardFooter: "Keep with classroom materials"
    };
  }
  return {
    badge: "STUDENT SIGN-IN CARD",
    status: "ACTIVE STUDENT SIGN-IN CARD",
    heading: "HOW TO SIGN IN",
    body: "Open the Cart2Class app, tap \"Scan your card\" and point the camera at this code.\nNo typing needed. Keep this card private and do not post it online.",
    sheetTitle: "Student sign-in cards",
    cardBadge: "STUDENT SIGN-IN CARD",
    cardHint: "Tap \"Scan your card\" in the app",
    cardFooter: "Keep private · Do not share online"
  };
}

/** Shrinks the logo to a small, compressed PNG so it adds only a few KB to each PDF. */
async function compactImage(dataUrl: string, maxPx = 192): Promise<string> {
  if (typeof document === "undefined") return dataUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxPx / Math.max(img.naturalWidth || maxPx, img.naturalHeight || maxPx));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round((img.naturalWidth || maxPx) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || maxPx) * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      try {
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function loadPdfLogo(): Promise<string | null> {
  const raw = await loadLogoDataUrl();
  return raw ? compactImage(raw) : null;
}

let cachedLogoKey: string | null = null;
let cachedLogoDataUrl: string | null = null;
async function loadLogoDataUrl(): Promise<string | null> {
  let targetUrl = "/cart2class-logo-pdf.png";
  try {
    const settings = getPortalSettings();
    if (settings.logoUrl) {
      if (settings.logoUrl.startsWith("data:")) {
        return settings.logoUrl;
      }
      targetUrl = settings.logoUrl;
    }
  } catch {}

  if (cachedLogoKey === targetUrl && cachedLogoDataUrl) {
    return cachedLogoDataUrl;
  }

  try {
    const res = await fetch(targetUrl, { cache: "no-store" });
    const blob = res.ok
      ? await res.blob()
      : await (await fetch("/cart2class-logo.png", { cache: "no-store" })).blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        cachedLogoKey = targetUrl;
        cachedLogoDataUrl = reader.result as string;
        resolve(cachedLogoDataUrl);
      };
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function createPdf(image: string, code: IssuedCode, kind: "QR code" | "Barcode", type?: IssueType) {
  const copy = qrCopy(type);
  const settings = getPortalSettings();
  const format = settings.pdfPaperFormat === "letter" ? "letter" : "a4";
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format, compress: true });
  const logoUrl = settings.pdfEmbedLogo !== false ? await loadPdfLogo() : null;
  const pageWidth = format === "letter" ? 215.9 : 210;
  const pageHeight = format === "letter" ? 279.4 : 297;

  // 1. Top Decorative Header Bar (Navy with subtle golden/amber accent)
  pdf.setFillColor(20, 43, 74); // #142B4A Navy
  pdf.rect(0, 0, pageWidth, 24, "F");
  pdf.setFillColor(245, 158, 11); // #F59E0B Amber
  pdf.rect(0, 24, pageWidth, 2, "F");

  // Top header text
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text(settings.pdfHeaderTitle || "CART2CLASS LEARNING NETWORK", 16, 12);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(203, 213, 225); // #CBD5E1
  pdf.text(settings.pdfHeaderSubtitle || "A.L.M.A. Verified Official Educational Credential", 16, 18);

  // 2. Centered Logo and Main Heading
  if (logoUrl) {
    try {
      pdf.addImage(logoUrl, "PNG", (pageWidth - 24) / 2, 34, 24, 24, "c2c-logo", "FAST");
    } catch {}
  }

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(22);
  pdf.setTextColor(20, 43, 74); // Navy
  pdf.text(settings.platformName || "Cart2Class", pageWidth / 2, 65, { align: "center" });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(100, 116, 139); // Slate-500
  pdf.text(settings.tagline || "Aisle Discovery & Classroom Learning Platform", pageWidth / 2, 71, { align: "center" });

  // 3. Main Framed Credential Card (Center Middle)
  const cardW = 154;
  const cardH = kind === "QR code" ? 148 : 122;
  const cardX = (pageWidth - cardW) / 2;
  const cardY = 78;

  // Outer Card Background & Border
  pdf.setFillColor(248, 250, 252); // Slate-50
  pdf.roundedRect(cardX, cardY, cardW, cardH, 8, 8, "F");
  pdf.setDrawColor(203, 213, 225); // Slate-300
  pdf.setLineWidth(1);
  pdf.roundedRect(cardX, cardY, cardW, cardH, 8, 8, "S");

  // Header Pill inside Card
  pdf.setFillColor(238, 242, 255); // Indigo-50
  pdf.roundedRect(cardX + 16, cardY + 8, cardW - 32, 8, 4, 4, "F");
  pdf.setDrawColor(199, 210, 254); // Indigo-200
  pdf.setLineWidth(0.5);
  pdf.roundedRect(cardX + 16, cardY + 8, cardW - 32, 8, 4, 4, "S");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(67, 56, 202); // Indigo-700
  const credentialType = kind === "Barcode" ? "PRODUCT BARCODE LABEL" : copy.badge;
  pdf.text(credentialType, pageWidth / 2, cardY + 13.5, { align: "center" });

  // Recipient / Item Title (e.g. Maya C, Green Basket Market)
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(19);
  pdf.setTextColor(15, 23, 42); // Slate-900
  pdf.text(code.label.slice(0, 36), pageWidth / 2, cardY + 25, { align: "center" });

  // Subtitle (e.g. Kindergarten A · Grade 0)
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10.5);
  pdf.setTextColor(100, 116, 139); // Slate-500
  pdf.text(code.subtitle.slice(0, 50), pageWidth / 2, cardY + 31, { align: "center" });

  // QR Code or Barcode Image in the Center of Card
  if (kind === "QR code") {
    const qrSize = 70;
    const qrX = (pageWidth - qrSize) / 2;
    const qrY = cardY + 36;

    // QR White Pad & Dark Slate Border
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(qrX - 3, qrY - 3, qrSize + 6, qrSize + 6, 4, 4, "F");
    pdf.setDrawColor(30, 41, 59); // Slate-800
    pdf.setLineWidth(1.2);
    pdf.roundedRect(qrX - 3, qrY - 3, qrSize + 6, qrSize + 6, 4, 4, "S");

    // QR as vector squares (sharp + tiny file size)
    await drawVectorQr(pdf, code.payload, qrX, qrY, qrSize);

    // Reference ID below QR - Perfectly centered
    const rawRef = code.reference || code.payload.slice(-16);
    const tokenText = `TOKEN ID: ${formatToken(rawRef, settings.pdfTokenDisplay, settings.pdfTokenDisplay === "full" ? 48 : 20)}`;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8.5);
    pdf.setTextColor(51, 65, 85);
    pdf.text(tokenText, pageWidth / 2, qrY + qrSize + 9.5, { align: "center" });

    // Active Verification Status Badge Pill (Centered Middle, Pure ASCII with crisp drawn circle)
    const pillW = 86;
    const pillH = 7.5;
    const pillX = (pageWidth - pillW) / 2;
    const pillY = qrY + qrSize + 13.5;

    pdf.setFillColor(236, 253, 245); // Emerald-50
    pdf.roundedRect(pillX, pillY, pillW, pillH, 3.75, 3.75, "F");
    pdf.setDrawColor(167, 243, 208); // Emerald-200
    pdf.setLineWidth(0.5);
    pdf.roundedRect(pillX, pillY, pillW, pillH, 3.75, 3.75, "S");

    // Crisp Green Circle Indicator
    pdf.setFillColor(16, 185, 129); // Emerald-500
    pdf.circle(pillX + 6.5, pillY + 3.75, 1.25, "F");

    // Text in Helvetica Bold - 100% clean alignment and zero encoding corruption
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7.5);
    pdf.setTextColor(4, 120, 87); // Emerald-700
    pdf.text(copy.status, pillX + 11.5, pillY + 4.9);
  } else {
    // Barcode Layout
    const barW = 120;
    const barH = 38;
    const barX = (pageWidth - barW) / 2;
    const barY = cardY + 36;

    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(barX - 4, barY - 4, barW + 8, barH + 8, 4, 4, "F");
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.8);
    pdf.roundedRect(barX - 4, barY - 4, barW + 8, barH + 8, 4, 4, "S");

    pdf.addImage(image, "PNG", barX, barY, barW, barH, undefined, "FAST");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(51, 65, 85);
    pdf.text(`BARCODE / UPC: ${code.reference || code.payload}`, pageWidth / 2, barY + barH + 11, { align: "center" });
  }

  // 4. Instructions & Safe Scanning Callout Box (Below the Card)
  const infoY = cardY + cardH + 7;
  pdf.setFillColor(239, 246, 255); // Blue-50
  pdf.roundedRect(cardX, infoY, cardW, 25, 6, 6, "F");
  pdf.setDrawColor(191, 219, 254); // Blue-200
  pdf.setLineWidth(0.8);
  pdf.roundedRect(cardX, infoY, cardW, 25, 6, 6, "S");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9.5);
  pdf.setTextColor(30, 58, 138); // Blue-900
  pdf.text(kind === "QR code" ? copy.heading : "HOW TO USE THIS BARCODE", cardX + 10, infoY + 7);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(30, 64, 175); // Blue-800
  const instrText =
    kind === "QR code"
      ? copy.body
      : "Scan this product barcode in the grocery aisle during your Cart2Class learning mission\nto reveal real-world product price and weight math problems.";
  pdf.text(instrText, cardX + 10, infoY + 13);

  // 5. Legal & Privacy Footer
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7.5);
  pdf.setTextColor(148, 163, 184); // Slate-400
  pdf.text(
    complianceNotice(settings.pdfComplianceNotice),
    pageWidth / 2,
    pageHeight - 17,
    { align: "center" }
  );

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);
  pdf.setTextColor(148, 163, 184);
  pdf.text(
    code.expiresAt ? `Valid until: ${new Date(code.expiresAt).toLocaleDateString()}` : "Active authorized Cart2Class credential · Revocable by school administrator.",
    pageWidth / 2,
    pageHeight - 12,
    { align: "center" }
  );

  // Bottom Accent Bar
  pdf.setFillColor(20, 43, 74);
  pdf.rect(0, pageHeight - 5, pageWidth, 5, "F");

  return pdf;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function printImage(image: string, code: IssuedCode, kind: string, type?: IssueType) {
  const copy = qrCopy(type);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    iframe.remove();
    return;
  }

  const label = escapeHtml(code.label);
  const subtitle = escapeHtml(code.subtitle);
  const token = escapeHtml(code.reference || code.payload.slice(-12));
  const isQr = kind === "QR code";
  const instruction = isQr
    ? escapeHtml(copy.body.replace(/\n/g, " "))
    : "Scan this product barcode in the grocery aisle during your Cart2Class learning mission.";

  doc.open();
  doc.write(
    `<!DOCTYPE html><html><head><title>${label} - Cart2Class</title><style>@page{size:A4;margin:12mm}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;text-align:center;background:#fff;margin:0;padding:20px}.card{max-width:140mm;margin:16px auto;background:#fff;border:1.5px solid #cbd5e1;border-radius:20px;padding:28px 24px}.brand{font-size:11px;font-weight:800;letter-spacing:1.2px;color:#142b4a;text-transform:uppercase;margin-bottom:8px}.title{font-size:24px;font-weight:800;color:#0f1f38;margin:0 0 4px}.sub{font-size:13px;color:#64748b;font-weight:600;margin:0 0 20px}.qr-pad{display:inline-block;background:#fff;border:1.5px solid #cbd5e1;border-radius:16px;padding:12px}.code{display:block;width:${isQr ? "68mm" : "120mm"};height:${isQr ? "68mm" : "40mm"};margin:0 auto;object-fit:contain}.token{font-family:monospace;font-size:12px;font-weight:700;color:#334155;margin-top:16px;margin-bottom:4px}.valid{font-size:11px;color:#059669;font-weight:700}.instr{margin-top:18px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:12px;font-size:12px;color:#1e40af;line-height:1.45}</style></head><body><div class="card"><div class="brand">${isQr ? escapeHtml(copy.badge) : "Cart2Class Learning Network"}</div><h1 class="title">${label}</h1><p class="sub">${subtitle}</p><div class="qr-pad"><img id="print-code-img" class="code" src="${image}"/></div><p class="token">TOKEN: ${token}</p><p class="valid">● ${isQr ? escapeHtml(copy.status.charAt(0) + copy.status.slice(1).toLowerCase()) : "Cart2Class product barcode"}</p><div class="instr">${instruction}</div></div></body></html>`
  );
  doc.close();

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) iframe.remove();
    }, 500);
  };

  const triggerPrint = () => {
    const win = iframe.contentWindow;
    if (!win) {
      cleanup();
      return;
    }
    win.addEventListener("afterprint", cleanup, { once: true });
    win.focus();
    win.print();
    // Safety fallback cleanup in case afterprint doesn't fire in some browsers
    setTimeout(cleanup, 60000);
  };

  const img = doc.getElementById("print-code-img") as HTMLImageElement | null;
  if (img && !img.complete) {
    img.onload = triggerPrint;
    img.onerror = triggerPrint;
  } else {
    setTimeout(triggerPrint, 60);
  }
}

export function InstantQrPreview({
  payload,
  label,
  subtitle,
  size = 160
}: {
  payload: string;
  label: string;
  subtitle?: string;
  size?: number;
}) {
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    qrData(payload).then((url) => {
      if (active) setImage(url);
    });
    return () => {
      active = false;
    };
  }, [payload]);

  const code: IssuedCode = {
    payload,
    label,
    subtitle: subtitle || "Scannable Cart2Class QR",
    expiresAt: null,
    reference: payload.slice(-8)
  };

  const filename = safeName(label);

  if (!image) {
    return (
      <div className="grid place-items-center bg-white rounded-xl border p-4 shadow-sm" style={{ width: size, height: size }}>
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <img
        src={image}
        alt={`QR code for ${label}`}
        className="rounded-xl bg-white p-2.5 border-2 border-slate-900 shadow-md object-contain"
        style={{ width: size, height: size }}
      />
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        <Button
          type="button"
          variant="secondary"
          className="h-7 px-2.5 text-[11px] font-bold text-navy hover:bg-blue-50 border shadow-xs"
          onClick={() => download(image, `${filename}.png`)}
        >
          <Download className="h-3 w-3 mr-1" /> PNG
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="h-7 px-2.5 text-[11px] font-bold text-navy hover:bg-blue-50 border shadow-xs"
          onClick={() => printImage(image, code, "QR code")}
        >
          <Printer className="h-3 w-3 mr-1" /> Print Sign
        </Button>
      </div>
    </div>
  );
}

export function QrExportButton({
  type,
  target,
  compact = false,
  autoIssue = false,
  bare = false,
  size = 160
}: {
  type: IssueType;
  target: Target;
  compact?: boolean;
  autoIssue?: boolean;
  bare?: boolean;
  size?: number;
}) {
  const [code, setCode] = useState<IssuedCode | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const issue = async () => {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/code-exports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id: target.id })
      });
      const body = await response.json();
      setPending(false);
      if (!response.ok) {
        setError(body?.error || "Could not generate QR code. Please try again.");
        return;
      }
      setCode(body);
    } catch {
      setPending(false);
      setError("Network error while generating QR code. Please try again.");
    }
  };

  useEffect(() => {
    if (autoIssue && !code && !pending) {
      issue();
    }
  }, [autoIssue, target.id]);

  useEffect(() => {
    if (code) {
      qrData(code.payload)
        .then(setImage)
        .catch(() => setError("QR preview could not be generated."));
    }
  }, [code]);

  if (!code || !image) {
    return (
      <div className="inline-flex flex-col items-start gap-1">
        <Button
          type="button"
          variant="secondary"
          className={
            compact
              ? "h-8 px-3 text-xs font-semibold text-[#0F1F38] hover:bg-slate-50 border border-slate-200/90 shadow-2xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              : "h-9 px-3.5 text-xs font-semibold text-[#0F1F38] hover:bg-slate-50 border border-slate-200/90 shadow-2xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          }
          onClick={issue}
          disabled={pending}
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-700 shrink-0" /> : <QrCode className="h-3.5 w-3.5 text-blue-700 shrink-0" />}
          <span>{pending ? "Generating…" : "View QR"}</span>
        </Button>
        {error && <span className="text-xs text-rose-600 font-semibold">{error}</span>}
      </div>
    );
  }

  const filename = safeName(code.label);

  if (bare) {
    return (
      <div className="flex flex-col items-center">
        <img
          src={image}
          alt={`QR code for ${code.label}`}
          style={{ width: size, height: size }}
          className="rounded-2xl bg-white p-3 border border-slate-200/90 shadow-xs object-contain"
        />
        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
          <Button
            type="button"
            variant="secondary"
            className="h-8 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 border border-slate-200/90 inline-flex items-center whitespace-nowrap"
            onClick={() => download(image, `${filename}.png`)}
          >
            <Download className="mr-1 h-3.5 w-3.5 text-slate-500" />PNG
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-8 px-2.5 text-xs font-semibold text-rose-700 bg-rose-50/70 border border-rose-200/80 hover:bg-rose-50 inline-flex items-center whitespace-nowrap"
            onClick={async () => (await createPdf(image, code, "QR code", type)).save(`${filename}.pdf`)}
          >
            <FileText className="mr-1 h-3.5 w-3.5 text-rose-600" />PDF
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-8 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 border border-slate-200/90 inline-flex items-center whitespace-nowrap"
            onClick={() => printImage(image, code, "QR code", type)}
          >
            <Printer className="mr-1 h-3.5 w-3.5 text-slate-500" />Print
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-8 w-8 p-0 text-slate-500 hover:bg-slate-100 hover:text-[#0F1F38]"
            onClick={issue}
            title="Regenerate QR"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border bg-slate-50/80 p-3 text-center shadow-xs">
      <img src={image} alt={`QR code for ${code.label}`} className="mx-auto h-36 w-36 rounded-xl bg-white p-2 border shadow-xs" />
      <p className="mt-2 max-w-44 truncate mx-auto text-xs font-extrabold text-navy">{code.label}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        <Button
          type="button"
          variant="secondary"
          className="h-7 px-2 text-[11px] font-bold"
          onClick={() => download(image, `${filename}.png`)}
        >
          <Download className="mr-1 h-3 w-3" />PNG
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="h-7 px-2 text-[11px] font-bold text-rose-700 bg-rose-50 border-rose-200 hover:bg-rose-100"
          onClick={async () => (await createPdf(image, code, "QR code", type)).save(`${filename}.pdf`)}
        >
          <FileText className="mr-1 h-3 w-3 text-rose-600" />PDF
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="h-7 px-2 text-[11px] font-bold"
          onClick={() => printImage(image, code, "QR code", type)}
        >
          <Printer className="h-3 w-3" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="h-7 px-2 text-[11px] font-bold"
          onClick={issue}
          aria-label="Regenerate QR"
        >
          <RefreshCw className="h-3 w-3 text-brand" />
        </Button>
      </div>
    </div>
  );
}

export function BarcodeExportButton({
  value,
  label,
  subtitle,
  symbology = "CODE128",
  compact = false,
  inline = false
}: {
  value: string;
  label: string;
  subtitle: string;
  symbology?: "CODE128" | "EAN13" | "UPC";
  compact?: boolean;
  /** Slim single-row layout for tables: thumbnail, code and icon actions. */
  inline?: boolean;
}) {
  const [image, setImage] = useState<string | null>(null);
  const code: IssuedCode = { payload: value, label, subtitle, expiresAt: null, reference: `${symbology}: ${value}` };

  useEffect(() => {
    const canvas = document.createElement("canvas");
    import("jsbarcode")
      .then(({ default: JsBarcode }) => {
        JsBarcode(canvas, value, {
          format: symbology,
          displayValue: true,
          width: 3,
          height: 140,
          margin: 24,
          background: "#ffffff",
          lineColor: "#000000"
        });
        setImage(canvas.toDataURL("image/png"));
      })
      .catch(() => undefined);
  }, [value, symbology]);

  if (!image) {
    if (inline) {
      return (
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Preparing barcode
        </div>
      );
    }
    return (
      <Button variant="secondary" className="h-8 px-2 text-xs" disabled>
        <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />Preparing barcode
      </Button>
    );
  }

  const filename = safeName(label);

  if (inline) {
    const iconBtn =
      "grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#0F1F38]";
    return (
      <div className="flex min-w-0 items-center gap-3">
        <div className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1">
          <img src={image} alt={`Barcode ${value}`} className="h-9 w-24 object-contain" />
        </div>
        <div className="min-w-0">
          <code className="block truncate font-mono text-xs font-semibold tracking-wide text-[#0F1F38]">
            {value}
          </code>
          <div className="mt-1.5 flex items-center gap-1">
            <button
              type="button"
              className={iconBtn}
              title="Download PNG"
              aria-label="Download barcode as PNG"
              onClick={() => download(image, `${filename}.png`)}
            >
              <Download className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={`${iconBtn} hover:!text-rose-600`}
              title="Download PDF"
              aria-label="Download barcode as PDF"
              onClick={async () => (await createPdf(image, code, "Barcode")).save(`${filename}.pdf`)}
            >
              <FileText className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={iconBtn}
              title="Print barcode"
              aria-label="Print barcode"
              onClick={() => printImage(image, code, "Barcode")}
            >
              <Printer className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
      {!compact && (
        <div className="mb-2 min-w-0">
          <p className="truncate text-xs font-bold text-[#0F1F38]">{label}</p>
          {subtitle && <p className="truncate text-[11px] text-slate-500">{subtitle}</p>}
        </div>
      )}
      <div className="flex items-center justify-center rounded-lg border border-slate-100 bg-white px-3 py-3">
        <img
          src={image}
          alt={`Barcode ${value}`}
          className="h-24 w-auto max-w-full object-contain"
        />
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-1.5">
        <code className="truncate text-[11px] font-semibold text-slate-500">{value}</code>
        <div className="flex shrink-0 items-center gap-1">
          <Button type="button" variant="secondary" className="h-7 rounded-md px-2 text-[11px] font-semibold" onClick={() => download(image, `${filename}.png`)}>
            <Download className="mr-1 h-3 w-3" />PNG
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-7 rounded-md px-2 text-[11px] font-semibold text-rose-700 bg-rose-50 border-rose-200 hover:bg-rose-100"
            onClick={async () => (await createPdf(image, code, "Barcode")).save(`${filename}.pdf`)}
          >
            <FileText className="mr-1 h-3 w-3 text-rose-600" />PDF
          </Button>
          <Button type="button" variant="secondary" className="h-7 w-7 rounded-md p-0" title="Print barcode" onClick={() => printImage(image, code, "Barcode")}>
            <Printer className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function BulkQrSheetButton({
  type,
  targets,
  label
}: {
  type: IssueType;
  targets: Target[];
  label: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createSheet = async () => {
    setPending(true);
    setError(null);
    try {
      const copy = qrCopy(type);
      const results = await Promise.all(
        targets.map(async (target) => {
          try {
            const response = await fetch("/api/code-exports", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ type, id: target.id })
            });
            if (response.ok) {
              return (await response.json()) as IssuedCode;
            }
          } catch {}
          // Never print a placeholder: a fake code would not work in the app.
          return null;
        })
      );
      const issued = results.filter((item): item is IssuedCode => Boolean(item?.payload));
      const failed = results.length - issued.length;
      if (!issued.length) {
        throw new Error("No codes could be issued. Please check your access and try again.");
      }

      const settings = getPortalSettings();
      const format = settings.pdfPaperFormat === "letter" ? "letter" : "a4";
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ unit: "mm", format, compress: true });
      const logoUrl = settings.pdfEmbedLogo !== false ? await loadPdfLogo() : null;
      const pageWidth = format === "letter" ? 215.9 : 210;
      const pageHeight = format === "letter" ? 279.4 : 297;
      const totalPages = Math.max(1, Math.ceil(issued.length / 4));

      const renderPageDecorations = (pageNumber: number) => {
        // 1. Top Decorative Header Bar (Navy + Amber accent)
        pdf.setFillColor(20, 43, 74); // #142B4A Navy
        pdf.rect(0, 0, pageWidth, 20, "F");
        pdf.setFillColor(245, 158, 11); // #F59E0B Amber
        pdf.rect(0, 20, pageWidth, 1.8, "F");

        // Header logo & branding
        if (logoUrl) {
          try {
            pdf.addImage(logoUrl, "PNG", 12, 3.5, 13, 13, "c2c-logo", "FAST");
          } catch {}
        }
        pdf.setTextColor(255, 255, 255);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);
        pdf.text(settings.pdfHeaderTitle || "CART2CLASS LEARNING NETWORK", logoUrl ? 28 : 14, 9.5);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(203, 213, 225);
        pdf.text(`${copy.sheetTitle} · ${label}`.slice(0, 90), logoUrl ? 28 : 14, 15);

        // Header Right - Page Counter & Status
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8.5);
        pdf.setTextColor(255, 255, 255);
        pdf.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - 14, 10, { align: "right" });
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(7.5);
        pdf.setTextColor(245, 158, 11);
        pdf.text(`${issued.length} ${issued.length === 1 ? "card" : "cards"}`, pageWidth - 14, 15.5, { align: "right" });

        // 2. Cut & Usage Guide Banner
        if (settings.pdfShowCutGuides !== false) {
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(7.8);
          pdf.setTextColor(100, 116, 139);
          pdf.text(
            type === "student"
              ? "Cut along the dashed lines and give each student their own card. Students tap \"Scan your card\" in the Cart2Class app to sign in."
              : "Cut along the dashed lines.",
            pageWidth / 2,
            26,
            { align: "center" }
          );
        }

        // 3. Footer
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7.5);
        pdf.setTextColor(148, 163, 184);
        pdf.text(
          complianceNotice(settings.pdfComplianceNotice),
          pageWidth / 2,
          pageHeight - 9,
          { align: "center" }
        );
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(7);
        pdf.text(
          "Codes are secure and can be turned off and replaced by school staff at any time.",
          pageWidth / 2,
          pageHeight - 5,
          { align: "center" }
        );
        pdf.setFillColor(20, 43, 74);
        pdf.rect(0, pageHeight - 2.5, pageWidth, 2.5, "F");
      };

      // Card Geometry (2 cols x 2 rows = 4 per page)
      const cardW = 89;
      const cardH = format === "letter" ? 114 : 120;
      const gap = 8;
      const firstCol = (pageWidth - cardW * 2 - gap) / 2;
      const colX = [firstCol, firstCol + cardW + gap];
      const rowY = format === "letter" ? [30, 150] : [30, 156];

      for (let index = 0; index < issued.length; index += 1) {
        const pageIndex = index % 4;
        const pageNumber = Math.floor(index / 4) + 1;

        if (index > 0 && pageIndex === 0) {
          pdf.addPage();
        }
        if (pageIndex === 0) {
          renderPageDecorations(pageNumber);
        }

        const col = pageIndex % 2;
        const row = Math.floor(pageIndex / 2);
        const cardX = colX[col];
        const cardY = rowY[row];
        const cardCenterX = cardX + cardW / 2;

        const current = issued[index];

        // 1. Card Background & Outer Cut Outline
        pdf.setFillColor(248, 250, 252); // slate-50
        pdf.roundedRect(cardX, cardY, cardW, cardH, 5, 5, "F");

        pdf.setDrawColor(203, 213, 225); // slate-300
        pdf.setLineWidth(0.6);
        if (settings.pdfShowCutGuides !== false) {
          pdf.setLineDashPattern([2, 2], 0);
        }
        pdf.roundedRect(cardX, cardY, cardW, cardH, 5, 5, "S");
        if (settings.pdfShowCutGuides !== false) {
          pdf.setLineDashPattern([], 0); // reset to solid
        }

        // 2. Card Header / Brand Pill
        pdf.setFillColor(20, 43, 74); // Navy
        pdf.roundedRect(cardX + 6, cardY + 6, cardW - 12, 9, 3, 3, "F");
        if (logoUrl) {
          try {
            pdf.addImage(logoUrl, "PNG", cardX + 8, cardY + 7.5, 6, 6, "c2c-logo", "FAST");
          } catch {}
        }
        pdf.setTextColor(255, 255, 255);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7.5);
        pdf.text(copy.cardBadge, cardCenterX + (logoUrl ? 3 : 0), cardY + 12, { align: "center" });

        // 3. Student Name & Classroom details
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(13.5);
        pdf.setTextColor(15, 23, 42); // slate-900
        pdf.text(current.label.slice(0, 24), cardCenterX, cardY + 22.5, { align: "center" });

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8);
        pdf.setTextColor(100, 116, 139); // slate-500
        pdf.text(current.subtitle.slice(0, 36), cardCenterX, cardY + 27, { align: "center" });

        // 4. Centered QR Code
        const qrSize = 50;
        const qrX = cardCenterX - qrSize / 2;
        const qrY = cardY + 31;

        // White Pad behind QR
        pdf.setFillColor(255, 255, 255);
        pdf.roundedRect(qrX - 2.5, qrY - 2.5, qrSize + 5, qrSize + 5, 3, 3, "F");
        pdf.setDrawColor(30, 41, 59); // slate-800
        pdf.setLineWidth(0.8);
        pdf.roundedRect(qrX - 2.5, qrY - 2.5, qrSize + 5, qrSize + 5, 3, 3, "S");

        await drawVectorQr(pdf, current.payload, qrX, qrY, qrSize);

        // 5. Token Reference below QR - clean & centered
        const refStr = formatToken(current.reference || current.payload.slice(-10), settings.pdfTokenDisplay === "full" ? "short" : settings.pdfTokenDisplay, 16);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7.2);
        pdf.setTextColor(51, 65, 85);
        pdf.text(`TOKEN: ${refStr.toUpperCase()}`, cardCenterX, qrY + qrSize + 6, { align: "center" });

        // 6. Action Callout Pill
        const pillY = qrY + qrSize + 9;
        pdf.setFillColor(239, 246, 255); // blue-50
        pdf.roundedRect(cardX + 7, pillY, cardW - 14, 11, 3, 3, "F");
        pdf.setDrawColor(191, 219, 254); // blue-200
        pdf.setLineWidth(0.5);
        pdf.roundedRect(cardX + 7, pillY, cardW - 14, 11, 3, 3, "S");

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7);
        pdf.setTextColor(30, 64, 175); // blue-800
        pdf.text(type === "student" ? "NO TYPING NEEDED" : copy.cardBadge, cardCenterX, pillY + 4.2, { align: "center" });

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(6.2);
        pdf.setTextColor(59, 130, 246); // blue-500
        pdf.text(copy.cardHint, cardCenterX, pillY + 8.2, { align: "center" });

        // 7. Security footer on card
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(6);
        pdf.setTextColor(148, 163, 184);
        pdf.text(copy.cardFooter, cardCenterX, cardY + cardH - 3, { align: "center" });
      }

      pdf.save(`${safeName(label)}-sheet.pdf`);
      if (failed > 0) {
        setError(`${failed} ${failed === 1 ? "code" : "codes"} could not be issued and ${failed === 1 ? "was" : "were"} left out of the sheet.`);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "PDF sheet could not be created.");
    } finally {
      setPending(false);
    }
  };

  const cleanLabel = label.replace(/\s*\(?PDF\)?\s*$/i, "").trim();

  return (
    <div className="inline-flex flex-col gap-1">
      <Button
        type="button"
        variant="secondary"
        onClick={createSheet}
        disabled={pending || !targets.length}
        className="h-8 px-2.5 text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 inline-flex items-center gap-1.5 rounded-lg whitespace-nowrap transition-colors"
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-600" /> : <FileText className="h-3.5 w-3.5 text-rose-600" />}
        <span>{pending ? "Generating…" : `${cleanLabel} (PDF)`}</span>
      </Button>
      {error && <span className="text-xs text-rose-600 font-semibold">{error}</span>}
    </div>
  );
}
