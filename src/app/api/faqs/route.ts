import { addFaq, getKnowledgeBase } from "@/lib/store";
import { faqInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    return Response.json(await getKnowledgeBase());
  } catch {
    return Response.json({ error: "Could not load the knowledge base." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const parsed = faqInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0].message }, { status: 400 });

  try {
    return Response.json(await addFaq(parsed.data), { status: 201 });
  } catch {
    return Response.json({ error: "Could not publish the FAQ. Please try again." }, { status: 503 });
  }
}
