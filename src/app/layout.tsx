import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { getServerPortalSettings } from "@/lib/portal-settings-server";
import { withCacheBust } from "@/lib/portal-settings-shared";
import { PortalSettingsProvider } from "@/components/shared/portal-settings-provider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getServerPortalSettings();
  const brand = settings.platformName?.trim() || "Cart2Class";
  const org = settings.organizationName?.trim() || "A.L.M.A.";
  const faviconHref = settings.faviconUrl
    ? withCacheBust(settings.faviconUrl, settings.brandingVersion)
    : `/favicon.ico?v=${settings.brandingVersion || 1}`;

  return {
    title: `${brand} Portal · ${org}`,
    description: `${org} K–2 grocery learning portal for families, educators, store partners, and school administrators.`,
    icons: {
      icon: faviconHref,
      shortcut: faviconHref,
      apple: faviconHref,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const settings = await getServerPortalSettings();

  return (
    <html lang="en" className={plusJakarta.variable} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <PortalSettingsProvider initialSettings={settings}>
          {children}
        </PortalSettingsProvider>
      </body>
    </html>
  );
}
