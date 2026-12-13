import { getSettings } from "@/lib/settings";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { SettingsForm, PasswordForm } from "@/components/admin/SettingsForm";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdmin();
  const settings = await getSettings();
  return (
    <>
      <PageHeader eyebrow="Store" title="Settings" />
      <SettingsForm settings={settings} />
      <div className="mt-10 max-w-xl">
        <PasswordForm />
      </div>
    </>
  );
}
