import { z } from "zod";
import { updateTicket } from "@/lib/store";
import { ticketStatusSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  const input = ticketStatusSchema.safeParse(await request.json().catch(() => null));
  if (!id.success || !input.success) {
    return Response.json({ error: "Choose a valid ticket and status." }, { status: 400 });
  }

  try {
    const ticket = await updateTicket(id.data, input.data.status);
    if (!ticket) return Response.json({ error: "That ticket could not be found." }, { status: 404 });
    return Response.json(ticket);
  } catch {
    return Response.json({ error: "Could not update the ticket. Please try again." }, { status: 503 });
  }
}
