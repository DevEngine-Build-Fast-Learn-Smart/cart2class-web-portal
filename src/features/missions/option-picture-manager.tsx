"use client";

import { useState, useEffect } from "react";
import { Upload, Link2, Image as ImageIcon, CheckCircle2, Trash2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadOptionImage } from "@/features/dashboard/mission-builder-actions";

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
  missionId = "general"
}: {
  initialOptions?: string[];
  initialOptionImages?: Record<string, string>;
  initialCorrect?: string;
  mediaAssets?: Row[];
  missionId?: string;
}) {
  const buildItems = (opts: string[], imgs: Record<string, string>) =>
    (opts.length > 0 ? opts : DEFAULT_EMPTY_OPTIONS).map((opt, idx) => ({
      id: `opt-${idx}-${Date.now()}`,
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
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingIdx(index);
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

  const placeholderHints = ["e.g. banana", "e.g. apple", "e.g. carrot", "e.g. milk"];

  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-3">
      <input type="hidden" name="options" value={optionsList.join(", ")} />
      <input type="hidden" name="optionImagesJson" value={JSON.stringify(optionImagesMap)} />
      <input type="hidden" name="correct" value={correctValue} />

      <div className="flex items-center justify-between gap-2">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Answer Choices
        </h4>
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
                      title="Upload picture"
                    >
                      <ImageIcon className="h-5 w-5" />
                      <span className="mt-0.5 text-[10px] font-semibold">Photo</span>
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

                    {imageAssets.length > 0 && (
                      <select
                        onChange={(e) => {
                          if (e.target.value) handleImageUrlChange(idx, e.target.value);
                        }}
                        className="cursor-pointer rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
                        defaultValue=""
                      >
                        <option value="" disabled>Library</option>
                        {imageAssets.map((asset) => (
                          <option key={asset.id} value={asset.cdn_url || asset.asset_path}>
                            {asset.file_name || asset.asset_path}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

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
