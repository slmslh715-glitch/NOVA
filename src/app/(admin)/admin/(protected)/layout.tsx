import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { getSessionUser } from "@/lib/auth";
import { getDashboardStats, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");

  const stats = await getDashboardStats();
  const settings = await getSettings();

  return (
    <AdminShell username={user.username} brand={settings.brandName} unread={stats.unread}>
      {children}
    </AdminShell>
  );
}
