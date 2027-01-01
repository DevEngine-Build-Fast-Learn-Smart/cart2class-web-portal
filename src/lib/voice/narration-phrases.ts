import { normalizeNarration } from "./voice-shared";
import { spokenMoney } from "@/lib/learning-activities";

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
  homeLocked: (month: number, day: number) =>
    `Welcome back, explorer! A new adventure is on its way. It opens on ${month}/${day}. Come back soon!`,
  missionCardStart: (title: string) =>
    `Your mission is ${title}. Tap the big yellow button to start!`,
  missionCardDone: (title: string) => `You finished ${title}! Great job, explorer!`,
  completion: (stars: number) =>
    `Mission complete! You did all four steps, explorer. You earned ${stars} stars on this device. Your class stars will update after your teacher’s server receives your work.`,
  findProduct: (name: string) => `Find ${name}. Then scan its barcode.`,
  productHint: (name: string) => `Look for ${name.charAt(0)}. Find ${name}!`,

  // Money Matters (Supermarket Budget Challenge)
  moneyIntro: "Let's go shopping! Stay inside your budget.",
  moneyCoinsIntro: "First, let's learn our money. Tap the one I say.",
  moneyTap: (name: string) => `Tap the ${name}.`,
  moneyCompare: "Which one costs more?",
  moneyCartIntro: "Tap a product to put it in your cart. Watch your money left!",
  moneyOverBudget: "Oops! That would go over your budget. Try something cheaper.",
  moneySpent: "How much did you spend?",
  moneyLeft: "How much money is left?",
  moneySaved: "Great saving! You kept some money for later.",
  moneySpentAll: "You spent all your money. Good adding!",
  moneyDone: "You did the budget challenge!",
  moneyBudget: (amount: string) => `You have ${amount} to spend.`,
  moneyItem: (name: string, amount: string) => `${name}, ${amount}.`,

  // Sight Word Market
  sightIntro: "Welcome to the Sight Word Market!",
  sightRecognition: "Find the word I say.",
  sightMatching: "Match the words that are the same.",
  sightHunt: "Find a product or sign with this word.",
  sightSentence: "Pick the word that finishes the sentence.",
  sightGreat: "Great reading!",
  sightTryAgain: "Try again. Listen to the word.",
  sightFind: (word: string) => `Find the word ${word}.`,
  sightSentenceSpoken: (text: string) => text.replace(/_{2,}/g, "blank"),
};

/** Coin and bill names, in the order the app teaches them. MUST match Dart. */
export const MONEY_NAMES = ["penny", "nickel", "dime", "quarter", "one dollar bill", "five dollar bill"] as const;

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
    p.moneyIntro,
    p.moneyCoinsIntro,
    ...MONEY_NAMES.map((n) => p.moneyTap(n)),
    p.moneyCompare,
    p.moneyCartIntro,
    p.moneyOverBudget,
    p.moneySpent,
    p.moneyLeft,
    p.moneySaved,
    p.moneySpentAll,
    p.moneyDone,
    p.sightIntro,
    p.sightRecognition,
    p.sightMatching,
    p.sightHunt,
    p.sightSentence,
    p.sightGreat,
    p.sightTryAgain,
  ]);
}

export interface MissionNarrationInput {
  title: string;
  stars: number;
  /** Upcoming open times (ISO); the app reads their UTC month and day. */
  opensAt?: (string | null)[];
  products: { name: string }[];
  sounds: { spoken: string; hint: string; options: string[] }[];
  math: { prompt: string; spoken: string; hint: string | null; options: string[] }[];
  budgets?: { budgetCents: number; items: { name: string; priceCents: number }[] }[];
  sightWords?: { words: string[]; sentences: { text: string }[] } | null;
}

export function missionPhrases(m: MissionNarrationInput): string[] {
  const p = NarrationPhrases;
  const out: string[] = [];
  if (m.title?.trim()) {
    out.push(p.homeWelcome(m.title), p.missionCardStart(m.title), p.missionCardDone(m.title));
  }
  out.push(p.completion(m.stars ?? 0));
  for (const iso of m.opensAt ?? []) {
    const opens = iso ? new Date(iso) : null;
    if (opens && !Number.isNaN(opens.getTime())) out.push(p.homeLocked(opens.getUTCMonth() + 1, opens.getUTCDate()));
  }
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
  for (const b of m.budgets ?? []) {
    out.push(p.moneyBudget(spokenMoney(b.budgetCents)));
    for (const item of b.items) {
      if (item.name?.trim()) out.push(p.moneyItem(item.name.trim(), spokenMoney(item.priceCents)));
    }
  }
  if (m.sightWords) {
    for (const word of m.sightWords.words) {
      out.push(word, p.sightFind(word));
    }
    for (const sentence of m.sightWords.sentences) out.push(p.sightSentenceSpoken(sentence.text));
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
