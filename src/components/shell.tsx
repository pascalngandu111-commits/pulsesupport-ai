import Link from "next/link";
import { Activity, ArrowUpRight, CircleHelp, LayoutDashboard, ShieldCheck } from "lucide-react";
import type { DataMode } from "@/lib/types";

export function Header({ mode, admin = false }: { mode: DataMode | null; admin?: boolean }) {
  return (
    <header className="site-header">
      <div className="frame header-inner">
        <Link href="/" className="brand" aria-label="PulseSupport AI home">
          <span className="brand-mark"><Activity size={22} strokeWidth={2.5} /></span>
          <span>PulseSupport <span className="brand-ai">AI</span></span>
        </Link>
        <nav className="header-actions" aria-label="Main navigation">
          <span className={`connection ${mode ?? "offline"}`} title={
            mode === "supabase" ? "Connected to the Supabase database" :
              mode === "demo" ? "Using local demo storage" : "Could not reach the database"
          }>
            <span />{mode === "supabase" ? "Database connected" : mode === "demo" ? "Demo mode" : "Database unavailable"}
          </span>
          <Link href={admin ? "/" : "/admin"} className="button button-secondary nav-link">
            {admin ? <CircleHelp size={16} /> : <LayoutDashboard size={16} />}
            <span>{admin ? "Support Portal" : "Admin Dashboard"}</span>
            <ArrowUpRight size={14} className="nav-arrow" />
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="page-footer">
      <ShieldCheck size={14} />
      <span>Demo portal. Use sample contact details and keep passwords, PINs and NRC images out of chat.</span>
    </footer>
  );
}

export async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || "Something went wrong. Please try again.");
  return data as T;
}

export function jsonBody(method: "POST" | "PATCH", value: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) };
}
