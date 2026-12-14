"use client";

import { Field, PageLoadingSkeleton, Pagination, SkeletonBlock, StatusBadge, fieldClass, inputClass } from "@/components/app/ui";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { createSupportTicket, replySupportTicket } from "@/lib/actions";
import { formatWhen } from "@/lib/format";
import { useListQuery } from "@/lib/use-list-query";
import { usePageReady } from "@/lib/use-page-ready";
import { useWorkspace } from "@/lib/use-workspace";
import { cn } from "@/lib/utils";
import { validateRequiredMessage } from "@/lib/validation";
import { CheckCircle2, Inbox, MessageSquare, Plus, Search, Send, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

type TicketFilter = "all" | "open" | "pending" | "closed";

const priorityAccent: Record<string, string> = {
  high: "bg-rose-500",
  medium: "bg-amber-500",
  low: "bg-sky-500",
};

const priorityOptions = [
  { value: "Low", label: "Low" },
  { value: "Medium", label: "Medium" },
  { value: "High", label: "High" },
];

export function SupportTicketsPage() {
  const { state, orgId, org } = useWorkspace();
  const orgTickets = useMemo(
    () => (orgId ? state.tickets.filter((item) => item.organizationId === orgId) : []),
    [state.tickets, orgId],
  );

  const [selected, setSelected] = useState<string>("");
  const [loadingThreadId, setLoadingThreadId] = useState<string | null>(null);
  const loadedThreadsRef = useRef<Set<string>>(new Set());
  const loadTimerRef = useRef<number | null>(null);
  const [body, setBody] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [message, setMessage] = useState("");
  const [formErrors, setFormErrors] = useState<{ subject?: string; message?: string }>({});
  const threadRef = useRef<HTMLDivElement>(null);
  const ready = usePageReady(2000, "workspace-support-tickets");

  const list = useListQuery({
    rows: orgTickets,
    searchKeys: ["subject", "requester"],
    initialFilters: { status: "all" },
  });
  const filter = (list.filterValues.status ?? "all") as TicketFilter;

  const counts = {
    all: orgTickets.length,
    open: orgTickets.filter((item) => item.status === "open").length,
    pending: orgTickets.filter((item) => item.status === "pending").length,
    closed: orgTickets.filter((item) => item.status === "closed").length,
  };

  const ticket = selected ? orgTickets.find((item) => item.id === selected) : undefined;

  useEffect(() => {
    return () => {
      if (loadTimerRef.current) window.clearTimeout(loadTimerRef.current);
    };
  }, []);

  function openTicket(id: string) {
    setSelected(id);
    if (loadTimerRef.current) {
      window.clearTimeout(loadTimerRef.current);
      loadTimerRef.current = null;
    }
    if (loadedThreadsRef.current.has(id)) {
      setLoadingThreadId(null);
      return;
    }
    setLoadingThreadId(id);
    const delay = Math.floor(450 + Math.random() * 350);
    loadTimerRef.current = window.setTimeout(() => {
      loadedThreadsRef.current.add(id);
      setLoadingThreadId(null);
      loadTimerRef.current = null;
    }, delay);
  }

  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight });
  }, [ticket?.id, ticket?.messages.length, loadingThreadId]);

  function openNewTicket() {
    setFormErrors({});
    setComposerOpen(true);
  }

  function closeNewTicket() {
    setComposerOpen(false);
    setFormErrors({});
  }

  function submitNewTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: { subject?: string; message?: string } = {};
    if (!subject.trim()) nextErrors.subject = "Enter a short subject for your request.";
    if (!message.trim()) nextErrors.message = "Describe what you need help with.";
    if (nextErrors.subject || nextErrors.message) {
      setFormErrors(nextErrors);
      return;
    }
    const createdId = createSupportTicket({ subject, priority, message });
    if (createdId) {
      setSelected(createdId);
      list.setFilter("status", "all");
      list.setQuery("");
    }
    setSubject("");
    setPriority("Medium");
    setMessage("");
    setFormErrors({});
    setComposerOpen(false);
  }

  function sendReply() {
    if (!ticket || ticket.status === "closed") return;
    const nextErrors = validateRequiredMessage(body, "Reply");
    if (nextErrors.body) {
      setReplyError(nextErrors.body);
      return;
    }
    replySupportTicket(ticket.id, body);
    setBody("");
    setReplyError(null);
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      sendReply();
    }
  }

  if (!ready) {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <PageLoadingSkeleton title="Support tickets" variant="inbox" />
      </div>
    );
  }

  const filters: { id: TicketFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "open", label: "Open" },
    { id: "pending", label: "Pending" },
    { id: "closed", label: "Closed" },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-canvas">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-line bg-white px-4 py-4 sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal">Workspace</p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal/20 bg-teal/5 px-2 py-0.5 text-[10px] font-semibold text-teal">
              <span className="h-1.5 w-1.5 rounded-full bg-teal" />
              Support desk · Avg reply &lt; 2h
            </span>
          </div>
          <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-navy">Support tickets</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-line bg-mist/60 p-1">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => list.setFilter("status", item.id)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition",
                  filter === item.id
                    ? "bg-navy text-white shadow-sm"
                    : "text-slate-600 hover:text-navy",
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[10px] tabular-nums",
                    filter === item.id ? "bg-white/15 text-white" : "bg-white text-slate-500",
                  )}
                >
                  {counts[item.id]}
                </span>
              </button>
            ))}
          </div>
          <Button onClick={openNewTicket} className="h-10 px-4">
            <Plus className="h-4 w-4" />
            New ticket
          </Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(220px,38%)_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-none">
        <aside className="flex min-h-0 flex-col border-b border-line bg-white lg:border-b-0 lg:border-r">
          <div className="shrink-0 border-b border-line p-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={list.query}
                onChange={(event) => list.setQuery(event.target.value)}
                placeholder="Search subject or requester"
                className="h-10 w-full rounded-lg border border-line bg-mist/50 pl-9 pr-3 text-sm outline-none transition focus:border-teal focus:bg-white focus:ring-4 focus:ring-teal/15"
              />
            </label>
          </div>

          <div className="modern-scroll min-h-0 flex-1 overflow-y-auto">
            {list.filtered.length === 0 ? (
              <div className="grid h-full place-items-center px-6 py-12 text-center">
                <div>
                  <Inbox className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-navy">
                    {orgTickets.length === 0 ? "No support tickets yet" : "No tickets match"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {orgTickets.length === 0
                      ? "Open a ticket to reach the FinePilot support team."
                      : "Try another filter or clear the search."}
                  </p>
                  {orgTickets.length === 0 ? (
                    <Button onClick={openNewTicket} className="mt-4 h-9 px-3.5">
                      <Plus className="h-4 w-4" />
                      New ticket
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-line/80">
                {list.visible.map((item) => {
                  const active = ticket?.id === item.id;
                  const lastMsg = item.messages[item.messages.length - 1];
                  const initials = item.requester
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() ?? "")
                    .join("");
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => openTicket(item.id)}
                        className={cn(
                          "relative flex w-full gap-3 px-4 py-3.5 text-left transition",
                          active ? "bg-teal/5" : "hover:bg-mist/50",
                        )}
                      >
                        <div className="relative mt-0.5 shrink-0">
                          <span
                            className={cn(
                              "grid h-9 w-9 place-items-center rounded-xl text-xs font-bold",
                              active
                                ? "bg-navy text-white shadow-sm"
                                : "bg-mist text-navy ring-1 ring-line",
                            )}
                          >
                            {initials || "FP"}
                          </span>
                          <span
                            className={cn(
                              "absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white",
                              priorityAccent[item.priority.toLowerCase()] ?? "bg-slate-300",
                            )}
                            title={`${item.priority} priority`}
                          />
                        </div>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span className={cn("line-clamp-1 text-sm text-navy", active ? "font-bold" : "font-semibold")}>
                              {item.subject}
                            </span>
                            <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                              {formatWhen(item.createdAt)}
                            </span>
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-slate-500">
                            {lastMsg ? lastMsg.body : item.requester}
                          </span>
                          <span className="mt-2 flex flex-wrap items-center gap-1.5">
                            <StatusBadge value={item.status} />
                            <StatusBadge value={item.priority} />
                            <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
                              <MessageSquare className="h-3 w-3" aria-hidden />
                              {item.messages.length}
                            </span>
                          </span>
                        </span>
                        {active ? <span className="absolute inset-y-0 left-0 w-1 bg-teal" /> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {list.filtered.length > 0 ? (
            <div className="shrink-0 border-t border-line bg-white">
              <Pagination
                page={list.page}
                pageCount={list.pageCount}
                total={list.total}
                pageSize={list.pageSize}
                onPageChange={list.setPage}
                onPageSizeChange={list.setPageSize}
              />
            </div>
          ) : null}
        </aside>

        <section className="flex min-h-0 flex-col bg-white">
          {ticket ? (
            <>
              <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-line bg-[linear-gradient(180deg,#f8fbfc_0%,#ffffff_100%)] px-4 py-4 sm:px-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-navy sm:text-xl">{ticket.subject}</h2>
                    <StatusBadge value={ticket.status} />
                    <StatusBadge value={ticket.priority} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Opened by <span className="font-semibold text-navy">{ticket.requester}</span> ·{" "}
                    {formatWhen(ticket.createdAt)} · {ticket.messages.length}{" "}
                    {ticket.messages.length === 1 ? "message" : "messages"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected("")}
                  aria-label="Close conversation"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-slate-500 transition hover:bg-mist hover:text-navy"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div
                ref={threadRef}
                className="modern-scroll min-h-0 flex-1 space-y-4 overflow-y-auto bg-[linear-gradient(180deg,#f7fafc_0%,#ffffff_48%)] px-4 py-5 sm:px-6"
              >
                {loadingThreadId === ticket.id ? (
                  <div className="space-y-4" aria-busy="true" aria-label="Loading conversation">
                    <div className="flex justify-end">
                      <div className="w-72 space-y-2 rounded-2xl rounded-br-md border border-line bg-white p-4">
                        <div className="flex items-center justify-between gap-4">
                          <SkeletonBlock className="h-3 w-24" />
                          <SkeletonBlock className="h-3 w-16" />
                        </div>
                        <SkeletonBlock className="h-4 w-full" />
                        <SkeletonBlock className="h-4 w-4/5" />
                      </div>
                    </div>
                    <div className="flex justify-start">
                      <div className="w-80 space-y-2 rounded-2xl rounded-bl-md border border-line bg-white p-4">
                        <div className="flex items-center justify-between gap-4">
                          <SkeletonBlock className="h-3 w-28" />
                          <SkeletonBlock className="h-3 w-16" />
                        </div>
                        <SkeletonBlock className="h-4 w-full" />
                        <SkeletonBlock className="h-4 w-3/4" />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <div className="w-60 space-y-2 rounded-2xl rounded-br-md border border-line bg-white p-4">
                        <div className="flex items-center justify-between gap-4">
                          <SkeletonBlock className="h-3 w-20" />
                          <SkeletonBlock className="h-3 w-14" />
                        </div>
                        <SkeletonBlock className="h-4 w-11/12" />
                      </div>
                    </div>
                  </div>
                ) : (
                  ticket.messages.map((item) => (
                    <article
                      key={item.id}
                      className={cn("flex", item.staff ? "justify-start" : "justify-end")}
                    >
                      <div
                        className={cn(
                          "max-w-[min(100%,36rem)] rounded-2xl px-4 py-3 shadow-[0_10px_30px_-24px_rgba(18,52,86,0.55)]",
                          item.staff
                            ? "rounded-bl-md border border-line bg-white text-ink"
                            : "rounded-br-md bg-navy text-white",
                        )}
                      >
                        <div
                          className={cn(
                            "mb-1.5 flex items-center justify-between gap-4 text-[11px]",
                            item.staff ? "text-slate-500" : "text-white/65",
                          )}
                        >
                          <span className="flex items-center gap-1.5 font-semibold">
                            {item.author}
                            {item.staff ? (
                              <span className="rounded bg-teal/10 px-1.5 py-0.5 text-[10px] font-semibold text-teal">
                                Support
                              </span>
                            ) : null}
                          </span>
                          <span className="tabular-nums">{formatWhen(item.at)}</span>
                        </div>
                        <p className="text-sm leading-relaxed">{item.body}</p>
                      </div>
                    </article>
                  ))
                )}
              </div>

              <div className="shrink-0 border-t border-line bg-white px-4 py-4 sm:px-6">
                {ticket.status === "closed" ? (
                  <div className="flex items-center gap-2 rounded-xl border border-line bg-mist/60 px-4 py-3 text-sm text-slate-600">
                    <CheckCircle2 className="h-4 w-4 text-slate-400" />
                    This ticket is closed. Open a new ticket if you need further help.
                  </div>
                ) : (
                  <>
                    <textarea
                      className={cn(
                        replyError ? inputClass(replyError) : fieldClass,
                        "min-h-[96px] resize-none py-3",
                      )}
                      value={body}
                      onChange={(event) => {
                        setBody(event.target.value);
                        if (replyError) setReplyError(null);
                      }}
                      onKeyDown={onComposerKeyDown}
                      placeholder="Write a follow-up message… Ctrl/⌘ + Enter to send"
                      aria-invalid={Boolean(replyError)}
                    />
                    {replyError ? <p className="mt-1.5 text-xs text-rose-600">{replyError}</p> : null}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-500">Replies go directly to FinePilot platform support.</p>
                      <Button onClick={sendReply} className="h-10 px-4">
                        <Send className="h-4 w-4" />
                        Send reply
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="grid flex-1 place-items-center bg-[radial-gradient(circle_at_top,#f2f9fa_0%,#ffffff_58%)] px-6 py-12 text-center">
              <div className="max-w-md space-y-5">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-teal shadow-sm ring-1 ring-line">
                  <Sparkles className="h-6 w-6" aria-hidden />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-navy">Select a conversation</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Choose any ticket from the inbox on the left to inspect the thread and reply, or start a new support request.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-line bg-white px-3 py-2.5 shadow-xs">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Open</p>
                    <p className="mt-1 font-display text-lg font-bold text-navy tabular-nums">{counts.open}</p>
                  </div>
                  <div className="rounded-xl border border-line bg-white px-3 py-2.5 shadow-xs">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Pending</p>
                    <p className="mt-1 font-display text-lg font-bold text-amber-700 tabular-nums">{counts.pending}</p>
                  </div>
                  <div className="rounded-xl border border-line bg-white px-3 py-2.5 shadow-xs">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Closed</p>
                    <p className="mt-1 font-display text-lg font-bold text-teal tabular-nums">{counts.closed}</p>
                  </div>
                </div>
                <div>
                  <Button onClick={openNewTicket} className="h-10 px-5">
                    <Plus className="h-4 w-4" />
                    New support ticket
                  </Button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {composerOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-ticket-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-line bg-white shadow-[var(--shadow-panel)]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 id="new-ticket-title" className="font-display text-lg font-bold text-navy">
                  New support ticket
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sent to platform support for {org?.name ?? "your workspace"}.
                </p>
              </div>
              <button
                type="button"
                onClick={closeNewTicket}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-mist hover:text-navy"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={submitNewTicket} className="space-y-4 p-5">
              <Field label="Subject" error={formErrors.subject}>
                <input
                  value={subject}
                  onChange={(event) => {
                    setSubject(event.target.value);
                    if (formErrors.subject) setFormErrors((prev) => ({ ...prev, subject: undefined }));
                  }}
                  placeholder="e.g. Bank feed sync issue or invoice PDF question"
                  className={inputClass(formErrors.subject)}
                  autoFocus
                />
              </Field>
              <Field label="Priority">
                <Select
                  value={priority}
                  onChange={setPriority}
                  options={priorityOptions}
                />
              </Field>
              <Field label="Details" error={formErrors.message}>
                <textarea
                  value={message}
                  onChange={(event) => {
                    setMessage(event.target.value);
                    if (formErrors.message) setFormErrors((prev) => ({ ...prev, message: undefined }));
                  }}
                  placeholder="Include any invoice numbers, dates, or steps to reproduce…"
                  className={cn(inputClass(formErrors.message), "min-h-[120px] resize-none py-3")}
                />
              </Field>
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={closeNewTicket}>
                  Cancel
                </Button>
                <Button type="submit">
                  <Send className="h-4 w-4" />
                  Submit ticket
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
