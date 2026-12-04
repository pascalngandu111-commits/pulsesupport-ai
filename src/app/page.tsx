import { SupportPortal } from "@/components/support-portal";
import { defaultFaqs } from "@/lib/seed";
import { getKnowledgeBase } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const data = await getKnowledgeBase().catch(() => null);
  return <SupportPortal faqs={data?.faqs ?? defaultFaqs} mode={data?.mode ?? null} />;
}
