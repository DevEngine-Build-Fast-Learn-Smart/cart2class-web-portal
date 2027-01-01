"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookOpenText, Loader2, Mic, Pause, Play, Plus, Star, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteActivityQuestion, saveSightWords, uploadMissionAsset } from "@/features/dashboard/mission-builder-actions";
import {
  DOLCH_LISTS,
  SIGHT_STATIONS,
  SIGHT_WORDS_KIND,
  type SightStation,
  type SightWordsConfig,
} from "@/lib/learning-activities";

type Row = Record<string, any>;

const STATION_COPY: Record<SightStation, { label: string; help: string }> = {
  recognition: { label: "1. Word Recognition", help: "Hear a word, tap it from 3 choices." },
  matching: { label: "2. Word Matching", help: "Match pairs of the same word." },
  hunt: { label: "3. Word Hunt", help: "Find a product or store sign with the word." },
  sentence: { label: "4. Sentence Builder", help: "Pick the word that fills the gap." },
};

const blankConfig = (grade: number): SightWordsConfig => ({
  words: [],
  sentences: [],
  images: {},
  audio: {},
  signs: ["Big Sale", "Fresh Fruit", "Thank You", "Come Again"],
  stations: [...SIGHT_STATIONS],
  questions: 4,
  attempts: 3,
  points: 1,
  bonusStars: 0,
  bonusPercent: 80,
  grade,
});

