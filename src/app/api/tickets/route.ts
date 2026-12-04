import { getQueue } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getQueue());
  } catch {
    return Response.json({ error: "Could not load the ticket queue." }, { status: 503 });
  }
}
