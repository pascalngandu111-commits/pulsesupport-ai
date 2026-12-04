import { defaultFaqs } from "@/lib/seed";
import { getKnowledgeBase, recordInteraction } from "@/lib/store";
import { triageMessage } from "@/lib/triage";
import { chatInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  const parsed = chatInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const input = parsed.data;
  try {
    const { faqs } = await getKnowledgeBase().catch(() => ({ faqs: defaultFaqs }));
    const triage = await triageMessage(input.message, faqs.length ? faqs : defaultFaqs);
    const ticket = await recordInteraction(input, triage);
    return Response.json({ ...triage, escalated: Boolean(ticket), ticket });
  } catch {
    return Response.json({ error: "Support could not save this message. Please try again." }, { status: 503 });
  }
}
