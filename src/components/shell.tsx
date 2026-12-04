"use client";

import Link from "next/link";
import { Activity, ArrowUpRight, CircleHelp, LayoutDashboard, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import type { DatabaseHealth } from "@/lib/types";

export function Header({ admin = false }: { admin?: boolean }) {
  const [health, setHealth] = useState<DatabaseHealth | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function checkHealth() {
      try {
        const response = await fetch("/api/health", { cache: "no-store", signal: controller.signal });
        const result = await response.json();
        if (result?.connected === true || (result?.connected === false && typeof result.reason === "string")) {
          setHealth(result);
        } else {
          throw new Error();
        }
      } catch {
        if (!controller.signal.aborted) {
          setHealth({ connected: false, reason: "Could not read the database health endpoint" });
        }
      }
    }
    void checkHealth();
    return () => controller.abort();
  }, []);

  return (
    <header className="site-header">
      <div className="frame header-inner">
        <Link href="/" className="brand" aria-label="PulseSupport AI home">
          <span className="brand-mark"><Activity size={22} strokeWidth={2.5} /></span>
          <span>PulseSupport <span className="brand-ai">AI</span></span>
        </Link>
        <nav className="header-actions" aria-label="Main navigation">
          <div role="status">
            <span className={`connection ${health?.connected ? "supabase" : health ? "offline" : ""}`}
              title={health?.connected === false ? health.reason : undefined}>
              <span aria-hidden="true" />
              {health ? (health.connected ? "Database connected" : "Database unavailable") : "Checking database…"}
            </span>
            {health?.connected === false && <span className="sr-only">{health.reason}</span>}
          </div>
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
