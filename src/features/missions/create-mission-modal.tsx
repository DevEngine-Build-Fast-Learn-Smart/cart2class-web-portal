"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  X,
  AlertCircle,
  Loader2,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
  Check,
  Trash2,
  Search
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createNewMission } from "@/features/dashboard/mission-builder-actions";
import { compressImage } from "@/lib/utils/image-compression";

type StoreItem = Record<string, any>;
type ClassItem = Record<string, any>;

export function CreateMissionModal({
  role = "teacher",
  stores = [],
  classes = [],
  students = [],
  triggerText = "Create New Mission",
  triggerClassName = "bg-navy text-white hover:bg-navy/90 font-bold",
  onCreated
}: {
  role?: "teacher" | "admin";
  stores: StoreItem[];
  classes: ClassItem[];
  students?: any[];
  triggerText?: string;
  triggerClassName?: string;
  onCreated?: (missionId: string) => void;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [storeId, setStoreId] = useState(stores[0]?.id || "");
  const [gradeMin, setGradeMin] = useState(0);
  const [gradeMax, setGradeMax] = useState(2);
  const [estimatedMinutes, setEstimatedMinutes] = useState(12);
  const [stars, setStars] = useState(5);
  const [scheduleType, setScheduleType] = useState<"immediate" | "scheduled">("immediate");
  const [opensAt, setOpensAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>(
    classes.map((c) => c.id)
  );
  const [accessScope, setAccessScope] = useState<"classes" | "students">("classes");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(
    students.map((s) => s.id)
  );
  const [studentSearch, setStudentSearch] = useState("");

  // Cover Image State
  const [coverSource, setCoverSource] = useState<"upload" | "library" | "url">("upload");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [libraryAssets, setLibraryAssets] = useState<{ id: string; url: string; label: string }[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);

  const loadLibraryAssets = async () => {
    setLoadingLibrary(true);
    try {
      const res = await fetch("/api/mission-assets");
      const data = await res.json();
      if (Array.isArray(data?.assets)) setLibraryAssets(data.assets);
    } catch {
      // ignore
    } finally {
      setLoadingLibrary(false);
    }
  };

  const handleOpen = () => {
    setTitle("");
    setDescription("");
    setStoreId(stores[0]?.id || "");
    setGradeMin(0);
    setGradeMax(2);
    setEstimatedMinutes(12);
    setStars(5);
    setScheduleType("immediate");
    setOpensAt("");
    setExpiresAt("");
    setSelectedClassIds(classes.map((c) => c.id));
    setAccessScope("classes");
    setSelectedStudentIds(students.map((s) => s.id));
    setStudentSearch("");
    setCoverSource("upload");
    setCoverImageUrl("");
    setCoverFile(null);
    setCoverPreview(null);
    setErrorMessage(null);
    setIsOpen(true);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setIsOpen(false);
  };

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    const file = picked ? await compressImage(picked, { maxDimension: 1600 }) : null;
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const clearCoverImage = () => {
    setCoverFile(null);
    setCoverImageUrl("");
    setCoverPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const toggleSelectAllClasses = () => {
    if (selectedClassIds.length === classes.length) {
      setSelectedClassIds([]);
    } else {
      setSelectedClassIds(classes.map((c) => c.id));
    }
  };

  const toggleClassId = (id: string) => {
    setSelectedClassIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage("Please enter a mission title.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.set("title", title.trim());
      formData.set("description", description.trim());
      formData.set("storeId", storeId);
      formData.set("gradeMin", String(gradeMin));
      formData.set("gradeMax", String(gradeMax));
      formData.set("estimatedMinutes", String(estimatedMinutes));
      formData.set("stars", String(stars));

      if (scheduleType === "scheduled" && opensAt) {
        formData.set("opensAt", opensAt);
      }
      if (expiresAt) {
        formData.set("expiresAt", expiresAt);
      }

      for (const cId of selectedClassIds) {
        formData.append("classIds", cId);
      }

      if (accessScope === "students") {
        for (const sId of selectedStudentIds) {
          formData.append("studentIds", sId);
        }
      }

      formData.set("submitForReview", "false");

      if (coverSource === "upload" && coverFile) {
        formData.set("coverFile", coverFile);
      } else if ((coverSource === "url" || coverSource === "library") && coverImageUrl.trim()) {
        formData.set("coverImageUrl", coverImageUrl.trim());
      }

      const result = await createNewMission(formData);

      if (result.error) {
        setErrorMessage(result.error);
        setIsSubmitting(false);
        return;
      }

      if (result.success && result.missionId) {
        setIsOpen(false);
        if (onCreated) {
          onCreated(result.missionId);
        } else {
          router.push(`/${role}/missions?id=${result.missionId}`);
          router.refresh();
        }
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Could not create mission.");
      setIsSubmitting(false);
    }
  };

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return `${s.first_name ?? ""} ${s.last_initial ?? ""}`.toLowerCase().includes(q);
  });

  return (
    <>
      <Button
        type="button"
        onClick={handleOpen}
        className={`flex items-center gap-1.5 ${triggerClassName}`}
      >
        <Plus className="h-3.5 w-3.5" />
        {triggerText}
      </Button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={handleClose}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h2 className="text-base font-bold text-[#0F1F38]">Create Mission</h2>
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <form
              id="create-mission-form"
              onSubmit={handleSubmit}
              className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
            >
              {errorMessage && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Title & Description */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Title <span className="text-rose-500">*</span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Fresh Fruit & Veggie Discovery"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700">
                  Description
                  <textarea
                    rows={2}
                    placeholder="Short mission objective..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                  />
                </label>
              </div>

              {/* Store, Duration, Stars */}
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Partner Store
                  <select
                    value={storeId}
                    onChange={(e) => setStoreId(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                  >
                    {stores.length === 0 && <option value="">No store</option>}
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-slate-700">
                  Duration
                  <select
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                  >
                    <option value={8}>8 min</option>
                    <option value={10}>10 min</option>
                    <option value={12}>12 min</option>
                    <option value={15}>15 min</option>
                    <option value={20}>20 min</option>
                    <option value={30}>30 min</option>
                  </select>
                </label>

                <label className="block text-xs font-semibold text-slate-700">
                  Stars
                  <select
                    value={stars}
                    onChange={(e) => setStars(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                  >
                    <option value={3}>3 Stars</option>
                    <option value={5}>5 Stars</option>
                    <option value={10}>10 Stars</option>
                  </select>
                </label>
              </div>

              {/* Grade Level */}
              <div>
                <span className="block text-xs font-semibold text-slate-700">Grade Level</span>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {[
                    { label: "Grade K", min: 0, max: 0 },
                    { label: "Grade 1", min: 1, max: 1 },
                    { label: "Grade 2", min: 2, max: 2 },
                    { label: "All K–2", min: 0, max: 2 }
                  ].map((g) => {
                    const active = gradeMin === g.min && gradeMax === g.max;
                    return (
                      <button
                        type="button"
                        key={g.label}
                        onClick={() => {
                          setGradeMin(g.min);
                          setGradeMax(g.max);
                        }}
                        className={`h-8 rounded-lg border text-xs font-semibold transition ${
                          active
                            ? "border-[#0F2440] bg-[#0F2440] text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {g.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Compact Cover Image */}
              <div className="rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">Cover Image (optional)</span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setCoverSource("upload")}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition ${
                        coverSource === "upload" ? "bg-[#0F2440] text-white" : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      <Upload className="h-3 w-3" /> Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCoverSource("library");
                        if (libraryAssets.length === 0) loadLibraryAssets();
                      }}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition ${
                        coverSource === "library" ? "bg-[#0F2440] text-white" : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      <ImageIcon className="h-3 w-3" /> Library
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverSource("url")}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition ${
                        coverSource === "url" ? "bg-[#0F2440] text-white" : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      <LinkIcon className="h-3 w-3" /> URL
                    </button>
                  </div>
                </div>

                {coverSource === "upload" ? (
                  coverPreview ? (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={coverPreview}
                          alt="Cover preview"
                          className="h-9 w-9 shrink-0 rounded-md object-cover border border-slate-200"
                        />
                        <span className="truncate text-xs font-medium text-slate-700">
                          {coverFile?.name || "Selected image"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={clearCoverImage}
                        className="rounded p-1 text-rose-600 hover:bg-rose-50"
                        title="Remove image"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-600 transition hover:border-blue-500 hover:text-blue-700"
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleCoverFileChange}
                        className="hidden"
                      />
                      <Upload className="h-3.5 w-3.5" />
                      <span>Choose PNG, JPG, or SVG (max 5MB)</span>
                    </div>
                  )
                ) : coverSource === "library" ? (
                  <div className="space-y-2">
                    {loadingLibrary ? (
                      <div className="flex items-center justify-center gap-2 py-4 text-xs text-slate-500">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading saved images...
                      </div>
                    ) : libraryAssets.length === 0 ? (
                      <p className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-center text-xs text-slate-500">
                        No images in library yet. Upload an image first and it will appear here automatically.
                      </p>
                    ) : (
                      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-36 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2">
                        {libraryAssets.map((asset) => {
                          const selected = coverImageUrl === asset.url;
                          return (
                            <button
                              key={asset.id}
                              type="button"
                              onClick={() => {
                                setCoverFile(null);
                                setCoverImageUrl(asset.url);
                                setCoverPreview(asset.url);
                              }}
                              className={`relative overflow-hidden rounded-lg border-2 aspect-square transition ${
                                selected ? "border-brand ring-2 ring-brand/30" : "border-slate-200 hover:border-slate-400"
                              }`}
                              title={asset.label}
                            >
                              <img src={asset.url} alt={asset.label} className="h-full w-full object-cover" />
                              {selected && (
                                <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-brand text-white">
                                  <Check className="h-2.5 w-2.5" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      placeholder="https://example.com/image.png"
                      value={coverImageUrl}
                      onChange={(e) => {
                        setCoverImageUrl(e.target.value);
                        setCoverPreview(e.target.value || null);
                      }}
                      className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                    />
                    {coverPreview && (
                      <img
                        src={coverPreview}
                        alt="Cover preview"
                        className="h-8 w-8 shrink-0 rounded-md border border-slate-200 object-cover"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Schedule */}
              <div className="rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">Schedule</span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setScheduleType("immediate")}
                      className={`rounded-md px-2.5 py-0.5 transition ${
                        scheduleType === "immediate" ? "bg-[#0F2440] text-white" : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Immediate
                    </button>
                    <button
                      type="button"
                      onClick={() => setScheduleType("scheduled")}
                      className={`rounded-md px-2.5 py-0.5 transition ${
                        scheduleType === "scheduled" ? "bg-[#0F2440] text-white" : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Scheduled
                    </button>
                  </div>
                </div>

                {scheduleType === "scheduled" && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Opens At
                      <input
                        type="datetime-local"
                        required
                        value={opensAt}
                        onChange={(e) => setOpensAt(e.target.value)}
                        className="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                      />
                    </label>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Expires At (optional)
                      <input
                        type="datetime-local"
                        value={expiresAt}
                        onChange={(e) => setExpiresAt(e.target.value)}
                        className="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Access Assignment */}
              <div className="rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">Assign To</span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setAccessScope("classes")}
                      className={`rounded-md px-2.5 py-0.5 transition ${
                        accessScope === "classes" ? "bg-[#0F2440] text-white" : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Classes ({selectedClassIds.length})
                    </button>
                    {students.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAccessScope("students")}
                        className={`rounded-md px-2.5 py-0.5 transition ${
                          accessScope === "students" ? "bg-[#0F2440] text-white" : "text-slate-500 hover:text-slate-700"
                        }`}
                      >
                        Students ({selectedStudentIds.length})
                      </button>
                    )}
                  </div>
                </div>

                {accessScope === "classes" ? (
                  <div className="space-y-2">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={toggleSelectAllClasses}
                        className="text-[11px] font-semibold text-blue-700 hover:underline"
                      >
                        {selectedClassIds.length === classes.length ? "Deselect all" : "Select all"}
                      </button>
                    </div>
                    <div className="grid max-h-28 gap-1.5 overflow-y-auto sm:grid-cols-2">
                      {classes.map((c) => {
                        const checked = selectedClassIds.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                              checked
                                ? "border-blue-300 bg-blue-50/70 text-[#0F1F38]"
                                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleClassId(c.id)}
                              className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                            />
                            <span className="truncate">{c.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={studentSearch}
                          onChange={(e) => setStudentSearch(e.target.value)}
                          placeholder="Search students..."
                          className="h-7 w-full rounded-md border border-slate-200 bg-white pl-7 pr-2 text-xs focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedStudentIds(
                            selectedStudentIds.length === students.length
                              ? []
                              : students.map((s) => s.id)
                          )
                        }
                        className="shrink-0 text-[11px] font-semibold text-blue-700 hover:underline"
                      >
                        {selectedStudentIds.length === students.length ? "Deselect all" : "Select all"}
                      </button>
                    </div>

                    <div className="grid max-h-32 gap-1.5 overflow-y-auto sm:grid-cols-2">
                      {filteredStudents.map((s) => {
                        const checked = selectedStudentIds.includes(s.id);
                        const className = classes.find((c) => c.id === s.class_id)?.name || "Class";
                        return (
                          <label
                            key={s.id}
                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                              checked
                                ? "border-blue-300 bg-blue-50/70 text-[#0F1F38]"
                                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="block truncate font-semibold">
                                {s.first_name} {s.last_initial ?? ""}
                              </span>
                              <span className="block truncate text-[10px] text-slate-400">{className}</span>
                            </div>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                setSelectedStudentIds((prev) =>
                                  prev.includes(s.id) ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                                );
                                if (s.class_id && !selectedClassIds.includes(s.class_id)) {
                                  setSelectedClassIds((prev) => [...prev, s.class_id]);
                                }
                              }}
                              className="h-3.5 w-3.5 shrink-0 rounded border-slate-300 text-blue-600"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </form>

            {/* Pinned Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-3">
              <Button
                type="button"
                variant="secondary"
                disabled={isSubmitting}
                onClick={handleClose}
                className="h-8 px-3 text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="create-mission-form"
                disabled={isSubmitting}
                className="h-8 bg-[#0F2440] px-4 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Creating...
                  </>
                ) : (
                  "Create & Open Builder"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
