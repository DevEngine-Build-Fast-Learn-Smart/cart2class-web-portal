"use client";

import { useState, useEffect, useId } from "react";
import { Upload, Link2, Image as ImageIcon, CheckCircle2, Trash2, Plus, X, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadOptionImage } from "@/features/dashboard/mission-builder-actions";
import { compressImage } from "@/lib/utils/image-compression";

type OptionItem = {
  id: string;
  label: string;
  imageUrl: string;
};

type Row = Record<string, any>;

const DEFAULT_EMPTY_OPTIONS = ["", "", "", ""];

export function OptionPictureManager({
  initialOptions = DEFAULT_EMPTY_OPTIONS,
  initialOptionImages = {},
  initialCorrect = "",
  mediaAssets = [],
  missionId = "general",
  placeholderHints: placeholderHintsProp,
  helpText = "Type each answer. A photo is optional, but pictures help early readers."
}: {
  /** Example text shown in each empty choice box, e.g. ["e.g. $1.00", "e.g. $2.00"]. */
  placeholderHints?: string[];
  /** One-line guidance shown above the choices. */
  helpText?: string;
  initialOptions?: string[];
  initialOptionImages?: Record<string, string>;
  initialCorrect?: string;
  mediaAssets?: Row[];
  missionId?: string;
}) {
  // Stable across server and client render (Date.now() caused hydration mismatches).
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const buildItems = (opts: string[], imgs: Record<string, string>) =>
    (opts.length > 0 ? opts : DEFAULT_EMPTY_OPTIONS).map((opt, idx) => ({
      id: `opt-${uid}-${idx}`,
      label: opt,
      imageUrl: opt ? imgs[opt] || "" : ""
    }));

  const resolveCorrectIdx = (opts: string[], corr: string) => {
    if (!corr) return 0;
    const found = opts.findIndex((o) => o === corr);
    return found >= 0 ? found : 0;
  };

  const [items, setItems] = useState<OptionItem[]>(() =>
    buildItems(initialOptions, initialOptionImages)
  );
  const [correctIndex, setCorrectIndex] = useState<number>(() =>
    resolveCorrectIdx(initialOptions, initialCorrect)
  );
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [showUrlInputIdx, setShowUrlInputIdx] = useState<number | null>(null);
  const [showLibraryIdx, setShowLibraryIdx] = useState<number | null>(null);
  const [sharedAssets, setSharedAssets] = useState<{ id: string; url: string; label: string }[]>([]);
  const [loadingShared, setLoadingShared] = useState(false);

  const loadSharedAssets = async () => {
    setLoadingShared(true);
    try {
      const res = await fetch("/api/mission-assets", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data?.assets)) setSharedAssets(data.assets);
    } catch {
      // ignore
    } finally {
      setLoadingShared(false);
    }
  };

  useEffect(() => {
    setItems(buildItems(initialOptions, initialOptionImages));
    setCorrectIndex(resolveCorrectIdx(initialOptions, initialCorrect));
  }, [initialOptions, initialOptionImages, initialCorrect]);

  const handleLabelChange = (index: number, newLabel: string) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, label: newLabel } : item))
    );
  };

  const handleImageUrlChange = (index: number, newUrl: string) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, imageUrl: newUrl } : item))
    );
  };

  const handleFileUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;

    setUploadingIdx(index);
    const file = await compressImage(picked, { maxDimension: 1200 });
    const fd = new FormData();
    fd.append("file", file);
    fd.append("missionId", missionId);

    try {
      const res = await uploadOptionImage(fd);
      if (res?.success && res.url) {
        handleImageUrlChange(index, res.url);
      }
    } catch (err) {
      console.error("Failed to upload image", err);
    } finally {
      setUploadingIdx(null);
    }
  };

  const addOption = () => {
    setItems((prev) => [
      ...prev,
      { id: `opt-${Date.now()}`, label: "", imageUrl: "" }
    ]);
  };

  const removeOption = (index: number) => {
    if (items.length <= 2) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
    setCorrectIndex((prev) => {
      if (prev === index) return 0;
      if (prev > index) return prev - 1;
      return prev;
    });
  };

  const optionsList = items.map((it) => it.label.trim()).filter(Boolean);
  const optionImagesMap: Record<string, string> = {};
  for (const it of items) {
    if (it.label.trim() && it.imageUrl.trim()) {
      optionImagesMap[it.label.trim()] = it.imageUrl.trim();
    }
  }
  const correctValue = items[correctIndex]?.label.trim() || optionsList[0] || "";

  const imageAssets = mediaAssets.filter(
    (a) =>
      a.content_type?.startsWith("image") ||
      a.asset_path?.endsWith(".svg") ||
      a.asset_path?.endsWith(".png")
  );

  const placeholderHints = placeholderHintsProp ?? ["e.g. banana", "e.g. apple", "e.g. carrot", "e.g. milk"];

  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-3">
      <input type="hidden" name="options" value={optionsList.join(", ")} />
      <input type="hidden" name="optionsJson" value={JSON.stringify(optionsList)} />
      <input type="hidden" name="optionImagesJson" value={JSON.stringify(optionImagesMap)} />
      <input type="hidden" name="correct" value={correctValue} />

      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Answer Choices
          </h4>
          {helpText && <p className="mt-0.5 text-[11px] font-normal text-slate-500">{helpText}</p>}
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={addOption}
          className="h-6 bg-white px-2 text-[11px] font-semibold text-navy hover:bg-slate-50"
        >
          <Plus className="mr-1 h-3 w-3" /> Add Choice
        </Button>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {items.map((item, idx) => {
          const isCorrect = correctIndex === idx;

          return (
            <div
              key={item.id}
              className={`rounded-lg border p-2.5 transition ${
                isCorrect
                  ? "border-emerald-500 bg-white ring-1 ring-emerald-500/20"
                  : "border-slate-200/90 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {/* Image Preview / Upload Box */}
                <div className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50">
                  {item.imageUrl ? (
                    <>
                      <img
                        src={item.imageUrl}
                        alt={item.label || `Choice ${idx + 1}`}
                        className="h-full w-full object-contain p-1"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleImageUrlChange(idx, "")}
                        className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-navy/80 text-white hover:bg-rose-600"
                        title="Remove image"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </>
                  ) : uploadingIdx === idx ? (
                    <span className="text-[10px] font-semibold text-brand animate-pulse">...</span>
                  ) : (
                    <label
                      htmlFor={`file-upload-${item.id}`}
                      className="grid cursor-pointer place-items-center p-1 text-center text-slate-400 hover:text-brand"
                      title="Upload a picture (optional)"
                    >
                      <ImageIcon className="h-5 w-5" />
                      <span className="mt-0.5 text-[10px] font-semibold leading-tight">Photo</span>
                      <span className="text-[9px] font-medium leading-tight text-slate-400">optional</span>
                    </label>
                  )}
                </div>

                <input
                  id={`file-upload-${item.id}`}
                  type="file"
                  accept="image/svg+xml,image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleFileUpload(idx, e)}
                />

                {/* Text & Controls */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Choice #{idx + 1}
                    </span>
                    {items.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(idx)}
                        className="p-0.5 text-slate-400 hover:text-rose-600"
                        title="Remove choice"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    required
                    value={item.label}
                    onChange={(e) => handleLabelChange(idx, e.target.value)}
                    placeholder={placeholderHints[idx] ?? `Choice ${idx + 1}`}
                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                  />

                  <div className="flex flex-wrap items-center gap-1.5">
                    <label
                      htmlFor={`file-upload-${item.id}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      <Upload className="h-3 w-3" /> File
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowUrlInputIdx(showUrlInputIdx === idx ? null : idx)}
                      className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
                    >
                      <Link2 className="h-3 w-3" /> Link
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const next = showLibraryIdx === idx ? null : idx;
                        setShowLibraryIdx(next);
                        if (next !== null && sharedAssets.length === 0) loadSharedAssets();
                      }}
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
                        showLibraryIdx === idx
                          ? "bg-navy text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      <ImageIcon className="h-3 w-3" /> Library
                    </button>
                  </div>

                  {showLibraryIdx === idx && (
                    <div className="rounded-lg border border-slate-200 bg-white p-2">
                      {loadingShared ? (
                        <div className="flex items-center gap-1.5 py-2 text-[11px] text-slate-500">
                          <Loader2 className="h-3 w-3 animate-spin text-brand" /> Loading library...
                        </div>
                      ) : (() => {
                        const merged = [
                          ...sharedAssets,
                          ...imageAssets
                            .map((a) => ({
                              id: String(a.id),
                              url: String(a.cdn_url || a.asset_path || ""),
                              label: String(a.file_name || "Image"),
                            }))
                            .filter((a) => a.url && !sharedAssets.some((s) => s.url === a.url)),
                        ];
                        if (merged.length === 0) {
                          return (
                            <p className="py-1.5 text-[11px] text-slate-500">
                              No images in library yet. Upload images in Library first.
                            </p>
                          );
                        }
                        return (
                          <div className="grid grid-cols-5 gap-1.5 max-h-28 overflow-y-auto">
                            {merged.map((asset) => {
                              const picked = item.imageUrl === asset.url;
                              return (
                                <button
                                  key={asset.id}
                                  type="button"
                                  title={asset.label}
                                  onClick={() => {
                                    handleImageUrlChange(idx, asset.url);
                                    setShowLibraryIdx(null);
                                  }}
                                  className={`relative aspect-square overflow-hidden rounded-md border-2 transition ${
                                    picked ? "border-brand ring-1 ring-brand/30" : "border-slate-200 hover:border-slate-400"
                                  }`}
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={asset.url} alt={asset.label} className="h-full w-full object-cover" />
                                  {picked && (
                                    <span className="absolute right-0.5 top-0.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-brand text-white">
                                      <Check className="h-2 w-2" />
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {showUrlInputIdx === idx && (
                    <input
                      type="url"
                      placeholder="https://..."
                      value={item.imageUrl}
                      onChange={(e) => handleImageUrlChange(idx, e.target.value)}
                      className="h-7 w-full rounded border border-slate-200 bg-white px-2 font-mono text-[11px] text-slate-600 focus:border-blue-600 focus:outline-none"
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => setCorrectIndex(idx)}
                    className={`inline-flex items-center gap-1.5 pt-0.5 text-xs font-semibold transition ${
                      isCorrect ? "text-emerald-700" : "text-slate-500 hover:text-[#0F1F38]"
                    }`}
                  >
                    <span
                      className={`grid h-3.5 w-3.5 place-items-center rounded-full border ${
                        isCorrect ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white"
                      }`}
                    >
                      {isCorrect && <CheckCircle2 className="h-2.5 w-2.5" />}
                    </span>
                    {isCorrect ? "Correct Answer" : "Mark as Correct"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
