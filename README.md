# PulseSupport AI

PulseSupport AI is a customer support and ticket triage portal for sports, gaming and entertainment platforms in Zambia. Customers can ask about MTN MoMo, Airtel Money, NRC verification, login or promotion rules. The assistant answers from the FAQ knowledge base and creates a numbered support ticket when an agent needs to follow up.

| Route | Workflow |
| --- | --- |
| `/` | Edit sample contact details, try the three chat prompts, and browse the FAQ knowledge base. |
| `/admin` | Review support metrics and AI triage notes, filter the queue, update ticket status and publish FAQs. |
| `GET /api/health` | Checks the Supabase connection by reading the FAQ and ticket tables. Returns the failure reason when unavailable. |
| `POST /api/chat` | Accepts `message`, `userName`, `userContact` and `sessionId`. Returns the reply, classification, escalation decision and ticket when created. |

## Architecture

```text
Support portal → POST /api/chat → Live FAQ lookup and intent triage
                                    ├─ OpenAI or Anthropic when configured
                                    └─ Built-in intent and FAQ matching otherwise
                         → Save chat and any ticket in one transaction
                         → Reply with the ticket reference when escalated

Admin dashboard → Ticket and FAQ APIs → Supabase or local SQLite demo storage
```

- **Application** · Next.js App Router, TypeScript, React, Tailwind CSS and Lucide icons.
- **Triage** · OpenAI `gpt-4o-mini` or Anthropic `claude-haiku-4-5-20251001`. OpenAI takes precedence when both keys are available. Missing keys, provider errors and invalid model output use the built-in classifier. The classifier preserves local urgency when the model assigns a lower priority.
- **Data** · Supabase PostgreSQL stores FAQs, chat logs and tickets. Without Supabase, Node’s built-in SQLite provides seeded FAQ and ticket data, chat history for metrics, and persistent demo writes on a single machine.
- **Hosting** · Vercel with the Node.js 22 or 24 runtime. Configure Supabase to share data across function instances.

## Run locally

Use Node.js 22.13 or later.

```sh
npm install
npm run dev
```

Open `http://localhost:3000`. From **Admin Dashboard**, find tickets created by the **Urgent Escalation** and **Verification Issue** prompts. The routine withdrawal question answers from the FAQ without opening a ticket. Local demo data lives in the ignored `.data/pulsesupport.sqlite` file and survives restarts. Set `PULSESUPPORT_DEMO_DB` to an alternate writable file path to run an isolated demo.

```sh
npm run lint
npm run typecheck
npm run build
npm run start
```

## Connect Supabase and an AI provider

1. Create a Supabase project for the demo. Run [supabase/schema.sql](supabase/schema.sql) in its SQL Editor. It creates the tables and policies, seeds eight FAQs and four tickets, and adds functions for atomic chat/ticket writes and the chat-count KPI.
2. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the project URL and anon key. The app also accepts `SUPABASE_URL` for the URL and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` or `SUPABASE_ANON_KEY` for the key. Set `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` to use a hosted model. Keep provider keys server-side.
3. Restart the server. Confirm the header shows **Database connected**, send an escalation, and verify that its ticket appears in the dashboard.

### Codex Cloud

Use the existing checkout in `/workspace/pulsesupport-ai`. Run `npm ci --cache /tmp/pulsesupport-npm-cache` if the default npm cache is unwritable, then start with `npm run dev -- --hostname 0.0.0.0 --port 3000`. For hosted integrations, configure the variables through environment settings and permit outbound HTTPS to the project’s Supabase hostname and the selected provider’s API hostname. Node 24 can use the environment HTTP proxy with `NODE_USE_ENV_PROXY=1` where required. Leave the integration variables empty for the local demo.

### Vercel

Import the repository as a Next.js project. Select Node.js 22 or 24, set the variables in **Project Settings → Environment Variables**, and deploy. The application builds without integration values. After changing Vercel environment variables, redeploy the affected environment and open `/api/health` to see the live connection result. If the endpoint reports a missing table or stale schema cache, run the SQL on the same Supabase project referenced by the deployment URL. Vercel’s SQLite fallback uses temporary, instance-local storage. Configure Supabase for a shared demo where chat and dashboard requests may run in different instances.

## Demo access

Run the demo schema in a dedicated Supabase project with synthetic data only. Its grants cover public-schema tables, and its RLS policies allow anonymous reads, writes and deletes on FAQs, tickets and chat logs. Before accepting real customer data, secure the admin page and its API routes with role-based authentication, restrict database policies and grants, and put rate limits in front of public chat submissions.
