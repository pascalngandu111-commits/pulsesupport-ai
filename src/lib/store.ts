import "server-only";
import {
  addDemoFaq, getDemoQueue, listDemoFaqs, recordDemoInteraction, updateDemoTicket,
} from "./demo-store";
import { getSupabase } from "./supabase";
import type { Category, ChatInput, Faq, KnowledgeBase, NewFaq, Queue, Status, Ticket, Triage } from "./types";

export async function getKnowledgeBase(): Promise<KnowledgeBase> {
  const db = getSupabase();
  if (!db) return { faqs: listDemoFaqs(), mode: "demo" };

  const { data, error } = await db.from("faqs").select("*").order("created_at").order("id");
  if (error) throw error;
  return { faqs: data, mode: "supabase" };
}

export async function addFaq(input: NewFaq): Promise<Faq> {
  const db = getSupabase();
  if (!db) return addDemoFaq(input);

  const { data, error } = await db.from("faqs").insert(input).select().single();
  if (error) throw error;
  return data;
}

export async function getQueue(): Promise<Queue> {
  const db = getSupabase();
  if (!db) return { ...getDemoQueue(), mode: "demo" };

  const [tickets, chats] = await Promise.all([
    db.from("tickets").select("*").order("created_at", { ascending: false }).order("id"),
    db.rpc("support_chat_count"),
  ]);
  if (tickets.error) throw tickets.error;
  if (chats.error) throw chats.error;
  return { tickets: tickets.data, totalChats: Number(chats.data), mode: "supabase" };
}

export async function updateTicket(id: string, status: Status): Promise<Ticket | null> {
  const db = getSupabase();
  if (!db) return updateDemoTicket(id, status);

  const { data, error } = await db.from("tickets").update({ status }).eq("id", id).select().maybeSingle();
  if (error) throw error;
  return data;
}

const agentNotes: Record<Category, string> = {
  "Payment Delay": "Request the provider reference and transaction time, then reconcile the payment with the wallet ledger before advising any retry.",
  "Account Verification": "Review the verification status and upload error, then guide the customer through secure resubmission if needed.",
  "Technical Issue": "Confirm the exact error and steps to reproduce it. For account locks, use the identity-verified account recovery workflow.",
  "General Inquiry": "Confirm the request with the customer and route it to the team that can provide a verified answer.",
};

export async function recordInteraction(input: ChatInput, triage: Triage): Promise<Ticket | null> {
  const db = getSupabase();
  const notes = agentNotes[triage.category];
  if (!db) return recordDemoInteraction(input, triage, notes);

  const { data, error } = await db.rpc("record_support_interaction", {
    interaction: { ...input, ...triage, agentNotes: notes },
  });
  if (error) throw error;
  return data;
}
