"use client";

import { BackLink, DataTable, ListToolbar, Page, PageLoadingSkeleton } from "@/components/app/ui";
import { Button } from "@/components/ui/Button";
import { downloadText, formatDate, formatWhen, inr, toCsv } from "@/lib/format";
import { filterOptionsFromValues, useListQuery } from "@/lib/use-list-query";
import { usePageReady } from "@/lib/use-page-ready";
import { useWorkspace } from "@/lib/use-workspace";
import { useParams } from "next/navigation";

export function ReportsPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  const list = useListQuery({
    rows: ws.reports,
    searchKeys: ["name", "type"],
    initialFilters: { type: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Financial reports" variant="table" />;
  if (!ws.org) return null;
  return (
    <Page eyebrow="Reports" title="Financial reports" description="Saved snapshots from the report generator and exported packs for this workspace.">
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search report name or type"
        resultCount={list.total}
        filters={[
          {
            id: "type",
            label: "Type",
            asSelect: true,
            options: filterOptionsFromValues(ws.reports.map((report) => report.type)),
          },
        ]}
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[{ header: "Report" }, { header: "Type" }, { header: "Created" }]}
        rows={list.visible.map((report) => [
          <span key={report.id} className="font-semibold text-navy">{report.name}</span>,
          report.type,
          formatDate(report.createdAt),
        ])}
        rowHrefs={list.visible.map((report) => `/app/reports/${report.id}`)}
        empty="No reports yet."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </Page>
  );
}

export function ReportViewerPage() {
  const ws = useWorkspace();
  const params = useParams<{ id: string }>();
  const report = ws.reports.find((item) => item.id === params.id);
  const ready = usePageReady(2000, `${params.id}-${ws.orgId}`);
  if (!ready) return <PageLoadingSkeleton title={report?.type ?? "Report"} variant="detail" />;
  if (!ws.org) return null;
  if (!report) {
    return (
      <Page title="Report not found">
        <BackLink href="/app/reports">All reports</BackLink>
      </Page>
    );
  }

  const created = formatDate(report.createdAt);
  const promptMatch = report.summary.match(/Prompt:\s*(.+)$/i);
  const prompt = promptMatch?.[1]?.trim();
  const summaryBody = prompt
    ? report.summary.replace(/\s*Prompt:\s*.+$/i, "").trim()
    : report.summary;

  return (
    <Page
      title={report.type}
      description={summaryBody}
      breadcrumbs={[
        { label: "Home", href: "/app" },
        { label: "Reports" },
        { label: "Financial reports", href: "/app/reports" },
      ]}
      actions={
        <>
          <BackLink href="/app/reports">All reports</BackLink>
          <Button
            variant="outline"
            onClick={() =>
              downloadText(
                `${report.name}.csv`,
                toCsv([["Line", "Amount"], ...report.rows.map((row) => [row.label, String(row.amount)])]),
                "text/csv",
              )
            }
          >
            Export CSV
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span className="rounded-full border border-line bg-white px-2.5 py-1 font-medium text-navy">
          {created}
        </span>
        {prompt ? (
          <span className="rounded-full border border-line bg-mist/70 px-2.5 py-1">
            Prompt · {prompt}
          </span>
        ) : null}
        <span className="rounded-full border border-line bg-mist/70 px-2.5 py-1">
          {report.rows.length} lines
        </span>
      </div>

      <DataTable
        columns={[{ header: "Description" }, { header: "Amount", className: "text-right" }]}
        rows={report.rows.map((row) => [
          row.label,
          <span key={`${row.label}-amt`} className="block text-right font-semibold tabular-nums">
            {inr(row.amount)}
          </span>,
        ])}
        empty="No lines in this report."
        pageSize={Math.max(report.rows.length, 10)}
        showPageSize={false}
      />
    </Page>
  );
}

export function AuditPage() {
  const ws = useWorkspace();
  const ready = usePageReady(2000, ws.orgId);
  const scopeOptions = filterOptionsFromValues(ws.auditLogs.map((log) => log.scope));
  const list = useListQuery({
    rows: ws.auditLogs,
    searchKeys: ["actor", "action", "detail"],
    initialFilters: { scope: "all" },
  });
  if (!ready) return <PageLoadingSkeleton title="Audit log" variant="table" />;
  if (!ws.org) return null;
  return (
    <Page eyebrow="Reports" title="Audit log" description="A chronological record of who changed what in this workspace.">
      <ListToolbar
        query={list.query}
        onQueryChange={list.setQuery}
        placeholder="Search actor, action, or detail"
        resultCount={list.total}
        filters={
          scopeOptions.length > 1
            ? [
                {
                  id: "scope",
                  label: "Scope",
                  options: scopeOptions,
                },
              ]
            : []
        }
        filterValues={list.filterValues}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={[{ header: "When" }, { header: "Actor" }, { header: "Action" }, { header: "Detail" }]}
        rows={list.visible.map((log) => [
          formatWhen(log.createdAt),
          log.actor,
          log.action,
          log.detail,
        ])}
        empty="No activity yet."
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </Page>
  );
}
