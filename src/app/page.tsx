import Link from "next/link";
import { BrandName, BrandOrganization } from "@/components/shared/brand-logo";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { BarcodeGraphic } from "@/components/public/barcode-graphic";
import { AppDownloadButtons } from "@/components/shared/app-download-buttons";
import { getServerPortalSettings } from "@/lib/portal-settings-server";
import {
  ArrowRight,
  ArrowUpRight,
  Barcode,
  Calculator,
  Check,
  GraduationCap,
  HeartHandshake,
  Mic,
  ShieldCheck,
  Star,
  Store,
  Volume2,
  X,
} from "lucide-react";

export const dynamic = "force-dynamic";

const portals = [
  {
    role: "teacher",
    no: "01",
    name: "Teacher Portal",
    audience: "Classroom educators",
    href: "/teacher",
    icon: GraduationCap,
    accent: "text-violet-700 bg-violet-50 ring-violet-200",
    hover: "group-hover:bg-violet-700",
    summary:
      "Build K–2 grocery missions, print passwordless QR login cards, listen to reading recordings and track class star goals.",
  },
  {
    role: "parent",
    no: "02",
    name: "Parent & Family Portal",
    audience: "Parents & guardians",
    href: "/parent",
    icon: HeartHandshake,
    accent: "text-amber-700 bg-amber-50 ring-amber-200",
    hover: "group-hover:bg-amber-600",
    summary:
      "Follow your child’s learning adventures, play back saved reading clips, celebrate stars and link children with an invite code.",
  },
  {
    role: "store",
    no: "03",
    name: "Store Partner Portal",
    audience: "Partner grocery stores",
    href: "/store",
    icon: Store,
    accent: "text-emerald-700 bg-emerald-50 ring-emerald-200",
    hover: "group-hover:bg-emerald-700",
    summary:
      "Manage storefront check-in QR signs, map produce barcodes and coordinate class reward pickups. Aggregate data only.",
  },
  {
    role: "admin",
    no: "04",
    name: "Administrator Portal",
    audience: "District & program staff",
    href: "/admin",
    icon: ShieldCheck,
    accent: "text-blue-700 bg-blue-50 ring-blue-200",
    hover: "group-hover:bg-[#0F2440]",
    summary:
      "Govern schools, rosters and store partnerships, approve shared curriculum and manage compliance policies and audit logs.",
  },
] as const;

const stages = [
  {
    aisle: "1",
    title: "Sounds",
    skill: "Phonemic awareness",
    icon: Volume2,
    sign: "bg-violet-700",
    description:
      "Listen to a beginning-sound prompt and find the grocery item that matches the audio cue.",
  },
  {
    aisle: "2",
    title: "Letters & Barcodes",
    skill: "Phonics & discovery",
    icon: Barcode,
    sign: "bg-blue-700",
    description:
      "Decode a target word, then scan the real product’s barcode right there in the aisle.",
  },
  {
    aisle: "3",
    title: "Read Aloud",
    skill: "Oral reading fluency",
    icon: Mic,
    sign: "bg-amber-600",
    description:
      "Read a short store sign out loud and save a private voice clip for teacher and family.",
  },
  {
    aisle: "4",
    title: "Grocery Math",
    skill: "Real-world number sense",
    icon: Calculator,
    sign: "bg-emerald-700",
    description:
      "Compare prices and weights of the scanned items using friendly visual counters.",
  },
] as const;

const receiptItems = [
  { code: "SND", label: "/b/ is for banana", note: "Sounds" },
  { code: "SCN", label: "Apples · 4011", note: "Barcode" },
  { code: "RDA", label: "“Fresh Fruit” sign", note: "Read aloud" },
  { code: "MTH", label: "3 + 2 lemons = 5", note: "Math" },
] as const;

