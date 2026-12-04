"use client";

import {
  ArrowRight, BookOpen, Bot, ChevronDown, CircleAlert, CreditCard, Gift, Headphones,
  KeyRound, Mail, Send, ShieldCheck, Sparkles, TicketCheck, UserRound, Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { faqCategories, type ChatResult, type DataMode, type Faq } from "@/lib/types";
import { chatInputSchema, errorMessage } from "@/lib/validation";
import { Footer, Header, jsonBody, requestJson } from "./shell";

const prompts = [
  { label: "Routine FAQ", icon: BookOpen, color: "mint", text: "How long do MTN and Airtel Money withdrawals take?" },
  { label: "Urgent Escalation", icon: Zap, color: "red", text: "URGENT: K1,500 was deducted from my Airtel Money 3 hours ago and still hasn't credited my account!" },
  { label: "Verification Issue", icon: ShieldCheck, color: "violet", text: "My NRC upload keeps failing during KYC verification." },
];

const categoryIcons = {
  "Payments & Mobile Money": CreditCard,
  "Account & Verification": ShieldCheck,
  "Promotions & Rules": Gift,
  "Technical & Login": KeyRound,
};

type ChatEntry = { id: string; message: string; result?: ChatResult; error?: string };

export function SupportPortal({ faqs, mode }: { faqs: Faq[]; mode: DataMode | null }) {
  const [name, setName] = useState("Chanda Banda");
  const [contact, setContact] = useState("chanda@example.com");
  const [draft, setDraft] = useState("");
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const session = useRef<string | null>(null);
  const thread = useRef<HTMLDivElement>(null);

  useEffect(() => {
    thread.current?.scrollTo({ top: thread.current.scrollHeight, behavior: "instant" });
  }, [entries, pending]);

  async function send(message: string) {
    if (pending || !message.trim()) return;
    session.current ??= window.crypto.randomUUID();
    const input = chatInputSchema.safeParse({ message, userName: name, userContact: contact, sessionId: session.current });
    if (!input.success) {
      setError(input.error.issues[0].message);
      return;
    }

    const id = window.crypto.randomUUID();
    setDraft("");
    setError("");
    setEntries((current) => [...current, { id, message: input.data.message }]);
    setPending(true);

    try {
      const result = await requestJson<ChatResult>("/api/chat", jsonBody("POST", input.data));
      setEntries((current) => current.map((entry) => entry.id === id ? { ...entry, result } : entry));
    } catch (cause) {
      const detail = errorMessage(cause, "Could not send the message.");
      setEntries((current) => current.map((entry) => entry.id === id ? { ...entry, error: detail } : entry));
      setDraft(input.data.message);
    } finally {
      setPending(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send(draft);
  }

  return (
    <>
      <Header mode={mode} />
      <main className="frame">
        <section className="page-intro">
          <div className="intro-icon"><Headphones size={18} /></div>
          <h1>Customer Support Portal</h1>
          <p>Get instant answers or connect with a support agent when you need more help.</p>
        </section>

        <section className="surface contact-card" aria-labelledby="contact-heading">
          <div className="contact-title">
            <div className="tile tile-neutral"><UserRound size={19} /></div>
            <div>
              <h2 id="contact-heading">Your details</h2>
              <p>Used to follow up on tickets</p>
            </div>
          </div>
          <label className="field">
            <span>Full name</span>
            <span className="input-wrap"><UserRound size={15} />
              <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={100} />
            </span>
          </label>
          <label className="field">
            <span>Phone or email</span>
            <span className="input-wrap"><Mail size={15} />
              <input value={contact} onChange={(event) => setContact(event.target.value)} maxLength={150} />
            </span>
          </label>
        </section>

        <div className="support-grid">
          <section className="surface chat-panel" aria-labelledby="chat-heading">
            <div className="panel-heading">
              <span className="tile tile-mint"><Bot size={21} /></span>
              <div>
                <h2 id="chat-heading">AI Support Chat</h2>
                <p>Payments, verification, promotions and more</p>
              </div>
              <span className="assistant-indicator"><Sparkles size={13} /> AI assistant</span>
            </div>

            <div className="chat-thread" ref={thread} role="log" aria-label="Support conversation" tabIndex={0}>
              <div className="chat-time"><span />Today<span /></div>
              <div className="message-row">
                <span className="avatar assistant-avatar"><Bot size={16} /></span>
                <div className="message-body">
                  <div className="message-author">PulseSupport AI</div>
                  <div className="bubble">
                    <strong>Hi there! How can I help today?</strong>
                    <p>Ask me about MTN MoMo, Airtel Money, account verification or an issue with your account.</p>
                  </div>
                </div>
              </div>
              {entries.map((entry) => (
                <div className="chat-entry" key={entry.id}>
                  <div className="message-row outgoing">
                    <span className="avatar"><UserRound size={15} /></span>
                    <div className="message-body">
                      <div className="message-author">You</div>
                      <div className="bubble">{entry.message}</div>
                    </div>
                  </div>
                  {entry.result && (
                    <div className="message-row">
                      <span className="avatar assistant-avatar"><Bot size={16} /></span>
                      <div className="message-body">
                        <div className="message-author">PulseSupport AI</div>
                        <div className="bubble">{entry.result.reply}</div>
                        <div className="message-tags">
                          <span className="badge badge-neutral">{entry.result.category}</span>
                          <span className={`badge priority-${entry.result.priority.toLowerCase()}`}>{entry.result.priority}</span>
                        </div>
                        {entry.result.ticket && (
                          <div className="ticket-notice">
                            <span className="tile tile-mint"><TicketCheck size={19} /></span>
                            <div>
                              <strong>Support Ticket Created</strong>
                              <p>Keep this reference for follow-up.</p>
                            </div>
                            <code>{entry.result.ticket.ticket_number}</code>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {entry.error && <p className="feedback feedback-error"><CircleAlert size={15} /> {entry.error}</p>}
                </div>
              ))}
              {pending && <div className="message-row"><span className="avatar assistant-avatar"><Bot size={16} /></span><div className="bubble thinking">Checking your request…</div></div>}
            </div>

            <div className="composer">
              <div className="prompt-title"><Zap size={14} /> One-click test prompts</div>
              <div className="prompt-list">
                {prompts.map(({ label, icon: Icon, color, text }) => (
                  <button key={label} type="button" className={`prompt prompt-${color}`} disabled={pending} onClick={() => void send(text)} title={text}>
                    <Icon size={14} />{label}
                  </button>
                ))}
              </div>
              <form onSubmit={submit} className="send-form">
                <label className="sr-only" htmlFor="message">Message</label>
                <input id="message" placeholder="Type your message here…" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} />
                <button className="button button-primary send-button" type="submit" disabled={pending || !draft.trim()}><Send size={16} /><span>Send</span></button>
              </form>
              {error && <p className="feedback feedback-error" role="alert"><CircleAlert size={15} /> {error}</p>}
            </div>
          </section>

          <aside className="surface knowledge-panel" aria-labelledby="faq-heading">
            <div className="panel-heading">
              <span className="tile tile-violet"><BookOpen size={20} /></span>
              <div>
                <h2 id="faq-heading">FAQ Knowledge Base</h2>
                <p>Quick answers to common questions</p>
              </div>
            </div>
            <div className="faq-groups">
              {faqCategories.map((category) => {
                const Icon = categoryIcons[category];
                const items = faqs.filter((faq) => faq.category === category);
                if (!items.length) return null;
                return (
                  <section key={category} className="faq-group" aria-label={category}>
                    <h3><Icon size={15} />{category}</h3>
                    {items.map((faq) => (
                      <details key={faq.id} name="knowledge-base">
                        <summary>{faq.question}<ChevronDown size={15} /></summary>
                        <p>{faq.answer}</p>
                      </details>
                    ))}
                  </section>
                );
              })}
              {faqs.length === 0 && <p className="empty-state">No FAQs published yet.</p>}
            </div>
            <p className="knowledge-note"><ArrowRight size={14} /> Need more help? Ask in the support chat.</p>
          </aside>
        </div>
        <Footer />
      </main>
    </>
  );
}
