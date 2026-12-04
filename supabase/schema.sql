begin;

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('Payments & Mobile Money', 'Account & Verification', 'Promotions & Rules', 'Technical & Login')),
  question text not null check (char_length(question) between 1 and 200),
  answer text not null check (char_length(answer) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.chat_logs (
  id uuid primary key default gen_random_uuid(),
  session_id text not null check (char_length(session_id) between 1 and 128),
  user_name text not null default 'Guest User',
  user_message text not null check (char_length(user_message) between 1 and 2000),
  ai_response text not null,
  detected_intent text,
  escalated boolean not null default false,
  created_at timestamptz not null default now()
);

create sequence if not exists public.support_ticket_number_seq start with 1046;

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text unique not null default ('TKT-' || nextval('public.support_ticket_number_seq'::regclass)::text),
  customer_name text not null,
  customer_contact text not null,
  category text not null check (category in ('Payment Delay', 'Account Verification', 'Technical Issue', 'General Inquiry')),
  priority text not null check (priority in ('Urgent', 'High', 'Normal')),
  status text not null default 'Open' check (status in ('Open', 'In Progress', 'Resolved')),
  summary text not null,
  original_message text not null,
  ai_triage_notes text,
  created_at timestamptz not null default now()
);

create index if not exists tickets_recent_idx on public.tickets (created_at desc, id);
create index if not exists faqs_recent_idx on public.faqs (created_at, id);

alter table public.faqs enable row level security;
alter table public.chat_logs enable row level security;
alter table public.tickets enable row level security;

-- These grants and policies are for a dedicated demo project with synthetic data.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Replace legacy policies on these tables, including restrictive policies
-- with names that differ across previous schema versions.
do $$
declare
  old_policy record;
begin
  for old_policy in
    select tablename, policyname from pg_catalog.pg_policies
    where schemaname = 'public' and tablename in ('faqs', 'chat_logs', 'tickets')
  loop
    execute format('drop policy if exists %I on public.%I', old_policy.policyname, old_policy.tablename);
  end loop;
end;
$$;

create policy faqs_demo_access on public.faqs
  for all to anon, authenticated using (true) with check (true);
create policy chat_logs_demo_access on public.chat_logs
  for all to anon, authenticated using (true) with check (true);
create policy tickets_demo_access on public.tickets
  for all to anon, authenticated using (true) with check (true);

-- Restore the generated ticket number default on existing installations.
alter table public.tickets alter column ticket_number
  set default ('TKT-' || nextval('public.support_ticket_number_seq'::regclass)::text);

create or replace function public.support_chat_count()
returns bigint
language sql stable security invoker
set search_path = ''
as $$ select count(*) from public.chat_logs $$;

revoke all on function public.support_chat_count() from public;
grant execute on function public.support_chat_count() to anon, authenticated;

-- Both the chat and any escalated ticket are committed in the same transaction.
create or replace function public.record_support_interaction(interaction jsonb)
returns jsonb
language plpgsql security invoker
set search_path = ''
as $$
declare
  created_ticket public.tickets;
  escalation boolean := coalesce((interaction->>'shouldEscalate')::boolean, false);
begin
  if escalation then
    insert into public.tickets (
      customer_name, customer_contact, category, priority, summary, original_message, ai_triage_notes
    ) values (
      interaction->>'userName', interaction->>'userContact', interaction->>'category',
      interaction->>'priority', interaction->>'triageSummary', interaction->>'message', interaction->>'agentNotes'
    ) returning * into created_ticket;
  end if;

  insert into public.chat_logs (
    session_id, user_name, user_message, ai_response, detected_intent, escalated
  ) values (
    interaction->>'sessionId', interaction->>'userName', interaction->>'message',
    interaction->>'reply', interaction->>'category', escalation
  );

  if escalation then
    return to_jsonb(created_ticket);
  end if;
  return null;
end;
$$;

revoke all on function public.record_support_interaction(jsonb) from public;
grant execute on function public.record_support_interaction(jsonb) to anon, authenticated;

