export const faqCategories = [
  "Payments & Mobile Money",
  "Account & Verification",
  "Promotions & Rules",
  "Technical & Login",
] as const;

export const ticketCategories = [
  "Payment Delay",
  "Account Verification",
  "Technical Issue",
  "General Inquiry",
] as const;

export const priorities = ["Urgent", "High", "Normal"] as const;
export const statuses = ["Open", "In Progress", "Resolved"] as const;

export type FaqCategory = (typeof faqCategories)[number];
export type Category = (typeof ticketCategories)[number];
export type Priority = (typeof priorities)[number];
export type Status = (typeof statuses)[number];
export type DatabaseHealth = { connected: true } | { connected: false; reason: string };
export type DataMode = "supabase" | "demo";
export type NewFaq = Pick<Faq, "category" | "question" | "answer">;

export interface Faq {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
  created_at: string;
}

export interface Ticket {
  id: string;
  ticket_number: string;
  customer_name: string;
  customer_contact: string;
  category: Category;
  priority: Priority;
  status: Status;
  summary: string;
  original_message: string;
  ai_triage_notes: string | null;
  created_at: string;
}

export interface ChatInput {
  message: string;
  userName: string;
  userContact: string;
  sessionId: string;
}

export interface Triage {
  reply: string;
  category: Category;
  priority: Priority;
  shouldEscalate: boolean;
  triageSummary: string;
}

export interface ChatResult extends Triage {
  escalated: boolean;
  ticket: Ticket | null;
}

export interface KnowledgeBase {
  faqs: Faq[];
  mode: DataMode;
}

export interface Queue {
  tickets: Ticket[];
  totalChats: number;
  mode: DataMode;
}
