"use client";

import { cn } from "@/lib/utils";
import { inr, money } from "@/lib/format";
import { PAGE_SIZE_OPTIONS, type ListFilterConfig, type PageSize } from "@/lib/use-list-query";
import { DatePicker } from "@/components/ui/DatePicker";
import { Select } from "@/components/ui/Select";
import {
  BadgeIndianRupee,
  Building2,
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  ClipboardList,
  CreditCard,
  FileText,
  Globe2,
  Hash,
  IndianRupee,
  Landmark,
  Layers,
  Link2,
  Mail,
  MapPin,
  NotebookPen,
  Paperclip,
  Percent,
  Phone,
  Search,
  Shield,
  Store,
  Tag,
  TextCursorInput,
  User,
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { breadcrumbsForPath, type BreadcrumbCrumb } from "@/lib/nav";
import { resolvePageSkeleton, type PageSkeletonVariant } from "@/lib/page-skeleton";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

export type { PageSkeletonVariant };

const columnIconMap: Record<string, LucideIcon> = {
  schedule: CalendarClock,
  client: Building2,
  next: Calendar,
  amount: IndianRupee,
  balance: BadgeIndianRupee,
  "opening balance": Wallet,
  price: IndianRupee,
  date: Calendar,
  "due date": Calendar,
  due: Calendar,
  created: Calendar,
  when: CalendarClock,
  "as of month": Calendar,
  month: Calendar,
  description: TextCursorInput,
  detail: TextCursorInput,
  notes: NotebookPen,
  note: NotebookPen,
  category: Tag,
  type: Layers,
  kind: Layers,
  status: CircleDot,
  merchant: Store,
  by: UserRound,
  name: User,
  "account name": Landmark,
  "owner name": User,
  user: User,
  email: Mail,
  "owner email": Mail,
  phone: Phone,
  city: MapPin,
  country: Globe2,
  currency: BadgeIndianRupee,
  institution: Building2,
  bank: Landmark,
  account: Landmark,
  mask: Hash,
  "last four": Hash,
  ifsc: Hash,
  swift: Globe2,
  bic: Globe2,
  gstin: Hash,
  role: Shield,
  company: Building2,
  plan: ClipboardList,
  number: Hash,
  invoice: FileText,
  report: FileText,
  code: Hash,
  link: Link2,
  method: CreditCard,
  days: Calendar,
  actor: UserRound,
  action: ClipboardList,
  permission: Shield,
  audience: Layers,
  title: TextCursorInput,
  body: FileText,
  receipt: Paperclip,
  counterparty: UserRound,
  reference: Hash,
  prompt: TextCursorInput,
  tax: Percent,
  discount: Percent,
  address: MapPin,
  terms: ClipboardList,
  "payment terms": ClipboardList,
  "billing address": MapPin,
  limit: Wallet,
  "monthly limit": Wallet,
  industry: Building2,
  password: Shield,
  interval: CalendarClock,
  timing: CalendarClock,
  template: FileText,
  po: Hash,
};

function iconForLabel(label: string): LucideIcon | null {
  const key = label.trim().toLowerCase().replace(/\s*\(.*\)\s*$/, "");
  if (!key) return null;
  if (columnIconMap[key]) return columnIconMap[key];
  const match = Object.entries(columnIconMap).find(([token]) => key.includes(token));
  return match?.[1] ?? FileText;
}

export function FieldLabel({
  label,
  className,
  icon,
}: {
  label: string;
  className?: string;
  icon?: LucideIcon | false;
}) {
  const Icon = icon === false ? null : icon ?? iconForLabel(label);
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500", className)}>
      {Icon ? <Icon className="h-3.5 w-3.5 shrink-0 text-teal" strokeWidth={2.25} aria-hidden /> : null}
      <span>{label}</span>
    </span>
  );
}

const tones: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  approved: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  active: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  received: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  strong: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  sent: "bg-sky-50 text-sky-800 ring-sky-200",
  trial: "bg-sky-50 text-sky-800 ring-sky-200",
  info: "bg-sky-50 text-sky-800 ring-sky-200",
  partial: "bg-amber-50 text-amber-800 ring-amber-200",
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  open: "bg-amber-50 text-amber-800 ring-amber-200",
  watch: "bg-amber-50 text-amber-800 ring-amber-200",
  medium: "bg-amber-50 text-amber-800 ring-amber-200",
  warning: "bg-amber-50 text-amber-800 ring-amber-200",
  overdue: "bg-rose-50 text-rose-800 ring-rose-200",
  rejected: "bg-rose-50 text-rose-800 ring-rose-200",
  suspended: "bg-rose-50 text-rose-800 ring-rose-200",
  failed: "bg-rose-50 text-rose-800 ring-rose-200",
  high: "bg-rose-50 text-rose-800 ring-rose-200",
  "at risk": "bg-rose-50 text-rose-800 ring-rose-200",
  draft: "bg-slate-100 text-slate-600 ring-slate-200",
  paused: "bg-slate-100 text-slate-600 ring-slate-200",
  closed: "bg-slate-100 text-slate-600 ring-slate-200",
  dismissed: "bg-slate-100 text-slate-600 ring-slate-200",
  void: "bg-slate-100 text-slate-600 ring-slate-200",
  revoked: "bg-slate-100 text-slate-600 ring-slate-200",
  archived: "bg-slate-100 text-slate-600 ring-slate-200",
  low: "bg-slate-100 text-slate-700 ring-slate-200",
  transfer: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function StatusBadge({ value }: { value: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset",
        tones[value.toLowerCase()] ?? "bg-slate-100 text-slate-700 ring-slate-200",
      )}
    >
      {value}
    </span>
  );
}