insert into public.faqs (id, category, question, answer, created_at) values
  ('10000000-0000-4000-8000-000000000001', 'Payments & Mobile Money', 'How do I deposit with MTN MoMo or Airtel Money?', 'Open Wallet → Deposit, choose MTN MoMo or Airtel Money, enter the amount in ZMW and approve the prompt on your registered phone. Never share your mobile money PIN with support.', '2026-01-15T09:00:00Z'),
  ('10000000-0000-4000-8000-000000000002', 'Payments & Mobile Money', 'How long do MTN and Airtel Money withdrawals take?', 'For this demo platform, most MTN MoMo and Airtel Money withdrawals reach your registered wallet within 30 minutes. Verification or network delays may extend this to 24 hours. Check Wallet → Transactions before trying again.', '2026-01-15T09:00:00Z'),
  ('10000000-0000-4000-8000-000000000003', 'Payments & Mobile Money', 'What if my mobile money deposit is missing?', 'Check Wallet → Transactions and confirm the amount in ZMW against your MTN or Airtel receipt. If you were debited and your balance has not updated, share the transaction reference and time through support. Avoid sending a second deposit while the first is pending.', '2026-01-15T09:00:00Z'),
  ('10000000-0000-4000-8000-000000000004', 'Account & Verification', 'How do I verify my account with my NRC?', 'Open Profile → Verification and submit clear photos of the front and back of your Zambian National Registration Card (NRC). Make sure the details match your profile. Use the secure upload page for your NRC images.', '2026-01-15T09:00:00Z'),
  ('10000000-0000-4000-8000-000000000005', 'Account & Verification', 'How long does account verification take?', 'NRC reviews on this demo platform normally take up to 24 hours. Check Profile → Verification for updates. If you were asked to resubmit, make sure the photo is sharp, with all four corners visible.', '2026-01-15T09:00:00Z'),
  ('10000000-0000-4000-8000-000000000006', 'Promotions & Rules', 'How do bonus rollover requirements work?', 'Rollover is the qualifying activity required before bonus funds can be withdrawn. For example, a 5× rollover on a K50 bonus requires K250 in qualifying activity. Check the promotion terms for the exact multiplier, eligible activity and expiry date.', '2026-01-15T09:00:00Z'),
  ('10000000-0000-4000-8000-000000000007', 'Technical & Login', 'How do I reset my password?', 'Choose Forgot password on the sign-in page. Enter your registered phone or email, then follow the reset link or use the one-time code. If the code expires, request a new one.', '2026-01-15T09:00:00Z'),
  ('10000000-0000-4000-8000-000000000008', 'Technical & Login', 'How do I reset my mobile money PIN?', 'Use the official MTN MoMo or Airtel Money app or call your provider’s official support line. Platform support cannot reset a wallet PIN. Keep your PIN and one-time codes private.', '2026-01-15T09:00:00Z')
on conflict do nothing;

insert into public.tickets (id, ticket_number, customer_name, customer_contact, category, priority, status, summary, original_message, ai_triage_notes, created_at) values
  ('20000000-0000-4000-8000-000000000001', 'TKT-1045', 'Natasha Phiri', 'natasha@example.com', 'Payment Delay', 'Urgent', 'Open', 'K1,500 Airtel Money deposit debited with no wallet credit after three hours.', 'Airtel Money deducted K1,500 three hours ago and my balance hasn''t updated.', 'Reconcile the Airtel Money transaction against the wallet ledger and check for a delayed callback.', '2026-01-15T09:20:00Z'),
  ('20000000-0000-4000-8000-000000000002', 'TKT-1044', 'Chanda Banda', 'chanda@example.com', 'Account Verification', 'High', 'Open', 'NRC upload fails at the final step of identity verification.', 'My NRC upload keeps failing during KYC verification.', 'Check the verification upload error and direct the customer to the secure resubmission flow.', '2026-01-15T09:10:00Z'),
  ('20000000-0000-4000-8000-000000000003', 'TKT-1043', 'Mutale Mwansa', 'mutale@example.com', 'Technical Issue', 'Normal', 'In Progress', 'The promotions page remains blank on a mobile browser.', 'The promotions page won''t load on my phone.', 'Collect the browser version and confirm whether the issue reproduces on mobile data.', '2026-01-15T09:00:00Z'),
  ('20000000-0000-4000-8000-000000000004', 'TKT-1042', 'Luyando Tembo', 'luyando@example.com', 'General Inquiry', 'Normal', 'Resolved', 'Customer asked which activity counts toward a promotion’s rollover.', 'Which games count toward my bonus rollover?', 'Shared the eligible activity and expiry information in the promotion terms.', '2026-01-15T08:50:00Z')
on conflict do nothing;

-- Advance the sequence past ticket references imported by older installations.
do $$
declare
  max_number bigint;
begin
  select max(substring(ticket_number from '^TKT-([0-9]{1,18})$')::bigint)
    into max_number from public.tickets;
  if max_number >= (select last_value from public.support_ticket_number_seq) then
    perform setval('public.support_ticket_number_seq'::regclass, max_number);
  end if;
end;
$$;

commit;

notify pgrst, 'reload schema';