const neverInCart = [
  ["GPS location tracking", "Store check-in uses a QR sign at the door. Location permission is never requested."],
  ["Ads & commercial trackers", "No advertising, social feeds, in-app purchases or behavioral tracking."],
  ["AI auto-scoring of voices", "Reading clips are heard by people, the assigned teacher and linked family, only."],
  ["Public profiles or sharing", "No public student profiles and no student-to-student messaging."],
] as const;

const alwaysInCart = [
  "Offline-first: progress and recordings save on-device and sync later",
  "Strict role separation for teachers, families, stores and admins",
  "COPPA & FERPA-aligned data practices",
  "Verified data deletion requests",
] as const;

function SectionLabel({ no, children, dark = false }: { no: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <p
      className={`inline-flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] ${
        dark ? "text-emerald-300" : "text-emerald-800"
      }`}
    >
      <span
        className={`rounded px-1.5 py-0.5 ${dark ? "bg-white/10 text-white" : "bg-[#0F2440] text-white"}`}
      >
        {no}
      </span>
      {children}
    </p>
  );
}

export default async function HomePage() {
  const settings = await getServerPortalSettings();
  const showMarketing = settings.appMarketingEnabled !== false;

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#0F1F38] selection:bg-emerald-100 selection:text-emerald-900">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(15,36,64,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,36,64,0.05)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_top_left,black_30%,transparent_75%)]"
        />
        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-white px-3 py-1 text-xs font-semibold text-emerald-900 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <BrandOrganization /> · K–2 literacy &amp; math program
            </p>

            <h1 className="mt-6 text-[2.6rem] font-bold leading-[1.05] tracking-tight text-[#0F1F38] sm:text-6xl lg:text-[4.1rem]">
              The grocery store is{" "}
              <span className="relative whitespace-nowrap">
                <span className="relative z-10">the classroom</span>
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-1 z-0 h-3 rounded-sm bg-emerald-300/70 sm:bottom-2 sm:h-4"
                />
              </span>
              .
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              <BrandName /> turns everyday grocery trips into guided reading and math missions
              for Kindergarten through 2nd grade, connecting classrooms, families and
              neighborhood stores.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a
                href="#portals"
                className="inline-flex items-center gap-2 rounded-full bg-[#0F2440] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                Sign in to your portal
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold text-[#0F2440] underline decoration-slate-300 underline-offset-4 transition hover:decoration-[#0F2440]"
              >
                See how a mission works
              </a>
            </div>

            {showMarketing && (
              <div className="mt-10">
                <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Student app
                </p>
                <AppDownloadButtons
                  appStoreUrl={settings.appStoreUrl}
                  playStoreUrl={settings.playStoreUrl}
                  unpublishedTitle={settings.appUnpublishedTitle}
                  unpublishedMessage={settings.appUnpublishedMessage}
                  size="sm"
                  align="left"
                />
              </div>
            )}
          </div>

          {/* Receipt */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto w-full max-w-[22rem] lg:rotate-[2deg]">
              <div
                aria-hidden
                className="absolute -inset-6 -z-10 rounded-[2rem] bg-emerald-200/40 blur-2xl"
              />
              <div className="[filter:drop-shadow(0_24px_32px_rgba(15,31,56,0.18))_drop-shadow(0_2px_4px_rgba(15,31,56,0.08))]">
              <figure className="bg-white px-7 pb-6 pt-7 font-mono text-[12.5px] leading-6 text-slate-700">
                <figcaption className="text-center">
                  <p className="font-sans text-lg font-bold tracking-tight text-[#0F1F38]">
                    <BrandName />
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                    Mission receipt · sample
                  </p>
                </figcaption>

                <div className="mt-4 flex justify-between border-y border-dashed border-slate-300 py-2 text-[11px] uppercase tracking-wider text-slate-500">
                  <span>Fresh Produce Hunt</span>
                  <span>Grade K</span>
                </div>

                <ul className="mt-3 space-y-1.5">
                  {receiptItems.map((item) => (
                    <li key={item.code} className="flex items-baseline gap-2">
                      <span className="w-8 shrink-0 text-slate-400">{item.code}</span>
                      <span className="min-w-0 flex-1 truncate text-[#0F1F38]">{item.label}</span>
                      <Star className="h-3.5 w-3.5 shrink-0 translate-y-0.5 fill-amber-400 text-amber-400" />
                    </li>
                  ))}
                </ul>

                <div className="mt-4 space-y-1 border-t border-dashed border-slate-300 pt-3">
                  <div className="flex justify-between font-bold text-[#0F1F38]">
                    <span>STARS EARNED</span>
                    <span>4</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Ads shown</span>
                    <span>0</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GPS used</span>
                    <span>0</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Wi-Fi needed</span>
                    <span>No</span>
                  </div>
                </div>

                <p className="mt-5 text-center text-[11px] uppercase tracking-[0.18em] text-slate-500">
                  Thank you for learning with us
                </p>
                <BarcodeGraphic value="CART2CLASS-K2" className="mx-auto mt-3 h-10 w-48 text-[#0F1F38]" />
              </figure>
              {/* torn edge */}
              <div
                aria-hidden
                className="h-3 w-full bg-[radial-gradient(circle_at_8px_12px,transparent_6px,#fff_6.5px)] [background-size:16px_12px]"
              />
              </div>
            </div>
          </div>
        </div>

        {/* Fact strip */}
        <div className="relative border-y border-[#0F1F38]/10 bg-white">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-[#0F1F38]/10 px-4 sm:px-6 md:grid-cols-4 md:divide-x lg:px-8">
            {[
              ["K–2", "Grades served"],
              ["4", "Learning stages per mission"],
              ["0", "Ads, trackers or GPS"],
              ["100%", "Works without store Wi-Fi"],
            ].map(([value, label]) => (
              <div key={label} className="px-2 py-6 md:px-8">
                <dt className="sr-only">{label}</dt>
                <dd className="text-3xl font-bold tracking-tight text-[#0F1F38]">{value}</dd>
                <dd className="mt-1 text-sm text-slate-500">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* PORTALS: store directory */}
      <section id="portals" className="scroll-mt-16 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <SectionLabel no="01">Store directory</SectionLabel>
              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-[2.6rem] sm:leading-tight">
                One program. Four doors in.
              </h2>
            </div>
            <p className="text-base leading-7 text-slate-600 lg:col-span-5">
              Every role gets its own workspace and sees only what belongs to it, protecting
              student privacy while keeping everyone in sync.
            </p>
          </div>

          <ul className="mt-12 divide-y divide-[#0F1F38]/10 border-y border-[#0F1F38]/10">
            {portals.map((portal) => {
              const Icon = portal.icon;
              return (
                <li key={portal.role}>
                  <Link
                    href={portal.href}
                    className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-2 py-7 transition sm:gap-x-8 md:grid-cols-[3rem_auto_1fr_auto]"
                  >
                    <span className="hidden font-mono text-sm text-slate-400 md:block">{portal.no}</span>
                    <span
                      className={`grid h-12 w-12 place-items-center rounded-xl ring-1 transition group-hover:scale-105 ${portal.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span className="text-xl font-bold tracking-tight text-[#0F1F38] sm:text-2xl">
                          {portal.name}
                        </span>
                        <span className="text-sm font-medium text-slate-500">{portal.audience}</span>
                      </span>
                      <span className="mt-1.5 hidden max-w-2xl text-[15px] leading-6 text-slate-600 sm:block">
                        {portal.summary}
                      </span>
                    </span>
                    <span
                      className={`grid h-11 w-11 place-items-center rounded-full border border-[#0F1F38]/15 bg-white text-[#0F1F38] transition group-hover:border-transparent group-hover:text-white ${portal.hover}`}
                    >
                      <ArrowUpRight className="h-5 w-5 transition group-hover:rotate-45" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-5 text-sm text-slate-500">
            Students don’t use the web portal. They sign in on the mobile or tablet app with
            their classroom QR card.
          </p>
        </div>
      </section>

      {/* HOW IT WORKS: aisle signs */}
      <section id="how-it-works" className="scroll-mt-16 border-t border-[#0F1F38]/10 bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <SectionLabel no="02">How a mission works</SectionLabel>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-[2.6rem] sm:leading-tight">
              Four aisles. One trip. Real skills.
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              Each mission walks a young learner through four literacy and math stages, and
              everything is downloaded before the trip so it works even without store Wi-Fi.
            </p>
          </div>

          <ol className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {stages.map((stage) => {
              const Icon = stage.icon;
              return (
                <li key={stage.aisle} className="flex flex-col">
                  {/* hanger */}
                  <div aria-hidden className="mx-auto flex w-2/3 justify-between">
                    <span className="h-5 w-px bg-slate-300" />
                    <span className="h-5 w-px bg-slate-300" />
                  </div>
                  <div className={`rounded-xl ${stage.sign} px-5 py-4 text-white shadow-sm`}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-white/75">
                        Aisle
                      </span>
                      <Icon className="h-5 w-5 text-white/80" />
                    </div>
                    <p className="mt-1 text-4xl font-bold leading-none">{stage.aisle}</p>
                    <p className="mt-3 text-lg font-bold leading-tight">{stage.title}</p>
                  </div>
                  <div className="mt-4 px-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {stage.skill}
                    </p>
                    <p className="mt-2 text-[15px] leading-6 text-slate-600">{stage.description}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* PRIVACY: never in the cart */}
      <section id="privacy" className="scroll-mt-16 bg-[#0F2440] py-20 text-white sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionLabel no="03" dark>
                Privacy &amp; child safety
              </SectionLabel>
              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-[2.6rem] sm:leading-tight">
                Some things never go in the cart.
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-300">
                Built for young children from day one. Learning stays supervised and private,
                visible only to the people responsible for each child.
              </p>

              <ul className="mt-8 space-y-3">
                {alwaysInCart.map((item) => (
                  <li key={item} className="flex gap-3 text-[15px] leading-6 text-slate-200">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href="/privacy-policy"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0F2440] transition hover:bg-slate-100"
                >
                  Privacy Policy
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/child-safety"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Child Safety
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2">
                <ul className="divide-y divide-white/10">
                  {neverInCart.map(([title, body]) => (
                    <li key={title} className="flex gap-5 px-5 py-6 sm:px-6">
                      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-rose-500/15 text-rose-300">
                        <X className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-lg font-bold text-white line-through decoration-rose-400/80 decoration-2">
                          {title}
                        </p>
                        <p className="mt-1 text-[15px] leading-6 text-slate-300">{body}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* APP DOWNLOAD */}
      {showMarketing && (
        <section id="download-app" className="py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl border border-[#0F1F38]/10 bg-white px-6 py-12 text-center sm:px-12 sm:py-16">
              <BarcodeGraphic
                value="DOWNLOAD-APP"
                className="pointer-events-none absolute -right-8 -top-6 h-40 w-64 rotate-12 text-[#0F1F38]/[0.04]"
              />
              <SectionLabel no="04">For students</SectionLabel>
              <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
                {settings.appMarketingHeading || "Get the Cart2Class Mobile App"}
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-600">
                {settings.appMarketingSubtitle ||
                  "Scan grocery barcodes, practice phonics and reading aloud, and earn classroom stars on iOS and Android."}
              </p>
              <div className="mt-8">
                <AppDownloadButtons
                  appStoreUrl={settings.appStoreUrl}
                  playStoreUrl={settings.playStoreUrl}
                  unpublishedTitle={settings.appUnpublishedTitle}
                  unpublishedMessage={settings.appUnpublishedMessage}
                  size="md"
                  align="center"
                />
              </div>
              <p className="mt-5 text-xs text-slate-500">
                Passwordless QR login · Works offline in stores · Ad-free
              </p>
            </div>
          </div>
        </section>
      )}

      <SiteFooter />
    </div>
  );
}