export function Breadcrumbs({ items }: { items: BreadcrumbCrumb[] }) {
  if (!items.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-3">
      <ol className="inline-flex max-w-full flex-wrap items-center gap-x-1 gap-y-1 rounded-full border border-line/80 bg-mist/70 px-3 py-1.5 text-[12px] font-medium text-muted">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="inline-flex min-w-0 items-center gap-1">
              {index > 0 ? <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden /> : null}
              {item.href && !isLast ? (
                <Link href={item.href} className="truncate transition hover:text-teal">
                  {item.label}
                </Link>
              ) : item.href && isLast ? (
                <Link href={item.href} className="truncate transition hover:text-teal">
                  {item.label}
                </Link>
              ) : (
                <span className={cn("truncate", isLast && "text-slate-500")}>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function Page({
  eyebrow: _eyebrow,
  title,
  description,
  actions,
  breadcrumbs,
  showBreadcrumbs = true,
  children,
}: {
  /** @deprecated Unused — breadcrumbs + H1 already provide hierarchy. */
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  /** Override auto crumbs from the current route. */
  breadcrumbs?: BreadcrumbCrumb[];
  showBreadcrumbs?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const crumbs = useMemo(() => {
    if (!showBreadcrumbs) return [];
    if (breadcrumbs) return breadcrumbs;
    return breadcrumbsForPath(pathname, typeof title === "string" ? title : undefined);
  }, [showBreadcrumbs, breadcrumbs, pathname, title]);

  const parentCrumb = crumbs.length >= 2 ? crumbs[crumbs.length - 2] : undefined;
  const backHref =
    parentCrumb?.href && parentCrumb.href !== "/app" && parentCrumb.href !== "/admin"
      ? parentCrumb.href
      : undefined;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
      <header className="mb-7 border-b border-line/70 pb-6">
        <Breadcrumbs items={crumbs} />
        {backHref ? (
          <div className="mb-3">
            <Link
              href={backHref}
              className="inline-flex items-center gap-1 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </Link>
          </div>
        ) : null}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 max-w-3xl">
            <h1 className="font-display text-[1.75rem] font-bold tracking-tight text-navy sm:text-[2rem]">{title}</h1>
            {description ? (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{description}</p>
            ) : null}
          </div>
          {actions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:pt-1">{actions}</div>
          ) : null}
        </div>
      </header>
      <div className="space-y-5">{children}</div>
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("app-panel rounded-2xl p-4 sm:p-5", className)}>
      {children}
    </section>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "good" | "bad";
}) {
  return (
    <Card className="relative overflow-hidden">
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-0.5",
          tone === "good" && "bg-emerald-500/70",
          tone === "bad" && "bg-rose-500/70",
          tone === "default" && "bg-gradient-to-r from-teal/50 to-transparent",
        )}
        aria-hidden
      />
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
      <p
        className={cn(
          "mt-2.5 font-display text-[1.65rem] font-bold tabular-nums tracking-tight text-navy",
          tone === "good" && "text-emerald-700",
          tone === "bad" && "text-rose-700",
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-xs leading-relaxed text-muted">{hint}</p> : null}
    </Card>
  );
}

export function Money({
  amount,
  type = "plain",
  currency = "INR",
}: {
  amount: number;
  type?: "income" | "expense" | "transfer" | "plain";
  currency?: string;
}) {
  const prefix = type === "income" ? "+" : type === "expense" ? "−" : "";
  return (
    <span
      className={cn(
        "font-semibold tabular-nums",
        type === "income" && "text-emerald-700",
        type === "expense" && "text-rose-700",
        (type === "plain" || type === "transfer") && "text-navy",
      )}
    >
      {prefix}
      {money(amount, currency)}
    </span>
  );
}

function pageWindow(page: number, pageCount: number): (number | "ellipsis")[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const pages = new Set<number>([1, pageCount, page, page - 1, page + 1].filter((value) => value >= 1 && value <= pageCount));
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];
  for (let index = 0; index < sorted.length; index += 1) {
    const current = sorted[index];
    const previous = sorted[index - 1];
    if (previous != null && current - previous > 1) result.push("ellipsis");
    result.push(current);
  }
  return result;
}

export function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  onPageChange,
  onPageSizeChange,
  showPageSize = true,
}: {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: PageSize) => void;
  showPageSize?: boolean;
}) {
  if (total <= 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-mist/40 px-4 py-3">
      <div className="flex min-h-9 flex-wrap items-center gap-3">
        <p className="text-xs leading-9 text-slate-500">
          Showing {from}–{to} of {total}
        </p>
        {showPageSize && onPageSizeChange ? (
          <div className="inline-flex h-9 items-center gap-2 text-xs text-slate-500">
            <span className="leading-none">Rows</span>
            <Select
              size="sm"
              className="w-[88px]"
              value={String(pageSize)}
              onChange={(value) => onPageSizeChange(Number(value) as PageSize)}
              options={PAGE_SIZE_OPTIONS.map((size) => ({
                value: String(size),
                label: String(size),
              }))}
            />
          </div>
        ) : null}
      </div>
      <div className="flex h-9 items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-navy transition hover:border-teal disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pageWindow(page, pageCount).map((item, index) =>
          item === "ellipsis" ? (
            <span key={`e-${index}`} className="px-1 text-xs leading-9 text-slate-400">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              className={cn(
                "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-xs font-semibold transition",
                item === page ? "bg-navy text-white" : "border border-line bg-white text-navy hover:border-teal",
              )}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-navy transition hover:border-teal disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

const ROW_INTERACTIVE_SELECTOR = "a, button, input, select, textarea, label, [role='button']";

function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest(ROW_INTERACTIVE_SELECTOR));
}

export function DataTable({
  columns,
  rows,
  empty,
  pageSize: controlledPageSize,
  page: controlledPage,
  onPageChange,
  onPageSizeChange,
  total,
  showPageSize = true,
  rowHrefs,
}: {
  columns: { header: string; className?: string; icon?: LucideIcon | false }[];
  rows: ReactNode[][];
  empty: string;
  pageSize?: number;
  page?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: PageSize) => void;
  /** When provided with controlled page/pageSize, rows are already sliced. */
  total?: number;
  showPageSize?: boolean;
  /** Parallel to `rows`: when set, the whole row opens that href (nested controls still win). */
  rowHrefs?: Array<string | undefined>;
}) {
  const router = useRouter();
  const [internalPage, setInternalPage] = useState(1);
  const [internalPageSize, setInternalPageSize] = useState<PageSize>(10);
  const pageSize = controlledPageSize ?? internalPageSize;
  const page = controlledPage ?? internalPage;
  const isControlled = controlledPage != null && total != null;
  const rowTotal = isControlled ? total : rows.length;
  const pageCount = Math.max(1, Math.ceil(rowTotal / pageSize));

  useEffect(() => {
    if (!isControlled) setInternalPage(1);
  }, [rows.length, pageSize, isControlled]);

  useEffect(() => {
    if (!isControlled && internalPage > pageCount) setInternalPage(pageCount);
  }, [internalPage, pageCount, isControlled]);

  const visible = useMemo(() => {
    if (isControlled) return rows;
    const start = (page - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, page, pageSize, isControlled]);

  const visibleHrefs = useMemo(() => {
    if (!rowHrefs?.length) return [];
    if (isControlled) return rowHrefs;
    const start = (page - 1) * pageSize;
    return rowHrefs.slice(start, start + pageSize);
  }, [rowHrefs, page, pageSize, isControlled]);

  function changePage(next: number) {
    if (onPageChange) onPageChange(next);
    else setInternalPage(next);
  }

  function changePageSize(next: PageSize) {
    if (onPageSizeChange) onPageSizeChange(next);
    else setInternalPageSize(next);
  }

  function openRow(href: string | undefined) {
    if (!href) return;
    router.push(href);
  }

  function onRowClick(event: MouseEvent<HTMLTableRowElement>, href: string | undefined) {
    if (!href || isInteractiveTarget(event.target)) return;
    openRow(href);
  }

  function onRowKeyDown(event: KeyboardEvent<HTMLTableRowElement>, href: string | undefined) {
    if (!href || isInteractiveTarget(event.target)) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openRow(href);
    }
  }

  if (!rowTotal) {
    return (
      <Card className="overflow-hidden p-0">
        <div className="px-6 py-14 text-center">
          <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-mist text-teal">
            <Layers className="h-4 w-4" aria-hidden />
          </div>
          <p className="text-sm font-semibold text-navy">{empty}</p>
          <p className="mt-1 text-xs text-muted">Adjust filters or add a new record to get started.</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden p-0">
      <div className="overflow-x-auto overscroll-x-contain">
        <table className="app-table w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line bg-[linear-gradient(180deg,#f7fbfd_0%,#eef5f8_100%)] text-[11px] uppercase text-muted">
            <tr>
              {columns.map((column) => {
                const Icon =
                  column.icon === false ? null : column.icon ?? iconForLabel(column.header);
                return (
                  <th key={column.header || `col-${column.className}`} className={cn("px-4 py-3.5 font-semibold", column.className)}>
                    {column.header ? (
                      <span className="inline-flex items-center gap-1.5">
                        {Icon ? <Icon className="h-3.5 w-3.5 shrink-0 text-teal" strokeWidth={2.25} aria-hidden /> : null}
                        <span>{column.header}</span>
                      </span>
                    ) : null}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => {
              const href = visibleHrefs[index];
              const selectable = Boolean(href);
              return (
                <tr
                  key={index}
                  className={cn(
                    "border-t border-line/70 transition",
                    selectable
                      ? "cursor-pointer hover:bg-teal/[0.05] focus-visible:bg-teal/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal/30"
                      : "hover:bg-teal/[0.03]",
                  )}
                  onClick={(event) => onRowClick(event, href)}
                  onKeyDown={(event) => onRowKeyDown(event, href)}
                  tabIndex={selectable ? 0 : undefined}
                  role={selectable ? "link" : undefined}
                  aria-label={selectable ? "Open row details" : undefined}
                >
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className={cn("px-4 py-3.5 align-middle text-ink", columns[cellIndex]?.className)}>
                      {cell}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pageCount > 1 || showPageSize ? (
        <Pagination
          page={page}
          pageCount={pageCount}
          total={rowTotal}
          pageSize={pageSize}
          onPageChange={changePage}
          onPageSizeChange={showPageSize ? changePageSize : undefined}
          showPageSize={showPageSize}
        />
      ) : null}
    </Card>
  );
}

export function ListToolbar({
  query,
  onQueryChange,
  placeholder = "Search…",
  filters = [],
  filterValues = {},
  onFilterChange,
  resultCount,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  placeholder?: string;
  filters?: ListFilterConfig[];
  filterValues?: Record<string, string>;
  onFilterChange?: (id: string, value: string) => void;
  resultCount?: number;
}) {
  return (
    <Card className="space-y-3.5 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={placeholder}
            className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-sm text-ink shadow-[inset_0_1px_2px_rgba(15,44,68,0.03)] outline-none transition placeholder:text-slate-400 focus:border-teal focus:ring-4 focus:ring-teal/12"
          />
        </label>
        {typeof resultCount === "number" ? (
          <p className="rounded-lg bg-mist px-2.5 py-1 text-xs font-semibold tabular-nums text-muted">
            {resultCount} results
          </p>
        ) : null}
      </div>
      {filters.length ? (
        <div className="flex flex-wrap items-center gap-2">
          {filters.map((filter) => {
            const active = filterValues[filter.id] ?? "all";
            if (filter.asSelect) {
              return (
                <div key={filter.id} className="inline-flex items-center gap-2 text-xs text-slate-500">
                  <span className="capitalize">{filter.label ?? filter.id}</span>
                  <Select
                    size="sm"
                    className="min-w-[140px]"
                    value={active}
                    onChange={(value) => onFilterChange?.(filter.id, value)}
                    options={filter.options}
                  />
                </div>
              );
            }
            return (
              <div key={filter.id} className="flex flex-wrap items-center gap-1.5">
                {filter.label ? <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{filter.label}</span> : null}
                {filter.options.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onFilterChange?.(filter.id, option.value)}
                    className={cn(
                      "inline-flex h-8 items-center rounded-lg border px-3 text-xs font-semibold capitalize transition",
                      active === option.value
                        ? "border-navy bg-navy text-white"
                        : "border-line bg-white text-slate-600 hover:border-navy/30 hover:text-navy",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      ) : null}
    </Card>
  );
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("skeleton-shimmer rounded-xl", className)} aria-hidden />;
}

function SkeletonStatCards({ count = 4 }: { count?: number }) {
  return (
    <div
      className={cn(
        "grid gap-3",
        count >= 4 ? "sm:grid-cols-2 xl:grid-cols-4" : count === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
      )}
    >
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index} className="space-y-3">
          <SkeletonBlock className="h-3 w-24" />
          <SkeletonBlock className="mt-1 h-8 w-28" />
          <SkeletonBlock className="h-3 w-20" />
        </Card>
      ))}
    </div>
  );
}

function SkeletonListToolbar() {
  return (
    <Card className="space-y-3 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-3">
        <SkeletonBlock className="h-11 min-w-[12rem] flex-1 rounded-xl" />
        <SkeletonBlock className="h-4 w-16" />
      </div>
      <div className="flex flex-wrap gap-2">
        <SkeletonBlock className="h-8 w-14 rounded-lg" />
        <SkeletonBlock className="h-8 w-20 rounded-lg" />
        <SkeletonBlock className="h-8 w-16 rounded-lg" />
        <SkeletonBlock className="h-8 w-18 rounded-lg" />
      </div>
    </Card>
  );
}

function SkeletonTableRows({ rows = 8, cols = 5 }: { rows?: number; cols?: number }) {
  const widths = ["w-24", "w-32", "w-20", "w-16", "w-14", "w-20", "w-16"];
  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-line bg-mist/60 px-4 py-3.5">
        <div className="flex gap-4">
          {Array.from({ length: cols }).map((_, index) => (
            <SkeletonBlock key={index} className={cn("h-3", widths[index] ?? "w-16")} />
          ))}
        </div>
      </div>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 border-t border-line/80 px-4 py-4">
          {Array.from({ length: cols }).map((__, col) => (
            <SkeletonBlock
              key={col}
              className={cn("h-3.5", col === 1 ? "flex-1" : widths[col] ?? "w-14")}
            />
          ))}
        </div>
      ))}
      <div className="flex items-center justify-between border-t border-line bg-mist/40 px-4 py-3">
        <SkeletonBlock className="h-3 w-36" />
        <div className="flex gap-1.5">
          <SkeletonBlock className="h-8 w-8 rounded-lg" />
          <SkeletonBlock className="h-8 w-8 rounded-lg" />
          <SkeletonBlock className="h-8 w-8 rounded-lg" />
        </div>
      </div>
    </Card>
  );
}

function SkeletonBarsCard({ rows = 6 }: { rows?: number }) {
  return (
    <Card className="space-y-5">
      <div className="flex gap-4">
        <SkeletonBlock className="h-3 w-14" />
        <SkeletonBlock className="h-3 w-14" />
      </div>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="grid grid-cols-[64px_1fr_auto] items-center gap-3">
          <SkeletonBlock className="h-3.5 w-12" />
          <div className="space-y-2">
            <SkeletonBlock className="h-2.5 w-full rounded-full" />
            <SkeletonBlock className="h-2.5 w-[72%] rounded-full" />
          </div>
          <SkeletonBlock className="h-3.5 w-16" />
        </div>
      ))}
    </Card>
  );
}

