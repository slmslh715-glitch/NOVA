import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/PageHeader";
import { PasswordForm } from "@/components/admin/PasswordForm";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const settings = await getSettings();
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title={
          <>
            Settings<span className="text-beam">.</span>
          </>
        }
        description="Edit the words, stats and links across your public site — the hero, the about section, the footer and your contact details."
      />

      <SettingsForm settings={settings} />

      <div className="mt-10">
        <p className="eyebrow mb-5 flex items-center gap-3">
          <span className="h-px w-6 bg-beam" aria-hidden="true" />
          Security
        </p>
        <PasswordForm />
      </div>
    </>
  );
}
