"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, CarFront, ClipboardList, LayoutDashboard, LogOut, MessageSquare, PlusCircle, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { gql } from "@/lib/graphql-client";
import type { User } from "@/types/app";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/rides", label: "Search", icon: Search },
  { href: "/create-ride", label: "Create", icon: PlusCircle },
  { href: "/my-rides", label: "My Rides", icon: CarFront },
  { href: "/bookings", label: "Requests", icon: ClipboardList },
  { href: "/reviews", label: "Reviews", icon: MessageSquare },
  { href: "/admin", label: "Admin", icon: BarChart3 }
];

const ME = `query Me { me { id name email role isBlocked driverRating reviewCount phone } }`;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    gql<{ me: User | null }>(ME).then((data) => setUser(data.me)).catch(() => setUser(null));
  }, []);

  async function logout() {
    await fetch("/api/auth/session", { method: "DELETE" });
    router.push("/login");
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="border-b border-slate-200 bg-white/90 backdrop-blur lg:min-h-screen lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between px-5 lg:h-20">
          <Link href="/dashboard" className="text-lg font-black tracking-normal text-ink">
            CampusRide
          </Link>
          <button className="focus-ring rounded-md p-2 text-slate-600 lg:hidden" onClick={logout} title="Logout">
            <LogOut size={20} />
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:grid lg:gap-2 lg:overflow-visible lg:px-4">
          {nav
            .filter((item) => item.href !== "/admin" || user?.role === "ADMIN")
            .map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`focus-ring flex min-w-fit items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold transition ${
                    active ? "bg-campus text-white" : "text-slate-600 hover:bg-slate-100 hover:text-ink"
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
        </nav>
        <div className="hidden px-5 py-6 lg:block">
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="truncate text-sm font-semibold text-ink">{user?.name ?? "Loading"}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
            <button className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-coral" onClick={logout}>
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </aside>
      <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}

export function PageTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h1 className="text-2xl font-black text-ink sm:text-3xl">{title}</h1>
      {action}
    </header>
  );
}
