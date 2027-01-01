/**
 * Shared definitions for the two activity add-ons:
 *  - Money Matters (Supermarket Budget Challenge), a Math question kind "budget".
 *  - Sight Word Market, a Reading (fluency stage) question kind "sight_words".
 * Both are stored in mission_questions.answer_config, so no schema change is needed.
 */

export const BUDGET_KIND = "budget";
export const SIGHT_WORDS_KIND = "sight_words";

export type Difficulty = "easy" | "medium" | "hard";

export interface BudgetItem {
  id: string;
  name: string;
  priceCents: number;
  image: string | null;
}

export interface BudgetConfig {
  budgetCents: number;
  difficulty: Difficulty;
  grade: number;
  items: BudgetItem[];
}

export interface SightSentence {
  text: string; // must contain "___"
  answer: string;
}

export type SightStation = "recognition" | "matching" | "hunt" | "sentence";
export const SIGHT_STATIONS: SightStation[] = ["recognition", "matching", "hunt", "sentence"];

export interface SightWordsConfig {
  words: string[];
  sentences: SightSentence[];
  images: Record<string, string>;
  /** Teacher-recorded audio per word (Media Library URL); replaces the automatic voice. */
  audio: Record<string, string>;
  signs: string[];
  stations: SightStation[];
  /** Questions per station (recognition, word hunt, sentences). */
  questions: number;
  attempts: number;
  points: number;
  /** Bonus class stars for a good score (0 = off). */
  bonusStars: number;
  /** Score (percent) needed for the bonus stars. */
  bonusPercent: number;
  grade: number;
}

export const DIFFICULTY_COPY: Record<Difficulty, { label: string; help: string; maxBudget: number }> = {
  easy: { label: "Easy", help: "Whole dollars, $1 and $5 bills. Best for Kindergarten.", maxBudget: 500 },
  medium: { label: "Medium", help: "Dollars plus quarters and dimes. Best for Grade 1.", maxBudget: 1000 },
  hard: { label: "Hard", help: "All coins and prices with cents. Best for Grade 2.", maxBudget: 2000 },
};

/** Dolch sight word lists, grouped the way K-2 teachers use them. */
export const DOLCH_LISTS: { key: string; label: string; grade: number; words: string[] }[] = [
  {
    key: "pre-primer",
    label: "Pre-primer (K)",
    grade: 0,
    words: "a and away big blue can come down find for funny go help here I in is it jump little look make me my not one play red run said see the three to two up we where yellow you".split(" "),
  },
  {
    key: "primer",
    label: "Primer (K)",
    grade: 0,
    words: "all am are at ate be black brown but came did do eat four get good have he into like must new no now on our out please pretty ran ride saw say she so soon that there they this too under want was well went what white who will with yes".split(" "),
  },
  {
    key: "first",
    label: "First grade",
    grade: 1,
    words: "after again an any as ask by could every fly from give going had has her him his how just know let live may of old once open over put round some stop take thank them then think walk were when".split(" "),
  },
  {
    key: "second",
    label: "Second grade",
    grade: 2,
    words: "always around because been before best both buy call cold does don't fast first five found gave goes green its made many off or pull read right sing sit sleep tell their these those upon us use very wash which why wish work would write your".split(" "),
  },
];

const clampInt = (value: unknown, min: number, max: number, fallback: number) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const cleanText = (value: unknown, max: number) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export function parseBudgetConfig(raw: unknown): { config?: BudgetConfig; error?: string } {
  const input = (raw ?? {}) as Partial<BudgetConfig>;
  const difficulty: Difficulty = input.difficulty === "medium" || input.difficulty === "hard" ? input.difficulty : "easy";
  const budgetCents = clampInt(input.budgetCents, 100, 5000, 500);
  const items: BudgetItem[] = (Array.isArray(input.items) ? input.items : [])
    .map((item, index) => ({
      id: cleanText(item?.id, 80) || `item-${index + 1}`,
      name: cleanText(item?.name, 60),
      priceCents: clampInt(item?.priceCents, 1, 5000, 100),
      image: cleanText(item?.image, 2000) || null,
    }))
    .filter((item) => item.name)
    .slice(0, 8);
  if (items.length < 2) return { error: "Add at least 2 products with a price." };
  const cheapest = Math.min(...items.map((i) => i.priceCents));
  if (cheapest > budgetCents) return { error: "The budget must be enough to buy at least one product." };
  if (difficulty !== "hard" && items.some((i) => i.priceCents % (difficulty === "easy" ? 100 : 5) !== 0)) {
    return {
      error: difficulty === "easy"
        ? "Easy missions use whole-dollar prices (like $1, $2). Use Hard for prices with cents."
        : "Medium missions use prices in steps of 5 cents. Use Hard for any price.",
    };
  }
  return { config: { budgetCents, difficulty, grade: clampInt(input.grade, 0, 2, 0), items } };
}

export function parseSightWordsConfig(raw: unknown): { config?: SightWordsConfig; error?: string } {
  const input = (raw ?? {}) as Partial<SightWordsConfig>;
  const words = Array.from(
    new Set((Array.isArray(input.words) ? input.words : []).map((w) => cleanText(w, 24)).filter((w) => /^[A-Za-z' -]+$/.test(w)))
  ).slice(0, 10);
  if (words.length < 2) return { error: "Pick at least 2 sight words." };
  const sentences = (Array.isArray(input.sentences) ? input.sentences : [])
    .map((s) => ({ text: cleanText(s?.text, 120), answer: cleanText(s?.answer, 24) }))
    .filter((s) => s.text.includes("___") && s.answer)
    .slice(0, 6);
  const stations = SIGHT_STATIONS.filter((s) => (Array.isArray(input.stations) ? input.stations : SIGHT_STATIONS).includes(s));
  if (!stations.length) return { error: "Turn on at least one station." };
  if (stations.includes("sentence") && !sentences.length) return { error: "Add a sentence (with ___ for the missing word), or turn off Sentence Builder." };
  const urlMap = (source: unknown) => {
    const out: Record<string, string> = {};
    for (const [word, url] of Object.entries((source ?? {}) as Record<string, unknown>)) {
      if (words.includes(word) && typeof url === "string" && /^(https?:\/\/|\/)/.test(url.trim())) out[word] = url.trim().slice(0, 2000);
    }
    return out;
  };
  const images = urlMap(input.images);
  const audio = urlMap(input.audio);
  return {
    config: {
      words,
      sentences,
      images,
      audio,
      signs: (Array.isArray(input.signs) ? input.signs : []).map((s) => cleanText(s, 40)).filter(Boolean).slice(0, 8),
      stations,
      questions: clampInt(input.questions, 1, 10, 4),
      attempts: clampInt(input.attempts, 1, 5, 3),
      points: clampInt(input.points, 1, 10, 1),
      bonusStars: clampInt(input.bonusStars, 0, 3, 0),
      bonusPercent: clampInt(input.bonusPercent, 50, 100, 80),
      grade: clampInt(input.grade, 0, 2, 0),
    },
  };
}

/** "5 dollars", "2 dollars and 50 cents", "75 cents". MUST match Dart `spokenMoney`. */
export function spokenMoney(cents: number): string {
  const dollars = Math.floor(cents / 100);
  const rest = cents % 100;
  const d = dollars === 1 ? "1 dollar" : `${dollars} dollars`;
  const c = rest === 1 ? "1 cent" : `${rest} cents`;
  if (!dollars) return c;
  if (!rest) return d;
  return `${d} and ${c}`;
}

export function moneyLabel(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}
