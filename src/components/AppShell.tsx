"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/actions";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
  {
    href: "/kas-masuk",
    label: "Kas Masuk",
    shortLabel: "Masuk",
    icon: ArrowDownCircle,
  },
  {
    href: "/kas-keluar",
    label: "Kas Keluar",
    shortLabel: "Keluar",
    icon: ArrowUpCircle,
  },
  {
    href: "/pekerjaan",
    label: "Pekerjaan & Tagihan",
    shortLabel: "Order",
    icon: ClipboardList,
  },
  {
    href: "/pelanggan",
    label: "Pelanggan & Jadwal",
    shortLabel: "Pelanggan",
    icon: Users,
  },
  {
    href: "/saldo-harian",
    label: "Saldo Harian",
    shortLabel: "Buku Kas",
    icon: BookOpen,
  },
  {
    href: "/pengaturan",
    label: "Pengaturan & Log",
    shortLabel: "Atur",
    icon: Settings,
  },
];

const MOBILE_BOTTOM_TABS = NAV_ITEMS.slice(0, 4);

export function AppShell({
  children,
  businessName,
  userEmail,
  title,
  subtitle,
  isPreviewMode = false,
}: {
  children: React.ReactNode;
  businessName: string;
  userEmail: string;
  title: string;
  subtitle?: string;
  isPreviewMode?: boolean;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-slate-900 text-slate-100">
      <div>
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-teal-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-white">
                {businessName}
              </p>
              <p className="text-[11px] text-slate-400">Portal Owner</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800 p-4">
        <p className="truncate text-xs text-slate-400" title={userEmail}>
          {userEmail}
        </p>
        <form action={logoutAction} className="mt-3">
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-slate-50 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 max-w-[80vw] shrink-0 shadow-2xl">
            {sidebarContent}
          </div>
          <button
            type="button"
            aria-label="Tutup menu"
            className="flex-1 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-6">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
                aria-label="Buka menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold text-slate-900 sm:text-xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="hidden truncate text-xs text-slate-500 sm:block sm:text-sm">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <Link
                href="/kas-masuk"
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 sm:px-3.5"
              >
                <ArrowDownCircle className="h-3.5 w-3.5" />
                <span>Masuk</span>
              </Link>
              <Link
                href="/kas-keluar"
                className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-700 sm:px-3.5"
              >
                <ArrowUpCircle className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </Link>
            </div>
          </div>
        </header>

        {isPreviewMode && (
          <div className="border-b border-amber-200 bg-amber-50">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-amber-900 sm:px-6">
              <span>
                <strong>Mode Testing Preprod</strong> — Data contoh sementara
                (belum terhubung ke database Supabase).
              </span>
              <Link href="/setup" className="font-semibold underline">
                Panduan Hubungkan Supabase →
              </Link>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 sm:px-6 sm:py-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {MOBILE_BOTTOM_TABS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${
                  active ? "text-teal-700" : "text-slate-500"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-slate-500"
          >
            <Menu className="h-4 w-4" />
            <span>Lainnya</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
