"use client";

import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";

export function TableToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  children,
  hasActiveFilters,
  onClearFilters,
  resultCount,
  totalCount,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  children?: React.ReactNode;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
  resultCount?: number;
  totalCount?: number;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200/80 bg-[#FAFBFD] px-4 py-3">
      <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-7 text-xs text-[#0F1F38] placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-2 rounded p-0.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {children}

        {hasActiveFilters && onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
          >
            <X className="h-3 w-3" /> Reset
          </button>
        )}
      </div>

      {typeof resultCount === "number" && typeof totalCount === "number" && (
        <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
          {resultCount === totalCount
            ? `${totalCount} ${totalCount === 1 ? "record" : "records"}`
            : `${resultCount} of ${totalCount} matching`}
        </span>
      )}
    </div>
  );
}

export function TablePagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
  itemLabel = "Rows",
}: {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-[#FAFBFD] px-4 py-2.5 text-xs text-slate-600">
      <div className="flex items-center gap-3">
        <span className="font-medium">
          Showing <strong className="text-[#0F1F38]">{start}–{end}</strong> of{" "}
          <strong className="text-[#0F1F38]">{totalItems}</strong>
        </span>
        <label className="hidden sm:inline-flex items-center gap-1.5 text-slate-500">
          <span>{itemLabel}:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-xs font-semibold text-[#0F1F38] focus:border-blue-600 focus:outline-none"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Prev
        </button>
        <span className="px-2 text-xs font-semibold text-[#0F1F38]">
          {safePage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
