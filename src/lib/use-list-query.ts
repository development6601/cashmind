"use client";

import { useEffect, useMemo, useState } from "react";

export const PAGE_SIZE_OPTIONS = [10, 20, 100] as const;
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];

export type ListFilterOption = {
  value: string;
  label: string;
};

export type ListFilterConfig = {
  id: string;
  label?: string;
  options: ListFilterOption[];
  /** When true, render as a compact select instead of chips. */
  asSelect?: boolean;
};

function getSearchText<T>(item: T, keys: (keyof T | ((row: T) => string))[]): string {
  return keys
    .map((key) => {
      if (typeof key === "function") return key(item);
      const value = item[key];
      return value == null ? "" : String(value);
    })
    .join(" ")
    .toLowerCase();
}

export function filterOptionsFromValues(values: string[], includeAll = true): ListFilterOption[] {
  const unique = [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const options = unique.map((value) => ({ value, label: value }));
  return includeAll ? [{ value: "all", label: "All" }, ...options] : options;
}

export function useListQuery<T extends object>({
  rows,
  searchKeys,
  initialFilters = {},
  initialPageSize = 10,
}: {
  rows: T[];
  searchKeys: (keyof T | ((row: T) => string))[];
  initialFilters?: Record<string, string>;
  initialPageSize?: PageSize;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(initialPageSize);
  const [filterValues, setFilterValues] = useState<Record<string, string>>(initialFilters);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      for (const [field, value] of Object.entries(filterValues)) {
        if (!value || value === "all") continue;
        const raw = (row as Record<string, unknown>)[field];
        const compare =
          typeof raw === "boolean" ? (raw ? "true" : "false") : String(raw ?? "").toLowerCase();
        if (compare !== value.toLowerCase()) return false;
      }
      if (!needle) return true;
      return getSearchText(row, searchKeys).includes(needle);
    });
  }, [rows, query, filterValues, searchKeys]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const filterKey = Object.entries(filterValues)
    .map(([key, value]) => `${key}:${value}`)
    .join("|");

  useEffect(() => {
    setPage(1);
  }, [query, pageSize, filtered.length, filterKey]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const visible = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  function setFilter(id: string, value: string) {
    setFilterValues((prev) => ({ ...prev, [id]: value }));
  }

  return {
    query,
    setQuery,
    page,
    setPage,
    pageSize,
    setPageSize,
    filterValues,
    setFilter,
    filtered,
    visible,
    total: filtered.length,
    pageCount,
  };
}
