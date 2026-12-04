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

let client: SupabaseClient<Database> | undefined;

export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) return null;

  client ??= createClient<Database>(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return client;
}
