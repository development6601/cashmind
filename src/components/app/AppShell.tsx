"use client";

import { Logo } from "@/components/brand/Logo";
import { Locked, RoutePageSkeleton, SkeletonBlock } from "@/components/app/ui";
import { useDemoState } from "@/lib/demo-store";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/actions";
import { logout } from "@/lib/auth";
import { formatWhen } from "@/lib/format";
import { activeHref, permissionForPath, platformNav, workspaceNav, type NavSection } from "@/lib/nav";
import { can } from "@/lib/permissions";
import { clearSession, useSession } from "@/lib/session";
import { toastSuccess } from "@/lib/toast-store";
import { cn } from "@/lib/utils";
import {
  Activity,
  AlarmClock,
  ArrowLeftRight,
  ArrowRight,
  Bell,
  Building2,
  CheckCheck,
  CreditCard,
  FileBarChart,
  History,
  Landmark,
  Layers,
  LayoutDashboard,
  LineChart,
  Link2,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  PieChart,
  Receipt,
  Repeat,
  ScrollText,
  Search,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  UserCircle,
  UserPlus,
  Users,
  Wallet,
  Bot,
  HeartPulse,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

const icons: Record<string, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  health: HeartPulse,
  accounts: Landmark,
  transactions: ArrowLeftRight,
  cash: LineChart,
  expenses: Receipt,
  budgets: PieChart,
  revenue: TrendingUp,
  clients: Users,
  invoices: FileBarChart,
  links: Link2,
  collections: Wallet,
  recurring: Repeat,
  payments: History,
  overdue: AlarmClock,
  mail: Mail,
  spark: Sparkles,
  bot: Bot,
  activity: Activity,
  forecast: LineChart,
  risk: ShieldAlert,
  report: FileBarChart,
  audit: ScrollText,
  layers: Layers,
  team: UserPlus,
  shield: Shield,
  bell: Bell,
  sliders: SlidersHorizontal,
  building: Building2,
  user: UserCircle,
  card: CreditCard,
  megaphone: Megaphone,
};