/** Sight Word Market editor for Stage 3 (Reading). One market per mission. */
export function SightWordEditor({
  missionId,
  stageId,
  questions,
  mediaImages,
  mediaAudio = [],
  defaultGrade = 0,
}: {
  missionId: string;
  stageId: string;
  questions: Row[];
  mediaImages: { url: string; label: string }[];
  mediaAudio?: { url: string; label: string }[];
  defaultGrade?: number;
}) {
  const router = useRouter();
  const existing = useMemo(() => questions.find((q) => q.question_kind === SIGHT_WORDS_KIND) ?? null, [questions]);
  const initial = useMemo<SightWordsConfig>(() => {
    if (!existing) return blankConfig(defaultGrade);
    const c = existing.answer_config as Partial<SightWordsConfig>;
    return {
      ...blankConfig(defaultGrade),
      ...c,
      images: c.images ?? {},
      audio: c.audio ?? {},
      signs: c.signs ?? [],
      sentences: c.sentences ?? [],
    };
  }, [existing, defaultGrade]);

  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<SightWordsConfig>(initial);
  const [listKey, setListKey] = useState(DOLCH_LISTS.find((l) => l.grade === defaultGrade)?.key ?? "pre-primer");
  const [ownWord, setOwnWord] = useState("");
  const [sentenceText, setSentenceText] = useState("");
  const [sentenceAnswer, setSentenceAnswer] = useState("");
  const [signText, setSignText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [uploadedAudio, setUploadedAudio] = useState<{ url: string; label: string }[]>([]);
  const [uploadingWord, setUploadingWord] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const audioChoices = useMemo(() => {
    const seen = new Set<string>();
    return [...uploadedAudio, ...mediaAudio].filter((a) => (seen.has(a.url) ? false : (seen.add(a.url), true)));
  }, [uploadedAudio, mediaAudio]);

  const playClip = (url: string) => {
    player.current?.pause();
    if (playing === url) {
      setPlaying(null);
      return;
    }
    const a = new Audio(url);
    player.current = a;
    setPlaying(url);
    a.onended = () => setPlaying(null);
    void a.play().catch(() => setPlaying(null));
  };

  const uploadWordAudio = async (word: string, file: File | undefined) => {
    if (!file) return;
    if (!/^audio\//.test(file.type) && !/\.(m4a|mp3|wav|aac)$/i.test(file.name)) {
      setError("Please choose an audio file (MP3, M4A or WAV).");
      return;
    }
    setError(null);
    setUploadingWord(word);
    try {
      const fd = new FormData();
      fd.append("missionId", missionId);
      fd.append("stageKey", "fluency");
      fd.append("file", file);
      const res = await uploadMissionAsset(fd);
      if (!res || "error" in res || !("url" in res) || !res.url) {
        setError((res && "error" in res && res.error) || "The audio could not be uploaded.");
        return;
      }
      const url = res.url;
      setUploadedAudio((list) => [{ url, label: file.name }, ...list]);
      setConfig((c) => ({ ...c, audio: { ...c.audio, [word]: url } }));
    } finally {
      setUploadingWord(null);
    }
  };

  const patch = (p: Partial<SightWordsConfig>) => setConfig((c) => ({ ...c, ...p }));
  const list = DOLCH_LISTS.find((l) => l.key === listKey) ?? DOLCH_LISTS[0];
  const toggleWord = (word: string) => {
    if (config.words.includes(word)) {
      const images = { ...config.images };
      const audio = { ...config.audio };
      delete images[word];
      delete audio[word];
      patch({ words: config.words.filter((w) => w !== word), images, audio });
    } else if (config.words.length < 10) patch({ words: [...config.words, word] });
  };
  const addOwnWord = () => {
    const w = ownWord.trim();
    if (!/^[A-Za-z' -]{1,24}$/.test(w) || config.words.includes(w) || config.words.length >= 10) return;
    patch({ words: [...config.words, w] });
    setOwnWord("");
  };
  const addSentence = () => {
    const text = sentenceText.trim();
    const answer = sentenceAnswer.trim();
    if (!text.includes("___") || !answer) {
      setError("Write the sentence with ___ where the missing word goes, then pick the answer.");
      return;
    }
    setError(null);
    patch({ sentences: [...config.sentences, { text, answer }].slice(0, 6) });
    setSentenceText("");
    setSentenceAnswer("");
  };
  const toggleStation = (s: SightStation) =>
    patch({ stations: config.stations.includes(s) ? config.stations.filter((x) => x !== s) : SIGHT_STATIONS.filter((x) => x === s || config.stations.includes(x)) });

  const save = () => {
    setError(null);
    const fd = new FormData();
    fd.set("missionId", missionId);
    fd.set("stageId", stageId);
    fd.set("configJson", JSON.stringify(config));
    startTransition(async () => {
      const res = await saveSightWords(fd);
      if (res && "error" in res && res.error) {
        setError(res.error);
        return;
      }
      setOpen(false);
      setSaved("Sight Word Market saved. The app gets it with the next mission download.");
      router.refresh();
    });
  };
  const remove = () => {
    if (!existing || !window.confirm("Remove the Sight Word Market from this mission?")) return;
    const fd = new FormData();
    fd.set("questionId", existing.id);
    fd.set("missionId", missionId);
    startTransition(async () => {
      await deleteActivityQuestion(fd);
      setConfig(blankConfig(defaultGrade));
      router.refresh();
    });
  };

  const inputClass = "h-8 rounded-lg border border-slate-200 px-2.5 text-xs focus:border-indigo-600 focus:outline-none";

  return (
    <section className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/60 via-white to-white p-4 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-600 text-white">
            <BookOpenText className="h-4.5 w-4.5" />
          </span>
          <div>
            <h4 className="text-sm font-bold text-[#0F1F38]">Sight Word Market</h4>
            <p className="mt-0.5 text-xs leading-5 text-slate-600">
              Four word stations played before the read-aloud: recognition, matching, word hunt and sentence builder. Every word is read aloud by the app voice, or by your own recording.
            </p>
          </div>
        </div>
        {!open && (
          <div className="flex gap-1.5">
            <Button
              type="button"
              onClick={() => {
                setConfig(initial);
                setSaved(null);
                setOpen(true);
              }}
              className="h-8 bg-indigo-700 px-3 text-xs font-semibold text-white hover:bg-indigo-800"
            >
              {existing ? "Edit sight words" : <><Plus className="mr-1 h-3.5 w-3.5" />Add Sight Word Market</>}
            </Button>
            {existing && (
              <Button type="button" variant="ghost" onClick={remove} disabled={pending} className="h-8 w-8 p-0 text-rose-600 hover:bg-rose-50" title="Remove">
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </div>

      {saved && <p className="mt-3 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800">{saved}</p>}
      {!open && existing && (
        <p className="mt-3 text-[11px] text-slate-600">
          Words: <span className="font-semibold text-[#0F1F38]">{(existing.answer_config?.words ?? []).join(", ")}</span> ·{" "}
          {(existing.answer_config?.stations ?? []).length} stations · {existing.answer_config?.questions ?? 4} questions per station ·{" "}
          {existing.answer_config?.attempts ?? 3} tries · {existing.answer_config?.points ?? 1} point(s) each
          {(existing.answer_config?.bonusStars ?? 0) > 0 &&
            ` · ${existing.answer_config.bonusStars} bonus class star(s) at ${existing.answer_config.bonusPercent ?? 80}%`}
          {Object.keys(existing.answer_config?.audio ?? {}).length > 0 &&
            ` · your voice on ${Object.keys(existing.answer_config.audio).length} word(s)`}
        </p>
      )}

      {open && (
        <div className="mt-4 space-y-4 rounded-lg border border-slate-200 bg-white p-3.5">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold text-slate-700">
              Grade level
              <select value={config.grade} onChange={(e) => patch({ grade: Number(e.target.value) })} className={`mt-1 block w-full ${inputClass}`}>
                <option value={0}>Kindergarten</option>
                <option value={1}>Grade 1</option>
                <option value={2}>Grade 2</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Tries per question
              <input type="number" min={1} max={5} value={config.attempts} onChange={(e) => patch({ attempts: Number(e.target.value) })} className={`mt-1 block w-full ${inputClass}`} />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Points per correct answer
              <input type="number" min={1} max={10} value={config.points} onChange={(e) => patch({ points: Number(e.target.value) })} className={`mt-1 block w-full ${inputClass}`} />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Questions per station
              <input type="number" min={1} max={10} value={config.questions} onChange={(e) => patch({ questions: Number(e.target.value) })} className={`mt-1 block w-full ${inputClass}`} />
              <span className="mt-0.5 block text-[10px] font-normal text-slate-500">
                Recognition, Word Hunt and Sentences each ask up to this many (limited by your words and sentences).
              </span>
            </label>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
            <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" /> Reward: bonus class stars
            </p>
            <p className="mt-0.5 text-[11px] text-amber-900/80">
              Students always earn points and a celebration. You can also add bonus stars to the class reward goal for a good score.
            </p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                Bonus stars
                <select value={config.bonusStars} onChange={(e) => patch({ bonusStars: Number(e.target.value) })} className={`mt-1 block w-full ${inputClass}`}>
                  <option value={0}>No bonus</option>
                  <option value={1}>1 star</option>
                  <option value={2}>2 stars</option>
                  <option value={3}>3 stars</option>
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Score needed
                <select
                  value={config.bonusPercent}
                  disabled={config.bonusStars === 0}
                  onChange={(e) => patch({ bonusPercent: Number(e.target.value) })}
                  className={`mt-1 block w-full ${inputClass} disabled:opacity-50`}
                >
                  {[50, 60, 70, 80, 90, 100].map((p) => (
                    <option key={p} value={p}>{p}% or better</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700">
                Sight words <span className="font-normal text-slate-500">({config.words.length}/10 picked from the Dolch library or your own)</span>
              </p>
              <select value={listKey} onChange={(e) => setListKey(e.target.value)} className={inputClass}>
                {DOLCH_LISTS.map((l) => (
                  <option key={l.key} value={l.key}>{l.label}</option>
                ))}
              </select>
            </div>
            <div className="mt-2 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50/60 p-2">
              {list.words.map((w) => (
                <button
                  type="button"
                  key={w}
                  onClick={() => toggleWord(w)}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition ${
                    config.words.includes(w) ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input value={ownWord} onChange={(e) => setOwnWord(e.target.value)} placeholder="Add your own word" className={`w-44 ${inputClass}`} />
              <Button type="button" variant="secondary" onClick={addOwnWord} className="h-8 px-2.5 text-xs"><Plus className="mr-1 h-3 w-3" />Add</Button>
            </div>
          </div>

          {config.words.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-700">
                Pictures and your voice <span className="font-normal text-slate-500">(both optional)</span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Without your own recording, the app voice reads each word. Upload a short clip (MP3, M4A or WAV) of you saying
                the word, or pick one from the Media Library.
              </p>
              <div className="mt-1.5 grid gap-2 lg:grid-cols-2">
                {config.words.map((w) => (
                  <div key={w} className="space-y-1.5 rounded-lg border border-slate-200 px-2.5 py-2">
                    <div className="flex items-center gap-2">
                      <span className="w-20 truncate text-xs font-bold text-[#0F1F38]">{w}</span>
                      {config.images[w] && <img src={config.images[w]} alt="" className="h-7 w-7 rounded object-cover" />}
                      <select
                        value={config.images[w] ?? ""}
                        onChange={(e) => {
                          const images = { ...config.images };
                          if (e.target.value) images[w] = e.target.value;
                          else delete images[w];
                          patch({ images });
                        }}
                        className="h-7 min-w-0 flex-1 rounded-md border border-slate-200 px-1.5 text-[11px]"
                      >
                        <option value="">No picture</option>
                        {mediaImages.map((m) => (
                          <option key={m.url} value={m.url}>{m.label}</option>
                        ))}
                      </select>
                      <button type="button" onClick={() => toggleWord(w)} className="text-slate-400 hover:text-rose-600" title="Remove word"><X className="h-3.5 w-3.5" /></button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mic className="ml-1 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                      <select
                        value={config.audio[w] ?? ""}
                        onChange={(e) => {
                          const audio = { ...config.audio };
                          if (e.target.value) audio[w] = e.target.value;
                          else delete audio[w];
                          patch({ audio });
                        }}
                        className="h-7 min-w-0 flex-1 rounded-md border border-slate-200 px-1.5 text-[11px]"
                      >
                        <option value="">App voice (automatic)</option>
                        {audioChoices.map((a) => (
                          <option key={a.url} value={a.url}>{a.label}</option>
                        ))}
                      </select>
                      {config.audio[w] && (
                        <button
                          type="button"
                          onClick={() => playClip(config.audio[w])}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-indigo-100 text-indigo-700 hover:bg-indigo-200"
                          title="Listen"
                        >
                          {playing === config.audio[w] ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        </button>
                      )}
                      <label
                        className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-dashed border-indigo-300 px-2 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                        title="Upload your recording of this word"
                      >
                        {uploadingWord === w ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                        Upload
                        <input
                          type="file"
                          accept="audio/*,.m4a,.mp3,.wav"
                          className="hidden"
                          disabled={uploadingWord !== null}
                          onChange={(e) => {
                            void uploadWordAudio(w, e.target.files?.[0]);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-700">Stations <span className="font-normal text-slate-500">(played in this order)</span></p>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
              {SIGHT_STATIONS.map((s) => (
                <label key={s} className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 ${config.stations.includes(s) ? "border-indigo-500 bg-indigo-50/60" : "border-slate-200"}`}>
                  <input type="checkbox" checked={config.stations.includes(s)} onChange={() => toggleStation(s)} className="mt-0.5 h-4 w-4 rounded border-slate-300" />
                  <span>
                    <span className="block text-xs font-bold text-[#0F1F38]">{STATION_COPY[s].label}</span>
                    <span className="block text-[11px] text-slate-500">{STATION_COPY[s].help}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {config.stations.includes("hunt") && (
            <div>
              <p className="text-xs font-semibold text-slate-700">Store signs for Word Hunt <span className="font-normal text-slate-500">(mission product names are used too)</span></p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {config.signs.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                    {s}
                    <button type="button" onClick={() => patch({ signs: config.signs.filter((x) => x !== s) })} className="text-amber-700 hover:text-rose-600"><X className="h-3 w-3" /></button>
                  </span>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input value={signText} onChange={(e) => setSignText(e.target.value)} placeholder='e.g. "Big Sale"' className={`w-52 ${inputClass}`} />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    const t = signText.trim();
                    if (t && !config.signs.includes(t) && config.signs.length < 8) patch({ signs: [...config.signs, t] });
                    setSignText("");
                  }}
                  className="h-8 px-2.5 text-xs"
                >
                  <Plus className="mr-1 h-3 w-3" />Add sign
                </Button>
              </div>
            </div>
          )}

          {config.stations.includes("sentence") && (
            <div>
              <p className="text-xs font-semibold text-slate-700">Sentences <span className="font-normal text-slate-500">(use ___ for the missing word)</span></p>
              {config.sentences.length > 0 && (
                <ul className="mt-1.5 space-y-1">
                  {config.sentences.map((s, i) => (
                    <li key={`${s.text}-${i}`} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs">
                      <span>{s.text} <span className="ml-1 font-bold text-indigo-700">→ {s.answer}</span></span>
                      <button type="button" onClick={() => patch({ sentences: config.sentences.filter((_, j) => j !== i) })} className="text-slate-400 hover:text-rose-600"><X className="h-3.5 w-3.5" /></button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                <input value={sentenceText} onChange={(e) => setSentenceText(e.target.value)} placeholder="I want ___ red apple." className={`w-64 ${inputClass}`} />
                <select value={sentenceAnswer} onChange={(e) => setSentenceAnswer(e.target.value)} className={inputClass}>
                  <option value="">Answer word</option>
                  {config.words.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
                <Button type="button" variant="secondary" onClick={addSentence} className="h-8 px-2.5 text-xs"><Plus className="mr-1 h-3 w-3" />Add sentence</Button>
              </div>
            </div>
          )}

          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} className="h-8 px-3 text-xs">Cancel</Button>
            <Button type="button" onClick={save} disabled={pending} className="h-8 bg-indigo-700 px-3.5 text-xs font-semibold text-white hover:bg-indigo-800">
              {pending ? "Saving…" : "Save Sight Word Market"}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
