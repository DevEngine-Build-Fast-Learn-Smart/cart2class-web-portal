import { normalizeNarration } from "./voice-shared";

/**
 * Every line the Cart2Class app can narrate, so clips can be generated ahead
 * of time. MUST mirror `lib/core/audio/narration_phrases.dart` in the app.
 * Lines never include a child's name — no child data is sent to ElevenLabs.
 */

const STAGE_LABELS = ["Sounds", "Letters", "Read", "Math"] as const;

export const NarrationPhrases = {
  loginWelcome:
    "Hi explorer! Scan your student card to begin your learning adventure. Ask a grown-up to allow the camera.",
  headerGreeting: "Hi explorer! Your Cart2Class learning adventure is ready.",
  settingsTest: "Hi explorer! Ready to learn together?",
  settingsPreview: "Hello explorer! Let’s learn and shop together.",
  packIntro:
    "Ready to pack? Save this mission now, then you can play without Wi-Fi at the store.",
  checkinIntro:
    "Find the green Cart2Class sign near the front door. Tap open camera, then hold the sign inside the yellow corners.",
  fluencyIntro:
    "Tap the microphone, then read the sign out loud. Your teacher and grown-up can listen later.",
  fluencyRead:
    "Read this sign out loud. Tap the big microphone, then read. Your teacher and grown-up can listen later.",
  mathHintChoices: "Read the numbers carefully and count each choice!",
  mathHintWeight: "Tap each weight. Which pile is bigger?",
  mathHintDollars: "Tap each dollar. Count them!",
  soundsDefaultHint: "Listen carefully and try again.",
  scanSignFirst: "Scan the store sign to start your learning path.",
  completionDemo:
    "Mission complete! You did all four steps, explorer. This was a practice mission, so you can play it again whenever you like.",
  stageComplete: (label: string) => `${label} is complete. Great job!`,
  stageCurrent: (label: string) => `You’re learning ${label}. Let’s go!`,
  stageFinishFirst: (label: string) => `Finish ${label} first.`,
  homeWelcome: (title: string) =>
    `Welcome back, explorer! Your ${title} is ready. Tap the big yellow button to start our adventure!`,
  missionCardStart: (title: string) =>
    `Your mission is ${title}. Tap the big yellow button to start!`,
  missionCardDone: (title: string) => `You finished ${title}! Great job, explorer!`,
  completion: (stars: number) =>
    `Mission complete! You did all four steps, explorer. You earned ${stars} stars on this device. Your class stars will update after your teacher’s server receives your work.`,
  findProduct: (name: string) => `Find ${name}. Then scan its barcode.`,
  productHint: (name: string) => `Look for ${name.charAt(0)}. Find ${name}!`,
};

export function appPhrases(): string[] {
  const p = NarrationPhrases;
  return unique([
    p.loginWelcome,
    p.headerGreeting,
    p.settingsTest,
    p.settingsPreview,
    p.packIntro,
    p.checkinIntro,
    p.fluencyIntro,
    p.fluencyRead,
    p.mathHintChoices,
    p.mathHintWeight,
    p.mathHintDollars,
    p.soundsDefaultHint,
    p.scanSignFirst,
    p.completionDemo,
    ...STAGE_LABELS.flatMap((l) => [p.stageComplete(l), p.stageCurrent(l), p.stageFinishFirst(l)]),
    ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
  ]);
}

export interface MissionNarrationInput {
  title: string;
  stars: number;
  products: { name: string }[];
  sounds: { spoken: string; hint: string; options: string[] }[];
  math: { prompt: string; spoken: string; hint: string | null; options: string[] }[];
}

export function missionPhrases(m: MissionNarrationInput): string[] {
  const p = NarrationPhrases;
  const out: string[] = [];
  if (m.title?.trim()) {
    out.push(p.homeWelcome(m.title), p.missionCardStart(m.title), p.missionCardDone(m.title));
  }
  out.push(p.completion(m.stars ?? 0));
  for (const product of m.products) {
    const name = product.name?.trim();
    if (!name) continue;
    out.push(product.name, p.findProduct(product.name), p.productHint(product.name));
  }
  for (const q of m.sounds) {
    out.push(q.spoken, q.hint, ...q.options);
  }
  for (const q of m.math) {
    out.push(q.spoken?.length ? q.spoken : q.prompt);
    if (q.hint?.trim()) out.push(q.hint.trim());
    out.push(...q.options);
  }
  return unique(out);
}

function unique(texts: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of texts) {
    if (typeof raw !== "string") continue;
    const t = normalizeNarration(raw);
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}
