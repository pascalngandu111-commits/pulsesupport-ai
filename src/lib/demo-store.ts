import "server-only";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { defaultFaqs, sampleTickets } from "./seed";
import type { ChatInput, Faq, NewFaq, Status, Ticket, Triage } from "./types";

let database: DatabaseSync | undefined;

function getDatabase() {
  if (database) return database;

  const file = process.env.PULSESUPPORT_DEMO_DB ||
    join(process.env.VERCEL ? tmpdir() : join(process.cwd(), ".data"), "pulsesupport.sqlite");
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    BEGIN IMMEDIATE;
    CREATE TABLE IF NOT EXISTS faqs (
      id TEXT PRIMARY KEY, category TEXT NOT NULL, question TEXT NOT NULL,
      answer TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY, ticket_number TEXT NOT NULL UNIQUE, customer_name TEXT NOT NULL,
      customer_contact TEXT NOT NULL, category TEXT NOT NULL, priority TEXT NOT NULL,
      status TEXT NOT NULL, summary TEXT NOT NULL, original_message TEXT NOT NULL,
      ai_triage_notes TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS chat_logs (
      id TEXT PRIMARY KEY, session_id TEXT NOT NULL, user_name TEXT NOT NULL,
      user_message TEXT NOT NULL, ai_response TEXT NOT NULL, detected_intent TEXT NOT NULL,
      escalated INTEGER NOT NULL, created_at TEXT NOT NULL
    );
  `);
  try {
    const seedFaq = db.prepare("INSERT OR IGNORE INTO faqs VALUES (?, ?, ?, ?, ?)");
    for (const faq of defaultFaqs) {
      seedFaq.run(faq.id, faq.category, faq.question, faq.answer, faq.created_at);
    }

    for (const ticket of sampleTickets) insertTicket(db, ticket, true);
    db.exec("COMMIT");
    database = db;
    return db;
  } catch (error) {
    db.exec("ROLLBACK");
    db.close();
    throw error;
  }
}

function insertTicket(db: DatabaseSync, ticket: Ticket, seed = false) {
  db.prepare(`
    INSERT ${seed ? "OR IGNORE" : ""} INTO tickets VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    ticket.id, ticket.ticket_number, ticket.customer_name, ticket.customer_contact,
    ticket.category, ticket.priority, ticket.status, ticket.summary,
    ticket.original_message, ticket.ai_triage_notes, ticket.created_at,
  );
}

export function listDemoFaqs() {
  const rows = getDatabase().prepare("SELECT * FROM faqs ORDER BY created_at, id").all();
  return rows.map((row) => ({ ...row }) as unknown as Faq);
}

export function addDemoFaq(input: NewFaq): Faq {
  const faq = { ...input, id: randomUUID(), created_at: new Date().toISOString() };
  getDatabase().prepare("INSERT INTO faqs VALUES (?, ?, ?, ?, ?)").run(
    faq.id, faq.category, faq.question, faq.answer, faq.created_at,
  );
  return faq;
}

export function getDemoQueue() {
  const db = getDatabase();
  const rows = db.prepare("SELECT * FROM tickets ORDER BY created_at DESC, id").all();
  const tickets = rows.map((row) => ({ ...row }) as unknown as Ticket);
  const { total } = db.prepare("SELECT count(*) AS total FROM chat_logs").get() as { total: number };
  return { tickets, totalChats: total };
}

export function updateDemoTicket(id: string, status: Status) {
  const row = getDatabase().prepare("UPDATE tickets SET status = ? WHERE id = ? RETURNING *").get(status, id);
  return row ? ({ ...row }) as unknown as Ticket : null;
}

export function recordDemoInteraction(input: ChatInput, triage: Triage, agentNotes: string) {
  const db = getDatabase();
  const now = new Date().toISOString();
  let ticket: Ticket | null = null;

  db.exec("BEGIN IMMEDIATE");
  try {
    if (triage.shouldEscalate) {
      const { number } = db.prepare(`
        SELECT coalesce(max(cast(substr(ticket_number, 5) AS INTEGER)), 1045) + 1 AS number
        FROM tickets
      `).get() as { number: number };
      ticket = {
        id: randomUUID(),
        ticket_number: `TKT-${number}`,
        customer_name: input.userName,
        customer_contact: input.userContact,
        category: triage.category,
        priority: triage.priority,
        status: "Open",
        summary: triage.triageSummary,
        original_message: input.message,
        ai_triage_notes: agentNotes,
        created_at: now,
      };
      insertTicket(db, ticket);
    }

    db.prepare("INSERT INTO chat_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
      randomUUID(), input.sessionId, input.userName, input.message, triage.reply,
      triage.category, Number(Boolean(ticket)), now,
    );
    db.exec("COMMIT");
    return ticket;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
