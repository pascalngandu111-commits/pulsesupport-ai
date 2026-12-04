import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin-dashboard";
import { getQueue } from "@/lib/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = { title: "Admin Dashboard" };

export default async function AdminPage() {
  const queue = await getQueue().catch(() => null);
  return <AdminDashboard initialQueue={queue} />;
}