function SkeletonListCard({ rows = 5 }: { rows?: number }) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center justify-between border-b border-line px-4 py-4 sm:px-5">
        <SkeletonBlock className="h-5 w-40" />
        <SkeletonBlock className="h-4 w-16" />
      </div>
      <ul className="divide-y divide-line/70">
        {Array.from({ length: rows }).map((_, index) => (
          <li key={index} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
            <SkeletonBlock className="h-9 w-9 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <SkeletonBlock className="h-3.5 w-28" />
              <SkeletonBlock className="h-3 w-40 max-w-full" />
            </div>
            <SkeletonBlock className="h-4 w-16" />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function SkeletonInbox({ title }: { title: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex h-full min-h-0 flex-col overflow-hidden bg-canvas"
    >
      <span className="sr-only">Loading {title}</span>
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-4 border-b border-line bg-white px-4 py-4 sm:px-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal">Platform</p>
          <h1 className="font-display text-2xl font-bold text-navy">{title}</h1>
          <SkeletonBlock className="mt-2 h-4 w-56" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {["w-16", "w-20", "w-[5.5rem]", "w-[5.25rem]"].map((width) => (
            <SkeletonBlock key={width} className={cn("h-9 rounded-lg", width)} />
          ))}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(220px,38%)_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-none">
        <aside className="flex min-h-0 flex-col border-b border-line bg-white lg:border-b-0 lg:border-r">
          <div className="shrink-0 border-b border-line p-3">
            <SkeletonBlock className="h-10 w-full rounded-lg" />
          </div>
          <ul className="modern-scroll min-h-0 flex-1 divide-y divide-line overflow-hidden">
            {Array.from({ length: 6 }).map((_, index) => (
              <li key={index} className="flex gap-3 px-4 py-3.5">
                <SkeletonBlock className="mt-1.5 h-2 w-2 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <SkeletonBlock className={cn("h-4", index % 2 === 0 ? "w-40" : "w-32")} />
                    <SkeletonBlock className="h-3 w-14" />
                  </div>
                  <SkeletonBlock className="h-3 w-44 max-w-full" />
                  <div className="flex gap-1.5 pt-0.5">
                    <SkeletonBlock className="h-5 w-16 rounded-full" />
                    <SkeletonBlock className="h-5 w-14 rounded-full" />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-4 py-3">
            <SkeletonBlock className="h-3 w-24" />
            <div className="flex gap-1.5">
              <SkeletonBlock className="h-8 w-8 rounded-lg" />
              <SkeletonBlock className="h-8 w-8 rounded-lg" />
              <SkeletonBlock className="h-8 w-8 rounded-lg" />
            </div>
          </div>
        </aside>

        <section className="flex min-h-0 flex-col bg-white">
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 py-4 sm:px-6">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <SkeletonBlock className="h-6 w-56 max-w-full" />
                <SkeletonBlock className="h-5 w-16 rounded-full" />
                <SkeletonBlock className="h-5 w-12 rounded-full" />
              </div>
              <SkeletonBlock className="h-4 w-72 max-w-full" />
            </div>
            <SkeletonBlock className="h-9 w-28 shrink-0 rounded-xl" />
          </div>
          <div className="min-h-0 flex-1 space-y-4 bg-[linear-gradient(180deg,#f7fafc_0%,#ffffff_48%)] px-4 py-5 sm:px-6">
            <div className="flex justify-start">
              <SkeletonBlock className="h-20 w-[min(100%,28rem)] rounded-2xl rounded-bl-md" />
            </div>
            <div className="flex justify-end">
              <SkeletonBlock className="h-16 w-[min(100%,22rem)] rounded-2xl rounded-br-md" />
            </div>
            <div className="flex justify-start">
              <SkeletonBlock className="h-14 w-[min(100%,20rem)] rounded-2xl rounded-bl-md" />
            </div>
          </div>
          <div className="shrink-0 space-y-3 border-t border-line bg-white px-4 py-4 sm:px-6">
            <SkeletonBlock className="h-24 w-full rounded-xl" />
            <div className="flex items-center justify-between gap-3">
              <SkeletonBlock className="h-3 w-52" />
              <SkeletonBlock className="h-10 w-24 rounded-xl" />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export function PageLoadingSkeleton({
  title = "Loading",
  variant = "table",
}: {
  title?: string;
  variant?: PageSkeletonVariant;
}) {
  if (variant === "inbox") return <SkeletonInbox title={title} />;

  return (
    <Page title={title} description="Loading the latest workspace numbers…">
      <div role="status" aria-live="polite" aria-busy="true" className="space-y-5">
        <span className="sr-only">Loading {title}</span>

        {variant === "dashboard" ? (
          <>
            <SkeletonStatCards count={4} />
            <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
              <SkeletonBarsCard rows={5} />
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <SkeletonBlock className="h-5 w-24" />
                  <SkeletonBlock className="h-4 w-12" />
                </div>
                <div className="flex justify-center py-2">
                  <SkeletonBlock className="h-28 w-28 rounded-full" />
                </div>
                <div className="space-y-2">
                  <SkeletonBlock className="h-3 w-full" />
                  <SkeletonBlock className="h-3 w-[85%]" />
                  <SkeletonBlock className="h-3 w-[70%]" />
                </div>
              </Card>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <SkeletonListCard rows={5} />
              <SkeletonListCard rows={4} />
            </div>
          </>
        ) : null}

        {variant === "health" ? (
          <>
            <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
              <Card className="flex flex-col items-start space-y-4">
                <SkeletonBlock className="h-28 w-28 rounded-full" />
                <SkeletonBlock className="h-3 w-48 max-w-full" />
                <SkeletonBlock className="h-3 w-36" />
              </Card>
              <SkeletonStatCards count={4} />
            </div>
            <Card className="space-y-3">
              <SkeletonBlock className="h-5 w-28" />
              <SkeletonBlock className="h-10 w-full rounded-xl" />
              <SkeletonBlock className="h-10 w-full rounded-xl" />
              <SkeletonBlock className="h-10 w-[90%] rounded-xl" />
            </Card>
          </>
        ) : null}

        {variant === "bars" ? (
          <>
            <SkeletonStatCards count={3} />
            <SkeletonBarsCard rows={6} />
          </>
        ) : null}

        {variant === "cards" ? (
          <>
            <SkeletonListToolbar />
            <div className="grid gap-3 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Card key={index} className="space-y-4">
                  <SkeletonBlock className="h-4 w-36" />
                  <SkeletonBlock className="h-9 w-28" />
                  <SkeletonBlock className="h-3 w-48 max-w-full" />
                  <SkeletonBlock className="h-2.5 w-full rounded-full" />
                  <SkeletonBlock className="h-3 w-24" />
                </Card>
              ))}
            </div>
          </>
        ) : null}

        {variant === "table" ? (
          <>
            <SkeletonListToolbar />
            <SkeletonTableRows cols={6} />
          </>
        ) : null}

        {variant === "stats-table" ? (
          <>
            <SkeletonStatCards count={4} />
            <SkeletonListToolbar />
            <SkeletonTableRows cols={5} />
          </>
        ) : null}

        {variant === "form" ? (
          <Card className="space-y-5 p-5 sm:p-6">
            <div className="space-y-2">
              <SkeletonBlock className="h-4 w-40" />
              <SkeletonBlock className="h-3 w-64 max-w-full" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <SkeletonBlock className="h-3 w-20" />
                <SkeletonBlock className="h-11 w-full rounded-xl" />
              </div>
              <div className="space-y-2">
                <SkeletonBlock className="h-3 w-24" />
                <SkeletonBlock className="h-11 w-full rounded-xl" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <SkeletonBlock className="h-3 w-28" />
                <SkeletonBlock className="h-11 w-full rounded-xl" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <SkeletonBlock className="h-3 w-24" />
                <SkeletonBlock className="h-24 w-full rounded-xl" />
              </div>
            </div>
            <div className="flex gap-2">
              <SkeletonBlock className="h-11 w-32 rounded-xl" />
              <SkeletonBlock className="h-11 w-28 rounded-xl" />
            </div>
          </Card>
        ) : null}

        {variant === "chat" ? (
          <>
            <div className="flex flex-wrap gap-2">
              <SkeletonBlock className="h-9 w-36 rounded-full" />
              <SkeletonBlock className="h-9 w-40 rounded-full" />
              <SkeletonBlock className="h-9 w-32 rounded-full" />
              <SkeletonBlock className="h-9 w-44 rounded-full" />
            </div>
            <Card className="space-y-4 p-4 sm:p-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className={cn("flex", index % 2 === 0 ? "justify-start" : "justify-end")}
                >
                  <SkeletonBlock
                    className={cn("h-16 rounded-2xl", index % 2 === 0 ? "w-[70%]" : "w-[55%]")}
                  />
                </div>
              ))}
            </Card>
            <Card className="flex items-center gap-3 p-3">
              <SkeletonBlock className="h-11 flex-1 rounded-xl" />
              <SkeletonBlock className="h-11 w-24 rounded-xl" />
            </Card>
          </>
        ) : null}

        {variant === "detail" ? (
          <>
            <SkeletonBlock className="h-4 w-28" />
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <SkeletonBlock className="h-7 w-48" />
                <SkeletonBlock className="h-4 w-64 max-w-full" />
              </div>
              <div className="flex gap-2">
                <SkeletonBlock className="h-10 w-24 rounded-xl" />
                <SkeletonBlock className="h-10 w-28 rounded-xl" />
              </div>
            </div>
            <SkeletonStatCards count={3} />
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="space-y-3">
                <SkeletonBlock className="h-5 w-32" />
                <SkeletonBlock className="h-3 w-full" />
                <SkeletonBlock className="h-3 w-[90%]" />
                <SkeletonBlock className="h-3 w-[75%]" />
              </Card>
              <Card className="space-y-3">
                <SkeletonBlock className="h-5 w-28" />
                <SkeletonBlock className="h-3 w-full" />
                <SkeletonBlock className="h-3 w-[80%]" />
                <SkeletonBlock className="h-3 w-[60%]" />
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </Page>
  );
}

/** Suspense / loading.tsx fallback that mirrors the active route’s real layout. */
export function RoutePageSkeleton() {
  const pathname = usePathname();
  // Always show a skeleton while the next page is pending. Skipping on
  // warmed paths left an empty main pane (blank white flash) on revisit.
  const config = resolvePageSkeleton(pathname);
  return <PageLoadingSkeleton title={config.title} variant={config.variant} />;
}

export function Bars({
  rows,
  primaryLabel,
  secondaryLabel,
}: {
  rows: { label: string; primary: number; secondary?: number }[];
  primaryLabel: string;
  secondaryLabel?: string;
}) {
  const max = Math.max(1, ...rows.flatMap((row) => [row.primary, row.secondary ?? 0]));
  const dual = Boolean(secondaryLabel);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-teal shadow-[0_0_0_3px_rgba(46,139,154,0.15)]" />
          {primaryLabel}
        </span>
        {secondaryLabel ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-navy/75 shadow-[0_0_0_3px_rgba(15,36,61,0.1)]" />
            {secondaryLabel}
          </span>
        ) : null}
        {dual ? (
          <span className="ml-auto hidden text-[11px] font-normal text-muted sm:inline">Hover a month for the full breakdown</span>
        ) : null}
      </div>

      <div className="space-y-1">
        {rows.map((row) => {
          const out = row.secondary ?? 0;
          const net = row.primary - out;
          const primaryPct = Math.max((row.primary / max) * 100, row.primary > 0 ? 2 : 0);
          const secondaryPct = Math.max((out / max) * 100, out > 0 ? 2 : 0);

          return (
            <div
              key={row.label}
              className="group relative rounded-xl px-2.5 py-2.5 transition-colors hover:bg-mist/70"
            >
              <div
                className={cn(
                  "grid items-center gap-3 text-xs",
                  dual
                    ? "grid-cols-[72px_minmax(0,1fr)] sm:grid-cols-[80px_minmax(0,1fr)_minmax(9.5rem,auto)]"
                    : "grid-cols-[72px_minmax(0,1fr)_auto]",
                )}
              >
                <span className="font-medium text-slate-600 group-hover:text-navy">{row.label}</span>

                <div className="min-w-0 space-y-1.5">
                  <div className="h-2.5 overflow-hidden rounded-full bg-white ring-1 ring-line/80">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal to-teal-deep transition-[width] duration-300"
                      style={{ width: `${primaryPct}%` }}
                    />
                  </div>
                  {dual ? (
                    <div className="h-2.5 overflow-hidden rounded-full bg-white ring-1 ring-line/80">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-navy/55 to-navy/85 transition-[width] duration-300"
                        style={{ width: `${secondaryPct}%` }}
                      />
                    </div>
                  ) : null}
                </div>

                {dual ? (
                  <div className="hidden tabular-nums sm:grid sm:justify-items-end sm:gap-0.5">
                    <span className="font-semibold text-teal">{inr(row.primary)}</span>
                    <span className="font-medium text-navy/70">{inr(out)}</span>
                  </div>
                ) : (
                  <span className="tabular-nums font-semibold text-slate-700">{inr(row.primary)}</span>
                )}
              </div>

              {dual ? (
                <div className="mt-2 flex justify-between gap-3 tabular-nums sm:hidden">
                  <span className="text-[11px] text-teal">
                    {primaryLabel} <span className="font-semibold">{inr(row.primary)}</span>
                  </span>
                  <span className="text-[11px] text-navy/70">
                    {secondaryLabel} <span className="font-semibold">{inr(out)}</span>
                  </span>
                </div>
              ) : null}

              {dual ? (
                <div className="pointer-events-none absolute bottom-[calc(100%-0.25rem)] left-1/2 z-30 w-[min(100%,16.5rem)] -translate-x-1/2 translate-y-1 opacity-0 transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
                  <div className="rounded-xl border border-line bg-white p-3 shadow-[0_12px_30px_rgba(15,36,61,0.14)]">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">{row.label}</p>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-4">
                        <span className="inline-flex items-center gap-1.5 text-slate-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-teal" />
                          {primaryLabel}
                        </span>
                        <span className="font-semibold tabular-nums text-teal">{inr(row.primary)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="inline-flex items-center gap-1.5 text-slate-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-navy/75" />
                          {secondaryLabel}
                        </span>
                        <span className="font-semibold tabular-nums text-navy/80">{inr(out)}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-4 border-t border-line pt-1.5">
                        <span className="text-slate-500">Net</span>
                        <span
                          className={cn(
                            "font-semibold tabular-nums",
                            net >= 0 ? "text-emerald-700" : "text-rose-600",
                          )}
                        >
                          {inr(net)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ScoreRing({ score, label }: { score: number; label: string }) {
  const id = useId();
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const tone =
    clamped >= 75
      ? {
          from: "#0F766E",
          to: "#14B8A6",
          track: "#E6F1F2",
          pill: "border-teal/20 bg-teal/10 text-teal",
          dot: "bg-teal",
        }
      : clamped >= 50
        ? {
            from: "#B45309",
            to: "#F59E0B",
            track: "#F3EFE8",
            pill: "border-amber-200 bg-amber-50 text-amber-800",
            dot: "bg-amber-500",
          }
        : {
            from: "#BE123C",
            to: "#F43F5E",
            track: "#F6EAEE",
            pill: "border-rose-200 bg-rose-50 text-rose-700",
            dot: "bg-rose-500",
          };

  const gradientId = `score-ring-grad-${id}`;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="160" height="160" viewBox="0 0 160 160" className="overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={tone.from} />
            <stop offset="100%" stopColor={tone.to} />
          </linearGradient>
        </defs>
        {/* Subtle outer precision telemetry ring */}
        <circle
          cx="80"
          cy="80"
          r="70"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="1"
          strokeDasharray="2 5"
        />
        {/* Base track */}
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke={tone.track}
          strokeWidth="11"
        />
        {/* Active progress arc */}
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 80 80)"
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <div className="flex items-baseline gap-0.5">
          <span className="font-display text-[34px] font-bold leading-none tracking-tight text-navy tabular-nums">
            {clamped}
          </span>
          <span className="text-[11px] font-medium text-slate-400 tabular-nums">/100</span>
        </div>
        <span
          className={cn(
            "mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight",
            tone.pill,
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", tone.dot)} aria-hidden />
          {label}
        </span>
      </div>
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-navy shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
    >
      {children}
    </Link>
  );
}

export function Missing({ href, label }: { href: string; label: string }) {
  return (
    <Page title="Not in this workspace" description={label}>
      <BackLink href={href}>Go back</BackLink>
    </Page>
  );
}

export function Locked() {
  return (
    <Page
      title="Access restricted"
      description="Your role does not include this section. Ask an admin or owner if you need access."
    >
      <Card>
        <p className="text-sm leading-relaxed text-muted">
          Permissions are managed under Workspace → Roles. Only higher-ranked roles can grant new access.
        </p>
      </Card>
    </Page>
  );
}

export function Field({
  label,
  children,
  error,
  hint,
  icon,
}: {
  label: string;
  children: ReactNode;
  error?: string;
  hint?: string;
  icon?: LucideIcon | false;
}) {
  const showError = Boolean(error?.trim());
  return (
    <div className="block space-y-1.5 text-sm">
      <FieldLabel label={label} icon={icon} />
      {children}
      {showError ? <span className="block text-xs text-rose-600">{error}</span> : null}
      {!showError && hint ? <span className="block text-xs text-slate-500">{hint}</span> : null}
    </div>
  );
}

export function FormSection({
  title,
  description,
  children,
  actions,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Card className="space-y-5 p-5 sm:p-6">
      {title || description ? (
        <div className="border-b border-line pb-4">
          {title ? <h2 className="font-display text-lg font-bold text-navy">{title}</h2> : null}
          {description ? <p className="mt-1 text-sm text-slate-600">{description}</p> : null}
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
      {actions ? <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">{actions}</div> : null}
    </Card>
  );
}

export const fieldClass =
  "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink outline-none transition focus:border-teal focus:ring-4 focus:ring-teal/15";

export const fieldErrorClass =
  "h-11 w-full rounded-xl border border-rose-400 bg-white px-3.5 text-sm text-ink outline-none transition focus:border-rose-400 focus:ring-4 focus:ring-rose-100";

export function inputClass(error?: string) {
  return error?.trim() ? fieldErrorClass : fieldClass;
}

/** Keep only numeric characters; optional single decimal for money-like fields. */
export function sanitizeNumericText(raw: string, allowDecimal = false) {
  if (!allowDecimal) return raw.replace(/\D/g, "");
  const cleaned = raw.replace(/[^\d.]/g, "");
  const [whole = "", ...rest] = cleaned.split(".");
  if (!rest.length) return whole;
  return `${whole}.${rest.join("").slice(0, 2)}`;
}

/** Text input that only accepts numbers (no browser spinner). */
export function NumberInput({
  value,
  onChange,
  className,
  id,
  name,
  required,
  disabled,
  placeholder,
  min,
  max,
  allowDecimal = false,
}: {
  value: number | string;
  onChange: (value: number) => void;
  className?: string;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  min?: number;
  max?: number;
  allowDecimal?: boolean;
}) {
  const toText = (next: number | string) => {
    if (next === "" || next == null) return "";
    const numeric = typeof next === "number" ? next : Number(next);
    return Number.isFinite(numeric) ? String(numeric) : "";
  };

  const [text, setText] = useState(() => toText(value));
  const lastEmitted = useRef(typeof value === "number" ? value : Number(value) || 0);

  useEffect(() => {
    const incoming = typeof value === "number" ? value : value === "" ? NaN : Number(value);
    if (Number.isFinite(incoming) && incoming === lastEmitted.current) return;
    if (Number.isFinite(incoming)) {
      lastEmitted.current = incoming;
      setText(String(incoming));
      return;
    }
    setText("");
  }, [value]);

  const emit = (next: number) => {
    lastEmitted.current = next;
    onChange(next);
  };

  return (
    <input
      id={id}
      name={name}
      type="text"
      inputMode={allowDecimal ? "decimal" : "numeric"}
      autoComplete="off"
      required={required}
      disabled={disabled}
      placeholder={placeholder}
      className={cn(className ?? fieldClass, "tabular-nums")}
      value={text}
      onChange={(event) => {
        const next = sanitizeNumericText(event.target.value, allowDecimal);
        setText(next);
        if (next === "" || next === ".") return;
        let parsed = Number(next);
        if (!Number.isFinite(parsed)) return;
        if (min != null && parsed < min) parsed = min;
        if (max != null && parsed > max) parsed = max;
        emit(parsed);
      }}
      onBlur={() => {
        if (text === "" || text === ".") {
          const fallback = min != null ? min : 0;
          setText(String(fallback));
          emit(fallback);
          return;
        }
        let parsed = Number(text);
        if (!Number.isFinite(parsed)) {
          const fallback = min != null ? min : 0;
          setText(String(fallback));
          emit(fallback);
          return;
        }
        if (min != null && parsed < min) parsed = min;
        if (max != null && parsed > max) parsed = max;
        setText(String(parsed));
        emit(parsed);
      }}
    />
  );
}

/** Custom Cashmind date picker. Defaults to demo today as max unless allowFuture is set. */
export function DateInput({
  value,
  onChange,
  className,
  id,
  name,
  required,
  disabled,
  minDate,
  maxDate,
  allowFuture = false,
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  minDate?: string;
  maxDate?: string;
  allowFuture?: boolean;
}) {
  return (
    <DatePicker
      id={id}
      name={name}
      required={required}
      disabled={disabled}
      className={className ?? inputClass()}
      value={value}
      onChange={onChange}
      minDate={minDate}
      maxDate={maxDate}
      allowFuture={allowFuture}
    />
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="relative block">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={cn(fieldClass, "bg-mist/40 pl-9 focus:bg-white")}
      />
    </label>
  );
}
