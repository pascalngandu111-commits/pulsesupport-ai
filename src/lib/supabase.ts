import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ChatInput, Faq, NewFaq, Status, Ticket, Triage } from "./types";

type Row<T> = { [Key in keyof T]: T[Key] };

type Database = {
  public: {
    Tables: {
      faqs: {
        Row: Row<Faq>;
        Insert: NewFaq;
        Update: Partial<NewFaq>;
        Relationships: [];
      };
      tickets: {
        Row: Row<Ticket>;
        Insert: Omit<Ticket, "id" | "ticket_number" | "created_at" | "status"> & { status?: Status };
        Update: { status: Status };
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      support_chat_count: { Args: never; Returns: number };
      record_support_interaction: { Args: { interaction: ChatInput & Triage & { agentNotes: string } }; Returns: Row<Ticket> | null };
    };
  };
};

type SupabaseConfig = { url: string; key: string } | { reason: string };

function normalize(value: string | undefined) {
  return value?.trim().replace(/^(["'])([\s\S]*)\1$/, "$2").trim();
}

export function getSupabaseConfig(): SupabaseConfig {
  // Read the runtime environment in this server-only module. Next.js may inline
  // direct NEXT_PUBLIC_* references at build time.
  const env = process.env;
  const url = normalize(env.NEXT_PUBLIC_SUPABASE_URL) || normalize(env.SUPABASE_URL);
  const key = normalize(env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    normalize(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY) || normalize(env.SUPABASE_ANON_KEY);

  if (!url) return { reason: "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_URL" };
  if (!key) {
    return { reason: "Missing NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY, or SUPABASE_ANON_KEY" };
  }
  return { url, key };
}

let client: SupabaseClient<Database> | undefined;

export function getSupabase(config = getSupabaseConfig()) {
  if ("reason" in config) return null;

  const { url, key } = config;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Invalid Supabase URL. Use the project HTTP(S) URL.");
  }
  if ((parsed.protocol !== "https:" && parsed.protocol !== "http:") || parsed.username || parsed.password) {
    throw new Error("Invalid Supabase URL. Use the project HTTP(S) URL without credentials.");
  }

  client ??= createClient<Database>(url, key, {
    db: { schema: "public" },
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  return client;
}