function ShellSkeleton() {
  return (
    <div className="app-canvas min-h-screen lg:grid lg:grid-cols-[272px_1fr]">
      <aside className="app-sidebar hidden lg:block" aria-hidden />
      <div className="min-w-0">
        <div className="app-header flex h-14 items-center gap-3 border-b border-line px-4">
          <SkeletonBlock className="h-10 flex-1 rounded-xl" />
          <SkeletonBlock className="h-8 w-8 rounded-full" />
        </div>
        <div className="mx-auto max-w-7xl space-y-4 px-4 py-7 sm:px-6 lg:px-8">
          <SkeletonBlock className="h-8 w-56" />
          <SkeletonBlock className="h-4 w-80 max-w-full" />
          <div className="grid gap-3 sm:grid-cols-3">
            <SkeletonBlock className="h-28 rounded-2xl" />
            <SkeletonBlock className="h-28 rounded-2xl" />
            <SkeletonBlock className="h-28 rounded-2xl" />
          </div>
          <SkeletonBlock className="h-56 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

function Shell({
  children,
  sections,
  variant,
}: {
  children: ReactNode;
  sections: NavSection[];
  variant: "workspace" | "platform";
}) {
  const session = useSession();
  const state = useDemoState();
  const pathname = usePathname();
  const router = useRouter();
  const signingOut = useRef(false);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  const user = session ? state.users.find((item) => item.id === session.id) : undefined;
  const organization = session
    ? state.organizations.find((item) => item.id === session.organizationId)
    : undefined;

  useEffect(() => {
    if (!mounted) return;
    if (!session) {
      // Intentional sign-out goes to landing; bare visits still hit login.
      if (signingOut.current) return;
      router.replace(variant === "platform" ? "/admin/login" : "/login");
      return;
    }
    if (!user) {
      clearSession();
      router.replace(variant === "platform" ? "/admin/login" : "/login");
      return;
    }
    if (variant === "workspace" && session.role === "Super Admin") {
      router.replace("/admin");
      return;
    }
    if (variant === "platform" && session.role !== "Super Admin") {
      router.replace("/app");
      return;
    }
    if (variant === "workspace" && organization?.status === "suspended") {
      clearSession();
      router.replace("/login");
      return;
    }
    if (variant === "workspace" && user.emailVerified === false) {
      router.replace("/verify-email");
      return;
    }
    if (variant === "workspace" && user.needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [mounted, session, user, organization, router, variant]);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
    setNotificationsOpen(false);
    setQuery("");
  }, [pathname]);

  useEffect(() => {
    if (!notificationsOpen && !menu) return;
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (notificationsOpen && notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (menu && menuRef.current && !menuRef.current.contains(target)) {
        setMenu(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
        setMenu(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notificationsOpen, menu]);

  const visible = useMemo(() => {
    if (!session) return [];
    return sections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) =>
          can(session.role, item.permission, state, session.organizationId),
        ),
      }))
      .filter((section) => section.items.length);
  }, [sections, session, state]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return visible.flatMap((section) => section.items).filter((item) => item.label.toLowerCase().includes(q));
  }, [query, visible]);

  const pending =
    !mounted ||
    !session ||
    !user ||
    (variant === "workspace" &&
      (session.role === "Super Admin" ||
        organization?.status === "suspended" ||
        user.emailVerified === false ||
        user.needsOnboarding)) ||
    (variant === "platform" && session.role !== "Super Admin");

  if (pending || !session || !user) {
    return (
      <>
        <ShellSkeleton />
        <div hidden>
          <Suspense fallback={null}>{children}</Suspense>
        </div>
      </>
    );
  }

  const current = activeHref(pathname, sections);
  const required = permissionForPath(pathname, sections);
  const allowed = !required || can(session.role, required, state, session.organizationId);
  const unreadNotifications = state.notifications
    .filter(
      (item) => item.userId === session.id && item.organizationId === session.organizationId && !item.read,
    )
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const unread = unreadNotifications.length;

  const nav = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-white/10 px-5 py-5">
        <Logo light href={variant === "platform" ? "/admin" : "/app"} />
        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
            {variant === "platform" ? "Console" : "Workspace"}
          </p>
          <p className="mt-1 truncate text-sm font-medium text-teal-soft">
            {variant === "platform" ? "Platform operations" : session.organizationName}
          </p>
        </div>
      </div>
      <nav className="modern-scroll min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-3 py-4">
        {visible.map((section) => (
          <div key={section.title}>
            <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
              {section.title}
            </p>
            <div className="mt-1.5 space-y-0.5">
              {section.items.map((item) => {
                const Icon = icons[item.icon] ?? LayoutDashboard;
                const active = item.href === current;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "app-nav-item flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-white/75 transition hover:bg-white/10 hover:text-white",
                      active && "text-white",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-90" aria-hidden />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="app-canvas flex h-svh flex-col overflow-hidden text-ink lg:grid lg:grid-cols-[272px_1fr]">
      <aside className="app-sidebar hidden h-svh text-white lg:block lg:overflow-hidden">
        {nav}
      </aside>
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-navy/55" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="app-sidebar relative h-full w-[272px] overflow-hidden text-white">{nav}</aside>
        </div>
      ) : null}

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="app-header z-30 flex shrink-0 items-center gap-3 border-b border-line px-4 py-3">
          <button className="rounded-lg p-2 text-navy hover:bg-mist lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search navigation…"
              className="h-10 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal focus:ring-4 focus:ring-teal/12"
            />
            {matches.length ? (
              <div className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-line bg-white shadow-[var(--shadow-panel)]">
                {matches.map((item) => (
                  <Link key={item.href} href={item.href} className="block px-3.5 py-2.5 text-sm hover:bg-mist">
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
          {variant === "workspace" ? (
            <div ref={notificationsRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((value) => !value);
                  setMenu(false);
                }}
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                aria-haspopup="dialog"
                className={cn(
                  "relative rounded-xl p-2 text-navy transition hover:bg-mist",
                  notificationsOpen && "bg-mist",
                )}
              >
                <Bell className="h-5 w-5" />
                {unread ? (
                  <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-teal px-1 text-[10px] font-bold text-white tabular-nums">
                    {unread}
                  </span>
                ) : null}
              </button>
              {notificationsOpen ? (
                <div
                  role="dialog"
                  aria-label="New notifications"
                  className={cn(
                    "z-30 overflow-hidden rounded-2xl border border-line bg-white shadow-[var(--shadow-panel)]",
                    // Narrow viewports: pin to the screen so parent overflow/clipping can't cut the left edge.
                    "fixed inset-x-3 top-[4.25rem] w-auto",
                    // Larger screens: anchor under the bell.
                    "sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[340px] sm:max-w-[calc(100vw-2rem)]",
                  )}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-3 sm:px-4">
                    <div className="flex min-w-0 items-center gap-2">
                      <p className="truncate text-sm font-semibold text-navy">Notifications</p>
                      {unread ? (
                        <span className="shrink-0 rounded-full bg-teal/12 px-2 py-0.5 text-[11px] font-semibold text-teal tabular-nums">
                          {unread} new
                        </span>
                      ) : null}
                    </div>
                    {unread ? (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead()}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-teal transition hover:bg-teal/10"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    ) : null}
                  </div>
                  <div className="modern-scroll max-h-80 overflow-y-auto divide-y divide-line/80">
                    {unreadNotifications.length ? (
                      unreadNotifications.map((item) => {
                        const dotTone =
                          item.tone === "bad" || item.tone === "danger"
                            ? "bg-rose-500"
                            : item.tone === "warn" || item.tone === "warning"
                              ? "bg-amber-500"
                              : "bg-teal";
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(item.id);
                              setNotificationsOpen(false);
                              if (item.href) router.push(item.href);
                            }}
                            className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-mist/70"
                          >
                            <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", dotTone)} aria-hidden />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-navy">{item.title}</span>
                              <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-slate-600">
                                {item.body}
                              </span>
                              <span className="mt-1 block text-[11px] text-slate-400">
                                {formatWhen(item.createdAt)}
                              </span>
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div className="px-4 py-8 text-center">
                        <p className="text-sm font-semibold text-navy">All caught up</p>
                        <p className="mt-1 text-xs text-muted">No new notifications right now.</p>
                      </div>
                    )}
                  </div>
                  <div className="border-t border-line bg-mist/40 p-2">
                    <Link
                      href="/app/notifications"
                      onClick={() => setNotificationsOpen(false)}
                      className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-navy transition hover:bg-white hover:text-teal"
                    >
                      See all notifications
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
          <div ref={menuRef} className="relative">
            <button
              onClick={() => {
                setMenu((value) => !value);
                setNotificationsOpen(false);
              }}
              className="flex items-center gap-2.5 rounded-xl border border-transparent px-2 py-1.5 transition hover:border-line hover:bg-white"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-navy to-navy-soft text-xs font-bold text-white shadow-sm">
                {session.avatarInitials}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-sm font-semibold text-navy">{session.name}</span>
                <span className="block text-xs text-muted">{session.role}</span>
              </span>
            </button>
            {menu ? (
              <div className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-[var(--shadow-panel)]">
                <div className="border-b border-line px-3 py-2.5">
                  <p className="text-sm font-semibold text-navy">{session.name}</p>
                  <p className="text-xs text-muted">{session.email}</p>
                </div>
                {variant === "workspace" ? (
                  <Link
                    href="/app/profile"
                    onClick={() => setMenu(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-navy hover:bg-mist"
                  >
                    <UserCircle className="h-4 w-4 text-slate-500" />
                    Profile & security
                  </Link>
                ) : null}
                <button
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50"
                  onClick={() => {
                    signingOut.current = true;
                    logout();
                    toastSuccess("Signed out", "You have been logged out successfully.");
                    router.replace("/");
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        </header>
        {allowed ? (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]">
            <Suspense fallback={<RoutePageSkeleton />}>{children}</Suspense>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]">
            <Locked />
          </div>
        )}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Shell sections={workspaceNav} variant="workspace">
        {children}
      </Shell>
    </Suspense>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Shell sections={platformNav} variant="platform">
        {children}
      </Shell>
    </Suspense>
  );
}
