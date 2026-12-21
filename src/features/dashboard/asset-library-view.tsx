"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToastAlert, ConfirmDeleteModal } from "@/components/ui/dialog-alert";
import { compressImage } from "@/lib/utils/image-compression";

type LibraryAsset = {
  id: string;
  url: string;
  label: string;
  uploadedBy: string | null;
  uploaderName: string;
  isMine: boolean;
  canDelete: boolean;
  sizeBytes: number | null;
  createdAt: string | null;
};

const PAGE_SIZE = 24;

export function AssetLibraryView({
  role,
}: {
  role: "admin" | "teacher" | "store";
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [assets, setAssets] = useState<LibraryAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [uploadMode, setUploadMode] = useState<"upload" | "url">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [labelInput, setLabelInput] = useState("");

  const [search, setSearch] = useState("");
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [page, setPage] = useState(1);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<LibraryAsset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LibraryAsset | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; title: string; message: string } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success", title?: string) => {
    setToast({ type, title: title || (type === "success" ? "Success" : "Error"), message });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/mission-assets", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data?.assets)) {
        setAssets(data.assets);
      }
    } catch {
      showToast("Could not load media library.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadMode === "upload" && !file) {
      showToast("Choose an image file first.", "error");
      return;
    }
    if (uploadMode === "url" && !urlInput.trim()) {
      showToast("Paste a valid image URL first.", "error");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      if (uploadMode === "upload" && file) fd.set("file", file);
      if (uploadMode === "url") fd.set("url", urlInput.trim());
      if (labelInput.trim()) fd.set("label", labelInput.trim());

      const res = await fetch("/api/mission-assets", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast(data?.error || "Upload failed.", "error");
      } else {
        setFile(null);
        setPreview(null);
        setUrlInput("");
        setLabelInput("");
        if (fileInputRef.current) fileInputRef.current.value = "";
        showToast("Asset added to library!", "success", "Uploaded");
        await fetchAssets();
        setPage(1);
      }
    } catch {
      showToast("Network error while uploading.", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/mission-assets?id=${encodeURIComponent(deleteTarget.id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data?.error || "Could not delete asset.", "error");
    } else {
      setAssets((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      showToast("Asset deleted from library.", "success", "Deleted");
    }
    setDeleteTarget(null);
  };

  const copyUrl = async (asset: LibraryAsset) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId((prev) => (prev === asset.id ? null : prev)), 1500);
    } catch {
      showToast("Could not copy URL.", "error");
    }
  };

  const myCount = useMemo(() => assets.filter((a) => a.isMine).length, [assets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (scope === "mine" && !a.isMine) return false;
      if (!q) return true;
      return (
        a.label.toLowerCase().includes(q) ||
        a.uploaderName.toLowerCase().includes(q)
      );
    });
  }, [assets, scope, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <main className="page-shell space-y-5">
      {toast && (
        <ToastAlert
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#0F1F38]">Asset Library</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {role === "admin"
              ? "Shared images for missions & products. As Admin, you can manage and delete any asset."
              : "Use any shared image in your missions. You can delete images that you uploaded."}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-700">
            Total: <strong className="text-[#0F1F38]">{assets.length}</strong>
          </span>
          <span className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-blue-700">
            My Uploads: <strong>{myCount}</strong>
          </span>
        </div>
      </div>

      {/* Compact Upload Bar */}
      <form
        onSubmit={handleUpload}
        className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#0F1F38]">Add Image to Library</span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setUploadMode("upload")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                uploadMode === "upload" ? "bg-[#0F2440] text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Upload className="h-3 w-3" /> Upload File
            </button>
            <button
              type="button"
              onClick={() => setUploadMode("url")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                uploadMode === "url" ? "bg-[#0F2440] text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LinkIcon className="h-3 w-3" /> Image URL
            </button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-[1fr_14rem_auto] items-center">
          {uploadMode === "upload" ? (
            <div className="flex items-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const picked = e.target.files?.[0] || null;
                  const f = picked ? await compressImage(picked) : null;
                  setFile(f);
                  setPreview(f ? URL.createObjectURL(f) : null);
                }}
                className="block w-full text-xs text-slate-600 file:mr-2.5 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#0F1F38] hover:file:bg-slate-200"
              />
              {preview && (
                <img
                  src={preview}
                  alt="Preview"
                  className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover"
                />
              )}
            </div>
          ) : (
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/apple.png"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#0F1F38] focus:border-brand focus:outline-none"
            />
          )}

          <input
            type="text"
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            placeholder="Image name (optional)"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#0F1F38] focus:border-brand focus:outline-none"
          />

          <Button
            type="submit"
            loading={uploading}
            disabled={uploading}
            className="h-9 px-4 text-xs font-bold bg-[#0F2440] hover:bg-slate-800 text-white whitespace-nowrap"
          >
            {uploading ? "Uploading…" : "Save to Library"}
          </Button>
        </div>
      </form>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search images by name or uploader..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-[#0F1F38] focus:border-brand focus:outline-none"
          />
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setScope("all");
              setPage(1);
            }}
            className={`rounded-md px-3 py-1 transition ${
              scope === "all" ? "bg-[#0F2440] text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All ({assets.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setScope("mine");
              setPage(1);
            }}
            className={`rounded-md px-3 py-1 transition ${
              scope === "mine" ? "bg-[#0F2440] text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            My Uploads ({myCount})
          </button>
        </div>
      </div>

      {/* Compact Thumbnail Grid */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-14 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-brand" /> Loading library…
        </div>
      ) : pageItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center px-4">
          <ImageIcon className="h-8 w-8 text-slate-300 mb-2" />
          <p className="text-sm font-bold text-[#0F1F38]">No images found</p>
          <p className="text-xs text-slate-500 mt-1">
            {scope === "mine"
              ? "You haven't uploaded any images yet."
              : "Upload your first image above to start building your shared library."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
          {pageItems.map((asset) => (
            <div
              key={asset.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs transition hover:border-slate-300"
            >
              <button
                type="button"
                onClick={() => setPreviewAsset(asset)}
                className="relative aspect-square w-full overflow-hidden bg-slate-50"
                title="Preview image"
              >
                <img
                  src={asset.url}
                  alt={asset.label}
                  loading="lazy"
                  className="h-full w-full object-cover transition group-hover:scale-105"
                />
                {asset.isMine && (
                  <span className="absolute left-1.5 top-1.5 rounded-md bg-[#0F2440]/85 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    Mine
                  </span>
                )}
              </button>

              <div className="flex flex-col gap-1.5 p-2">
                <p className="truncate text-[11px] font-bold text-[#0F1F38]" title={asset.label}>
                  {asset.label}
                </p>
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-[10px] text-slate-400" title={asset.uploaderName}>
                    {asset.uploaderName}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyUrl(asset)}
                      title="Copy image URL"
                      className="grid h-6 w-6 place-items-center rounded-md border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                    >
                      {copiedId === asset.id ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                    {asset.canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(asset)}
                        title="Delete asset"
                        className="grid h-6 w-6 place-items-center rounded-md border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
          <span className="text-slate-500">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of{" "}
            <strong className="text-[#0F1F38]">{filtered.length}</strong>
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="secondary"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7 px-2.5 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="px-2 font-semibold text-[#0F1F38]">
              {safePage} / {totalPages}
            </span>
            <Button
              type="button"
              variant="secondary"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-7 px-2.5 text-xs"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Lightbox Preview */}
      {previewAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-xs"
          onClick={() => setPreviewAsset(null)}
        >
          <div
            className="relative max-w-lg w-full overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#0F1F38]">{previewAsset.label}</p>
                <p className="text-[11px] text-slate-500">Uploaded by {previewAsset.uploaderName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-slate-50 p-4 flex items-center justify-center max-h-[60vh]">
              <img
                src={previewAsset.url}
                alt={previewAsset.label}
                className="max-h-[54vh] w-auto rounded-lg object-contain"
              />
            </div>
            <div className="flex items-center justify-end gap-2 border-t px-4 py-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => copyUrl(previewAsset)}
                className="h-8 px-3 text-xs"
              >
                {copiedId === previewAsset.id ? "Copied!" : "Copy URL"}
              </Button>
              {previewAsset.canDelete && (
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => {
                    const t = previewAsset;
                    setPreviewAsset(null);
                    setDeleteTarget(t);
                  }}
                  className="h-8 px-3 text-xs"
                >
                  Delete
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      <ConfirmDeleteModal
        isOpen={!!deleteTarget}
        title="Delete Library Asset"
        targetLabel={deleteTarget?.label}
        message="Are you sure you want to delete this image from the shared asset library? Missions already referencing it may lose this preview."
        confirmButtonText="Yes, Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  );
}
