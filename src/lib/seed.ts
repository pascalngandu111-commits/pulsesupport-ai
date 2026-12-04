import type { Faq, Ticket } from "./types";

const seededAt = "2026-01-15T09:00:00Z";

const faqContent = [
  ["Payments & Mobile Money", "How do I deposit with MTN MoMo or Airtel Money?", "Open Wallet → Deposit, choose MTN MoMo or Airtel Money, enter the amount in ZMW and approve the prompt on your registered phone. Never share your mobile money PIN with support."],
  ["Payments & Mobile Money", "How long do MTN and Airtel Money withdrawals take?", "For this demo platform, most MTN MoMo and Airtel Money withdrawals reach your registered wallet within 30 minutes. Verification or network delays may extend this to 24 hours. Check Wallet → Transactions before trying again."],
  ["Payments & Mobile Money", "What if my mobile money deposit is missing?", "Check Wallet → Transactions and confirm the amount in ZMW against your MTN or Airtel receipt. If you were debited and your balance has not updated, share the transaction reference and time through support. Avoid sending a second deposit while the first is pending."],
  ["Account & Verification", "How do I verify my account with my NRC?", "Open Profile → Verification and submit clear photos of the front and back of your Zambian National Registration Card (NRC). Make sure the details match your profile. Use the secure upload page for your NRC images."],
  ["Account & Verification", "How long does account verification take?", "NRC reviews on this demo platform normally take up to 24 hours. Check Profile → Verification for updates. If you were asked to resubmit, make sure the photo is sharp, with all four corners visible."],
  ["Promotions & Rules", "How do bonus rollover requirements work?", "Rollover is the qualifying activity required before bonus funds can be withdrawn. For example, a 5× rollover on a K50 bonus requires K250 in qualifying activity. Check the promotion terms for the exact multiplier, eligible activity and expiry date."],
  ["Technical & Login", "How do I reset my password?", "Choose Forgot password on the sign-in page. Enter your registered phone or email, then follow the reset link or use the one-time code. If the code expires, request a new one."],
  ["Technical & Login", "How do I reset my mobile money PIN?", "Use the official MTN MoMo or Airtel Money app or call your provider’s official support line. Platform support cannot reset a wallet PIN. Keep your PIN and one-time codes private."],
] as const;

export const defaultFaqs: Faq[] = faqContent.map(([category, question, answer], index) => ({
  id: `10000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  category,
  question,
  answer,
  created_at: seededAt,
}));

export const sampleTickets: Ticket[] = [
  {
    id: "20000000-0000-4000-8000-000000000001", ticket_number: "TKT-1045",
    customer_name: "Natasha Phiri", customer_contact: "natasha@example.com",
    category: "Payment Delay", priority: "Urgent", status: "Open",
    summary: "K1,500 Airtel Money deposit debited with no wallet credit after three hours.",
    original_message: "Airtel Money deducted K1,500 three hours ago and my balance hasn't updated.",
    ai_triage_notes: "Reconcile the Airtel Money transaction against the wallet ledger and check for a delayed callback.",
    created_at: "2026-01-15T09:20:00Z",
  },
  {
    id: "20000000-0000-4000-8000-000000000002", ticket_number: "TKT-1044",
    customer_name: "Chanda Banda", customer_contact: "chanda@example.com",
    category: "Account Verification", priority: "High", status: "Open",
    summary: "NRC upload fails at the final step of identity verification.",
    original_message: "My NRC upload keeps failing during KYC verification.",
    ai_triage_notes: "Check the verification upload error and direct the customer to the secure resubmission flow.",
    created_at: "2026-01-15T09:10:00Z",
  },
  {
    id: "20000000-0000-4000-8000-000000000003", ticket_number: "TKT-1043",
    customer_name: "Mutale Mwansa", customer_contact: "mutale@example.com",
    category: "Technical Issue", priority: "Normal", status: "In Progress",
    summary: "The promotions page remains blank on a mobile browser.",
    original_message: "The promotions page won't load on my phone.",
    ai_triage_notes: "Collect the browser version and confirm whether the issue reproduces on mobile data.",
    created_at: "2026-01-15T09:00:00Z",
  },
  {
    id: "20000000-0000-4000-8000-000000000004", ticket_number: "TKT-1042",
    customer_name: "Luyando Tembo", customer_contact: "luyando@example.com",
    category: "General Inquiry", priority: "Normal", status: "Resolved",
    summary: "Customer asked which activity counts toward a promotion’s rollover.",
    original_message: "Which games count toward my bonus rollover?",
    ai_triage_notes: "Shared the eligible activity and expiry information in the promotion terms.",
    created_at: "2026-01-15T08:50:00Z",
  },
];
