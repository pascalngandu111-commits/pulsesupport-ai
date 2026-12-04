"use client";

import {
  AlertTriangle, BookOpen, Check, ChevronDown, CircleAlert, ClipboardList, Inbox,
  LayoutDashboard, MessageSquare, Plus, RefreshCw, Search, TicketCheck,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  faqCategories, priorities, statuses, type Faq, type FaqCategory,
  type Priority, type Queue, type Status, type Ticket,
} from "@/lib/types";
import { errorMessage } from "@/lib/validation";
import { Footer, Header, jsonBody, requestJson } from "./shell";

const dateFormat = new Intl.DateTimeFormat("en-ZM", {
  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  timeZone: "Africa/Johannesburg",
});

export function AdminDashboard({ initialQueue }: { initialQueue: Queue | null }) {
  const [queue, setQueue] = useState(initialQueue);
  const [queueError, setQueueError] = useState(initialQueue ? "" : "Could not load the ticket queue.");
  const [mutationError, setMutationError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | "all">("all");
  const [priority, setPriority] = useState<Priority | "all">("all");
  const [search, setSearch] = useState("");
  const busy = useRef(false);
  const revision = useRef(0);

  const refresh = useCallback(async (showProgress = false) => {
    if (busy.current) return;
    const current = ++revision.current;
    if (showProgress) setRefreshing(true);
    try {
      const data = await requestJson<Queue>("/api/tickets", { cache: "no-store" });
      if (revision.current === current) {
        setQueue(data);
        setQueueError("");
      }
    } catch (cause) {
      if (revision.current === current) setQueueError(errorMessage(cause, "Could not refresh the ticket queue."));
    } finally {
      if (showProgress) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 15000);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  async function changeStatus(ticket: Ticket, nextStatus: Status) {
    if (busy.current || nextStatus === ticket.status) return;
    busy.current = true;
    revision.current += 1;
    setMutationError("");
    setUpdating(ticket.id);
    try {
      const updated = await requestJson<Ticket>(`/api/tickets/${ticket.id}`, jsonBody("PATCH", { status: nextStatus }));
      setQueue((current) => current && ({
        ...current,
        tickets: current.tickets.map((row) => row.id === updated.id ? updated : row),
      }));
    } catch (cause) {
      setMutationError(errorMessage(cause, "Could not update the ticket."));
    } finally {
      busy.current = false;
      setUpdating(null);
    }
  }

  const tickets = queue?.tickets ?? [];
  const match = search.trim().toLowerCase();
  const visible = tickets.filter((ticket) =>
    (status === "all" || ticket.status === status) &&
    (priority === "all" || ticket.priority === priority) &&
    [ticket.ticket_number, ticket.customer_name, ticket.summary, ticket.category].some((value) => value.toLowerCase().includes(match)),
  );
  const stats = [
    { label: "Open Tickets", icon: Inbox, color: "blue", value: tickets.filter((ticket) => ticket.status === "Open").length },
    { label: "Urgent Escalations", icon: AlertTriangle, color: "red", value: tickets.filter((ticket) => ticket.priority === "Urgent" && ticket.status !== "Resolved").length },
    { label: "Resolved Tickets", icon: TicketCheck, color: "mint", value: tickets.filter((ticket) => ticket.status === "Resolved").length },
    { label: "Total AI Chats", icon: MessageSquare, color: "violet", value: queue?.totalChats },
  ];

  return (
    <>
      <Header admin mode={queueError ? null : (queue?.mode ?? null)} />
      <main className="frame">
        <section className="page-intro">
          <div className="intro-icon"><LayoutDashboard size={18} /></div>
          <h1>Admin Triage Dashboard</h1>
          <p>Track customer escalations, manage tickets and update the support knowledge base.</p>
        </section>
        <section className="kpi-grid" aria-label="Support metrics">
          {stats.map(({ label, icon: Icon, color, value }) => (
            <div className="surface kpi-card" key={label}>
              <span className={`tile tile-${color}`}><Icon size={18} /></span>
              <div><span>{label}</span><strong>{queue ? (value ?? 0).toLocaleString("en-ZM") : "—"}</strong></div>
            </div>
          ))}
        </section>

        <section className="surface queue-panel" aria-labelledby="queue-heading">
          <div className="panel-heading">
            <span className="tile tile-mint"><ClipboardList size={20} /></span>
            <div>
              <h2 id="queue-heading">Live Ticket Queue</h2>
              <p>{queue ? `${visible.length} of ${tickets.length} tickets` : "Ticket data unavailable"}</p>
            </div>
            <button className="button button-secondary panel-action" type="button" onClick={() => void refresh(true)} disabled={refreshing || updating !== null}>
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} /> Refresh
            </button>
          </div>
          <div className="queue-tools">
            <label className="input-wrap queue-search">
              <Search size={16} />
              <input aria-label="Search tickets" placeholder="Search tickets…" value={search} onChange={(event) => setSearch(event.target.value)} />
            </label>
            <label className="select-wrap">
              <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
                <option value="all">All statuses</option>
                {statuses.map((item) => <option key={item}>{item}</option>)}
              </select>
              <ChevronDown size={15} />
            </label>
            <label className="select-wrap">
              <select aria-label="Filter by priority" value={priority} onChange={(event) => setPriority(event.target.value as typeof priority)}>
                <option value="all">All priorities</option>
                {priorities.map((item) => <option key={item}>{item}</option>)}
              </select>
              <ChevronDown size={15} />
            </label>
          </div>
          {(queueError || mutationError) && <p role="alert" className="feedback feedback-error queue-error"><CircleAlert size={15} /> {mutationError || queueError}</p>}
          {visible.length ? (
            <div className="queue-scroll" tabIndex={0} aria-label="Scrollable ticket table">
              <table className="ticket-table">
                <thead><tr><th>Ticket / customer</th><th>Issue and AI triage notes</th><th>Priority</th><th>Status</th></tr></thead>
                <tbody>
                  {visible.map((ticket) => (
                    <tr key={ticket.id}>
                      <td>
                        <code>{ticket.ticket_number}</code>
                        <div className="ticket-customer">{ticket.customer_name}</div>
                        <div className="ticket-meta">{ticket.customer_contact}</div>
                        <time className="ticket-meta" dateTime={ticket.created_at}>{dateFormat.format(new Date(ticket.created_at))}</time>
                      </td>
                      <td>
                        <span className="ticket-category">{ticket.category}</span>
                        <div className="ticket-summary">{ticket.summary}</div>
                        {ticket.ai_triage_notes && <p className="ticket-notes">{ticket.ai_triage_notes}</p>}
                        <details className="original-message">
                          <summary>Original message <ChevronDown size={13} /></summary>
                          <p>{ticket.original_message}</p>
                        </details>
                      </td>
                      <td><span className={`badge priority-${ticket.priority.toLowerCase()}`}><i />{ticket.priority}</span></td>
                      <td>
                        <label className={`select-wrap status-select status-${ticket.status.toLowerCase().replace(" ", "-")}`}>
                          <select aria-label={`Status for ${ticket.ticket_number}`} disabled={updating !== null} value={ticket.status} onChange={(event) => void changeStatus(ticket, event.target.value as Status)}>
                            {statuses.map((item) => <option key={item}>{item}</option>)}
                          </select>
                          <ChevronDown size={14} />
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="empty-state">{queue ? "No tickets match your filters." : "Refresh to retry the connection."}</p>}
        </section>
        <AddFaq />
        <Footer />
      </main>
    </>
  );
}

function AddFaq() {
  const [category, setCategory] = useState<FaqCategory>(faqCategories[0]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ text: string; success: boolean } | null>(null);

  async function publish(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setNotice(null);
    try {
      await requestJson<Faq>("/api/faqs", jsonBody("POST", { category, question, answer }));
      setQuestion("");
      setAnswer("");
      setNotice({ success: true, text: "FAQ published to the knowledge base." });
    } catch (cause) {
      setNotice({ success: false, text: errorMessage(cause, "Could not publish the FAQ.") });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="surface faq-editor" aria-labelledby="add-faq-heading">
      <div className="panel-heading">
        <span className="tile tile-violet"><BookOpen size={20} /></span>
        <div>
          <h2 id="add-faq-heading">Add FAQ</h2>
          <p>Publish a question and answer to the customer knowledge base.</p>
        </div>
      </div>
      <form onSubmit={publish} className="faq-form">
        <label className="field">
          <span>Category</span>
          <span className="select-wrap">
            <select value={category} onChange={(event) => setCategory(event.target.value as FaqCategory)}>
              {faqCategories.map((item) => <option key={item}>{item}</option>)}
            </select>
            <ChevronDown size={15} />
          </span>
        </label>
        <label className="field">
          <span>Question</span>
          <input required maxLength={200} placeholder="What do customers ask?" value={question} onChange={(event) => setQuestion(event.target.value)} />
        </label>
        <label className="field full-width">
          <span>Answer</span>
          <textarea required maxLength={2000} rows={3} placeholder="Write a clear, concise answer…" value={answer} onChange={(event) => setAnswer(event.target.value)} />
        </label>
        <div className="full-width faq-submit">
          <button className="button button-primary" disabled={saving}><Plus size={16} />{saving ? "Publishing…" : "Publish FAQ"}</button>
          {notice && <p role={notice.success ? "status" : "alert"} className={`feedback ${notice.success ? "feedback-success" : "feedback-error"}`}>
            {notice.success ? <Check size={15} /> : <CircleAlert size={15} />} {notice.text}
          </p>}
        </div>
      </form>
    </section>
  );
}
